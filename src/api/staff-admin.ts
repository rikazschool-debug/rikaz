import { supabase } from "./client";
import { putFile } from "./family";
import "../i18n/dict";
import { localeOf, translate as t } from "../i18n/core";

/**
 * قراءات وكتابات أقسام الإدارة: التكليفات والطلبات والنماذج، المناوبات، الاجتماعات والقرارات.
 * نفس دوال وجداول منصة ركاز (admin.*.tsx) والخادم (RLS ودوال adm_* وpeople_pick) هو من يقرر ما يُسمح به.
 */
type Json = Record<string, unknown>;
const rpc = async <T>(name: string, args?: Json): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, (args ?? {}) as never);
  if (error) throw error;
  return data as unknown as T;
};

/* ---------- مساعدات التوقيت (بتوقيت الرياض كما في المنصة) ---------- */
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
/** بداية الأسبوع (الأحد) كما في منصة ركاز. */
export const weekStartOf = (d: string) => addDays(d, -new Date(d + "T00:00:00Z").getUTCDay());
export const DAY_NAMES: string[] = (() => { const k = ["day.sun", "day.mon", "day.tue", "day.wed", "day.thu", "day.fri", "day.sat"]; const a = new Array<string>(7); k.forEach((x, i) => Object.defineProperty(a, i, { get: () => t(x), enumerable: true, configurable: true })); return a; })();
export const dayName = (d: string) => DAY_NAMES[new Date(d + "T00:00:00Z").getUTCDay()]!;
export const hm = (t?: string | null) => (t ? t.slice(0, 5) : "");
export const riyadhDate = (ts: string) => new Date(ts).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
export const riyadhTime = (ts: string) => new Date(ts).toLocaleTimeString("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" });
export const fmtTs = (ts?: string | null) => (ts ? new Date(ts).toLocaleString(localeOf(), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) : "—");

