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
import { T } from "../../../theme/teacher";
import { ltr, ExportHost, shareTable, todayRiyadh } from "./kit";
import { GROUPS, REPORTS } from "./rpt/defs";
import { periodBounds, periodLabel, type ReportTable } from "./rpt/core";

const fmtDate = (s: string) => new Date(s).toLocaleString("ar-SA-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" });
const cell = (v: unknown) => (v === null || v === undefined ? "—" : typeof v === "boolean" ? (v ? "نعم" : "لا") : typeof v === "number" ? v : String(v));
const SUM_LABELS: Record<string, string> = { days: "عدد الأيام", present: "حاضر", late: "متأخر", absent: "غائب", excused: "بعذر", total: "الإجمالي", absence_rate: "نسبة الغياب %", count: "عدد السجلات" };
const MAX_ROWS = 300;

const StaffReportsInner: React.FC<{ onBack: () => void; initialMode?: "build" | "auto" }> = ({ onBack, initialMode }) => {
  const [mode, setMode] = useState<"build" | "auto">(initialMode ?? "build");
  const [open, setOpen] = useState<string | null>(null);
  if (open) return <AutoView id={open} onBack={() => setOpen(null)} />;
  return (
    <SSubPage title="التقارير" subtitle="اختر التقرير والفترة وشكل العرض ثم اعرضه أو شاركه. يظهر فقط ما تسمح لك صلاحياتك برؤيته." onBack={onBack}>
      <SChips items={[{ key: "build", label: "منشئ التقارير" }, { key: "auto", label: "تقارير الأتمتة المشتركة معي" }]} value={mode} onChange={setMode} label="نوع التقارير" />
      {mode === "build" ? <Builder /> : <AutoList onOpen={setOpen} />}
    </SSubPage>
  );
};

function Builder() {
  const { active } = useAuth();
  const school = active?.schoolId ?? ""; const org = active?.orgId ?? ""; const schoolName = active?.schoolName ?? "";
  const [kind, setKind] = useState("students_count"); const [detail, setDetail] = useState(false);
  const [from, setFrom] = useState(`${todayRiyadh().slice(0, 8)}01`); const [to, setTo] = useState(todayRiyadh());
  const [out, setOut] = useState<{ title: string; filters: string[]; t: ReportTable } | null>(null);
  const { busy, run, node, setMsg } = useRunner();
  const def = REPORTS[kind]!;
  if (!school) return <Notice tone="info">اختر فرعًا أولًا</Notice>;
  async function go() {
    const b = periodBounds(from, to);
    if (b.error) { setMsg({ tone: "error", t: b.error }); return; }
    setOut(null);
    const ok = await run(async () => {
      try {
        const t = await def.run({ school, org, from: b.from, to: b.to }, detail);
        setOut({ title: def.label, filters: [periodLabel(b.from, b.to), detail ? "قائمة تفصيلية" : `ملخص ${def.summary}`, def.note], t });
      } catch (e) {
        const m = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : "";
        throw new Error(/permission|denied|forbidden|غير مصرح|صلاحية|not allowed/i.test(m) ? "لا تملك صلاحية عرض بيانات هذا القسم" : "تعذر إعداد التقرير، حاول مرة أخرى");
      }
    }, "جاهز");
    void ok;
  }
  const opts = GROUPS.flatMap((g) => Object.entries(REPORTS).filter(([, r]) => r.group === g).map(([k, r]) => ({ value: k, label: `${g} · ${r.label}` })));
  return (
    <>
      <SelectField label="نوع التقرير" value={kind} options={opts} onChange={(v) => { setKind(v); setOut(null); }} />
      <DateField label="من تاريخ" value={from} onChange={setFrom} />
      <DateField label="إلى تاريخ" value={to} onChange={setTo} />
      <SChips items={[{ key: "s", label: `ملخص بالأعداد (${def.summary})` }, { key: "d", label: "قائمة تفصيلية" }]} value={detail ? "d" : "s"} onChange={(k) => { setDetail(k === "d"); setOut(null); }} label="شكل العرض" />
      <StaffActions><Button title={busy ? "جارٍ الإعداد…" : "عرض التقرير"} disabled={busy} onPress={go} /></StaffActions>
      {node && !out ? node : null}
      {out ? <Table title={out.title} filters={out.filters} t={out.t} total={!detail} /> : null}
      {schoolName ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{schoolName}</AppText> : null}
    </>
  );
}

function Table({ title, filters, t, total, note }: { title: string; filters: string[]; t: ReportTable; total?: boolean; note?: string }) {
  const rows = t.rows.slice(0, MAX_ROWS);
  const share = () => shareTable(title, filters, t.headers, t.rows).catch(() => undefined);
  return (
    <View style={{ gap: 8 }}>
      <SSection title={title} />
      <AppText color={T.text2} style={{ fontSize: 12 }}>{filters.join(" · ")}</AppText>
      {note ? <AppText color={T.text2} style={{ fontSize: 12 }}>{note}</AppText> : null}
      {t.rows.length ? <StaffActions><Button title="مشاركة (نص)" variant="secondary" onPress={share} /></StaffActions> : null}
      {!t.rows.length ? <Notice tone="info">لا توجد سجلات في هذه الفترة</Notice> : rows.map((r, i) => {
        const last = total && i === t.rows.length - 1;
        return (
          <View key={i} style={[st.row, last && st.rowTotal]}>
            {r.map((c, j) => c === "" || c == null ? null : <View key={j} style={st.kv}><AppText color={T.text2} style={st.k}>{t.headers[j]}</AppText><AppText weight={last ? "extrabold" : "semibold"} color={T.ink} style={st.v}>{typeof c === "number" ? ltr(c) : /^\d{4}-\d{2}-\d{2}/.test(String(c)) ? ltr(String(c)) : String(c)}</AppText></View>)}
          </View>
        );
      })}
      {t.rows.length > MAX_ROWS ? <AppText color={T.text2} style={{ fontSize: 12 }}>عُرض أول {ltr(MAX_ROWS)} سطر من {ltr(t.rows.length)}؛ المشاركة تتضمن كل السطور.</AppText> : null}
    </View>
  );
}

