import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { uploadWithRetry } from "./upload";

/**
 * ws/07 events-family-visits-collaboration: كل الاستدعاءات هي نفس RPCs وجداول الويب (evt_*, gv_*, co_*, sv5_res_list).
 * الخادم هو الحكم في الصلاحيات؛ هذه الدوال لا تتحقق من شيء بنفسها.
 */
type Json = Record<string, unknown>;
export const rpc = async <T>(name: string, args: Json = {}): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};

/* ============================ الفعاليات (evt_*) ============================ */
export type Kind = "trip" | "general" | "course";
export type KindCaps = Record<string, boolean>;
export type EvtCaps = { owner: boolean; delegated: number; family: boolean; tpl_view: boolean; schools: { id: string; name: string; trip: KindCaps; general: KindCaps; course: KindCaps }[] };
export type AppCounts = { total: number; new: number; review: number; info_needed: number; accepted: number; rejected: number; cancelled: number };
export type EvtRow = {
  id: string; rev: number; kind: Kind; title: string; school_id: string; school: string; category: string | null; status: string; reg_open: boolean; reg_state: string;
  audience: "internal" | "external" | "both"; capacity: number | null; location: string | null; mode: string; first_at: string | null; last_at: string | null; sessions: number;
  apps: AppCounts; consents: { approved: number; declined: number } | null; updated_at: string;
};
export type Session = { id?: string; seq?: number; title: string | null; starts_at: string; ends_at: string | null; location: string | null };
export type FieldKind = "section" | "text" | "textarea" | "number" | "date" | "phone" | "email" | "select" | "multi" | "checkbox" | "file";
export type Field = {
  id: string; kind: FieldKind; label: string; help?: string | undefined; placeholder?: string | undefined; required?: boolean | undefined; audience?: "all" | "internal" | "external" | undefined;
  options?: string[] | undefined; role?: "name" | "phone" | "email" | "birth_date" | "guardian_name" | undefined; min?: number | undefined; max?: number | undefined; maxlen?: number | undefined;
  accept?: ("pdf" | "image" | "doc" | "sheet")[] | undefined; max_mb?: number | undefined; max_files?: number | undefined;
};
export type Answers = Record<string, string | boolean | string[]>;
export type CoreLabels = Record<string, { label?: string; help?: string }>;
export type TplLinkInfo = { version: number; latest: number; source: "group" | "school" | "default"; outdated: boolean };
export type TplKind = Kind | "apply";
export type EvtItem = EvtRow & {
  org_id: string; description: string | null; trainer: string | null; target: { all?: boolean; sections?: string[]; grades?: string[] }; reg_opens: string | null; reg_closes: string | null;
  conditions: string | null; cancel_reason: string | null; consent_required: boolean; consent_deadline: string | null; need_emergency: boolean; need_medical: boolean;
  link_active: boolean; token: string | null; published_at: string | null; created_by: string; created_at: string; caps: Record<string, boolean>; form_version: number;
  targets: number | null; session_list: Session[]; staff: { user_id: string; name: string; caps: string[] }[] | null;
  log: { action: string; at: string; by: string | null; details: Record<string, unknown>; internal?: boolean }[];
  extra: Answers; extra_fields: Field[]; core_labels: CoreLabels; tpl: TplLinkInfo; apply_tpl: TplLinkInfo | null;
};
export type EvtFile = { id: string; name: string; size_bytes: number; storage_path: string; field?: string };
export type AppRow = { id: string; rev: number; ref: string; item_id: string; item: string; school: string; category: string; source: string; name: string; phone: string | null; status: string; created_at: string; form_version: number };
export type AppFull = {
  id: string; rev: number; ref: string; status: string; category: string; source: string; form_version: number; current_version: number; fields: Field[]; answers: Record<string, unknown>;
  name: string; phone: string | null; email: string | null; birth_date: string | null; guardian_name: string | null; student: string | null; reason_internal: string | null; applicant_message: string | null;
  created_at: string; decided_by: string | null; decided_at: string | null; item: { id: string; title: string; school: string; capacity: number | null; status: string; accepted: number };
  caps: { review: boolean; decide: boolean }; notes: { body: string; by: string; at: string }[]; log: { action: string; at: string; by: string | null; details: Record<string, unknown>; internal: boolean }[];
};
export type Roster = {
  can_mark: boolean; sessions: { id: string; seq: number; title: string | null; starts_at: string }[];
  people: { app_id: string | null; student_id: string | null; name: string; category: string; source: string; extra: string | null }[];
  marks: { session_id: string; app_id: string | null; student_id: string | null; status: string }[];
};
export type Consent = { student_id: string; student: string; section: string | null; decision: string | null; at: string | null; by: string | null; emergency_name: string | null; emergency_phone: string | null; medical_ack: boolean | null; medical_note: string | null };
export type FormData = {
  draft: Field[]; draft_rev: number; version: number; can_edit: boolean; audience: string; published: Field[] | null;
  versions: { version: number; at: string; by: string; apps: number }[]; library: { item_id: string; title: string; school: string; version: number }[] | null;
};
export type TplBody = { fields: Field[]; core: CoreLabels };
export type TplCoreDef = { id: string; label: string; why: string };
export type TplOverview = { kinds: { kind: TplKind; version: number; published_at: string | null; draft_pending: boolean; fields: number; custom_schools: number }[]; group_edit: boolean; group_publish: boolean; schools: { id: string; name: string }[] };
export type TplDiff = { added?: string[]; removed?: string[]; changed?: string[]; core?: string[]; reordered?: boolean; version?: number };
export type TplData = {
  kind: TplKind; draft: TplBody; draft_rev: number; version: number; published: TplBody | null; group_published: TplBody | null; use_custom: boolean; has_draft: boolean;
  core: TplCoreDef[]; can_edit: boolean; can_publish: boolean; effective: { version: number; source: string } | null;
  versions: { version: number; at: string; by: string; items: number }[]; log: { action: string; at: string; by: string; details: TplDiff }[];
};
export type TplEff = { version_id: string | null; version: number; source: string; body: TplBody; core_defs: TplCoreDef[] };
export type CalRow = { kind: Kind; item_id: string; title: string; session: string | null; starts_at: string; ends_at: string | null; status: string; school: string | null };
export type AdmCalRow = { kind: string; id: string; title: string; day: string; start_time: string | null; end_time: string | null; status: string; link?: string | null };
export type Fam = {
  guardian: boolean; children: { id: string; name: string; school: string }[];
  events: { id: string; kind: Kind; title: string; description: string | null; status: string; location: string | null; school: string; student_id: string; student: string; cancel_reason: string | null; conditions: string | null;
    consent_required: boolean; consent_deadline: string | null; need_emergency: boolean; need_medical: boolean; sessions: { starts_at: string; ends_at: string | null; title: string | null }[];
    consent: { decision: string; at: string; emergency_name: string | null; emergency_phone: string | null; medical_ack: boolean; medical_note: string | null } | null }[];
  courses: { id: string; title: string; description: string | null; school: string; category: string | null; location: string | null; mode: string; trainer: string | null; conditions: string | null; reg_closes: string | null; capacity: number | null; sessions: { starts_at: string }[] }[];
  apps: { id: string; ref: string; item: string; student: string; status: string; message: string | null; created_at: string }[];
};
export type Person = { user_id: string; full_name: string; roles: string[]; school_id: string; school_name: string; job_title?: string | null };

