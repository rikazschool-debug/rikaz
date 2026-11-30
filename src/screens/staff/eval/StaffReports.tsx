import { getLang, localeOf } from "@/i18n/core";
// منشئ التقارير + تقارير الأتمتة المشتركة. مصدر الويب: src/components/reports/{builder,core,more}.ts(x), src/lib/report-builder.ts,
// src/components/automation/auto-reports.tsx (+ مساري auto-reports.index / auto-reports.$id).
// الصلاحيات: لا مفتاح خاص (كما في الويب: nav "reports")؛ كل تقرير يقرأ جداوله/RPC بصلاحيات المستخدم (RLS) وما لا يُسمح به يرجع خطأ «لا تملك صلاحية عرض بيانات هذا القسم».
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { FileText } from "../../../lib/icons";
import { SChips, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { supabase } from "../../../api/client";
import { fetchAutoReport, fetchAutoReports, type AutoReport } from "../../../api/staff-eval";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { ltr, ExportHost, shareTable, todayRiyadh } from "./kit";
import { GROUPS, REPORTS } from "./rpt/defs";
import { periodBounds, periodLabel, type ReportTable } from "./rpt/core";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
const fmtDate = (s: string) => new Date(s).toLocaleString(localeOf(getLang()), { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" });
const cell = (v: unknown) => (v === null || v === undefined ? "—" : typeof v === "boolean" ? (v ? tr("wp5.StaffReports.1") : tr("wp5.StaffReports.2")) : typeof v === "number" ? v : String(v));
const SUM_LABELS: Record<string, string> = lazy(() => ({ days: tr("wp5.StaffReports.3"), present: tr("wp5.StaffReports.4"), late: tr("wp5.StaffReports.5"), absent: tr("wp5.StaffReports.6"), excused: tr("wp5.StaffReports.7"), total: tr("wp5.StaffReports.8"), absence_rate: tr("wp5.StaffReports.9"), count: tr("wp5.StaffReports.10") }));
const MAX_ROWS = 300;

const StaffReportsInner: React.FC<{ onBack: () => void; initialMode?: "build" | "auto" }> = ({ onBack, initialMode }) => {
  const [mode, setMode] = useState<"build" | "auto">(initialMode ?? "build");
  const [open, setOpen] = useState<string | null>(null);
  if (open) return <AutoView id={open} onBack={() => setOpen(null)} />;
  return (
    <SSubPage title={tr("wp5.StaffReports.14")} subtitle={tr("wp5.StaffReports.15")} onBack={onBack}>
      <SChips items={[{ key: "build", label: tr("wp5.StaffReports.11") }, { key: "auto", label: tr("wp5.StaffReports.12") }]} value={mode} onChange={setMode} label={tr("wp5.StaffReports.13")} />
      {mode === "build" ? <Builder /> : <AutoList onOpen={setOpen} />}
    </SSubPage>
  );
};

function Builder() { const th = useTheme(); 
  const { active } = useAuth();
  const school = active?.schoolId ?? ""; const org = active?.orgId ?? ""; const schoolName = active?.schoolName ?? "";
  const [kind, setKind] = useState("students_count"); const [detail, setDetail] = useState(false);
  const [from, setFrom] = useState(`${todayRiyadh().slice(0, 8)}01`); const [to, setTo] = useState(todayRiyadh());
  const [out, setOut] = useState<{ title: string; filters: string[]; t: ReportTable } | null>(null);
  const { busy, run, node, setMsg } = useRunner();
  const def = REPORTS[kind]!;
  if (!school) return <Notice tone="info">{tr("wp5.StaffReports.16")}</Notice>;
  async function go() {
    const b = periodBounds(from, to);
    if (b.error) { setMsg({ tone: "error", t: b.error }); return; }
    setOut(null);
    const ok = await run(async () => {
      try {
        const t = await def.run({ school, org, from: b.from, to: b.to }, detail);
        setOut({ title: def.label, filters: [periodLabel(b.from, b.to), detail ? tr("wp5.StaffReports.17") : tr("wp5.StaffReports.18", { summary: def.summary }), def.note], t });
      } catch (e) {
        const m = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : "";
        throw new Error(/permission|denied|forbidden|غير مصرح|صلاحية|not allowed/i.test(m) ? tr("wp5.StaffReports.19") : tr("wp5.StaffReports.20"));
      }
    }, tr("wp5.StaffReports.21"));
    void ok;
  }
  const opts = GROUPS.flatMap((g) => Object.entries(REPORTS).filter(([, r]) => r.group === g).map(([k, r]) => ({ value: k, label: `${g} · ${r.label}` })));
  return (
    <>
      <SelectField label={tr("wp5.StaffReports.22")} value={kind} options={opts} onChange={(v) => { setKind(v); setOut(null); }} />
      <DateField label={tr("wp5.StaffReports.23")} value={from} onChange={setFrom} />
      <DateField label={tr("wp5.StaffReports.24")} value={to} onChange={setTo} />
      <SChips items={[{ key: "s", label: tr("wp5.StaffReports.25", { summary: def.summary }) }, { key: "d", label: tr("wp5.StaffReports.17") }]} value={detail ? "d" : "s"} onChange={(k) => { setDetail(k === "d"); setOut(null); }} label={tr("wp5.StaffReports.26")} />
      <StaffActions><Button title={busy ? tr("wp5.StaffReports.27") : tr("wp5.StaffReports.28")} disabled={busy} onPress={go} /></StaffActions>
      {node && !out ? node : null}
      {out ? <Table title={out.title} filters={out.filters} t={out.t} total={!detail} /> : null}
      {schoolName ? <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{schoolName}</AppText> : null}
    </>
  );
}

function Table({ title, filters, t, total, note }: { title: string; filters: string[]; t: ReportTable; total?: boolean; note?: string }) { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const rows = t.rows.slice(0, MAX_ROWS);
  const share = () => shareTable(title, filters, t.headers, t.rows).catch(() => undefined);
  return (
    <View style={{ gap: 8 }}>
      <SSection title={title} />
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{filters.join(" · ")}</AppText>
      {note ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{note}</AppText> : null}
      {t.rows.length ? <StaffActions><Button title={tr("wp5.StaffReports.29")} variant="secondary" onPress={share} /></StaffActions> : null}
      {!t.rows.length ? <Notice tone="info">{tr("wp5.StaffReports.30")}</Notice> : rows.map((r, i) => {
        const last = total && i === t.rows.length - 1;
        return (
          <View key={i} style={[st.row, last && st.rowTotal]}>
            {r.map((c, j) => c === "" || c == null ? null : <View key={j} style={st.kv}><AppText color={th.s.text2} style={st.k}>{t.headers[j]}</AppText><AppText weight={last ? "extrabold" : "semibold"} color={th.s.ink} style={st.v}>{typeof c === "number" ? ltr(c) : /^\d{4}-\d{2}-\d{2}/.test(String(c)) ? ltr(String(c)) : String(c)}</AppText></View>)}
          </View>
        );
      })}
      {t.rows.length > MAX_ROWS ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp5.StaffReports.31", { v0: ltr(MAX_ROWS), v1: ltr(t.rows.length) })}</AppText> : null}
    </View>
  );
}

function AutoList({ onOpen }: { onOpen: (id: string) => void }) { const th = useTheme(); 
  const { active } = useAuth(); const org = active?.orgId ?? "";
  const q = useLoad(() => fetchAutoReports(org), [org]);
  return (
    <>
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.StaffReports.32")}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("wp5.StaffReports.33")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={FileText} title={r.title} onPress={() => onOpen(r.id)} lines={[[r.school, r.rule && tr("wp5.StaffReports.34", { rule: r.rule })].filter(Boolean).join(" · "), tr("wp5.StaffReports.35", { v0: ltr(r.rows), v1: fmtDate(r.created_at) })]} />
      )} />
    </>
  );
}

function AutoView({ id, onBack }: { id: string; onBack: () => void }) { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const q = useLoad(() => fetchAutoReport(id), [id]);
  const r = q.data as AutoReport | null | undefined;
  if (!r) return <SSubPage title={tr("wp5.StaffReports.38")} onBack={onBack}>{q.loading ? <Notice tone="info">{tr("wp5.StaffReports.36")}</Notice> : <Notice tone="error">{tr("wp5.StaffReports.37")}</Notice>}</SSubPage>;
  const meta = [r.school, r.rule ? tr("wp5.StaffReports.34", { rule: r.rule }) : "", r.period_from ? tr("wp5.StaffReports.39", { period_from: r.period_from, period_to: (r.period_to) ?? "" }) : "", tr("wp5.StaffReports.40", { v0: fmtDate(r.created_at) })].filter(Boolean) as string[];
  if (r.summary?.doc) return (
    <SSubPage title={r.title} subtitle={meta.join(" · ")} onBack={onBack}>
      <StoredFiles id={id} />
      <View style={st.row}><AppText color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 26 }}>{String(r.summary.body ?? "")}</AppText></View>
      <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{tr("wp5.StaffReports.41")}</AppText>
    </SSubPage>
  );
  const cols = r.columns ?? [];
  const t: ReportTable = { headers: cols.map((c) => c.label), rows: (r.rows ?? []).map((x) => cols.map((c) => cell(x[c.key]) as string | number)) };
  const sum = Object.entries((r.summary ?? {}) as Record<string, unknown>).filter(([, v]) => typeof v !== "object");
  return (
    <SSubPage title={r.title} subtitle={meta.join(" · ")} onBack={onBack}>
      <StoredFiles id={id} />
      {sum.length ? <View style={st.row}>{sum.map(([k, v]) => <View key={k} style={st.kv}><AppText color={th.s.text2} style={st.k}>{SUM_LABELS[k] ?? k}</AppText><AppText weight="extrabold" color={th.s.ink} style={st.v}>{ltr(String(cell(v)))}</AppText></View>)}</View> : null}
      <Table title={tr("wp5.StaffReports.42")} filters={meta} t={t} note={r.truncated ? tr("wp5.StaffReports.43") : undefined} />
    </SSubPage>
  );
}

