import { tr } from "../../../../i18n/tr";
import { lazy } from "../../../../i18n/lazyobj";
// Supervision dashboard (sv5_dash) — client helpers. Every number comes from the server over rows the caller may read.
export type SvSearch = { tab: string; id?: string; rs?: string; view?: string; pd?: string; lo?: string };

export type IndState = "value" | "zero" | "no_data" | "not_measured";
export type IndRow = { id: string; title: string; school: string; date: string | null; status: string; hit: boolean; upd: string | null; hours?: number; program_id?: string };
export type Indicator = { key: string; label: string; definition: string; denominator_def: string | null; unit: "ratio" | "count" | "hours"; num: number; den: number | null; count: number; state: IndState; last_update: string | null; rows: IndRow[]; truncated: boolean };
export type Dash = { scope: string; from: string; to: string; generated_at: string; schools: { id: string; name: string; role: string }[]; indicators: Indicator[] };

export const IND_STATE: Record<IndState, string> = lazy(() => ({ value: "", zero: tr("wp5.dashmodel.1"), no_data: tr("wp5.dashmodel.2"), not_measured: tr("wp5.dashmodel.3") }));
export const DASH_NOTE = "المؤشرات وصفية لمتابعة العمل الإشرافي، وليست تقييمًا وظيفيًا ولا ترتيبًا للمعلمين أو الفروع. لا تتضمن حالات التوجيه النفسي أو الاجتماعي.";
/** نسخة مترجمة (تُقرأ عند العرض؛ الثابت أعلاه يبقى بالعربية للاستدعاءات القديمة). */
export const dashNote = () => tr("wp5.dashmodel.note");

/** Display value: never shows 0 for «لا توجد بيانات»/«لم يُقس». */
export function indValue(i: Pick<Indicator, "state" | "unit" | "num" | "den">): string {
  if (i.state === "no_data" || i.state === "not_measured") return IND_STATE[i.state];
  const n = Number.isInteger(i.num) ? String(i.num) : i.num.toFixed(2);
  if (i.unit === "hours") return tr("wp5.dashmodel.4", { n });
  if (i.unit === "ratio" && i.den) return tr("wp5.dashmodel.5", { n, den: i.den, v2: Math.round((i.num / i.den) * 100) });
  return n;
}

export function rowLink(key: string, r: Pick<IndRow, "id" | "program_id">): SvSearch | null {
  switch (key) {
    case "records": return { tab: "records", id: r.id };
    case "visits": return { tab: "work", view: "visits", id: r.id };
    case "dev_plans": return { tab: "pd", pd: "devplans", id: r.id };
    case "pd_hours": return r.program_id ? { tab: "pd", pd: "programs", id: r.program_id } : null;
    case "measures": return { tab: "outcomes", lo: "measures", id: r.id };
    case "actions": case "impact": return { tab: "outcomes", lo: "actions", id: r.id };
    case "portfolio": return { tab: "resources", rs: "portfolio" };
    case "resources": return { tab: "resources", rs: "library", id: r.id };
    default: return null;
  }
}

export const SUMMARY_HEADERS = lazy(() => ([tr("wp5.dashmodel.6"), tr("wp5.dashmodel.7"), tr("wp5.dashmodel.8"), tr("wp5.dashmodel.9"), tr("wp5.dashmodel.10"), tr("wp5.dashmodel.11"), tr("wp5.dashmodel.12"), tr("wp5.dashmodel.13")]));
export function summaryRows(d: Dash, fmt: (iso: string | null) => string): (string | number)[][] {
  return d.indicators.map((i) => [i.label, indValue(i), i.state === "no_data" || i.state === "not_measured" ? "—" : i.num, i.den ?? "—", i.denominator_def ?? tr("wp5.dashmodel.14"), IND_STATE[i.state] || tr("wp5.dashmodel.15"), i.definition, fmt(i.last_update)]);
}
export const ROW_HEADERS = lazy(() => ([tr("wp5.dashmodel.16"), tr("wp5.dashmodel.17"), tr("wp5.dashmodel.18"), tr("wp5.dashmodel.11"), tr("wp5.dashmodel.19")]));
export function detailRows(i: Indicator, status: (s: string) => string): (string | number)[][] {
  return i.rows.map((r) => [r.title, r.school, r.date ?? "—", status(r.status), i.unit === "hours" ? tr("wp5.dashmodel.20", { v0: r.hours ?? 0 }) : r.hit ? tr("wp5.dashmodel.21") : tr("wp5.dashmodel.22")]);
}
