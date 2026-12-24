import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { putFile, signedFileUrl } from "./family";
import { uploadWithRetry } from "./upload";

/**
 * ws/05 التواصل (التعاميم، المجموعات، إدارة المجموعات، ضبط المحادثات، مركز الإشعارات).
 * كل استدعاء هنا نسخة حرفية من استعلام/RPC صفحات الويب المقابلة (src/components/comm/*، chat-settings.tsx، hub.tsx، notice.$id.tsx).
 * الخادم (RLS والدوال) هو الحكم؛ هذا الملف لا يضيف أي RPC جديد.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
type Json = Record<string, unknown>;

const rpc = async <T>(name: string, args?: Json): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, (args ?? {}) as never);
  if (error) throw error;
  return data as unknown as T;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tbl = (name: string): any => supabase.from(name as never);
const ok = async <T>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> => {
  const { data, error } = await q;
  if (error) throw error;
  return data as T;
};
export const myId = async () => (await supabase.auth.getUser()).data.user?.id ?? null;
export const newClientKey = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 0x3) | 0x8).toString(16); });

/* ------------------------------------------------------------------ ثوابت الويب (src/lib/comm.tsx) */
export const GROUP_TYPE_LABEL: Record<string, string> = {
  get committee() { return t("commApi.groupType.committee"); }, get department() { return t("commApi.groupType.department"); }, get team() { return t("commApi.groupType.team"); },
  get custom() { return t("commApi.groupType.custom"); }, get section() { return t("commApi.groupType.section"); }, get class() { return t("commApi.groupType.class"); }, get course() { return t("commApi.groupType.course"); },
};
export const PRIORITY_LABEL: Record<string, string> = { get normal() { return t("commApi.priority.normal"); }, get important() { return t("commApi.priority.important"); }, get urgent() { return t("commApi.priority.urgent"); } };
export const ROLE_AR: Record<string, string> = {
  get org_owner() { return t("commApi.role.org_owner"); }, get principal() { return t("commApi.role.principal"); }, get vice_principal() { return t("commApi.role.vice_principal"); },
  get dept_head() { return t("commApi.role.dept_head"); }, get supervisor() { return t("commApi.role.supervisor"); }, get student_affairs() { return t("commApi.role.student_affairs"); },
  get teacher() { return t("commApi.role.teacher"); }, get guardian() { return t("commApi.role.guardian"); }, get student() { return t("commApi.role.student"); },
  get counselor() { return t("commApi.role.counselor"); }, get nurse() { return t("commApi.role.nurse"); }, get security() { return t("commApi.role.security"); },
};

/* ------------------------------------------------------------------ التعاميم */
export const fetchSchoolsOf = (orgId: string) => ok<Row[]>(tbl("schools").select("id, name").eq("org_id", orgId).eq("is_active", true).order("name")).then((r) => r ?? []);
export const fetchCirculars = (schoolId: string) =>
  ok<Row[]>(tbl("circulars").select("*, circular_recipients(user_id, opened_at, ack_required_version, first_version), circular_acks(user_id, version)").or(`school_id.eq.${schoolId},target_schools.cs.{${schoolId}}`).order("created_at", { ascending: false }));