export const evtCaps = (org: string) => rpc<EvtCaps>("evt_caps", { _org: org });
export const evtList = (org: string, school: string | null, kind: Kind | null, status: string, q: string) => rpc<EvtRow[]>("evt_list", { _org: org, _school: school, _kind: kind, _status: status || null, _q: q || null });
export const evtGet = (id: string) => rpc<EvtItem>("evt_get", { _id: id });
export const evtSave = (p: Json) => rpc<{ id: string; rev: number }>("evt_save", { _p: p });
export const evtSetStatus = (id: string, rev: number, action: string, reason?: string | null) => rpc<unknown>("evt_set_status", { _id: id, _rev: rev, _action: action, _reason: reason ?? null });
export const evtLink = (id: string, rev: number, action: string) => rpc<unknown>("evt_link", { _id: id, _rev: rev, _action: action });
export const evtApps = (p: { org: string; school?: string | null; item?: string | null; status?: string; cat?: string; q?: string; from?: string; to?: string; page: number }) =>
  rpc<{ total: number; rows: AppRow[] }>("evt_apps", { _org: p.org, _school: p.school ?? null, _item: p.item ?? null, _status: p.status || null, _cat: p.cat || null, _q: p.q || null, _from: p.from || null, _to: p.to || null, _limit: 50, _offset: p.page * 50 });