function AutoList({ onOpen }: { onOpen: (id: string) => void }) {
  const { active } = useAuth(); const org = active?.orgId ?? "";
  const q = useLoad(() => fetchAutoReports(org), [org]);
  return (
    <>
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>تقارير أنشأتها قواعد أتمتة معتمدة وشُوركت معك.</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد تقارير بعد" onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={FileText} title={r.title} onPress={() => onOpen(r.id)} lines={[[r.school, r.rule && `القاعدة: ${r.rule}`].filter(Boolean).join(" · "), `${ltr(r.rows)} سطر · ${fmtDate(r.created_at)}`]} />
      )} />
    </>
  );
}

function AutoView({ id, onBack }: { id: string; onBack: () => void }) {
  const q = useLoad(() => fetchAutoReport(id), [id]);
  const r = q.data as AutoReport | null | undefined;
  if (!r) return <SSubPage title="تقرير الأتمتة" onBack={onBack}>{q.loading ? <Notice tone="info">جارٍ التحميل…</Notice> : <Notice tone="error">تعذر فتح التقرير</Notice>}</SSubPage>;
  const meta = [r.school, r.rule ? `القاعدة: ${r.rule}` : "", r.period_from ? `الفترة: ${r.period_from} – ${r.period_to}` : "", `أُنشئ: ${fmtDate(r.created_at)}`].filter(Boolean) as string[];
  if (r.summary?.doc) return (
    <SSubPage title={r.title} subtitle={meta.join(" · ")} onBack={onBack}>
      <StoredFiles id={id} />
      <View style={st.row}><AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 26 }}>{String(r.summary.body ?? "")}</AppText></View>
      <AppText color={T.text2} style={{ fontSize: 11.5 }}>مستند أنشأته قاعدة أتمتة من قالبها المعتمد؛ ليس خطابًا رسميًا.</AppText>
    </SSubPage>
  );
  const cols = r.columns ?? [];
  const t: ReportTable = { headers: cols.map((c) => c.label), rows: (r.rows ?? []).map((x) => cols.map((c) => cell(x[c.key]) as string | number)) };
  const sum = Object.entries((r.summary ?? {}) as Record<string, unknown>).filter(([, v]) => typeof v !== "object");
  return (
    <SSubPage title={r.title} subtitle={meta.join(" · ")} onBack={onBack}>
      <StoredFiles id={id} />
      {sum.length ? <View style={st.row}>{sum.map(([k, v]) => <View key={k} style={st.kv}><AppText color={T.text2} style={st.k}>{SUM_LABELS[k] ?? k}</AppText><AppText weight="extrabold" color={T.ink} style={st.v}>{ltr(String(cell(v)))}</AppText></View>)}</View> : null}
      <Table title="السطور" filters={meta} t={t} note={r.truncated ? "عُرضت أول 5000 سطر فقط" : undefined} />
    </SSubPage>
  );
}

/** ملفات PDF/Excel التي أنشأها الخادم (au_files): تُفتح برابط موقّع قصير العمر كما في الويب. */
function StoredFiles({ id }: { id: string }) {
  const f = useLoad(async () => { const r = await supabase.from("au_files" as never).select("id,format,status,path,bytes,rendered_at").eq("report_id", id).order("format"); return ((r.data ?? []) as unknown as { id: string; format: string; status: string; path: string }[]); }, [id]);
  const { run, node } = useRunner();
  const files = f.data ?? [];
  if (!files.length) return null;
  const open = (path: string) => run(async () => {
    const r = await supabase.storage.from("au-files").createSignedUrl(path, 60);
    if (r.error || !r.data) throw new Error("تعذر فتح الملف");
    await Linking.openURL(r.data.signedUrl);
  }, "فُتح الملف");
  return (
    <View style={{ gap: 6 }}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>الملفات المحفوظة على الخادم:</AppText>
      {node}
      <StaffActions>{files.map((x) => x.status === "ready" ? <Button key={x.id} title={x.format === "pdf" ? "فتح PDF" : "فتح Excel"} variant="secondary" onPress={() => open(x.path)} /> : <AppText key={x.id} color={T.text2} style={{ fontSize: 12 }}>{x.format === "pdf" ? "PDF" : "Excel"}: {x.status === "failed" ? "تعذر الإنشاء" : "قيد الإنشاء"}</AppText>)}</StaffActions>
    </View>
  );
}

const st = StyleSheet.create({
  row: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, gap: 4, borderWidth: 1, borderColor: "#D6ECE3" },
  rowTotal: { backgroundColor: "#E6F3EE" },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  k: { fontSize: 12, flexShrink: 1 },
  v: { fontSize: 13, flexShrink: 1, textAlign: "left" },
});

export const StaffReports: React.FC<{ onBack: () => void; initialMode?: "build" | "auto" }> = (p) => <><ExportHost /><StaffReportsInner {...p} /></>;
