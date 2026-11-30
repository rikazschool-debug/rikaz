import { t as tr } from "../../../i18n";
/** نسخة من src/lib/hr-fields.ts في الويب (قواعد الحقول المشتركة للاستيراد: المرادفات وترتيب القالب وتحليل التواريخ). */
// Single definition of employee data used by the add/edit form, the employee file and the Excel import.
// Same labels, groups, sensitivity and validation everywhere.
/** Saudi mobile → 9665XXXXXXXX; null when invalid (same rule as SQL norm_phone). */
export function normPhone(p: unknown): string | null {
  let d = String(p ?? "").replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0)).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (/^9665\d{8}$/.test(d)) return d;
  if (/^05\d{8}$/.test(d)) return "966" + d.slice(1);
  if (/^5\d{8}$/.test(d)) return "966" + d;
  return null;
}

export type HrGroup = "personal" | "docs" | "job" | "qual" | "contact" | "pay";
/** Order and names = the approved «إضافة موظف» tabs (1–6); tabs 7 (account) and 8 (review) have no data fields. */
export const HR_GROUPS: { key: HrGroup; label: string }[] = [
  { key: "personal", get label() { return tr("wp9.875"); } },
  { key: "docs", get label() { return tr("wp9.876"); } },
  { key: "job", get label() { return tr("wp9.877"); } },
  { key: "qual", get label() { return tr("wp9.878"); } },
  { key: "contact", get label() { return tr("wp9.879"); } },
  { key: "pay", get label() { return tr("wp9.880"); } },
];
/** fixed choices shown as a list in the form (older free-text values stay selectable) */
export const HR_OPTIONS: Record<string, string[]> = {
  nationality: ["سعودي", "مصري", "سوداني", "يمني", "هندي", "بنقلاديشي", "باكستاني", "بدون"],
  marital_status: ["متزوج", "غير متزوج"],
  religion: ["مسلم", "غير مسلم"],
  pay_method: ["تحويل بنكي", "نقداً", "وسيط"],
};
/** the intermediary (وسيط) bank fields are open only when the payment method is «وسيط» */
export const MID_KEYS = ["mid_name", "mid_id", "mid_bank", "mid_iban"];
export const isMidPay = (v: string | undefined) => norm(v) === norm("وسيط");
/** a fixed non-intermediary method (bank transfer / cash) was picked → intermediary data is not used */
export const isNonMidPay = (v: string | undefined) => !!v && HR_OPTIONS["pay_method"]!.some((o) => norm(o) === norm(v)) && !isMidPay(v);
export const NAME_EN_MAX = 35;
export type HrKind = "text" | "date" | "docdate" | "phone" | "email" | "gender" | "iban" | "digits" | "school" | "category" | "manager_no" | "idtype" | "check";
/** where: base = hr_employees column (hr_employee_save); prof = hr_employee_profile (hr_employee_profile_save); asg = primary assignment */
export type HrField = { key: string; label: string; group: HrGroup; kind: HrKind; where: "base" | "prof" | "asg" | "meta"; sensitive?: boolean; required?: boolean; template?: boolean; max?: number; syn: string[] };