export const fetchCircularFiles = (id: string) => ok<Row[]>(tbl("files").select("*").eq("source_type", "circular").eq("source_id", id)).then((r) => r ?? []);
export const canManageCircular = (id: string) => rpc<boolean>("can_manage_circular", { _c: id }).then((r) => !!r);
export async function fetchCircularPublisher(id: string, version: number): Promise<string | null> {
  const { data: v } = await tbl("circular_versions").select("published_by").eq("circular_id", id).eq("version", version).maybeSingle();
  if (!v) return null;
  const { data: p } = await tbl("profiles").select("full_name, email").eq("id", (v as Row)["published_by"]).maybeSingle();
  return ((p as Row | null)?.["full_name"] || (p as Row | null)?.["email"]) ?? null;
}
export const openCircular = (id: string) => rpc<unknown>("open_circular", { _id: id });
export const ackCircular = (id: string) => rpc<unknown>("ack_circular", { _id: id });
export const circularDraftPreview = (id: string) => rpc<{ fp: string; rows: Row[] }>("circular_draft_preview", { _id: id });
export const publishCircularChecked = (id: string, fp: string) => rpc<number>("publish_circular_checked", { _id: id, _fp: fp });
export const reviseCircular = (id: string, title: string, body: string, newAck: boolean) => rpc<number>("revise_circular", { _id: id, _title: title, _body: body, _requires_new_ack: newAck });
export const remindCircularAck = (id: string) => rpc<number>("remind_circular_ack", { _id: id });
export const reopenCircular = (id: string) => rpc<unknown>("reopen_circular", { _id: id });
export const archiveCircular = (id: string) => rpc<unknown>("archive_circular", { _id: id });
export const circularStats = (id: string) => rpc<Row[]>("circular_stats", { _id: id }).then((r) => r ?? []);
export const circularVersions = (id: string) => ok<Row[]>(tbl("circular_versions").select("version, title, body, published_at, requires_ack, publisher_label").eq("circular_id", id).order("version", { ascending: false })).then((r) => r ?? []);
export type CircularDraft = { id: string | null; school: string; title: string; body: string; priority: string; requires_ack: boolean; ack_due: string | null; audience: Row; scope: string; schools: string[] | null };
export const saveCircular = (d: CircularDraft) => rpc<string>("save_circular", { _id: d.id, _school: d.school, _title: d.title, _body: d.body, _publisher: null, _priority: d.priority, _requires_ack: d.requires_ack, _ack_due: d.ack_due, _aud: d.audience, _scope: d.scope, _schools: d.schools });
export const circularAudienceOptions = (schools: string[]) => rpc<{ titles: Row[]; stages: Row[]; grades: Row[]; sections: Row[] }>("circular_audience_options", { _schools: schools });
export const previewCircularAudience = (school: string, aud: Row, scope: string, schools: string[] | null) => rpc<Row[]>("preview_circular_audience", { _school: school, _aud: aud, _scope: scope, _schools: schools });
export const fetchGroupOptions = (schools: string[]) => ok<Row[]>(tbl("conversations").select("id, title, school_id, group_type").eq("kind", "group").in("school_id", schools).eq("status", "active").order("title")).then((r) => r ?? []);
export const hubDeptPeople = (org: string, schools: string[]) => rpc<Row[]>("hub_dept_people", { _org: org, _schools: schools }).then((r) => r ?? []);
export const staffDirectory = (school: string | null, org: string | null) => rpc<Row[]>("staff_directory", { _school: school, _org: school ? null : org }).then((r) => r ?? []);
export async function attachCircularFile(circular: string, f: { uri: string; name: string; mime: string; size: number }) {
  const rec = (await rpc<Row[]>("create_circular_file", { _circular: circular, _name: f.name, _mime: f.mime, _size: f.size }))[0]!;
  await putFile({ id: rec["id"], storage_path: rec["storage_path"] }, f.uri, f.mime);
}
export { signedFileUrl };

/* ------------------------------------------------------------------ المجموعات وإدارتها */
export const fetchAdminGroups = (schoolId: string, orgId: string | null) =>
  ok<Row[]>(tbl("conversations").select("id, title, group_type, membership_mode, status, school_id, created_at").eq("kind", "group").or(`school_id.eq.${schoolId},and(school_id.is.null,org_id.eq.${orgId})`).order("created_at", { ascending: false })).then((r) => r ?? []);
