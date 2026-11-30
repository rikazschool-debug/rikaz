/**
 * الموارد البشرية (1): ملفات الموظفين، العقود، المستندات، الخطابات، التوظيف، الأداء، التدريب.
 * مصدر الويب: smart-school-management → hr.tsx, hr_.contracts/documents/letters/recruit/performance/training.tsx + components/hr/*.
 * كل القراءات والكتابات عبر نفس دوال hr_* في الويب؛ الخادم يحدد النطاق والحقول المخفية.
 */
import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";

type Json = Record<string, unknown>;
export async function rpc<T>(name: string, args: Json = {}): Promise<T> {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
}
const clean = (o: Json) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined && v !== null));

/* ---------- ملفات الموظفين (hr.tsx) ---------- */
export type HrCaps = { view: boolean; sensitive: boolean; create: boolean; edit: boolean; export: boolean; print?: boolean };
export type HrMe = { enabled: boolean; owner: boolean; caps: HrCaps; org_wide: boolean; schools: { id: string; name: string; create: boolean }[]; me: string | null; team: boolean };
export type HrAssign = { id: string; school_id: string; school: string; job_title: string | null; department: string | null; manager: string | null; teacher_id: string | null; start_date: string; end_date: string | null; is_primary: boolean; active: boolean };
export type HrEmp = { id: string; employee_no: string; full_name: string; display_name?: string | null; job_title: string | null; phone?: string | null; email?: string | null; gender?: string | null; hire_date?: string | null; status: string; end_date?: string | null; notes?: string | null; has_login?: boolean; self_access?: boolean; self_linked_at?: string | null; self_access_at?: string | null; self_access_by?: string | null; national_id?: string | null; nationality?: string | null; birth_date?: string | null; sensitive?: boolean; assignments?: HrAssign[] };
export type HrEmpDetail = { view: "hr" | "self" | "manager"; employee: HrEmp; assignments: HrAssign[]; can_edit: boolean; events?: { at: string; action: string; reason: string | null; by: string; entity: string }[] };
export type HrAccount = { has_login: boolean; self_access: boolean; roles: { role: string; school: string | null; active: boolean }[]; templates: string[]; is_teacher?: boolean };
export type HrProfile = Record<string, string | null | boolean | undefined> & { sensitive?: boolean; manager_id?: string | null; manager?: string | null; manager_no?: string | null; manager_kind?: string | null; department?: string | null };
export type HrCand = { accounts: { user_id: string; name: string; roles: string[]; schools: { id: string; name: string }[] | null }[]; teachers: { teacher_id: string; name: string; school_id: string; school: string; user_id: string | null; specialization: string | null }[] };

export const hrMe = (org: string) => rpc<HrMe>("hr_me", { _org: org });
export const hrEmployees = (org: string, school: string | null, q: string | null, status: string | null) => rpc<HrEmp[]>("hr_employee_list", { _org: org, _school: school || null, _q: q || null, _status: status || null });
export const hrEmployee = (id: string) => rpc<HrEmpDetail>("hr_employee_get", { _id: id });
export const hrEmployeeAccount = (id: string) => rpc<HrAccount>("hr_employee_account", { _id: id });
export const hrProfile = (emp: string) => rpc<HrProfile>("hr_employee_profile_get", { _emp: emp });
export const hrCandidates = (org: string) => rpc<HrCand>("hr_candidates", { _org: org });
export const hrDupCheck = (org: string, no: string | null, nid: string | null) => rpc<{ no_used: boolean; no_emp: string | null; nid_used: boolean; nid_emp: string | null }>("hr_employee_dupcheck", { _org: org, _no: no, _nid: nid });
export const hrEmployeeSave = (org: string, id: string | null, p: Json, reason: string | null) => rpc<string>("hr_employee_save", { _org: org, _id: id, _p: id ? p : clean(p), _reason: reason });
export const hrProfileSave = (org: string, emp: string, p: Record<string, string>, reason: string | null, allowEmpty = false) => {
  const q = allowEmpty ? p : Object.fromEntries(Object.entries(p).filter(([, v]) => v !== ""));
  return Object.keys(q).length ? rpc<unknown>("hr_employee_profile_save", { _org: org, _emp: emp, _p: q, _mode: "set", _reason: reason }) : Promise.resolve(null);
};
export const hrProfileSaveEdit = (org: string, emp: string, p: Record<string, string>, reason: string | null) => rpc<unknown>("hr_employee_profile_save", { _org: org, _emp: emp, _p: p, _mode: "set", _reason: reason });
export const hrOwners = (org: string) => rpc<{ user_id: string; name: string; employee_id: string | null }[]>("hr_org_owners", { _org: org });
export const hrSelfAccessSet = (emp: string, active: boolean, reason: string | null) => rpc<unknown>("hr_self_access_set", { _emp: emp, _active: active, _reason: reason });

