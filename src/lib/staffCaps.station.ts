import type { Role, SchoolPerms } from "../api/types";

/**
 * صلاحيات محطة الحضور «المسح والبوابة والنداء» (ws/16).
 * مصدر الويب: src/routes/_authenticated/app/attendance-station.tsx + src/lib/roles.ts
 * (attTabs / attTabsWith / canScanWith / canApproveAttendanceWith).
 * المفاتيح: gate.operate (فتح الصفحة وتبويبا البوابة والنداء)، gate.scan (المسح بالكاميرا/القارئ/البحث)،
 * attendance.approve (التسجيل اليدوي الاستثنائي). الخادم يعيد التحقق في كل إجراء.
 * perms = null: لم تُحمَّل بعد؛ يُطبَّق افتراضي الدور فقط.
 */
type P = SchoolPerms | null | undefined;
const has = (p: P, k: string) => !!p?.[k];

/** أدوار تفتح لها البوابة افتراضيا (web attTabs: gate/calls). */
const BASE_GATE: Role[] = ["security", "student_affairs", "org_owner", "principal"];
/** web canManage + student_affairs (canApproveAttendanceWith). */
const APPROVERS: Role[] = ["platform_admin", "org_owner", "principal", "vice_principal", "student_affairs"];

/** تبويبا «البوابة» و«النداء» (web attTabsWith: منحة gate.operate تضيفهما، وغيابها يحجبهما عند تحميل المنح). */
export function canStationTab(role: Role, p: P): boolean {
  if (role === "org_owner") return true;
  return p ? has(p, "gate.operate") : BASE_GATE.includes(role);
}

/** المسح بالكاميرا أو القارئ أو البحث بالاسم (web canScanWith): حساب البوابة فقط أو منحة gate.scan. */
export function canStationScan(role: Role, p: P): boolean {
  return p && role !== "org_owner" ? has(p, "gate.scan") : role === "security";
}

/** التسجيل اليدوي الاستثنائي (web canApproveAttendanceWith). */
export function canStationApprove(role: Role, p: P): boolean {
  return p && role !== "org_owner" ? has(p, "attendance.approve") : APPROVERS.includes(role);
}

export type StationTab = "scan" | "gate" | "calls" | "guide";

/** تبويبات المحطة بنفس ترتيب الويب: مسح، بوابة، نداء، دليل. فارغة = القسم مغلق. */
export function stationTabs(role: Role, p: P): StationTab[] {
  if (!canStationTab(role, p)) return [];
  const scan = canStationScan(role, p);
  return [...(scan ? (["scan"] as const) : []), "gate", "calls", ...(scan ? (["guide"] as const) : [])];
}
