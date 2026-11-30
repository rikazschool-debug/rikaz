import { tl, lazyObj } from "../i18n/lib";
/** قواعد التسليم والتصحيح منقولة من صفحة الواجب في المنصة (بلا React). الخادم يبقى الحَكَم. */
export type Att = { id: string; attempt_no: number; kind?: string | null; submitted_at: string; is_late?: boolean | null; body?: string | null; link_url?: string | null; note?: string | null };
export type Grade = { id: string; status: string; score?: number | null; feedback?: string | null; attempt_no?: number | null; needs_review?: boolean | null; published_at?: string | null; exam_reviewed_at?: string | null; exam_approved_at?: string | null; rev?: number | null; criteria_scores?: number[] | null };
export type Sub = { id: string; status: string; attempt_count?: number | null; returned_reason?: string | null };
export type TargetRow = { student_id: string; name: string; removed_at?: string | null; join_status?: string | null; sub: Sub | null; atts: Att[]; grade: Grade | null };

export const GRADE_STATUS = lazyObj<Record<string, string>>(() => ({ none: tl("لم يُصحح"), in_progress: tl("قيد التصحيح"), graded: tl("مصحح"), published: tl("منشور") }));
export type GradeFilter = "all" | "missing" | "late" | "returned" | "to_grade" | "to_publish";

export const submitted = (r: TargetRow) => (r.sub?.attempt_count ?? 0) > 0;
export const needsGrade = (r: TargetRow) =>
  submitted(r) && r.sub!.status !== "returned" && (!r.grade || r.grade.status === "in_progress" || !!r.grade.needs_review);
export const readyToPublish = (r: TargetRow, isTest: boolean) =>
  r.grade?.status === "graded" && !r.grade.needs_review && (!isTest || !!r.grade.exam_approved_at);

export function filterRows(rows: TargetRow[], f: GradeFilter, isTest: boolean): TargetRow[] {
  const live = rows.filter((r) => !["pending", "declined"].includes(r.join_status ?? ""));
  const fn: Record<GradeFilter, (r: TargetRow) => boolean> = {
    all: () => true,
    missing: (r) => !submitted(r) && !r.removed_at,
    late: (r) => r.atts.some((a) => !!a.is_late),
    returned: (r) => r.sub?.status === "returned",
    to_grade: needsGrade,
    to_publish: (r) => readyToPublish(r, isTest),
  };
  return live.filter(fn[f]);
}

/** الدرجة رقم بين 0 والحد الأعلى؛ غير ذلك يُرفض قبل الإرسال. */
export function scoreError(v: string, max: number): string | null {
  if (!v.trim()) return tl("أدخل الدرجة");
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) return `${tl("الدرجة بين")} 0 ${tl("و")}${max}`;
  return null;
}
export const criteriaTotal = (vals: string[]) => vals.reduce((s, x) => s + (Number(x) || 0), 0);

/** الروابط تُفتح فقط إن كانت http/https. */
export function safeLink(u?: string | null): string | null {
  if (!u) return null;
  try { const p = new URL(u.trim()); return p.protocol === "https:" || p.protocol === "http:" ? p.toString() : null; } catch { return null; }
}
export const submitLabel = (attempts: number) => (attempts > 0 ? tl("إعادة التسليم") : tl("تسليم الواجب"));

/** إجابات الاختبار بنفس ترتيب الأسئلة: الاختيارية مصفوفة أرقام، والبقية نص؛ غير المجاب يُرسل فارغًا. */
export const CHOICE_TYPES = ["single", "multiple", "truefalse"];
export function examAnswers(qs: { type: string }[], a: Record<number, number[] | string>): (number[] | string)[] {
  return qs.map((q, i) => a[i] ?? (CHOICE_TYPES.includes(q.type) ? [] : ""));
}
export function toggleChoice(type: string, old: number[] | string | undefined, j: number): number[] {
  const cur = Array.isArray(old) ? old : [];
  if (type !== "multiple") return [j];
  return cur.includes(j) ? cur.filter((n) => n !== j) : [...cur, j];
}
export const unanswered = (qs: { type: string }[], a: Record<number, number[] | string>) =>
  examAnswers(qs, a).filter((x) => (Array.isArray(x) ? !x.length : !x.trim())).length;

