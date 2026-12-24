/**
 * مصدر الويب: smart-school-management / src/components/procurement/* و src/components/student-finance/*.
 * كل القراءات والكتابات عبر نفس RPCs الويب (pc_* للمشتريات والعهد، sf_* لحسابات الطلاب). الخادم هو الحكم؛ لا RPC جديد.
 */
import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { uploadWithRetry } from "./upload";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = any;
export const rpc = async <T = Row>(name: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};
export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;

/* ------------------------------------------------------------------ المشتريات والعهد (pc_*) */
export type Scope = "own" | "assigned" | "branch" | "org" | null;
export type PcMe = {
  enabled: boolean; is_owner: boolean; me: string; limit: number | null;
  caps: Record<"view" | "create" | "edit" | "review" | "approve" | "disburse" | "cancel" | "export" | "settings", Scope>;
  schools: { id: string; name: string }[]; create_schools: string[]; categories: { id: string; name: string }[];
  settings: { vat_rate: number; vat_inclusive: boolean; require_attachment: boolean; block_overdue: boolean; low_balance: number; purchase_request_above: number | null; due_soon_days: number; rev: number } | null;
};
export const fetchPcMe = (org: string) => rpc<PcMe>("pc_me", { _org: org });
export const pcTasks = (org: string) => rpc("pc_tasks", { _org: org });
export const pcSummary = (org: string, school: string | null) => rpc("pc_summary", { _org: org, _school: school, _from: null, _to: null });
export const pcBranchOverview = (org: string) => rpc<Row[]>("pc_branch_overview", { _org: org });
export const pcAck = (move: string) => rpc("pc_ack", { _move: move });

export const custodyList = (a: { org: string; status?: string | null; q?: string | null; school?: string | null; mine?: boolean; from?: string | null; to?: string | null; limit?: number; offset?: number }) =>
  rpc<{ total: number; rows: Row[] }>("pc_custody_list", { _org: a.org, _status: a.status ?? null, _q: a.q ?? null, _school: a.school ?? null, _mine: !!a.mine, _from: a.from ?? null, _to: a.to ?? null, _limit: a.limit ?? 20, _offset: a.offset ?? 0 });
export const custodyGet = (id: string) => rpc("pc_custody_get", { _id: id });
export const custodyCaps = (id: string) => rpc("pc_custody_caps", { _id: id });
export const custodySave = (a: { org: string; id: string | null; school: string; schoolIds: string[]; holder: string; purpose: string; amount: number; due: string | null; rev: number; key: string | null }) =>
  rpc<string>("pc_custody_save", { _org: a.org, _id: a.id, _school: a.school, _school_ids: a.schoolIds, _holder: a.holder, _purpose: a.purpose, _amount: a.amount, _due: a.due, _rev: a.rev, _key: a.key });
export const custodySaveApprove = (a: { org: string; school: string; schoolIds: string[]; holder: string; purpose: string; amount: number; due: string | null; key: string }) =>
  rpc<string>("pc_custody_save_approve", { _org: a.org, _school: a.school, _school_ids: a.schoolIds, _holder: a.holder, _purpose: a.purpose, _amount: a.amount, _due: a.due, _key: a.key });
export const custodyAction = (id: string, action: string, rev: number, reason: string | null, exception?: string | null) =>
  rpc("pc_custody_action", { _id: id, _action: action, _rev: rev, _reason: reason, _exception: exception ?? null });
export const custodyDisburse = (a: { id: string; rev: number; method: string; ext: string | null; file: string; docDate: string; note: string | null; key: string }) =>
  rpc("pc_disburse", { _id: a.id, _rev: a.rev, _method: a.method, _external_ref: a.ext, _file: a.file, _doc_date: a.docDate, _note: a.note, _key: a.key });
export const custodyClose = (id: string, rev: number, reason: string) => rpc("pc_custody_close", { _id: id, _rev: rev, _reason: reason });
export const returnCash = (a: { custody: string; amount: number; method: string; file: string; docDate: string; note: string | null; key: string }) =>
  rpc("pc_return_cash", { _custody: a.custody, _amount: a.amount, _method: a.method, _file: a.file, _doc_date: a.docDate, _note: a.note, _key: a.key });
export const carryCustody = (from: string, to: string, amount: number, reason: string, key: string) => rpc("pc_carry", { _from: from, _to: to, _amount: amount, _reason: reason, _key: key });
/** مرشحو المستلم (نفس غرض PeoplePicker في الويب: pc_holder / pc_holder_mt_*). */
export const holderCandidates = (org: string, school: string | null, purpose: string, q: string, f?: { role?: string; dept?: string; branch?: string }) =>
  rpc<Row[]>("people_pick", { _purpose: purpose, _school: school, _org: org, _post: null, _q: q || null, _role: f?.role || null, _dept: f?.dept || null, _branch: f?.branch || null, _limit: 50 });
