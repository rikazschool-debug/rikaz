import { supabase } from "./client";
import { putFile } from "./family";
import { tr } from "../i18n/tr";
import { lazy } from "../i18n/lazyobj";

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
export const DAY_NAMES = lazy(() => ([tr("wp5b.staff-admin.1"), tr("wp5b.staff-admin.2"), tr("wp5b.staff-admin.3"), tr("wp5b.staff-admin.4"), tr("wp5b.staff-admin.5"), tr("wp5b.staff-admin.6"), tr("wp5b.staff-admin.7")]));
export const dayName = (d: string) => DAY_NAMES[new Date(d + "T00:00:00Z").getUTCDay()]!;
export const hm = (t?: string | null) => (t ? t.slice(0, 5) : "");
export const riyadhDate = (ts: string) => new Date(ts).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
export const riyadhTime = (ts: string) => new Date(ts).toLocaleTimeString("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" });
export const fmtTs = (ts?: string | null) => (ts ? new Date(ts).toLocaleString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) : "—");

/* ---------- خرائط الحالات (مطابقة components/admin/shared.tsx) ---------- */
export const TASK_STATUS: Record<string, string> = {
  new: "جديد", in_progress: "قيد التنفيذ", awaiting_confirmation: "بانتظار التأكيد", done: "منجز", returned: "معاد للاستكمال", cancelled: "ملغى",
};
export const REQ_STATUS: Record<string, string> = {
  draft: "مسودة", submitted: "مقدم", in_progress: "قيد المعالجة", completed: "مكتمل", rejected: "مرفوض", returned: "معاد للاستكمال",
};
export const FORM_STATUS: Record<string, string> = { draft: "مسودة", active: "مفعل", archived: "مؤرشف" };
export const PRIORITY: Record<string, string> = { low: "منخفضة", normal: "عادية", high: "عالية" };
export const FIELD_TYPES: Record<string, string> = { text: "نص قصير", longtext: "نص طويل", choice: "اختيار", date: "تاريخ", number: "رقم" };
export const STAFF_ROLES: Record<string, string> = {
  principal: "مدير المدرسة", vice_principal: "الوكيل", dept_head: "رئيس القسم", supervisor: "المشرف", student_affairs: "شؤون الطلاب",
  teacher: "المعلم", counselor: "المرشد", nurse: "التوجيه الصحي", security: "الأمن",
};
export const DUTY_KIND: Record<string, string> = { break: "الفسحة", gate: "البوابة", corridor: "الممرات", prayer: "المصلى", bus: "الحافلات", classroom: "الفصل", other: "أخرى" };
export const DUTY_STATUS: Record<string, string> = { assigned: "مسندة", replaced: "استُبدلت ببديل", cancelled: "ملغاة" };
export const EXEC_STATUS: Record<string, string> = { pending: "لم يوثق", done: "نُفذت", not_done: "تعذر التنفيذ" };
export const MEETING_STATUS: Record<string, string> = { draft: "مسودة", scheduled: "مجدول", cancelled: "ملغى", held: "منعقد" };
export const RSVP: Record<string, string> = { pending: "لم يرد", accepted: "قبل", declined: "اعتذر", rejected: "رفض" };
/** عناوين سجل الأحداث (ACTIONS في المنصة). */
export const ACTIONS: Record<string, string> = {
  started: "بدأ التنفيذ", resubmitted: "أُعيد تقديمه", archived: "أُرشف", activated: "فُعّل", changed: "تغيير", file_added: "أُضيف مرفق", file_removed: "أُزيل مرفق",
  created: "أُنشئ", edited: "عُدّل", new_version: "إصدار جديد", draft: "حُفظت مسودة", submitted: "قُدّم", in_progress: "بدأت المعالجة", completed: "اكتمل",
  rejected: "رُفض", returned: "أُعيد", reassigned: "حُوّل", acknowledged: "اطّلع المسؤول", progress: "تحديث التقدم", done: "أُنجز",
  awaiting_confirmation: "بانتظار التأكيد", blocked: "عائق", comment: "تعليق", clarify: "طلب توضيح", updated: "تعديل", cancelled: "أُلغي", confirmed: "أُكّد",
  suggested: "اقتراح توزيع", assigned: "إسناد مناوبة", unassigned: "حذف من المسودة", published: "نُشر", substituted: "تعيين بديل", conflict_detected: "تعارض بعد تغيير الجدول",
  executed: "نُفذت", not_executed: "تعذر التنفيذ", excuse_requested: "طلب اعتذار", change_requested: "طلب تغيير", change_accepted: "قُبل الطلب", change_declined: "رُفض الطلب",
  invited: "أُرسلت الدعوات", live_started: "بدء الاجتماع الافتراضي", live_joined: "انضمام أول مرة للبث", live_ended: "إنهاء الاجتماع للجميع", live_removed: "إزالة مشارك من البث", live_allowed_back: "السماح بالعودة", rsvp_accepted: "قبول الدعوة", rsvp_declined: "اعتذار", rsvp_rejected: "رفض الدعوة", attendance: "تسجيل الحضور", minutes_started: "بدء المحضر", minutes_new_version: "إصدار جديد للمحضر",
  minutes_confirmed: "تثبيت المحضر", decision_added: "قرار جديد",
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
    for (const f of fs) f.uploader = nm[f.uploaded_by] ?? "مستخدم غير متاح";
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
  org_owner: "مالك المؤسسة", principal: "مدير المدرسة", vice_principal: "وكيل", dept_head: "رئيس قسم", supervisor: "مشرف تربوي",
  student_affairs: "شؤون الطلاب", teacher: "معلم", student: "طالب", guardian: "ولي أمر", counselor: "مرشد", nurse: "التوجيه الصحي", security: "الأمن",
};
export const rolesLabel = (rs: string[]) => rs.map((r) => PERSON_ROLE[r] ?? r).join("، ");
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
  if (m.live_status === "live") return "مباشر الآن";
  if (m.status === "scheduled" && m.live_status === "ended") return "انتهى";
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
