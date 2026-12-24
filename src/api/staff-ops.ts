// Ops workstream (ws/14) API: maintenance (mt_*), support (support_*), calls (mq_*), automation (au_*).
// Mirrors the web RPC contracts exactly (rikazschool-debug/smart-school-management); the server is the authority.
import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { uploadWithRetry } from "./upload";

const rpc = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};

/** صف عام كما في الويب (Row). */
export type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

// ---------------------------------------------------------------- files
/** إنشاء سجل مرفق عبر RPC ثم رفع المحتوى إلى rikaz-files؛ عند فشل الرفع يُستدعى release (نفس منطق Uploader في الويب). */
export async function uploadOpsFile(
  file: { uri: string; name: string; mime: string; size: number },
  create: () => Promise<{ id: string; storage_path: string }>,
  release: (id: string) => Promise<unknown>,
): Promise<"ok" | "failed"> {
  let rec: { id: string; storage_path: string };
  try {
    rec = await create();
  } catch (e) {
    throw e;
  }
  try {
    const buf = await (await fetch(file.uri)).arrayBuffer();
    const up = await uploadWithRetry("rikaz-files", rec.storage_path, buf, { contentType: file.mime || "application/octet-stream" });
    if (up.error) {
      await Promise.resolve(release(rec.id)).catch(() => undefined);
      return "failed";
    }
    return "ok";
  } catch {
    await Promise.resolve(release(rec.id)).catch(() => undefined);
    return "failed";
  }
}

/** رابط موقّع قصير لفتح/تنزيل مرفق من rikaz-files. */
export async function opsFileUrl(path: string, name?: string): Promise<string | null> {
  const { data } = await supabase.storage.from("rikaz-files").createSignedUrl(path, 300, name ? { download: name } : undefined);
  return data?.signedUrl ?? null;
}

// ---------------------------------------------------------------- maintenance (mt_*)
// Web source: smart-school-management/src/components/maintenance/{page,requests,need-panel,shared}.tsx
// Permission model: caps come only from mt_me (perm_allows per branch); UI mirrors them.
export type MtKind = "school" | "bus";
export type MtSchool = { id: string; name: string };
export type MtCaps = Record<MtKind, Record<"request" | "execute" | "follow" | "view" | "fleet", MtSchool[]>>;
export type MtMe = { enabled: boolean; owner?: boolean; caps?: MtCaps; reopen_days?: number };

export const mtMe = (org: string) => rpc<MtMe>("mt_me", { _org: org });
export const mtList = (org: string, f: Record<string, unknown>) => rpc<{ rows: Row[]; total: number }>("mt_list", { _org: org, _f: f });
export const mtCategories = (org: string, kind: MtKind) => rpc<Row[]>("mt_categories_list", { _org: org, _kind: kind });
export const mtBuses = (org: string) => rpc<Row[]>("mt_buses_list", { _org: org });
export const mtCreate = (school: string, kind: MtKind, data: Record<string, unknown>, key: string) => rpc<string>("mt_create", { _school: school, _kind: kind, _data: data, _key: key });
export const mtGet = (id: string) => rpc<Row>("mt_get", { _id: id });
export const mtCandidates = (id: string) => rpc<Row[]>("mt_candidates", { _id: id });
export const mtAction = (id: string, rev: number, action: string, data: Record<string, unknown> = {}) => rpc<Row>("mt_action", { _id: id, _rev: rev, _action: action, _data: data });
export const mtFileRemove = (file: string) => rpc<unknown>("mt_file_remove", { _file: file });
export const mtFileCreate = async (id: string, f: { name: string; mime: string; size: number }) => {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_mt_file", { _id: id, _name: f.name, _mime: f.mime, _size: f.size });
  return rows[0]!;
};
export const mtNeedInfo = (id: string) => rpc<{
  parts: { description: string; qty: number }[]; can_create: boolean; can_suggest: boolean; est_cost: number | null;
  need: { id: string; ref: string; status: string; estimate: number | null; spent: number | null } | null;
}>("mt_need_info", { _id: id });
export const mtPartsSuggest = (id: string, lines: { description: string; qty: string }[]) => rpc<unknown>("mt_parts_suggest", { _id: id, _lines: lines });
export const mtNeedCreate = (id: string, lines: { description: string; qty: string }[], key: string) => rpc<unknown>("mt_need_create", { _id: id, _d: { lines }, _key: key });
export const mtBusSetStatus = (bus: string, status: string, note: string) => rpc<unknown>("mt_bus_set_status", { _bus: bus, _status: status, _note: note });
export const mtBusLog = (bus: string) => rpc<Row[]>("mt_bus_log", { _bus: bus });
export const mtBusSave = (id: string | null, school: string, data: Record<string, unknown>) => rpc<unknown>("mt_bus_save", { _id: id, _school: school, _data: data });
export const mtBusSetResponsible = (bus: string, user: string | null) => rpc<unknown>("mt_bus_set_responsible", { _bus: bus, _user: user });
/** اختيار الأشخاص (people_pick) — يستخدمه «مسؤول المركبة» في الويب (purpose: resp). */
export const peoplePick = (p: { purpose: string; school: string | null; org: string | null; post?: string | null; q?: string | null; limit?: number }) =>
  rpc<Row[]>("people_pick", { _purpose: p.purpose, _school: p.school, _org: p.org, _post: p.post ?? null, _q: p.q ?? null, _role: null, _dept: null, _branch: null, _limit: p.limit ?? 50 });