/* ---------- العقود (hr_.contracts.tsx) ---------- */
export type CompLine = { kind: "basic" | "allowance" | "benefit"; label: string; amount: string; currency: string; period: "monthly" | "annual" | "one_time" };
export type CData = { kind: string; job_title: string | null; start_date: string; end_date: string | null; probation_days: number | null; probation_terms: string | null; terms: string | null; notes: string | null; assignment_id: string | null; template_id: string | null; template_name?: string; template_version?: number; body?: string; comp?: CompLine[] };
export type CVersion = { id: string; version: number; status: string; effective_from: string; reason: string | null; updated_at: string; data: CData; comp_hidden: boolean; created_by: string | null; issued_by: string | null; issued_at: string | null; ack_at: string | null; ack_source: string | null; ack_reason: string | null; ack_by: string | null };
export type CRow = { id: string; contract_no: string; status: string; employee_id: string; employee: string; employee_no: string; school_id: string; school: string; kind: string; job_title: string | null; start_date: string; end_date: string | null; in_force: number | null; expired: boolean; renewed?: boolean; renewal_gap?: number | null; renewal_pending?: boolean; days_left: number | null; pending_version: number | null; draft_version: number | null; basic: { amount: number; currency: string; period: string } | null };
export type CDetail = {
  self?: boolean;
  contract: { id: string; contract_no: string; status: string; in_force: number | null; start_date: string; end_date: string | null; ended_on: string | null; end_reason?: string | null; school_id?: string; school: string; parent_id?: string | null; parent_no?: string | null; employee_id?: string; employee?: string; employee_no?: string; has_login?: boolean };
  versions: CVersion[]; renewals?: { id: string; contract_no: string; status: string }[];
  can?: { draft: boolean; approve: boolean; comp_view: boolean; comp_edit: boolean };
  events?: { at: string; action: string; reason: string | null; by: string }[];
};
export type CCaps = { enabled: boolean; caps: Record<"view" | "draft" | "approve" | "comp_view" | "comp_edit" | "export", boolean>; templates_admin: boolean; schools: { id: string; name: string; draft: boolean }[] };
export type CTpl = { id: string; name: string; body: string; version: number; is_active: boolean };
export type HrSettings = { contract_alert_days: number[]; reviewed: boolean; notify_employee: boolean; updated_at: string | null; updated_by: string | null; can_edit: boolean; job_time: string; active: boolean; decided_at: string | null; decided_by: string | null; decision_reason: string | null; source: "migrated" | "explicit" | null; auto_runs: { job: string; at: string; status: string; message: string | null }[]; history: { action: string; at: string; by: string | null; reason: string | null }[] };
const strip = (f: Json) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ""));
export const contractCaps = (org: string) => rpc<CCaps>("hr_contract_caps", { _org: org });
export const contractList = (org: string, f: Record<string, string>) => rpc<CRow[]>("hr_contract_list", { _org: org, _f: strip(f) });
export const contractGet = (id: string) => rpc<CDetail>("hr_contract_get", { _id: id });
export const contractApprover = (id: string) => rpc<{ draft: boolean; version?: number; other_approver?: boolean; me_blocked?: boolean }>("hr_contract_approver_check", { _id: id });
export const contractTemplates = (org: string) => rpc<CTpl[]>("hr_template_list", { _org: org });
export const contractTemplateSave = (org: string, id: string | null, name: string, body: string, active: boolean) => rpc<unknown>("hr_template_save", { _org: org, _id: id, _name: name, _body: body, _active: active });
export const contractSave = (org: string, id: string | null, p: Json, reason: string | null) => rpc<string>("hr_contract_save", { _org: org, _id: id, _p: strip(p), _reason: reason || null });
export const contractIssue = (id: string, version: number) => rpc<unknown>("hr_contract_issue", { _id: id, _version: version, _reason: null });
export const contractWithdraw = (id: string, version: number, reason: string) => rpc<unknown>("hr_contract_withdraw", { _id: id, _version: version, _reason: reason });
export const contractPaperAck = (id: string, version: number, decision: "accept" | "reject", reason: string) => rpc<unknown>("hr_contract_ack", { _id: id, _version: version, _decision: decision, _reason: reason, _paper: true });
export const contractEnd = (id: string, action: "cancel" | "terminate", date: string | null, reason: string) => rpc<unknown>("hr_contract_end", { _id: id, _action: action, _date: date, _reason: reason });
export const hrSettings = (org: string) => rpc<HrSettings>("hr_settings_get", { _org: org });
export const hrSettingsSave = (org: string, days: number[], notifyEmployee: boolean) => rpc<unknown>("hr_settings_save", { _org: org, _days: days, _notify_employee: notifyEmployee });
export const hrSettingsAlerts = (org: string, active: boolean, reason: string | null) => rpc<unknown>("hr_settings_set_alerts", { _org: org, _active: active, _reason: reason });

