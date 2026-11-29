import type { Role, SchoolPerms } from "../api/types";

/** صلاحيات قسم الإدارة (التكليفات والطلبات والنماذج، المناوبات، الاجتماعات): نفس تقسيم منصة ركاز (admin.*.tsx).
 *  الافتراضيات من _perm_base على الخادم؛ perms = null يعني لم تُحمَّل بعد فيُطبَّق افتراضي الدور فقط. الخادم يعيد التحقق دائمًا. */
const has = (p: SchoolPerms | null | undefined, k: string) => !!p?.[k];
const TASK_MANAGE: Role[] = ["principal", "vice_principal", "supervisor"];
const LEAD: Role[] = ["principal", "vice_principal"];

/** إنشاء التكليفات (web admin.index: admin_tasks.create). افتراضيًا: المدير والوكيل والمشرف. */
export function canCreateTask(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "admin_tasks.create") : TASK_MANAGE.includes(role);
}
/** مراجعة التكليفات: تأكيد الإنجاز وإعادته وإلغاؤه (web admin.tasks.$id: admin_tasks.manage + isLead). */
export function canManageTask(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "admin_tasks.manage") : TASK_MANAGE.includes(role);
}
/** تقديم الطلبات الإدارية ومتابعتها (web admin.requests.$id: admin_requests.submit). افتراضيًا لكل الكادر. */
export function canSubmitRequest(_role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "admin_requests.submit") : true;
}
/** معالجة الطلبات الواردة (web admin.requests.$id: admin_requests.manage). افتراضيًا لكل الكادر؛ الخادم يقصرها على المسؤول عن النموذج. */
export function canManageRequest(_role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "admin_requests.manage") : true;
}
/** تحويل الطلب لموظف آخر (web admin.requests.$id: المدير فقط). */
export function canReassignRequest(role: Role): boolean {
  return role === "principal";
}
/** عرض النماذج وبناؤها (web admin.index: تبويب النماذج؛ الكتابة admin_forms.*). افتراضيًا: المدير. */
export function canViewForms(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "admin_forms.view") || has(p, "admin_forms.edit") : role === "principal";
}
export function canEditForms(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "admin_forms.edit") : role === "principal";
}
/** رؤية جدول الأسبوع والقائمة والطلبات (web admin.duties: lead = duty_rosters.view||edit). افتراضيًا: المدير والوكيل. */
export function canViewDutyRosters(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "duty_rosters.view") || has(p, "duty_rosters.edit") : LEAD.includes(role);
}
/** إدارة الجدول: اقتراح ونشر وإسناد وبدلاء وقرارات الاعتذار (web admin.duties: manage = duty_rosters.edit). */
export function canManageDutyRosters(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "duty_rosters.edit") : LEAD.includes(role);
}
/** تبويب الإعداد والسياسة (web admin.duties: duty_setup.view/edit). افتراضيًا: المدير. */
export function canViewDutySetup(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "duty_setup.view") || has(p, "duty_setup.edit") : role === "principal";
}
export function canEditDutySetup(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "duty_setup.edit") : role === "principal";
}
/** تنظيم الاجتماعات (web meeting-list.tsx: ORGANIZERS = ["principal","org_owner"] يعكس _adm_can_organize). بوابة الواجهة في المنصة دورية بحتة. */
export function canOrganizeMeeting(role: Role): boolean {
  return role === "principal" || role === "org_owner";
}
