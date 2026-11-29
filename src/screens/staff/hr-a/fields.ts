/** نسخة أصلية من lib/hr-fields.ts و lib/hr-sheet.ts في الويب: نفس التسميات والمجموعات والحساسية والتحقق. */
export type HrGroup = "personal" | "docs" | "job" | "qual" | "contact" | "pay";
export const HR_GROUPS: { key: HrGroup; label: string }[] = [
  { key: "personal", label: "البيانات الشخصية" },
  { key: "docs", label: "الهوية والوثائق" },
  { key: "job", label: "البيانات الوظيفية" },
  { key: "qual", label: "المؤهلات" },
  { key: "contact", label: "بيانات التواصل" },
  { key: "pay", label: "البيانات البنكية والدفع" },
];
export const HR_OPTIONS: Record<string, string[]> = {
  nationality: ["سعودي", "مصري", "سوداني", "يمني", "هندي", "بنقلاديشي", "باكستاني", "بدون"],
  marital_status: ["متزوج", "غير متزوج"],
  religion: ["مسلم", "غير مسلم"],
  pay_method: ["تحويل بنكي", "نقداً", "وسيط"],
};
export const NAME_EN_MAX = 35;
export const MID_KEYS = ["mid_name", "mid_id", "mid_bank", "mid_iban"];
export type HrKind = "text" | "date" | "docdate" | "phone" | "email" | "gender" | "iban" | "digits" | "idtype" | "check";
export type HrField = { key: string; label: string; group: HrGroup; kind: HrKind; where: "base" | "prof"; sensitive?: boolean; max?: number };
const F = (key: string, label: string, group: HrGroup, kind: HrKind, where: "base" | "prof", sensitive?: boolean, max?: number): HrField => ({ key, label, group, kind, where, ...(sensitive ? { sensitive } : {}), ...(max ? { max } : {}) });
export const HR_FIELDS: HrField[] = [
  F("employee_no", "الرقم الوظيفي", "job", "text", "base"),
  F("full_name", "اسم الموظف", "personal", "text", "base"),
  F("name_en", "الاسم الكامل - انجليزي", "personal", "text", "prof", false, NAME_EN_MAX),
  F("job_title", "المسمى الوظيفي", "job", "text", "base"),
  F("department", "القسم", "job", "text", "prof"),
  F("team", "الفريق", "job", "text", "prof"),
  F("phone", "رقم الجوال", "contact", "phone", "base"),
  F("email", "البريد الإلكتروني", "contact", "email", "base"),
  F("gender", "الجنس", "personal", "gender", "base"),
  F("marital_status", "الحالة الاجتماعية", "personal", "text", "prof"),
  F("nationality", "الجنسية", "personal", "text", "base", true),
  F("address", "العنوان", "personal", "text", "prof", true),
  F("birth_date", "تاريخ الميلاد", "personal", "date", "base", true),
  F("national_id", "رقم الهوية", "docs", "digits", "base", true),
  F("id_expiry", "تاريخ إنتهاء الهوية", "docs", "docdate", "prof", true),
  F("passport_no", "رقم جواز السفر", "docs", "text", "prof", true),
  F("passport_expiry", "تاريخ انتهاء جواز السفر", "docs", "docdate", "prof", true),
  F("passport_issue", "تاريخ إصدار جواز السفر", "docs", "docdate", "prof", true),
  F("passport_place", "مكان إصدار جواز السفر", "docs", "text", "prof", true),
  F("has_licence", "لديه رخصة قيادة", "docs", "check", "prof"),
  F("licence_type", "نوع الرخصة", "docs", "text", "prof"),
  F("licence_expiry", "تاريخ انتهاء الرخصة", "docs", "docdate", "prof"),
  F("religion", "الديانة", "personal", "text", "prof"),
  F("education", "التعليم", "qual", "text", "prof"),
  F("specialization", "التخصص", "qual", "text", "prof"),
  F("assignment_note", "الإسناد", "job", "text", "prof"),
  F("pay_method", "طريقة الدفع", "pay", "text", "prof"),
  F("iban", "آيبان الحساب البنكي", "pay", "iban", "prof", true),
  F("bank_name", "اسم البنك", "pay", "text", "prof"),
  F("mid_iban", "آيبان الحساب الوسيط", "pay", "iban", "prof", true),
  F("mid_bank", "اسم البنك الوسيط", "pay", "text", "prof", true),
  F("mid_name", "اسم الوسيط", "pay", "text", "prof", true),
  F("mid_id", "رقم هوية الوسيط", "pay", "digits", "prof", true),
  F("sponsor_name", "اسم الكفيل", "docs", "text", "prof", true),
  F("sponsor_no", "رقم الكفيل", "docs", "text", "prof", true),
  F("id_type", "نوع الهوية", "docs", "idtype", "prof", true),
  F("id_version", "رقم النسخة", "docs", "text", "prof", true),
  F("iqama_profession", "المهنة في الإقامة", "docs", "text", "prof", true),
  F("display_name", "الاسم المعروض", "personal", "text", "base"),
  F("hire_date", "تاريخ المباشرة", "job", "date", "base"),
];
export const ID_TYPES: Record<string, string> = { national: "هوية وطنية", resident: "هوية مقيم", gcc: "هوية خليجية", border: "رقم حدود", none: "لا يوجد" };
export const CAL_LABEL: Record<string, string> = { gregorian: "ميلادي", hijri: "هجري" };
export const PROFILE_FIELDS = HR_FIELDS.filter((f) => f.where === "prof");
export const ID_KEYS = ["id_type", "id_version", "iqama_profession"];
export const hasIqamaProfession = (t: unknown) => t === "resident";
export const norm = (s: unknown) => String(s ?? "").trim().replace(/\s+/g, " ").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ـ]/g, "").toLowerCase();
export const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
export const isNonMidPay = (v: string | undefined) => !!v && HR_OPTIONS["pay_method"]!.some((o) => norm(o) === norm(v)) && norm(v) !== norm("وسيط");
export const frozen = (k: string, f: Record<string, string>) => (k.startsWith("licence_") && f["has_licence"] !== "yes") || (MID_KEYS.includes(k) && (!f["pay_method"] || isNonMidPay(f["pay_method"])));