/* ---------- المستندات (hr_.documents.tsx + components/hr/documents.tsx) ---------- */
export type DocVersion = { id: string; version: number; status: string; title: string | null; doc_no: string | null; issuer: string | null; issued_on: string | null; expires_on: string | null; has_file: boolean; file_name: string | null; uploaded_at: string; uploaded_by: string | null; reviewed_at: string | null; reviewed_by: string | null; review_reason: string | null };
export type DocRow = { id: string | null; employee_id: string; employee: string; employee_no: string; school: string | null; type_id: string; type: string; confidential: boolean; needs_number?: boolean; needs_expiry?: boolean; contract_id?: string | null; contract_no?: string | null; status: string; accepted_version?: number | null; current?: DocVersion | null; latest?: DocVersion | null };
export type DocDetail = DocRow & { versions: DocVersion[]; self: boolean; can: { review: boolean; download: boolean; upload: boolean }; events: { at: string; action: string; reason: string | null; by: string }[] | null };
export type DocType = { id: string; name: string; confidential?: boolean; needs_number: boolean; needs_expiry: boolean; employee_upload?: boolean; required_all?: boolean; required_kinds?: string[]; alert_days?: number[]; is_active?: boolean };
export type DocCaps = { enabled: boolean; types_admin: boolean; caps: Record<"view" | "sensitive" | "upload" | "review" | "download" | "export" | "settings", boolean>; schools: { id: string; name: string }[] };
export const docCaps = (org: string) => rpc<DocCaps>("hr_doc_caps", { _org: org });
export const docTypes = (org: string) => rpc<DocType[]>("hr_doc_types_list", { _org: org });
export const docList = (org: string, f: Record<string, string>) => rpc<DocRow[]>("hr_doc_list", { _org: org, _f: strip(f) });
export const docGet = (id: string) => rpc<DocDetail>("hr_doc_get", { _id: id });
export const docReview = (version: string, decision: "accept" | "reject", reason: string | null) => rpc<unknown>("hr_doc_review", { _version: version, _decision: decision, _reason: reason });
export const docTypeSave = (org: string, id: string | null, p: Json) => rpc<unknown>("hr_doc_type_save", { _org: org, _id: id, _p: p });
/** رفع نسخة: تسجيل الخادم ← رفع الملف الخاص إلى rikaz-files ← تأكيد (نفس مسار الويب). */
export async function docUpload(org: string, p: Json, file: { uri: string; name: string; mime: string; size: number }) {
  const s = await rpc<{ version_id: string; storage_path: string }>("hr_doc_upload_start", { _org: org, _p: p, _name: file.name, _mime: file.mime, _size: file.size });
  const buf = await (await fetch(file.uri)).arrayBuffer();
  let err: unknown = null;
  for (let i = 0; i < 3; i++) {
    const up = await supabase.storage.from("rikaz-files").upload(s.storage_path, buf, { contentType: file.mime, upsert: true });
    if (!up.error) { err = null; break; }
    err = up.error;
  }
  if (err) throw new Error(t("adm.uploadFailed"));
  await rpc<unknown>("hr_doc_upload_done", { _version: s.version_id });
}
/** رابط مؤقت (60 ثانية) لفتح الملف الخاص. */
export async function docFileUrl(versionId: string): Promise<string> {
  const f = await rpc<{ storage_path: string; name: string }>("hr_doc_file", { _version: versionId });
  const { data, error } = await supabase.storage.from("rikaz-files").createSignedUrl(f.storage_path, 60, { download: f.name });
  if (error || !data) throw new Error(t("hr.fileOpenDenied"));
  return data.signedUrl;
}

