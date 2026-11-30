import { t as tg } from "../../../../i18n";
import { lkMap, lkList } from "../lazyT";
// نموذج المعلمين والتطوير المهني. مصدر الويب: src/components/supervision/pd-model.ts (+ IMPACT من work-model.ts). نسخ حرفي للأنواع والقواعد.
export const NOT_MEASURED = "wp4.wk.28";
export const IMPACT: Record<string, string> = lkMap({ not_measured: NOT_MEASURED, not_met: "wp4.wk.29", partial: "wp4.wk.30", met: "wp4.wk.31" });
export function impactLine(impact: string, evidence: string | null | undefined): string { return impact === "not_measured" ? tg(NOT_MEASURED) : tg("wp4.wk.32", { n1: IMPACT[impact] ?? impact, n2: evidence?.trim() || "—" }); }
export function impactNeedsEvidence(impact: string, evidence: string): boolean { return impact !== "not_measured" && evidence.trim().length < 3; }

export type PdView = "teachers" | "devplans" | "programs";
export const PD_VIEWS: Record<PdView, string> = lkMap({ teachers: "wp4.evl.32", devplans: "wp4.pd.27", programs: "wp4.pdm.1" });
export const NEED_SOURCE: Record<string, string> = lkMap({ teacher_request: "wp4.pdm.2", visit: "wp4.wk.113", recommendation: "wp4.pdm.3", evidence: "wp4.pdm.4", results: "wp4.pdm.5", specialty: "wp4.pdm.6" });
export const NEED_STATUS: Record<string, string> = lkMap({ proposed: "wp4.pdm.7", accepted: "wp4.evl.71", linked: "wp4.pdm.8", declined: "wp4.pdm.9", closed: "wp4.rpt.3" });
export const PRIORITY: Record<string, string> = lkMap({ high: "wp4.rpt.42", medium: "wp4.pdm.10", low: "wp4.rpt.40" });
export const PLAN_STATUS: Record<string, string> = lkMap({ draft: "wp4.evl.72", submitted: "wp4.pdm.11", needs_info: "wp4.pdm.12", approved: "wp4.evl.49", superseded: "wp4.pdm.13" });
export const ACT_TYPE: Record<string, string> = lkMap({ training: "wp4.pdm.14", classroom: "wp4.pdm.15", reading: "wp4.pdm.16", exchange: "wp4.pdm.17", other: "wp4.pdm.18" });
export const ACT_STATE: Record<string, string> = lkMap({ ongoing: "wp4.wk.9", submitted: "wp4.pdm.19", completed: "wp4.wk.11", blocked: "wp4.wk.12", reopened: "wp4.pdm.20" });
export const PROG_STATUS: Record<string, string> = lkMap({ draft: "wp4.evl.72", open: "wp4.pdm.21", closed: "wp4.rpt.3", cancelled: "wp4.sup.196" });
export const MODE: Record<string, string> = lkMap({ in_person: "wp4.pdm.22", virtual: "wp4.pdm.23", hybrid: "wp4.pdm.24" });
export const ENROLL: Record<string, string> = lkMap({ nominated: "wp4.pdm.25", registered: "wp4.pdm.26", excused: "wp4.pdm.27", cancelled: "wp4.pdm.28" });
export const ATTEND: Record<string, string> = lkMap({ present: "wp4.rpt.13", absent: "wp4.rpt.15", excused: "wp4.pdm.27" });
export const OUTCOME_KIND: Record<string, string> = lkMap({ learning: "wp4.pdm.29", application: "wp4.pdm.30", impact: "wp4.pdm.31" });
export const OUTCOME_STATE: Record<string, string> = lkMap({ pending: "wp4.pdm.32", submitted: "wp4.pdm.33", verified: "wp4.res.94" });
export const ANON_NOTE = "wp4.pdm.34";
export const INTERNAL_CERT = "wp4.pdm.35";

