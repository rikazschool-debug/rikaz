/** كتالوج التقارير المالية: منقول من web student-finance/reports.tsx (تعريفات التقارير نفسها؛ كلها محسوبة من خطوط sf_*). */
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

type Cell = string | number;
type Src = "ob" | "col" | "disc" | "tr" | "bus" | "adj" | "rcpt" | "pend";
/** One report line; the standard fields drive the shared filters, cells are what is shown/exported. */
type O<T> = T | undefined;
type Rec = { sid?: O<string>; name?: O<string>; grade?: O<string>; stage?: O<string>; term?: O<number>; kind?: O<string>; date?: O<string>; method?: O<string>; actor?: O<string>; pay?: O<string>; amount: number; cells: Cell[] };
type Rep = { key: string; group: string; title: string; src: Src; headers: string[]; build: (d: Row[]) => Rec[]; total?: string };

const RPC: Record<Src, string> = { ob: "sf_obligation_lines", col: "sf_collection_lines", disc: "sf_discount_list", tr: "sf_transport_accounts", bus: "sf_bus_occupancy", adj: "sf_adjustments", rcpt: "sf_receipts", pend: "sf_pending_creation" };
const B = (r: Row) => (r["balance"] ?? {}) as Row;
const cls = (r: Row) => (r["cls"] ?? {}) as Row;
const yr = (v: unknown) => (v ? yearLabel(v) : "—");
const payState = (r: Row) => { const b = B(r); if (r["status"] === "exempt" || r["exempt"]) return "معفى"; if (num(b["credit"]) > 0) return "رصيد دائن"; if (num(b["net"]) === 0) return "معفى"; if (num(b["remaining"]) <= 0) return "مسدد"; if (num(b["recorded"]) > 0) return "مسدد جزئيًا"; return "غير مسدد"; };
const live = (d: Row[]) => d.filter((r) => r["status"] !== "void");
const base = (r: Row): Omit<Rec, "amount" | "cells"> => ({ sid: String(r["student_id"] ?? ""), name: String(r["name"] ?? ""), grade: String(cls(r)["grade"] ?? ""), stage: String(cls(r)["stage"] ?? ""), term: num(r["term"]) || undefined, kind: r["kind"] ? String(r["kind"]) : r["fee_kind"] ? String(r["fee_kind"]) : undefined });