type Cal = "gregorian" | "hijri";
type DateRes = { ok: true; date: string; cal: Cal | null } | { ok: false; err: string };
export function parseDate(v: string, allowHijri: boolean): DateRes {
  if (!v.trim()) return { ok: true, date: "", cal: null };
  let s = toLatinDigits(v).trim();
  let forced: Cal | null = null;
  if (/(هـ|ه)\s*$/.test(s)) { forced = "hijri"; s = s.replace(/(هـ|ه)\s*$/, "").trim(); }
  else if (/م\s*$/.test(s)) { forced = "gregorian"; s = s.replace(/م\s*$/, "").trim(); }
  s = s.replace(/[./\\]/g, "-").replace(/\s+/g, "").replace(/T.*$/, "");
  let y: number, m: number, d: number;
  let mm = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (mm) { y = +mm[1]!; m = +mm[2]!; d = +mm[3]!; }
  else {
    mm = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (!mm) return { ok: false, err: "تاريخ غير واضح — اكتبه بصيغة يوم/شهر/سنة" };
    d = +mm[1]!; m = +mm[2]!; y = +mm[3]!;
    if (m > 12 && d <= 12) return { ok: false, err: "تاريخ غير واضح (الشهر أكبر من 12) — صحّحه" };
  }
  const cal: Cal = forced ?? (y >= 1300 && y <= 1500 ? "hijri" : "gregorian");
  if (cal === "hijri") {
    if (!allowHijri) return { ok: false, err: "أدخل التاريخ بالميلادي" };
    if (y < 1300 || y > 1500 || m < 1 || m > 12 || d < 1 || d > 30) return { ok: false, err: "تاريخ هجري غير صحيح" };
  } else {
    if (y < 1900 || y > 2100) return { ok: false, err: "سنة غير صحيحة" };
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return { ok: false, err: "تاريخ غير صحيح" };
  }
  return { ok: true, date: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, cal };
}
export const normPhone = (s: string) => {
  let d = toLatinDigits(s).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (/^05\d{8}$/.test(d)) return "966" + d.slice(1);
  if (/^5\d{8}$/.test(d)) return "966" + d;
  return /^9665\d{8}$/.test(d) ? d : null;
};
export const cleanIban = (v: string) => toLatinDigits(v).replace(/\s|-/g, "").toUpperCase();
export const ibanOk = (s: string) => /^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$/.test(s) && (!s.startsWith("SA") || s.length === 24);
export function cleanValue(f: HrField, raw: string): { v: string; cal?: Cal | null; err?: string } {
  const t = toLatinDigits(raw ?? "").trim().replace(/\s+/g, " ");
  switch (f.kind) {
    case "date": case "docdate": { const r = parseDate(t, f.kind === "docdate"); return r.ok ? { v: r.date, cal: r.cal } : { v: t, err: `${f.label}: ${r.err}` }; }
    case "phone": { if (!t) return { v: "" }; const p = normPhone(t); return p ? { v: "+" + p } : { v: t, err: "رقم الجوال غير صحيح (05 أو 9665 أو ‎+9665)" }; }
    case "email": return !t || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t) ? { v: t } : { v: t, err: "بريد غير صحيح" };
    case "gender": return { v: t };
    case "iban": { const s = cleanIban(t); return !s || ibanOk(s) ? { v: s } : { v: s, err: `${f.label} غير صحيح` }; }
    case "idtype": return { v: t };
    case "check": return { v: t };
    case "digits": { const s = t.replace(/\s/g, ""); return !s || /^\d{5,20}$/.test(s) ? { v: s } : { v: s, err: `${f.label}: أرقام فقط (5–20)` }; }
    default: return f.max && t.length > f.max ? { v: t, err: `${f.label}: لا يزيد عن ${f.max} خانة` } : t.length > 300 ? { v: t, err: `${f.label} طويل` } : { v: t };
  }
}
export function passportDateErr(f: Record<string, string | undefined>): string {
  const a = cleanValue(HR_FIELDS.find((x) => x.key === "passport_issue")!, f["passport_issue"] ?? "");
  const b = cleanValue(HR_FIELDS.find((x) => x.key === "passport_expiry")!, f["passport_expiry"] ?? "");
  if (!a.v || !b.v || a.err || b.err) return "";
  const ca = f["passport_issue_cal"] || a.cal, cb = f["passport_expiry_cal"] || b.cal;
  return ca === cb && b.v < a.v ? "تاريخ انتهاء الجواز يسبق تاريخ إصداره" : "";
}

