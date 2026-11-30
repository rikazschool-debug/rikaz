import { getLang, localeOf } from "@/i18n/core";
// منشئ التقارير: دوال مشتركة. مصدر الويب: src/components/reports/core.ts + src/lib/report-builder.ts (القراءة عبر الجداول وRPC نفسها؛ الخادم/RLS هو الحكم).
import { supabase } from "../../../../api/client";

import { tr } from "../../../../i18n/tr";
export type Cell = string | number | null | undefined;
export type ReportTable = { headers: string[]; rows: Cell[][] };
export type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type P = { school: string; org: string; from: string | null; to: string | null };
export type Def = { group: string; label: string; note: string; summary: string; run: (p: P, detail: boolean) => Promise<ReportTable> };
type Res = PromiseLike<{ data: unknown; error: unknown }>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = supabase as unknown as { from: (t: string) => any; rpc: (n: string, a: Record<string, unknown>) => Res };

export function groupCount<T>(rows: T[], labels: string[], key: (r: T) => string[]): ReportTable {
  const m = new Map<string, { k: string[]; n: number }>();
  for (const r of rows) { const k = key(r).map((x) => x || "—"); const id = k.join("\u0001"); const cur = m.get(id); if (cur) cur.n++; else m.set(id, { k, n: 1 }); }
  const out = [...m.values()].sort((a, b) => a.k.join(" ").localeCompare(b.k.join(" "), "ar"));
  const total: Cell[] = [tr("wp5.rpt-core.1"), ...labels.slice(1).map(() => ""), rows.length];
  return { headers: [...labels, tr("wp5.rpt-core.2")], rows: [...out.map((x) => [...x.k, x.n]), ...(out.length ? [total] : [])] };
}
export function periodBounds(from: string, to: string): { from: string | null; to: string | null; error?: string } {
  const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const f = from && ok(from) ? from : null; const t = to && ok(to) ? to : null;
  if (f && t && f > t) return { from: f, to: t, error: tr("wp5.rpt-core.3") };
  return { from: f, to: t };
}
export function overlaps(start: string | null | undefined, end: string | null | undefined, from: string | null, to: string | null) {
  if (to && start && start.slice(0, 10) > to) return false;
  if (from && end && end.slice(0, 10) < from) return false;
  return true;
}
export const periodLabel = (from: string | null, to: string | null) => (!from && !to ? tr("wp5.rpt-core.4") : tr("wp5.rpt-core.7", { v0: from ?? tr("wp5.rpt-core.5"), v1: to ?? tr("wp5.rpt-core.6") }));

export const d10 = (v: unknown) => (typeof v === "string" ? v.slice(0, 10) : "");
export const rday = (v: unknown) => {
  if (typeof v !== "string" || !v) return "";
  if (v.length <= 10) return v;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v.slice(0, 10) : new Date(d.getTime() + 3 * 3600e3).toISOString().slice(0, 10);
};
export const inPeriod = (v: unknown, p: P) => { const d = rday(v); if (!d) return !p.from && !p.to; return (!p.from || d >= p.from) && (!p.to || d <= p.to); };
export const lbl = (m: Record<string, string>, v: unknown) => (v == null || v === "" ? "" : m[String(v)] ?? String(v));
export const timeRiyadh = (v: unknown) => (typeof v === "string" && v ? new Date(v).toLocaleTimeString(localeOf(getLang()), { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }) : "");

export async function all(build: (from: number, to: number) => Res, cap = 20000) {
  const out: Row[] = [];
  for (let i = 0; i < cap; i += 1000) {
    const { data, error } = await build(i, i + 999);
    if (error) throw error;
    const rows = (data ?? []) as Row[]; out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}
export async function allRpc(call: (limit: number, offset: number) => Res, size = 100, cap = 5000) {
  const out: Row[] = [];
  for (let o = 0; o < cap; o += size) {
    const { data, error } = await call(size, o);
    if (error) throw error;
    const rows = (Array.isArray(data) ? data : ((data as { rows?: Row[] } | null)?.rows ?? [])) as Row[]; out.push(...rows);
    if (rows.length < size) break;
  }
  return out;
}
/** يطبّق الفترة على عمود تاريخ/وقت (اليوم الأخير شامل، بتوقيت الرياض). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function within(q: any, col: string, p: P, ts = true) {
  let r = q;
  if (p.from) r = r.gte(col, ts ? `${p.from}T00:00:00+03:00` : p.from);
  if (p.to) r = r.lte(col, ts ? `${p.to}T23:59:59.999+03:00` : p.to);
  return r;
}