export const fetchGroup = (id: string) => ok<Row>(tbl("conversations").select("*, departments(name)").eq("id", id).single());
export const fetchGroupPeople = (id: string) => rpc<Row[]>("conversation_people", { _conv: id }).then((r) => r ?? []);
export const fetchGroupAudit = (id: string) => ok<Row[]>(tbl("comm_audit").select("id, action, details, created_at, actor").eq("conversation_id", id).order("created_at", { ascending: false }).limit(50)).then((r) => r ?? []);
export const leaveGroup = (conv: string) => rpc<unknown>("leave_group", { _conv: conv });
export const setGroupStatus = (conv: string, status: "active" | "archived") => rpc<unknown>("set_group_status", { _conv: conv, _status: status });
export const setGroupRole = (conv: string, user: string, role: "member" | "moderator") => rpc<unknown>("set_group_role", { _conv: conv, _user: user, _role: role });
export const transferGroupOwner = (conv: string, user: string) => rpc<unknown>("transfer_group_owner", { _conv: conv, _user: user });
export const removeGroupMember = (conv: string, user: string) => rpc<unknown>("remove_group_member", { _conv: conv, _user: user });
export const addGroupMembers = (conv: string, users: string[]) => rpc<unknown>("add_group_members", { _conv: conv, _users: users });
export const updateGroupSettings = (c: Row, v: { title: string; description: string; post_policy: string; allow_attachments: boolean; history_policy: string; expires_at: string | null }) =>
  rpc<unknown>("update_group_settings", { _conv: c["id"], _expected: c["updated_at"], _title: v.title, _description: v.description, _post_policy: v.post_policy, _allow_attachments: v.allow_attachments, _history_policy: v.history_policy, _expires_at: v.expires_at });
export type Person = { user_id: string; full_name: string; roles: string[]; school_id: string; school_name: string; dept_name?: string | null; job_title?: string | null };
export type PickScope = { purpose: string; school: string | null; org: string | null };
const pickArgs = (s: PickScope) => ({ _purpose: s.purpose, _school: s.school, _org: s.org, _post: null });
export const peoplePick = (s: PickScope, q: string, role: string, dept: string, branch: string) =>
  rpc<Person[]>("people_pick", { ...pickArgs(s), _q: q || null, _role: role || null, _dept: dept || null, _branch: branch || null, _limit: 50 }).then((r) => r ?? []);
export const peoplePickByIds = (s: PickScope, ids: string[]) => rpc<Person[]>("people_pick", { ...pickArgs(s), _ids: ids, _limit: 500 }).then((r) => r ?? []);
export const peoplePickFacets = (s: PickScope) => rpc<{ kind: string; id: string; label: string }[]>("people_pick_facets", pickArgs(s)).then((r) => r ?? []);
export const fetchOptions = async (table: "departments" | "academic_years", school: string) => (await ok<Row[]>(tbl(table).select("id, name").eq("school_id", school).order("name"))).map((r) => ({ value: String(r["id"]), label: String(r["name"]) }));
export const fetchDerivedTeachers = (dept: string) => ok<Row[]>(tbl("teachers").select("full_name, user_id").eq("department_id", dept).eq("status", "active").not("user_id", "is", null)).then((r) => r ?? []);
export type NewGroup = { org: string | null; school: string | null; title: string; description: string; group_type: string; membership_mode: string; department: string | null; post_policy: string; allow_attachments: boolean; history_policy: string; expires_at: string | null; year: string | null; members: string[]; moderators: string[]; owner: string | null; key: string };
export const createGroup = (g: NewGroup) => rpc<unknown>("create_group", { _org: g.org, _school: g.school, _title: g.title, _description: g.description, _group_type: g.group_type, _membership_mode: g.membership_mode, _department: g.department, _post_policy: g.post_policy, _allow_attachments: g.allow_attachments, _history_policy: g.history_policy, _expires_at: g.expires_at, _year: g.year, _members: g.members, _moderators: g.moderators, _owner: g.owner, _request_key: g.key });
export const fetchCommSettings = async (schoolId: string) => {
  const { data } = await tbl("comm_settings").select("*").eq("school_id", schoolId).maybeSingle();
  return (data ?? { staff_direct_enabled: true, edit_window_minutes: 15, dept_head_groups: false, family_admin_roles: ["principal", "vice_principal", "student_affairs"] }) as Row;
};
/** حفظ إعدادات التواصل لكل فروع المجموعة (مدير النظام فقط في الويب: يمرر orgId). */
export async function saveCommSettings(orgId: string, schoolId: string, cur: Row) {
  const sch = await ok<Row[]>(tbl("schools").select("id").eq("org_id", orgId));
  const ids = (sch ?? []).map((x) => x["id"] as string);
  if (!ids.includes(schoolId)) ids.push(schoolId);
  await ok(tbl("comm_settings").upsert(ids.map((school_id) => ({ school_id, staff_direct_enabled: cur["staff_direct_enabled"], edit_window_minutes: Number(cur["edit_window_minutes"]), dept_head_groups: cur["dept_head_groups"], family_admin_roles: cur["family_admin_roles"], updated_at: new Date().toISOString() }))));
}
export const fetchReports = (schoolId: string) => ok<Row[]>(tbl("message_reports").select("*").eq("school_id", schoolId).order("created_at", { ascending: false })).then((r) => r ?? []);
export const reportDetail = (id: string) => rpc<Row[]>("report_detail", { _id: id }).then((r) => (r ?? [])[0] ?? {});
export const decideReport = (id: string, status: string, decision: string, hide: boolean) => rpc<unknown>("decide_report", { _id: id, _status: status, _decision: decision, _hide: hide });