// ---------------------------------------------------------------- support (support_*)
// Web source: smart-school-management/src/components/support/* — permission model: support_caps RPC (perm "support" base + grants − deny).
export type SupportBranch = { id: string; name: string };
export type SupportCaps = {
  view: SupportBranch[]; create: SupportBranch[]; assign: SupportBranch[]; transfer: SupportBranch[]; status: SupportBranch[];
  follow: SupportBranch[]; followers: SupportBranch[]; export: SupportBranch[]; settings: boolean; owner: boolean; following: number; assign_new: SupportBranch[];
};
export const NO_SUPPORT_CAPS: SupportCaps = { view: [], create: [], assign: [], transfer: [], status: [], follow: [], followers: [], export: [], settings: false, owner: false, following: 0, assign_new: [] };

export const supportCaps = async (org: string): Promise<SupportCaps> => ({ ...NO_SUPPORT_CAPS, ...(await rpc<Partial<SupportCaps>>("support_caps", { _org: org })) });
export const supportListDetails = (args: Record<string, unknown>) => rpc<Row[]>("support_list_details", { _args: args });
export const supportGet = (ticket: string) => rpc<Row>("support_get", { _ticket: ticket });
export const supportAction = (ticket: string, action: string, rev: number, reason: string | null, value: string | null) =>
  rpc<unknown>("support_action", { _ticket: ticket, _action: action, _rev: rev, _reason: reason, _value: value });
export const supportReply = (ticket: string, body: string, key: string) => rpc<unknown>("support_reply", { _ticket: ticket, _body: body, _client_key: key });
export const supportEditMessage = (message: string, body: string, reason: string) => rpc<unknown>("support_edit_message", { _message: message, _body: body, _reason: reason });
export const supportMessageHistory = (message: string) => rpc<Row[]>("support_message_history", { _message: message });
export const supportSubmit = (data: Record<string, unknown>) => rpc<string>("support_submit", { _data: data });
export const supportFiles = (ticket: string) => rpc<Row[]>("support_files", { _ticket: ticket });
export const supportFileCreate = async (ticket: string, f: { name: string; mime: string; size: number }) => {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_support_file", { _ticket: ticket, _name: f.name, _mime: f.mime, _size: f.size });
  return rows[0]!;
};
export const supportDraftFileCreate = async (school: string, f: { name: string; mime: string; size: number }) => {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_support_draft_file", { _school: school, _name: f.name, _mime: f.mime, _size: f.size });
  return rows[0]!;
};
export const supportFileRelease = (file: string) => rpc<unknown>("support_release_file", { _file: file });
export const supportSetFollower = (ticket: string, user: string, on: boolean) => rpc<unknown>("support_set_follower", { _ticket: ticket, _user: user, _on: on });
export const supportFollowerCandidates = (ticket: string, q: string) => rpc<Row[]>("support_follower_candidates", { _ticket: ticket, _q: q });
export const supportAssignees = (school: string | null) => rpc<Row[]>("support_assignees", { _school: school });
export const supportDeptOptions = (school: string | null) => rpc<Row[]>("support_dept_options", { _school: school });
export const supportRouteDepartments = (school: string, ticket: string | null) => rpc<Row[]>("support_route_departments", { _school: school, _ticket: ticket });
export const supportRouteCandidates = (school: string, dept: string | null, q: string | null, ticket: string | null) =>
  rpc<Row[]>("support_route_candidates", { _school: school, _dept: dept, _q: q, _ticket: ticket });