/** خيارات التصفية ضمن نفس المجموعة المصرّح بها (people_pick_facets): kind = role | dept | branch. */
export const holderFacets = (org: string, school: string | null, purpose: string) => rpc<Row[]>("people_pick_facets", { _purpose: purpose, _school: school, _org: org, _post: null });

export const expenseList = (a: { org: string; status?: string | null; q?: string | null; school?: string | null; custody?: string | null; category?: string | null; from?: string | null; to?: string | null; limit?: number; offset?: number }) =>
  rpc<{ total: number; sums: Row; rows: Row[] }>("pc_expense_list", { _org: a.org, _status: a.status ?? null, _q: a.q ?? null, _school: a.school ?? null, _custody: a.custody ?? null, _category: a.category ?? null, _from: a.from ?? null, _to: a.to ?? null, _limit: a.limit ?? 20, _offset: a.offset ?? 0 });
export const expenseGet = (id: string) => rpc("pc_expense_get", { _id: id });
export const expenseSave = (org: string, id: string | null, d: Row, rev: number, key: string | null) => rpc<string>("pc_expense_save", { _org: org, _id: id, _d: d, _rev: rev, _key: key });
export const expenseAction = (id: string, action: string, rev: number, reason: string | null) => rpc("pc_expense_action", { _id: id, _action: action, _rev: rev, _reason: reason });
export const expenseReviewEdit = (id: string, rev: number, p: Row, reason: string) => rpc("pc_expense_review_edit", { _id: id, _rev: rev, _p: p, _reason: reason });
export const refundCreate = (expense: string, amount: number, reason: string, key: string) => rpc("pc_refund_create", { _expense: expense, _amount: amount, _reason: reason, _key: key });
export const refundDecide = (id: string, collect: boolean, reason: string | null) => rpc("pc_refund_decide", { _id: id, _collect: collect, _reason: reason });
export const pcForms = (org: string) => rpc<{ default_core: Row[]; can_edit: boolean; versions: Row[] }>("pc_form_get", { _org: org });

export const requestList = (a: { org: string; kind?: string | null; status?: string | null; q?: string | null; from?: string | null; to?: string | null; limit?: number; offset?: number }) =>
  rpc<{ total: number; rows: Row[] }>("pc_request_list", { _org: a.org, _kind: a.kind ?? null, _status: a.status ?? null, _q: a.q ?? null, _custody: null, _from: a.from ?? null, _to: a.to ?? null, _limit: a.limit ?? 20, _offset: a.offset ?? 0 });
export const requestGet = (id: string) => rpc("pc_request_get", { _id: id });
export const requestSave = (org: string, id: string | null, d: Row, rev: number, key: string | null) => rpc<string>("pc_request_save", { _org: org, _id: id, _d: d, _rev: rev, _key: key });
export const requestAction = (id: string, action: string, rev: number, reason: string | null) => rpc("pc_request_action", { _id: id, _action: action, _rev: rev, _reason: reason });
export const topupDisburse = (a: { id: string; rev: number; method: string; ext: string | null; file: string; docDate: string; key: string }) =>
  rpc("pc_topup_disburse", { _id: a.id, _rev: a.rev, _method: a.method, _external_ref: a.ext, _file: a.file, _doc_date: a.docDate, _note: null, _key: a.key });
export const transferAccept = (id: string) => rpc("pc_transfer_accept", { _id: id });

export const needList = (org: string, a: { status?: string | null; q?: string | null; from?: string | null; to?: string | null } = {}) =>
  rpc<{ rows: Row[]; can_create?: boolean; schools?: { id: string; name: string }[] }>("pc_need_list", { _org: org, _status: a.status ?? null, _limit: 100, _offset: 0, _q: a.q ?? null, _from: a.from ?? null, _to: a.to ?? null });
export const needGet = (id: string) => rpc("pc_need_get", { _id: id });
export const needSave = (org: string, id: string | null, d: Row, rev: number, key: string | null) => rpc<string>("pc_need_save", { _org: org, _id: id, _rev: rev, _key: key, _d: d });
export const needAction = (id: string, action: string, rev: number, reason: string | null, user: string | null = null) => rpc("pc_need_action", { _id: id, _action: action, _rev: rev, _reason: reason, _user: user });
export const myNeeds = async (org: string) => {
  const list = await rpc<{ rows: Row[] }>("pc_need_list", { _org: org, _status: "in_progress", _limit: 100, _offset: 0, _q: null, _from: null, _to: null });
  return Promise.all(list.rows.filter((r) => r.mine).map((r) => needGet(r.id)));
};

