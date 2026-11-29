import { supabase } from "./client";

/**
 * «ملفي الوظيفي» للمعلم: قراءات وكتابات self-service من موديول الموارد البشرية (hr_*).
 * الأشكال هنا موثقة من مصدر دوال الباك إند (hr-self-service-rpc-source)؛ الحقول غير المؤكدة
 * داخليًا (نتائج الدوال المساعدة _hr_*_json/_row) معرّفة اختيارية وتُعرض بوجودها فقط.
 * الإتاحة من الخادم: hr_my_employment يعيد null عند إيقاف القسم أو عدم وجود ملف،
 * و{pending:true} عندما لم يُفعّل self_access بعد.
 */
type Json = Record<string, unknown>;
const rpc = async <T>(name: string, args?: Json): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, (args ?? {}) as never);
  if (error) throw error;
  return data as unknown as T;
};

/* ---------- التوظيف ---------- */
export type HrEmployee = {
  id: string;
  full_name?: string | null;
  job_title?: string | null;
  employee_no?: string | null;
  department?: string | null;
  start_date?: string | null;
  hire_date?: string | null;
  contract_type?: string | null;
  status?: string | null;
};
export type HrEmployment =
  | { pending: true; employee?: never }
  | { employee: HrEmployee; assignments?: unknown[] };
/** null: لا ملف أو القسم موقوف · {pending:true}: بانتظار تفعيل الوصول الذاتي · غير ذلك: ملف نشط. */
export const fetchMyEmployment = (org: string) => rpc<HrEmployment | null>("hr_my_employment", { _org: org });

/* ---------- الحضور ---------- */
export type HrAttDay = {
  date?: string;
  status?: string;
  check_in?: string | null;
  check_out?: string | null;
  late_minutes?: number | null;
  note?: string | null;
  correction?: { id?: string; status?: string } | null;
};
export type HrAttendance = {
  employee: boolean;
  allow_self_punch?: boolean;
  punch_schools?: { id: string; name: string; configured?: boolean }[];
  days?: HrAttDay[];
  today?: HrAttDay | null;
} & Record<string, unknown>;
export const fetchMyAttendance = (org: string, from: string, to: string) =>
  rpc<HrAttendance>("hr_att_my", { _org: org, _from: from, _to: to });

/**
 * بصمة ذاتية: يشترط الخادم إحداثيات حديثة ودقيقة داخل نطاق المدرسة، ومفتاح عملية لمنع التكرار.
 * التطبيق حاليًا بلا حزمة موقع (تحتاج بناء أصليًا)، لذلك تمرر الإحداثيات فارغة ويعرض الخادم
 * رسالته العربية للمستخدم؛ تُستكمل عند إضافة expo-location في بناء قادم.
 */
export const selfPunch = (org: string, key: string, school: string, lat: number | null, lng: number | null, accuracy: number | null, readAt: string | null) =>
  rpc<{ duplicate?: boolean }>("hr_att_self_punch", { _org: org, _key: key, _school: school, _lat: lat, _lng: lng, _accuracy: accuracy, _read_at: readAt });

/** طلب تصحيح حضور: kind ‏'punch' (بصمة بوقت) أو 'excuse' (عذر)، والسبب إلزامي، خلال 60 يومًا. */
export const requestAttCorrection = (org: string, date: string, kind: "punch" | "excuse", at: string | null, reason: string) =>
  rpc<string>("hr_att_corr_request", { _org: org, _date: date, _kind: kind, _at: at, _reason: reason });
export const withdrawAttCorrection = (id: string) => rpc<unknown>("hr_att_corr_withdraw", { _id: id });

/* ---------- الإجازات ---------- */
export type HrLeaveType = { id: string; name: string; balance?: number | null; pending?: number | null; policy?: unknown };
export type HrLeaveRequest = {
  id: string;
  rev?: number;
  status?: string;
  start_date?: string;
  end_date?: string;
  days?: number | null;
  note?: string | null;
  decision_reason?: string | null;
  type_name?: string | null;
  type?: string | null;
};
export type HrLeavesData =
  | { employee: false }
  | { employee: true; employee_id: string; year: number; manager?: string | null; types: HrLeaveType[]; requests: HrLeaveRequest[] };
export const fetchMyLeaves = (org: string) => rpc<HrLeavesData>("hr_leave_my", { _org: org });

/** حركات الرصيد (إضافة/خصم) خلال سنة؛ سجل تدقيقي. */
export type HrLeaveMove = { at: string; type: string; kind: string; days: number; reason: string | null; request_id: string | null; by: string | null };
export const fetchLeaveLedger = (emp: string, year: number) =>
  rpc<HrLeaveMove[]>("hr_leave_ledger", { _emp: emp, _year: year }).then((r) => r ?? []);