// Order = the 34-column template (after «#»), then Rikaz-only fields.
export const HR_FIELDS: HrField[] = [
  { key: "employee_no", get label() { return tr("wp9.140"); }, group: "job", kind: "text", where: "base", template: true, syn: ["رقم الموظف", "employee no", "employee number"] },
  { key: "full_name", get label() { return tr("wp9.896"); }, group: "personal", kind: "text", where: "base", required: true, template: true, syn: ["الاسم الكامل", "الاسم الرسمي الكامل", "الاسم", "name", "full name"] },
  { key: "name_en", get label() { return tr("wp9.897"); }, group: "personal", kind: "text", where: "prof", template: true, max: NAME_EN_MAX, syn: ["الاسم الانجليزي", "الاسم بالانجليزي", "الاسم الكامل انجليزي", "english name"] },
  { key: "job_title", get label() { return tr("wp9.471"); }, group: "job", kind: "text", where: "base", template: true, syn: ["الوظيفة", "job", "job title"] },
  { key: "school", get label() { return tr("wp9.80"); }, group: "job", kind: "school", where: "meta", required: true, template: true, syn: ["المدرسة", "school", "branch"] },
  { key: "department", get label() { return tr("wp9.898"); }, group: "job", kind: "text", where: "asg", template: true, syn: ["department"] },
  { key: "team", get label() { return tr("wp9.899"); }, group: "job", kind: "text", where: "prof", template: true, syn: ["team"] },
  { key: "manager_name", get label() { return tr("wp9.954"); }, group: "job", kind: "text", where: "meta", template: true, syn: ["المسؤول المباشر", "المدير المباشر", "اسم المدير المباشر"] },
  { key: "manager_no", get label() { return tr("wp9.957"); }, group: "job", kind: "manager_no", where: "meta", template: true, syn: ["الرقم الوظيفي للمسؤول المباشر", "رقم المدير المباشر"] },
  { key: "phone", get label() { return tr("wp9.900"); }, group: "contact", kind: "phone", where: "base", template: true, syn: ["الجوال", "الهاتف", "phone", "mobile"] },
  { key: "email", get label() { return tr("wp9.528"); }, group: "contact", kind: "email", where: "base", template: true, syn: ["البريد", "البريد الوظيفي", "email"] },
  { key: "gender", get label() { return tr("wp9.81"); }, group: "personal", kind: "gender", where: "base", template: true, syn: ["gender"] },
  { key: "marital_status", get label() { return tr("wp9.901"); }, group: "personal", kind: "text", where: "prof", template: true, syn: ["marital status"] },
  { key: "nationality", get label() { return tr("wp9.521"); }, group: "personal", kind: "text", where: "base", sensitive: true, template: true, syn: ["nationality"] },
  { key: "address", get label() { return tr("wp9.902"); }, group: "personal", kind: "text", where: "prof", sensitive: true, template: true, syn: ["address"] },
  { key: "birth_date", get label() { return tr("wp9.520"); }, group: "personal", kind: "date", where: "base", sensitive: true, template: true, syn: ["الميلاد", "birth date"] },
  { key: "national_id", get label() { return tr("wp9.903"); }, group: "docs", kind: "digits", where: "base", sensitive: true, template: true, syn: ["الهوية", "رقم الهوية / الإقامة", "رقم الاقامة", "السجل المدني", "id"] },
  { key: "id_expiry", get label() { return tr("wp9.904"); }, group: "docs", kind: "docdate", where: "prof", sensitive: true, template: true, syn: ["تاريخ انتهاء الهوية", "انتهاء الهوية"] },
  { key: "passport_no", get label() { return tr("wp9.905"); }, group: "docs", kind: "text", where: "prof", sensitive: true, template: true, syn: ["رقم الجواز", "الجواز", "passport"] },
  { key: "passport_expiry", get label() { return tr("wp9.906"); }, group: "docs", kind: "docdate", where: "prof", sensitive: true, template: true, syn: ["تاريخ إنتهاء جواز السفر", "انتهاء الجواز"] },
  { key: "passport_issue", get label() { return tr("wp9.907"); }, group: "docs", kind: "docdate", where: "prof", sensitive: true, syn: ["تاريخ اصدار الجواز", "passport issue date"] },
  { key: "passport_place", get label() { return tr("wp9.908"); }, group: "docs", kind: "text", where: "prof", sensitive: true, syn: ["مكان اصدار الجواز", "passport place of issue"] },
  { key: "has_licence", get label() { return tr("wp9.909"); }, group: "docs", kind: "check", where: "prof", syn: ["رخصة القيادة", "driving licence"] },
  { key: "licence_type", get label() { return tr("wp9.910"); }, group: "docs", kind: "text", where: "prof", syn: ["licence type"] },
  { key: "licence_expiry", get label() { return tr("wp9.911"); }, group: "docs", kind: "docdate", where: "prof", syn: ["انتهاء الرخصة", "licence expiry date"] },
  { key: "religion", get label() { return tr("wp9.912"); }, group: "personal", kind: "text", where: "prof", template: true, syn: ["الدين", "religion"] },
  { key: "education", get label() { return tr("wp9.780"); }, group: "qual", kind: "text", where: "prof", template: true, syn: ["المؤهل", "المؤهل العلمي", "education"] },
  { key: "specialization", get label() { return tr("wp9.913"); }, group: "qual", kind: "text", where: "prof", template: true, syn: ["specialization", "major"] },
  { key: "assignment_note", get label() { return tr("wp9.914"); }, group: "job", kind: "text", where: "prof", template: true, syn: ["الاسناد"] },
  { key: "pay_method", get label() { return tr("wp9.915"); }, group: "pay", kind: "text", where: "prof", template: true, syn: ["payment method"] },
  { key: "iban", get label() { return tr("wp9.916"); }, group: "pay", kind: "iban", where: "prof", sensitive: true, template: true, syn: ["الايبان", "رقم الايبان", "iban"] },
  { key: "bank_name", get label() { return tr("wp9.917"); }, group: "pay", kind: "text", where: "prof", template: true, syn: ["البنك", "bank"] },
  { key: "mid_iban", get label() { return tr("wp9.918"); }, group: "pay", kind: "iban", where: "prof", sensitive: true, template: true, syn: ["ايبان الوسيط"] },
  { key: "mid_bank", get label() { return tr("wp9.919"); }, group: "pay", kind: "text", where: "prof", sensitive: true, template: true, syn: ["بنك الوسيط"] },
  { key: "mid_name", get label() { return tr("wp9.920"); }, group: "pay", kind: "text", where: "prof", sensitive: true, template: true, syn: ["الوسيط"] },
  { key: "mid_id", get label() { return tr("wp9.921"); }, group: "pay", kind: "digits", where: "prof", sensitive: true, template: true, syn: ["هوية الوسيط"] },
  { key: "sponsor_name", get label() { return tr("wp9.922"); }, group: "docs", kind: "text", where: "prof", sensitive: true, template: true, syn: ["الكفيل"] },
  { key: "sponsor_no", get label() { return tr("wp9.923"); }, group: "docs", kind: "text", where: "prof", sensitive: true, template: true, syn: ["رقم الكفيل"] },
  // Rikaz-only (old templates / form)
  { key: "id_type", get label() { return tr("wp9.536"); }, group: "docs", kind: "idtype", where: "prof", sensitive: true, syn: ["id type"] },
  { key: "id_version", get label() { return tr("wp9.537"); }, group: "docs", kind: "text", where: "prof", sensitive: true, syn: ["رقم نسخة الهوية", "id version", "id version number"] },
  { key: "iqama_profession", get label() { return tr("wp9.539"); }, group: "docs", kind: "text", where: "prof", sensitive: true, syn: [] },
  { key: "display_name", get label() { return tr("wp9.518"); }, group: "personal", kind: "text", where: "base", syn: ["اسم العرض", "display name"] },
  { key: "category", get label() { return tr("wp9.990"); }, group: "job", kind: "category", where: "meta", syn: ["التصنيف", "category"] },
  { key: "hire_date", get label() { return tr("wp9.525"); }, group: "job", kind: "date", where: "base", syn: ["تاريخ التعيين", "hire date"] },
];
/** Excel template columns = the «إضافة موظف» tabs 1–6 in the same order (computed rows and the Iqama profession excluded).
 * Import matches columns by header text, so files made from older templates still load. */