export const supportNewAssignees = (school: string) => rpc<Row[]>("support_new_assignees", { _school: school });
export const supportSetDepartment = (ticket: string, dept: string | null, rev: number) => rpc<unknown>("support_set_department", { _ticket: ticket, _dept: dept, _rev: rev });
export const supportEscalate = (ticket: string, title: string, body: string, key: string) => rpc<string>("support_escalate", { _ticket: ticket, _title: title, _body: body, _client_key: key });
export const supportAddNote = (ticket: string, kind: "private" | "team", recipient: string | null, body: string, key: string) =>
  rpc<unknown>("support_add_note", { _ticket: ticket, _kind: kind, _recipient: recipient, _body: body, _client_key: key });
export const supportRequestInfo = (ticket: string, to: string, question: string, key: string) => rpc<unknown>("support_request_info", { _ticket: ticket, _to: to, _question: question, _client_key: key });
export const supportInfoCancel = (req: string) => rpc<unknown>("support_info_cancel", { _req: req });
export const supportInfoInbox = () => rpc<Row[]>("support_info_inbox", {});
export const supportInfoAnswer = (req: string, answer: string) => rpc<unknown>("support_info_answer", { _req: req, _answer: answer });
export const supportSummary = (school: string | null) => rpc<Row>("support_summary", { _school: school });
export const supportStats = (school: string | null, from: string | null, to: string | null) => rpc<Row>("support_stats", { _school: school, _from: from, _to: to });
export const supportSaveSettings = (org: string | null, s: { note: string; reopen: number; days: number[]; start: string; end: string; sla: Record<string, { response: number; resolve: number }>; escalate: string | null }) =>
  rpc<unknown>("support_save_settings", { _org: org, _note: s.note, _reopen: s.reopen, _days: s.days, _start: s.start, _end: s.end, _sla: s.sla, _escalate: s.escalate });
export const supportSaveCategory = (org: string | null, id: string | null, name: string, active: boolean) => rpc<unknown>("support_save_category", { _org: org, _id: id, _name: name, _active: active });
export const supportEscalateCandidates = (org: string) => rpc<Row[]>("support_escalate_candidates", { _org: org });
export const supportHoursList = (org: string) => rpc<{ hours: Row[]; holidays: Row[] }>("support_hours_list", { _org: org });
export const supportHoursSave = (org: string, school: string, dept: string | null, days: number[], start: string, end: string) =>
  rpc<unknown>("support_hours_save", { _org: org, _school: school, _dept: dept, _days: days, _start: start, _end: end });
export const supportHoursDelete = (id: string) => rpc<unknown>("support_hours_delete", { _id: id });
export const supportHolidaySave = (org: string, school: string | null, from: string, to: string, name: string) =>
  rpc<unknown>("support_holiday_save", { _org: org, _school: school, _from: from, _to: to, _name: name });
export const supportHolidayDelete = (id: string) => rpc<unknown>("support_holiday_delete", { _id: id });
export const supportMyChildren = (school: string) => rpc<Row[]>("support_my_children", { _school: school });
export const mqTicketCallState = (ticket: string) => rpc<string | null>("mq_ticket_call_state", { _ticket: ticket });