export const pcReport = (org: string, kind: string, d: Row, limit = 50, offset = 0) => rpc<Row>("pc_report", { _org: org, _kind: kind, _d: d, _limit: limit, _offset: offset });
export const pcSettingsSave = (org: string, f: Row, rev: number, reason: string) =>
  rpc("pc_settings_save", { _org: org, _vat_rate: Number(f.vat_rate), _vat_inclusive: f.vat_inclusive, _require_attachment: f.require_attachment, _block_overdue: f.block_overdue, _low_balance: Number(f.low_balance), _rev: rev, _reason: reason, _purchase_above: f.purchase_above ? Number(f.purchase_above) : null, _due_soon: Number(f.due_soon) });
export const pcSettingsLog = (org: string) => rpc<Row[]>("pc_settings_log", { _org: org });
export const pcCategorySave = (org: string, id: string | null, name: string, archived: boolean) => rpc("pc_category_save", { _org: org, _id: id, _name: name, _archived: archived });

/* ------------------------------------------------------------------ الملفات (rikaz-files) */
const BUCKET = "rikaz-files";
export type PcFile = { id: string; name: string; storage_path: string; size?: number | null };
/** إنشاء سجل الملف عبر RPC (يتحقق من النوع والحجم والصلاحية) ثم الرفع؛ عند الفشل يُحذف السجل. */
export async function uploadPcFile(entity: "custody" | "request" | "expense" | "refund", id: string, f: { uri: string; name: string; mime: string; size: number }): Promise<string> {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_pc_file", { _entity: entity, _id: id, _name: f.name, _mime: f.mime || "application/octet-stream", _size: f.size });
  const rec = rows[0]!;
  const buf = await (await fetch(f.uri)).arrayBuffer();
  const up = await uploadWithRetry(BUCKET, rec.storage_path, buf, { contentType: f.mime || "application/octet-stream" });
  if (up.error) { await rpc("pc_file_remove", { _file: rec.id }).catch(() => undefined); throw new Error(t("fin.uploadFailed")); }
  return rec.id;
}
export const removePcFile = (file: string) => rpc("pc_file_remove", { _file: file });
export async function pcFileUrl(path: string, name: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60, { download: name });
  return error ? null : data?.signedUrl ?? null;
}

/* ------------------------------------------------------------------ حسابات الطلاب (sf_*) */
export const sfCan = (school: string, action: string) => rpc<boolean>("sf_can", { _school: school, _action: action });
export const sfDashboard = (school: string, year: string) => rpc<Row>("sf_dashboard", { _school: school, _year: year });
export const sfPendingCount = async (school: string, year: string) => (await rpc<Row[]>("sf_pending_creation", { _school: school, _year: year })).length;
export const sfReport = (school: string, year: string) => rpc<{ students: Row[] }>("sf_report", { _school: school, _year: year });
export const sfGet = (student: string, year: string | null) => rpc<Row>("sf_get", { _student: student, _year: year });
export const sfReceipts = (school: string, a: { q?: string; from?: string; to?: string; method?: string; year?: string | null }) =>
  rpc<Row[]>("sf_receipts", { _school: school, _q: a.q || null, _from: a.from || null, _to: a.to || null, _method: a.method || null, _year: a.year ?? null });
