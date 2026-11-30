import type { Role, SchoolPerms } from "../api/types";

import { tr } from "../i18n/tr";
import { lazy } from "../i18n/lazyobj";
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
export const ROOM_TABS: [RoomTab, string][] = lazy(() => ([["subjects", tr("wp5b.staffCaps.learning.1")], ["students", tr("wp5b.staffCaps.learning.2")], ["guardians", tr("wp5b.staffCaps.learning.3")], ["group", tr("wp5b.staffCaps.learning.4")]]));
/** staff: الكل؛ teacher: بلا قائمة أولياء الأمور؛ family: المقررات والمجموعة فقط. الخادم (section_room_get) يحدد view. */
export function roomTabsFor(view: RoomView | string): RoomTab[] {
  if (view === "staff") return ["subjects", "students", "guardians", "group"];
  if (view === "teacher") return ["subjects", "students", "group"];
  return ["subjects", "group"];
}
export const REL: Record<string, string> = lazy(() => ({ father: tr("wp5b.staffCaps.learning.5"), mother: tr("wp5b.staffCaps.learning.6"), brother: tr("wp5b.staffCaps.learning.7"), sister: tr("wp5b.staffCaps.learning.8"), other: tr("wp5b.staffCaps.learning.9") }));

/* ---------- تسميات الواجبات والاختبارات (web lib/homework.ts) ---------- */
export const HW_STATUS: Record<string, string> = lazy(() => ({
  draft: tr("wp5b.staffCaps.learning.10"),
  scheduled: tr("wp5b.staffCaps.learning.11"),
  published: tr("wp5b.staffCaps.learning.12"),
  closed: tr("wp5b.staffCaps.learning.13"),
  archived: tr("wp5b.staffCaps.learning.14"),
  cancelled: tr("wp5b.staffCaps.learning.15"),
}));
export const SUB_STATUS: Record<string, string> = lazy(() => ({
  none: tr("wp5b.staffCaps.learning.16"),
  draft: tr("wp5b.staffCaps.learning.17"),
  submitted: tr("wp5b.staffCaps.learning.18"),
  returned: tr("wp5b.staffCaps.learning.19"),
  resubmitted: tr("wp5b.staffCaps.learning.20"),
  paper: tr("wp5b.staffCaps.learning.21"),
}));
export const GRADE_STATUS: Record<string, string> = lazy(() => ({
  none: tr("wp5b.staffCaps.learning.22"),
  in_progress: tr("wp5b.staffCaps.learning.23"),
  graded: tr("wp5b.staffCaps.learning.24"),
  published: tr("wp5b.staffCaps.learning.25"),
}));
export const TYPE_LABEL: Record<string, string> = lazy(() => ({ text: tr("wp5b.staffCaps.learning.26"), file: tr("wp5b.staffCaps.learning.27"), link: tr("wp5b.staffCaps.learning.28"), paper: tr("wp5b.staffCaps.learning.29") }));
export const LATE_LABEL: Record<string, string> = lazy(() => ({
  none: tr("wp5b.staffCaps.learning.30"),
  allow: tr("wp5b.staffCaps.learning.31"),
  until: tr("wp5b.staffCaps.learning.32"),
}));
/** POST_STATUS في الويب (classroom-posts). */
export const POST_STATUS: Record<string, string> = lazy(() => ({ draft: tr("wp5b.staffCaps.learning.10"), published: tr("wp5b.staffCaps.learning.12"), archived: tr("wp5b.staffCaps.learning.14") }));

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
  ({ all: tr("wp5b.staffCaps.learning.33"), missing: tr("wp5b.staffCaps.learning.16"), late: tr("wp5b.staffCaps.learning.34"), returned: tr("wp5b.staffCaps.learning.35"), to_grade: tr("wp5b.staffCaps.learning.36"), to_publish: isTest ? tr("wp5b.staffCaps.learning.37") : tr("wp5b.staffCaps.learning.38") })[f];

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
export const HW_EVENT: Record<string, string> = lazy(() => ({
  created: tr("wp5b.staffCaps.learning.39"), published: tr("wp5b.staffCaps.learning.40"), scheduled: tr("wp5b.staffCaps.learning.41"), revised: tr("wp5b.staffCaps.learning.42"), extended_all: tr("wp5b.staffCaps.learning.43"), extended_student: tr("wp5b.staffCaps.learning.44"),
  submitted: tr("wp5b.staffCaps.learning.45"), returned: tr("wp5b.staffCaps.learning.46"), paper_recorded: tr("wp5b.staffCaps.learning.47"), result_published: tr("wp5b.staffCaps.learning.48"), result_corrected: tr("wp5b.staffCaps.learning.49"), legacy_revealed: tr("wp5b.staffCaps.learning.50"), copied: tr("wp5b.staffCaps.learning.51"),
  late_join_added: tr("wp5b.staffCaps.learning.52"), late_join_pending: tr("wp5b.staffCaps.learning.53"), late_join_declined: tr("wp5b.staffCaps.learning.54"), join_policy: tr("wp5b.staffCaps.learning.55"),
  feedback_file_added_after_publish: tr("wp5b.staffCaps.learning.56"), feedback_file_removed_after_publish: tr("wp5b.staffCaps.learning.57"), feedback_file_removed: tr("wp5b.staffCaps.learning.58"),
  "status:closed": tr("wp5b.staffCaps.learning.59"), "status:archived": tr("wp5b.staffCaps.learning.60"), "status:cancelled": tr("wp5b.staffCaps.learning.61"),
  exam_questions_saved: tr("wp5b.staffCaps.learning.62"), exam_forms_saved: tr("wp5b.staffCaps.learning.63"), exam_result_draft: tr("wp5b.staffCaps.learning.64"), exam_result_review: tr("wp5b.staffCaps.learning.65"), exam_result_approve: tr("wp5b.staffCaps.learning.66"), exam_paper_recorded: tr("wp5b.staffCaps.learning.67"),
}));
export const hwEventLabel = (action: string, isTest: boolean) => (isTest && action === "legacy_revealed" ? tr("wp5b.staffCaps.learning.68") : HW_EVENT[action] ?? action);