const OB_H = ["الطالب", "الصف", "العام", "الفصل", "النوع", "الرسوم", "الخصم", "الصافي", "المسدد", "المتبقي", "الحالة"];
const obRec = (r: Row): Rec => { const b = B(r); return { ...base(r), pay: payState(r), amount: num(b["remaining"]), cells: [String(r["name"]), [cls(r)["grade"], cls(r)["section"]].filter(Boolean).join(" / "), yr(r["year"]), TERM_LABEL(num(r["term"])), KIND_LABEL[String(r["kind"])] ?? "", money(b["gross"]), money(b["discount"]), money(b["net"]), money(b["recorded"]), money(b["remaining"]), payState(r)] }; };
const obs = (f: (r: Row) => boolean) => (d: Row[]) => live(d).filter(f).map(obRec);
/** per-student totals from obligation lines (one row per student) */
const perStudent = (d: Row[], f: (t: { rem: number; credit: number; rec: number; net: number; exempt: boolean; overdue: boolean; prev: number; r: Row }) => boolean): Rec[] => {
  const m = new Map<string, { rem: number; credit: number; rec: number; net: number; exempt: boolean; overdue: boolean; prev: number; r: Row }>();
  for (const r of live(d)) { const k = String(r["student_id"]); const t = m.get(k) ?? { rem: 0, credit: 0, rec: 0, net: 0, exempt: false, overdue: false, prev: 0, r }; const b = B(r); t.rem += num(b["remaining"]); t.credit += num(b["credit"]); t.rec += num(b["recorded"]); t.net += num(b["net"]); t.exempt ||= r["status"] === "exempt"; t.overdue ||= !!r["overdue"]; if (r["previous"]) t.prev += num(b["remaining"]); m.set(k, t); }
  return [...m.values()].filter(f).map((t) => ({ ...base(t.r), kind: undefined, term: undefined, amount: t.rem, cells: [String(t.r["name"]), [cls(t.r)["grade"], cls(t.r)["section"]].filter(Boolean).join(" / "), t.r["placed"] ? "مسكّن" : "غير مسكّن", money(t.net), money(t.rec), money(t.rem), money(t.prev), money(t.credit)] }));
};
const ST_H = ["الطالب", "الصف", "التسكين", "الصافي", "المسدد", "المتبقي", "منه أرصدة سابقة", "رصيد دائن"];
/** grouped totals (no student rows) */
const grouped = (label: string, key: (r: Row) => string, val: (r: Row) => number) => (d: Row[]): Rec[] => {
  const m = new Map<string, { n: number; v: number }>(); for (const r of d) { const k = key(r) || "—"; const t = m.get(k) ?? { n: 0, v: 0 }; t.n++; t.v += val(r); m.set(k, t); }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, t]) => ({ amount: t.v, cells: [k, t.n, money(t.v)] })).map((x) => ({ ...x, name: label }));
};
const G_H = (l: string) => [l, "العدد", "المبلغ"];
const COL_H = ["التاريخ", "رقم السند", "الطالب", "الصف", "البند", "عام المستحق", "طريقة السداد", "الموظف", "المبلغ"];
const okCol = (d: Row[]) => d.filter((r) => r["status"] !== "reversed");
const colRec = (r: Row): Rec => ({ ...base(r), date: String(r["paid_at"]), method: String(r["method"]), actor: String(r["actor"]), amount: num(r["amount"]), cells: [String(r["paid_at"]), String(r["receipt"] ?? "—"), String(r["name"]), [cls(r)["grade"], cls(r)["section"]].filter(Boolean).join(" / "), `${KIND_LABEL[String(r["kind"])] ?? ""} — ${TERM_LABEL(num(r["term"]))}`, `${yr(r["year"])}${r["previous"] ? " (رصيد سابق)" : ""}`, METHOD_LABEL[String(r["method"])] ?? String(r["method"]), String(r["actor"] || "—"), money(r["amount"])] });
const DISC_H = ["الطالب", "الصف", "العام", "الفصل", "الخصم", "نوع الرسوم", "القيمة", "المصدر", "الحالة"];
const discRec = (r: Row): Rec => ({ ...base(r), amount: num(r["amount"]), cells: [String(r["name"]), String(cls(r)["grade"] ?? ""), yr(r["year"]), TERM_LABEL(num(r["term"])), String(r["discount"]), KIND_LABEL[String(r["fee_kind"])] ?? "", money(r["amount"]), r["automatic"] ? "تلقائي" : "يدوي", r["active"] ? "نشط" : r["manual_override"] ? "مستثنى" : "ملغى"] });
const TR_H = ["الطالب", "الصف", "الباص", "الفصل", "نوع الاشتراك", "الرسوم", "الخصم", "المسدد", "المتبقي", "الحالة"];
const trRec = (r: Row): Rec => { const b = B(r); return { ...base(r), kind: "transport", amount: num(b["remaining"]), cells: [String(r["name"]), String(cls(r)["grade"] ?? ""), String(r["bus"] ?? "—"), TERM_LABEL(num(r["term"])), r["active"] ? TRANSPORT_LABEL[String(r["transport_type"])] ?? "—" : "غير مشترك", money(b["gross"]), money(b["discount"]), money(b["recorded"]), money(b["remaining"]), `${r["exempt"] ? "معفى" : payState(r)}${r["overdue"] ? " · متأخر" : ""}`] }; };
const ADJ_H = ["الرقم", "التاريخ", "الطالب", "النوع", "قبل", "بعد", "المستخدم", "السبب"];
const ADJ: Record<string, string> = { reprice: "تعديل سعر الرسوم", discount_edit: "تعديل خصم", discount_remove: "إلغاء خصم", exception_clear: "إعادة تقييم خصم", transport_edit: "تعديل رسوم النقل", transport_exempt: "إعفاء من رسوم النقل", transport_cancel: "إلغاء مستحقات النقل", collection_reverse: "عكس سداد", credit_apply: "استخدام رصيد دائن", credit_refund: "استرداد رصيد دائن", carry_apply: "ترحيل أرصدة" };
const adj = (f: (r: Row) => boolean) => (d: Row[]): Rec[] => d.filter(f).map((r) => ({ ...base(r), date: String(r["created_at"]).slice(0, 10), actor: String(r["actor"]), amount: r["action"] === "credit_apply" || r["action"] === "credit_refund" ? num(r["new"]) : 0, cells: [String(r["number"]), String(r["created_at"]).slice(0, 10), String(r["name"] ?? "—"), ADJ[String(r["action"])] ?? String(r["action"]), r["old"] == null ? "—" : money(r["old"]), r["new"] == null ? "—" : money(r["new"]), String(r["actor"] || "—"), String(r["reason"] ?? "—")] }));
const RC_H = ["رقم السند", "تاريخ السداد", "الطالب", "مبلغ السند", "المخصص للعام المختار", "الطريقة", "المرجع", "الحالة"];
// totals use the part of each receipt belonging to the selected year (server year_amount), so a two-year receipt is never counted twice
const rc = (f: (r: Row) => boolean) => (d: Row[]): Rec[] => d.filter(f).map((r) => { const s = (r["snapshot"] ?? {}) as Row; return { sid: String(r["student_id"] ?? s["student"]?.id ?? ""), name: String(s["student"]?.name ?? ""), date: String(s["paid_at"]), method: String(s["method"]), actor: String(s["actor"] ?? ""), amount: r["status"] === "cancelled" ? 0 : num(r["year_amount"] ?? s["amount"]), cells: [String(r["number"]), String(s["paid_at"]), String(s["student"]?.name ?? ""), money(s["amount"]), money(r["status"] === "cancelled" ? 0 : r["year_amount"] ?? s["amount"]), METHOD_LABEL[String(s["method"])] ?? "", String(s["ref"] || "—"), r["status"] === "cancelled" ? "ملغى" : "ساري"] }; });