export const evtAppGet = (id: string) => rpc<AppFull>("evt_app_get", { _id: id });
export const evtAppAct = (id: string, rev: number, action: string, internal?: string | null, message?: string | null) => rpc<{ already?: boolean }>("evt_app_act", { _id: id, _rev: rev, _action: action, _internal: internal ?? null, _message: message ?? null });
export const evtAppNote = (id: string, body: string) => rpc<unknown>("evt_app_note", { _id: id, _body: body });
export const evtRoster = (item: string) => rpc<Roster>("evt_roster", { _item: item });
export const evtMark = (session: string, app: string | null, student: string | null, status: string | null) => rpc<unknown>("evt_mark", { _session: session, _app: app, _student: app ? null : student, _status: status });
export const evtConsents = (item: string) => rpc<Consent[]>("evt_consents", { _item: item });
export const evtStaffSet = (item: string, user: string, caps: string[]) => rpc<unknown>("evt_staff_set", { _item: item, _user: user, _caps: caps });
export const evtFiles = (item: string) => rpc<EvtFile[]>("evt_files", { _item: item });
export const evtAppFiles = (app: string) => rpc<EvtFile[]>("evt_app_files", { _app: app });
export const evtFileRemove = (file: string) => rpc<unknown>("evt_file_remove", { _file: file });
export const evtReport = (org: string, school: string | null, kind: Kind | null) => rpc<(EvtRow & { att: { present: number; marked: number } })[]>("evt_report", { _org: org, _school: school, _kind: kind });
export const evtCalendar = (org: string, school: string | null, from: string, to: string) => rpc<CalRow[]>("evt_calendar", { _org: org, _school: school, _from: from, _to: to });
export const admCalendar = (school: string, from: string, to: string) => rpc<AdmCalRow[]>("adm_calendar", { _school: school, _from: from, _to: to });
export const evtFamily = () => rpc<Fam>("evt_family", {});
export const evtConsent = (item: string, student: string, decision: string, p: Json) => rpc<unknown>("evt_consent", { _item: item, _student: student, _decision: decision, _p: p });
export const evtApplyForm = (item: string) => rpc<{ version: number; fields: Field[] }>("evt_apply_form", { _item: item });
export const evtApply = (item: string, student: string, version: number, answers: Answers, clientKey: string) => rpc<Record<string, unknown>>("evt_apply", { _item: item, _student: student, _version: version, _answers: answers, _client_key: clientKey });
export const evtFormGet = (item: string) => rpc<FormData>("evt_form_get", { _item: item });
export const evtFormSave = (item: string, rev: number, fields: Field[]) => rpc<{ draft_rev: number; draft: Field[] }>("evt_form_save", { _item: item, _rev: rev, _fields: fields });
export const evtFormPublish = (item: string, rev: number) => rpc<{ version: number }>("evt_form_publish", { _item: item, _rev: rev });
export const evtTplOverview = (org: string) => rpc<TplOverview>("evt_tpl_overview", { _org: org });
export const evtTplGet = (org: string, school: string | null, kind: TplKind) => rpc<TplData>("evt_tpl_get", { _org: org, _school: school, _kind: kind });
export const evtTplSave = (org: string, school: string | null, kind: TplKind, rev: number, body: TplBody) => rpc<{ draft_rev: number }>("evt_tpl_save", { _org: org, _school: school, _kind: kind, _rev: rev, _body: body });
export const evtTplPublish = (org: string, school: string | null, kind: TplKind, rev: number) => rpc<{ version: number }>("evt_tpl_publish", { _org: org, _school: school, _kind: kind, _rev: rev });
export const evtTplUse = (school: string | null, kind: TplKind, custom: boolean) => rpc<unknown>("evt_tpl_use", { _school: school, _kind: kind, _custom: custom });
export const evtTplEffective = (school: string, kind: TplKind) => rpc<TplEff>("evt_tpl_effective", { _school: school, _kind: kind });
export const evtItemTplPreview = (item: string, which: "item" | "apply") => rpc<{ diff: TplDiff; latest: number; source: string; apps: number | null }>("evt_item_tpl_preview", { _item: item, _which: which });
export const evtItemTplUpdate = (item: string, rev: number, which: "item" | "apply") => rpc<unknown>("evt_item_tpl_update", { _item: item, _rev: rev, _which: which });
/** شعب المدرسة لجمهور الفعالية (نفس استعلام الويب). */
export async function fetchSections(school: string): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase.from("sections" as never).select("id,name" as never).eq("school_id" as never, school as never).order("name" as never);
  if (error) throw error;
  return (data ?? []) as unknown as { id: string; name: string }[];
}
/** موظفون يمكن تفويضهم (people_pick للغرض evt_staff، نفس الويب) أو المسؤولون عن الزيارة (people_pick_visit_host). */
export type PickFilter = { role?: string; dept?: string; stage?: string; title?: string; branch?: string };
export type PickFacet = { kind: string; id: string; label: string };
export const pickPeople = (purpose: "evt_staff" | "visit_host", school: string, q: string, f: PickFilter = {}) =>
  purpose === "visit_host"
    ? rpc<Person[]>("people_pick_visit_host", { _school: school, _q: q || null, _role: f.role || null, _dept: null, _stage: f.stage || null, _title: f.title || null, _exclude: [] })
    : rpc<Person[]>("people_pick", { _purpose: purpose, _school: school, _org: null, _post: null, _q: q || null, _role: f.role || null, _dept: f.dept || null, _branch: f.branch || null, _limit: 50 });
