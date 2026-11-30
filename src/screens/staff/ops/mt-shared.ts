// Ops (ws/14): maintenance labels/constants — verbatim from web src/components/maintenance/shared.ts + requests.tsx.
import type { MtKind } from "../../../api/staff-ops";
import { t } from "../../../i18n";

const tg = <T extends Record<string, string>>(m: T, prefix: string): T => {
  const o = {} as T;
  for (const k of Object.keys(m)) Object.defineProperty(o, k, { get: () => t(`${prefix}${k}`), enumerable: true });
  return o;
};

export const KIND_LABEL: Record<MtKind, string> = tg({ school: "", bus: "" }, "mt.kind.");
export const MT_TITLES: Record<MtKind, { title: string; desc: string; eyebrow: string }> = {
  school: { get title() { return t("mt.title.school"); }, get eyebrow() { return t("mt.eyebrow.school"); }, get desc() { return t("mt.desc.school"); } },
  bus: { get title() { return t("mt.title.bus"); }, get eyebrow() { return t("mt.eyebrow.bus"); }, get desc() { return t("mt.desc.bus"); } },
};
export const STATUS: Record<string, string> = tg({
  new: "", awaiting_assign: "", assigned: "", clarify: "", scheduled: "",
  in_progress: "", waiting_parts: "", awaiting_approval: "", closed: "",
  returned: "", cancelled: "",
}, "mt.st.");
export const STATUS_TONE: Record<string, "amber" | "primary" | "muted"> = {
  awaiting_assign: "amber", clarify: "amber", returned: "amber", awaiting_approval: "primary", closed: "primary", cancelled: "muted",
};
export const PRIORITY: Record<string, string> = tg({ low: "", normal: "", high: "", urgent: "" }, "mt.prio.");
export const BUS_STATUS: Record<string, string> = tg({ available: "", stopped: "", inspection: "" }, "mt.bus.");
export const BUS_TONE: Record<string, "mint" | "danger" | "amber"> = { available: "mint", stopped: "danger", inspection: "amber" };
export const EVENT: Record<string, string> = tg({
  create: "", parts: "", need: "", auto_assign: "", assign: "", reassign: "", claim: "", accept: "",
  decline: "", clarify: "", clarified: "", reply: "", note: "", schedule: "",
  reschedule: "", progress: "", waiting: "", submit_completion: "", approve: "",
  return: "", reopen: "", reopen_request: "", bus_received: "", reopen_reject: "", cancel: "", cost: "", file: "",
}, "mt.ev.");
/** أنواع المواقع: قيم تُحفظ في الطلب كما هي (بيانات)، تبقى عربية مطابقة للويب. */
export const PLACE_TYPES = ["فصل", "مكتب", "دورة مياه", "معمل", "ممر", "ساحة", "مستودع", "أخرى"];
export const DOC: Record<string, string> = tg({ valid: "", soon: "", expired: "" }, "mt.doc.");
/** سجلات القائمة: للمتابع فقط (FOLLOW_LOGS) أو للمدير/المنفذ (MGR_LOGS) — كما في الويب. العنوان يُترجم عند الوصول. */
const logRow = (key: string, labelKey: string, statuses: string): [string, string, string] => {
  const row = [key, "", statuses] as [string, string, string];
  Object.defineProperty(row, 1, { get: () => t(labelKey), enumerable: true });
  return row;
};
export const FOLLOW_LOGS: [string, string, string][] = [logRow("current", "mt.log.current", "new,awaiting_assign,assigned,in_progress,scheduled,clarify,waiting_parts,returned,awaiting_approval"), logRow("review", "mt.log.review", "awaiting_approval"), logRow("past", "mt.log.past", "closed,cancelled")];
export const MGR_LOGS: [string, string, string][] = [logRow("", "mt.log.all", ""), logRow("new", "mt.log.new", "new,awaiting_assign,assigned"), logRow("work", "mt.log.work", "in_progress,scheduled,clarify,waiting_parts,returned"), logRow("review", "mt.log.reviewMgr", "awaiting_approval"), logRow("done", "mt.log.done", "closed")];
export const NEED_STATUS: Record<string, string> = tg({ draft: "", awaiting_assignment: "", in_progress: "", closed: "", closed_partial: "", cancelled: "" }, "mt.need.");
export const MT_PAGE = 25;
