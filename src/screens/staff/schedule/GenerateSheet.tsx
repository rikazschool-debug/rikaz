import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { DataState } from "../../../components/StudentKit";
import { useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad, errorText } from "../../../hooks/useLoad";
import { SCard } from "../../../components/student/SKit";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { genApply, genFinish, genIgnore, genStart, ttInput, type Row } from "../../../api/staff-schedule";
import { readiness, verify, type TTInput } from "./ttModel";
import { solve, type SolveResult, type Weights } from "./ttSolver";
import { Banner, FormSheet, Hint, SBadge, StaffActions, StaffBtn, Title } from "./bits";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
const STATUS: Record<SolveResult["status"], { label: string; tone: "mint" | "amber" | "danger" }> = lazy(() => ({
  done: { label: tr("wp5.GenerateSheet.1"), tone: "mint" }, partial: { label: tr("wp5.GenerateSheet.2"), tone: "amber" }, infeasible: { label: tr("wp5.GenerateSheet.3"), tone: "danger" }, timeout: { label: tr("wp5.GenerateSheet.4"), tone: "amber" },
}));
const PRIORITY: Record<string, { label: string; w: Partial<Weights> }> = lazy(() => ({
  spread: { label: tr("wp5.GenerateSheet.5"), w: { spread: 10, soft: 6, dayPrefs: 3 } },
  teacher: { label: tr("wp5.GenerateSheet.6"), w: { soft: 14, spread: 5, dayPrefs: 4 } },
  balance: { label: tr("wp5.GenerateSheet.7"), w: { balance: 4, gaps: 6, spread: 5, soft: 6 } },
}));

/** التوليد التلقائي (generate-panel في الويب): فحص الجاهزية ← تشغيل المحرك ← معاينة ← تطبيق/إعادة/تجاهل.
 *  المحرك نفسه (ttSolver) يعمل على خيط الواجهة بدل Web Worker؛ الخادم يعيد فحص البصمة وكل حصة عند التطبيق. */