/** فئات/أقسام/مراحل المنتقي (نفس people_pick_facets بالويب). فشلها لا يمنع البحث. */
export const pickFacets = (purpose: "evt_staff" | "visit_host", school: string): Promise<PickFacet[]> =>
  (purpose === "visit_host" ? rpc<PickFacet[]>("people_pick_visit_host", { _school: school, _facets: true }) : rpc<PickFacet[]>("people_pick_facets", { _purpose: purpose, _school: school, _org: null, _post: null }))
    .then((r) => r ?? []).catch(() => []);

/** رفع مرفق فعالية (staff): سجل الملف أولا ثم البايتات. */
export async function uploadItemFile(item: string, f: { uri: string; name: string; mime: string; size: number }) {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_evt_file", { _item: item, _name: f.name, _mime: f.mime || "application/octet-stream", _size: f.size });
  const s = rows[0];
  if (!s) throw new Error(t("eventsApi.prepareFailed"));
  const buf = await (await fetch(f.uri)).arrayBuffer();
  const up = await uploadWithRetry("rikaz-files", s.storage_path, buf, { contentType: f.mime || "application/octet-stream" });
  if (up.error) throw new Error(t("fam.uploadFailed"));
}
/** رفع مرفق في طلب تسجيل من حساب ركاز: يجهز الخادم الخانة ثم تُرفع البايتات بجلسة المستخدم. */
export async function uploadApplyFile(item: string, clientKey: string, field: string, f: { uri: string; name: string; mime: string; size: number }): Promise<string> {
  const s = await rpc<{ id: string; path: string }>("evt_file_prepare", { _item: item, _client_key: clientKey, _field: field, _name: f.name, _mime: f.mime, _size: f.size });
  const buf = await (await fetch(f.uri)).arrayBuffer();
  const up = await uploadWithRetry("rikaz-files", s.path, buf, { contentType: f.mime || "application/octet-stream" });
  if (up.error) throw new Error(t("fam.uploadFailed"));
  return s.id;
}

/* ============================ زيارات أولياء الأمور (gv_*) ============================ */
export type GvVisit = {
  id: string; rev: number; school_id: string; school: string; student_id: string; student: string; section: string | null; guardian: string;
  host_id: string | null; host: string | null; slot_date: string; slot_time: string; status: string; source: "school" | "guardian";
  arrived_at: string | null; left_at: string | null; reason_cat?: string; details?: string | null; awaiting?: "guardian" | "school" | null;
  conf_date?: string | null; conf_time?: string | null; proposed_by?: string | null; decision_reason?: string | null; internal_note?: string | null;
  guardian_phone?: string | null; guardian_id_tail?: string; created_at?: string;
};
export type GvDetail = GvVisit & { level: "full" | "family" | "reception"; side: "guardian" | "school" | null; reception: boolean; can_note: boolean; events: { action: string; at: string; by: string | null; details: Record<string, unknown>; internal: boolean }[] };
export type GvCaps = { view: boolean; manage: boolean; settings: boolean; reception: boolean; host: boolean; guardian: boolean; configured: boolean };
export type GvSlot = { day: string; at: string; free: boolean };
export type GvSettings = { configured: boolean; enabled: boolean; days: number[]; start_time: string; end_time: string; slot_minutes: number; closures: { id: string; on_date: string; reason: string | null }[] };