const TEMPLATE_ORDER: Record<HrGroup, string[]> = {
  personal: ["full_name", "display_name", "name_en", "gender", "birth_date", "nationality", "marital_status", "religion", "address"],
  docs: ["id_type", "national_id", "id_version", "id_expiry", "passport_no", "passport_issue", "passport_expiry", "passport_place", "sponsor_name", "sponsor_no", "has_licence", "licence_type", "licence_expiry"],
  job: ["employee_no", "job_title", "school", "department", "team", "manager_name", "manager_no", "hire_date", "assignment_note"],
  qual: ["education", "specialization"],
  contact: ["phone", "email"],
  pay: ["pay_method", "bank_name", "iban", "mid_name", "mid_id", "mid_bank", "mid_iban"],
};
export const TEMPLATE_SECTIONS = HR_GROUPS.map((g) => ({ key: g.key, label: g.label, fields: TEMPLATE_ORDER[g.key].map((k) => HR_FIELDS.find((f) => f.key === k)!) }));
export const TEMPLATE_HEAD = ["#", ...TEMPLATE_SECTIONS.flatMap((s) => s.fields.map((f) => f.label))];
export const PROF_KEYS = HR_FIELDS.filter((f) => f.where === "prof").map((f) => f.key);

export const norm = (s: unknown) => String(s ?? "").trim().replace(/\s+/g, " ").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ـ]/g, "").toLowerCase();
export const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
const SYN = new Map<string, string>();
for (const f of HR_FIELDS) for (const s of [f.label, ...f.syn]) if (!SYN.has(norm(s))) SYN.set(norm(s), f.key);
/** header text → field key (exact label or synonym). */
export const fieldForHeader = (h: unknown) => SYN.get(norm(h)) ?? null;