/* ---------- خرائط الحالات (مطابقة components/admin/shared.tsx) ---------- */
export const TASK_STATUS: Record<string, string> = {
  get new() { return t("adm.taskStatus.new"); }, get in_progress() { return t("adm.taskStatus.in_progress"); }, get awaiting_confirmation() { return t("adm.taskStatus.awaiting_confirmation"); },
  get done() { return t("adm.taskStatus.done"); }, get returned() { return t("adm.taskStatus.returned"); }, get cancelled() { return t("adm.taskStatus.cancelled"); },
};
export const REQ_STATUS: Record<string, string> = {
  get draft() { return t("adm.reqStatus.draft"); }, get submitted() { return t("adm.reqStatus.submitted"); }, get in_progress() { return t("adm.reqStatus.in_progress"); },
  get completed() { return t("adm.reqStatus.completed"); }, get rejected() { return t("adm.reqStatus.rejected"); }, get returned() { return t("adm.reqStatus.returned"); },
};
export const FORM_STATUS: Record<string, string> = { get draft() { return t("adm.formStatus.draft"); }, get active() { return t("adm.formStatus.active"); }, get archived() { return t("adm.formStatus.archived"); } };
export const PRIORITY: Record<string, string> = { get low() { return t("adm.priority.low"); }, get normal() { return t("adm.priority.normal"); }, get high() { return t("adm.priority.high"); } };
export const FIELD_TYPES: Record<string, string> = { get text() { return t("adm.fieldType.text"); }, get longtext() { return t("adm.fieldType.longtext"); }, get choice() { return t("adm.fieldType.choice"); }, get date() { return t("adm.fieldType.date"); }, get number() { return t("adm.fieldType.number"); } };
export const STAFF_ROLES: Record<string, string> = {
  get principal() { return t("adm.staffRole.principal"); }, get vice_principal() { return t("adm.staffRole.vice_principal"); }, get dept_head() { return t("adm.staffRole.dept_head"); },
  get supervisor() { return t("adm.staffRole.supervisor"); }, get student_affairs() { return t("adm.staffRole.student_affairs"); },
  get teacher() { return t("adm.staffRole.teacher"); }, get counselor() { return t("adm.staffRole.counselor"); }, get nurse() { return t("adm.staffRole.nurse"); }, get security() { return t("adm.staffRole.security"); },
};
export const DUTY_KIND: Record<string, string> = { get break() { return t("adm.dutyKind.break"); }, get gate() { return t("adm.dutyKind.gate"); }, get corridor() { return t("adm.dutyKind.corridor"); }, get prayer() { return t("adm.dutyKind.prayer"); }, get bus() { return t("adm.dutyKind.bus"); }, get classroom() { return t("adm.dutyKind.classroom"); }, get other() { return t("adm.dutyKind.other"); } };
export const DUTY_STATUS: Record<string, string> = { get assigned() { return t("adm.dutyStatus.assigned"); }, get replaced() { return t("adm.dutyStatus.replaced"); }, get cancelled() { return t("adm.dutyStatus.cancelled"); } };
export const EXEC_STATUS: Record<string, string> = { get pending() { return t("adm.execStatus.pending"); }, get done() { return t("adm.execStatus.done"); }, get not_done() { return t("adm.execStatus.not_done"); } };
export const MEETING_STATUS: Record<string, string> = { get draft() { return t("adm.meetingStatus.draft"); }, get scheduled() { return t("adm.meetingStatus.scheduled"); }, get cancelled() { return t("adm.meetingStatus.cancelled"); }, get held() { return t("adm.meetingStatus.held"); } };
export const RSVP: Record<string, string> = { get pending() { return t("adm.rsvp.pending"); }, get accepted() { return t("adm.rsvp.accepted"); }, get declined() { return t("adm.rsvp.declined"); }, get rejected() { return t("adm.rsvp.rejected"); } };
/** عناوين سجل الأحداث (ACTIONS في المنصة). */
export const ACTIONS: Record<string, string> = {
  get started() { return t("adm.action.started"); },
  get resubmitted() { return t("adm.action.resubmitted"); },
  get archived() { return t("adm.action.archived"); },
  get activated() { return t("adm.action.activated"); },
  get changed() { return t("adm.action.changed"); },
  get file_added() { return t("adm.action.file_added"); },
  get file_removed() { return t("adm.action.file_removed"); },
  get created() { return t("adm.action.created"); },
  get edited() { return t("adm.action.edited"); },
  get new_version() { return t("adm.action.new_version"); },
  get draft() { return t("adm.action.draft"); },
  get submitted() { return t("adm.action.submitted"); },
  get in_progress() { return t("adm.action.in_progress"); },
  get completed() { return t("adm.action.completed"); },
  get rejected() { return t("adm.action.rejected"); },
  get returned() { return t("adm.action.returned"); },
  get reassigned() { return t("adm.action.reassigned"); },
  get acknowledged() { return t("adm.action.acknowledged"); },
  get progress() { return t("adm.action.progress"); },
  get done() { return t("adm.action.done"); },
  get awaiting_confirmation() { return t("adm.action.awaiting_confirmation"); },
  get blocked() { return t("adm.action.blocked"); },
  get comment() { return t("adm.action.comment"); },
  get clarify() { return t("adm.action.clarify"); },
  get updated() { return t("adm.action.updated"); },
  get cancelled() { return t("adm.action.cancelled"); },
  get confirmed() { return t("adm.action.confirmed"); },
  get suggested() { return t("adm.action.suggested"); },
  get assigned() { return t("adm.action.assigned"); },
  get unassigned() { return t("adm.action.unassigned"); },
  get published() { return t("adm.action.published"); },
  get substituted() { return t("adm.action.substituted"); },
  get conflict_detected() { return t("adm.action.conflict_detected"); },
  get executed() { return t("adm.action.executed"); },
  get not_executed() { return t("adm.action.not_executed"); },
  get excuse_requested() { return t("adm.action.excuse_requested"); },
  get change_requested() { return t("adm.action.change_requested"); },
  get change_accepted() { return t("adm.action.change_accepted"); },
  get change_declined() { return t("adm.action.change_declined"); },
  get invited() { return t("adm.action.invited"); },
  get live_started() { return t("adm.action.live_started"); },
  get live_joined() { return t("adm.action.live_joined"); },
  get live_ended() { return t("adm.action.live_ended"); },
  get live_removed() { return t("adm.action.live_removed"); },
  get live_allowed_back() { return t("adm.action.live_allowed_back"); },
  get rsvp_accepted() { return t("adm.action.rsvp_accepted"); },
  get rsvp_declined() { return t("adm.action.rsvp_declined"); },
  get rsvp_rejected() { return t("adm.action.rsvp_rejected"); },
  get attendance() { return t("adm.action.attendance"); },
  get minutes_started() { return t("adm.action.minutes_started"); },
  get minutes_new_version() { return t("adm.action.minutes_new_version"); },
  get minutes_confirmed() { return t("adm.action.minutes_confirmed"); },
  get decision_added() { return t("adm.action.decision_added"); },
};