export const gvCaps = (school: string | null) => rpc<GvCaps>("gv_caps", { _school: school });
export const gvExpireDue = (school: string | null) => rpc<unknown>("gv_expire_due", { _school: school }).catch(() => null);
export const gvList = (school: string | null, view: string, q: string | null, status: string | null, from: string | null, to: string | null) => rpc<GvVisit[]>("gv_list", { _school: school, _view: view, _q: q, _status: status, _from: from, _to: to });
export const gvGet = (id: string) => rpc<GvDetail>("gv_get", { _id: id });
export const gvAct = (id: string, rev: number, action: string, p: Json = {}) => rpc<GvVisit>("gv_act", { _id: id, _action: action, _rev: rev, _p: p });
export const gvSlots = (school: string, from: string, to: string, exclude: string | null) => rpc<GvSlot[]>("gv_slots", { _school: school, _from: from, _to: to, _exclude: exclude });
export const gvStudents = (school: string, q: string) => rpc<{ id: string; name: string; section: string | null }[]>("gv_students", { _school: school, _q: q || null });
export const gvGuardians = (student: string) => rpc<{ id: string; name: string; relationship: string | null; phone: string | null; has_account: boolean }[]>("gv_guardians", { _student: student });
export const gvMyChildren = () => rpc<{ student_id: string; student: string; school_id: string; school: string }[]>("gv_my_children", {});
export const gvCreate = (p: Json) => rpc<string>("gv_create", { _p: p });
export const gvSettingsGet = (school: string) => rpc<GvSettings>("gv_settings_get", { _school: school });
export const gvSettingsSave = (school: string, p: GvSettings) => rpc<unknown>("gv_settings_save", { _school: school, _p: p });
export const gvClosureAdd = (school: string, date: string, reason: string) => rpc<unknown>("gv_closure_add", { _school: school, _date: date, _reason: reason });
export const gvClosureDel = (id: string) => rpc<unknown>("gv_closure_del", { _id: id });

/* ============================ التعاون (co_*) ============================ */
export type CoMaterial = {
  id: string; title: string; description: string | null; category: string; author: string; author_name: string | null; author_role: string | null; author_branch: string | null;
  created_at: string; stage_name: string | null; grade_name: string | null; co_reactions: { user_id: string; emoji: string }[];
};
export async function fetchLibrary(org: string, category: string, search: string, branch: string, page: number): Promise<{ rows: CoMaterial[]; count: number }> {
  let q = supabase.from("co_materials" as never).select("*, schools(name), co_reactions(*)" as never, { count: "exact" }).eq("org_id" as never, org as never).eq("category" as never, category as never);
  if (branch.trim()) q = q.eq("author_branch" as never, branch.trim() as never);
  const s = search.trim().replace(/[,()*%\\]/g, " ");
  if (s) q = q.ilike("title" as never, `%${s}%` as never);
  const { data, error, count } = await q.order("created_at" as never, { ascending: false }).order("id" as never).range(page * 24, page * 24 + 23);
  if (error) throw error;
  return { rows: (data ?? []) as unknown as CoMaterial[], count: Number(count ?? 0) };
}
export async function fetchLevels(school: string): Promise<{ stages: { id: string; name: string }[]; grades: { name: string; stage_id: string }[] }> {
  const [st, gr] = await Promise.all([
    supabase.from("stages" as never).select("id, name" as never).eq("school_id" as never, school as never).order("sort_order" as never),
    supabase.from("grades" as never).select("name, stage_id" as never).eq("school_id" as never, school as never).order("sort_order" as never),
  ]);
  return { stages: (st.data ?? []) as unknown as { id: string; name: string }[], grades: (gr.data ?? []) as unknown as { name: string; stage_id: string }[] };
}
export async function saveMaterial(p: { id?: string; org: string; school: string | null; me: string; title: string; description: string; category: string; stage: string; grade: string; files: { uri: string; name: string; mime: string; size: number }[] }): Promise<{ id: string; failed: number }> {
  const fields = { title: p.title.trim(), description: p.description, category: p.category, stage_name: p.stage || null, grade_name: p.grade || null };
  const q = p.id
    ? supabase.from("co_materials" as never).update(fields as never).eq("id" as never, p.id as never)
    : supabase.from("co_materials" as never).insert({ ...fields, org_id: p.org, school_id: p.school, author: p.me } as never);
  const { data, error } = await q.select().single();
  if (error) throw error;
  const id = (data as { id: string }).id;
  let failed = 0;
  for (const f of p.files) {
    try {
      const rec = await rpc<{ id: string; storage_path: string }>("co_add_file", { _material: id, _name: f.name, _mime: f.mime, _size: f.size });
      const buf = await (await fetch(f.uri)).arrayBuffer();
      const up = await uploadWithRetry("rikaz-files", rec.storage_path, buf, { contentType: f.mime });
      if (up.error) { failed++; await rpc("co_remove_file", { _id: rec.id }).catch(() => undefined); }
    } catch { failed++; }
  }
  return { id, failed };
}
export const removeMaterialFile = (id: string) => rpc<unknown>("co_remove_file", { _id: id });
export type SvResource = { id: string; kind: string; title: string; summary: string; domain: string; subjects: string[]; stages: string[]; scope: string; status: string; version: number; files: number };
export const fetchSupervisionShelf = (org: string) => rpc<SvResource[]>("sv5_res_list", { _org: org }).then((r) => (r ?? []).filter((x) => x.status === "published"));