export const OWNER_VAL = "@owner";
export const OWNER_ACC = "@owner:";
export type Prof = Record<string, string | null | boolean | undefined> & { sensitive?: boolean; manager_id?: string | null; manager?: string | null; manager_no?: string | null; manager_kind?: string | null };
export const profileForm = (pr: Prof | undefined | null): Record<string, string> => {
  const o: Record<string, string> = { manager_id: pr?.manager_id ? String(pr.manager_id) : pr?.manager_kind === "owner" ? OWNER_VAL : "" };
  for (const x of PROFILE_FIELDS) { if (x.sensitive && !pr?.sensitive) continue; o[x.key] = String(pr?.[x.key] ?? ""); if (x.kind === "docdate") o[`${x.key}_cal`] = String(pr?.[`${x.key}_cal`] ?? ""); }
  return o;
};
export function profilePayload(f0: Record<string, string>, sensitive: boolean, prev?: Prof | null): { p: Record<string, string>; err?: string } {
  const p: Record<string, string> = {};
  const pe = sensitive ? passportDateErr(f0) : ""; if (pe) return { p, err: pe };
  const f = { ...f0 };
  if ("has_licence" in f && f["has_licence"] !== "yes") { f["licence_type"] = ""; f["licence_expiry"] = ""; f["licence_expiry_cal"] = ""; }
  if (f["id_type"] === "none") f["id_version"] = "";
  if (!hasIqamaProfession(f["id_type"])) delete f["iqama_profession"];
  if (isNonMidPay(f["pay_method"])) for (const k of MID_KEYS) if (k in f) f[k] = "";
  for (const x of PROFILE_FIELDS) {
    if (x.sensitive && !sensitive) continue;
    if (!(x.key in f)) continue;
    const c = cleanValue(x, f[x.key] ?? "");
    if (c.err) return { p, err: c.err };
    if (x.kind === "docdate") {
      const want = f[`${x.key}_cal`] as Cal | "" | undefined;
      if (c.v && want && c.cal && want !== c.cal) return { p, err: `${x.label}: التاريخ لا يوافق التقويم المختار` };
      p[`${x.key}_cal`] = c.v ? (want || c.cal || "") : "";
    }
    p[x.key] = c.v;
  }
  if ("manager_id" in f) {
    const want = f["manager_id"] ?? "", had = prev?.manager_id ? String(prev.manager_id) : prev?.manager_kind === "owner" ? OWNER_VAL : "";
    if (want !== had) {
      if (want === OWNER_VAL) p["manager_kind"] = "owner";
      else if (want === "") p["manager_kind"] = "hr";
      else if (want.startsWith(OWNER_ACC)) p["manager_owner"] = want.slice(OWNER_ACC.length);
      else p["manager_id"] = want;
    }
  }
  return { p };
}
export const STATUS: Record<string, string> = { active: "على رأس العمل", suspended: "موقوف مؤقتًا", ended: "انتهت الخدمة", archived: "في الأرشيف (محذوف)" };
export const GENDER: Record<string, string> = { male: "ذكر", female: "أنثى" };
export const MASKED = "محجوب — يحتاج صلاحية البيانات الحساسة";
export const sectionKeyRows: Record<string, string[]> = {
  personal: ["full_name", "display_name", "name_en", "gender", "birth_date", "nationality", "marital_status", "religion", "address"],
  docs: ["id_type", "national_id", "id_version", "iqama_profession", "id_expiry", "passport_no", "passport_issue", "passport_expiry", "passport_place", "sponsor_name", "sponsor_no", "has_licence", "licence_type", "licence_expiry"],
  job: ["employee_no", "job_title", "@schools", "department", "team", "@manager", "hire_date", "assignment_note", "@status", "@end_date"],
  qual: ["education", "specialization"],
  contact: ["phone", "email"],
  pay: ["pay_method", "bank_name", "iban", "mid_name", "mid_id", "mid_bank", "mid_iban"],
};