export type FormField = { key?: string; label: string; type: string; required: boolean; options: string[] };
export const isLead = (role: string) => role === "principal" || role === "vice_principal";

/* ---------- الملخص ---------- */
export type AdmSummary = {
  tasks_today?: number; tasks_overdue?: number; tasks_needs_action?: number; requests_new?: number; requests_open_mine?: number;
  duty_gaps_week?: number; duty_changes_open?: number; duties_today_mine?: number; meetings_upcoming_mine?: number; decisions_open_mine?: number;
};
export const fetchAdmSummary = (school: string) => rpc<AdmSummary>("adm_summary", { _school: school }).then((r) => r ?? {});

/* ---------- أسماء الأطراف ---------- */
export const fetchPartyNames = (entity: string, id: string) =>
  rpc<{ user_id: string; full_name: string }[]>("adm_party_names", { _entity: entity, _id: id })
    .then((rows) => Object.fromEntries((rows ?? []).map((p) => [p.user_id, p.full_name])) as Record<string, string>);

/* ---------- سجل الأحداث ---------- */
export type AdmEvent = { id: string; action: string; details: { note?: string; body?: string; reason?: string } | null; created_at: string };
export async function fetchAdmEvents(entity: string, id: string): Promise<AdmEvent[]> {
  const { data, error } = await supabase.from("adm_events" as never).select("id, action, details, created_at").eq("entity", entity).eq("entity_id", id).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []) as unknown as AdmEvent[];
}

/* ---------- المرفقات الإدارية ---------- */
export type AdminFile = { id: string; name: string; storage_path: string; size_bytes: number | null; uploaded_by: string; created_at: string; uploader?: string };
export async function fetchAdminFiles(entity: string, id: string): Promise<AdminFile[]> {
  const { data, error } = await supabase.from("files" as never).select("id, name, storage_path, size_bytes, uploaded_by, created_at")
    .eq("source_type", "admin").eq("category", entity).eq("source_id", id).order("created_at");
  if (error) throw error;
  const fs = (data ?? []) as unknown as AdminFile[];
  if (fs.length && entity !== "duty") {
    const nm = await fetchPartyNames(entity, id);
    for (const f of fs) f.uploader = nm[f.uploaded_by] ?? t("adm.userUnavailable");
  }
  return fs;
}
export async function uploadAdminFile(entity: string, id: string, f: { uri: string; name: string; mime: string; size: number }): Promise<string> {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_admin_file", { _entity: entity, _id: id, _name: f.name, _mime: f.mime, _size: f.size });
  return putFile(rows[0]!, f.uri, f.mime);
}
export const removeAdminFile = (fileId: string) => rpc<unknown>("remove_admin_file", { _file: fileId });

/* ---------- دليل الموظفين ---------- */
export type StaffPerson = { user_id: string; full_name: string; role: string };
export const fetchStaffDirectory = (school: string) =>
  rpc<StaffPerson[]>("staff_directory", { _school: school }).then((rows) => {
    const seen = new Set<string>();
    return (rows ?? []).filter((r) => (seen.has(r.user_id) ? false : (seen.add(r.user_id), true)));
  });

/* ---------- اختيار الأشخاص (people_pick / people_pick_task) ---------- */
export type Person = { user_id: string; full_name: string; roles: string[]; school_id: string; school_name: string; dept_id?: string | null; dept_name?: string | null; employee_no?: string | null; job_title?: string | null; total?: number };
export const PERSON_ROLE: Record<string, string> = {
  get org_owner() { return t("adm.personRole.org_owner"); }, get principal() { return t("adm.personRole.principal"); }, get vice_principal() { return t("adm.personRole.vice_principal"); },
  get dept_head() { return t("adm.personRole.dept_head"); }, get supervisor() { return t("adm.personRole.supervisor"); },
  get student_affairs() { return t("adm.personRole.student_affairs"); }, get teacher() { return t("adm.personRole.teacher"); }, get student() { return t("adm.personRole.student"); },
  get guardian() { return t("adm.personRole.guardian"); }, get counselor() { return t("adm.personRole.counselor"); }, get nurse() { return t("adm.personRole.nurse"); }, get security() { return t("adm.personRole.security"); },
};
export const rolesLabel = (rs: string[]) => rs.map((r) => PERSON_ROLE[r] ?? r).join(t("adm.listSep"));
export type PickPurpose = "task" | "duty" | "meeting" | "decision" | "admin_form_handler";
const pickArgs = (purpose: PickPurpose, school: string, org?: string | null, post?: string | null) => ({ _purpose: purpose, _school: school, _org: org ?? null, _post: post ?? null });
export const peoplePick = (purpose: PickPurpose, school: string, f: { q?: string; role?: string; dept?: string; org?: string | null; post?: string | null } = {}) =>
  rpc<Person[]>("people_pick", { ...pickArgs(purpose, school, f.org, f.post), _q: f.q || null, _role: f.role || null, _dept: f.dept || null, _branch: null, _limit: 50 }).then((r) => r ?? []);