export const GenerateSheet: React.FC<{ tt: Row; open: boolean; onClose: () => void; onApplied: () => void }> = ({ tt, open, onClose, onApplied }) => { const th = useTheme(); 
  const [mode, setMode] = useState<"fill" | "redistribute">("fill");
  const [limit, setLimit] = useState("20");
  const [prio, setPrio] = useState("spread");
  const [run, setRun] = useState<{ id: string; input: TTInput } | null>(null);
  const [res, setRes] = useState<SolveResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "success" | "error" | "info"; t: string } | null>(null);
  const seed = useRef(7);
  const ask = useStaffAsk();
  const input = useLoad(async () => (open ? ((await ttInput(tt["id"])) as TTInput) : null), [tt["id"], open]);
  useEffect(() => { if (!open) { setRes(null); setNote(null); } }, [open]);

  const start = async () => {
    if (mode === "redistribute" && !(await ask.confirm(tr("wp5.GenerateSheet.8"), tr("wp5.GenerateSheet.9")))) return;
    setBusy(true); setRes(null); setNote(null);
    let d: { run_id: string; input: unknown };
    try { d = await genStart(tt["id"], mode); } catch (e) { setBusy(false); return setNote({ tone: "error", t: errorText(e) }); }
    const inp = d.input as TTInput;
    setRun({ id: d.run_id, input: inp });
    // دع الواجهة ترسم حالة «جارٍ التوليد» قبل أن يشغل المحرك الخيط
    setTimeout(async () => {
      try {
        const r = solve(inp, { mode, timeLimitMs: Number(limit) * 1000, seed: seed.current++, weights: PRIORITY[prio]!.w });
        setRes(r);
        await genFinish(d.run_id, r.status, { status: r.status, placed: r.slots.length, ms: r.ms, perCourse: r.perCourse.filter((p) => p.placed < p.required || !!p.reason), softMisses: r.softMisses.length });
      } catch (e) {
        await genFinish(d.run_id, "failed", { reason: String((e as Error)?.message ?? e) }).catch(() => undefined);
        setNote({ tone: "error", t: tr("wp5.GenerateSheet.10") });
      } finally { setBusy(false); }
    }, 60);
  };
  const apply = async () => {
    if (!run || !res) return;
    setBusy(true);
    try {
      const n = await genApply(run.id, res.slots);
      setRes(null); setRun(null); setNote(null); onApplied(); onClose();
      return n;
    } catch (e) { setNote({ tone: "error", t: errorText(e) }); } finally { setBusy(false); }
  };
  const ignore = async () => { if (run) await genIgnore(run.id).catch(() => undefined); setRes(null); setRun(null); setNote({ tone: "info", t: tr("wp5.GenerateSheet.11") }); };

  const issues = input.data ? readiness(input.data, mode) : [];
  const blocks = issues.filter((i) => i.level === "block");
  const indep = res && run ? verify(run.input, [...res.kept, ...res.slots]) : [];
  return (
    <FormSheet open={open} onClose={() => { if (!busy) onClose(); }} title={tr("wp5.GenerateSheet.40")}>
      <Hint>{tr("wp5.GenerateSheet.12")}</Hint>
      {note ? <Notice tone={note.tone}>{note.t}</Notice> : null}
      {!res ? (
        <>
          <Title>{tr("wp5.GenerateSheet.13")}</Title>
          <SelectField label={tr("wp5.GenerateSheet.14")} value={mode} onChange={(v) => setMode(v as "fill" | "redistribute")} options={[{ value: "fill", label: tr("wp5.GenerateSheet.15") }, { value: "redistribute", label: tr("wp5.GenerateSheet.16") }]} />
          <SelectField label={tr("wp5.GenerateSheet.17")} value={prio} onChange={setPrio} options={Object.entries(PRIORITY).map(([k, v]) => ({ value: k, label: v.label }))} />
          <SelectField label={tr("wp5.GenerateSheet.18")} value={limit} onChange={setLimit} options={["10", "20", "45", "90"].map((s) => ({ value: s, label: tr("wp5.GenerateSheet.19", { s }) }))} />
          <SCard>
            <Title>{tr("wp5.GenerateSheet.20")}</Title>
            {input.loading ? <DataState loading /> : input.error ? <DataState error onRetry={input.reload} /> : !issues.length ? (
              <AppText color={th.s.primary} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp5.GenerateSheet.21")}</AppText>
            ) : issues.map((i, k) => <AppText key={k} color={i.level === "block" ? th.s.danger : th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{i.level === "block" ? tr("wp5.GenerateSheet.22") : tr("wp5.GenerateSheet.23")}{i.text}</AppText>)}
          </SCard>
          {busy ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }} accessibilityRole="progressbar">
              <ActivityIndicator color={th.s.primary} />
              <AppText color={th.s.text2} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp5.GenerateSheet.24", { limit })}</AppText>
            </View>
          ) : <StaffActions><StaffBtn title={tr("wp5.GenerateSheet.25")} disabled={!input.data || blocks.length > 0} onPress={start} /></StaffActions>}
        </>
      ) : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <SBadge label={STATUS[res.status].label} tone={STATUS[res.status].tone} />
            <Hint>{tr("wp5.GenerateSheet.26", { length: res.slots.length, v1: (res.ms / 1000).toFixed(1) })}</Hint>
          </View>
          <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{res.note}</AppText>
          <Banner tone={indep.length ? "danger" : "ok"}>{indep.length ? tr("wp5.GenerateSheet.27", { length: indep.length }) : tr("wp5.GenerateSheet.28")}</Banner>
          {indep.slice(0, 10).map((x) => <AppText key={x} color={th.s.danger} style={{ fontSize: 12, lineHeight: 18 }}>{x}</AppText>)}
          <SCard>
            <Title>{tr("wp5.GenerateSheet.29", { length: res.perCourse.filter((p) => p.placed < p.required || !!p.reason).length })}</Title>
            {[...res.perCourse].sort((a, b) => (a.placed >= a.required ? 1 : 0) - (b.placed >= b.required ? 1 : 0)).map((p) => (
              <AppText key={p.course_id} color={p.placed < p.required ? th.s.danger : th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.GenerateSheet.30", { subject: p.subject, section: p.section, required: p.required, placed: p.placed })}{p.reason ? ` — ${p.reason}` : p.placed >= p.required ? " ✓" : ""}</AppText>
            ))}
          </SCard>
          <SCard>
            <Title>{tr("wp5.GenerateSheet.31")}</Title>
            {res.teacherLoads.map((t) => <AppText key={t.teacher_id} color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.GenerateSheet.32", { name: t.name })}{t.weekly_max ?? tr("wp5.GenerateSheet.33")}{tr("wp5.GenerateSheet.34", { before: t.before, after: t.after })}</AppText>)}
          </SCard>
          <SCard>
            <Title>{tr("wp5.GenerateSheet.35", { length: res.softMisses.length })}</Title>
            {res.softMisses.map((x) => <AppText key={x} color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>☆ {x}</AppText>)}
            {!res.softMisses.length ? <Hint>{tr("wp5.GenerateSheet.36")}</Hint> : null}
          </SCard>
          <StaffActions>
            <StaffBtn title={tr("wp5.GenerateSheet.37")} disabled={busy || !res.slots.length || indep.length > 0} onPress={apply} />
            <StaffBtn title={tr("wp5.GenerateSheet.38")} variant="secondary" disabled={busy} onPress={async () => { await ignore(); await start(); }} />
            <StaffBtn title={tr("wp5.GenerateSheet.39")} variant="ghost" disabled={busy} onPress={ignore} />
          </StaffActions>
        </>
      )}
      {ask.node}
    </FormSheet>
  );
};