/** إعدادات الدعم (جدول support_settings مباشرة — نفس استعلام الويب، RLS يحكم). */
export async function supportSettingsRow(org: string | null): Promise<Row | null> {
  let q = supabase.from("support_settings" as never).select("work_hours, response_note, reopen_days, sla, work_days, work_start, work_end, escalate_to" as never);
  q = org ? q.eq("org_id" as never, org as never) : q.is("org_id" as never, null);
  const { data } = await q.maybeSingle();
  return (data ?? null) as unknown as Row | null;
}
/** تصنيفات الدعم (جدول support_categories مباشرة — نفس استعلام الويب). */
export async function supportCategories(scope: "school" | "platform", org: string | null): Promise<Row[]> {
  let q = supabase.from("support_categories" as never).select("id, name, is_active, org_id" as never).order("sort" as never).order("name" as never);
  q = scope === "platform" ? q.is("org_id" as never, null) : q.eq("org_id" as never, org as never);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as Row[];
}
/** فروع المؤسسة (schools) كما في الويب للتقارير/التحويل. */
export async function orgSchools(org: string, activeOnly = false): Promise<Row[]> {
  let q = supabase.from("schools" as never).select("id, name" as never).eq("org_id" as never, org as never).order("name" as never);
  if (activeOnly) q = q.eq("is_active" as never, true as never);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as Row[];
}

// ---------------------------------------------------------------- calls (mq_*) — Maqsam call center
// Web source: smart-school-management/src/components/support/calls.tsx + calls-caps.ts.
// Permission keys: calls(view,own,link,listen,download,export) عبر mq_caps RPC.
// ملاحظة: mqSync/mqTest/mqSaveCreds/mqPreparation دوال خادم في الويب (TanStack server functions) وغير متاحة للتطبيق.
export type MqSchool = { id: string; name: string };
export type MqCaps = {
  enabled: boolean; owner?: boolean; manage?: boolean; own?: boolean; link?: boolean; listen?: boolean; download?: boolean; export?: boolean;
  schools?: MqSchool[]; link_schools?: MqSchool[]; agents?: { id: string; name: string }[];
  sync?: { at: string | null; ok: boolean | null }; dialer_url?: string | null;
};
export type MqSection = "live" | "calls" | "followups" | "reports" | "settings";
export const MQ_LABEL: Record<MqSection, string> = {
  get live() { return t("mq.live"); }, get calls() { return t("mq.calls"); }, get followups() { return t("mq.followups"); },
  get reports() { return t("mq.reports"); }, get settings() { return t("mq.settings"); },
};
/** mqSections من الويب (calls-caps.ts). */
export function mqSections(c: MqCaps): MqSection[] {
  if (!c.enabled) return c.owner ? ["settings"] : [];
  return ["live", "calls", "followups", ...(c.export ? (["reports"] as MqSection[]) : []), ...(c.owner ? (["settings"] as MqSection[]) : [])];
}
export const mqCaps = (org: string) => rpc<MqCaps>("mq_caps", { _org: org });
export const mqCallsList = (org: string, f: Record<string, unknown>, limit: number, offset: number) =>
  rpc<{ total: number; rows: Row[] }>("mq_calls_list", {
    _org: org, _school: f.school || null, _agent: f.agent || null, _dir: f.dir || null, _kind: f.kind || null,
    _from: f.from || null, _to: f.to || null, _q: String(f.q ?? "").trim() || null, _review: !!f.review, _limit: limit, _offset: offset,
  });
export const mqCallGet = (id: string) => rpc<Row>("mq_call_get", { _id: id });
export const mqCallSetSchool = (id: string, school: string) => rpc<unknown>("mq_call_set_school", { _id: id, _school: school });
export const mqCallSetContact = (id: string, kind: string, cid: string) => rpc<unknown>("mq_call_set_contact", { _id: id, _kind: kind, _cid: cid });
export const mqContactSave = (id: string, name: string, note: string) => rpc<unknown>("mq_contact_save", { _id: id, _name: name, _note: note });
export const mqRecTicket = (call: string, mode: "listen" | "download") => rpc<string>("mq_rec_ticket", { _call: call, _mode: mode });
export const mqCallOpenTicket = (id: string, title: string, body: string, priority: string, key: string) =>
  rpc<unknown>("mq_call_open_ticket", { _id: id, _title: title, _body: body, _priority: priority, _client_key: key });
