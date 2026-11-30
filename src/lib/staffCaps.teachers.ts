import { tl, lazyObj } from "../i18n/lib";
import type { Role, SchoolPerms } from "../api/types";

/** صلاحيات الكادر التعليمي والإداري (ويب: teachers.tsx). مفاتيح: people_staff.view|edit، people_identity.view|edit. الخادم يعيد التحقق دائما. */
const has = (p: SchoolPerms | null | undefined, k: string) => !!p?.[k];

/** seesStaffDirectory(role) || people_staff.view ← دليل الموارد البشرية للقراءة. */
export function seesStaffDirectory(role: Role, p: SchoolPerms | null | undefined): boolean {
  return role === "principal" || role === "org_owner" || has(p, "people_staff.view");
}
/** تعديل سجل المعلم: المالك أو people_staff.edit فقط (المدير للعرض فقط). */
export function canEditStaff(role: Role, p: SchoolPerms | null | undefined): boolean {
  return role === "org_owner" || has(p, "people_staff.edit");
}
export const canViewIdentity = (p: SchoolPerms | null | undefined) => has(p, "people_identity.view");
export const canEditIdentity = (p: SchoolPerms | null | undefined) => has(p, "people_identity.edit");
/** المالك يدعو مباشرة، غيره يطلب الحساب (canManageUsers). */
export const ownsAccounts = (role: Role) => role === "org_owner";
/** حسب teachersLabel في الويب. */
export const teachersLabel = (role: Role) => (role === "teacher" ? tl("الكادر التعليمي") : tl("الكادر التعليمي والإداري"));

/** ترتيب/عدّ فئات الدليل (staff-directory-model.ts). */
const supportDepartments = new Set(["الخدمات المساندة", "خدمات مساندة", "الخدمات العامة", "خدمات عامة", "support", "support services"]);
const supportTitles = new Set(["دعم الخدمات المساندة", "عامل نظافة", "عاملة نظافة", "حارس امن", "حارسة امن", "حارس مدرسة", "حارسة مدرسة", "سائق حافلة", "سائق حافلة مدرسية", "فني صيانة", "فنية صيانة", "مستخدم", "مستخدمة"]);
const norm = (v: string | null) => (v ?? "").split(/[|/]/)[0]?.trim().replace(/[\u064B-\u065F\u0670ـ]/g, "").replace(/[أإآ]/g, "ا").replace(/\s+/g, " ") ?? "";
export function staffCategory(r: { kind: string; department: string | null; job_title: string | null }): "تعليمي" | "إداري" | "أخرى" {
  if (r.kind === "تعليمي") return "تعليمي";
  if (r.kind !== "إداري" || supportDepartments.has(norm(r.department).toLowerCase()) || supportTitles.has(norm(r.job_title))) return "أخرى";
  return "إداري";
}
export function staffCounts(rows: { kind: string; department: string | null; job_title: string | null }[]) {
  const c = { "إجمالي الكادر": rows.length, "تعليمي": 0, "إداري": 0, "أخرى": 0 };
  for (const r of rows) c[staffCategory(r)] += 1;
  return c;
}
export const ACCOUNT_LABEL = lazyObj(() => ({ linked: tl("مرتبط"), inactive: tl("موقوف"), none: tl("لا يوجد حساب مرتبط") } as const));
