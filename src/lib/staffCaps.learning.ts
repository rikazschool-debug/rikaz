import type { Role, SchoolPerms } from "../api/types";
import { tl, lazyObj } from "../i18n/lib";

/**
 * صلاحيات الفصول الرقمية والواجبات والاختبارات للكادر الإداري (ws/15).
 * مصدر الويب: src/lib/roles.ts (NAV_BY_ROLE, canAuthorHomework)، routes/app/classrooms.index.tsx،
 * components/homework/list.tsx، components/classroom-room-tabs.ts، lib/workspace-perms.ts.
 * المفاتيح: bt_classroom.view، bt_homework.view، bt_homework.create (حجب/منح أدوات الدور).
 * perms = null: لم تُحمَّل بعد؛ يُطبَّق افتراضي الدور. الخادم يعيد التحقق في كل إجراء.
 */
type P = SchoolPerms | null | undefined;
const has = (p: P, k: string) => !!p?.[k];

/** أدوار NAV_BY_ROLE التي ترى «الفصول الرقمية» (نطاق الإدارة): المدير والوكيل (school_admin)، رئيس القسم، المشرف. */
const CLASSROOM_ROLES: Role[] = ["principal", "vice_principal", "dept_head", "supervisor"];
/** أدوار «مذكرة الواجبات»: school_admin + رئيس القسم والمشرف (شؤون الطلاب والمرشد والصحي والأمن: الاختبارات فقط). */
const HOMEWORK_ROLES: Role[] = ["principal", "vice_principal", "dept_head", "supervisor"];
/** «الاختبارات» تُضاف لكل الأدوار الإدارية (extra في NAV_BY_ROLE). */
const TESTS_ROLES: Role[] = ["principal", "vice_principal", "student_affairs", "dept_head", "supervisor", "counselor", "nurse", "security"];

/** عرض الفصول: الدور الافتراضي أو منحة bt_classroom.view، والحجب bt_classroom.view=false يخفي القسم (web classrooms.index). */
export function canViewClassrooms(role: Role, p: P): boolean {
  if (p && p["bt_classroom.view"] === false) return false;
  return CLASSROOM_ROLES.includes(role) || has(p, "bt_classroom.view");
}
/** عرض مذكرة الواجبات (web list.tsx: bt_homework.view=false يحجب؛ الدور أو المنحة يفتح). */
export function canViewHomework(role: Role, p: P): boolean {
  if (p && p["bt_homework.view"] === false) return false;
  return HOMEWORK_ROLES.includes(role) || has(p, "bt_homework.view");
}
/** عرض الاختبارات: نفس مفتاح bt_homework (صفحة tests تستعمل HomeworkList). */
export function canViewTests(role: Role, p: P): boolean {
  if (p && p["bt_homework.view"] === false) return false;
  return TESTS_ROLES.includes(role) || has(p, "bt_homework.view");
}
/** تأليف الواجبات/الاختبارات (web canAuthorHomework): المعلم ومالك المجموعة وأدمن المنصة، مع حجب bt_homework.create=false.
 *  في قشرة الكادر الإداري يبقى الإنشاء في تطبيق المعلم؛ تُستعمل هذه الدالة فقط لإظهار وصف «اطلاع فقط». */
export function canAuthorHomework(role: Role, p: P): boolean {
  return (role === "teacher" || role === "org_owner" || role === "platform_admin") && !(p && p["bt_homework.create"] === false);
}

/* ---------- تبويبات فصل الشعبة (web classroom-room-tabs.ts) ---------- */
export type RoomTab = "subjects" | "students" | "guardians" | "group";
export type RoomView = "staff" | "teacher" | "family";
export const ROOM_TABS = lazyObj<[RoomTab, string][]>(() => [["subjects", tl("المقررات والمعلمون")], ["students", tl("الطلاب")], ["guardians", tl("أولياء الأمور")], ["group", tl("مجموعة الفصل")]]);
/** staff: الكل؛ teacher: بلا قائمة أولياء الأمور؛ family: المقررات والمجموعة فقط. الخادم (section_room_get) يحدد view. */
export function roomTabsFor(view: RoomView | string): RoomTab[] {
  if (view === "staff") return ["subjects", "students", "guardians", "group"];
  if (view === "teacher") return ["subjects", "students", "group"];
  return ["subjects", "group"];
}
export const REL = lazyObj<Record<string, string>>(() => ({ father: tl("الأب"), mother: tl("الأم"), brother: tl("الأخ"), sister: tl("الأخت"), other: tl("أخرى") }));