/* ------------------------------------------------------------------ ضبط المحادثات (cs_admin) */
export type CsReply = { id: string; title: string; shortcut: string; body: string; roles: string[]; active: boolean };
export type CsRule = { id: string; kind: "welcome" | "off_hours"; name: string; body: string; school_ids: string[]; recipient_roles: string[]; priority: number; cooldown_hours: number; hours: { days: number[]; start: string; end: string }; sender_label: string; active: boolean; runs: number };
export type CsAdmin = {
  caps: { replies: boolean; autoreply: boolean; media: boolean };
  settings: { voice_enabled: boolean; voice_max_sec: number; voice_max_bytes: number; attachments_enabled: boolean };
  replies: CsReply[]; rules: CsRule[]; schools: { id: string; name: string }[];
  log: { at: string; entity: string; action: string; actor: string }[]; runs: { at: string; rule: string; result: string }[];
};
export const csAdmin = (org: string) => rpc<CsAdmin>("cs_admin", { _org: org });
export const csSettingsSave = (org: string, s: { voice: boolean; sec: number; mb: number; att: boolean }) => rpc<unknown>("cs_settings_save", { _org: org, _voice: s.voice, _max_sec: s.sec, _max_mb: s.mb, _attach: s.att });
export const csReplySave = (org: string, r: Partial<CsReply>) => rpc<unknown>("cs_reply_save", { _org: org, _id: r.id ?? null, _title: r.title ?? "", _shortcut: r.shortcut ?? "", _body: r.body ?? "", _roles: r.roles ?? [], _active: r.active ?? true });
export const csRuleSave = (org: string, r: Partial<CsRule>) => rpc<unknown>("cs_rule_save", { _org: org, _id: r.id ?? null, _kind: r.kind, _name: r.name ?? "", _body: r.body ?? "", _schools: r.school_ids ?? [], _roles: r.recipient_roles ?? [], _priority: r.priority ?? 100, _cooldown: r.cooldown_hours ?? 12, _hours: r.hours ?? {}, _label: r.sender_label ?? "", _active: r.active ?? false });
export const csRulePreview = (org: string, school: string, role: string, first: boolean, at: string | null) => rpc<{ match: boolean; rule?: string; label?: string; body?: string }>("cs_rule_preview", { _org: org, _school: school, _role: role, _first: first, _at: at });

