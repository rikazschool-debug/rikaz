// Ops (ws/14): automation overview — native mirror of web dashboard.tsx (Dashboard) + page.tsx (Overview).
// recharts في الويب تُستبدل ببطاقات KPI وقوائم أشرطة نصية؛ نفس بيانات au_dashboard.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { supabase } from "../../../api/client";
import { auDashboard, auRegistry, type Row } from "../../../api/staff-ops";
import { OpPanel } from "./shared";
import { jobError, msFmt, STEP } from "./au-shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const dd = (d?: string | null) => d ? fmtDate(d.length === 10 ? d + "T12:00:00" : d, { calendar: "gregory", year: "numeric", month: "numeric", day: "numeric" }) : "—";
const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

/** قائمة أشرطة نصية بديلة عن الرسوم البيانية. */
function BarRows({ rows, unit }: { rows: { name: string; n: number }[]; unit: string }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <View style={{ gap: 6 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ gap: 3 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <AppText color={th.s.ink} style={{ fontSize: 12.5, flex: 1 }} numberOfLines={1}>{r.name}</AppText>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{ltr(r.n)}</AppText>
          </View>
          <View style={st.barTrack}><View style={[st.barFill, { width: `${Math.max(4, Math.round((r.n / max) * 100))}%` }]} /></View>
        </View>
      ))}
      <AppText variant="micro" color={th.s.text2}>{unit}</AppText>
    </View>
  );
}

const Kpi = ({ l, v, hint }: { l: string; v: React.ReactNode; hint?: string }) => {
  const th = useTheme(); useLang();
  const st = React.useMemo(() => mk_st(th), [th]);
  return (
  <View style={st.kpi}>
    <AppText variant="micro" color={th.s.text2}>{l}</AppText>
    <AppText weight="bold" color={th.s.ink} style={{ fontSize: 20, marginTop: 2 }}>{v}</AppText>
    {hint ? <AppText variant="micro" color={th.s.text2}>{hint}</AppText> : null}
  </View>
); };