/* ---------- تسميات الواجبات والاختبارات (web lib/homework.ts) ---------- */
export const HW_STATUS = lazyObj<Record<string, string>>(() => ({
  draft: tl("مسودة"),
  scheduled: tl("مجدول"),
  published: tl("منشور"),
  closed: tl("مغلق للتسليم"),
  archived: tl("مؤرشف"),
  cancelled: tl("ملغى"),
}));
export const SUB_STATUS = lazyObj<Record<string, string>>(() => ({
  none: tl("لم يسلّم"),
  draft: tl("مسودة (لم ترسل)"),
  submitted: tl("مسلّم"),
  returned: tl("أعيد للاستكمال"),
  resubmitted: tl("أعيد تسليمه"),
  paper: tl("تسليم ورقي موثق"),
}));
export const GRADE_STATUS = lazyObj<Record<string, string>>(() => ({
  none: tl("لم يبدأ"),
  in_progress: tl("تحت التصحيح"),
  graded: tl("معتمد ولم يُنشر"),
  published: tl("ظاهرة للطالب وولي الأمر"),
}));
export const TYPE_LABEL = lazyObj<Record<string, string>>(() => ({ text: tl("نص"), file: tl("ملفات"), link: tl("رابط"), paper: tl("ورقي") }));
export const LATE_LABEL = lazyObj<Record<string, string>>(() => ({
  none: tl("لا يُقبل التأخر"),
  allow: tl("يُقبل التأخر حتى إغلاق التسليم (يُوسم متأخرًا)"),
  until: tl("يُقبل التأخر حتى موعد نهائي إضافي"),
}));
/** POST_STATUS في الويب (classroom-posts). */
export const POST_STATUS = lazyObj<Record<string, string>>(() => ({ draft: tl("مسودة"), published: tl("منشور"), archived: tl("مؤرشف") }));

type Tone = "mint" | "amber" | "danger" | "muted";
/** web statusTone مصنفة على ألوان StaffKit. */
export function statusTone(s: string): Tone {
  if (["submitted", "resubmitted", "paper"].includes(s)) return "mint";
  if (s === "published") return "mint";
  if (["returned", "cancelled"].includes(s)) return "danger";
  if (s === "scheduled" || s === "late") return "amber";
  return "muted";
}

/* ---------- تصفية التسليمات (web components/homework/submissions.tsx) ---------- */
export type SubFilter = "all" | "missing" | "late" | "returned" | "to_grade" | "to_publish";
export const SUB_FILTERS: SubFilter[] = ["all", "missing", "late", "returned", "to_grade", "to_publish"];
export const subFilterLabel = (f: SubFilter, isTest: boolean): string =>
  ({ all: tl("الكل"), missing: tl("لم يسلّم"), late: tl("متأخر"), returned: tl("معاد"), to_grade: tl("يحتاج تصحيحًا"), to_publish: isTest ? tl("معتمد للنشر") : tl("محفوظ سابقًا وغير ظاهر") })[f];

type Row = Record<string, unknown>;
export const subSubmitted = (r: Row) => (((r["sub"] as Row | null)?.["attempt_count"] as number | undefined) ?? 0) > 0;
export const subNeedsGrade = (r: Row): boolean => {
  const g = r["grade"] as Row | null;
  return subSubmitted(r) && (r["sub"] as Row)?.["status"] !== "returned" && (!g || g["status"] === "in_progress" || !!g["needs_review"]);
};
export function subFilterFn(f: SubFilter, isTest: boolean): (r: Row) => boolean {
  switch (f) {
    case "missing": return (r) => !subSubmitted(r) && !r["removed_at"];
    case "late": return (r) => ((r["atts"] as Row[]) ?? []).some((a) => !!a["is_late"]);
    case "returned": return (r) => (r["sub"] as Row | null)?.["status"] === "returned";
    case "to_grade": return subNeedsGrade;
    case "to_publish": return (r) => { const g = r["grade"] as Row | null; return g?.["status"] === "graded" && !g["needs_review"] && (!isTest || !!g["exam_approved_at"]); };
    default: return () => true;
  }
}

/** سجل الأحداث (web homework.$id.tsx Activity). */
export const HW_EVENT = lazyObj<Record<string, string>>(() => ({
  created: tl("إنشاء"), published: tl("نشر"), scheduled: tl("جدولة"), revised: tl("تعديل بعد النشر"), extended_all: tl("تمديد للجميع"), extended_student: tl("تمديد لطالب"),
  submitted: tl("تسليم"), returned: tl("إعادة للاستكمال"), paper_recorded: tl("تسجيل تسليم ورقي"), result_published: tl("حفظ تصحيح وإظهار الدرجة"), result_corrected: tl("تعديل درجة ظاهرة"), legacy_revealed: tl("إظهار تصحيح محفوظ قبل التبسيط"), copied: tl("نسخ"),
  late_join_added: tl("إلحاق طالب منضم"), late_join_pending: tl("طالب منضم بانتظار القرار"), late_join_declined: tl("عدم إلحاق منضم"), join_policy: tl("تغيير سياسة المنضمين"),
  feedback_file_added_after_publish: tl("إضافة مرفق ملاحظات بعد ظهور الدرجة"), feedback_file_removed_after_publish: tl("حذف مرفق ملاحظات بعد ظهور الدرجة"), feedback_file_removed: tl("حذف مرفق ملاحظات"),
  "status:closed": tl("إغلاق"), "status:archived": tl("أرشفة"), "status:cancelled": tl("إلغاء"),
  exam_questions_saved: tl("حفظ الأسئلة"), exam_forms_saved: tl("إعداد النماذج"), exam_result_draft: tl("نتيجة أولية"), exam_result_review: tl("مراجعة النتيجة"), exam_result_approve: tl("اعتماد النتيجة"), exam_paper_recorded: tl("رصد ورقة اختبار"),
}));
export const hwEventLabel = (action: string, isTest: boolean) => (isTest && action === "legacy_revealed" ? tl("نشر النتيجة") : HW_EVENT[action] ?? action);