export type Goal = { goal: string; indicator: string; baseline?: string; target: string; due: string; owner: string };
export type Activity = { type: string; title: string; due: string; owner: string; note?: string };
export type PlanData = { need_ids?: string[]; goals?: Goal[]; activities?: Activity[] };
export type Need = { id: string; school_id: string; school: string; teacher_id: string; teacher: string; domain: string; description: string; source: string; source_ref: string | null; source_note: string | null; priority: string; priority_reason: string; expected_outcome: string; status: string; review_note: string | null; creator: string; created_by: string; reviewer: string | null; rev: number; created_at: string; internal_note?: string | null; can_review: boolean; can_edit: boolean; plans: string[]; programs: string[] };
export type Progress = { idx: number; state: string; note: string | null; actor: string; actor_id: string; at: string };
export type Review = { id: string; held_on: string; notes: string; impact: string; evidence: string | null; teacher_visible: boolean; author: string };
export type DevPlan = { id: string; school_id: string; school: string; teacher_id: string; teacher: string; teacher_user: string | null; author_id: string; author: string; handled_by: string | null; handler: string | null; version: number; version_of: string | null; revision_reason: string | null; status: string; data: PlanData; needs_reason: string | null; approver: string | null; approved_at: string | null; rev: number; updated_at: string; missing: string[]; can_work: boolean; can_approve: boolean; can_revise: boolean; can_verify: boolean; is_teacher: boolean; progress: Progress[]; reviews: Review[]; needs: { id: string; domain: string; description: string }[] };
export type Session = { id: string; starts_at: string; ends_at: string; hours: number; location: string | null; status: string; cancel_reason: string | null; rev: number };
export type Enrollment = { user_id: string; name: string; status: string; reason: string | null; hours: number; attendance: { session_id: string; status: string }[] };
export type Outcome = { id: string; user_id: string; name: string; kind: string; due: string; state: string; tool: string | null; pre: string | null; post: string | null; impact: string | null; evidence: string | null; note: string | null; rev: number; verifier: string | null };
export type Program = { id: string; school_id: string; school: string; title: string; objectives: string; need_ids: string[]; audience: string; trainer_name: string; mode: string; location: string | null; meeting_url: string | null; status: string; cancel_reason: string | null; creator: string; rev: number; updated_at: string; can_manage: boolean; sessions: Session[]; enrollments: Enrollment[]; my_feedback: string[]; outcomes: Outcome[] };
export type Feedback = { kind: string; adopted: boolean; attendees: number; responses: number; no_response: number; named: string[]; hidden?: "open" | "few" | null; questions: { key: string; label: string; counts: Record<string, number>; unanswered: number }[] | null };
export type PdMeeting = { id: string; school_id: string; school: string; title: string; purpose: string | null; starts_at: string; status: string; mode: string; minutes: { status: string; version: number; confirmed_at: string | null } | null; tasks: { id: string; title: string; assignee: string; due: string; status: string }[]; links: { kind: string; ref_id: string }[] };
export type PdTeacher = { id: string; user_id: string | null; name: string; school_id: string; school: string; specialization: string | null; self: boolean };

