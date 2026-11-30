/** كتالوج التقارير المالية: منقول من web student-finance/reports.tsx (تعريفات التقارير نفسها؛ كلها محسوبة من خطوط sf_*). *//** كتالوج التقارير المالية: منقول من web student-finance/reports.tsx (تعريفات التقارير نفسها؛ كلها محسوبة من خطوط sf_*). */
import React, { useMemo, useState } from "react";
import { FileBarChart } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { SSearch, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { sfReportSource, type Row } from "../../../api/staff-finance";
import { KIND_LABEL, METHOD_LABEL, TERM_LABEL, TRANSPORT_LABEL, money, num, yearLabel } from "./sfLabels";
import { Callout, Facts } from "./ui";
import { useExport } from "../../../components/staff/useExport";
import { useStudentSearch } from "./StudentFinanceViews";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
type Cell = string | number;
type Src = "ob" | "col" | "disc" | "tr" | "bus" | "adj" | "rcpt" | "pend";/** One report line; the standard fields drive the shared filters, cells are what is shown/exported. */
/** One report line; the standard fields drive the shared filters, cells are what is shown/exported. */
type O<T> = T | undefined;
type Rec = { sid?: O<string>; name?: O<string>; grade?: O<string>; stage?: O<string>; term?: O<number>; kind?: O<string>; date?: O<string>; method?: O<string>; actor?: O<string>; pay?: O<string>; amount: number; cells: Cell[] };
type Rep = { key: string; group: string; title: string; src: Src; headers: string[]; build: (d: Row[]) => Rec[]; total?: string };

const RPC: Record<Src, string> = { ob: "sf_obligation_lines", col: "sf_collection_lines", disc: "sf_discount_list", tr: "sf_transport_accounts", bus: "sf_bus_occupancy", adj: "sf_adjustments", rcpt: "sf_receipts", pend: "sf_pending_creation" };
const B = (r: Row) => (r["balance"] ?? {}) as Row;
const cls = (r: Row) => (r["cls"] ?? {}) as Row;
const yr = (v: unknown) => (v ? yearLabel(v) : "—");
const payState = (r: Row) => { const b = B(r); if (r["status"] === "exempt" || r["exempt"]) return tx("fin.806"); if (num(b["credit"]) > 0) return tx("fin.807"); if (num(b["net"]) === 0) return tx("fin.806"); if (num(b["remaining"]) <= 0) return tx("fin.808"); if (num(b["recorded"]) > 0) return tx("fin.809"); return tx("fin.810"); };
const live = (d: Row[]) => d.filter((r) => r["status"] !== "void");
const base = (r: Row): Omit<Rec, "amount" | "cells"> => ({ sid: String(r["student_id"] ?? ""), name: String(r["name"] ?? ""), grade: String(cls(r)["grade"] ?? ""), stage: String(cls(r)["stage"] ?? ""), term: num(r["term"]) || undefined, kind: r["kind"] ? String(r["kind"]) : r["fee_kind"] ? String(r["fee_kind"]) : undefined });

const OB_H = () => [tx("fin.595"), tx("fin.768"), tx("fin.811"), tx("fin.812"), tx("fin.240"), tx("fin.813"), tx("fin.814"), tx("fin.815"), tx("fin.599"), tx("fin.539"), tx("fin.391")];
const obRec = (r: Row): Rec => { const b = B(r); return { ...base(r), pay: payState(r), amount: num(b["remaining"]), cells: [String(r["name"]), [cls(r)["grade"], cls(r)["section"]].filter(Boolean).join(" / "), yr(r["year"]), TERM_LABEL(num(r["term"])), KIND_LABEL[String(r["kind"])] ?? "", money(b["gross"]), money(b["discount"]), money(b["net"]), money(b["recorded"]), money(b["remaining"]), payState(r)] }; };
const obs = (f: (r: Row) => boolean) => (d: Row[]) => live(d).filter(f).map(obRec);/** per-student totals from obligation lines (one row per student) */
/** per-student totals from obligation lines (one row per student) */
const perStudent = (d: Row[], f: (t: { rem: number; credit: number; rec: number; net: number; exempt: boolean; overdue: boolean; prev: number; r: Row }) => boolean): Rec[] => {
  const m = new Map<string, { rem: number; credit: number; rec: number; net: number; exempt: boolean; overdue: boolean; prev: number; r: Row }>();
  for (const r of live(d)) { const k = String(r["student_id"]); const t = m.get(k) ?? { rem: 0, credit: 0, rec: 0, net: 0, exempt: false, overdue: false, prev: 0, r }; const b = B(r); t.rem += num(b["remaining"]); t.credit += num(b["credit"]); t.rec += num(b["recorded"]); t.net += num(b["net"]); t.exempt ||= r["status"] === "exempt"; t.overdue ||= !!r["overdue"]; if (r["previous"]) t.prev += num(b["remaining"]); m.set(k, t); }
  return [...m.values()].filter(f).map((t) => ({ ...base(t.r), kind: undefined, term: undefined, amount: t.rem, cells: [String(t.r["name"]), [cls(t.r)["grade"], cls(t.r)["section"]].filter(Boolean).join(" / "), t.r["placed"] ? tx("fin.816") : tx("fin.817"), money(t.net), money(t.rec), money(t.rem), money(t.prev), money(t.credit)] }));
};
const ST_H = () => [tx("fin.595"), tx("fin.768"), tx("fin.818"), tx("fin.815"), tx("fin.599"), tx("fin.539"), tx("fin.819"), tx("fin.807")];/** grouped totals (no student rows) */
/** grouped totals (no student rows) */
const grouped = (label: string, key: (r: Row) => string, val: (r: Row) => number) => (d: Row[]): Rec[] => {
  const m = new Map<string, { n: number; v: number }>(); for (const r of d) { const k = key(r) || "—"; const t = m.get(k) ?? { n: 0, v: 0 }; t.n++; t.v += val(r); m.set(k, t); }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, t]) => ({ amount: t.v, cells: [k, t.n, money(t.v)] })).map((x) => ({ ...x, name: label }));
};
const G_H = (l: string) => [l, tx("fin.820"), tx("fin.26")];
const COL_H = () => [tx("fin.20"), tx("fin.821"), tx("fin.595"), tx("fin.768"), tx("fin.513"), tx("fin.822"), tx("fin.823"), tx("fin.824"), tx("fin.26")];
const okCol = (d: Row[]) => d.filter((r) => r["status"] !== "reversed");
const colRec = (r: Row): Rec => ({ ...base(r), date: String(r["paid_at"]), method: String(r["method"]), actor: String(r["actor"]), amount: num(r["amount"]), cells: [String(r["paid_at"]), String(r["receipt"] ?? "—"), String(r["name"]), [cls(r)["grade"], cls(r)["section"]].filter(Boolean).join(" / "), `${KIND_LABEL[String(r["kind"])] ?? ""} — ${TERM_LABEL(num(r["term"]))}`, `${yr(r["year"])}${r["previous"] ? tx("fin.825") : ""}`, METHOD_LABEL[String(r["method"])] ?? String(r["method"]), String(r["actor"] || "—"), money(r["amount"])] });
const DISC_H = () => [tx("fin.595"), tx("fin.768"), tx("fin.811"), tx("fin.812"), tx("fin.814"), tx("fin.826"), tx("fin.514"), tx("fin.827"), tx("fin.391")];
const discRec = (r: Row): Rec => ({ ...base(r), amount: num(r["amount"]), cells: [String(r["name"]), String(cls(r)["grade"] ?? ""), yr(r["year"]), TERM_LABEL(num(r["term"])), String(r["discount"]), KIND_LABEL[String(r["fee_kind"])] ?? "", money(r["amount"]), r["automatic"] ? tx("fin.715") : tx("fin.828"), r["active"] ? tx("fin.642") : r["manual_override"] ? tx("fin.829") : tx("fin.830")] });
const TR_H = () => [tx("fin.595"), tx("fin.768"), tx("fin.831"), tx("fin.812"), tx("fin.832"), tx("fin.813"), tx("fin.814"), tx("fin.599"), tx("fin.539"), tx("fin.391")];
const trRec = (r: Row): Rec => { const b = B(r); return { ...base(r), kind: "transport", amount: num(b["remaining"]), cells: [String(r["name"]), String(cls(r)["grade"] ?? ""), String(r["bus"] ?? "—"), TERM_LABEL(num(r["term"])), r["active"] ? TRANSPORT_LABEL[String(r["transport_type"])] ?? "—" : tx("fin.833"), money(b["gross"]), money(b["discount"]), money(b["recorded"]), money(b["remaining"]), `${r["exempt"] ? tx("fin.806") : payState(r)}${r["overdue"] ? tx("fin.834") : ""}`] }; };
const ADJ_H = () => [tx("fin.835"), tx("fin.20"), tx("fin.595"), tx("fin.240"), tx("fin.836"), tx("fin.837"), tx("fin.838"), tx("fin.66")];
const ADJ: Record<string, string> = { get reprice() { return tx("fin.839"); }, get discount_edit() { return tx("fin.718"); }, get discount_remove() { return tx("fin.840"); }, get exception_clear() { return tx("fin.841"); }, get transport_edit() { return tx("fin.842"); }, get transport_exempt() { return tx("fin.843"); }, get transport_cancel() { return tx("fin.844"); }, get collection_reverse() { return tx("fin.845"); }, get credit_apply() { return tx("fin.846"); }, get credit_refund() { return tx("fin.847"); }, get carry_apply() { return tx("fin.848"); } };
const adj = (f: (r: Row) => boolean) => (d: Row[]): Rec[] => d.filter(f).map((r) => ({ ...base(r), date: String(r["created_at"]).slice(0, 10), actor: String(r["actor"]), amount: r["action"] === "credit_apply" || r["action"] === "credit_refund" ? num(r["new"]) : 0, cells: [String(r["number"]), String(r["created_at"]).slice(0, 10), String(r["name"] ?? "—"), ADJ[String(r["action"])] ?? String(r["action"]), r["old"] == null ? "—" : money(r["old"]), r["new"] == null ? "—" : money(r["new"]), String(r["actor"] || "—"), String(r["reason"] ?? "—")] }));
const RC_H = () => [tx("fin.821"), tx("fin.849"), tx("fin.595"), tx("fin.850"), tx("fin.851"), tx("fin.117"), tx("fin.376"), tx("fin.391")];
// totals use the part of each receipt belonging to the selected year (server year_amount), so a two-year receipt is never counted twice
const rc = (f: (r: Row) => boolean) => (d: Row[]): Rec[] => d.filter(f).map((r) => { const s = (r["snapshot"] ?? {}) as Row; return { sid: String(r["student_id"] ?? s["student"]?.id ?? ""), name: String(s["student"]?.name ?? ""), date: String(s["paid_at"]), method: String(s["method"]), actor: String(s["actor"] ?? ""), amount: r["status"] === "cancelled" ? 0 : num(r["year_amount"] ?? s["amount"]), cells: [String(r["number"]), String(s["paid_at"]), String(s["student"]?.name ?? ""), money(s["amount"]), money(r["status"] === "cancelled" ? 0 : r["year_amount"] ?? s["amount"]), METHOD_LABEL[String(s["method"])] ?? "", String(s["ref"] || "—"), r["status"] === "cancelled" ? tx("fin.830") : tx("fin.852")] }; });