export const sfStudentReceipts = (student: string) => rpc<Row[]>("sf_student_receipts", { _student: student });
export const sfArrears = (school: string, year: string) => rpc<Row[]>("sf_arrears", { _school: school, _year: year });
export const sfRemind = (school: string, ids: string[]) => rpc<Row>("sf_remind", { _school: school, _obligations: ids });
export const sfList = (name: "sf_discount_list" | "sf_transport_accounts" | "sf_adjustments", school: string, year: string) => rpc<Row[]>(name, { _school: school, _year: year || null });
export const sfBusOccupancy = (school: string, year: string, term: number) => rpc<Row[]>("sf_bus_occupancy", { _school: school, _year: year, _term: term });
export const sfBusRoster = (bus: string, year: string, term: number) => rpc<Row[]>("sf_bus_roster", { _bus: bus, _year: year, _term: term });
export const sfCollect = (student: string, key: string, p: Row) => rpc<string>("sf_collect", { _student: student, _request_key: key, _p: p });
export const sfReverse = (student: string, collection: string, reason: string) => rpc("sf_reverse", { _student: student, _collection: collection, _reason: reason });
export const sfTransferFiles = (student: string) => rpc<{ id: string; collection_id: string; name: string; mime: string; path: string }[]>("sf_transfer_files", { _student: student });
export const sfTransferAttach = (collection: string, f: { name: string; mime: string; size: number }) => rpc<{ path: string }>("sf_transfer_attach", { _collection: collection, _name: f.name, _mime: f.mime, _size: f.size });
export async function sfUploadTransfer(collection: string, f: { uri: string; name: string; mime: string; size: number }) {
  const r = await sfTransferAttach(collection, f);
  const buf = await (await fetch(f.uri)).arrayBuffer();
  const up = await uploadWithRetry(BUCKET, r.path, buf, { contentType: f.mime });
  if (up.error) throw new Error(t("fin.attachFailed"));
}
export async function sfFileUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60);
  return error ? null : data?.signedUrl ?? null;
}
export const sfSearchIndex = (school: string) => rpc<Record<string, string>>("sf_search_index", { _school: school });
export const academicYears = async (school: string) => {
  const { data, error } = await supabase.from("academic_years" as never).select("id,name,is_current,start_date" as never).eq("school_id" as never, school as never).order("start_date" as never, { ascending: false } as never);
  if (error) throw error;
  return (data ?? []) as unknown as Row[];
};
export const orgSchools = async (org: string) => {
  const { data, error } = await supabase.from("schools" as never).select("id,name,is_active" as never).eq("org_id" as never, org as never).order("name" as never);
  if (error) throw error;
  return (data ?? []) as unknown as Row[];
};

/* ------------------------------------------------------------------ إجراءات ملف الطالب (يتحقق منها الخادم عبر caps/sf_can) */
export const sfOverride = (student: string, action: "discount_edit" | "discount_remove" | "exception_clear", id: string, amount: number | null, reason: string) =>
  rpc("sf_override", { _student: student, _action: action, _id: id, _amount: amount, _reason: reason });
export const sfDiscountPreview = (student: string, discount: string, obligations: string[]) => rpc<Row[]>("sf_discount_preview", { _student: student, _discount: discount, _obligations: obligations });
export const sfDiscountApply = (student: string, discount: string, obligations: string[]) => rpc("sf_discount_apply", { _student: student, _discount: discount, _obligations: obligations });
export const sfTransportSave = (student: string, year: string, term: number, p: Row) => rpc("sf_transport_save", { _student: student, _year: year, _term: term, _p: p });
export const sfCreateTuition = (student: string, year: string) => rpc("sf_create_tuition", { _student: student, _year: year });
export const sfCreditUse = (student: string, key: string, source: string, target: string, amount: number, reason: string) => rpc("sf_credit_use", { _student: student, _request_key: key, _source: source, _target: target, _amount: amount, _reason: reason });
export const sfCreditRefund = (student: string, key: string, source: string, amount: number, method: string, reason: string) => rpc("sf_credit_refund", { _student: student, _request_key: key, _source: source, _amount: amount, _method: method, _reason: reason });
/** مصادر التقارير المالية: نفس خطوط sf_* في الويب. */
export const sfReportSource = (name: string, args: Row) => rpc<Row[]>(name, args);
export const pcFormSave = (org: string, core: Row[], fields: Row[]) => rpc<string>("pc_form_save", { _org: org, _core: core.map((c) => ({ key: c["key"], label: c["label"], help: c["help"], required: c["required"], hidden: !!c["hidden"] })), _fields: fields, _note: null });
export const pcFormPublish = (org: string, reason: string) => rpc<string>("pc_form_publish", { _org: org, _reason: reason });
export const pcFormDiscard = (org: string) => rpc("pc_form_discard", { _org: org });

/* ترحيل الأرصدة (مالك المنصة فقط: الخادم يتحقق عبر _sf_carry_check) */
export const sfOrgYears = (org: string) => rpc<Row[]>("sf_org_years", { _org: org });
export const sfOrgSchools = async (org: string): Promise<{ id: string; name: string }[]> => {
  const { data, error } = await supabase.from("schools" as never).select("id,name").eq("org_id", org).order("name");
  if (error) throw error;
  return (data ?? []) as never;
};
export const sfCarryRuns = (org: string) => rpc<Row[]>("sf_carry_runs_list", { _org: org });
export const sfCarryPreview = (a: { org: string; from: string; to: string; schools: string[]; dirs: string[] }) => rpc<Row[]>("sf_carry_preview", { _org: a.org, _from: a.from, _to: a.to, _schools: a.schools, _students: [], _dirs: a.dirs });
export const sfCarryApply = (a: { org: string; from: string; to: string; schools: string[]; dirs: string[]; students: string[]; key: string; reason: string }) =>
  rpc<Row>("sf_carry_apply", { _org: a.org, _from: a.from, _to: a.to, _schools: a.schools, _students: a.students, _dirs: a.dirs, _request_key: a.key, _reason: a.reason });