const T = "tuition", TR = "transport";
export const REPORTS: Rep[] = [
  // 1 fees & obligations
  { key: "fees_tuition", group: "الرسوم والمستحقات", title: "تقرير الرسوم الدراسية", src: "ob", headers: OB_H, build: obs((r) => !r["previous"] && r["kind"] === T) },
  { key: "fees_transport", group: "الرسوم والمستحقات", title: "تقرير رسوم النقل", src: "ob", headers: OB_H, build: obs((r) => !r["previous"] && r["kind"] === TR) },
  { key: "fees_net", group: "الرسوم والمستحقات", title: "صافي الرسوم بعد الخصومات", src: "ob", headers: OB_H, build: obs((r) => !r["previous"]) },
  { key: "dues", group: "الرسوم والمستحقات", title: "المستحقات المالية", src: "ob", headers: OB_H, build: obs((r) => num(B(r)["remaining"]) > 0) },
  { key: "overdue", group: "الرسوم والمستحقات", title: "المتأخرات", src: "ob", headers: [...OB_H, "أيام التأخير"], build: (d) => live(d).filter((r) => r["overdue"]).map((r) => { const x = obRec(r); x.cells.push(num(r["days_late"])); return x; }) },
  { key: "dues_stage", group: "الرسوم والمستحقات", title: "المستحقات حسب المرحلة", src: "ob", headers: G_H("المرحلة"), build: (d) => grouped("", (r) => String(cls(r)["stage"] ?? ""), (r) => num(B(r)["remaining"]))(live(d)) },
  { key: "dues_grade", group: "الرسوم والمستحقات", title: "المستحقات حسب الصف", src: "ob", headers: G_H("الصف"), build: (d) => grouped("", (r) => String(cls(r)["grade"] ?? ""), (r) => num(B(r)["remaining"]))(live(d)) },
  { key: "dues_term", group: "الرسوم والمستحقات", title: "المستحقات حسب الفصل", src: "ob", headers: G_H("الفصل"), build: (d) => grouped("", (r) => `${yr(r["year"])} — ${TERM_LABEL(num(r["term"]))}`, (r) => num(B(r)["remaining"]))(live(d)) },
  { key: "pending", group: "الرسوم والمستحقات", title: "طلاب لم تُنشأ مستحقاتهم", src: "pend", headers: ["الطالب", "الصف", "الشعبة", "السبب"], build: (d) => d.map((r) => ({ sid: String(r["student_id"]), name: String(r["name"]), amount: 0, cells: [String(r["name"]), String(r["grade"] ?? ""), String(r["section"] ?? ""), r["reason"] === "no_price" ? "لا توجد رسوم معتمدة لصفه" : String(r["reason"] ?? "")] })) },
  { key: "no_due", group: "الرسوم والمستحقات", title: "مستحقات بلا تاريخ استحقاق", src: "ob", headers: OB_H, build: obs((r) => r["status"] === "pending" && !r["due_date"] && num(B(r)["remaining"]) > 0) },
  // 2 collections
  { key: "col_all", group: "التحصيل", title: "تفاصيل التحصيل", src: "col", headers: COL_H, build: (d) => okCol(d).map(colRec) },
  { key: "col_day", group: "التحصيل", title: "التحصيل اليومي", src: "col", headers: G_H("اليوم"), build: (d) => grouped("", (r) => String(r["paid_at"]), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_month", group: "التحصيل", title: "التحصيل الشهري", src: "col", headers: G_H("الشهر"), build: (d) => grouped("", (r) => String(r["paid_at"]).slice(0, 7), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_year", group: "التحصيل", title: "التحصيل السنوي (حسب عام المستحق)", src: "col", headers: G_H("العام"), build: (d) => grouped("", (r) => yr(r["year"]), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_stage", group: "التحصيل", title: "التحصيل حسب المرحلة", src: "col", headers: G_H("المرحلة"), build: (d) => grouped("", (r) => String(cls(r)["stage"] ?? ""), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_grade", group: "التحصيل", title: "التحصيل حسب الصف", src: "col", headers: G_H("الصف"), build: (d) => grouped("", (r) => String(cls(r)["grade"] ?? ""), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_term", group: "التحصيل", title: "التحصيل حسب الفصل", src: "col", headers: G_H("الفصل"), build: (d) => grouped("", (r) => TERM_LABEL(num(r["term"])), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_kind", group: "التحصيل", title: "التحصيل حسب نوع الرسوم", src: "col", headers: G_H("النوع"), build: (d) => grouped("", (r) => KIND_LABEL[String(r["kind"])] ?? "", (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_method", group: "التحصيل", title: "التحصيل حسب طريقة السداد", src: "col", headers: G_H("الطريقة"), build: (d) => grouped("", (r) => METHOD_LABEL[String(r["method"])] ?? "", (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_actor", group: "التحصيل", title: "التحصيل حسب الموظف المسؤول", src: "col", headers: G_H("الموظف"), build: (d) => grouped("", (r) => String(r["actor"] ?? ""), (r) => num(r["amount"]))(okCol(d)) },
  { key: "col_cur", group: "التحصيل", title: "تحصيل الرسوم الحالية", src: "col", headers: COL_H, build: (d) => okCol(d).filter((r) => !r["previous"]).map(colRec) },
  { key: "col_prev", group: "التحصيل", title: "تحصيل الأرصدة السابقة", src: "col", headers: COL_H, build: (d) => okCol(d).filter((r) => r["previous"]).map(colRec) },
  // 3 student states
  { key: "st_paid", group: "حالات الطلاب", title: "الطلاب المسددون بالكامل", src: "ob", headers: ST_H, build: (d) => perStudent(d, (t) => t.net > 0 && t.rem <= 0) },
  { key: "st_partial", group: "حالات الطلاب", title: "الطلاب المسددون جزئيًا", src: "ob", headers: ST_H, build: (d) => perStudent(d, (t) => t.rec > 0 && t.rem > 0) },
  { key: "st_unpaid", group: "حالات الطلاب", title: "الطلاب غير المسددين", src: "ob", headers: ST_H, build: (d) => perStudent(d, (t) => t.rec <= 0 && t.rem > 0) },
  { key: "st_exempt", group: "حالات الطلاب", title: "الطلاب المعفيون", src: "ob", headers: ST_H, build: (d) => perStudent(d, (t) => t.exempt) },
  { key: "st_overdue", group: "حالات الطلاب", title: "الطلاب الذين لديهم متأخرات", src: "ob", headers: ST_H, build: (d) => perStudent(d, (t) => t.overdue) },
  { key: "st_prev", group: "حالات الطلاب", title: "الطلاب الذين لديهم أرصدة سابقة", src: "ob", headers: ST_H, build: (d) => perStudent(d, (t) => t.prev > 0) },
  { key: "st_credit", group: "حالات الطلاب", title: "الطلاب الذين لديهم أرصدة دائنة", src: "ob", headers: ST_H, build: (d) => perStudent(d, (t) => t.credit > 0) },
  { key: "st_left", group: "حالات الطلاب", title: "طلاب غير مسكّنين لديهم مستحقات", src: "ob", headers: ST_H, build: (d) => perStudent(d, (t) => !t.r["placed"] && t.rem > 0) },
  // 4 discounts
  { key: "d_all", group: "الخصومات", title: "الخصومات المطبقة", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => r["active"]).map(discRec) },
  { key: "d_tuition", group: "الخصومات", title: "الخصومات الدراسية", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => r["active"] && r["fee_kind"] === T).map(discRec) },
  { key: "d_transport", group: "الخصومات", title: "خصومات النقل", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => r["active"] && r["fee_kind"] === TR).map(discRec) },
  { key: "d_sibling", group: "الخصومات", title: "خصم الإخوة", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => r["active"] && r["sibling"]).map(discRec) },
  { key: "d_auto", group: "الخصومات", title: "الخصومات التلقائية", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => r["active"] && r["automatic"]).map(discRec) },
  { key: "d_manual", group: "الخصومات", title: "الخصومات اليدوية", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => r["active"] && !r["automatic"]).map(discRec) },
  { key: "d_edited", group: "الخصومات", title: "الخصومات المعدلة", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => r["edited"]).map(discRec) },
  { key: "d_off", group: "الخصومات", title: "الخصومات الملغاة", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => !r["active"]).map(discRec) },
  { key: "d_exc", group: "الخصومات", title: "استثناءات الخصومات", src: "disc", headers: DISC_H, build: (d) => d.filter((r) => r["manual_override"]).map(discRec) },
  // 5 transport
  { key: "t_subs", group: "النقل المدرسي", title: "المشتركون في النقل", src: "tr", headers: TR_H, build: (d) => d.filter((r) => r["active"]).map(trRec) },
  { key: "t_type", group: "النقل المدرسي", title: "المشتركون حسب نوع الاشتراك", src: "tr", headers: G_H("نوع الاشتراك"), build: (d) => grouped("", (r) => TRANSPORT_LABEL[String(r["transport_type"])] ?? "", (r) => num(B(r)["net"]))(d.filter((r) => r["active"])) },
  { key: "t_fees", group: "النقل المدرسي", title: "رسوم النقل وتحصيلها", src: "tr", headers: TR_H, build: (d) => d.map(trRec) },
  { key: "t_late", group: "النقل المدرسي", title: "متأخرات النقل", src: "tr", headers: TR_H, build: (d) => d.filter((r) => r["overdue"]).map(trRec) },
  { key: "t_exempt", group: "النقل المدرسي", title: "المعفيون من رسوم النقل", src: "tr", headers: TR_H, build: (d) => d.filter((r) => r["exempt"]).map(trRec) },
  { key: "t_bus", group: "النقل المدرسي", title: "إشغال الباصات والسعة المتبقية", src: "bus", headers: ["الباص", "السعة", "الطلاب", "ذهاب وعودة", "ذهاب فقط", "عودة فقط", "متاح للذهاب", "متاح للعودة", "الإشغال"], build: (d) => d.map((b) => ({ amount: 0, cells: [String(b["code"]), num(b["capacity"]), num(b["students"]), num(b["round_trip"]), num(b["outbound"]), num(b["return"]), num(b["free_out"]), num(b["free_ret"]), `${num(b["occupancy"])}%`] })) },
  { key: "t_roster", group: "النقل المدرسي", title: "كشف طلاب كل باص", src: "tr", headers: TR_H, build: (d) => d.filter((r) => r["active"]).sort((a, b) => String(a["bus"]).localeCompare(String(b["bus"]))).map(trRec) },
  // 6 previous balances
  { key: "p_debit", group: "الأرصدة السابقة", title: "الأرصدة المدينة", src: "ob", headers: OB_H, build: obs((r) => !!r["previous"] && num(B(r)["remaining"]) > 0) },
  { key: "p_credit", group: "الأرصدة السابقة", title: "الأرصدة الدائنة", src: "ob", headers: [...OB_H, "الرصيد الدائن"], build: (d) => live(d).filter((r) => num(B(r)["credit"]) > 0).map((r) => { const x = obRec(r); x.amount = num(B(r)["credit"]); x.cells.push(money(B(r)["credit"])); return x; }) },
  { key: "p_carried", group: "الأرصدة السابقة", title: "الأرصدة المرحلة", src: "ob", headers: OB_H, build: obs((r) => !!r["previous"] && !!r["carried"]) },
  { key: "p_not", group: "الأرصدة السابقة", title: "الأرصدة غير المرحلة", src: "ob", headers: OB_H, build: obs((r) => !!r["previous"] && !r["carried"]) },
  { key: "p_year", group: "الأرصدة السابقة", title: "الأرصدة حسب العام الأصلي", src: "ob", headers: G_H("العام الأصلي"), build: (d) => grouped("", (r) => yr(r["year"]), (r) => num(B(r)["remaining"]))(live(d).filter((r) => r["previous"])) },
  { key: "p_col", group: "الأرصدة السابقة", title: "تفاصيل تحصيل الأرصدة السابقة", src: "col", headers: COL_H, build: (d) => okCol(d).filter((r) => r["previous"]).map(colRec) },
  { key: "p_use", group: "الأرصدة السابقة", title: "استخدام الأرصدة الدائنة", src: "adj", headers: ADJ_H, build: adj((r) => r["action"] === "credit_apply") },
  { key: "p_ref", group: "الأرصدة السابقة", title: "استرداد الأرصدة الدائنة", src: "adj", headers: ADJ_H, build: adj((r) => r["action"] === "credit_refund") },
  // 7 documents & control
  { key: "r_all", group: "المستندات والرقابة", title: "سندات القبض", src: "rcpt", headers: RC_H, build: rc(() => true) },
  { key: "r_off", group: "المستندات والرقابة", title: "سندات القبض الملغاة", src: "rcpt", headers: RC_H, build: rc((r) => r["status"] === "cancelled") },
  { key: "c_rev", group: "المستندات والرقابة", title: "عمليات السداد الملغاة", src: "adj", headers: ADJ_H, build: adj((r) => r["action"] === "collection_reverse") },
  { key: "c_fee", group: "المستندات والرقابة", title: "تعديلات الرسوم", src: "adj", headers: ADJ_H, build: adj((r) => r["action"] === "reprice") },
  { key: "c_tr", group: "المستندات والرقابة", title: "تعديلات رسوم النقل", src: "adj", headers: ADJ_H, build: adj((r) => r["action"] === "transport_edit" || r["action"] === "transport_exempt") },
  { key: "c_trc", group: "المستندات والرقابة", title: "رسوم النقل الملغاة", src: "adj", headers: ADJ_H, build: adj((r) => r["action"] === "transport_cancel") },
  { key: "c_adj", group: "المستندات والرقابة", title: "التسويات المالية", src: "adj", headers: ADJ_H, build: adj(() => true) },
];
const GROUPS = [...new Set(REPORTS.map((r) => r.group))];