/* ---------- الخطابات (hr_.letters.tsx + components/hr/letters.tsx) ---------- */
export type LetterCan = { review: boolean; issue: boolean; edit: boolean; cancel: boolean; reissue: boolean };
export type LetterRow = { id: string; employee_id: string; employee: string; employee_no: string; school: string | null; template_id: string; template: string; kind: string; template_version: number; needs_review: boolean; has_comp: boolean; status: string; rev: number; purpose: string | null; addressee: string | null; requested_by: string | null; requested_at: string; mine_request: boolean; reviewed_by: string | null; reviewed_at: string | null; decision_reason: string | null; ref_no: string | null; issued_by: string | null; issued_at: string | null; cancel_reason: string | null; cancelled_at: string | null; parent_id: string | null; parent_ref: string | null; children: { id: string; ref_no: string | null; status: string }[]; org_name: string; body?: string | null; body_hidden?: boolean; can: LetterCan; events?: { at: string; action: string; reason: string | null; by: string }[] | null };
export type LetterTpl = { id: string; name: string; kind: string; version: number; needs_review: boolean; employee_request: boolean; has_comp: boolean; is_active: boolean; updated_at: string; body: string | null };
export type LetterVar = { key: string; label: string; comp?: boolean };
export type LetterCaps = { enabled: boolean; templates_admin: boolean; vars: LetterVar[]; caps: Record<"view" | "create" | "review" | "issue" | "comp" | "templates" | "export", boolean> };
export const letterCaps = (org: string) => rpc<LetterCaps>("hr_letter_caps", { _org: org });
export const letterTemplates = (org: string) => rpc<LetterTpl[]>("hr_letter_templates", { _org: org });
export const letterList = (org: string, f: Record<string, string>) => rpc<LetterRow[]>("hr_letter_list", { _org: org, _f: strip(f) });
export const letterGet = (id: string) => rpc<LetterRow>("hr_letter_get", { _id: id });
export const letterCreate = (org: string, employee: string, template: string, purpose: string, addressee: string) => rpc<string>("hr_letter_create", { _org: org, _employee: employee, _template: template, _purpose: purpose, _addressee: addressee });
export const letterAct = (fn: "hr_letter_decide" | "hr_letter_issue" | "hr_letter_update" | "hr_letter_reissue" | "hr_letter_cancel", args: Json) => rpc<unknown>(fn, args);
export const letterPreview = (org: string, body: string, employee: string | null) => rpc<{ text: string | null; missing: string[]; unknown: string[] }>("hr_letter_preview", { _org: org, _body: body, _employee: employee });
export const letterTemplateSave = (org: string, id: string | null, p: Json) => rpc<unknown>("hr_letter_template_save", { _org: org, _id: id, _p: p });

