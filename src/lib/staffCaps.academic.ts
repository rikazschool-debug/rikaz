import type { Role, SchoolPerms } from "../api/types";
import { tl, lazyObj } from "../i18n/lib";

/** صلاحيات القسم الأكاديمي (ws/03): نفس منطق الويب (workspace-perms.ts + academic.tsx + courses.tsx).
 *  الدور الافتراضي + منح المالك − الأدوات الموقوفة تأتي كلها مسطّحة في perm_my_school؛ الخادم هو الحكم النهائي. */
type P = SchoolPerms | null | undefined;

export const ACADEMIC_PARTS = lazyObj(() => [
  { key: "academic_years", tab: "years", label: tl("السنوات الدراسية") },
  { key: "academic_terms", tab: "years", label: tl("الفصول الدراسية") },
  { key: "academic_stages", tab: "structure", label: tl("المراحل") },
  { key: "academic_grades", tab: "structure", label: tl("الصفوف") },
  { key: "academic_sections", tab: "sections", label: tl("الشعب") },
  { key: "academic_departments", tab: "subjects", label: tl("الأقسام") },
  { key: "academic_subjects", tab: "subjects", label: tl("المقررات") },
  { key: "academic_scopes", tab: "scopes", label: tl("نطاق الوكلاء والمشرفين") },
] as const);
export type AcademicTab = "years" | "structure" | "sections" | "subjects" | "scopes";
const CENTRAL = ["academic_years", "academic_terms", "academic_stages", "academic_grades"];

const on = (p: P, k: string) => p?.[k] === true;
const anyOn = (p: P, keys: readonly string[]) => keys.some((k) => on(p, k));

/** academicAccess(web): عرض أو تعديل للجزء. مفاتيح: academic_*.view | academic_*.edit */
export const academicAccess = (p: P, section: string) => anyOn(p, [`${section}.view`, `${section}.edit`]);

/** من يرى ويعدّل أي جزء من الإعداد الأكاديمي.
 *  الوكيل: الشعب فقط. المدير: الأجزاء المركزية للعرض + ما يمنحه المالك. التعديل المركزي للمالك فقط (غير مدعوم بالتطبيق). */
export function academicCaps(role: Role, p: P) {
  const owner = role === "org_owner" || role === "platform_admin";
  const vice = role === "vice_principal";
  const principal = role === "principal";
  const access = (key: string) => (vice ? key === "academic_sections" : owner || (principal && CENTRAL.includes(key)) || academicAccess(p, key));
  const edit = (key: string) => (CENTRAL.includes(key) ? owner : key === "academic_sections" ? owner || vice : on(p, `${key}.edit`));
  const tabs = [...new Set(ACADEMIC_PARTS.filter((x) => access(x.key)).map((x) => x.tab))] as AcademicTab[];
  return { owner, vice, principal, access, edit, tabs };
}

const ASSIGN_KEYS = ["course_assignments.view", "course_assignments.assign", "course_assignments.approve", "course_assignments.cancel"];
const SETUP_KEYS = ["course_setup.view", "course_setup.create", "course_setup.edit"];
/** المقررات والتكليفات (web courses.tsx). مفاتيح: course_setup.view|create|edit، course_assignments.view|assign|approve|cancel */
export function courseCaps(p: P) {
  return {
    manage: on(p, "course_setup.edit"),
    create: on(p, "course_setup.create"),
    assign: on(p, "course_assignments.assign"),
    approve: on(p, "course_assignments.approve"),
    cancel: on(p, "course_assignments.cancel"),
    assignmentsView: anyOn(p, ASSIGN_KEYS) && p?.["course_assignments.view"] !== false,
    coursesView: anyOn(p, SETUP_KEYS) && p?.["course_setup.view"] !== false,
  };
}