export const peoplePickByIds = (purpose: PickPurpose, school: string, ids: string[], org?: string | null, post?: string | null) =>
  ids.length ? rpc<Person[]>("people_pick", { ...pickArgs(purpose, school, org, post), _ids: [...new Set(ids)].sort(), _limit: 500 }).then((r) => r ?? []) : Promise.resolve([] as Person[]);
export const peoplePickTask = (school: string, f: { q?: string; role?: string; dept?: string; exclude?: string[] } = {}) =>
  rpc<Person[]>("people_pick_task", { _school: school, _q: f.q || null, _role: f.role || null, _dept: f.dept || null, _stage: null, _title: null, _exclude: f.exclude ?? [] }).then((r) => r ?? []);
export const peoplePickTaskFacets = (school: string) =>
  rpc<{ kind: string; id: string; label: string }[]>("people_pick_task", { _school: school, _facets: true }).then((r) => r ?? []);
export const peoplePickFacets = (purpose: PickPurpose, school: string, org?: string | null, post?: string | null) =>
  rpc<{ kind: string; id: string; label: string }[]>("people_pick_facets", pickArgs(purpose, school, org, post)).then((r) => r ?? []);

/* ---------- فروع المؤسسة وأقسامها (نطاق الاجتماعات بين الفروع) ---------- */
export type OrgSchool = { id: string; name: string };
export async function fetchOrgSchools(org: string): Promise<OrgSchool[]> {
  const { data, error } = await supabase.from("schools" as never).select("id, name").eq("org_id", org).order("name");
  if (error) throw error;
  return (data ?? []) as unknown as OrgSchool[];
}
export type DeptRow = { id: string; name: string; school_id: string; school_name: string; people: { user_id: string; name: string; role: string }[] };
export const hubDeptPeople = (org: string, schools: string[]) =>
  rpc<DeptRow[]>("hub_dept_people" as never, { _org: org, _schools: [...schools].sort() } as never).then((r) => r ?? []);

/* ---------- التكليفات ---------- */
export type TaskRow = {
  id: string; title: string; status: string; priority: string; start_date: string | null; progress: number | null;
  overdue?: boolean; needs_me?: boolean; blocked?: boolean; assignee_name: string | null; assigner_name: string | null; department?: string | null; total?: number;
};
export const fetchTasks = (school: string, f: { scope: string; status?: string; priority?: string; q?: string; page?: number; size?: number }) =>
  rpc<TaskRow[]>("adm_task_list", {
    _school: school, _scope: f.scope, _q: f.q?.trim() || null, _status: f.status || null, _priority: f.priority || null,
    _assignee: null, _dept: null, _from: null, _to: null, _limit: f.size ?? 25, _offset: (f.page ?? 0) * (f.size ?? 25),
  }).then((r) => r ?? []);

export type TaskDetail = {
  id: string; title: string; description: string | null; status: string; priority: string; start_date: string | null; due_date: string | null;
  progress: number; rev: number; assignee: string; assigner: string; participants: string[] | null; acknowledged_at: string | null;
  proof_required: string | null; needs_confirmation: boolean; blocked_reason: string | null; done_at: string | null;
};
export async function fetchTask(id: string): Promise<(TaskDetail & { names: Record<string, string> }) | null> {
  const { data, error } = await supabase.from("adm_tasks" as never).select("*").eq("id", id).limit(1);
  if (error) throw error;
  const t = ((data ?? []) as unknown as TaskDetail[])[0];
  if (!t) return null;
  const names = await fetchPartyNames("task", id);
  return { ...t, names };
}
export type NewTaskInput = { title: string; description: string; assignee: string; start_date: string; priority: string; proof_required: string; needs_confirmation: boolean; participants: string[] };
export const createTask = (school: string, d: NewTaskInput, client: string) =>
  rpc<unknown>("adm_create_task", { _school: school, _d: { ...d, due_date: d.start_date }, _client: client });
