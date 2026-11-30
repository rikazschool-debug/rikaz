import type { EvMe } from "../../../api/staff-eval";
import { lkMap } from "./lazyT";

/** صلاحيات التقييم الشامل: ev_me من الخادم (شجرة الصلاحيات + الأدوار الافتراضية)، بنفس منطق evaluation.tsx في الويب.
 *  المفاتيح: ev_summary.view|export, ev_guardian.view|export, ev_visits.view|execute, ev_monthly.view|execute|approve|edit|export, ev_forms.view|edit|publish. */
export function makeEvCan(me: EvMe | null | undefined, role: string): (k: string) => boolean {
  return (k: string) => (role === "org_owner" || !!me?.owner) ? true : !!me?.caps?.[k] || (!!me?.org_read && k.endsWith(".view"));
}
export const evAny = (me: EvMe | null | undefined, role: string) => role === "org_owner" || !!me?.owner || !!me?.org_read || Object.values(me?.caps ?? {}).some(Boolean);
export const ROLE_LABEL: Record<string, string> = lkMap({ vice: "wp4.cap.1", supervisor: "wp4.cap.2", admin: "wp4.cap.3", teacher: "wp4.evl.20", "": "wp4.evl.130" });
