import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { DataState } from "../../../components/StudentKit";
import { useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad, errorText } from "../../../hooks/useLoad";
import { SCard } from "../../../components/student/SKit";
import { T } from "../../../theme/teacher";
import { genApply, genFinish, genIgnore, genStart, ttInput, type Row } from "../../../api/staff-schedule";
import { readiness, verify, type TTInput } from "./ttModel";
import { solve, type SolveResult, type Weights } from "./ttSolver";
import { Banner, FormSheet, Hint, SBadge, StaffActions, StaffBtn, Title } from "./bits";

const STATUS: Record<SolveResult["status"], { label: string; tone: "mint" | "amber" | "danger" }> = {
  done: { label: "مكتمل", tone: "mint" }, partial: { label: "جزئي", tone: "amber" }, infeasible: { label: "تعذر الحل", tone: "danger" }, timeout: { label: "انتهى وقت البحث", tone: "amber" },
};
const PRIORITY: Record<string, { label: string; w: Partial<Weights> }> = {
  spread: { label: "توزيع المقرر على الأسبوع", w: { spread: 10, soft: 6, dayPrefs: 3 } },
  teacher: { label: "رغبات المعلمين (التفضيلات)", w: { soft: 14, spread: 5, dayPrefs: 4 } },
  balance: { label: "توازن حمل المعلم وتقليل الفراغات", w: { balance: 4, gaps: 6, spread: 5, soft: 6 } },
};

/** التوليد التلقائي (generate-panel في الويب): فحص الجاهزية ← تشغيل المحرك ← معاينة ← تطبيق/إعادة/تجاهل.
 *  المحرك نفسه (ttSolver) يعمل على خيط الواجهة بدل Web Worker؛ الخادم يعيد فحص البصمة وكل حصة عند التطبيق. */
