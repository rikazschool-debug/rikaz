
import { translate as tx, fmtNumber } from "../../../i18n/core";/** تسميات حسابات الطلاب (مطابقة لـ lib/student-finance/labels.ts في الويب). المبالغ يحسبها الخادم دائمًا. *//** تسميات حسابات الطلاب (مطابقة لـ lib/student-finance/labels.ts في الويب). المبالغ يحسبها الخادم دائمًا. */
export type Balance = { gross: number; discount: number; net: number; recorded: number; remaining: number; credit: number };
export type Obligation = { id: string; term: number; kind: "tuition" | "transport"; status: "pending" | "exempt" | "void"; original: number; amount: number; manual_override: boolean; year_id: string; balance: Balance };
export const KIND_LABEL: Record<string, string> = { get tuition() { return tx("fin.656"); }, get transport() { return tx("fin.657"); }, get both() { return tx("fin.1214"); } };
export const TRANSPORT_LABEL: Record<string, string> = { get round_trip() { return tx("fin.905"); }, get outbound() { return tx("fin.906"); }, get return() { return tx("fin.907"); } };
export const METHODS = [{ value: "cash", get label() { return tx("fin.983"); } }, { value: "bank", get label() { return tx("fin.982"); } }, { value: "mada", get label() { return tx("fin.1215"); } }, { value: "credit_card", get label() { return tx("fin.1216"); } }, { value: "electronic", get label() { return tx("fin.1217"); } }, { value: "other", get label() { return tx("fin.984"); } }];
export const METHOD_LABEL: Record<string, string> = { get cash() { return tx("fin.983"); }, get bank() { return tx("fin.982"); }, get mada() { return tx("fin.1215"); }, get credit_card() { return tx("fin.1216"); }, get electronic() { return tx("fin.1217"); }, get other() { return tx("fin.984"); } };
export const COLLECTION_STATUS: Record<string, string> = { get pending_accounting() { return tx("fin.1218"); }, get reversed() { return tx("fin.1219"); } };
export const TERM_LABEL = (t: number) => (t === 1 ? tx("fin.684") : tx("fin.685"));
export const ADJ_LABEL: Record<string, string> = { get reprice() { return tx("fin.839"); }, get discount_edit() { return tx("fin.718"); }, get discount_remove() { return tx("fin.840"); }, get exception_clear() { return tx("fin.841"); }, get transport_edit() { return tx("fin.842"); }, get transport_exempt() { return tx("fin.843"); }, get transport_cancel() { return tx("fin.844"); }, get collection_reverse() { return tx("fin.845"); }, get credit_apply() { return tx("fin.846"); }, get credit_refund() { return tx("fin.847"); }, get carry_apply() { return tx("fin.1220"); } };
export const EVENT_LABEL: Record<string, string> = { get transfer_attach() { return tx("fin.1190"); }, get obligation_create() { return tx("fin.1221"); }, get discount_apply() { return tx("fin.1167"); }, get transport_save() { return tx("fin.1222"); }, get collection_record() { return tx("fin.1223"); }, get collection_reverse() { return tx("fin.1224"); }, get discount_edit() { return tx("fin.718"); }, get discount_remove() { return tx("fin.1225"); }, get exception_clear() { return tx("fin.841"); }, get transport_edit() { return tx("fin.842"); }, get transport_exempt() { return tx("fin.843"); }, get transport_cancel() { return tx("fin.1226"); }, get sibling_ineligible() { return tx("fin.1227"); }, get reprice() { return tx("fin.1228"); }, get auto_no_price() { return tx("fin.1229"); }, get auto_create_failed() { return tx("fin.761"); }, get carry_apply() { return tx("fin.1230"); }, get credit_apply() { return tx("fin.846"); }, get credit_refund() { return tx("fin.847"); }, get due_apply() { return tx("fin.1231"); } };
export const ARREAR_STATE: Record<string, string> = { get overdue() { return tx("fin.1072"); }, get upcoming() { return tx("fin.1232"); }, get no_due() { return tx("fin.1233"); } };

export const num = (v: unknown) => { const n = Number(v ?? 0); return Number.isFinite(n) ? n : 0; };
export const money = (v: unknown) => tx("fin.1234", { n: fmtNumber(num(v), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) });
export const cnt = (v: unknown) => `\u2066${num(v)}\u2069`;

export function paymentState(o: Pick<Obligation, "status" | "balance"> | null | undefined): string {
  if (!o) return tx("fin.1161");
  if (o.status === "exempt") return tx("fin.1235");
  if (o.status === "void") return tx("fin.830");
  const b = o.balance;
  if (num(b.credit) > 0) return tx("fin.1236");
  if (num(b.net) === 0) return tx("fin.1235");
  if (num(b.remaining) === 0) return tx("fin.1058");
  if (num(b.recorded) > 0) return tx("fin.809");
  return tx("fin.810");
}
export function validAllocation(amount: number, remaining: number) {
  return Number.isFinite(amount) && amount > 0 && Math.round(amount * 100) === amount * 100 && amount <= remaining;
}
export const norm = (v: string) => v.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\s+\-]/g, "").replace(/^(00966|966|0)(?=5)/, "");
export const gradeKey = (c: Record<string, unknown> | null | undefined) => (c?.["grade"] ? [c["stage"], c["grade"]].filter(Boolean).join(" — ") : "");
export const clsText = (c: Record<string, unknown> | null | undefined) => [c?.["stage"], c?.["grade"], c?.["section"]].filter(Boolean).join(" / ");/** نفس صيغة الويب: «1448/1449 هـ» أو «2026/2027 م». */
/** نفس صيغة الويب: «1448/1449 هـ» أو «2026/2027 م». */
export function yearLabel(name: unknown): string {
  const raw = String(name ?? "").trim();
  const nums = raw.match(/\d{4}/g)?.map(Number) ?? [];
  const first = nums[0];
  if (first == null) return raw;
  const second = nums[1] != null && nums[1] === first + 1 ? nums[1] : first + 1;
  return `\u2066${first}/${second}\u2069 ${first < 1700 ? tx("fin.1237") : tx("fin.1238")}`;
}