export type HrLeavePreview = { ok: boolean; days?: number; error?: string; balance?: number | null; pending?: number | null; manager?: string | null };
export const previewLeave = (org: string, type: string, from: string, to: string) =>
  rpc<HrLeavePreview>("hr_leave_preview", { _org: org, _type: type, _from: from, _to: to });

export const requestLeave = (org: string, type: string, from: string, to: string, note: string | null) =>
  rpc<string>("hr_leave_request", { _org: org, _type: type, _from: from, _to: to, _note: note });
/** الإلغاء يتطلب رقم نسخة الطلب (rev) وسببًا. */
export const cancelLeave = (id: string, rev: number, reason: string) =>
  rpc<unknown>("hr_leave_cancel", { _id: id, _rev: rev, _reason: reason });
export const updateLeave = (id: string, rev: number, from: string, to: string, note: string | null) =>
  rpc<unknown>("hr_leave_update", { _id: id, _rev: rev, _from: from, _to: to, _note: note });

/* ---------- المال: قسائم وسلف وعهد نقدية ---------- */
export type HrPayslipRow = { id: string; month: string; gross: number; deductions: number; net: number; currency?: string | null; published_at?: string | null; payment_status?: string | null };
export type HrAdvance = {
  id: string;
  amount?: number;
  installments?: number;
  paid_installments?: number | null;
  installment_amount?: number | null;
  status?: string;
  requested_at?: string | null;
  reason?: string | null;
};
export type HrCashCustody = { id: string; ref?: string | null; purpose?: string | null; status?: string | null; amount?: number; currency?: string | null; settle_due?: string | null; book?: number | null; available?: number | null };
export type HrMoney = { has_file?: boolean; active?: boolean; advances?: HrAdvance[]; custodies?: HrCashCustody[]; payslips?: HrPayslipRow[] };
export const fetchMyMoney = (org: string) => rpc<HrMoney>("hr_my_money", { _org: org });

export type HrPayslipItem = { name?: string; kind?: string; amount?: number; note?: string | null };
export type HrPayslip = {
  id: string; month: string; employee?: string | null; employee_no?: string | null; job_title?: string | null; org?: string | null;
  items?: HrPayslipItem[]; gross: number; deductions: number; net: number; currency?: string | null;
  published_at?: string | null; payment_status?: string | null; payment_ref?: string | null;
};
export const fetchMyPayslip = (id: string) => rpc<HrPayslip>("hr_my_payslip", { _id: id });

/** طلب سلفة: حقول jsonb الاسمية (amount/installments/reason) موثقة لدى التكامل. */
export const requestAdvance = (org: string, amount: number, installments: number, reason: string | null) =>
  rpc<string>("hr_advance_request", { _org: org, _p: { amount, installments, reason } });

/* ---------- العقود ---------- */
export type HrContractVersion = { id?: string; version?: number; status?: string; basic_salary?: number | null; start_date?: string | null; end_date?: string | null } & Record<string, unknown>;
export type HrContract = {
  self?: boolean;
  contract?: { id: string; contract_no?: string | null; status?: string | null; in_force?: boolean; start_date?: string | null; end_date?: string | null; ended_on?: string | null; school?: string | null };
  versions?: HrContractVersion[];
};
export const fetchMyContracts = (org: string) => rpc<HrContract[]>("hr_my_contracts", { _org: org }).then((r) => r ?? []);
export const fetchMyContract = (id: string) => rpc<HrContract>("hr_my_contract", { _id: id });

/* ---------- الوثائق ---------- */
export type HrDocument = { id: string; name?: string | null; title?: string | null; type?: string | null; status?: string | null; url?: string | null; updated_at?: string | null };
export type HrDocMissing = { type_id: string; type: string; employee_upload?: boolean; needs_number?: boolean; needs_expiry?: boolean };
export type HrDocumentsData = { employee: boolean; documents?: HrDocument[]; missing?: HrDocMissing[]; types?: { id: string; name: string }[]; employee_id?: string };
export const fetchMyDocuments = (org: string) => rpc<HrDocumentsData>("hr_my_documents", { _org: org });

/* ---------- العهد العينية ---------- */
export type HrAsset = { id: string; asset?: string | null; serial?: string | null; category?: string | null; handed_at?: string | null; ack_at?: string | null; closed_at?: string | null; status?: string | null };
export const fetchMyAssets = (org: string) => rpc<HrAsset[]>("hr_asset_my", { _org: org }).then((r) => r ?? []);
/** تأكيد استلام عهدة (إقرار إلكتروني)، المعامل هو معرّف العهدة نفسها. */
export const ackAsset = (custody: string) => rpc<unknown>("hr_asset_ack", { _custody: custody });