export const GenerateSheet: React.FC<{ tt: Row; open: boolean; onClose: () => void; onApplied: () => void }> = ({ tt, open, onClose, onApplied }) => {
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
    if (mode === "redistribute" && !(await ask.confirm("إعادة التوزيع", "إعادة التوزيع تحذف كل الحصص غير المثبتة في المسودة عند التطبيق وتوزعها من جديد. المسودة لا تتغير حتى تضغط «تطبيق على المسودة». متابعة؟"))) return;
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
        setNote({ tone: "error", t: "فشلت مهمة التوليد؛ المسودة لم تتغير. أعد المحاولة." });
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
  const ignore = async () => { if (run) await genIgnore(run.id).catch(() => undefined); setRes(null); setRun(null); setNote({ tone: "info", t: "تم التجاهل؛ المسودة كما هي." }); };

  const issues = input.data ? readiness(input.data, mode) : [];
  const blocks = issues.filter((i) => i.level === "block");
  const indep = res && run ? verify(run.input, [...res.kept, ...res.slots]) : [];
  return (
    <FormSheet open={open} onClose={() => { if (!busy) onClose(); }} title="توليد الجدول تلقائيًا">
      <Hint>محرك حل قيود داخل التطبيق، دون ذكاء اصطناعي. القيود الإلزامية لا تُخالف أبدًا لتحقيق تفضيل. لا تتغير المسودة حتى تضغط «تطبيق على المسودة».</Hint>
      {note ? <Notice tone={note.tone}>{note.t}</Notice> : null}
      {!res ? (
        <>
          <Title>ماذا يفعل التوليد؟</Title>
          <SelectField label="الوضع" value={mode} onChange={(v) => setMode(v as "fill" | "redistribute")} options={[{ value: "fill", label: "إكمال الخانات الناقصة مع حفظ كل الحصص الحالية" }, { value: "redistribute", label: "إعادة توزيع الحصص غير المثبتة (المثبتة 📌 تبقى)" }]} />
          <SelectField label="أولوية التفضيلات" value={prio} onChange={setPrio} options={Object.entries(PRIORITY).map(([k, v]) => ({ value: k, label: v.label }))} />
          <SelectField label="مهلة البحث" value={limit} onChange={setLimit} options={["10", "20", "45", "90"].map((s) => ({ value: s, label: `${s} ثانية` }))} />
          <SCard>
            <Title>فحص الجاهزية</Title>
            {input.loading ? <DataState loading /> : input.error ? <DataState error onRetry={input.reload} /> : !issues.length ? (
              <AppText color={T.primary} style={{ fontSize: 12.5, lineHeight: 19 }}>✓ لا توجد مشكلات أولية. اجتياز الفحص لا يضمن إمكانية الحل الكامل.</AppText>
            ) : issues.map((i, k) => <AppText key={k} color={i.level === "block" ? T.danger : T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{i.level === "block" ? "✕ يمنع التوليد: " : "⚠ تنبيه: "}{i.text}</AppText>)}
          </SCard>
          {busy ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }} accessibilityRole="progressbar">
              <ActivityIndicator color={T.primary} />
              <AppText color={T.text2} style={{ fontSize: 13, lineHeight: 20 }}>جارٍ التوليد… قد يستغرق حتى {limit} ثانية.</AppText>
            </View>
          ) : <StaffActions><StaffBtn title="بدء التوليد" disabled={!input.data || blocks.length > 0} onPress={start} /></StaffActions>}
        </>
      ) : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <SBadge label={STATUS[res.status].label} tone={STATUS[res.status].tone} />
            <Hint>{res.slots.length} حصة جديدة — {(res.ms / 1000).toFixed(1)} ث</Hint>
          </View>
          <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{res.note}</AppText>
          <Banner tone={indep.length ? "danger" : "ok"}>{indep.length ? `✕ الفحص المستقل للنتيجة: ${indep.length} مخالفة` : "✓ الفحص المستقل للنتيجة: بلا مخالفات إلزامية"}</Banner>
          {indep.slice(0, 10).map((x) => <AppText key={x} color={T.danger} style={{ fontSize: 12, lineHeight: 18 }}>{x}</AppText>)}
          <SCard>
            <Title>المقررات: المطلوب والموزع ({res.perCourse.filter((p) => p.placed < p.required || !!p.reason).length} ناقص)</Title>
            {[...res.perCourse].sort((a, b) => (a.placed >= a.required ? 1 : 0) - (b.placed >= b.required ? 1 : 0)).map((p) => (
              <AppText key={p.course_id} color={p.placed < p.required ? T.danger : T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{p.subject} — {p.section}: المطلوب {p.required}، الموزع {p.placed}{p.reason ? ` — ${p.reason}` : p.placed >= p.required ? " ✓" : ""}</AppText>
            ))}
          </SCard>
          <SCard>
            <Title>أنصبة المعلمين قبل التوزيع وبعده</Title>
            {res.teacherLoads.map((t) => <AppText key={t.teacher_id} color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{t.name}: النصاب {t.weekly_max ?? "غير محدد"}، قبل {t.before}، بعد {t.after}</AppText>)}
          </SCard>
          <SCard>
            <Title>تفضيلات غير محققة ({res.softMisses.length})</Title>
            {res.softMisses.map((x) => <AppText key={x} color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>☆ {x}</AppText>)}
            {!res.softMisses.length ? <Hint>لا توجد.</Hint> : null}
          </SCard>
          <StaffActions>
            <StaffBtn title="تطبيق على المسودة" disabled={busy || !res.slots.length || indep.length > 0} onPress={apply} />
            <StaffBtn title="إعادة التوليد" variant="secondary" disabled={busy} onPress={async () => { await ignore(); await start(); }} />
            <StaffBtn title="تجاهل" variant="ghost" disabled={busy} onPress={ignore} />
          </StaffActions>
        </>
      )}
      {ask.node}
    </FormSheet>
  );
};