/* ------------------------------------------------------------------ الإشعارات (hub: bc_*) */
export type BcScope = { view: string[]; draft: string[]; send: string[]; any: boolean; schools: { id: string; name: string }[]; departments: { id: string; name: string; school_id: string }[] };
export type BcTarget = { schools: string[]; all_schools?: boolean; categories: string[]; departments: string[]; mode: "all" | "pick"; users: string[] };
export type BcPerson = { user_id: string; name: string; category_label?: string; school?: string };
export type BcPreview = { count: number; fingerprint: string; by_school: Record<string, number>; by_category: Record<string, number>; people: BcPerson[] | null; dropped: BcPerson[] };
export type BcItem = { id: string; ref: string | null; title: string; status: string; rev: number; sent_at: string | null; created_at: string; sender: string; mine: boolean; recipients: number | null; read: number; failed: number; schools: string[] | null; categories: string[] | null; mode: string };
export type BcDetail = { id: string; ref: string | null; title: string; body: string; status: string; rev: number; target: BcTarget; sent_at: string | null; sender: string; copied_from: string | null; can: { edit: boolean; send: boolean; copy: boolean }; recipients: { name: string; school: string; category_label: string; notified: boolean; read_at: string | null }[] | null; log: { action: string; at: string; by: string }[] };
export type BcMy = { id: string; ref: string; title: string; body: string; sent_at: string; sender: string };
export type NoticeFile = { id: string; name: string; mime: string; size: number; path: string; uploaded: boolean };
export const bcScope = (org: string) => rpc<BcScope>("bc_scope", { _org: org });
export const bcList = (org: string, f: Record<string, string>) => rpc<BcItem[]>("bc_list", { _org: org, _f: f }).then((r) => r ?? []);
export const bcGet = (id: string) => rpc<BcDetail>("bc_get", { _id: id });
export const bcMy = (id: string) => rpc<BcMy>("bc_my", { _id: id });
export const bcPeople = (org: string, t: BcTarget, q: string | null, ids?: string[]) => rpc<BcPerson[]>("bc_people", ids ? { _org: org, _t: t, _q: null, _ids: ids } : { _org: org, _t: t, _q: q }).then((r) => r ?? []);
export const bcSave = (org: string, id: string | null, p: { title: string; body: string; target: BcTarget }, rev: number | null, client: string | null) => rpc<{ id: string; rev: number }>("bc_save", { _org: org, _id: id, _p: p, _rev: rev, _client: client });
export const bcPreview = (org: string, t: BcTarget) => rpc<BcPreview>("bc_preview", { _org: org, _t: t });
export const bcSend = (id: string, rev: number, fp: string) => rpc<{ ref: string; count: number }>("bc_send", { _id: id, _rev: rev, _fingerprint: fp });
export const bcCopy = (id: string) => rpc<string>("bc_copy", { _id: id });
export const bcDiscard = (id: string, rev: number) => rpc<unknown>("bc_discard", { _id: id, _rev: rev });
export const bcFiles = (id: string) => rpc<NoticeFile[]>("bc_files", { _id: id }).then((r) => r ?? []);
export const bcRemoveFile = (file: string) => rpc<unknown>("bc_remove_file", { _file: file });
export async function bcAddFile(id: string, f: { uri: string; name: string; mime: string; size: number }) {
  const row = (await rpc<{ id: string; storage_path: string }[]>("bc_add_file", { _id: id, _name: f.name, _mime: f.mime, _size: f.size }))[0]!;
  try {
    const buf = await (await fetch(f.uri)).arrayBuffer();
    const up = await uploadWithRetry("rikaz-files", row.storage_path, buf, { contentType: f.mime });
    if (up.error) throw up.error;
  } catch (e) { await bcRemoveFile(row.id).catch(() => undefined); throw e; }
}
export const noticeFileUrl = (path: string, name: string) => signedFileUrl(path, name);

/* ------------------------------------------------------------------ قائمة المجموعات (my_conversations / search_messages) */
export const fetchMyConvs = (school: string | null) => rpc<Row[]>("my_conversations", { _school: school }).then((r) => r ?? []);
export const searchMessages = (q: string, school: string | null) => rpc<Row[]>("search_messages", { _q: q, _school: school }).then((r) => r ?? []);

