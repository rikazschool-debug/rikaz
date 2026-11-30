// Ops (ws/14): maintenance labels/constants — verbatim from web src/components/maintenance/shared.ts + requests.tsx.
import type { MtKind } from "../../../api/staff-ops";

import { translate as tx } from "../../../i18n/core";
export const KIND_LABEL: Record<MtKind, string> = { get school() { return tx("ops8.1"); }, get bus() { return tx("ops8.2"); } };
export const MT_TITLES: Record<MtKind, { title: string; desc: string; eyebrow: string }> = {
  school: { get title() { return tx("ops8.3"); }, get eyebrow() { return tx("ops8.3"); }, get desc() { return tx("ops8.4"); } },
  bus: { get title() { return tx("ops8.5"); }, get eyebrow() { return tx("ops8.6"); }, get desc() { return tx("ops8.7"); } },
};
export const STATUS: Record<string, string> = {
  get new() { return tx("ops8.8"); }, get awaiting_assign() { return tx("ops8.9"); }, get assigned() { return tx("ops8.10"); }, get clarify() { return tx("ops8.11"); }, get scheduled() { return tx("ops8.12"); },
  get in_progress() { return tx("ops8.13"); }, get waiting_parts() { return tx("ops8.14"); }, get awaiting_approval() { return tx("ops8.15"); }, get closed() { return tx("ops8.16"); },
  get returned() { return tx("ops8.17"); }, get cancelled() { return tx("ops8.18"); },
};
export const STATUS_TONE: Record<string, "amber" | "primary" | "muted"> = {
  awaiting_assign: "amber", clarify: "amber", returned: "amber", awaiting_approval: "primary", closed: "primary", cancelled: "muted",
};
export const PRIORITY: Record<string, string> = { get low() { return tx("ops8.19"); }, get normal() { return tx("ops8.20"); }, get high() { return tx("ops8.21"); }, get urgent() { return tx("ops8.22"); } };
export const BUS_STATUS: Record<string, string> = { get available() { return tx("ops8.23"); }, get stopped() { return tx("ops8.24"); }, get inspection() { return tx("ops8.25"); } };
export const BUS_TONE: Record<string, "mint" | "danger" | "amber"> = { available: "mint", stopped: "danger", inspection: "amber" };
export const EVENT: Record<string, string> = {
  get create() { return tx("ops8.26"); }, get parts() { return tx("ops8.27"); }, get need() { return tx("ops8.28"); }, get auto_assign() { return tx("ops8.29"); }, get assign() { return tx("ops8.30"); }, get reassign() { return tx("ops8.31"); }, get claim() { return tx("ops8.32"); }, get accept() { return tx("ops8.32"); },
  get decline() { return tx("ops8.33"); }, get clarify() { return tx("ops8.34"); }, get clarified() { return tx("ops8.35"); }, get reply() { return tx("ops8.36"); }, get note() { return tx("ops8.37"); }, get schedule() { return tx("ops8.38"); },
  get reschedule() { return tx("ops8.39"); }, get progress() { return tx("ops8.40"); }, get waiting() { return tx("ops8.14"); }, get submit_completion() { return tx("ops8.41"); }, get approve() { return tx("ops8.42"); },
  get return() { return tx("ops8.43"); }, get reopen() { return tx("ops8.44"); }, get reopen_request() { return tx("ops8.45"); }, get bus_received() { return tx("ops8.46"); }, get reopen_reject() { return tx("ops8.47"); }, get cancel() { return tx("ops8.48"); }, get cost() { return tx("ops8.49"); }, get file() { return tx("ops8.50"); },
};
/** القيم عربية كما يخزنها الخادم؛ placeLabel للعرض فقط. */
const PLACE_KEYS: Record<string, string> = {"فصل": "ops8.196", "مكتب": "ops8.197", "دورة مياه": "ops8.198", "معمل": "ops8.199", "ممر": "ops8.200", "ساحة": "ops8.201", "مستودع": "ops8.202", "أخرى": "ops8.203"};
export const placeLabel = (p: string) => (PLACE_KEYS[p] ? tx(PLACE_KEYS[p]) : p);
export const PLACE_TYPES = ["فصل", "مكتب", "دورة مياه", "معمل", "ممر", "ساحة", "مستودع", "أخرى"];
export const DOC: Record<string, string> = { get valid() { return tx("ops8.51"); }, get soon() { return tx("ops8.52"); }, get expired() { return tx("ops8.53"); } };/** سجلات القائمة: للمتابع فقط (FOLLOW_LOGS) أو للمدير/المنفذ (MGR_LOGS) — كما في الويب. */
/** سجلات القائمة: للمتابع فقط (FOLLOW_LOGS) أو للمدير/المنفذ (MGR_LOGS) — كما في الويب. */
export const followLogs = (): [string, string, string][] => [["current", tx("ops8.190"), "new,awaiting_assign,assigned,in_progress,scheduled,clarify,waiting_parts,returned,awaiting_approval"], ["review", tx("ops8.191"), "awaiting_approval"], ["past", tx("ops8.192"), "closed,cancelled"]];
export const mgrLogs = (): [string, string, string][] => [["", tx("ops8.193"), ""], ["new", tx("ops8.194"), "new,awaiting_assign,assigned"], ["work", tx("ops8.61"), "in_progress,scheduled,clarify,waiting_parts,returned"], ["review", tx("ops8.15"), "awaiting_approval"], ["done", tx("ops8.195"), "closed"]];
export const NEED_STATUS: Record<string, string> = { get draft() { return tx("ops8.54"); }, get awaiting_assignment() { return tx("ops8.55"); }, get in_progress() { return tx("ops8.56"); }, get closed() { return tx("ops8.57"); }, get closed_partial() { return tx("ops8.58"); }, get cancelled() { return tx("ops8.59"); } };
export const MT_PAGE = 25;