export type Cal = "gregorian" | "hijri";
export type DateRes = { ok: true; date: string; cal: Cal } | { ok: false; err: string } | { ok: true; date: ""; cal: null };
/** Excel serial or text date. Hijri accepted only when allowHijri (document expiry). Ambiguous → error, never guessed. */
export function parseDate(v: unknown, allowHijri: boolean): DateRes {
  if (v == null || String(v).trim() === "") return { ok: true, date: "", cal: null };
  if (typeof v === "number") {
    if (v < 1 || v > 80000) return { ok: false, err: tr("wp9.993") };
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
    return { ok: true, date: d.toISOString().slice(0, 10), cal: "gregorian" };
  }
  let s = toLatinDigits(String(v)).trim();
  let forced: Cal | null = null;
  if (/(هـ|ه)\s*$/.test(s)) { forced = "hijri"; s = s.replace(/(هـ|ه)\s*$/, "").trim(); }
  else if (/م\s*$/.test(s)) { forced = "gregorian"; s = s.replace(/م\s*$/, "").trim(); }
  s = s.replace(/[./\\]/g, "-").replace(/\s+/g, "");
  s = s.replace(/T.*$/, "");
  let y: number, m: number, d: number;
  let mm = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (mm) { y = +mm[1]!; m = +mm[2]!; d = +mm[3]!; }
  else {
    mm = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (!mm) return { ok: false, err: tr("wp9.930") };
    d = +mm[1]!; m = +mm[2]!; y = +mm[3]!;
    if (m > 12 && d <= 12) return { ok: false, err: tr("wp9.931") };
  }
  const cal: Cal = forced ?? (y >= 1300 && y <= 1500 ? "hijri" : "gregorian");
  if (cal === "hijri") {
    if (!allowHijri) return { ok: false, err: tr("wp9.932") };
    if (y < 1300 || y > 1500 || m < 1 || m > 12 || d < 1 || d > 30) return { ok: false, err: tr("wp9.933") };
  } else {
    if (y < 1900 || y > 2100) return { ok: false, err: tr("wp9.934") };
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return { ok: false, err: tr("wp9.935") };
  }
  return { ok: true, date: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, cal };
}

