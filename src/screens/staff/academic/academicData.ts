import { t as tr } from "../../../i18n";
import { getLang, localeOf } from "../../../i18n/core";
/** تنسيق السنة الدراسية «1448/1449 هـ» (web: lib/academic-year.ts). الاسم المخزّن لا يتغير. */
export function formatAcademicYear(name: string | null | undefined): string {
  const raw = String(name ?? "").trim();
  const nums = raw.match(/\d{4}/g)?.map(Number) ?? [];
  const first = nums[0];
  if (first == null) return raw;
  const hijri = first < 1700;
  const second = nums[1] != null && nums[1] === first + 1 ? nums[1] : first + 1;
  return `${first}/${second} ${hijri ? tr("w11.307") : tr("w11.308")}`;
}
/** أرقام/تواريخ داخل نص عربي تُعزل LTR. */
export const ltr = (s: string | number | null | undefined) => `\u2066${s ?? "—"}\u2069`;
export const fmtDate = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString(localeOf(getLang(), true), { timeZone: "Asia/Riyadh" }) : "—");
export const fmtDateTime = (d: string | null | undefined) => (d ? new Date(d).toLocaleString(localeOf(getLang(), true), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) : "—");