export const mqCallLinkTicket = (id: string, ticket: string) => rpc<unknown>("mq_call_link_ticket", { _id: id, _ticket: ticket });
export const mqTicketSearch = (id: string, q: string) => rpc<Row[]>("mq_ticket_search", { _id: id, _q: q });
export const mqFollowupAdd = (call: string, outcome: string, note: string, due: string | null, assignee: string | null) =>
  rpc<unknown>("mq_followup_add", { _call: call, _outcome: outcome, _note: note, _due: due, _assignee: assignee });
export const mqFollowupDone = (id: string) => rpc<unknown>("mq_followup_done", { _id: id });
export const mqFollowupsList = (org: string, status: string, mine: boolean) => rpc<Row[]>("mq_followups_list", { _org: org, _school: null, _status: status, _mine: mine });
export const mqReport = (org: string, school: string | null, agent: string | null, from: string | null, to: string | null) =>
  rpc<Row>("mq_report", { _org: org, _school: school, _agent: agent, _from: from, _to: to });
export const mqExportLog = (org: string, what: string, rows: number) => rpc<unknown>("mq_export_log", { _org: org, _what: what, _rows: rows });
export const mqLinkInfo = (org: string) => rpc<Row>("mq_link_info", { _org: org });
export const mqSetDialer = (org: string, url: string) => rpc<unknown>("mq_set_dialer", { _org: org, _url: url });
export const mqSettings = (org: string) => rpc<Row>("mq_settings", { _org: org });
export const mqAgentMap = (org: string, identifier: string, user: string | null) => rpc<unknown>("mq_agent_map", { _org: org, _identifier: identifier, _user: user });
export const mqNumberMap = (org: string, number: string, school: string | null) => rpc<unknown>("mq_number_map", { _org: org, _number: number, _school: school, _label: null });
export const mqNumberRegister = (org: string, number: string, school: string | null) => rpc<unknown>("mq_number_register", { _org: org, _number: number, _school: school, _label: null });
export const mqLiveTicket = (org: string, d: Record<string, unknown>) => rpc<{ ticket: string; pending: boolean }>("mq_live_ticket", {
  _org: org, _school: d.school, _title: d.title, _body: d.body, _priority: d.priority, _category: d.category ?? null,
  _assignee: d.assignee ?? null, _call: d.call ?? null, _phone: d.phone ?? null, _client_key: d.client_key,
});
export const mqRecentCalls = (org: string, minutes: number) => rpc<Row[]>("mq_recent_calls", { _org: org, _minutes: minutes });
export const mqPendingTickets = (call: string) => rpc<Row[]>("mq_pending_tickets", { _org: null, _call: call });

// ---------------------------------------------------------------- automation (au_*)
// Web source: smart-school-management/src/components/automation/{page,lib,dashboard,rules,runs,approvals,access,channels-tab,simulation,templates}.tsx
// Permission model: caps come only from au_me (+ per-rule _au_rule_caps embedded in list rows); UI mirrors them.
export type AuMe = { owner: boolean; full: boolean; perms: Record<string, boolean>; separate_approver: boolean; delegations: Row[] };

export const auMe = (org: string) => rpc<AuMe>("au_me", { _org: org });
export const auRegistry = (org: string) => rpc<Row>("au_registry", { _org: org });
export const auLogDenied = (org: string, what: string) => rpc<unknown>("au_log_denied", { _org: org, _what: what });
export const auDashboard = (org: string, f: Record<string, unknown>) =>
  rpc<Row>("au_dashboard", { _org: org, _from: f.from || null, _to: f.to || null, _school: f.school || null, _section: f.section || null, _rule: null, _status: f.status || null });
export const auRulesList = (org: string, f: Record<string, unknown>, limit: number, offset: number) =>
  rpc<{ rows: Row[]; total: number }>("au_rules_list", {
    _org: org, _q: f.q ?? null, _status: f.status ?? null, _event: f.event ?? null, _section: f.section ?? null,
    _school: f.school ?? null, _sort: f.sort ?? "updated", _limit: limit, _offset: offset,
  });