/** ملفات PDF/Excel التي أنشأها الخادم (au_files): تُفتح برابط موقّع قصير العمر كما في الويب. */
function StoredFiles({ id }: { id: string }) { const th = useTheme(); 
  const f = useLoad(async () => { const r = await supabase.from("au_files" as never).select("id,format,status,path,bytes,rendered_at").eq("report_id", id).order("format"); return ((r.data ?? []) as unknown as { id: string; format: string; status: string; path: string }[]); }, [id]);
  const { run, node } = useRunner();
  const files = f.data ?? [];
  if (!files.length) return null;
  const open = (path: string) => run(async () => {
    const r = await supabase.storage.from("au-files").createSignedUrl(path, 60);
    if (r.error || !r.data) throw new Error(tr("wp5.StaffReports.44"));
    await Linking.openURL(r.data.signedUrl);
  }, tr("wp5.StaffReports.45"));
  return (
    <View style={{ gap: 6 }}>
      <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp5.StaffReports.46")}</AppText>
      {node}
      <StaffActions>{files.map((x) => x.status === "ready" ? <Button key={x.id} title={x.format === "pdf" ? tr("wp5.StaffReports.47") : tr("wp5.StaffReports.48")} variant="secondary" onPress={() => open(x.path)} /> : <AppText key={x.id} color={th.s.text2} style={{ fontSize: 12 }}>{x.format === "pdf" ? "PDF" : "Excel"}: {x.status === "failed" ? tr("wp5.StaffReports.49") : tr("wp5.StaffReports.50")}</AppText>)}</StaffActions>
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  row: { backgroundColor: th.s.surface, borderRadius: 16, padding: 12, gap: 4, borderWidth: 1, borderColor: dk(th, "#D6ECE3", "line") },
  rowTotal: { backgroundColor: dk(th, "#E6F3EE", "bg") },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  k: { fontSize: 12, flexShrink: 1 },
  v: { fontSize: 13, flexShrink: 1, textAlign: "left" },
});

export const StaffReports: React.FC<{ onBack: () => void; initialMode?: "build" | "auto" }> = (p) => <><ExportHost /><StaffReportsInner {...p} /></>;