export function AuOverviewPanel({ orgId }: { orgId: string }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const [f, setF] = useState({ from: "", to: "", school: "", section: "", status: "" });
  const [choose, chooseNode] = useChoose();
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const schoolsQ = useLoad(async () => {
    const r = await supabase.from("schools").select("id,name,is_active").eq("org_id", orgId).order("name");
    if (r.error) throw r.error;
    return (r.data ?? []) as { id: string; name: string; is_active: boolean }[];
  }, [orgId]);
  const q = useLoad(() => auDashboard(orgId, f), [orgId, f]);

  if (q.loading && !q.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 20 }}>{tr("wp2.wa.88")}</AppText>;
  if (q.error) return <Notice tone="error">{tr("wp2.auOv.54")}</Notice>;
  const d = q.data ?? {};
  const j = d.jobs ?? {}; const ru = d.rules ?? {}; const eng = d.engine ?? {}; const sc = d.scheduler ?? {};
  const fin = (j.done ?? 0) + (j.dead ?? 0);
  const rate = fin ? Math.round(((j.done ?? 0) / fin) * 100) : null;
  const killed = eng.kill || eng.platform_kill;
  const secs = ((regQ.data?.sections ?? []) as Row[]).filter((s) => ((regQ.data?.events ?? []) as Row[]).some((e) => e.section === s.key && ["wired", "tested"].includes(e.status)));

  const pick = (title: string, opts: [string, string][], cur: string, key: keyof typeof f) =>
    choose(title, opts.map((o) => o[0]), (l) => setF({ ...f, [key]: opts.find((o) => o[0] === l)?.[1] ?? "" }), undefined, opts.find((o) => o[1] === cur)?.[0]);
  const schName = (schoolsQ.data ?? []).find((s) => s.id === f.school)?.name ?? tr("wp2.auOv.1");
  const secName = secs.find((s) => s.key === f.section)?.label ?? tr("wp2.auAcc.19");
  const stName = ["", "done", "dead", "cancelled", "queued"].includes(f.status)
    ? ({ "": tr("wp2.auOv.2"), done: tr("wp2.auOv.3"), dead: tr("wp2.auOv.4"), cancelled: tr("wp2.auOv.5"), queued: tr("wp2.auOv.6") } as Record<string, string>)[f.status] : tr("wp2.auOv.2");

  const r0 = regQ.data;
  const ev: Row[] = r0?.events ?? []; const ac: Row[] = r0?.actions ?? []; const sec2: Row[] = r0?.sections ?? []; const g = r0?.gaps;
  const n = (a: Row[], fn: (x: Row) => boolean) => a.filter(fn).length;

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={tr("wp2.auOv.7", { schName })} variant="secondary" onPress={() => pick(tr("wp2.auOv.8"), [[tr("wp2.auOv.1"), ""], ...((schoolsQ.data ?? []).map((s): [string, string] => [s.name, s.id]))], f.school, "school")} />
        <Button title={tr("wp2.auOv.9", { secName })} variant="secondary" onPress={() => pick(tr("wp2.auOv.10"), [[tr("wp2.auAcc.19"), ""], ...(secs.map((s): [string, string] => [s.label, s.key]))], f.section, "section")} />
        <Button title={tr("wp2.auOv.11", { stName })} variant="secondary" onPress={() => pick(tr("wp2.auOv.12"), [[tr("wp2.auOv.2"), ""], [tr("wp2.auOv.3"), "done"], [tr("wp2.auOv.4"), "dead"], [tr("wp2.auOv.5"), "cancelled"], [tr("wp2.auOv.6"), "queued"]], f.status, "status")} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><DateField label={tr("wp2.auOv.13")} value={f.from || d.filters?.from || ""} onChange={(v) => setF({ ...f, from: v })} /></View>
        <View style={{ flex: 1 }}><DateField label={tr("wp2.auOv.14")} value={f.to || d.filters?.to || ""} onChange={(v) => setF({ ...f, to: v })} /></View>
      </View>

      <Notice tone={killed ? "error" : "info"}>{tr("wp2.extra.10", { p0: eng.platform_kill ? tr("wp2.auOv.15") : eng.kill ? tr("wp2.auOv.16") : tr("wp2.auOv.17"), p1: dt(eng.last_tick), p2: eng.last_tick_ms != null ? ` (${isolate(msFmt(eng.last_tick_ms))})` : "", p3: sc.job, p4: sc.active ? tr("wp2.auOv.18") : tr("wp2.auOv.19"), p5: dt(sc.last_start), p6: dt(sc.next_expected), p7: sc.runs_24h ?? 0, p8: sc.failed_24h ?? 0 })}</Notice>

      <View style={st.kpis}>
        <Kpi l={tr("wp2.auOv.20")} v={ru.total ?? 0} hint={tr("wp2.auOv.21", { p0: ru.archived ?? 0 })} />
        <Kpi l={tr("wp2.auOv.22")} v={ru.active ?? 0} />
        <Kpi l={tr("wp2.auOv.23")} v={(ru.paused ?? 0) + (ru.approved ?? 0)} />
        <Kpi l={tr("wp2.auOv.24")} v={ru.draft ?? 0} />
        <Kpi l={tr("wp2.auOv.25")} v={ru.pending ?? 0} hint={tr("wp2.auOv.26", { p0: ru.returned ?? 0 })} />
        <Kpi l={tr("wp2.auOv.27")} v={rate == null ? "—" : tr("wp2.auOv.28", { rate })} hint={tr("wp2.auOv.29")} />
        <Kpi l={tr("wp2.auOv.30")} v={j.done ?? 0} />
        <Kpi l={tr("wp2.auOv.4")} v={j.dead ?? 0} hint={j.retrying ? tr("wp2.auOv.31", { p0: j.retrying }) : undefined} />
        <Kpi l={tr("wp2.auOv.32")} v={j.queued ?? 0} />
        <Kpi l={tr("wp2.auOv.33")} v={j.deferred ?? 0} />
        <Kpi l={tr("wp2.auOv.5")} v={j.cancelled ?? 0} hint={tr("wp2.auOv.34")} />
        <Kpi l={tr("wp2.auOv.35")} v={isolate(`${msFmt(j.avg_exec_ms)} / ${msFmt(j.avg_wait_ms)}`)} hint={tr("wp2.auOv.36")} />
      </View>

      <OpPanel title={tr("wp2.auOv.37")}>
        {((d.series ?? []) as Row[]).length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auOv.55")}</AppText> : (
          <View style={{ gap: 4 }}>
            {(d.series as Row[]).slice(-14).map((x, i) => (
              <View key={i} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{dd(x.day)}</AppText>
                <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.11", { p0: x.done ?? 0, p1: x.dead ?? 0, p2: x.cancelled ?? 0 })}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      <OpPanel title={tr("wp2.auOv.38")}>
        {(d.top_rules ?? []).length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auOv.55")}</AppText> : <BarRows rows={(d.top_rules as Row[]).map((x) => ({ name: x.name, n: x.n }))} unit={tr("wp2.auOv.39")} />}
      </OpPanel>
      <OpPanel title={tr("wp2.auOv.40")}>
        {(d.by_school ?? []).length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auOv.55")}</AppText> : <BarRows rows={(d.by_school as Row[]).map((x) => ({ name: x.name, n: x.n }))} unit={tr("wp2.auOv.39")} />}
      </OpPanel>
      <OpPanel title={tr("wp2.auOv.41")}>
        {(d.by_section ?? []).length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auOv.55")}</AppText> : <BarRows rows={(d.by_section as Row[]).map((x) => ({ name: x.name, n: x.n }))} unit={tr("wp2.auOv.39")} />}
      </OpPanel>
      <OpPanel title={tr("wp2.auOv.42")}>
        {(d.actions ?? []).length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auOv.55")}</AppText> : <BarRows rows={(d.actions as Row[]).map((x) => ({ name: STEP[x.type] ?? x.type, n: x.n }))} unit={tr("wp2.auOv.43")} />}
      </OpPanel>
      <OpPanel title={tr("wp2.auOv.44")}>
        {(d.failures ?? []).length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auOv.55")}</AppText> : (
          <View style={{ gap: 6 }}>
            {(d.failures as Row[]).map((x, i) => (
              <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <AppText color={th.s.ink} style={{ fontSize: 12.5, flex: 1 }}>{jobError(x.reason)}</AppText>
                <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{ltr(x.n)}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>

      {r0 ? (
        <>
          <Notice tone="info">{tr("wp2.auOv.56")}</Notice>
          <View style={st.kpis}>
            <Kpi l={tr("wp2.auOv.45")} v={sec2.length} hint={tr("wp2.auOv.46", { p0: n(sec2, (s) => s.status === "wired"), p1: n(sec2, (s) => s.status === "pending"), p2: n(sec2, (s) => s.status === "excluded") })} />
            <Kpi l={tr("wp2.auOv.47")} v={ev.length} hint={tr("wp2.auOv.48", { p0: n(ev, (e) => ["wired", "tested"].includes(e.status)), p1: n(ev, (e) => e.status === "blocked") })} />
            <Kpi l={tr("wp2.auOv.49")} v={`${r0.variables.length} / ${r0.operators.length}`} hint={tr("wp2.auOv.50")} />
            <Kpi l={tr("wp2.auOv.51")} v={ac.length} hint={tr("wp2.auOv.52", { p0: n(ac, (a) => a.readiness === "ready"), p1: n(ac, (a) => a.readiness === "forbidden") })} />
          </View>
          <OpPanel title={tr("wp2.auOv.53")}>
            {!g || (g.unregistered_sections.length + g.sections_without_events.length + g.events_bad_section.length + g.excluded_without_reason.length) === 0 ? (
              <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp2.auOv.57")}</AppText>
            ) : (
              <View style={{ gap: 4 }}>
                {(g.unregistered_sections as Row[]).map((s) => <AppText key={s.key} color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.extra.12", { p0: s.label })}</AppText>)}
                {(g.sections_without_events as string[]).map((s) => <AppText key={s} color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("wp2.extra.13", { p0: s })}</AppText>)}
              </View>
            )}
          </OpPanel>
        </>
      ) : null}
      {chooseNode}
    </View>
  );
}


const mk_st = (th: Theme) => StyleSheet.create({
  kpis: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  kpi: { flexGrow: 1, flexBasis: "30%", backgroundColor: th.s.surface, borderRadius: 14, borderWidth: 1, borderColor: th.s.hairline, padding: 10, gap: 2 },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: th.s.muted, overflow: "hidden" },
  barFill: { height: 6, borderRadius: 3, backgroundColor: th.s.primary },
});
