/** قواعد إعداد الاختبار منقولة من نموذج الاختبار في المنصة (exam-model). الخادم يبقى الحَكَم. */
import { riyadhIso } from "./homeworkRules";
import { lazyList, lazyRecord } from "../i18n/lazy";
import { t as tg } from "../i18n/pure";

export const QUESTION_TYPES: Record<string, string> = lazyRecord("examType", ["single", "multiple", "truefalse", "short", "essay", "fill", "match", "numeric", "order"]);
export const CHOICE_Q = ["single", "multiple", "truefalse"];
export type ExamQuestion = { type: string; prompt: string; points: number; options: string[]; correct: number[]; answer: string };
export type ExamDelivery = "online" | "paper" | "bubble";
export const EXAM_DELIVERY: Record<ExamDelivery, string> = lazyRecord("examDelivery", ["online", "paper", "bubble"]);

export const blankQuestion = (): ExamQuestion => ({ type: "single", prompt: "", points: 1, options: ["", "", "", ""], correct: [0], answer: "" });

/** تغيير نوع السؤال يضبط البدائل: صح/خطأ ببديلين ثابتين، والاختياري يحتفظ ببدائله، والبقية بلا بدائل. */
export function withType(q: ExamQuestion, type: string): ExamQuestion {
  if (type === "truefalse") return { ...q, type, options: [tg("exam.true"), tg("exam.false")], correct: [q.correct[0] === 1 ? 1 : 0] };
  if (type === "single" || type === "multiple") {
    const options = q.type === "single" || q.type === "multiple" ? q.options : ["", "", "", ""];
    return { ...q, type, options, correct: type === "single" ? [q.correct[0] ?? 0].filter((n) => n < options.length) : q.correct.filter((n) => n < options.length) };
  }
  return { ...q, type, options: [], correct: [] };
}

export function validateQuestions(questions: ExamQuestion[], delivery: ExamDelivery): string | null {
  if (!questions.length) return tg("exam.addQ");
  if (delivery === "bubble" && questions.length > 35) return tg("exam.bubbleMax");
  for (const [i, q] of questions.entries()) {
    if (!q.prompt.trim() || !Number.isFinite(q.points) || q.points <= 0) return tg("exam.qPoints", { n: i + 1 });
    if (delivery === "bubble" && !["single", "truefalse"].includes(q.type)) return tg("exam.bubbleOne");
    if (CHOICE_Q.includes(q.type)) {
      if (q.options.length < 2 || q.options.length > 6 || q.options.some((o) => !o.trim())) return tg("exam.qOptions", { n: i + 1 });
      if (!q.correct.length || new Set(q.correct).size !== q.correct.length || q.correct.some((n) => !Number.isInteger(n) || n < 0 || n >= q.options.length) || (q.type !== "multiple" && q.correct.length !== 1))
        return tg("exam.qCorrect", { n: i + 1 });
    } else if (!q.answer.trim()) return tg("exam.qModel", { n: i + 1 });
  }
  return null;
}

export const examTotal = (qs: ExamQuestion[]) => qs.reduce((n, q) => n + (Number.isFinite(q.points) ? q.points : 0), 0);

type When = { d: string; t: string } | null;
export type ExamForm = {
  course_id: string; title: string; instructions: string; delivery: ExamDelivery; from: When; due: When; duration: string; count: string;
  audience: "all" | "selected"; students: string[];
};

export function examFormError(f: ExamForm, qs: ExamQuestion[], now = Date.now()): string | null {
  if (!f.title.trim()) return tg("exam.name");
  if (!f.course_id) return tg("exam.course");
  if (!f.due) return tg("exam.due");
  const due = Date.parse(riyadhIso(f.due)!);
  if (due <= now) return tg("exam.dueFuture");
  if (f.from && Date.parse(riyadhIso(f.from)!) >= due) return tg("exam.afterStart");
  if (f.duration && !(Number.isInteger(Number(f.duration)) && Number(f.duration) >= 1 && Number(f.duration) <= 300)) return tg("exam.duration");
  if (!(Number.isInteger(Number(f.count)) && Number(f.count) >= 1 && Number(f.count) <= 4)) return tg("exam.forms");
  if (f.audience === "selected" && !f.students.length) return tg("exam.students");
  return validateQuestions(qs, f.delivery);
}

/** نفس معاملات exam_draft_save في المنصة: الدرجة الكاملة = مجموع درجات الأسئلة، ومحاولة واحدة. */
export function examArgs(f: ExamForm, qs: ExamQuestion[]) {
  return {
    _id: null,
    _d: {
      course_id: f.course_id, title: f.title.trim(), instructions: f.instructions, submission_types: f.delivery === "online" ? ["text"] : ["paper"],
      available_from: riyadhIso(f.from), due_at: riyadhIso(f.due), late_policy: "none", max_score: examTotal(qs), criteria: [],
      allow_resubmit: false, max_attempts: 1, audience: f.audience, students: f.audience === "selected" ? f.students : [],
    },
    _questions: qs.map((q) => (CHOICE_Q.includes(q.type) ? { ...q, answer: "" } : { ...q, options: [], correct: [] })),
    _delivery: f.delivery, _duration: f.duration ? Number(f.duration) : null, _count: Number(f.count),
  };
}

/** موعد ISO إلى يوم وساعة بتوقيت المدرسة (الرياض +03:00) لعرضه في منتقي الموعد. */
export function toRiyadhPick(iso: string | null | undefined): { d: string; t: string } | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  const r = new Date(ms + 3 * 36e5).toISOString();
  return { d: r.slice(0, 10), t: r.slice(11, 16) };
}

/** نسخة النموذج: تدوير الأسئلة والبدائل كما في rotateForm بالمنصة (معاينة نسخة الطالب). */
export function rotateForm(questions: ExamQuestion[], shift: number): ExamQuestion[] {
  return questions.map((_, i) => {
    const q = questions[(i + shift) % questions.length];
    if (!q) return blankQuestion();
    if (!["single", "multiple"].includes(q.type)) return { ...q, options: [...q.options], correct: [...q.correct] };
    return { ...q, options: q.options.map((_o, j) => q.options[(j + shift) % q.options.length] ?? ""), correct: q.correct.map((j) => (j - (shift % q.options.length) + q.options.length) % q.options.length) };
  });
}
