import { tr } from "../../../i18n/tr";
/** عرض العام الدراسي كما في الويب (academic-year.ts): «1448/1449 هـ» أو «2026/2027 م»؛ الاسم المخزّن لا يتغير. */
export function formatAcademicYearAr(name: string | null | undefined): string {
  const raw = String(name ?? "").trim();
  const nums = raw.match(/\d{4}/g)?.map(Number) ?? [];
  const first = nums[0];
  if (first == null) return raw || "—";
  const second = nums[1] != null && nums[1] === first + 1 ? nums[1] : first + 1;
  return `${first}/${second} ${first < 1700 ? tr("wp5.students-format.1") : tr("wp5.students-format.2")}`;
}
const parts = (s: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(new Date(s)).map((x) => [x.type, x.value]));
  return p as Record<string, string>;
};
/** تاريخ ميلادي yyyy/mm/dd بأرقام لاتينية بتوقيت الرياض، معزول LTR (يتجنب انقلاب الأرقام في النص العربي). */
export const dateAr = (s?: string | null) => { if (!s) return "—"; const p = parts(s); return `\u2066${p["year"]}/${p["month"]}/${p["day"]}\u2069`; };
export const dateTimeAr = (s?: string | null) => { if (!s) return "—"; const p = parts(s); return `\u2066${p["year"]}/${p["month"]}/${p["day"]}\u2069 \u2066${p["hour"]}:${p["minute"]}\u2069 ${p["dayPeriod"] === "AM" ? tr("wp5.students-format.3") : tr("wp5.students-format.2")}`; };