export const taskAck = (id: string) => rpc<unknown>("adm_task_ack", { _id: id });
export const taskProgress = (id: string, progress: number, note: string, rev: number) => rpc<unknown>("adm_task_progress", { _id: id, _progress: progress, _note: note, _rev: rev });
export const taskComplete = (id: string, note: string, rev: number) => rpc<unknown>("adm_task_complete", { _id: id, _note: note, _rev: rev });
export const taskBlocked = (id: string, reason: string) => rpc<unknown>("adm_task_blocked", { _id: id, _reason: reason });
export const taskReview = (id: string, action: "confirm" | "return" | "cancel", reason: string | null, rev: number) =>
  rpc<unknown>("adm_task_review", { _id: id, _action: action, _reason: reason, _rev: rev });
export const taskComment = (id: string, body: string, clarify: boolean, client: string) =>
  rpc<unknown>("adm_task_comment", { _id: id, _body: body, _clarify: clarify, _client: client });

/* ---------- الطلبات والنماذج ---------- */
export type RequestRow = {
  id: string; form_name: string; form_version: number; status: string; submitted_by: string | null; handler: string | null;
  handling?: boolean; submitted_at: string | null; total?: number;
};
export const fetchRequests = (school: string, f: { scope: string; status?: string; q?: string; page?: number; size?: number }) =>
  rpc<RequestRow[]>("adm_request_list", {
    _school: school, _scope: f.scope, _q: f.q?.trim() || null, _status: f.status || null, _form: null, _limit: f.size ?? 25, _offset: (f.page ?? 0) * (f.size ?? 25),
  }).then((r) => r ?? []);

export type RequestDetail = {
  id: string; form_id: string; form_name: string; form_version: number; status: string; rev: number;
  submitted_by: string; handler_user: string | null; handler_note: string | null;
  answers: Record<string, string> | null; fields: FormField[]; updated_at: string;
};
export async function fetchRequest(id: string): Promise<(RequestDetail & { allow_files: boolean; names: Record<string, string> }) | null> {
  const { data, error } = await supabase.from("adm_requests" as never).select("*").eq("id", id).limit(1);
  if (error) throw error;
  const r = ((data ?? []) as unknown as RequestDetail[])[0];
  if (!r) return null;
  const { data: fm } = await supabase.from("adm_forms" as never).select("allow_files").eq("id", r.form_id).limit(1);
  const allow = (((fm ?? []) as unknown as { allow_files: boolean | null }[])[0]?.allow_files) ?? true;
  const names = await fetchPartyNames("request", id);
  return { ...r, allow_files: allow ?? true, names };
}
export const saveRequest = (id: string | null, form: string | null, answers: Record<string, string>, rev: number | null) =>
  rpc<{ id: string; rev: number }>("adm_save_request", { _id: id, _form: form, _answers: answers, _rev: rev });
export const submitRequest = (id: string, rev: number) => rpc<unknown>("adm_submit_request", { _id: id, _rev: rev });
export const handleRequest = (id: string, action: "start" | "complete" | "return" | "reject", note: string | null, rev: number) =>
  rpc<unknown>("adm_handle_request", { _id: id, _action: action, _note: note, _rev: rev });
export const reassignRequest = (id: string, user: string, reason: string) => rpc<unknown>("adm_reassign_request", { _id: id, _user: user, _reason: reason });

