import type { StaffTone } from "../../../components/staff/StaffKit";
import type { Row, Scope } from "../../../api/staff-finance";

export const isoNum = (s: string) => `\u2066${s}\u2069`;
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const sar = (v: unknown) => `${isoNum(nf.format(Number(v ?? 0)))} ر.س`;
export const n2 = (v: unknown) => isoNum(new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 2 }).format(Number(v ?? 0)));
export const day = (d?: string | null) => (d ? new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh" }) : "—");
export const todayRiyadh = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
export const num = (v: unknown) => Math.round(Number(v ?? 0) * 100) / 100;

/* نصوص وحالات الويب (components/procurement/shared.tsx و requests.tsx و needs.tsx) */
export const C_STATUS: Record<string, string> = { draft: "مسودة", submitted: "بانتظار الاعتماد", approved: "معتمدة بانتظار الصرف", disbursed: "مصروفة — مفتوحة", settling: "قيد التسوية", closed: "مغلقة", rejected: "مرفوضة", cancelled: "ملغاة" };
export const E_STATUS: Record<string, string> = { draft: "مسودة", submitted: "مرسل للمراجعة", in_review: "قيد المراجعة", returned: "معاد للاستكمال", approved: "معتمد", rejected: "مرفوض", cancelled: "ملغى" };
export const MOVE: Record<string, string> = { disburse: "صرف العهدة", topup: "تعزيز", refund: "استرداد", expense: "مصروف معتمد", return: "إعادة نقدية", carry_out: "ترحيل خارج", carry_in: "ترحيل داخل", adjust: "تصحيح" };
export const METHOD: Record<string, string> = { cash: "نقدًا", transfer: "تحويل بنكي", card: "بطاقة", cheque: "شيك" };
export const SCOPE_LABEL: Record<string, string> = { own: "الخاص بي", assigned: "المسند إليّ", branch: "فرعي", org: "كل المؤسسة" };
export const R_KIND: Record<string, string> = { topup: "تعزيز عهدة", settlement: "تسوية عهدة", purchase: "شراء مسبق", adjust: "معالجة عجز/زيادة", transfer: "نقل عهدة لشخص آخر", need: "طلب احتياج" };
export const R_STATUS: Record<string, string> = { draft: "مسودة", submitted: "بانتظار القرار", approved: "معتمد", rejected: "مرفوض", cancelled: "ملغى", done: "منفّذ", awaiting_assignment: "بانتظار الإسناد", in_progress: "لدى مسؤول المشتريات", closed_partial: "مغلق بتنفيذ جزئي" };
export const N_STATUS: Record<string, string> = { draft: "مسودة", awaiting_assignment: "بانتظار الإسناد", in_progress: "لدى مسؤول المشتريات", done: "منفّذ بالكامل", closed_partial: "مغلق بتنفيذ جزئي", cancelled: "ملغى" };
export const statusTone = (s: string): StaffTone =>
  ({ approved: "mint", disbursed: "mint", done: "mint", submitted: "amber", in_review: "amber", returned: "amber", settling: "amber", awaiting_assignment: "amber", in_progress: "blue", closed_partial: "amber", rejected: "danger" } as Record<string, StaffTone>)[s] ?? "muted";

export function calcLine(amount: number, taxable: boolean, rate: number, inclusive: boolean) {
  const r2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;
  if (!taxable || rate === 0) { const n = r2(amount); return { net: n, vat: 0, total: n }; }
  if (inclusive) { const t = r2(amount); const n = r2(t / (1 + rate / 100)); return { net: n, vat: r2(t - n), total: t }; }
  const n = r2(amount); const v = r2((n * rate) / 100); return { net: n, vat: v, total: r2(n + v) };
}

/** مرآة صلاحيات المشتريات: كلها من pc_me (الخادم)، بلا أي افتراض محلي. */
export type PcCaps = { view: boolean; create: boolean; edit: boolean; review: boolean; approve: boolean; disburse: boolean; settings: boolean; viewOrg: boolean; needsOnly: boolean };
export function pcCaps(me: { caps: Record<string, Scope>; is_owner: boolean }, role: string): PcCaps {
  const c = me.caps;
  const view = !!c["view"];
  return { view, create: !!c["create"], edit: !!c["edit"], review: !!c["review"], approve: !!c["approve"], disburse: !!c["disburse"], settings: c["settings"] === "org",
    viewOrg: c["view"] === "org" || c["view"] === "branch", needsOnly: !view && role === "principal" };
}
export const rowsOf = (d: Row | null | undefined): Row[] => (Array.isArray(d) ? d : d?.rows ?? []);

/** صلاحية الحسابات الطلابية للكادر: student_finance.view على الفرع النشط؛ الخادم يتحقق عبر sf_can. */
export const SF_KEY = "student_finance.view";
