import type { Role, SchoolPerms } from "../api/types";

/** تبويبات المواظبة بالدور + منح المالك (web: lib/roles.ts attTabs/attTabsWith). البوابة والنداء في قسم «المسح والبوابة» (station). الخادم يعيد التحقق. */
export type AttTab = "lessons" | "today" | "cards" | "records" | "followup" | "settings" | "compare";
type Full = AttTab | "gate" | "calls" | "pickups";
function roleTabs(role: Role): Full[] {
  if (role === "security") return ["gate", "pickups", "calls", "today"];
  if (role === "teacher") return ["lessons", "pickups"];
  if (role === "counselor") return ["today", "records", "followup"];
  if (role === "student_affairs") return ["today", "gate", "pickups", "calls", "cards", "records", "followup", "lessons"];
  if (role === "org_owner") return ["today", "pickups", "records", "followup", "cards", "settings", "gate", "calls", "compare", "lessons"];
  if (role === "principal") return ["today", "pickups", "records", "followup", "cards", "settings", "gate", "calls", "lessons"];
  return [];
}
export const ATT_GRANTS = ["gate.operate", "attendance.approve", "attendance.follow", "attendance.view", "attendance.record"] as const;
export function attTabsWith(role: Role, p?: SchoolPerms | null): AttTab[] {
  let t = roleTabs(role);
  if (p && role !== "org_owner") {
    const add = (ks: Full[]) => { t = [...t, ...ks.filter((k) => !t.includes(k))]; };
    if (p["gate.operate"]) add(["today", "gate", "pickups", "calls"]); else t = t.filter((k) => k !== "gate" && k !== "calls" && k !== "pickups");
    if (p["attendance.follow"] || p["attendance.approve"]) add(["today", "records", "followup"]);
    if (p["attendance.approve"]) add(["pickups", "cards"]);
    if (p["attendance.view"] || p["attendance.record"]) add(["today", "records"]);
  }
  return t.filter((k): k is AttTab => k !== "gate" && k !== "calls" && k !== "pickups");
}
export const attGateOpen = (role: Role, p?: SchoolPerms | null) => (p && role !== "org_owner" ? !!p["gate.operate"] || !!p["attendance.approve"] : role !== "teacher" && role !== "counselor");