export type AdmForm = {
  id: string; name: string; description: string | null; version: number; status: string;
  audience: string[]; fields: FormField[]; allow_files: boolean | null; purpose: string | null; handler_user: string | null;
};
export async function fetchForms(school: string): Promise<AdmForm[]> {
  const { data, error } = await supabase.from("adm_forms" as never).select("*").eq("school_id", school).order("name").order("version", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as AdmForm[];
}
export async function fetchActiveForms(school: string, role: string): Promise<AdmForm[]> {
  const { data, error } = await supabase.from("adm_forms" as never).select("id, name, description, version, audience").eq("school_id", school).eq("status", "active").order("name");
  if (error) throw error;
  return ((data ?? []) as unknown as AdmForm[]).filter((f) => (f.audience ?? []).includes(role));
}
export type FormInput = { name: string; description: string; purpose: string; handler_user: string; audience: string[]; allow_files: boolean; fields: FormField[] };
export const saveForm = (id: string | null, school: string, d: FormInput) => rpc<unknown>("adm_save_form", { _id: id, _school: school, _d: d as unknown as Json });
export const setFormStatus = (id: string, status: "active" | "archived") => rpc<unknown>("adm_set_form_status", { _id: id, _status: status });

/* ---------- المناوبات ---------- */
export type DutyRow = {
  id: string; post: string; post_id?: string; date: string; start_time: string | null; end_time: string | null;
  status: string; substitute?: boolean; exec_status: string; ack_at: string | null; open_change?: string | null;
  cancel_reason?: string | null; exec_note?: string | null; rev: number;
  user_id?: string; user_name?: string; kind?: string; conflict?: string | null; roster_status?: string; total?: number;
};
export const fetchDuties = (school: string, f: { scope: string; from: string; to: string; status?: string; post?: string; q?: string; page?: number; size?: number }) =>
  rpc<DutyRow[]>("adm_duty_list", {
    _school: school, _scope: f.scope, _q: f.q?.trim() || null, _from: f.from, _to: f.to, _status: f.status || null, _post: f.post || null,
    _limit: f.size ?? 100, _offset: (f.page ?? 0) * (f.size ?? 100),
  }).then((r) => r ?? []);
export const dutyAck = (id: string) => rpc<unknown>("adm_duty_ack", { _id: id });
export const dutyExec = (d: DutyRow, done: boolean, note: string) => rpc<unknown>("adm_duty_exec", { _id: d.id, _status: done ? "done" : "not_done", _note: note, _rev: d.rev });
export const dutyRequestChange = (id: string, kind: "excuse" | "change", reason: string) => rpc<unknown>("adm_duty_request_change", { _id: id, _kind: kind, _reason: reason });

export type DutyRoster = { id: string; status: string; version: number | null; rev: number; effective_from: string | null; published_at: string | null; report: { method?: string; gaps?: { date: string; post: string; start: string; missing: number; eligible: number; reasons?: Record<string, number> }[] } | null };
export async function fetchRoster(school: string, week: string): Promise<DutyRoster | null> {
  const { data, error } = await supabase.from("adm_duty_rosters" as never).select("*").eq("school_id", school).eq("week_start", week).limit(1);
  if (error) throw error;
  return ((data ?? []) as unknown as DutyRoster[])[0] ?? null;
}
export type CoverageRow = { date: string; post: string; post_id: string; kind: string; start_time: string; end_time: string; required: number; assigned: number; names?: string };
export const fetchCoverage = (roster: string) => rpc<CoverageRow[]>("adm_duty_coverage", { _roster: roster }).then((r) => r ?? []);
export const rosterOpen = (school: string, week: string) => rpc<unknown>("adm_duty_roster_open", { _school: school, _week: week });
export const rosterSuggest = (roster: string, rev: number) => rpc<unknown>("adm_duty_suggest", { _roster: roster, _rev: rev });
export type DutyPreview = { recipients: { user_id: string; name: string; count: number }[]; gaps: number; conflicts: { id: string; name: string; post: string; date: string; reason: string }[] };
export const rosterPreview = (roster: string) => rpc<DutyPreview>("adm_duty_preview", { _roster: roster });
export const rosterPublish = (roster: string, rev: number) => rpc<unknown>("adm_duty_publish", { _roster: roster, _rev: rev });
export const dutyAssign = (roster: string, post: string, date: string, user: string, client: string) =>
  rpc<unknown>("adm_duty_assign", { _roster: roster, _post: post, _date: date, _user: user, _client: client });
export const dutyRemove = (id: string, reason: string | null) => rpc<unknown>("adm_duty_remove", { _id: id, _reason: reason });
export const dutySubstitute = (id: string, user: string, reason: string, client: string) =>
  rpc<unknown>("adm_duty_substitute", { _id: id, _user: user, _reason: reason, _client: client });
export type DutyLoadRow = { user_id: string; name?: string; full_name?: string; count?: number; duties?: number };
export const dutyLoad = (school: string, from: string, to: string) => rpc<DutyLoadRow[]>("adm_duty_load", { _school: school, _from: from, _to: to }).then((r) => r ?? []);
export type DutyChangeRow = { id: string; user_name: string; post: string; date: string; kind: string; status: string; reason: string; decision_note: string | null };
export const dutyChangeList = (school: string, status?: string) => rpc<DutyChangeRow[]>("adm_duty_change_list", { _school: school, _status: status || null }).then((r) => r ?? []);
export const dutyDecideChange = (id: string, accept: boolean, note: string) => rpc<unknown>("adm_duty_decide_change", { _id: id, _accept: accept, _note: note });

export type DutySettings = { max_per_week: number; load_weeks: number };
export async function fetchDutySettings(school: string): Promise<DutySettings> {
  const { data } = await supabase.from("adm_duty_settings" as never).select("*").eq("school_id", school).limit(1);
  return (((data ?? []) as unknown as DutySettings[])[0]) ?? { max_per_week: 3, load_weeks: 4 };
}
export const dutySaveSettings = (school: string, max: number, weeks: number) => rpc<unknown>("adm_duty_save_settings", { _school: school, _max: max, _weeks: weeks });
export type DutyPost = { id: string; name: string; kind: string; days: number[]; start_time: string; end_time: string; required: number; eligible_roles: string[]; active: boolean };
export async function fetchDutyPosts(school: string): Promise<DutyPost[]> {
  const { data, error } = await supabase.from("adm_duty_posts" as never).select("*").eq("school_id", school).order("start_time");
  if (error) throw error;
  return (data ?? []) as unknown as DutyPost[];
}
export const dutySavePost = (id: string | null, school: string, d: Omit<DutyPost, "id"> & { id?: string }) =>
  rpc<unknown>("adm_duty_save_post", { _id: id, _school: school, _d: d as unknown as Json });
export type DutyExempt = { user_id: string; reason: string; until: string | null };
export async function fetchDutyExempt(school: string): Promise<DutyExempt[]> {
  const { data, error } = await supabase.from("adm_duty_exempt" as never).select("*").eq("school_id", school);
  if (error) throw error;
  return (data ?? []) as unknown as DutyExempt[];
}
export const dutySetExempt = (school: string, user: string, reason: string | null, until: string | null, remove: boolean) =>
  rpc<unknown>("adm_duty_set_exempt", { _school: school, _user: user, _reason: reason, _until: until, _remove: remove });

/* ---------- الاجتماعات والقرارات ---------- */
export type MeetingRow = {
  id: string; title: string; status: string; live_status?: string | null; mode: string | null; scope?: string | null; privacy?: string | null;
  starts_at: string; duration_min: number | null; location: string | null; school_name?: string | null; organizer_name?: string | null;
  members?: number | null; my_rsvp?: string | null; am_organizer?: boolean | null; total?: number;
};
export const fetchMeetings = (school: string, f: { scope: string; status?: string; mode?: string; q?: string; from?: string; to?: string; page?: number; size?: number }) =>
  rpc<MeetingRow[]>("adm_meeting_list", {
    _school: school, _org: null, _scope: f.scope, _q: f.q?.trim() || null, _status: f.status || null, _mode: f.mode || null,
    _from: f.from || null, _to: f.to || null, _limit: f.size ?? 25, _offset: (f.page ?? 0) * (f.size ?? 25),
  }).then((r) => r ?? []);
export const meetingLiveLabel = (m: MeetingRow) => {
  if (m.live_status === "live") return t("adm.liveNow");
  if (m.status === "scheduled" && m.live_status === "ended") return t("adm.ended");
  return MEETING_STATUS[m.status] ?? m.status;
};

export type MeetingDetail = {
  id: string; title: string; purpose: string | null; status: string; mode: string | null; scope: string | null; privacy: string | null;
  starts_at: string; duration_min: number | null; location: string | null; link: string | null; agenda: string | null;
  needs_rsvp: boolean; minutes_writer: string | null; organizer: string; school_id: string | null; org_id: string | null; rev: number;
  audience: { all_schools?: boolean; schools?: string[]; categories?: string[]; departments?: string[] } | null; cancel_reason?: string | null; live_status?: string | null;
};
export type MeetingMember = { user_id: string; rsvp: string | null; attended: boolean | null; role?: string | null };
export type MinutesRow = {
  id: string; version: number; status: string; rev: number; topics: { title: string; discussion: string }[];
  present: string[] | null; absent: string[] | null; written_by: string | null; saved_at: string; confirmed_at: string | null; confirmed_by: string | null;
};
export async function fetchMeeting(id: string): Promise<{ m: MeetingDetail; members: MeetingMember[]; names: Record<string, string>; minutes: MinutesRow[] } | null> {
  const { data, error } = await supabase.from("adm_meetings" as never).select("*").eq("id", id).limit(1);
  if (error) throw error;
  const m = ((data ?? []) as unknown as MeetingDetail[])[0];
  if (!m) return null;
  const [mem, names, mins] = await Promise.all([
    supabase.from("adm_meeting_members" as never).select("*").eq("meeting_id", id),
    fetchPartyNames("meeting", id),
    supabase.from("adm_minutes" as never).select("*").eq("meeting_id", id).order("version", { ascending: false }),
  ]);
  return { m, members: (mem.data ?? []) as unknown as MeetingMember[], names, minutes: (mins.data ?? []) as unknown as MinutesRow[] };
}
export type MeetingConflict = { user_id?: string; name?: string; title?: string; starts_at?: string; reason?: string };
export const meetingConflicts = (id: string) => rpc<MeetingConflict[]>("adm_meeting_conflicts", { _id: id }).then((r) => r ?? []);
export type MeetingInput = {
  title: string; purpose: string; date: string; time: string; end: string; location: string; link: string; agenda: string;
  privacy: string; needs_rsvp: boolean; minutes_writer: string; members: string[]; mode: string; scope: string; host: string; change_reason: string;
};
export const meetingSave = (meeting: MeetingDetail | null, school: string, d: MeetingInput, rev: number | null, client: string | null) => {
  const payload = { ...d, starts_at: `${d.date}T${d.time}:00+03:00`, ends_at: `${d.date}T${d.end}:00+03:00`, link: d.mode === "virtual" ? "" : d.link };
  return rpc<{ id: string; rev: number }>("adm_meeting_save", { _id: meeting?.id ?? null, _school: school, _d: payload as unknown as Json, _rev: rev, _client: client });
};
export type AudienceTarget = { mode: "all"; all_schools: boolean; schools: string[]; categories: string[]; departments: string[] };
export const meetingSetAudience = (id: string, rev: number, t: AudienceTarget) => rpc<unknown>("adm_meeting_set_audience", { _id: id, _rev: rev, _t: t as unknown as Json });
export type AudiencePreview = { count?: number; total?: number; names?: string[] };
export const meetingAudiencePreview = (host: string, scope: string, t: AudienceTarget, picks: string[]) =>
  rpc<AudiencePreview>("adm_meeting_audience_preview", { _school: host, _scope: scope, _t: t as unknown as Json, _picks: picks });
export const meetingSend = (id: string, rev: number) => rpc<unknown>("adm_meeting_send", { _id: id, _rev: rev });
export const meetingCancel = (id: string, reason: string, rev: number) => rpc<unknown>("adm_meeting_cancel", { _id: id, _reason: reason, _rev: rev });
export const meetingRsvp = (id: string, rsvp: "accepted" | "rejected" | "declined", note: string | null) => rpc<unknown>("adm_meeting_rsvp", { _id: id, _rsvp: rsvp, _note: note });
export const meetingAttendance = (id: string, marks: { user_id: string; attended: boolean }[]) => rpc<unknown>("adm_meeting_attendance", { _id: id, _marks: marks as unknown as Json });
export const minutesSave = (meeting: string, d: { topics: { title: string; discussion: string }[]; present: string[]; absent: string[] }, rev: number | null) =>
  rpc<unknown>("adm_minutes_save", { _meeting: meeting, _d: { ...d, topics: d.topics.filter((t) => t.title.trim()) } as unknown as Json, _rev: rev });
export const minutesConfirm = (id: string, rev: number) => rpc<unknown>("adm_minutes_confirm", { _id: id, _rev: rev });
export const decisionCreate = (meeting: string, branch: string, d: { body: string; assignee: string; due_date: string; priority: string }, client: string) =>
  rpc<unknown>("adm_decision_create", { _meeting: meeting, _d: { ...d, school_id: branch }, _client: client });

export type DecisionRow = {
  id: string; body: string; assignee_name: string | null; due_date: string | null; priority: string; status: string;
  overdue?: boolean; meeting_title?: string | null; task_id: string | null; total?: number;
};
export const fetchDecisions = (school: string, f: { scope: string; status?: string; q?: string; page?: number; size?: number; meeting?: string }) =>
  rpc<DecisionRow[]>("adm_decision_list", {
    _school: school, _scope: f.scope, _meeting: f.meeting ?? null, _q: f.q?.trim() || null, _status: f.status || null, _limit: f.size ?? 25, _offset: (f.page ?? 0) * (f.size ?? 25),
  }).then((r) => r ?? []);
