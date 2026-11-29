import type { SchoolPerms } from "../api/types";

/**
 * صلاحيات الموارد البشرية (1): نفس مفاتيح الويب. المصدر الحاكم للأزرار هو caps التي تعيدها دوال الخادم
 * (hr_me, hr_contract_caps, hr_doc_caps, hr_letter_caps, hr_ext_list, hr_pf_setup) وهي تجمع الدور الافتراضي + المنح − bt_*.
 * هنا الجزء الصرف: مفاتيح perm_my_school المسطحة ("hr_contracts.approve") لإخفاء ما حُجب صراحة ولتحديد الظهور.
 * الخادم يعيد التحقق دائما. المدير والوكيل لا يملكان قسم الموارد البشرية افتراضيا (منح صريح فقط).
 */
export type HrModule = "hr_employees" | "hr_contracts" | "hr_documents" | "hr_letters" | "hr_recruit" | "hr_performance";

export const HR_ACTIONS: Record<HrModule, string[]> = {
  hr_employees: ["view", "create", "edit", "sensitive", "export", "print"],
  hr_contracts: ["view", "draft", "approve", "comp_view", "comp_edit", "export"],
  hr_documents: ["view", "sensitive", "upload", "review", "download", "export", "settings"],
  hr_letters: ["view", "create", "review", "issue", "comp", "templates", "export"],
  hr_recruit: ["view", "manage", "approve", "convert", "export"],
  hr_performance: ["view", "assign", "review", "publish", "evidence", "export"],
};

/** منح المالك لهذه الوحدة (أي إجراء). */
export function hrModuleGranted(p: SchoolPerms | null | undefined, m: HrModule): boolean {
  return HR_ACTIONS[m].some((a) => !!p?.[`${m}.${a}`]);
}
/** حُجبت أدوات الدور صراحة (bt_<module> = false). */
export function hrModuleBlocked(p: SchoolPerms | null | undefined, m: HrModule): boolean {
  return !!p && p[`bt_${m}`] === false;
}
/** إجراء مسموح = الخادم يسمح به ولم يُعطَّل صراحة في perm_my_school. */
export function hrCan(serverAllows: boolean | undefined, p: SchoolPerms | null | undefined, m: HrModule, action: string): boolean {
  if (!serverAllows || hrModuleBlocked(p, m)) return false;
  return !(p && p[`${m}.${action}`] === false);
}
/** عرض فقط: لا يملك أي إجراء كتابة من الإجراءات المذكورة. */
export const viewOnly = (writes: boolean[]) => !writes.some(Boolean);
