import type { StaffTone } from "../../../components/staff/StaffKit";
import type { Row, Scope } from "../../../api/staff-finance";

import { t as tx } from "../../../i18n";
export const isoNum = (s: string) => `\u2066${s}\u2069`;
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const sar = (v: unknown) => tx("fin.1247", { n: isoNum(nf.format(Number(v ?? 0))) });
export const n2 = (v: unknown) => isoNum(new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 2 }).format(Number(v ?? 0)));
export const day = (d?: string | null) => (d ? new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh" }) : "—");
export const todayRiyadh = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
export const num = (v: unknown) => Math.round(Number(v ?? 0) * 100) / 100;

/* نصوص وحالات الويب (components/procurement/shared.tsx و requests.tsx و needs.tsx) */
export const C_STATUS: Record<string, string> = { get draft() { return tx("fin.358"); }, get submitted() { return tx("fin.359"); }, get approved() { return tx("fin.1248"); }, get disbursed() { return tx("fin.1249"); }, get settling() { return tx("fin.362"); }, get closed() { return tx("fin.1250"); }, get rejected() { return tx("fin.363"); }, get cancelled() { return tx("fin.1219"); } };
export const E_STATUS: Record<string, string> = { get draft() { return tx("fin.358"); }, get submitted() { return tx("fin.1251"); }, get in_review() { return tx("fin.365"); }, get returned() { return tx("fin.1252"); }, get approved() { return tx("fin.367"); }, get rejected() { return tx("fin.159"); }, get cancelled() { return tx("fin.830"); } };
export const MOVE: Record<string, string> = { get disburse() { return tx("fin.1253"); }, get topup() { return tx("fin.1254"); }, get refund() { return tx("fin.136"); }, get expense() { return tx("fin.1255"); }, get return() { return tx("fin.1256"); }, get carry_out() { return tx("fin.1257"); }, get carry_in() { return tx("fin.1258"); }, get adjust() { return tx("fin.1259"); } };
export const METHOD: Record<string, string> = { get cash() { return tx("fin.983"); }, get transfer() { return tx("fin.982"); }, get card() { return tx("fin.1260"); }, get cheque() { return tx("fin.1261"); } };
export const SCOPE_LABEL: Record<string, string> = { get own() { return tx("fin.1262"); }, get assigned() { return tx("fin.1263"); }, get branch() { return tx("fin.1264"); }, get org() { return tx("fin.1265"); } };
export const R_KIND: Record<string, string> = { get topup() { return tx("fin.1266"); }, get settlement() { return tx("fin.1267"); }, get purchase() { return tx("fin.1268"); }, get adjust() { return tx("fin.429"); }, get transfer() { return tx("fin.1269"); }, get need() { return tx("fin.1270"); } };
export const R_STATUS: Record<string, string> = { get draft() { return tx("fin.358"); }, get submitted() { return tx("fin.465"); }, get approved() { return tx("fin.367"); }, get rejected() { return tx("fin.159"); }, get cancelled() { return tx("fin.830"); }, get done() { return tx("fin.1271"); }, get awaiting_assignment() { return tx("fin.1272"); }, get in_progress() { return tx("fin.1273"); }, get closed_partial() { return tx("fin.1274"); } };
export const N_STATUS: Record<string, string> = { get draft() { return tx("fin.358"); }, get awaiting_assignment() { return tx("fin.1272"); }, get in_progress() { return tx("fin.1273"); }, get done() { return tx("fin.1275"); }, get closed_partial() { return tx("fin.1274"); }, get cancelled() { return tx("fin.830"); } };
export const statusTone = (s: string): StaffTone =>
  ({ approved: "mint", disbursed: "mint", done: "mint", submitted: "amber", in_review: "amber", returned: "amber", settling: "amber", awaiting_assignment: "amber", in_progress: "blue", closed_partial: "amber", rejected: "danger" } as Record<string, StaffTone>)[s] ?? "muted";

export function calcLine(amount: number, taxable: boolean, rate: number, inclusive: boolean) {
  const r2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;
  if (!taxable || rate === 0) { const n = r2(amount); return { net: n, vat: 0, total: n }; }
  if (inclusive) { const t = r2(amount); const n = r2(t / (1 + rate / 100)); return { net: n, vat: r2(t - n), total: t }; }
  const n = r2(amount); const v = r2((n * rate) / 100); return { net: n, vat: v, total: r2(n + v) };
}/** مرآة صلاحيات المشتريات: كلها من pc_me (الخادم)، بلا أي افتراض محلي. */

/** مرآة صلاحيات المشتريات: كلها من pc_me (الخادم)، بلا أي افتراض محلي. */
export type PcCaps = { view: boolean; create: boolean; edit: boolean; review: boolean; approve: boolean; disburse: boolean; settings: boolean; viewOrg: boolean; needsOnly: boolean };
export function pcCaps(me: { caps: Record<string, Scope>; is_owner: boolean }, role: string): PcCaps {
  const c = me.caps;
  const view = !!c["view"];
  return { view, create: !!c["create"], edit: !!c["edit"], review: !!c["review"], approve: !!c["approve"], disburse: !!c["disburse"], settings: c["settings"] === "org",
    viewOrg: c["view"] === "org" || c["view"] === "branch", needsOnly: !view && role === "principal" };
}
export const rowsOf = (d: Row | null | undefined): Row[] => (Array.isArray(d) ? d : d?.rows ?? []);/** صلاحية الحسابات الطلابية للكادر: student_finance.view على الفرع النشط؛ الخادم يتحقق عبر sf_can. */

/** صلاحية الحسابات الطلابية للكادر: student_finance.view على الفرع النشط؛ الخادم يتحقق عبر sf_can. */
export const SF_KEY = "student_finance.view";