/* ---------- إنشاء واجب (نفس حمولة save_homework في المنصة) ---------- */
export type HwForm = {
  course_id: string; title: string; instructions: string; types: string[]; from: { d: string; t: string } | null; due: { d: string; t: string } | null;
  late_policy: "none" | "allow" | "until"; late_until: { d: string; t: string } | null; graded: boolean; max_score: string; allow_resubmit: boolean; max_attempts: string;
  audience?: "all" | "selected"; students?: string[]; criteria?: { label: string; max: string }[];
  grading_notes?: string; remind_hours?: string; file_max_mb?: string;
};
/** وقت المدرسة (الرياض +03:00) إلى ISO؛ بلا اختيار = null. */
export const riyadhIso = (v: { d: string; t: string } | null) => (v ? new Date(`${v.d}T${v.t}:00+03:00`).toISOString() : null);
export function nextDays(today: string, n: number): string[] {
  const base = Date.parse(today + "T00:00:00Z");
  return Array.from({ length: n }, (_, i) => new Date(base + i * 864e5).toISOString().slice(0, 10));
}
export function hwFormError(f: HwForm, now = Date.now()): string | null {
  if (!f.course_id) return tl("اختر المقرر");
  if (!f.title.trim()) return tl("اكتب عنوان الواجب");
  if (!f.types.length) return tl("اختر طريقة تسليم واحدة على الأقل");
  if (!f.due) return tl("حدد موعد التسليم");
  const due = Date.parse(riyadhIso(f.due)!);
  if (due <= now) return tl("موعد التسليم يجب أن يكون في المستقبل");
  if (f.from && Date.parse(riyadhIso(f.from)!) >= due) return tl("وقت الإتاحة يجب أن يسبق موعد التسليم");
  if (f.late_policy === "until" && (!f.late_until || Date.parse(riyadhIso(f.late_until)!) <= due)) return tl("الموعد النهائي للتأخر يجب أن يكون بعد موعد التسليم");
  if (f.graded && !(Number(f.max_score) > 0)) return tl("الدرجة الكاملة يجب أن تكون أكبر من صفر");
  if (f.allow_resubmit && !(Number.isInteger(Number(f.max_attempts)) && Number(f.max_attempts) >= 2)) return tl("عدد المحاولات 2 أو أكثر");
  if (f.audience === "selected" && !f.students?.length) return tl("اختر طالبًا واحدًا على الأقل");
  const crit = usedCriteria(f);
  if (crit.some((c) => !(Number(c.max) > 0))) return tl("درجة كل معيار يجب أن تكون أكبر من صفر");
  if (crit.length && criteriaTotal(crit.map((c) => c.max)) !== Number(f.max_score)) return tl("مجموع درجات المعايير يجب أن يساوي الدرجة الكاملة");
  return null;
}
/** المعايير المعبّأة فقط، وتُهمل إن كان الواجب بلا درجة. */
export const usedCriteria = (f: HwForm) => (f.graded ? (f.criteria ?? []).filter((c) => c.label.trim()) : []);
export function hwPayload(f: HwForm) {
  return {
    course_id: f.course_id, title: f.title.trim(), instructions: f.instructions, grading_notes: f.grading_notes ?? "", submission_types: f.types,
    available_from: riyadhIso(f.from), due_at: riyadhIso(f.due), late_policy: f.late_policy, late_until: f.late_policy === "until" ? riyadhIso(f.late_until) : null,
    max_score: f.graded ? f.max_score : null, criteria: usedCriteria(f).map((c) => ({ label: c.label.trim(), max: Number(c.max) })),
    allow_resubmit: f.allow_resubmit, max_attempts: f.allow_resubmit ? Number(f.max_attempts) : 1,
    audience: f.audience ?? "all", students: f.audience === "selected" ? f.students ?? [] : [], remind_hours: f.remind_hours || null, file_max_bytes: f.file_max_mb ? Math.round(Number(f.file_max_mb) * 1048576) : null,
  };
}