const gk = (r: Rec) => [r.stage, r.grade].filter(Boolean).join(" — ");

export const ReportsCatalog: React.FC<{ school: string; year: string; openStudent: (id: string) => void; canExport: boolean }> = ({ school, year, openStudent, canExport }) => {
  const [q, setQ] = useState(""); const [open, setOpen] = useState<Rep | null>(null);
  if (open) return <ReportView rep={open} school={school} year={year} openStudent={openStudent} canExport={canExport} back={() => setOpen(null)} />;
  const list = REPORTS.filter((r) => !q || r.title.includes(q) || r.group.includes(q));
  return (
    <>
      <SSection title="التقارير المالية" />
      <AppText color="#6B7F79" style={{ fontSize: 12 }}>{`\u2066${REPORTS.length}\u2069 تقريرًا في \u2066${GROUPS.length}\u2069 مجموعات، من مصدر الحسابات المالية نفسه.`}</AppText>
      <SSearch value={q} onChange={setQ} placeholder="بحث باسم التقرير" label="بحث" />
      {GROUPS.map((g) => { const items = list.filter((r) => r.group === g); return items.length ? (
        <React.Fragment key={g}><SSection title={g} />{items.map((r) => <StaffRow key={r.key} icon={FileBarChart} tone="mint" title={r.title} onPress={() => setOpen(r)} />)}</React.Fragment>) : null; })}
      {!list.length ? <AppText color="#6B7F79">لا يوجد تقرير بهذا الاسم.</AppText> : null}
    </>
  );
};

