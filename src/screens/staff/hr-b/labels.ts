import type { LeavePolicy, Topic, Pol } from "../../../api/staff-hr-b";
import { getLang, localeOf } from "../../../i18n/core";
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lz";

/** Display labels for HR (client-side i18n copies of the api maps; server values and keys are untouched). */
export const AR_MONTHS = lz(["§w11b.1", "§w11b.2", "§w11b.3", "§w11b.4", "§w11b.5", "§w11b.6", "§w11b.7", "§w11b.8", "§w11b.9", "§w11b.10", "§w11b.11", "§w11b.12"]);
export const mon = (m: string | null | undefined) => {
  const x = /^(\d{4})-(\d{2})/.exec(m ?? "");
  if (!x) return "—";
  const i = Number(x[2]) - 1;
  return i >= 0 && i < 12 ? `${AR_MONTHS[i]} ${x[1]}` : "—";
};
export const sar = (n: number | string | null | undefined, cur = "SAR") => `${Number(n ?? 0).toLocaleString(localeOf(getLang()), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur === "SAR" ? tr("w11b.13") : cur}`;
export const tm = (s: string | null | undefined) => (s ? new Date(s).toLocaleTimeString(localeOf(getLang()), { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : "—");
export const dtm = (s: string) => new Date(s).toLocaleString(localeOf(getLang()), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Riyadh" });
export const mins = (n: number) => (n ? tr("w11b.14", { p0: Math.floor(n / 60), p1: n % 60 }) : "0");
export const LV_STATUS: Record<string, string> = lz({ pending_manager: "§w11b.15", pending_hr: "§w11b.16", returned: "§w11b.17", rejected: "§w11b.18", approved: "§w11b.19", cancelled: "§w11b.20", superseded: "§w11b.21" });
export const LV_EVENT: Record<string, string> = lz({ request: "§w11b.22", resubmit: "§w11b.23", "manager:approve": "§w11b.24", "manager:return": "§w11b.25", "manager:reject": "§w11b.26", "hr:approve": "§w11b.27", "hr:return": "§w11b.28", "hr:reject": "§w11b.29", cancel: "§w11b.30", change: "§w11b.31", early_return: "§w11b.32" });
export const WEEKDAYS = lz(["§w11b.33", "§w11b.34", "§w11b.35", "§w11b.36", "§w11b.37", "§w11b.38", "§w11b.39"]);
export const daysTxt = (n: number) => tr("w11b.40", { p0: Number(n) });
export const policyTxt = (p: LeavePolicy) => [p.uses_balance ? tr("w11b.41", { p0: Number(p.annual_days) }) : tr("w11b.42"), p.count_mode === "work" ? tr("w11b.43") : tr("w11b.44"), p.max_days ? tr("w11b.45", { p0: Number(p.max_days) }) : null, p.allow_negative ? tr("w11b.46") : null].filter(Boolean).join(" · ");
export const PM_KIND: [string, string][] = lz([["late_arrival", "§w11b.47"], ["early_exit", "§w11b.48"], ["out_return", "§w11b.49"], ["mission", "§w11b.50"], ["absence", "§w11b.51"]]);
export const PM_STATUS: Record<string, string> = lz({ pending_manager: "§w11b.15", pending_hr: "§w11b.16", approved: "§w11b.52", rejected: "§w11b.18", cancelled: "§w11b.53" });
export const AT_STATUS: Record<string, string> = lz({ present: "§w11b.54", late: "§w11b.55", absent: "§w11b.56", incomplete: "§w11b.57", leave: "§w11b.58", off: "§w11b.59", holiday: "§w11b.60", excused: "§w11b.61", no_shift: "§w11b.62", pending: "§w11b.63" });
export const SOURCE: Record<string, string> = lz({ manual: "§w11b.64", import: "§w11b.65", device: "§w11b.66", mobile: "§w11b.67", correction: "§w11b.68" });
export const RUN_STATUS: Record<string, string> = lz({ draft: "§w11b.69", finance_review: "§w11b.70", approved: "§w11b.71" });
export const POST_STATUS: Record<string, string> = lz({ pending_link: "§w11b.72", posted: "§w11b.73" });
export const PAY_STATUS: Record<string, string> = lz({ pending_link: "§w11b.72", paid: "§w11b.74" });
export const ADV_STATUS: Record<string, string> = lz({ requested: "§w11b.75", approved: "§w11b.19", rejected: "§w11b.76", cancelled: "§w11b.20", closed: "§w11b.77" });
export const DEC_STATUS: Record<string, string> = lz({ draft: "§w11b.78", approved: "§w11b.52", cancelled: "§w11b.53" });
export const KIND_L: Record<string, string> = lz({ earning: "§w11b.79", deduction: "§w11b.80" });
export const SRC_L: Record<string, string> = lz({ contract: "§w11b.81", decision: "§w11b.82", advance: "§w11b.83", leave: "§w11b.84", overtime: "§w11b.85", gosi: "§w11b.86" });
export const CAT_L: Record<string, string> = lz({ general: "§w11b.87", bonus: "§w11b.88", penalty: "§w11b.89", promotion: "§w11b.90", comp_change: "§w11b.91", overtime: "§w11b.92", settlement: "§w11b.93" });
export const RUN_EV: Record<string, string> = lz({ create: "§w11b.94", prepare: "§w11b.95", submit: "§w11b.96", review: "§w11b.97", return: "§w11b.98", approve: "§w11b.99", publish: "§w11b.100", post: "§w11b.101", pay: "§w11b.102", "resolve:exclude": "§w11b.103", "resolve:confirm": "§w11b.104", "resolve:clear": "§w11b.105" });
export const TOPIC_L: Record<Topic, string> = lz({ proration: "§w11b.106", gosi: "§w11b.107", overtime: "§w11b.108", eos: "§w11b.109", unpaid_leave: "§w11b.110" });
export const HOLD_L: Record<Topic, string> = lz({ proration: "§w11b.111", gosi: "§w11b.112", overtime: "§w11b.113", eos: "§w11b.114", unpaid_leave: "§w11b.115" });
export function policySummary(t: Topic, p: Pol, leaveTypes: { id: string; name: string }[] = []) {
  if (!p) return tr("w11b.116");
  if (p.status === "not_applicable") return tr("w11b.117");
  const x = p.params as { method?: string; divisor?: number; base?: string; employee_rate?: number; employer_rate?: number; cap?: number | null; nationalities?: string[]; month_days?: number; day_hours?: number; multiplier?: number; basis?: string; types?: string[] };
  if (t === "proration") return x.method === "calendar" ? tr("w11b.118") : tr("w11b.119", { divisor: (x.divisor) ?? "" });
  if (t === "gosi") return tr("w11b.120", { employee_rate: (x.employee_rate) ?? "", employer_rate: (x.employer_rate) ?? "", p2: x.base === "basic" ? tr("w11b.121") : tr("w11b.122"), p3: x.cap ? tr("w11b.123", { cap: x.cap }) : "", p4: x.nationalities?.length ? tr("w11b.124", { p0: x.nationalities.join(getLang() === "ar" ? "، " : ", ") }) : "" });
  if (t === "overtime") return tr("w11b.125", { p0: x.base === "basic" ? tr("w11b.121") : tr("w11b.126"), month_days: (x.month_days) ?? "", day_hours: (x.day_hours) ?? "", multiplier: (x.multiplier) ?? "" });
  if (t === "eos") return tr("w11b.127", { basis: (x.basis) ?? "" });
  return tr("w11b.128", { p0: (x.types ?? []).map((id) => leaveTypes.find((l) => l.id === id)?.name ?? tr("w11b.129")).join(getLang() === "ar" ? "، " : ", "), divisor: (x.divisor) ?? "" });
}
export const AS_CAT: Record<string, string> = lz({ device: "§w11b.66", key: "§w11b.130", vehicle: "§w11b.131", furniture: "§w11b.132", uniform: "§w11b.133", other: "§w11b.134" });
export const AS_STATUS: Record<string, string> = lz({ available: "§w11b.135", assigned: "§w11b.136", lost: "§w11b.137", damaged: "§w11b.138", retired: "§w11b.139" });
export const AS_OUT: Record<string, string> = lz({ returned: "§w11b.140", transferred: "§w11b.141", lost: "§w11b.142", damaged: "§w11b.143" });
export const EXT_L: Record<string, string> = lz({ recruit: "§w11b.144", performance: "§w11b.145", insurance: "§w11b.146", housing: "§w11b.147" });
export const HS_KIND: Record<string, string> = lz({ building: "§w11b.148", apartment: "§w11b.149", compound: "§w11b.150", house: "§w11b.151" });
export const HS_END: Record<string, string> = lz({ vacated: "§w11b.152", moved: "§w11b.153" });
export const IN_ST: Record<string, string> = lz({ active: "§w11b.154", expiring: "§w11b.155", pending: "§w11b.156", expired: "§w11b.157", ended: "§w11b.158" });
export const IN_REL: Record<string, string> = lz({ spouse: "§w11b.159", son: "§w11b.160", daughter: "§w11b.161", father: "§w11b.162", mother: "§w11b.163", other: "§w11b.134" });