/* تهيئة المستحقات وطلاب لم تُنشأ مستحقاتهم (مالك المنصة فقط: _sf_guard(...,'setup') وis_org_owner في الخادم) */
export const sfBulkPreview = (school: string, year: string, grade: string | null) => rpc<Row>("sf_bulk_preview", { _school: school, _year: year, _grade: grade, _students: null });
export const sfBulkApply = (school: string, year: string, grade: string | null, students: string[] | null) => rpc<Row>("sf_bulk_apply", { _school: school, _year: year, _grade: grade, _students: students });
export const sfPendingCreation = (school: string, year: string) => rpc<Row[]>("sf_pending_creation", { _school: school, _year: year });
export const sfGrades = async (school: string): Promise<Row[]> => {
  const { data, error } = await supabase.from("grades" as never).select("id,name,stages(name)").eq("school_id", school);
  if (error) throw error;
  return (data ?? []) as Row[];
};

// ── تهيئة الرسوم (مالك المنصة فقط؛ الخادم يرفض غيره) ──
export const sfSetup = (school: string) => rpc<Row>("sf_setup", { _school: school });
export const sfSetupSave = (school: string, kind: "price" | "discount", p: Row) => rpc<unknown>("sf_setup_save", { _school: school, _kind: kind, _p: p });
export const sfCopyPrices = (school: string, from: string, to: string) => rpc<number>("sf_copy_prices", { _school: school, _from: from, _to: to });
export const sfPriceDueSave = (price: string, due1: string | null, due2: string | null) => rpc<unknown>("sf_price_due_save", { _price: price, _due1: due1, _due2: due2 });
export const sfDueApply = (price: string, reason: string) => rpc<number>("sf_due_apply", { _price: price, _reason: reason });
export const sfRepricePreview = (price: string, mode: "unpaid" | "selected", students: string[] | null) => rpc<Row>("sf_reprice_preview", { _price: price, _mode: mode, _students: mode === "selected" ? students : null });
export const sfRepriceApply = (price: string, mode: "unpaid" | "selected", students: string[] | null, reason: string) => rpc<Row>("sf_reprice_apply", { _price: price, _mode: mode, _students: mode === "selected" ? students : null, _reason: reason });
export const sfActiveStudents = async (school: string): Promise<Row[]> => {
  const { data, error } = await supabase.from("students" as never).select("id,full_name").eq("school_id", school).eq("status", "active").order("full_name").limit(1000);
  if (error) throw error;
  return (data ?? []) as Row[];
};

// ── الحسابات البنكية وروابط السداد (مالك المنصة؛ fin_pay_save يتحقق ويسجّل) ──
export type PayBank = { bank: string; holder: string; iban: string };
export type PayLink = { label: string; url: string };
export type PaySettings = { banks: PayBank[]; links: PayLink[]; note: string | null; updated_at: string | null };
export const finPayGet = (school: string) => rpc<PaySettings>("fin_pay_get", { _school: school });
export const finPaySave = (school: string, p: { banks: PayBank[]; links: PayLink[]; note: string }) => rpc<unknown>("fin_pay_save", { _school: school, _p: p });

// ── العائلة: الحسابات المالية لولي الأمر، الإخوة، رسائل المتابعة، مشاركات الأسرة ──
export const sfFamily = async (year: string | null): Promise<Row> => {
  try { return await rpc<Row>("sf_family", { _year: year }); } catch (e) { if ((e as { code?: string })?.code === "42501") return { forbidden: true }; throw e; }
};
export const sfSiblings = (student: string, year: string) => rpc<Row[]>("sf_siblings", { _student: student, _year: year });
export type GuidanceShare = { id: string; date: string; summary: string; recommendations: string; read: boolean };
export const eduFamilyGuidance = (student: string) => rpc<GuidanceShare[]>("edu_family_guidance", { _student: student });
export const eduFamilyGuidanceRead = (share: string) => rpc<unknown>("edu_family_guidance_read", { _share: share });
export type GtFamilyNote = { id: string; student: string; kind: string; body: string; url: string | null; by_role: string; status: string; review_note: string | null; at: string };
export const gtFamilyInbox = (school: string) => rpc<GtFamilyNote[]>("gt_family_inbox", { _school: school });
export const gtFamilyReview = (id: string, decision: "accepted" | "rejected", note: string) => rpc<unknown>("gt_family_review", { _id: id, _decision: decision, _note: note });
