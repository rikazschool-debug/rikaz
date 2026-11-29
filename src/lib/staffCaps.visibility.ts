import type { AdMe, MtMe, PcMe } from "../api/ops";
import type { AuMe, MqCaps } from "../api/staff-ops";
import type { Role } from "../api/types";
import type { StaffKey } from "./staffNav";

/** رؤية الأقسام من قدرات الخادم، مطابقة لـ Shell في الويب (src/routes/_authenticated/app/route.tsx):
 *  pcRole = له org وليس org_owner/platform_admin/student/guardian.
 *  المشتريات: pc_me.enabled && (caps.view || role=principal) | الصيانة: mt_me hasKind(school) | الباصات: hasKind(bus) || fleet
 *  القبول: ad_me hasAdmissions | الأتمتة: au_me.perms["au_view.center"] | المكالمات: mqSections(mq_caps).length > 0.
 *  undefined/null = لم تصل القدرة بعد أو فشل الاستدعاء: تبقى القائمة كما هي (لا يُخفى قسم بسبب فشل). */
export type StaffCapState = { pc?: PcMe | null; mt?: MtMe | null; ad?: AdMe | null; au?: AuMe | null; mq?: MqCaps | null };

export const CAP_KEYS: StaffKey[] = ["procurement", "maintenance", "bus_maintenance", "admissions", "automation", "calls"];

export const isPcRole = (role: Role, orgId: string | null | undefined) => !!orgId && !["org_owner", "platform_admin", "student", "guardian"].includes(role);

export const mtHasKind = (m: MtMe | null | undefined, k: "school" | "bus") => !!m?.enabled && !!m.caps && Object.values(m.caps[k]).some((s) => s.length > 0);
export const mtFleet = (m: MtMe | null | undefined) => !!m?.caps?.bus.fleet.length;
export const hasProcurement = (pc: PcMe, role: Role) => !!pc.enabled && (!!(pc.caps as Record<string, unknown> | null | undefined)?.["view"] || role === "principal");
export const hasAdmissions = (m: AdMe) => !!m.enabled && !!m.caps && ((m.caps["view"]?.length ?? 0) > 0 || (m.caps["view_branch"]?.length ?? 0) > 0 || !!m.org_level);
export const hasAutomation = (au: AuMe) => !!au.perms?.["au_view.center"];
/** mqSections(...).length > 0 من الويب: غير مفعّل => المالك فقط (الإعدادات)، وإلا المباشر/المكالمات/المتابعات دائما. */
export const hasCalls = (mq: MqCaps) => (mq.enabled ? true : !!mq.owner);

/** يطبّق القدرات الواصلة على قائمة المفاتيح: يضيف ما تمنحه ويزيل ما نفته قدرة وصلت فعلا. */
export function applyCapKeys(keys: StaffKey[], role: Role, orgId: string | null | undefined, s: StaffCapState): StaffKey[] {
  if (!isPcRole(role, orgId)) return keys;
  const out = new Set<StaffKey>(keys);
  const set = (k: StaffKey, on: boolean) => { if (on) out.add(k); else out.delete(k); };
  if (s.pc) set("procurement", hasProcurement(s.pc, role));
  if (s.mt) { set("maintenance", mtHasKind(s.mt, "school")); set("bus_maintenance", mtHasKind(s.mt, "bus") || mtFleet(s.mt)); }
  if (s.ad) set("admissions", hasAdmissions(s.ad));
  if (s.au) set("automation", hasAutomation(s.au));
  if (s.mq) set("calls", hasCalls(s.mq));
  return [...out];
}
