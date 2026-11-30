// تعريفات التقارير. مصدر الويب: src/components/reports/builder.tsx (BASE) + more.ts (MORE_REPORTS). نفس الجداول والأعمدة والتسميات العربية.
import { all, allRpc, d10, db, groupCount, inPeriod, lbl, overlaps, rday, timeRiyadh, within, type Def, type P, type ReportTable, type Row } from "./core";
import { t as tg } from "../../../../i18n";
import { lkMap } from "../lazyT";

const ACTIVE: Record<string, string> = lkMap({ active: "wp4.rpt.1", inactive: "wp4.rpt.2" });
const HW: Record<string, string> = lkMap({ draft: "wp4.evl.72", published: "wp4.evl.151", closed: "wp4.rpt.3", cancelled: "wp4.sup.196" });
const EVS: Record<string, string> = lkMap({ draft: "wp4.evl.72", published: "wp4.evl.151", closed: "wp4.rpt.3", cancelled: "wp4.sup.196", done: "wp4.rpt.4" });
const ENR: Record<string, string> = lkMap({ active: "wp4.rpt.5", withdrawn: "wp4.rpt.6", transferred: "wp4.rpt.7", graduated: "wp4.rpt.8", none: "wp4.rpt.9" });
const EVT_KIND: Record<string, string> = lkMap({ trip: "wp4.rpt.10", general: "wp4.rpt.11", course: "wp4.rpt.12" });
const DAY_STATUS: Record<string, string> = lkMap({ present: "wp4.rpt.13", late: "wp4.evl.73", pending_review: "wp4.rpt.14", absent: "wp4.rpt.15", excused: "wp4.rpt.16", in_school_absent: "wp4.rpt.17" });
const PICK_KIND: Record<string, string> = lkMap({ quick: "wp4.rpt.18", permission: "wp4.rpt.19" });
const MOVE_KIND: Record<string, string> = lkMap({ in: "wp4.rpt.20", out: "wp4.rpt.21", return: "wp4.rpt.22" });
const PICKUP_STATUS: Record<string, string> = lkMap({ submitted: "wp4.rpt.23", under_review: "wp4.rpt.24", approved: "wp4.evl.71", rejected: "wp4.rpt.25", arrived: "wp4.rpt.26", preparing: "wp4.rpt.27", ready: "wp4.rpt.28", handed_over: "wp4.rpt.29", cancelled: "wp4.sup.196" });
const SUB_STATUS: Record<string, string> = lkMap({ none: "wp4.rpt.30", draft: "wp4.rpt.31", submitted: "wp4.rpt.32", returned: "wp4.rpt.33", resubmitted: "wp4.rpt.34", paper: "wp4.rpt.35" });
const FAMILY_KINDS: Record<string, string> = lkMap({ mother_account: "wp4.rpt.36", withdrawal: "wp4.rpt.37", data_change: "wp4.rpt.38", other: "wp4.rpt.39" });
const ADM_PRIORITY: Record<string, string> = lkMap({ low: "wp4.rpt.40", normal: "wp4.rpt.41", high: "wp4.rpt.42" });
const TASK_STATUS: Record<string, string> = lkMap({ new: "wp4.rpt.43", in_progress: "wp4.rpt.44", awaiting_confirmation: "wp4.rpt.45", done: "wp4.rpt.46", returned: "wp4.rpt.47", cancelled: "wp4.sup.196" });
const REQ_STATUS: Record<string, string> = lkMap({ draft: "wp4.evl.72", submitted: "wp4.rpt.23", in_progress: "wp4.rpt.48", completed: "wp4.rpt.49", rejected: "wp4.rpt.25", returned: "wp4.rpt.47" });
const AD_STATUS: Record<string, string> = lkMap({ new: "wp4.rpt.43", received: "wp4.rpt.50", following: "wp4.rpt.51", incomplete: "wp4.rpt.52", evaluating: "wp4.rpt.53", waitlist: "wp4.rpt.54", accepted: "wp4.rpt.55", rejected: "wp4.rpt.56", withdrawn: "wp4.rpt.6", closed: "wp4.rpt.3" });
const MT_PRIORITY: Record<string, string> = lkMap({ low: "wp4.rpt.40", normal: "wp4.rpt.41", high: "wp4.rpt.57", urgent: "wp4.rpt.58" });
const MT_STATUS: Record<string, string> = lkMap({ new: "wp4.rpt.43", awaiting_assign: "wp4.rpt.59", assigned: "wp4.rpt.60", clarify: "wp4.rpt.61", scheduled: "wp4.rpt.62", in_progress: "wp4.rpt.44", waiting_parts: "wp4.rpt.63", awaiting_approval: "wp4.rpt.64", closed: "wp4.rpt.65", returned: "wp4.rpt.47", cancelled: "wp4.rpt.66" });
const R_KIND: Record<string, string> = lkMap({ topup: "wp4.rpt.67", settlement: "wp4.rpt.68", purchase: "wp4.rpt.69", adjust: "wp4.rpt.70", transfer: "wp4.rpt.71", need: "wp4.rpt.72" });
const R_STATUS: Record<string, string> = lkMap({ draft: "wp4.evl.72", submitted: "wp4.rpt.73", approved: "wp4.evl.71", rejected: "wp4.rpt.25", cancelled: "wp4.sup.196", done: "wp4.rpt.74", awaiting_assignment: "wp4.rpt.59", in_progress: "wp4.rpt.75", closed_partial: "wp4.rpt.76" });
const SP_PRIO: Record<string, string> = lkMap({ low: "wp4.rpt.40", normal: "wp4.rpt.41", high: "wp4.rpt.42", urgent: "wp4.rpt.58" });
const SP_STATUS: Record<string, string> = lkMap({ new: "wp4.rpt.77", in_progress: "wp4.rpt.48", waiting_requester: "wp4.rpt.78", waiting_internal: "wp4.rpt.79", resolved: "wp4.rpt.80", closed: "wp4.rpt.81", cancelled: "wp4.rpt.82" });
const SUBST: Record<string, string> = lkMap({ active: "wp4.rpt.83", assigned: "wp4.rpt.84", cancelled: "wp4.sup.196" });
const FAM: Record<string, string> = lkMap({ processing: "wp4.rpt.85", accepted: "wp4.rpt.55", rejected: "wp4.rpt.25" });
const CIRC: Record<string, string> = lkMap({ draft: "wp4.evl.72", published: "wp4.evl.151", archived: "wp4.evl.152" });
const CORR: Record<string, string> = lkMap({ pending: "wp4.rpt.73", approved: "wp4.evl.71", rejected: "wp4.rpt.25" });
const POST: Record<string, string> = lkMap({ draft: "wp4.evl.72", published: "wp4.evl.151", archived: "wp4.evl.152", hidden: "wp4.rpt.86" });
const CV: Record<string, string> = lkMap({ draft: "wp4.evl.72", submitted: "wp4.vis.1", approved: "wp4.evl.49", returned: "wp4.vis.2" });
const yes = (v: unknown) => (v ? tg("wp4.rpt.87") : tg("wp4.rpt.88"));
const num = (v: unknown) => (v == null || v === "" ? "" : Number(v));
const sex = (v: string) => (v === "male" ? tg("wp4.rpt.89") : v === "female" ? tg("wp4.rpt.90") : v ?? "");
const q = (t: string, cols: string, p: P) => db.from(t).select(cols).eq("school_id", p.school);