/* ---------- التوظيف (hr_.recruit.tsx) ---------- */
type ExtCaps = Record<"view" | "manage" | "approve" | "convert" | "export" | "org" | "sensitive" | "assign" | "review" | "publish" | "evaluator" | "evidence", boolean>;
export type Ext = { owner: boolean; hr: boolean; items: { ext: string; enabled: boolean; reason: string | null; by: string | null; at: string }[]; recruit: ExtCaps; recruit_schools: { id: string; name: string }[]; housing: ExtCaps; insurance: ExtCaps; performance: ExtCaps };
export const extList = (org: string) => rpc<Ext>("hr_ext_list", { _org: org });
export const extSet = (org: string, ext: string, on: boolean, reason: string) => rpc<unknown>("hr_ext_set", { _org: org, _ext: ext, _on: on, _reason: reason });
export type Vac = { id: string; ref: string; school: string; job_title: string; subject: string | null; stage: string | null; seats: number; reason: string; status: string; rev: number; created_by: string; decided_by: string | null; decision_reason: string | null; candidates: number; hired: number; can: { decide: boolean; add: boolean; close: boolean } };
export type Cand = { id: string; vacancy_id: string; vacancy: string; vacancy_ref: string; school: string; full_name: string; email: string | null; phone: string | null; national_id: string | null; sensitive: boolean; education: string | null; experience: string | null; languages: string | null; stage: string; stage_reason: string | null; rev: number; employee_id: string | null; converted_by: string | null };
export type Offer = { id: string; version: number; terms: { job_title: string; start_date: string; basic: number; allowances: string | null; notes: string | null }; status: string; created_by: string; approved_by: string | null; response_ref: string | null; response_reason: string | null; can_approve: boolean };
export type CandD = Cand & { interviews: { id: string; held_on: string; panel: string; criteria: { name: string; score: number }[]; result: string; notes: string | null; by: string }[]; offers: Offer[]; can: { manage: boolean; convert: boolean } };
export const rcVacancies = (org: string, status: string) => rpc<Vac[]>("hr_rc_vacancies", { _org: org, _f: status ? { status } : {} });
export const rcVacancySave = (org: string, p: Json) => rpc<unknown>("hr_rc_vacancy_save", { _org: org, _p: p });
export const rcVacancyAct = (id: string, rev: number, action: string, reason: string | null) => rpc<unknown>("hr_rc_vacancy_act", { _id: id, _rev: rev, _action: action, _reason: reason });
export const rcCandidates = (org: string, vacancy: string) => rpc<Cand[]>("hr_rc_candidates", { _org: org, _f: { vacancy } });
export const rcCandidate = (id: string) => rpc<CandD>("hr_rc_candidate_get", { _id: id });
export const rcCandidateSave = (vac: string, p: Json) => rpc<unknown>("hr_rc_candidate_save", { _vac: vac, _p: p });
export const rcStage = (id: string, rev: number, stage: string, reason: string | null) => rpc<unknown>("hr_rc_candidate_stage", { _id: id, _rev: rev, _stage: stage, _reason: reason });
export const rcInterview = (cand: string, p: Json) => rpc<unknown>("hr_rc_interview_add", { _cand: cand, _p: p });
export const rcOfferSave = (cand: string, rev: number, p: Json) => rpc<unknown>("hr_rc_offer_save", { _cand: cand, _rev: rev, _p: p });
export const rcOfferAct = (offer: string, action: string, ref: string | null, reason: string | null) => rpc<unknown>("hr_rc_offer_act", { _offer: offer, _action: action, _ref: ref, _reason: reason });
export const rcConvert = (cand: string, rev: number, linkExisting: boolean) => rpc<unknown>("hr_rc_convert", { _cand: cand, _rev: rev, _p: linkExisting ? { link_existing: true } : {} });