const T = "tuition", TR = "transport";
export const REPORTS: Rep[] = [
  // 1 fees & obligations
  { key: "fees_tuition", get group() { return tx("fin.853"); }, get title() { return tx("fin.854"); }, src: "ob", get headers() { return OB_H(); }, build: obs((r) => !r["previous"] && r["kind"] === T) },
  { key: "fees_transport", get group() { return tx("fin.853"); }, get title() { return tx("fin.855"); }, src: "ob", get headers() { return OB_H(); }, build: obs((r) => !r["previous"] && r["kind"] === TR) },
  { key: "fees_net", get group() { return tx("fin.853"); }, get title() { return tx("fin.856"); }, src: "ob", get headers() { return OB_H(); }, build: obs((r) => !r["previous"]) },
  { key: "dues", get group() { return tx("fin.853"); }, get title() { return tx("fin.857"); }, src: "ob", get headers() { return OB_H(); }, build: obs((r) => num(B(r)["remaining"]) > 0) },
  { key: "overdue", get group() { return tx("fin.853"); }, get title() { return tx("fin.858"); }, src: "ob", get headers() { return [...OB_H(), tx("fin.859")]; }, build: (d) => live(d).filter((r) => r["overdue"]).map((r) => { const x = obRec(r); x.cells.push(num(r["days_late"])); return x; }) },
  { key: "dues_stage", get group() { return tx("fin.853"); }, get title() { return tx("fin.860"); }, src: "ob", get headers() { return G_H(tx("fin.663")); }, build: (d) => grouped("", (r) => String(cls(r)["stage"] ?? ""), (r) => num(B(r)["remaining"]))(live(d)) },
  { key: "dues_grade", get group() { return tx("fin.853"); }, get title() { return tx("fin.861"); }, src: "ob", get headers() { return G_H(tx("fin.768")); }, build: (d) => grouped("", (r) => String(cls(r)["grade"] ?? ""), (r) => num(B(r)["remaining"]))(live(d)) },
  { key: "dues_term", get group() { return tx("fin.853"); }, get title() { return tx("fin.862"); }, src: "ob", get headers() { return G_H(tx("fin.812")); }, build: (d) => grouped("", (r) => `${yr(r["year"])} — ${TERM_LABEL(num(r["term"]))}`, (r) => num(B(r)["remaining"]))(live(d)) },
  { key: "pending", get group() { return tx("fin.853"); }, get title() { return tx("fin.779"); }, src: "pend", get headers() { return [tx("fin.595"), tx("fin.768"), tx("fin.863"), tx("fin.66")]; }, build: (d) => d.map((r) => ({ sid: String(r["student_id"]), name: String(r["name"]), amount: 0, cells: [String(r["name"]), String(r["grade"] ?? ""), String(r["section"] ?? ""), r["reason"] === "no_price" ? tx("fin.759") : String(r["reason"] ?? "")] })) },
  { key: "no_due", get group() { return tx("fin.853"); }, get title() { return tx("fin.864"); }, src: "ob", get headers() { return OB_H(); }, build: obs((r) => r["status"] === "pending" && !r["due_date"] && num(B(r)["remaining"]) > 0) },
  // 2 collections
  { key: "col_all", get group() { return tx("fin.865"); }, get title() { return tx("fin.866"); }, src: "col", get headers() { return COL_H(); }, build: (d) => okCol(d).map(colRec) },
  { key: "col_day", get group() { return tx("fin.865"); }, get title() { return tx("fin.867"); }, src: "col", get headers() { return G_H(tx("fin.868")); }, build: (d) => grouped("", (r) => String(r["paid_at"]), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_month", get group() { return tx("fin.865"); }, get title() { return tx("fin.869"); }, src: "col", get headers() { return G_H(tx("fin.531")); }, build: (d) => grouped("", (r) => String(r["paid_at"]).slice(0, 7), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_year", get group() { return tx("fin.865"); }, get title() { return tx("fin.870"); }, src: "col", get headers() { return G_H(tx("fin.811")); }, build: (d) => grouped("", (r) => yr(r["year"]), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_stage", get group() { return tx("fin.865"); }, get title() { return tx("fin.871"); }, src: "col", get headers() { return G_H(tx("fin.663")); }, build: (d) => grouped("", (r) => String(cls(r)["stage"] ?? ""), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_grade", get group() { return tx("fin.865"); }, get title() { return tx("fin.872"); }, src: "col", get headers() { return G_H(tx("fin.768")); }, build: (d) => grouped("", (r) => String(cls(r)["grade"] ?? ""), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_term", get group() { return tx("fin.865"); }, get title() { return tx("fin.873"); }, src: "col", get headers() { return G_H(tx("fin.812")); }, build: (d) => grouped("", (r) => TERM_LABEL(num(r["term"])), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_kind", get group() { return tx("fin.865"); }, get title() { return tx("fin.874"); }, src: "col", get headers() { return G_H(tx("fin.240")); }, build: (d) => grouped("", (r) => KIND_LABEL[String(r["kind"])] ?? "", (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_method", get group() { return tx("fin.865"); }, get title() { return tx("fin.875"); }, src: "col", get headers() { return G_H(tx("fin.117")); }, build: (d) => grouped("", (r) => METHOD_LABEL[String(r["method"])] ?? "", (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_actor", get group() { return tx("fin.865"); }, get title() { return tx("fin.876"); }, src: "col", get headers() { return G_H(tx("fin.824")); }, build: (d) => grouped("", (r) => String(r["actor"] ?? ""), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_cur", get group() { return tx("fin.865"); }, get title() { return tx("fin.877"); }, src: "col", get headers() { return COL_H(); }, build: (d) => okCol(d).filter((r) => !r["previous"]).map(colRec) },
  { key: "col_prev", get group() { return tx("fin.865"); }, get title() { return tx("fin.878"); }, src: "col", get headers() { return COL_H(); }, build: (d) => okCol(d).filter((r) => r["previous"]).map(colRec) },
  // 3 student states
  { key: "st_paid", get group() { return tx("fin.879"); }, get title() { return tx("fin.880"); }, src: "ob", get headers() { return ST_H(); }, build: (d) => perStudent(d, (t) => t.net > 0 && t.rem <= 0) },
  { key: "st_partial", get group() { return tx("fin.879"); }, get title() { return tx("fin.881"); }, src: "ob", get headers() { return ST_H(); }, build: (d) => perStudent(d, (t) => t.rec > 0 && t.rem > 0) },
  { key: "st_unpaid", get group() { return tx("fin.879"); }, get title() { return tx("fin.882"); }, src: "ob", get headers() { return ST_H(); }, build: (d) => perStudent(d, (t) => t.rec <= 0 && t.rem > 0) },
  { key: "st_exempt", get group() { return tx("fin.879"); }, get title() { return tx("fin.883"); }, src: "ob", get headers() { return ST_H(); }, build: (d) => perStudent(d, (t) => t.exempt) },
  { key: "st_overdue", get group() { return tx("fin.879"); }, get title() { return tx("fin.884"); }, src: "ob", get headers() { return ST_H(); }, build: (d) => perStudent(d, (t) => t.overdue) },
  { key: "st_prev", get group() { return tx("fin.879"); }, get title() { return tx("fin.885"); }, src: "ob", get headers() { return ST_H(); }, build: (d) => perStudent(d, (t) => t.prev > 0) },
  { key: "st_credit", get group() { return tx("fin.879"); }, get title() { return tx("fin.886"); }, src: "ob", get headers() { return ST_H(); }, build: (d) => perStudent(d, (t) => t.credit > 0) },
  { key: "st_left", get group() { return tx("fin.879"); }, get title() { return tx("fin.887"); }, src: "ob", get headers() { return ST_H(); }, build: (d) => perStudent(d, (t) => !t.r["placed"] && t.rem > 0) },
  // 4 discounts
  { key: "d_all", get group() { return tx("fin.658"); }, get title() { return tx("fin.888"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => r["active"]).map(discRec) },
  { key: "d_tuition", get group() { return tx("fin.658"); }, get title() { return tx("fin.889"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => r["active"] && r["fee_kind"] === T).map(discRec) },
  { key: "d_transport", get group() { return tx("fin.658"); }, get title() { return tx("fin.890"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => r["active"] && r["fee_kind"] === TR).map(discRec) },
  { key: "d_sibling", get group() { return tx("fin.658"); }, get title() { return tx("fin.712"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => r["active"] && r["sibling"]).map(discRec) },
  { key: "d_auto", get group() { return tx("fin.658"); }, get title() { return tx("fin.891"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => r["active"] && r["automatic"]).map(discRec) },
  { key: "d_manual", get group() { return tx("fin.658"); }, get title() { return tx("fin.892"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => r["active"] && !r["automatic"]).map(discRec) },
  { key: "d_edited", get group() { return tx("fin.658"); }, get title() { return tx("fin.893"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => r["edited"]).map(discRec) },
  { key: "d_off", get group() { return tx("fin.658"); }, get title() { return tx("fin.894"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => !r["active"]).map(discRec) },
  { key: "d_exc", get group() { return tx("fin.658"); }, get title() { return tx("fin.895"); }, src: "disc", get headers() { return DISC_H(); }, build: (d) => d.filter((r) => r["manual_override"]).map(discRec) },
  // 5 transport
  { key: "t_subs", get group() { return tx("fin.896"); }, get title() { return tx("fin.897"); }, src: "tr", get headers() { return TR_H(); }, build: (d) => d.filter((r) => r["active"]).map(trRec) },
  { key: "t_type", get group() { return tx("fin.896"); }, get title() { return tx("fin.898"); }, src: "tr", get headers() { return G_H(tx("fin.832")); }, build: (d) => grouped("", (r) => TRANSPORT_LABEL[String(r["transport_type"])] ?? "", (r) => num(B(r)["net"]))(d.filter((r) => r["active"])) },
  { key: "t_fees", get group() { return tx("fin.896"); }, get title() { return tx("fin.899"); }, src: "tr", get headers() { return TR_H(); }, build: (d) => d.map(trRec) },
  { key: "t_late", get group() { return tx("fin.896"); }, get title() { return tx("fin.900"); }, src: "tr", get headers() { return TR_H(); }, build: (d) => d.filter((r) => r["overdue"]).map(trRec) },
  { key: "t_exempt", get group() { return tx("fin.896"); }, get title() { return tx("fin.901"); }, src: "tr", get headers() { return TR_H(); }, build: (d) => d.filter((r) => r["exempt"]).map(trRec) },
  { key: "t_bus", get group() { return tx("fin.896"); }, get title() { return tx("fin.902"); }, src: "bus", get headers() { return [tx("fin.831"), tx("fin.903"), tx("fin.904"), tx("fin.905"), tx("fin.906"), tx("fin.907"), tx("fin.908"), tx("fin.909"), tx("fin.910")]; }, build: (d) => d.map((b) => ({ amount: 0, cells: [String(b["code"]), num(b["capacity"]), num(b["students"]), num(b["round_trip"]), num(b["outbound"]), num(b["return"]), num(b["free_out"]), num(b["free_ret"]), `${num(b["occupancy"])}%`] })) },
  { key: "t_roster", get group() { return tx("fin.896"); }, get title() { return tx("fin.911"); }, src: "tr", get headers() { return TR_H(); }, build: (d) => d.filter((r) => r["active"]).sort((a, b) => String(a["bus"]).localeCompare(String(b["bus"]))).map(trRec) },
  // 6 previous balances
  { key: "p_debit", get group() { return tx("fin.912"); }, get title() { return tx("fin.913"); }, src: "ob", get headers() { return OB_H(); }, build: obs((r) => !!r["previous"] && num(B(r)["remaining"]) > 0) },
  { key: "p_credit", get group() { return tx("fin.912"); }, get title() { return tx("fin.914"); }, src: "ob", get headers() { return [...OB_H(), tx("fin.601")]; }, build: (d) => live(d).filter((r) => num(B(r)["credit"]) > 0).map((r) => { const x = obRec(r); x.amount = num(B(r)["credit"]); x.cells.push(money(B(r)["credit"])); return x; }) },
  { key: "p_carried", get group() { return tx("fin.912"); }, get title() { return tx("fin.915"); }, src: "ob", get headers() { return OB_H(); }, build: obs((r) => !!r["previous"] && !!r["carried"]) },
  { key: "p_not", get group() { return tx("fin.912"); }, get title() { return tx("fin.916"); }, src: "ob", get headers() { return OB_H(); }, build: obs((r) => !!r["previous"] && !r["carried"]) },
  { key: "p_year", get group() { return tx("fin.912"); }, get title() { return tx("fin.917"); }, src: "ob", get headers() { return G_H(tx("fin.918")); }, build: (d) => grouped("", (r) => yr(r["year"]), (r) => num(B(r)["remaining"]))(live(d).filter((r) => r["previous"])) },
  { key: "p_col", get group() { return tx("fin.912"); }, get title() { return tx("fin.919"); }, src: "col", get headers() { return COL_H(); }, build: (d) => okCol(d).filter((r) => r["previous"]).map(colRec) },
  { key: "p_use", get group() { return tx("fin.912"); }, get title() { return tx("fin.920"); }, src: "adj", get headers() { return ADJ_H(); }, build: adj((r) => r["action"] === "credit_apply") },
  { key: "p_ref", get group() { return tx("fin.912"); }, get title() { return tx("fin.921"); }, src: "adj", get headers() { return ADJ_H(); }, build: adj((r) => r["action"] === "credit_refund") },
  // 7 documents & control
  { key: "r_all", get group() { return tx("fin.922"); }, get title() { return tx("fin.923"); }, src: "rcpt", get headers() { return RC_H(); }, build: rc(() => true) },
  { key: "r_off", get group() { return tx("fin.922"); }, get title() { return tx("fin.924"); }, src: "rcpt", get headers() { return RC_H(); }, build: rc((r) => r["status"] === "cancelled") },
  { key: "c_rev", get group() { return tx("fin.922"); }, get title() { return tx("fin.925"); }, src: "adj", get headers() { return ADJ_H(); }, build: adj((r) => r["action"] === "collection_reverse") },
  { key: "c_fee", get group() { return tx("fin.922"); }, get title() { return tx("fin.926"); }, src: "adj", get headers() { return ADJ_H(); }, build: adj((r) => r["action"] === "reprice") },
  { key: "c_tr", get group() { return tx("fin.922"); }, get title() { return tx("fin.927"); }, src: "adj", get headers() { return ADJ_H(); }, build: adj((r) => r["action"] === "transport_edit" || r["action"] === "transport_exempt") },
  { key: "c_trc", get group() { return tx("fin.922"); }, get title() { return tx("fin.928"); }, src: "adj", get headers() { return ADJ_H(); }, build: adj((r) => r["action"] === "transport_cancel") },
  { key: "c_adj", get group() { return tx("fin.922"); }, get title() { return tx("fin.929"); }, src: "adj", get headers() { return ADJ_H(); }, build: adj(() => true) },
];
const groups = () => [...new Set(REPORTS.map((r) => r.group))];

const gk = (r: Rec) => [r.stage, r.grade].filter(Boolean).join(" — ");

export const ReportsCatalog: React.FC<{ school: string; year: string; openStudent: (id: string) => void; canExport: boolean }> = ({ school, year, openStudent, canExport }) => { const thm = useTheme();
  const [q, setQ] = useState(""); const [open, setOpen] = useState<Rep | null>(null);
  if (open) return <ReportView rep={open} school={school} year={year} openStudent={openStudent} canExport={canExport} back={() => setOpen(null)} />;
  const list = REPORTS.filter((r) => !q || r.title.includes(q) || r.group.includes(q));
  return (
    <>
      <SSection title={tx("fin.930")} />
      <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.931", { length: REPORTS.length, length2: groups().length })}</AppText>
      <SSearch value={q} onChange={setQ} placeholder={tx("fin.932")} label={tx("fin.370")} />
      {groups().map((g) => { const items = list.filter((r) => r.group === g); return items.length ? (
        <React.Fragment key={g}><SSection title={g} />{items.map((r) => <StaffRow key={r.key} icon={FileBarChart} tone="mint" title={r.title} onPress={() => setOpen(r)} />)}</React.Fragment>) : null; })}
      {!list.length ? <AppText color={thm.x.subtitle}>{tx("fin.805")}</AppText> : null}
    </>
  );
};

export const ReportView: React.FC<{ rep: Rep; school: string; year: string; openStudent: (id: string) => void; canExport?: boolean; back: () => void }> = ({ rep, school, year, openStudent, canExport = true, back }) => { const thm = useTheme();
  const [term, setTerm] = useState("1");
  const args: Record<string, unknown> = rep.src === "rcpt" ? { _school: school, _q: null, _from: null, _to: null, _method: null, _year: year || null } : rep.src === "bus" ? { _school: school, _year: year, _term: Number(term) } : { _school: school, _year: year || null };
  const d = useLoad(() => sfReportSource(RPC[rep.src], args), [rep.key, school, year, term]);
  const match = useStudentSearch(school);
  const [f, setF] = useState({ s: "", stage: "", grade: "", term: "", kind: "", pay: "", method: "", actor: "", from: "", to: "" });
  const [limit, setLimit] = useState(40);
  const { node } = useRunner();
  const { exportTable, node: exportNode } = useExport();
  const recs = useMemo(() => rep.build(d.data ?? []), [rep, d.data]);
  const rows = recs.filter((r) => (!f.s || (r.sid ? match(f.s, r.sid, r.name, ...r.cells) : r.cells.join(" ").includes(f.s))) && (!f.stage || r.stage === f.stage) && (!f.grade || gk(r) === f.grade) && (!f.term || String(r.term) === f.term) && (!f.kind || r.kind === f.kind) && (!f.pay || r.pay === f.pay)
    && (!f.method || r.method === f.method) && (!f.actor || r.actor === f.actor) && (!f.from || (r.date ?? "") >= f.from) && (!f.to || (r.date ?? "9") <= f.to));
  const opts = (k: keyof Rec) => [...new Set(recs.map((r) => r[k]).filter(Boolean).map(String))].sort();
  const sel = (k: keyof typeof f, label: string, o: [string, string][]) => o.length > 1 ? <SelectField key={k} label={label} value={f[k]} onChange={(v) => setF({ ...f, [k]: v, ...(k === "stage" ? { grade: "" } : {}) })} options={[{ value: "", label: tx("fin.933", { label }) }, ...o.map(([value, label]) => ({ value, label }))]} /> : null;
  const total = rows.reduce((a, r) => a + r.amount, 0);
  return (
    <>
      {node}{exportNode}
      <SSection title={rep.title} />
      <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{rep.group}</AppText>
      <StaffActions><Button title={tx("fin.934")} variant="ghost" onPress={back} />{canExport ? <Button title={tx("fin.935")} variant="secondary" disabled={!rows.length} onPress={() => void exportTable(rep.title, rep.headers, rows.map((r) => r.cells))} /> : null}</StaffActions>
      <SSearch value={f.s} onChange={(v) => { setF({ ...f, s: v }); setLimit(40); }} placeholder={tx("fin.370")} label={tx("fin.370")} />
      {rep.src === "bus" ? <SelectField label={tx("fin.812")} value={term} onChange={setTerm} options={[{ value: "1", label: tx("fin.684") }, { value: "2", label: tx("fin.685") }]} /> : null}
      {sel("stage", tx("fin.663"), opts("stage").map((x) => [x, x]))}
      {sel("grade", tx("fin.768"), [...new Set(recs.filter((r) => r.grade && (!f.stage || r.stage === f.stage)).map(gk))].sort().map((x) => [x, x]))}
      {sel("term", tx("fin.812"), opts("term").map((x) => [x, TERM_LABEL(Number(x))]))}
      {sel("kind", tx("fin.826"), opts("kind").map((x) => [x, KIND_LABEL[x] ?? x]))}
      {sel("pay", tx("fin.936"), opts("pay").map((x) => [x, x]))}
      {sel("method", tx("fin.823"), opts("method").map((x) => [x, METHOD_LABEL[x] ?? x]))}
      {sel("actor", tx("fin.824"), opts("actor").map((x) => [x, x]))}
      {recs.some((r) => r.date) ? <><DateField label={tx("fin.371")} value={f.from} onChange={(v) => setF({ ...f, from: v })} /><DateField label={tx("fin.372")} value={f.to} onChange={(v) => setF({ ...f, to: v })} /></> : null}
      <Facts items={[[tx("fin.937"), `\u2066${rows.length}\u2069`], ...(total ? [[tx("fin.392"), money(total)] as [string, string]] : [])]} />
      <StaffList loading={d.loading} error={d.error} rows={rows.slice(0, limit)} emptyTitle={tx("fin.938")} onRetry={d.reload} render={(r: Rec, i: number) => (
        <StaffRow key={i} icon={FileBarChart} tone="muted" title={String(r.cells[0] ?? "")} {...(r.sid ? { onPress: () => openStudent(r.sid!) } : {})} lines={rep.headers.slice(1).map((h, j) => `${h}: ${r.cells[j + 1] ?? "—"}`)} />
      )} />
      {rows.length > limit ? <StaffActions><Button title={tx("fin.939")} variant="secondary" onPress={() => setLimit(limit + 40)} /></StaffActions> : null}
    </>
  );
};