export const ReportView: React.FC<{ rep: Rep; school: string; year: string; openStudent: (id: string) => void; canExport?: boolean; back: () => void }> = ({ rep, school, year, openStudent, canExport = true, back }) => {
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
  const sel = (k: keyof typeof f, label: string, o: [string, string][]) => o.length > 1 ? <SelectField key={k} label={label} value={f[k]} onChange={(v) => setF({ ...f, [k]: v, ...(k === "stage" ? { grade: "" } : {}) })} options={[{ value: "", label: `${label}: الكل` }, ...o.map(([value, label]) => ({ value, label }))]} /> : null;
  const total = rows.reduce((a, r) => a + r.amount, 0);
  return (
    <>
      {node}{exportNode}
      <SSection title={rep.title} />
      <AppText color="#6B7F79" style={{ fontSize: 12 }}>{rep.group}</AppText>
      <StaffActions><Button title="→ كل التقارير" variant="ghost" onPress={back} />{canExport ? <Button title="مشاركة (CSV)" variant="secondary" disabled={!rows.length} onPress={() => void exportTable(rep.title, rep.headers, rows.map((r) => r.cells))} /> : null}</StaffActions>
      <SSearch value={f.s} onChange={(v) => { setF({ ...f, s: v }); setLimit(40); }} placeholder="بحث" label="بحث" />
      {rep.src === "bus" ? <SelectField label="الفصل" value={term} onChange={setTerm} options={[{ value: "1", label: "الفصل الأول" }, { value: "2", label: "الفصل الثاني" }]} /> : null}
      {sel("stage", "المرحلة", opts("stage").map((x) => [x, x]))}
      {sel("grade", "الصف", [...new Set(recs.filter((r) => r.grade && (!f.stage || r.stage === f.stage)).map(gk))].sort().map((x) => [x, x]))}
      {sel("term", "الفصل", opts("term").map((x) => [x, TERM_LABEL(Number(x))]))}
      {sel("kind", "نوع الرسوم", opts("kind").map((x) => [x, KIND_LABEL[x] ?? x]))}
      {sel("pay", "حالة السداد", opts("pay").map((x) => [x, x]))}
      {sel("method", "طريقة السداد", opts("method").map((x) => [x, METHOD_LABEL[x] ?? x]))}
      {sel("actor", "الموظف", opts("actor").map((x) => [x, x]))}
      {recs.some((r) => r.date) ? <><DateField label="من تاريخ" value={f.from} onChange={(v) => setF({ ...f, from: v })} /><DateField label="إلى تاريخ" value={f.to} onChange={(v) => setF({ ...f, to: v })} /></> : null}
      <Facts items={[["عدد النتائج", `\u2066${rows.length}\u2069`], ...(total ? [["الإجمالي", money(total)] as [string, string]] : [])]} />
      <StaffList loading={d.loading} error={d.error} rows={rows.slice(0, limit)} emptyTitle="لا توجد بيانات لهذا التقرير في النطاق المحدد." onRetry={d.reload} render={(r: Rec, i: number) => (
        <StaffRow key={i} icon={FileBarChart} tone="muted" title={String(r.cells[0] ?? "")} {...(r.sid ? { onPress: () => openStudent(r.sid!) } : {})} lines={rep.headers.slice(1).map((h, j) => `${h}: ${r.cells[j + 1] ?? "—"}`)} />
      )} />
      {rows.length > limit ? <StaffActions><Button title="عرض المزيد" variant="secondary" onPress={() => setLimit(limit + 40)} /></StaffActions> : null}
    </>
  );
};