/* ---------- الأداء (hr_.performance.tsx) ---------- */
export type Crit = { key: string; label: string; weight: number; max: number };
export type PfSetup = { caps: Record<"view" | "assign" | "review" | "publish" | "evidence" | "export", boolean>; forms: { id: string; name: string; category: string; active: boolean; version: number; criteria: Crit[] }[]; cycles: { id: string; name: string; period_start: string; period_end: string; status: string }[]; schools: { id: string; name: string }[] };
export type PfSrc = { source: string; ref: string; date: string; label: string; summary: string };
export type PfRev = { id: string; cycle: string; cycle_id: string; employee_id: string; employee: string; employee_no: string; school: string; form: string; criteria: Crit[]; evaluator: string; status: string; scores: Record<string, number>; total: number | null; comments: string | null; evidence: PfSrc[] | null; evidence_hidden: boolean; sources: PfSrc[] | null; reviewer: string | null; review_note: string | null; publisher: string | null; published_at: string | null; published_total: number | null; objection: string | null; resolution: string | null; resolution_note: string | null; resolved_by: string | null; final_total: number | null; can: { evaluate: boolean; review: boolean; publish: boolean; resolve: boolean }; events?: { at: string; action: string; reason: string | null; by: string }[] };
export const pfSetup = (org: string) => rpc<PfSetup>("hr_pf_setup", { _org: org });
export const pfList = (org: string, f: { cycle: string; status: string; mine: boolean }) => rpc<PfRev[]>("hr_pf_list", { _org: org, _f: f });
export const pfGet = (id: string) => rpc<PfRev>("hr_pf_get", { _id: id });
export const pfPeople = (school: string) => rpc<{ id: string; name: string; employee_no: string }[]>("hr_ext_people", { _school: school, _ext: "performance" });
export const pfEvaluators = (school: string) => rpc<{ user_id: string; name: string }[]>("hr_pf_evaluators", { _school: school });
export const pfAssign = (cycle: string, emp: string, form: string, evaluator: string) => rpc<unknown>("hr_pf_assign", { _cycle: cycle, _emp: emp, _form: form, _evaluator: evaluator });
export const pfFormSave = (org: string, id: string | null, p: Json) => rpc<unknown>("hr_pf_form_save", { _org: org, _id: id, _p: p });
export const pfCycleSave = (org: string, p: Json) => rpc<unknown>("hr_pf_cycle_save", { _org: org, _id: null, _p: p });
export const pfSave = (id: string, p: Json, submit: boolean) => rpc<unknown>("hr_pf_save", { _id: id, _p: p, _submit: submit });
export const pfReview = (id: string, approve: boolean, note: string | null) => rpc<unknown>("hr_pf_review", { _id: id, _approve: approve, _note: note });
export const pfPublish = (id: string) => rpc<unknown>("hr_pf_publish", { _id: id });
export const pfResolve = (id: string, amend: boolean, note: string, total: number | null) => rpc<unknown>("hr_pf_resolve", { _id: id, _amend: amend, _note: note, _total: total });

/* ---------- التدريب والتطوير: ساعات التطوير المهني الموثقة (hr_.training.tsx + pd-hours.tsx) ---------- */
export type PdHourRow = { school_id: string; school: string; user_id: string; name: string; program_id: string; program: string; mode: string; session_id: string; starts_at: string; ends_at: string; hours: number };
export const pdHours = (org: string, from: string, to: string) => rpc<{ schools: { id: string; name: string }[]; rows: PdHourRow[] }>("sv4_hr_hours_org", { _org: org, _from: from, _to: to });