export const auRuleGet = (id: string) => rpc<Row>("au_rule_get", { _id: id });
export const auRuleClone = (id: string) => rpc<unknown>("au_rule_clone", { _id: id });
export const auRuleValidate = (id: string) => rpc<unknown>("au_rule_validate", { _id: id });
export const auRuleSimulate = (id: string) => rpc<Row>("au_rule_simulate", { _id: id });
export const auRuleSubmit = (id: string) => rpc<unknown>("au_rule_submit", { _id: id });
export const auRuleSetActive = (id: string, on: boolean) => rpc<unknown>("au_rule_set_active", { _id: id, _on: on });
export const auRuleRunNow = (id: string) => rpc<unknown>("au_rule_run_now", { _id: id });
export const auRuleArchive = (id: string, on: boolean) => rpc<unknown>("au_rule_archive", { _id: id, _on: on });
export const auRuleRestoreVersion = (id: string, version: number) => rpc<unknown>("au_rule_restore_version", { _id: id, _version: version });
export const auApprovals = (org: string) => rpc<Row>("au_approvals", { _org: org });
export const auRuleDecide = (id: string, decision: "pass" | "changes" | "reject", note: string | null) =>
  rpc<unknown>("au_rule_decide", { _id: id, _decision: decision, _note: note });
export const auRuleApprove = (id: string) => rpc<unknown>("au_rule_approve", { _id: id });
export const auJobsList = (org: string, f: Record<string, unknown>, limit: number, offset: number) =>
  rpc<{ rows: Row[]; total: number }>("au_jobs_list", {
    _org: org, _status: f.status || null, _rule: f.rule || null, _school: f.school || null,
    _from: f.from || null, _to: f.to || null, _limit: limit, _offset: offset,
  });
export const auJobDetail = (id: number) => rpc<Row>("au_job_detail", { _id: id });
export const auJobRetry = (id: number) => rpc<unknown>("au_job_retry", { _id: id });
export const auAuditList = (org: string, action: string | null, limit: number, offset: number) =>
  rpc<{ rows: Row[]; total: number }>("au_audit_list", { _org: org, _rule: null, _action: action, _limit: limit, _offset: offset });
export const auAccess = (org: string) => rpc<Row>("au_access", { _org: org });
export const auPolicySave = (org: string, separate: boolean) => rpc<unknown>("au_policy_save", { _org: org, _separate: separate });
export const auDelegRevoke = (id: string, reason: string) => rpc<Row>("au_deleg_revoke", { _id: id, _reason: reason });
export const auDelegSave = (org: string, d: Record<string, unknown>) =>
  rpc<unknown>("au_deleg_save", {
    _org: org, _user: d.user, _schools: d.schools ?? null, _central: !!d.central, _sections: d.sections ?? null, _events: null,
    _actions: d.actions ?? null, _recipients: d.recipients ?? null, _starts: d.starts ?? null, _ends: d.ends ?? null, _reason: d.reason ?? "",
  });
export const auChannelsInfo = (org: string) => rpc<Row>("au_channels_info", { _org: org });
export const auWaTemplatesList = (org: string) => rpc<{ items: Row[] }>("au_wa_templates_list", { _org: org, _q: null });
export const auMsgsList = (org: string, status: string | null) => rpc<Row[]>("au_msgs_list", { _org: org, _status: status, _limit: 200 });
export const auTplList = (org: string) => rpc<Row[]>("au_tpl_list", { _org: org });
export const auTplUse = (org: string, id: string, name: string, schools: string[] | null, vals: Record<string, unknown>) =>
  rpc<string>("au_tpl_use", { _org: org, _id: id, _name: name, _schools: schools, _vals: vals });
export const auTplSetStatus = (id: string, status: string) => rpc<unknown>("au_tpl_set_status", { _id: id, _status: status });
export const auTplSave = (org: string, d: Record<string, unknown>) =>
  rpc<unknown>("au_tpl_save", { _org: org, _id: d.id ?? null, _rule: d.rule, _name: d.name, _description: d.description, _category: d.category, _note: d.note ?? null });
export const auMonitor = (org: string) => rpc<Row>("au_monitor", { _org: org });
export const auExistingJobs = (org: string) => rpc<Row>("au_existing_jobs", { _org: org });
export const auSetKill = (org: string, on: boolean, reason: string | null) => rpc<unknown>("au_set_kill", { _org: org, _on: on, _reason: reason });
export const auSettingsSave = (org: string, s: Record<string, unknown>) =>
  rpc<unknown>("au_settings_save", {
    _org: org, _quiet_start: s.quiet_start ?? null, _quiet_end: s.quiet_end ?? null, _workdays: s.workdays,
    _max: s.max, _family_max: s.family_max, _cap_defer_days: s.cap_defer_days, _merge_rules: !!s.merge_rules,
  });

