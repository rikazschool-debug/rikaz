import { useMemo } from "react";
import { useAuth } from "./useAuth";
import { canApproveAttendance, canOperateGate, permOn } from "../lib/staffCaps";

/** واجهة الصلاحيات الموحدة للشاشات الإدارية: view مقابل edit/approve، دور افتراضي + منح المالك. الخادم هو الحكم النهائي. */
export function useStaffCan() {
  const { active, perms } = useAuth();
  const role = active?.role ?? "principal";
  return useMemo(() => ({
    role, perms,
    /** أي مفتاح من مفاتيح perm_my_school مثل "hr_leave.approve". */
    any: (...keys: string[]) => permOn(perms, ...keys),
    approveAttendance: canApproveAttendance(role, perms),
    gate: canOperateGate(role, perms),
  }), [role, perms]);
}
