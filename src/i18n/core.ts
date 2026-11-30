// نواة الترجمة: دوال نقية بلا اعتماد على React Native (قابلة للاختبار بـ jest).
export type Lang = "ar" | "en";
export const LANGS: Lang[] = ["ar", "en"];
export const DEFAULT_LANG: Lang = "ar";
export type Dict = Record<string, string>;
export type Params = Record<string, string | number>;

let current: Lang = DEFAULT_LANG;
const dicts: Partial<Record<Lang, Dict>> = {};
const listeners = new Set<() => void>();

export const registerDict = (lang: Lang, d: Dict) => { dicts[lang] = { ...(dicts[lang] ?? {}), ...d }; };
export const getLang = (): Lang => current;
export const isLang = (v: unknown): v is Lang => v === "ar" || v === "en";
export const isRtlLang = (l: Lang = current) => l === "ar";
/** تغيير اللغة في الذاكرة وإشعار المشتركين (الحفظ وإعادة التشغيل في i18n/index.ts). */
export function setLangMemory(l: Lang) {
  if (l === current) return;
  current = l;
  listeners.forEach((f) => f());
}
export const subscribeLang = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** t("tabs.home") أو t("home.hello", { name }). الاحتياط: اللغة الحالية ثم العربية ثم المفتاح نفسه. */
export function translate(key: string, params?: Params, lang: Lang = current): string {
  const raw = dicts[lang]?.[key] ?? dicts.ar?.[key] ?? key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

/** العزل ثنائي الاتجاه للأرقام والهواتف داخل نص عربي (U+2066 ... U+2069). */
export const isolate = (s: string | number) => `\u2066${s}\u2069`;

/** رمز اللغة للتنسيق. الأرقام لاتينية دائمًا (مثل بقية التطبيق). */
export const localeOf = (l: Lang = current, gregorian = false) => (l === "ar" ? (gregorian ? "ar-SA-u-ca-gregory-nu-latn" : "ar-SA-u-nu-latn") : "en-GB");
const TZ = "Asia/Riyadh";
export const fmtDate = (d: Date | string | number, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }, l: Lang = current) =>
  new Intl.DateTimeFormat(localeOf(l), { timeZone: TZ, ...o }).format(new Date(d));
export const fmtTime = (d: Date | string | number, l: Lang = current) =>
  new Intl.DateTimeFormat(localeOf(l), { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(d));
export const fmtWeekday = (d: Date | string | number, l: Lang = current) =>
  new Intl.DateTimeFormat(localeOf(l), { timeZone: TZ, weekday: "long" }).format(new Date(d));
export const fmtNumber = (n: number, o?: Intl.NumberFormatOptions, l: Lang = current) => new Intl.NumberFormat(localeOf(l), o).format(n);
export const fmtPercent = (n: number, l: Lang = current) => `${fmtNumber(Math.round(n * 10) / 10, undefined, l)}%`;

/** اسم المعلم: بالعربية يُسبق بـ «أ.» إن لم يكن، وبالإنجليزية يبقى الاسم كما هو (بيانات الخادم عربية). */
export const teacherLabel = (name: string, l: Lang = current) => (l === "ar" ? (name.startsWith("أ.") ? name : `أ. ${name}`) : name);