/** Mirrors private._sv4_plan_missing (submission check; drafts may be incomplete). */
export function planMissing(d: PlanData): string[] {
  const out: string[] = []; const t = (s?: string) => (s ?? "").trim();
  if (!d.need_ids?.length) out.push(tg("wp4.pdm.36"));
  if (!d.goals?.length || d.goals.some((g) => t(g.goal).length < 3 || t(g.indicator).length < 3 || t(g.target).length < 2 || !g.due || !g.owner)) out.push(tg("wp4.pdm.37"));
  if (!d.activities?.length || d.activities.some((a) => !a.type || t(a.title).length < 3 || !a.due || !a.owner)) out.push(tg("wp4.pdm.38"));
  return out;
}
/** Latest state per activity index (progress arrives newest first). */
export function lastState(progress: Progress[], idx: number): Progress | undefined { return progress.find((p) => p.idx === idx); }
/** Verified hours = sum of sessions marked present and not cancelled; registration alone counts nothing. */
export function verifiedHours(p: Program, user: string): number {
  const present = new Set((p.enrollments.find((e) => e.user_id === user)?.attendance ?? []).filter((a) => a.status === "present").map((a) => a.session_id));
  return Math.round(p.sessions.filter((s) => s.status === "scheduled" && present.has(s.id)).reduce((n, s) => n + Number(s.hours), 0) * 100) / 100;
}
/** Learning comparison only when both measurements exist with the same tool; never a percentage. */
export function learningLine(o: Outcome): string {
  if (!o.post) return tg("wp4.pdm.39");
  return o.pre ? tg("wp4.pdm.40", { n1: o.pre, n2: o.post, n3: o.tool ?? "—" }) : tg("wp4.pdm.41", { n1: o.post });
}
export function outcomeLine(o: Outcome): string {
  if (o.kind === "learning") return learningLine(o);
  if (o.kind === "impact") return o.state === "pending" ? tg("wp4.wk.28") : impactLine(o.impact ?? "not_measured", o.evidence);
  return o.evidence ? tg("wp4.pdm.42", { n1: o.evidence }) : tg("wp4.pdm.43");
}
export const validMeetingUrl = (u: string) => /^https:\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:[0-9]+)?(\/[^\s<>"]*)?$/.test(u.trim()) && u.length <= 500;

export type PdFilter = { school?: string; from?: string; to?: string; teacher?: string; status?: string; specialty?: string };
/** Calendar day in Riyadh (YYYY-MM-DD); a UTC slice would move evening/early-morning records to the wrong day. */
export function riyadhDay(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
const inRange = (d: string | null | undefined, f: PdFilter) => !d || ((!f.from || riyadhDay(d) >= f.from) && (!f.to || riyadhDay(d) <= f.to));
const r2 = (n: number) => Math.round(n * 100) / 100;
export type PdReport = "dev" | "needs" | "programs" | "meetings";
/** The status filter belongs to the visible list only: needs (teachers view), plans (devplans) or programs. */
export function statusFor(view: PdView, list: PdView, f: PdFilter): PdFilter { return view === list ? f : { ...f, status: "" }; }
/** Filter lines printed on a report = only the filters that actually shaped its rows. */
export function reportFilters(kind: PdReport, view: PdView, f: PdFilter, names: { school?: string | undefined; teacher?: string | undefined }): string[] {
  const statusList: Record<PdView, [string, Record<string, string>]> = { teachers: [tg("wp4.pdm.44"), NEED_STATUS], devplans: [tg("wp4.pdm.45"), PLAN_STATUS], programs: [tg("wp4.pdm.46"), PROG_STATUS] };
  const people = kind === "dev" || kind === "needs";
  const statusApplies = !!f.status && (kind === "dev" || (kind === "needs" && view === "teachers") || (kind === "programs" && view === "programs"));
  const [sl, sm] = statusList[view];
  return [f.school && tg("wp4.lo.173", { n1: names.school ?? "" }), people && f.specialty && tg("wp4.pdm.47", { n1: f.specialty }), people && f.teacher && tg("wp4.pd.80", { n1: names.teacher ?? "" }),
    statusApplies && `${sl}: ${sm[f.status!] ?? f.status}`, (f.from || f.to) && tg("wp4.pdm.48", { n1: f.from || "…", n2: f.to || "…" })].filter(Boolean) as string[];
}
export function filterNeeds(n: Need[], f: PdFilter, spec: Record<string, string | null>) { return n.filter((x) => (!f.school || x.school_id === f.school) && (!f.teacher || x.teacher_id === f.teacher) && (!f.status || x.status === f.status) && (!f.specialty || spec[x.teacher_id] === f.specialty) && inRange(x.created_at, f)); }
export function filterPlans(p: DevPlan[], f: PdFilter, spec: Record<string, string | null>) { return p.filter((x) => (!f.school || x.school_id === f.school) && (!f.teacher || x.teacher_id === f.teacher) && (!f.status || x.status === f.status) && (!f.specialty || spec[x.teacher_id] === f.specialty) && inRange(x.updated_at, f)); }
export function filterPrograms(p: Program[], f: PdFilter) { return p.filter((x) => (!f.school || x.school_id === f.school) && (!f.status || x.status === f.status) && (!(f.from || f.to) || x.sessions.some((s) => inRange(s.starts_at, f)))); }

type Cell = string | number;
/** Report rows are built only from caller-scoped RPC lists; missing data is shown as unavailable, never invented. */
export function devReport(teachers: PdTeacher[], needs: Need[], plans: DevPlan[], programs: Program[], users: Record<string, string>): Cell[][] {
  return teachers.map((t) => {
    const ps = plans.filter((p) => p.teacher_id === t.id && p.status !== "superseded"); const cur = ps.find((p) => p.status === "approved") ?? ps[0];
    const acts = cur?.data.activities ?? []; const done = cur ? acts.filter((_, i) => lastState(cur.progress, i)?.state === "completed").length : 0;
    const u = t.user_id ?? users[t.id]; const hours = u ? r2(programs.reduce((n, g) => n + verifiedHours(g, u), 0)) : null;
    return [t.name, t.school, t.specialization ?? tg("wp4.pdm.49"), needs.filter((n) => n.teacher_id === t.id).length, cur ? tg("wp4.lo.138", { n1: PLAN_STATUS[cur.status], n2: cur.version }) : tg("wp4.pdm.50"), cur ? tg("wp4.lo.214", { n1: done, n2: acts.length }) : tg("wp4.pdm.49"), hours === null ? tg("wp4.pdm.49") : hours];
  });
}
export const DEV_HEAD = lkList(["wp4.evl.20", "wp4.evl.21", "wp4.rpt.163", "wp4.pd.12", "wp4.pdm.51", "wp4.pdm.52", "wp4.pdm.53"]);
export const NEED_HEAD = lkList(["wp4.evl.20", "wp4.evl.21", "wp4.sup.124", "wp4.pd.35", "wp4.rpt.95", "wp4.evl.88", "wp4.pdm.54", "wp4.rpt.98"]);
export function needRows(n: Need[]): Cell[][] { return n.map((x) => [x.teacher, x.school, x.domain, NEED_SOURCE[x.source] ?? x.source, PRIORITY[x.priority] ?? x.priority, NEED_STATUS[x.status] ?? x.status, x.creator, riyadhDay(x.created_at)]); }
export const PROG_HEAD = lkList(["wp4.pdm.55", "wp4.evl.21", "wp4.evl.88", "wp4.pdm.56", "wp4.pdm.57", "wp4.pdm.58", "wp4.pdm.53"]);
export function programRows(p: Program[]): Cell[][] {
  return p.map((g) => { const live = g.sessions.filter((s) => s.status === "scheduled"); const pres = g.enrollments.reduce((n, e) => n + e.attendance.filter((a) => a.status === "present").length, 0);
    return [g.title, g.school, PROG_STATUS[g.status] ?? g.status, live.length, g.enrollments.filter((e) => e.status === "registered").length, pres, r2(g.enrollments.reduce((n, e) => n + verifiedHours(g, e.user_id), 0))]; });
}
export const MEET_HEAD = lkList(["wp4.pd.212", "wp4.evl.21", "wp4.lo.162", "wp4.pdm.59", "wp4.pdm.60", "wp4.lo.185", "wp4.rpt.139", "wp4.pdm.61", "wp4.evl.88"]);
const LINK_KIND: Record<string, string> = lkMap({ plan: "wp4.pd.214", need: "wp4.pd.215", visit: "wp4.pdm.62", program: "wp4.pd.216" });
/** Counts of linked items per kind, e.g. «خطة 2، زيارة 1»; «لا روابط» when none. */
export function linkSummary(l: { kind: string }[]): string {
  const c: Record<string, number> = {}; for (const x of l) c[x.kind] = (c[x.kind] ?? 0) + 1;
  const out = ["plan", "need", "visit", "program"].filter((k) => c[k]).map((k) => `${LINK_KIND[k]} ${c[k]}`); return out.length ? out.join(tg("wp4.sup.41")) : tg("wp4.pdm.63");
}
export function meetingRows(m: PdMeeting[]): Cell[][] {
  return m.flatMap((x) => { const mn = x.minutes ? (x.minutes.status === "confirmed" ? tg("wp4.pd.207", { n1: x.minutes.version }) : tg("wp4.pdm.64")) : tg("wp4.pd.208");
    const ln = linkSummary(x.links);
    return x.tasks.length ? x.tasks.map((t) => [x.title, x.school, riyadhDay(x.starts_at), mn, ln, t.title, t.assignee, t.due ?? "—", t.status === "done" ? tg("wp4.rpt.3") : tg("wp4.rpt.174")]) : [[x.title, x.school, riyadhDay(x.starts_at), mn, ln, tg("wp4.pdm.65"), "—", "—", "—"]]; });
}