export const parseGender = (v: unknown): "male" | "female" | "" | null => {
  const g = norm(v); if (!g) return "";
  if (["ذكر", "male", "m"].map(norm).includes(g)) return "male";
  if ([tr("wp9.994"), tr("wp9.995"), "female", "f"].map(norm).includes(g)) return "female";
  return null;
};
export const cleanIban = (v: unknown) => toLatinDigits(String(v ?? "")).replace(/\s|-/g, "").toUpperCase();
export const ibanOk = (s: string) => /^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$/.test(s) && (!s.startsWith("SA") || s.length === 24);

/** Validate + normalise one value with the shared rules. Returns [value, error]. Values are kept as text (leading zeros). */
export function cleanValue(f: HrField, raw: unknown): { v: string; cal?: Cal | null; err?: string } {
  const t = toLatinDigits(String(raw ?? "")).trim().replace(/\s+/g, " ");
  switch (f.kind) {
    case "date": case "docdate": {
      const r = parseDate(typeof raw === "number" ? raw : t, f.kind === "docdate");
      return r.ok ? { v: r.date, cal: r.cal } : { v: t, err: `${f.label}: ${r.err}` };
    }
    case "phone": { if (!t) return { v: "" }; const p = normPhone(t); return p ? { v: "+" + p } : { v: t, err: tr("wp9.936") }; }
    case "email": return !t || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t) ? { v: t } : { v: t, err: tr("wp9.937") };
    case "gender": { const g = parseGender(t); return g === null ? { v: t, err: tr("wp9.996") } : { v: g }; }
    case "iban": { const s = cleanIban(t); return !s || ibanOk(s) ? { v: s } : { v: s, err: tr("wp9.938", { p0: f.label }) }; }
    case "idtype": { if (!t) return { v: "" }; const k = ID_TYPES[t] ? t : Object.keys(ID_TYPES).find((x) => norm(ID_TYPES[x]) === norm(t)); return k ? { v: k } : { v: t, err: tr("wp9.997") }; }
    case "check": { if (!t) return { v: "" }; return ["yes", tr("wp9.483"), "1", "true"].includes(norm(t)) ? { v: "yes" } : ["no", tr("wp9.484"), "0", "false"].includes(norm(t)) ? { v: "" } : { v: t, err: tr("wp9.998", { p0: f.label }) }; }
    case "digits": { const s = t.replace(/\s/g, ""); return !s || /^\d{5,20}$/.test(s) ? { v: s } : { v: s, err: tr("wp9.939", { p0: f.label }) }; }
    default: return f.max && t.length > f.max ? { v: t, err: tr("wp9.940", { p0: f.label, p1: f.max }) } : t.length > 300 ? { v: t, err: tr("wp9.941", { p0: f.label }) } : { v: t };
  }
}
export const ID_TYPES: Record<string, string> = { get national() { return tr("wp9.924"); }, get resident() { return tr("wp9.925"); }, get gcc() { return tr("wp9.926"); }, get border() { return tr("wp9.927"); }, get none() { return tr("wp9.538"); } };
export const hasIqamaProfession = (idType: unknown) => idType === "resident";
/** passport expiry before issue (same calendar) → message shown under the field and refused by the server */
export function passportDateErr(f: Record<string, string | undefined>): string {
  const a = cleanValue(HR_FIELDS.find((x) => x.key === "passport_issue")!, f["passport_issue"]), b = cleanValue(HR_FIELDS.find((x) => x.key === "passport_expiry")!, f["passport_expiry"]);
  if (!a.v || !b.v || a.err || b.err) return "";
  const ca = f["passport_issue_cal"] || a.cal, cb = f["passport_expiry_cal"] || b.cal;
  return ca === cb && b.v < a.v ? tr("wp9.942") : "";
}
export const CAL_LABEL: Record<Cal, string> = { get gregorian() { return tr("wp9.35"); }, get hijri() { return tr("wp9.533"); } };
