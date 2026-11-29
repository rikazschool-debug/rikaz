import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../components/ui";
import { Button, TextField, Chips, DataState, Panel, SubScreen, TC as COLORS } from "../../components/teacher/TInner";
import { createExam, fetchExamCourses } from "../../api/teacher";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { fromIso, riyadhIso } from "../../lib/homeworkRules";
import { blankQuestion, CHOICE_Q, EXAM_DELIVERY, examArgs, examFormError, examTotal, rotateForm, QUESTION_TYPES, withType, type ExamDelivery, type ExamForm, type ExamQuestion } from "../../lib/examRules";
import { AudiencePicker, Select, IconField, Toggle, When } from "./NewHomework";
import { fetchHomeworkForEdit } from "../../api/homework";
import { fetchExamPaper } from "../../api/staff-learning";
import { CalendarCheck, CalendarDays, Clock, Star, Timer } from "../../lib/icons";
import { nextDays } from "../../lib/homeworkRules";
import { riyadhToday } from "../../lib/studentData";
import { formatAcademicYear } from "../staff/academic/academicData";
import { SPACING } from "../../theme/tokens";

/** «8:20 ص» — تنسيق الساعة كما في التصميم. */
const h12 = (t: string) => { const [h, m] = t.split(":").map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, "0")} ${(h ?? 0) < 12 ? "ص" : "م"}`; };

/** محرر سؤال واحد: النوع، النص، الدرجة، ثم البدائل والإجابة الصحيحة أو الإجابة النموذجية. */
const QuestionEditor: React.FC<{ q: ExamQuestion; i: number; delivery: ExamDelivery; onChange: (q: ExamQuestion) => void; onRemove?: () => void; onMove?: (d: -1 | 1) => void }> = ({ q, i, delivery, onChange, onRemove, onMove }) => {
  const types = Object.entries(QUESTION_TYPES).filter(([k]) => delivery !== "bubble" || ["single", "truefalse"].includes(k));
  const choice = CHOICE_Q.includes(q.type);
  const toggle = (j: number) => onChange({ ...q, correct: q.type === "multiple" ? (q.correct.includes(j) ? q.correct.filter((n) => n !== j) : [...q.correct, j]) : [j] });
  return (
    <Panel style={styles.card}>
      <View style={styles.head}>
        <AppText variant="bodyStrong" weight="extrabold" style={styles.flex}>{`السؤال ${i + 1}`}</AppText>
        {onMove ? <Button title="↑" variant="ghost" onPress={() => onMove(-1)} accessibilityHint="نقل السؤال للأعلى" /> : null}
        {onMove ? <Button title="↓" variant="ghost" onPress={() => onMove(1)} accessibilityHint="نقل السؤال للأسفل" /> : null}
        {onRemove ? <Button title="حذف" variant="ghost" onPress={onRemove} /> : null}
      </View>
      <Chips label={`نوع السؤال ${i + 1}`} value={q.type} onChange={(t) => onChange(withType(q, t))} items={types.map(([key, label]) => ({ key, label }))} />
      <TextField label="نص السؤال" value={q.prompt} onChangeText={(v) => onChange({ ...q, prompt: v })} multiline maxLength={4000} />
      <TextField label="الدرجة" value={String(q.points || "")} onChangeText={(v) => onChange({ ...q, points: Number(v) || 0 })} keyboardType="decimal-pad" ltr />
      {choice ? (
        <View style={styles.gapSm}>
          <AppText variant="label" weight="bold">{q.type === "multiple" ? "البدائل — اضغط على كل إجابة صحيحة" : "البدائل — اضغط على الإجابة الصحيحة"}</AppText>
          {q.options.map((o, j) => (
            <View key={j} style={styles.optRow}>
              <Pressable accessibilityRole={q.type === "multiple" ? "checkbox" : "radio"} accessibilityState={{ checked: q.correct.includes(j) }} accessibilityLabel={`البديل ${j + 1} صحيح`} onPress={() => toggle(j)} style={[styles.mark, q.correct.includes(j) && styles.markOn]} />
              <View style={styles.flex}>
                {q.type === "truefalse" ? <AppText variant="body">{o}</AppText> : <TextField label={`البديل ${j + 1}`} value={o} onChangeText={(v) => onChange({ ...q, options: q.options.map((x, k) => (k === j ? v : x)) })} maxLength={500} />}
              </View>
              {q.type !== "truefalse" && q.options.length > 2 ? <Button title="×" variant="ghost" accessibilityHint="حذف البديل" onPress={() => onChange({ ...q, options: q.options.filter((_, k) => k !== j), correct: q.correct.filter((n) => n !== j).map((n) => (n > j ? n - 1 : n)) })} /> : null}
            </View>
          ))}
          {q.type !== "truefalse" && q.options.length < 6 ? <Button title="إضافة بديل" variant="secondary" onPress={() => onChange({ ...q, options: [...q.options, ""] })} /> : null}
        </View>
      ) : (
        <TextField label={q.type === "essay" ? "الإجابة النموذجية / نقاط التصحيح" : "الإجابة النموذجية"} value={q.answer} onChangeText={(v) => onChange({ ...q, answer: v })} multiline={q.type === "essay"} maxLength={4000} ltr={q.type === "numeric"} keyboardType={q.type === "numeric" ? "decimal-pad" : undefined} />
      )}
    </Panel>
  );
};

/** إنشاء اختبار كما في المنصة: البيانات، الاستهداف، الأسئلة، ثم حفظ مسودة أو نشر. النماذج تُولَّد في الخادم. */
export const NewTest: React.FC<{ onBack: () => void; onCreated: (id: string, msg: string) => void; preview?: Partial<ExamForm>; previewQs?: ExamQuestion[]; editId?: string | null }> = ({ onBack, onCreated, preview, previewQs, editId }) => {
  const { active } = useAuth();
  const courses = useLoad(() => fetchExamCourses(active?.schoolId ?? ""), [active?.schoolId]);
  const [stage, setStage] = useState("");
  const [grade, setGrade] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [pf, setPf] = useState(0);
  const [f, setF] = useState<ExamForm>({ course_id: "", title: "", instructions: "", delivery: "online", from: { d: nextDays(riyadhToday(), 21)[1] ?? riyadhToday(), t: "08:00" }, due: { d: nextDays(riyadhToday(), 21)[1] ?? riyadhToday(), t: "23:59" }, duration: "45", count: "1", audience: "all", students: [], ...preview });
  const [qs, setQs] = useState<ExamQuestion[]>(previewQs ?? [blankQuestion()]);
  const editing = !!editId;
  const existing = useLoad(async () => {
    if (!editId) return null;
    const [h, p] = await Promise.all([fetchHomeworkForEdit(editId), fetchExamPaper(editId)]);
    return { h, p };
  }, [editId]);
  const loaded = React.useRef(false);
  React.useEffect(() => {
    if (!existing.data || loaded.current) return;
    loaded.current = true;
    const { h, p } = existing.data;
    setF({ course_id: h.course_id, title: h.title, instructions: h.instructions ?? "", delivery: (p.delivery as ExamDelivery) ?? "online", from: fromIso(h.available_from), due: fromIso(h.due_at), duration: p.duration_minutes?.toString() ?? "", count: String((p.forms ?? []).length || 1), audience: h.audience === "selected" ? "selected" : "all", students: h.selected_students ?? [] });
    setQs((p.questions as ExamQuestion[])?.length ? (p.questions as ExamQuestion[]) : [blankQuestion()]);
  }, [existing.data]);
  const [busy, setBusy] = useState<"draft" | "pub" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const set = <K extends keyof ExamForm>(k: K, v: ExamForm[K]) => setF((p) => ({ ...p, [k]: v }));
  const days = React.useMemo(() => nextDays(riyadhToday(), 21), []);
  const [subject, setSubject] = useState("");
  const all = courses.data ?? [];
  const stages = [...new Map(all.filter((c) => c.stage_id).map((c) => [c.stage_id, c.stage])).entries()];
  const grades = [...new Map(all.filter((c) => (!stage || c.stage_id === stage) && c.grade_id).map((c) => [c.grade_id, c.grade])).entries()];
  const list = all.filter((c) => (!stage || c.stage_id === stage) && (!grade || c.grade_id === grade));
  const subjects = [...new Set(list.map((c) => c.subject))];
  const subj = subject || list.find((c) => c.id === f.course_id)?.subject || subjects[0] || "";
  const sections = list.filter((c) => c.subject === subj);
  React.useEffect(() => { if (!editing && !f.course_id && sections[0]) setF((p) => ({ ...p, course_id: sections[0]!.id })); }, [sections.length, subj]); // eslint-disable-line react-hooks/exhaustive-deps
  const scheduled = !!f.from && (riyadhIso(f.from) ?? "") > new Date().toISOString();
  const move = (i: number, d: -1 | 1) => setQs((p) => { const j = i + d; if (j < 0 || j >= p.length) return p; const n = [...p]; [n[i], n[j]] = [n[j]!, n[i]!]; return n; });
  const save = async (publish: boolean) => {
    const e = examFormError(f, qs);
    if (e) return setErr(e);
    setBusy(publish ? "pub" : "draft"); setErr(null);
    try {
      const r = await createExam({ ...examArgs(f, qs), _id: editId ?? null }, publish);
      onCreated(r.id, !publish ? "حُفظت مسودة الاختبار والأسئلة والنماذج دون نشر" : r.published === "scheduled" ? "جُدول الاختبار وسيظهر للطلاب في وقت البداية" : "نُشر الاختبار وأُبلغ الطلاب وأولياء أمورهم");
    } catch (x) {
      const id = (x as { id?: string }).id;
      if (id) onCreated(id, `حُفظت المسودة لكن تعذر النشر: ${errorText((x as { cause?: unknown }).cause)}`);
      else setErr(errorText(x));
    } finally { setBusy(null); }
  };
  if (showPreview) {
    const forms = Math.max(1, Math.min(3, Number(f.count) || 1));
    const rq = rotateForm(qs, Math.min(pf, forms - 1));
    return (
      <SubScreen title="نسخة الطالب" eyebrow={editing ? "تعديل مسودة الاختبار" : "اختبار جديد"} onBack={() => setShowPreview(false)}>
        <Chips label="معاينة النموذج" value={String(Math.min(pf, forms - 1))} onChange={(v) => setPf(Number(v))} items={Array.from({ length: forms }, (_, i) => ({ key: String(i), label: `نموذج ${["أ", "ب", "ج"][i]}` }))} />
        <Panel style={styles.gapSm}>
          <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 20, lineHeight: 28 }}>{f.title || "اختبار بلا اسم"}</AppText>
          {f.instructions ? <AppText color="#0F2A25" style={{ fontSize: 14, lineHeight: 22 }}>{f.instructions}</AppText> : null}
          {rq.map((q, i) => (
            <View key={i} style={styles.pv}>
              <AppText weight="bold" color="#0F2A25" style={{ fontSize: 14.5, lineHeight: 22 }}>{`${i + 1}. ${q.prompt} (${q.points} درجة)`}</AppText>
              {CHOICE_Q.includes(q.type) ? q.options.map((o, j) => <AppText key={j} color="#0F2A25" style={{ fontSize: 13.5, lineHeight: 21 }}>{`${String.fromCharCode(65 + j)}. ${o}`}</AppText>) : <View style={styles.line} />}
            </View>
          ))}
          {examFormError(f, qs) ? <Notice tone="error">{examFormError(f, qs)!}</Notice> : null}
          <Button title="عودة للتعديل" variant="secondary" onPress={() => setShowPreview(false)} />
        </Panel>
      </SubScreen>
    );
  }
  return (
    <SubScreen title={editing ? "تعديل مسودة الاختبار" : "اختبار جديد"} eyebrow={editing ? "الأوقات بتوقيت المدرسة (الرياض)" : "جدولة اختبار لطلاب شعبتك"} onBack={onBack}>
      <DataState loading={courses.loading || (editing && existing.loading)} error={courses.error ?? existing.error} empty={!courses.data?.length} emptyTitle="لا توجد مقررات بتكليف ساري لك" emptyHint="يُنشأ الاختبار فقط على مقرر اعتُمد تكليفك به." onRetry={() => { courses.reload(); existing.reload(); }}>
        {existing.data && existing.data.h.status !== "draft" ? <Notice tone="info">هذا الاختبار ليس مسودة قابلة للتعديل</Notice> : null}
        <TextField label="عنوان الاختبار" value={f.title} onChangeText={(v) => set("title", v)} maxLength={200} />
        {all.length ? (
          <View style={styles.pair}>
            <View style={styles.flex}><Select label="المرحلة" value={stage} options={[{ key: "", label: "كل المراحل المخوّلة" }, ...stages.map(([k, l]) => ({ key: k, label: l }))]} onChange={(k) => { setStage(k); setGrade(""); setSubject(""); setF((p) => ({ ...p, course_id: "", students: [] })); }} /></View>
            <View style={styles.flex}><Select label="الصف" value={grade} options={[{ key: "", label: "كل الصفوف المخوّلة" }, ...grades.map(([k, l]) => ({ key: k, label: l }))]} onChange={(k) => { setGrade(k); setSubject(""); setF((p) => ({ ...p, course_id: "", students: [] })); }} /></View>
          </View>
        ) : null}
        <View style={styles.pair}>
          <View style={styles.flex}><Select label="المادة" value={subj} options={subjects.map((x) => ({ key: x, label: x }))} onChange={(k) => { setSubject(k); setF((p) => ({ ...p, course_id: list.find((c) => c.subject === k)?.id ?? "", students: [] })); }} /></View>
          <View style={styles.flex}><Select label="الشعبة" value={f.course_id} options={sections.map((c) => ({ key: c.id, label: `الصف ${c.section}` }))} onChange={(k) => setF((p) => ({ ...p, course_id: k, students: [] }))} /></View>
        </View>
        <View style={styles.pair}>
          <View style={styles.flex}><Select label="التاريخ" value={f.from?.d ?? ""} icon={<CalendarDays size={18} color="#0F5145" />} options={days.map((d) => ({ key: d, label: d.replace(/-/g, "/") }))} onChange={(k) => setF((p) => ({ ...p, from: { d: k, t: p.from?.t ?? "08:00" }, due: { d: k, t: "23:59" } }))} /></View>
          <View style={styles.flex}><Select label="وقت البدء" value={f.from?.t ?? ""} icon={<Clock size={18} color="#0F5145" />} options={[...new Set(["07:00", "07:30", "08:00", "08:20", "08:40", "09:00", "09:30", "10:00", "11:00", "12:00", f.from?.t ?? ""])].filter(Boolean).sort().map((t) => ({ key: t, label: h12(t) }))} onChange={(k) => setF((p) => ({ ...p, from: { d: p.from?.d ?? days[1] ?? days[0]!, t: k } }))} /></View>
        </View>
        {(() => { const c = all.find((x) => x.id === f.course_id); return c && (c.year || c.term) ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>{[c.year ? formatAcademicYear(c.year) : "", c.term].filter(Boolean).join(" · ")}</AppText> : null; })()}
        <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>طريقة تقديم الاختبار</AppText>
        <Chips label="طريقة تقديم الاختبار" value={f.delivery} onChange={(v) => set("delivery", v as ExamDelivery)} items={Object.entries(EXAM_DELIVERY).map(([key, label]) => ({ key, label }))} />
        <When label="نهاية الاختبار" value={f.due} onChange={(v) => set("due", v)} />
        <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13, lineHeight: 20 }}>النماذج</AppText>
        <Chips label="النماذج" value={f.count} onChange={(v) => set("count", v)} items={[{ key: "1", label: "أ" }, { key: "2", label: "أ، ب" }, { key: "3", label: "أ، ب، ج" }]} />
        <AudiencePicker searchable course={list.find((c) => c.id === f.course_id)} audience={f.audience} students={f.students} onChange={(a, st) => setF((p) => ({ ...p, audience: a, students: st }))} />
        <View style={styles.pair}>
          <View style={styles.flex}><IconField label="المدة (دقيقة)" icon={<Timer size={18} color="#0F5145" />} value={f.duration} onChangeText={(v) => set("duration", v)} keyboardType="number-pad" /></View>
          <View style={styles.flex}><IconField label="الدرجة العظمى" icon={<Star size={18} color="#0F5145" />} value={String(examTotal(qs))} editable={false} /></View>
        </View>
        <TextField label="تعليمات الاختبار" value={f.instructions} onChangeText={(v) => set("instructions", v)} multiline maxLength={8000} />
        <View style={styles.head}>
          <AppText variant="bodyStrong" weight="extrabold" style={styles.flex}>{`الأسئلة · ${qs.length} · ${examTotal(qs)} درجة`}</AppText>
        </View>
        {qs.map((q, i) => (
          <QuestionEditor key={i} q={q} i={i} delivery={f.delivery} onChange={(n) => setQs((p) => p.map((x, j) => (j === i ? n : x)))}
            onRemove={qs.length > 1 ? () => setQs((p) => p.filter((_, j) => j !== i)) : undefined} onMove={qs.length > 1 ? (d) => move(i, d) : undefined} />
        ))}
        <Button title="إضافة سؤال" variant="secondary" onPress={() => setQs((p) => [...p, blankQuestion()])} />
        {err ? <Notice tone="error">{err}</Notice> : null}
        <Button title="جدولة الاختبار" icon={CalendarCheck} loading={busy === "pub"} disabled={!!busy || !f.course_id} onPress={() => void save(true)} />
        <View style={styles.pair}>
          <View style={styles.flex}><Button title="معاينة نسخة الطالب" variant="secondary" disabled={!!busy} onPress={() => setShowPreview(true)} /></View>
          <View style={styles.flex}><Button title="حفظ مسودة" variant="secondary" loading={busy === "draft"} disabled={!!busy} onPress={() => void save(false)} /></View>
        </View>
      </DataState>
    </SubScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pv: { gap: 6, borderBottomWidth: 1, borderBottomColor: "#EDF3F0", paddingBottom: 12 },
  line: { height: 48, borderBottomWidth: 1, borderStyle: "dashed", borderBottomColor: "#C9D8D2" },
  gapSm: { gap: SPACING.sm },
  pair: { flexDirection: "row", gap: SPACING.md, alignItems: "flex-end" },
  seg: { flexDirection: "row", backgroundColor: "#E6F1EC", borderRadius: 22, padding: 4 },
  segItem: { flex: 1, minHeight: 44, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: "#0F5145" },
  switchCard: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, backgroundColor: "#FFFFFF" },
  card: { paddingVertical: SPACING.md, gap: SPACING.sm },
  head: { flexDirection: "row", alignItems: "center", gap: SPACING.xs },
  optRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  mark: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: COLORS.border },
  markOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
});
