import type { Role, SchoolPerms } from "../api/types";

/** صلاحيات الأقسام الإدارية: نفس تقسيم الويب (عرض / تسجيل / اعتماد)، الدور الافتراضي + منح المالك. الخادم يعيد التحقق دائما.
 *  perms = null يعني لم تُحمَّل بعد أو لا منح: يُطبَّق الافتراضي للدور فقط. */
const MANAGE: Role[] = ["principal", "vice_principal"];
const has = (p: SchoolPerms | null | undefined, k: string) => !!p?.[k];

/** اعتماد الغياب والتصحيح والاستئذانات (web: canApproveAttendanceWith). مفتاح: attendance.approve */
export function canApproveAttendance(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "attendance.approve") : MANAGE.includes(role) || role === "student_affairs";
}
/** تشغيل البوابة: وصول المستلم والتسليم والإلغاء (web attendance.tsx: gate). مفاتيح: gate.operate أو attendance.approve */
export function canOperateGate(role: Role, p: SchoolPerms | null | undefined): boolean {
  return p ? has(p, "gate.operate") || canApproveAttendance(role, p) : role !== "teacher" && role !== "counselor";
}

/** تحقق عام من مفتاح صلاحية مرنة (مثل "hr_leave.approve") مع حجب أدوات الدور المتوقفة. المالك والأدوار الافتراضية تُحسم بدوال القسم أعلاه. */
export function permOn(p: SchoolPerms | null | undefined, ...keys: string[]): boolean {
  return keys.some((k) => !!p?.[k]);
}