async function maint(kind: "school" | "bus", p: P, detail: boolean): Promise<ReportTable> {
  const rows = (await allRpc((l, o) => db.rpc("mt_list", { _org: p.org, _f: { kind, school: p.school, from: p.from ?? "", to: p.to ?? "", limit: l, offset: o } }))).filter((r) => inPeriod(r["created_at"], p));
  if (detail) return { headers: [tg("wp4.rpt.91"), tg("wp4.rpt.92"), tg("wp4.rpt.93"), tg("wp4.rpt.94"), tg("wp4.rpt.95"), tg("wp4.evl.88"), tg("wp4.rpt.96"), tg("wp4.rpt.97"), tg("wp4.rpt.98")], rows: rows.map((r) => [r["ref"], r["title"], r["category"], r["place"], lbl(MT_PRIORITY, r["priority"]), lbl(MT_STATUS, r["status"]), r["assignee"] ?? "—", r["requester"], rday(r["created_at"])]) };
  return groupCount(rows, [tg("wp4.evl.88"), tg("wp4.rpt.95")], (r) => [lbl(MT_STATUS, r["status"]), lbl(MT_PRIORITY, r["priority"])]);
}

export const REPORTS: Record<string, Def> = {
  students_count: { get group() { return tg("wp4.evl.24"); }, get label() { return tg("wp4.rpt.99"); }, get summary() { return tg("wp4.rpt.100"); }, get note() { return tg("wp4.rpt.101"); }, run: async (p, detail) => {
    const rows = (await all((a, b) => q("enrollments", "status, start_date, end_date, sections(name, grades(name, sort_order)), students(full_name, national_id)", p).range(a, b))).filter((r) => overlaps(r["start_date"], r["end_date"], p.from, p.to));
    if (detail) return { headers: [tg("wp4.rpt.102"), tg("wp4.rpt.103"), tg("wp4.rpt.104"), tg("wp4.vis.24"), tg("wp4.rpt.105"), tg("wp4.rpt.106")], rows: rows.map((r) => [r["students"]?.full_name, r["students"]?.national_id, r["sections"]?.grades?.name, r["sections"]?.name, ENR[r["status"]] ?? r["status"], r["start_date"]]) };
    return groupCount(rows, [tg("wp4.rpt.104"), tg("wp4.vis.24")], (r) => [r["sections"]?.grades?.name ?? "", r["sections"]?.name ?? ""]);
  } },
  students: { get group() { return tg("wp4.evl.24"); }, get label() { return tg("wp4.rpt.107"); }, get summary() { return tg("wp4.rpt.108"); }, get note() { return tg("wp4.rpt.109"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("students", "full_name, national_id, gender, status, created_at", p), "created_at", p).order("full_name").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.102"), tg("wp4.rpt.103"), tg("wp4.rpt.110"), tg("wp4.evl.88"), tg("wp4.rpt.111")], rows: rows.map((r) => [r["full_name"], r["national_id"], sex(r["gender"]), ACTIVE[r["status"]] ?? r["status"], d10(r["created_at"])]) };
    return groupCount(rows, [tg("wp4.evl.88"), tg("wp4.rpt.110")], (r) => [ACTIVE[r["status"]] ?? r["status"], sex(r["gender"])]);
  } },
  guardians: { get group() { return tg("wp4.evl.24"); }, get label() { return tg("wp4.evl.42"); }, get summary() { return tg("wp4.rpt.112"); }, get note() { return tg("wp4.rpt.113"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("student_guardians", "relationship, verified, created_at, guardians(full_name), students(full_name)", p), "created_at", p).range(a, b));
    if (detail) return { headers: [tg("wp4.evl.130"), tg("wp4.rpt.102"), tg("wp4.rpt.114"), tg("wp4.rpt.115"), tg("wp4.rpt.116")], rows: rows.map((r) => [r["guardians"]?.full_name, r["students"]?.full_name, r["relationship"], yes(r["verified"]), d10(r["created_at"])]) };
    return groupCount(rows, [tg("wp4.rpt.114"), tg("wp4.rpt.115")], (r) => [r["relationship"] ?? "", yes(r["verified"])]);
  } },
  sections_capacity: { get group() { return tg("wp4.evl.24"); }, get label() { return tg("wp4.rpt.117"); }, get summary() { return tg("wp4.rpt.100"); }, get note() { return tg("wp4.rpt.118"); }, run: async (p) => {
    const secs = await all((a, b) => q("sections", "id, name, capacity, grades(name, sort_order)", p).range(a, b));
    const enr = await all((a, b) => q("enrollments", "section_id", p).eq("status", "active").range(a, b));
    const cnt = new Map<string, number>(); for (const e of enr) cnt.set(e["section_id"], (cnt.get(e["section_id"]) ?? 0) + 1);
    const sorted = [...secs].sort((x, y) => (x["grades"]?.sort_order ?? 0) - (y["grades"]?.sort_order ?? 0) || String(x["name"]).localeCompare(String(y["name"]), "ar"));
    const rows = sorted.map((s) => { const c = cnt.get(s["id"]) ?? 0; const cap = Number(s["capacity"] ?? 0); return [s["grades"]?.name ?? "", s["name"], c, cap || "", cap ? `${Math.round((c / cap) * 100)}%` : "", cap ? Math.max(cap - c, 0) : ""]; });
    const tc = rows.reduce((t, r) => t + Number(r[2]), 0), tcap = sorted.reduce((t, s) => t + Number(s["capacity"] ?? 0), 0);
    return { headers: [tg("wp4.rpt.104"), tg("wp4.vis.24"), tg("wp4.rpt.119"), tg("wp4.rpt.120"), tg("wp4.rpt.121"), tg("wp4.rpt.122")], rows: rows.length ? [...rows, [tg("wp4.rpt.123"), "", tc, tcap || "", tcap ? `${Math.round((tc / tcap) * 100)}%` : "", tcap ? Math.max(tcap - tc, 0) : ""]] : [] };
  } },
  authorized_pickups: { get group() { return tg("wp4.evl.24"); }, get label() { return tg("wp4.rpt.124"); }, get summary() { return tg("wp4.rpt.125"); }, get note() { return tg("wp4.rpt.109"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("authorized_pickups", "full_name, relationship, phone, active, created_at, students(full_name)", p), "created_at", p).range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.126"), tg("wp4.rpt.102"), tg("wp4.rpt.114"), tg("wp4.rpt.127"), tg("wp4.rpt.1"), tg("wp4.rpt.111")], rows: rows.map((r) => [r["full_name"], r["students"]?.full_name, r["relationship"], r["phone"], yes(r["active"]), rday(r["created_at"])]) };
    return groupCount(rows, [tg("wp4.rpt.114"), tg("wp4.rpt.1")], (r) => [r["relationship"] ?? "", yes(r["active"])]);
  } },
  family_requests: { get group() { return tg("wp4.evl.24"); }, get label() { return tg("wp4.rpt.128"); }, get summary() { return tg("wp4.rpt.129"); }, get note() { return tg("wp4.rpt.130"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("family_requests", "ref, kind, status, created_at, decided_at, students(full_name)", p), "created_at", p).order("created_at").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.131"), tg("wp4.rpt.102"), tg("wp4.rpt.132"), tg("wp4.evl.88"), tg("wp4.rpt.133"), tg("wp4.rpt.134")], rows: rows.map((r) => [r["ref"], r["students"]?.full_name, lbl(FAMILY_KINDS, r["kind"]), lbl(FAM, r["status"]), rday(r["created_at"]), rday(r["decided_at"])]) };
    return groupCount(rows, [tg("wp4.rpt.132"), tg("wp4.evl.88")], (r) => [lbl(FAMILY_KINDS, r["kind"]), lbl(FAM, r["status"])]);
  } },
  admissions: { get group() { return tg("wp4.evl.24"); }, get label() { return tg("wp4.rpt.135"); }, get summary() { return tg("wp4.rpt.136"); }, get note() { return tg("wp4.rpt.137"); }, run: async (p, detail) => {
    const { data, error } = await db.rpc("ad_list", { _org: p.org, _f: { school: p.school, from: p.from ?? "", to: p.to ?? "", export: true }, _limit: 5000, _offset: 0 });
    if (error) throw error;
    const rows = ((data as { rows?: Row[] } | null)?.rows ?? []).filter((r) => inPeriod(r["submitted_at"], p));
    if (detail) return { headers: [tg("wp4.rpt.131"), tg("wp4.rpt.102"), tg("wp4.evl.130"), tg("wp4.rpt.138"), tg("wp4.rpt.104"), tg("wp4.evl.88"), tg("wp4.rpt.139"), tg("wp4.rpt.133")], rows: rows.map((r) => [r["ref"], r["student_name"], r["guardian_name"], r["stage"] ?? "", r["grade"] ?? "", lbl(AD_STATUS, r["status"]), r["assignee_name"] ?? tg("wp4.rpt.140"), rday(r["submitted_at"])]) };
    return groupCount(rows, [tg("wp4.evl.88"), tg("wp4.rpt.104")], (r) => [lbl(AD_STATUS, r["status"]), r["grade"] ?? tg("wp4.rpt.141")]);
  } },

  attendance: { get group() { return tg("wp4.rpt.142"); }, get label() { return tg("wp4.rpt.143"); }, get summary() { return tg("wp4.rpt.144"); }, get note() { return tg("wp4.rpt.145"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("attendance_days", "date, status, late_minutes, students(full_name)", p), "date", p, false).order("date").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.98"), tg("wp4.rpt.102"), tg("wp4.evl.88"), tg("wp4.rpt.146")], rows: rows.map((r) => [r["date"], r["students"]?.full_name, DAY_STATUS[r["status"]] ?? r["status"], r["late_minutes"] ?? ""]) };
    return groupCount(rows, [tg("wp4.evl.88")], (r) => [DAY_STATUS[r["status"]] ?? r["status"]]);
  } },
  attendance_corrections: { get group() { return tg("wp4.rpt.142"); }, get label() { return tg("wp4.rpt.147"); }, get summary() { return tg("wp4.rpt.144"); }, get note() { return tg("wp4.rpt.148"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("attendance_corrections", "status, old_status, new_status, reason, requested_at, decided_at", p), "requested_at", p).order("requested_at").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.149"), tg("wp4.sup.208"), tg("wp4.sup.209"), tg("wp4.sup.80"), tg("wp4.evl.88"), tg("wp4.rpt.134")], rows: rows.map((r) => [rday(r["requested_at"]), lbl(DAY_STATUS, r["old_status"]), lbl(DAY_STATUS, r["new_status"]), r["reason"], lbl(CORR, r["status"]), rday(r["decided_at"])]) };
    return groupCount(rows, [tg("wp4.evl.88"), tg("wp4.rpt.150")], (r) => [lbl(CORR, r["status"]), lbl(DAY_STATUS, r["new_status"])]);
  } },
  pickups: { get group() { return tg("wp4.rpt.142"); }, get label() { return tg("wp4.rpt.151"); }, get summary() { return tg("wp4.rpt.129"); }, get note() { return tg("wp4.rpt.148"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("pickup_requests", "req_date, kind, status, reason, pickup_name, created_at, handed_at, students(full_name)", p), "req_date", p, false).order("req_date").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.98"), tg("wp4.rpt.102"), tg("wp4.rpt.132"), tg("wp4.evl.88"), tg("wp4.rpt.152"), tg("wp4.sup.80"), tg("wp4.rpt.153")], rows: rows.map((r) => [r["req_date"], r["students"]?.full_name, lbl(PICK_KIND, r["kind"]), lbl(PICKUP_STATUS, r["status"]), r["pickup_name"], r["reason"], timeRiyadh(r["handed_at"])]) };
    return groupCount(rows, [tg("wp4.rpt.132"), tg("wp4.evl.88")], (r) => [lbl(PICK_KIND, r["kind"]), lbl(PICKUP_STATUS, r["status"])]);
  } },
  gate: { get group() { return tg("wp4.rpt.142"); }, get label() { return tg("wp4.rpt.154"); }, get summary() { return tg("wp4.rpt.155"); }, get note() { return tg("wp4.rpt.156"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("gate_movements", "date, kind, at, note, students(full_name)", p), "date", p, false).order("at").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.98"), tg("wp4.rpt.157"), tg("wp4.rpt.102"), tg("wp4.rpt.158"), tg("wp4.rpt.159")], rows: rows.map((r) => [r["date"], timeRiyadh(r["at"]), r["students"]?.full_name, lbl(MOVE_KIND, r["kind"]), r["note"]]) };
    return groupCount(rows, [tg("wp4.rpt.158")], (r) => [lbl(MOVE_KIND, r["kind"])]);
  } },

  teachers: { get group() { return tg("wp4.rpt.160"); }, get label() { return tg("wp4.rpt.161"); }, get summary() { return tg("wp4.rpt.162"); }, get note() { return tg("wp4.rpt.109"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("teachers", "full_name, specialization, status, created_at", p), "created_at", p).order("full_name").range(a, b));
    if (detail) return { headers: [tg("wp4.evl.20"), tg("wp4.rpt.163"), tg("wp4.evl.88"), tg("wp4.rpt.111")], rows: rows.map((r) => [r["full_name"], r["specialization"], ACTIVE[r["status"]] ?? r["status"], d10(r["created_at"])]) };
    return groupCount(rows, [tg("wp4.rpt.163"), tg("wp4.evl.88")], (r) => [r["specialization"] ?? "", ACTIVE[r["status"]] ?? r["status"]]);
  } },
  teacher_absences: { get group() { return tg("wp4.rpt.160"); }, get label() { return tg("wp4.rpt.164"); }, get summary() { return tg("wp4.rpt.165"); }, get note() { return tg("wp4.rpt.166"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("teacher_absences", "date, note, teachers(full_name)", p), "date", p, false).order("date").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.98"), tg("wp4.evl.20"), tg("wp4.rpt.159")], rows: rows.map((r) => [r["date"], r["teachers"]?.full_name, r["note"]]) };
    return groupCount(rows, [tg("wp4.evl.20")], (r) => [r["teachers"]?.full_name ?? ""]);
  } },
  substitutions: { get group() { return tg("wp4.rpt.160"); }, get label() { return tg("wp4.rpt.167"); }, get summary() { return tg("wp4.rpt.168"); }, get note() { return tg("wp4.rpt.169"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("substitutions", "date, status, reason, teachers:substitute_teacher_id(full_name)", p), "date", p, false).order("date").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.98"), tg("wp4.rpt.170"), tg("wp4.evl.88"), tg("wp4.sup.80")], rows: rows.map((r) => [r["date"], r["teachers"]?.full_name ?? tg("wp4.rpt.140"), lbl(SUBST, r["status"]), r["reason"]]) };
    return groupCount(rows, [tg("wp4.rpt.170"), tg("wp4.evl.88")], (r) => [r["teachers"]?.full_name ?? tg("wp4.rpt.140"), lbl(SUBST, r["status"])]);
  } },
  assignments: { get group() { return tg("wp4.rpt.160"); }, get label() { return tg("wp4.rpt.171"); }, get summary() { return tg("wp4.rpt.165"); }, get note() { return tg("wp4.rpt.172"); }, run: async (p, detail) => {
    const rows = (await all((a, b) => q("teacher_assignments", "status, start_date, end_date, teachers(full_name), courses(weekly_periods, subjects(name), sections(name, grades(name)))", p).eq("status", "approved").range(a, b)))
      .filter((r) => (!p.to || !r["start_date"] || r["start_date"] <= p.to) && (!p.from || !r["end_date"] || r["end_date"] >= p.from));
    if (detail) return { headers: [tg("wp4.evl.20"), tg("wp4.vis.23"), tg("wp4.rpt.104"), tg("wp4.vis.24"), tg("wp4.rpt.173"), tg("wp4.sup.208"), tg("wp4.sup.209")], rows: rows.map((r) => [r["teachers"]?.full_name, r["courses"]?.subjects?.name, r["courses"]?.sections?.grades?.name, r["courses"]?.sections?.name, num(r["courses"]?.weekly_periods), r["start_date"] ?? "", r["end_date"] ?? tg("wp4.rpt.174")]) };
    const by = new Map<string, { c: number; w: number }>();
    for (const r of rows) { const k = r["teachers"]?.full_name ?? ""; const v = by.get(k) ?? { c: 0, w: 0 }; v.c += 1; v.w += Number(r["courses"]?.weekly_periods ?? 0); by.set(k, v); }
    const list = [...by.entries()].sort((a, b) => a[0].localeCompare(b[0], "ar")).map(([k, v]) => [k, v.c, v.w]);
    return { headers: [tg("wp4.evl.20"), tg("wp4.rpt.175"), tg("wp4.rpt.173")], rows: list.length ? [...list, [tg("wp4.rpt.123"), rows.length, list.reduce((t, r) => t + Number(r[2]), 0)]] : [] };
  } },
  class_visits: { get group() { return tg("wp4.rpt.160"); }, get label() { return tg("wp4.evl.3"); }, get summary() { return tg("wp4.rpt.176"); }, get note() { return tg("wp4.rpt.177"); }, run: async (p, detail) => {
    const rows = (await allRpc(async () => db.rpc("cv_list", { _school: p.school }), 100000)).filter((r) => inPeriod(r["visit_date"] ?? r["created_at"], p));
    if (detail) return { headers: [tg("wp4.rpt.98"), tg("wp4.evl.20"), tg("wp4.vis.23"), tg("wp4.vis.24"), tg("wp4.vis.25"), tg("wp4.evl.88")], rows: rows.map((r) => [rday(r["visit_date"]), r["teacher"] ?? "", r["subject"] ?? "", r["section"] ?? "", r["visit_type"] ?? "", lbl(CV, r["status"])]) };
    return groupCount(rows, [tg("wp4.vis.25"), tg("wp4.evl.88")], (r) => [String(r["visit_type"] ?? ""), lbl(CV, r["status"])]);
  } },

  homework: { get group() { return tg("wp4.rpt.178"); }, get label() { return tg("wp4.rpt.179"); }, get summary() { return tg("wp4.rpt.129"); }, get note() { return tg("wp4.rpt.180"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("homework", "title, kind, status, created_at, due_at", p), "created_at", p).order("created_at").range(a, b));
    const k = (v: string) => (v === "test" ? tg("wp4.rpt.181") : tg("wp4.rpt.182"));
    if (detail) return { headers: [tg("wp4.rpt.92"), tg("wp4.rpt.132"), tg("wp4.evl.88"), tg("wp4.rpt.183"), tg("wp4.rpt.184")], rows: rows.map((r) => [r["title"], k(r["kind"]), HW[r["status"]] ?? r["status"], d10(r["created_at"]), d10(r["due_at"])]) };
    return groupCount(rows, [tg("wp4.rpt.132"), tg("wp4.evl.88")], (r) => [k(r["kind"]), HW[r["status"]] ?? r["status"]]);
  } },
  submissions: { get group() { return tg("wp4.rpt.178"); }, get label() { return tg("wp4.rpt.185"); }, get summary() { return tg("wp4.rpt.186"); }, get note() { return tg("wp4.rpt.187"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("homework_submissions", "status, attempt_count, last_submitted_at, students(full_name), homework(title)", p), "last_submitted_at", p).order("last_submitted_at").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.188"), tg("wp4.rpt.102"), tg("wp4.evl.88"), tg("wp4.rpt.189"), tg("wp4.rpt.190")], rows: rows.map((r) => [r["homework"]?.title, r["students"]?.full_name, lbl(SUB_STATUS, r["status"]), num(r["attempt_count"]), rday(r["last_submitted_at"])]) };
    return groupCount(rows, [tg("wp4.evl.88")], (r) => [lbl(SUB_STATUS, r["status"])]);
  } },
  class_posts: { get group() { return tg("wp4.rpt.178"); }, get label() { return tg("wp4.rpt.191"); }, get summary() { return tg("wp4.rpt.144"); }, get note() { return tg("wp4.rpt.180"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("classroom_posts", "title, status, pinned, created_at", p), "created_at", p).order("created_at").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.92"), tg("wp4.evl.88"), tg("wp4.rpt.192"), tg("wp4.rpt.183")], rows: rows.map((r) => [r["title"], lbl(POST, r["status"]), yes(r["pinned"]), rday(r["created_at"])]) };
    return groupCount(rows, [tg("wp4.evl.88")], (r) => [lbl(POST, r["status"])]);
  } },

  events: { get group() { return tg("wp4.rpt.193"); }, get label() { return tg("wp4.rpt.193"); }, get summary() { return tg("wp4.rpt.129"); }, get note() { return tg("wp4.rpt.180"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("evt_items", "title, kind, status, location, created_at", p), "created_at", p).order("created_at").range(a, b));
    const k = (v: string) => EVT_KIND[v] ?? v;
    if (detail) return { headers: [tg("wp4.rpt.92"), tg("wp4.rpt.132"), tg("wp4.evl.88"), tg("wp4.rpt.94"), tg("wp4.rpt.183")], rows: rows.map((r) => [r["title"], k(r["kind"]), EVS[r["status"]] ?? r["status"], r["location"], d10(r["created_at"])]) };
    return groupCount(rows, [tg("wp4.rpt.132"), tg("wp4.evl.88")], (r) => [k(r["kind"]), EVS[r["status"]] ?? r["status"]]);
  } },
  circulars: { get group() { return tg("wp4.rpt.194"); }, get label() { return tg("wp4.rpt.195"); }, get summary() { return tg("wp4.rpt.196"); }, get note() { return tg("wp4.rpt.180"); }, run: async (p, detail) => {
    const rows = await all((a, b) => within(q("circulars", "title, status, priority, requires_ack, published_at, created_at", p), "created_at", p).order("created_at").range(a, b));
    if (detail) return { headers: [tg("wp4.rpt.92"), tg("wp4.evl.88"), tg("wp4.rpt.197"), tg("wp4.rpt.198"), tg("wp4.rpt.183")], rows: rows.map((r) => [r["title"], lbl(CIRC, r["status"]), yes(r["requires_ack"]), rday(r["published_at"]), rday(r["created_at"])]) };
    return groupCount(rows, [tg("wp4.evl.88"), tg("wp4.rpt.197")], (r) => [lbl(CIRC, r["status"]), yes(r["requires_ack"])]);
  } },

  admin_tasks: { get group() { return tg("wp4.rpt.199"); }, get label() { return tg("wp4.rpt.200"); }, get summary() { return tg("wp4.rpt.201"); }, get note() { return tg("wp4.rpt.202"); }, run: async (p, detail) => {
    const rows = (await allRpc((l, o) => db.rpc("adm_task_list", { _school: p.school, _scope: "all", _q: null, _status: null, _priority: null, _assignee: null, _dept: null, _from: null, _to: null, _limit: l, _offset: o }))).filter((r) => inPeriod(r["due_date"] ?? r["created_at"], p));
    if (detail) return { headers: [tg("wp4.rpt.203"), tg("wp4.rpt.204"), tg("wp4.rpt.205"), tg("wp4.evl.88"), tg("wp4.rpt.95"), tg("wp4.rpt.206"), tg("wp4.rpt.207")], rows: rows.map((r) => [r["title"], r["assignee_name"], r["assigner_name"], lbl(TASK_STATUS, r["status"]), lbl(ADM_PRIORITY, r["priority"]), r["due_date"] ?? "", `${r["progress"] ?? 0}%`]) };
    return groupCount(rows, [tg("wp4.evl.88"), tg("wp4.rpt.95")], (r) => [lbl(TASK_STATUS, r["status"]), lbl(ADM_PRIORITY, r["priority"])]);
  } },
  admin_requests: { get group() { return tg("wp4.rpt.199"); }, get label() { return tg("wp4.rpt.208"); }, get summary() { return tg("wp4.rpt.209"); }, get note() { return tg("wp4.rpt.210"); }, run: async (p, detail) => {
    const rows = (await allRpc((l, o) => db.rpc("adm_request_list", { _school: p.school, _scope: "all", _q: null, _status: null, _form: null, _limit: l, _offset: o }))).filter((r) => inPeriod(r["submitted_at"], p));
    if (detail) return { headers: [tg("wp4.sup.34"), tg("wp4.rpt.97"), tg("wp4.rpt.211"), tg("wp4.evl.88"), tg("wp4.rpt.133")], rows: rows.map((r) => [r["form_name"], r["submitted_by"], r["handler"], lbl(REQ_STATUS, r["status"]), rday(r["submitted_at"])]) };
    return groupCount(rows, [tg("wp4.sup.34"), tg("wp4.evl.88")], (r) => [r["form_name"] ?? "", lbl(REQ_STATUS, r["status"])]);
  } },

  maint_school: { get group() { return tg("wp4.rpt.212"); }, get label() { return tg("wp4.rpt.213"); }, get summary() { return tg("wp4.rpt.201"); }, get note() { return tg("wp4.rpt.214"); }, run: (p, d) => maint("school", p, d) },
  maint_bus: { get group() { return tg("wp4.rpt.212"); }, get label() { return tg("wp4.rpt.215"); }, get summary() { return tg("wp4.rpt.201"); }, get note() { return tg("wp4.rpt.214"); }, run: (p, d) => maint("bus", p, d) },
  procurement: { get group() { return tg("wp4.rpt.212"); }, get label() { return tg("wp4.rpt.216"); }, get summary() { return tg("wp4.rpt.129"); }, get note() { return tg("wp4.rpt.217"); }, run: async (p, detail) => {
    const rows = (await allRpc((l, o) => db.rpc("pc_request_list", { _org: p.org, _kind: null, _status: null, _q: null, _custody: null, _from: p.from, _to: p.to, _limit: l, _offset: o }))).filter((r) => inPeriod(r["created_at"], p));
    if (detail) return { headers: [tg("wp4.rpt.91"), tg("wp4.rpt.132"), tg("wp4.rpt.218"), tg("wp4.sup.125"), tg("wp4.rpt.219"), tg("wp4.evl.88"), tg("wp4.rpt.98")], rows: rows.map((r) => [r["ref"], lbl(R_KIND, r["kind"]), r["creator"], r["purpose"], num(r["amount"]), lbl(R_STATUS, r["status"]), rday(r["created_at"])]) };
    return groupCount(rows, [tg("wp4.rpt.132"), tg("wp4.evl.88")], (r) => [lbl(R_KIND, r["kind"]), lbl(R_STATUS, r["status"])]);
  } },
  support: { get group() { return tg("wp4.rpt.212"); }, get label() { return tg("wp4.rpt.220"); }, get summary() { return tg("wp4.rpt.201"); }, get note() { return tg("wp4.rpt.221"); }, run: async (p, detail) => {
    const call = (box: string) => allRpc((l, o) => db.rpc("support_list", { _box: box, _school: p.school, _q: null, _status: null, _priority: null, _category: null, _from: p.from, _to: p.to, _limit: l, _offset: o, _assignee: null, _dept: null }));
    let rows: Row[]; try { rows = await call("manage"); } catch { rows = await call("mine"); }
    rows = rows.filter((r) => inPeriod(r["created_at"], p));
    if (detail) return { headers: [tg("wp4.rpt.222"), tg("wp4.rpt.92"), tg("wp4.evl.88"), tg("wp4.rpt.95"), tg("wp4.rpt.93"), tg("wp4.rpt.97"), tg("wp4.rpt.139"), tg("wp4.rpt.223"), tg("wp4.rpt.224")], rows: rows.map((r) => [r["ref"], r["title"], lbl(SP_STATUS, r["status"]), lbl(SP_PRIO, r["priority"]), r["category"], r["requester_name"], r["assignee_name"], rday(r["created_at"]), r["overdue"] ? tg("wp4.rpt.87") : ""]) };
    return groupCount(rows, [tg("wp4.evl.88"), tg("wp4.rpt.95")], (r) => [lbl(SP_STATUS, r["status"]), lbl(SP_PRIO, r["priority"])]);
  } },
};
export const GROUPS = [...new Set(Object.values(REPORTS).map((r) => r.group))];
