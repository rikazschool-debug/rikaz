/** تسميات حسابات الطلاب (مطابقة لـ lib/student-finance/labels.ts في الويب). المبالغ يحسبها الخادم دائمًا. */
export type Balance = { gross: number; discount: number; net: number; recorded: number; remaining: number; credit: number };
export type Obligation = { id: string; term: number; kind: "tuition" | "transport"; status: "pending" | "exempt" | "void"; original: number; amount: number; manual_override: boolean; year_id: string; balance: Balance };
export const KIND_LABEL: Record<string, string> = { tuition: "الرسوم الدراسية", transport: "رسوم النقل", both: "الدراسية والنقل" };
export const TRANSPORT_LABEL: Record<string, string> = { round_trip: "ذهاب وعودة", outbound: "ذهاب فقط", return: "عودة فقط" };
export const METHODS = [{ value: "cash", label: "نقدًا" }, { value: "bank", label: "تحويل بنكي" }, { value: "mada", label: "مدى" }, { value: "credit_card", label: "بطاقة ائتمانية" }, { value: "electronic", label: "دفع إلكتروني" }, { value: "other", label: "أخرى" }];
export const METHOD_LABEL: Record<string, string> = Object.fromEntries(METHODS.map((m) => [m.value, m.label]));
export const COLLECTION_STATUS: Record<string, string> = { pending_accounting: "مسجلة — بانتظار الاعتماد المحاسبي", reversed: "ملغاة" };
export const TERM_LABEL = (t: number) => (t === 1 ? "الفصل الأول" : "الفصل الثاني");
export const ADJ_LABEL: Record<string, string> = { reprice: "تعديل سعر الرسوم", discount_edit: "تعديل خصم", discount_remove: "إلغاء خصم", exception_clear: "إعادة تقييم خصم", transport_edit: "تعديل رسوم النقل", transport_exempt: "إعفاء من رسوم النقل", transport_cancel: "إلغاء مستحقات النقل", collection_reverse: "عكس سداد", credit_apply: "استخدام رصيد دائن", credit_refund: "استرداد رصيد دائن", carry_apply: "ترحيل أرصدة سابقة" };
export const EVENT_LABEL: Record<string, string> = { transfer_attach: "إرفاق صورة الحوالة", obligation_create: "إنشاء مستحق", discount_apply: "تطبيق خصم", transport_save: "تحديث اشتراك النقل", collection_record: "تسجيل سداد", collection_reverse: "إلغاء سداد", discount_edit: "تعديل خصم", discount_remove: "حذف خصم", exception_clear: "إعادة تقييم خصم", transport_edit: "تعديل رسوم النقل", transport_exempt: "إعفاء من رسوم النقل", transport_cancel: "إلغاء اشتراك النقل", sibling_ineligible: "انتهاء استحقاق خصم الإخوة", reprice: "تعديل سعر المستحق", auto_no_price: "تعذر الإنشاء التلقائي: الرسوم غير مهيأة", auto_create_failed: "تعذر الإنشاء التلقائي", carry_apply: "ترحيل رصيد سابق", credit_apply: "استخدام رصيد دائن", credit_refund: "استرداد رصيد دائن", due_apply: "تعديل تاريخ الاستحقاق" };
export const ARREAR_STATE: Record<string, string> = { overdue: "متأخر", upcoming: "مستحق لاحقًا", no_due: "بلا تاريخ استحقاق" };

export const num = (v: unknown) => { const n = Number(v ?? 0); return Number.isFinite(n) ? n : 0; };
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (v: unknown) => `\u2066${nf.format(num(v))}\u2069 ر.س`;
export const cnt = (v: unknown) => `\u2066${num(v)}\u2069`;

export function paymentState(o: Pick<Obligation, "status" | "balance"> | null | undefined): string {
  if (!o) return "الرسوم غير مهيأة";
  if (o.status === "exempt") return "معفى من الرسوم";
  if (o.status === "void") return "ملغى";
  const b = o.balance;
  if (num(b.credit) > 0) return "يوجد رصيد دائن";
  if (num(b.net) === 0) return "معفى من الرسوم";
  if (num(b.remaining) === 0) return "مسدد بالكامل";
  if (num(b.recorded) > 0) return "مسدد جزئيًا";
  return "غير مسدد";
}
export function validAllocation(amount: number, remaining: number) {
  return Number.isFinite(amount) && amount > 0 && Math.round(amount * 100) === amount * 100 && amount <= remaining;
}
export const norm = (v: string) => v.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\s+\-]/g, "").replace(/^(00966|966|0)(?=5)/, "");
export const gradeKey = (c: Record<string, unknown> | null | undefined) => (c?.["grade"] ? [c["stage"], c["grade"]].filter(Boolean).join(" — ") : "");
export const clsText = (c: Record<string, unknown> | null | undefined) => [c?.["stage"], c?.["grade"], c?.["section"]].filter(Boolean).join(" / ");
/** نفس صيغة الويب: «1448/1449 هـ» أو «2026/2027 م». */
export function yearLabel(name: unknown): string {
  const raw = String(name ?? "").trim();
  const nums = raw.match(/\d{4}/g)?.map(Number) ?? [];
  const first = nums[0];
  if (first == null) return raw;
  const second = nums[1] != null && nums[1] === first + 1 ? nums[1] : first + 1;
  return `\u2066${first}/${second}\u2069 ${first < 1700 ? "هـ" : "م"}`;
}