/* ---------- الجولة 2: حساب دخول للموظف الجديد، التصنيفات، الأبناء، العهد ---------- */
export const CENTRAL = "@central";
export const HR_DIRECTOR = "tpl:مدير إدارة الموارد البشرية";
export const TPL_LABELS: Record<string, string> = {
  get "مسؤول صيانة مدارس"() { return t("hr.tpl.schoolMaint"); }, get "مسؤول صيانة باصات"() { return t("hr.tpl.busMaint"); },
  get "مسؤول متابعة صيانة المدارس"() { return t("hr.tpl.schoolMaintFollowup"); }, get "مسؤول مشتريات"() { return t("hr.tpl.procurement"); },
  get "مسؤول متابعة صيانة الباصات"() { return t("hr.tpl.busMaintFollowup"); }, get "مسؤول حركة النقل بالمدرسة"() { return t("hr.tpl.transport"); },
  get "مسؤول القبول والتسجيل"() { return t("hr.tpl.admissions"); }, get "مساعد إداري"() { return t("hr.tpl.adminAssistant"); },
  get "مدير إدارة الموارد البشرية"() { return t("hr.tpl.hrDirector"); }, get "مسؤول خدمة العملاء"() { return t("hr.tpl.customerService"); },
};
export const hrLoginRoles = (org: string, school: string | null) => (school ? rpc<string[]>("hr_login_roles", { _org: org, _school: school }) : rpc<string[]>("hr_login_central_roles", { _org: org }));
export type LoginConflict = { kind: string; employee_id?: string };
export type LoginResult = { conflicts?: LoginConflict[]; employeeId?: string; userId?: string };
/** يطابق createHrEmployeeLogin في الويب: دالة حافة (hr-create-employee-login) تنشئ الحساب مقفلًا ثم تفتحه بعد حفظ الملف. */
export async function hrCreateLogin(org: string, base: string, p: Record<string, string>, reason: string | null): Promise<LoginResult> {
  const { data, error } = await supabase.functions.invoke("hr-create-employee-login", { body: { orgId: org, base, p, reason } });
  if (error) throw new Error(t("hr.createLoginFailed"));
  const r = data as (LoginResult & { error?: string }) | null;
  if (r?.error) throw new Error(r.error);
  return r ?? {};
}
export type HrCat = { id: string; name: string; is_active: boolean; used: number };
export const hrCats = (org: string) => rpc<HrCat[]>("hr_cat_list", { _org: org });
export const hrCatSave = (org: string, id: string | null, name: string, active: boolean) => rpc<unknown>("hr_cat_save", { _org: org, _id: id, _name: name, _active: active });
export type HrKid = { id: string; name: string; school: string; section: string | null; relationship: string | null; verified: boolean };
export const hrChildren = (emp: string) => rpc<HrKid[]>("hr_employee_children", { _emp: emp });
export type HrOpenAsset = { id: string; asset: string; serial: string | null; school: string; handed_at: string };
export const hrOpenAssets = (emp: string) => rpc<HrOpenAsset[]>("hr_asset_emp_open", { _emp: emp });

/* ---------- جاهزية الدخول بالهوية + الإجراءات الجماعية (id-readiness.tsx / bulk-actions.tsx) ---------- */
export type HrIdReady = { id: string; full_name: string; employee_no: string; job_title: string | null; national_id: string | null; has_id: boolean; has_phone: boolean; has_account: boolean; state: "ready" | "missing" | "conflict"; problem: string | null };
export const hrIdReadiness = (org: string, school: string | null) => rpc<HrIdReady[]>("hr_id_readiness", { _org: org, _school: school || null });
export type HrBulkRes = { id: string; name: string; ok: boolean; error: string | null }[];
export const hrBulk = (org: string, ids: string[], action: string, p: { school_id: string | null; date: string | null }, reason: string) => rpc<HrBulkRes>("hr_employee_bulk", { _org: org, _ids: ids, _action: action, _p: p, _reason: reason });

/* ---------- طباعة بيانات الموظف (hr_employee_print: يتحقق الخادم من العرض + الطباعة + نطاق الفرع لكل موظف ويسجل) ---------- */
export type HrPrintItem = { employee: HrEmp; assignments?: HrAssign[]; profile?: HrProfile | null; account?: HrAccount | null };
export const hrPrint = (org: string, ids: string[]) => rpc<{ items: HrPrintItem[]; refused: number }>("hr_employee_print", { _org: org, _ids: ids });