/* ------------------------------------------------------------------ المحادثات (thread.tsx / new-chat.tsx / classes.tsx) */
export const editMessage = (id: string, body: string) => rpc<unknown>("edit_message", { _id: id, _body: body });
export const deleteMessage = (id: string) => rpc<unknown>("delete_message", { _id: id });
export const pinMessage = (id: string, pin: boolean) => rpc<unknown>("pin_message", { _id: id, _pin: pin });
export const setMemberPrefs = (conv: string, p: { muted?: boolean; archived?: boolean }) => rpc<unknown>("set_member_prefs", { _conv: conv, _muted: p.muted ?? null, _archived: p.archived ?? null });
export const coSenderLabels = (conv: string) => rpc<Row[]>("co_sender_labels", { _conv: conv }).then((r) => r ?? []);
export type XbState = { mode: "off" | "all" | "scoped"; schools: string[]; roles: string[]; me: boolean; owner: boolean };
export const xbGet = (org: string) => rpc<XbState>("xb_get", { _org: org });
export const csCommMe = (org: string) => rpc<boolean>("cs_comm_me", { _org: org }).then((r) => r === true).catch(() => false);
export const csStartConversation = (org: string, other: string) => rpc<string>("cs_start_conversation", { _org: org, _other: other });
export const startXbranchConversation = (org: string, other: string) => rpc<string>("start_xbranch_conversation", { _org: org, _other: other });

/* مجموعات الشعب (classes.tsx): العضوية والإعدادات عبر class_group_* فقط */
export const mySectionGroups = (school: string) => rpc<Row[]>("my_section_groups", { _school: school }).then((r) => r ?? []);
export const classGroupMembers = (conv: string) => rpc<Row[]>("class_group_members", { _conv: conv }).then((r) => r ?? []);
export const classGroupCandidates = (conv: string, q: string) => rpc<Row[]>("class_group_candidates", { _conv: conv, _q: q }).then((r) => r ?? []);
export const classGroupAddMember = (conv: string, user: string, reason: string) => rpc<unknown>("class_group_add_member", { _conv: conv, _user: user, _reason: reason });
export const classGroupSetRole = (conv: string, user: string, role: "member" | "moderator") => rpc<unknown>("class_group_set_role", { _conv: conv, _user: user, _role: role });
export const classGroupRemoveMember = (conv: string, user: string, reason: string) => rpc<unknown>("class_group_remove_member", { _conv: conv, _user: user, _reason: reason });
export const classGroupRestoreAuto = (conv: string, user: string) => rpc<unknown>("class_group_restore_auto", { _conv: conv, _user: user });
export const classGroupSuccessor = async (conv: string): Promise<string | null> => {
  const next = (await rpc<string | null>("class_group_successor", { _conv: conv })) ?? null;
  return next ? ((await rpc<string | null>("class_group_room", { _conv: next })) ?? null) : null;
};
export const setClassGroupSettings = (conv: Row, patch: { post?: string; replies?: boolean; files?: boolean }) => rpc<unknown>("set_class_group_settings", { _conv: conv["id"], _post_policy: patch.post ?? conv["post_policy"], _allow_replies: patch.replies ?? conv["allow_replies"], _allow_attachments: patch.files ?? conv["allow_attachments"] });
export const courseRoster = (course: string) => rpc<Row[]>("course_roster", { _course: course }).then((r) => r ?? []);
export const sectionCourse = async (section: string) => ((await tbl("courses").select("id").eq("section_id", section).limit(1)).data?.[0]?.id ?? "") as string;

/* حضور أعضاء المحادثة (presence_conv) كما في group-panel.tsx / classes.tsx */
export const fetchPresenceConv = (conv: string) =>
  rpc<{ user_id: string; online: boolean; last_seen: string | null }[]>("presence_conv", { _conv: conv }).then((r) => new Map((r ?? []).map((x) => [x.user_id, { online: x.online, last_seen: x.last_seen }])));