/** ISO إلى {يوم، ساعة} بتوقيت الرياض (نفس toLocalInput في المنصة). */
export function fromIso(v: string | null | undefined): { d: string; t: string } | null {
  if (!v) return null;
  const x = new Date(new Date(v).getTime() + 3 * 3600_000).toISOString();
  return { d: x.slice(0, 10), t: x.slice(11, 16) };
}
/** صف الواجب المحفوظ إلى نموذج التعديل (نفس تعبئة صفحة التعديل في المنصة). */
export function hwFormFromRow(h: { course_id: string; title: string; instructions: string | null; grading_notes: string | null; submission_types: string[]; available_from: string | null; due_at: string; late_policy: string; late_until: string | null; max_score: number | null; criteria: { label: string; max: number }[] | null; allow_resubmit: boolean; max_attempts: number; audience: string; selected_students: string[] | null; remind_hours: number | null; file_max_bytes: number | null }): HwForm {
  return {
    course_id: h.course_id, title: h.title, instructions: h.instructions ?? "", types: h.submission_types, from: fromIso(h.available_from), due: fromIso(h.due_at),
    late_policy: h.late_policy as HwForm["late_policy"], late_until: fromIso(h.late_until), graded: h.max_score != null, max_score: h.max_score?.toString() ?? "10",
    allow_resubmit: h.allow_resubmit, max_attempts: String(h.max_attempts), audience: h.audience === "selected" ? "selected" : "all", students: h.selected_students ?? [],
    criteria: (h.criteria ?? []).map((c) => ({ label: c.label, max: String(c.max) })), grading_notes: h.grading_notes ?? "", remind_hours: h.remind_hours?.toString() ?? "",
    file_max_mb: h.file_max_bytes ? String(h.file_max_bytes / 1048576) : "",
  };
}
export const HW_EVENT_LABEL = lazyObj<Record<string, string>>(() => ({ created: tl("إنشاء"), published: tl("نشر"), scheduled: tl("جدولة"), revised: tl("تعديل بعد النشر"), extended_all: tl("تمديد للجميع"), extended_student: tl("تمديد لطالب"),
  submitted: tl("تسليم"), returned: tl("إعادة للاستكمال"), paper_recorded: tl("تسجيل تسليم ورقي"), result_published: tl("حفظ تصحيح وإظهار الدرجة"), result_corrected: tl("تعديل درجة ظاهرة"), legacy_revealed: tl("إظهار تصحيح محفوظ قبل التبسيط"), copied: tl("نسخ"), late_join_added: tl("إلحاق طالب منضم"), late_join_pending: tl("طالب منضم بانتظار القرار"), late_join_declined: tl("عدم إلحاق منضم"), join_policy: tl("تغيير سياسة المنضمين"), feedback_file_added_after_publish: tl("إضافة مرفق ملاحظات بعد ظهور الدرجة"), feedback_file_removed_after_publish: tl("حذف مرفق ملاحظات بعد ظهور الدرجة"), feedback_file_removed: tl("حذف مرفق ملاحظات"),
  "status:closed": tl("إغلاق"), "status:archived": tl("أرشفة"), "status:cancelled": tl("إلغاء"),
  exam_questions_saved: tl("حفظ الأسئلة"), exam_forms_saved: tl("إعداد النماذج"), exam_result_draft: tl("نتيجة أولية"), exam_result_review: tl("مراجعة النتيجة"), exam_result_approve: tl("اعتماد النتيجة"), exam_paper_recorded: tl("رصد ورقة اختبار") }));
export function hwEventText(e: { action: string; details: { reason?: string; note?: string } | null }, test: boolean): string {
  const base = test && e.action === "legacy_revealed" ? tl("نشر النتيجة") : HW_EVENT_LABEL[e.action] ?? e.action;
  const x = e.details?.reason ? `: ${e.details.reason}` : e.details?.note ? `: ${e.details.note}` : "";
  return base + x;
}