// ---------------------------------------------------------------- whatsapp inbox (wa_*)
// Web source: smart-school-management/src/components/support/{whatsapp,whatsapp-actions,whatsapp-extras,whatsapp-transfer}.tsx
// RPCs مباشرة فقط. عمليات WATI التنفيذية (الإرسال، المزامنة، الوسائط، القوالب، البوتات، تنفيذ التحويل، خصائص جهة الاتصال)
// تبقى TanStack server functions على الويب لأنها تحتاج رمز WATI على الخادم — التطبيق يعرض ما تتيحه RPCs وينوّه.
/** بوابة تبويب واتساب (useWaOrgOk في الويب): مالك المؤسسة المربوطة أو حامل wa_inbox فيها. الخطأ = false كما في الويب. */
export const waOrgOk = async (org: string | null): Promise<boolean> => {
  if (!org) return false;
  try {
    return (await rpc<unknown>("wa_org_ok", { _org: org })) === true;
  } catch {
    return false;
  }
};
export const waMe = () => rpc<Row>("wa_me", {});
export const waConversationsList = (q: string, box: string) => rpc<Row[]>("wa_conversations_list", { _q: q || null, _box: box || null });
export const waMessagesList = (conv: string) => rpc<Row>("wa_messages_list", { _conv: conv });
export const waContactCard = (conv: string) => rpc<Row>("wa_contact_card", { _conv: conv });
export const waNoteAdd = (conv: string, body: string) => rpc<string>("wa_note_add", { _conv: conv, _body: body });
export const waTagSet = (conv: string, name: string, on: boolean) => rpc<unknown>("wa_tag_set", { _conv: conv, _name: name, _on: on });
export const waTagDefsFor = (conv: string) => rpc<Row[]>("wa_tag_defs_for", { _conv: conv });
export const waTagOrg = (conv: string) => rpc<string>("wa_tag_org", { _conv: conv });
export const waTagCanManage = async (conv: string): Promise<boolean> => {
  try {
    return (await rpc<unknown>("wa_tag_can_manage", { _conv: conv })) === true;
  } catch {
    return false;
  }
};
export const waTagDefSave = (org: string, id: string | null, name: string) => rpc<unknown>("wa_tag_def_save", { _org: org, _id: id, _name: name });
export const waTagDefDelete = (org: string, id: string) => rpc<unknown>("wa_tag_def_delete", { _org: org, _id: id });
export const waQuickList = () => rpc<Row[]>("wa_quick_list0", {});
export const waQuickSave = (id: string | null, title: string, body: string, active: boolean) =>
  rpc<string>("wa_quick_save0", { _id: id, _title: title, _body: body, _active: active });
export const waActCaps = (conv: string) => rpc<Row>("wa_act_caps", { _conv: conv });
export const waActLog = (conv: string) => rpc<Row[]>("wa_act_log", { _conv: conv });
export const waTransferOptions = (conv: string) => rpc<Row>("wa_transfer_options", { _conv: conv });
export const waTransferLog = (conv: string) => rpc<Row[]>("wa_transfer_log", { _conv: conv });
export const waCodes = () => rpc<Row>("wa_codes", {});
export const waLinkOperator = (code: string, user: string | null) => rpc<unknown>("wa_link_operator", { _code: code, _user: user });
export const waLinkTeam = (code: string, school: string | null, label: string | null) => rpc<unknown>("wa_link_team", { _code: code, _school: school, _label: label });
export const waLinkOperatorEmail = (code: string, email: string) => rpc<unknown>("wa_link_operator_email", { _code: code, _email: email });
export const waLinkTeamName = (code: string, name: string) => rpc<unknown>("wa_link_team_name", { _code: code, _name: name });
export const waBotChoices = () => rpc<Row>("wa_bot_choices", {});
export const waBotLink = (id: string | null, title: string, school: string | null) => rpc<unknown>("wa_bot_link", { _id: id, _title: title, _school: school });
