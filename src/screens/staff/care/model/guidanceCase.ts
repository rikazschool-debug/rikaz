import { lz, tr } from "./edu";
// مصدر الويب: components/guidance/case-model.ts
/** Case rules mirror private.edu_case_check. */
export const CASE_STATUS: Record<string, string> = lz({ draft: "wp6.1233", open: "wp6.638", following: "wp6.637", closed: "wp6.636" });
export const CASE_SOURCE: Record<string, string> = lz({ referral: "wp6.1470", observation: "wp6.1471", guardian: "wp6.1472", self: "wp6.1287", administration: "wp6.1288", other: "wp6.863" });
export const CASE_TRACK: Record<string, string> = lz({ school: "wp6.1473", specialist: "wp6.1474" });
export const CASE_OUTCOME: Record<string, string> = lz({ improved: "wp6.1475", partial: "wp6.1476", no_change: "wp6.1477", referred_out: "wp6.1478" });
export type CaseGoal = { actions: string; owner: string; due: string; indicator: string };
export type CasePlan = { source?: string; referral_id?: string; facts?: string; statements?: string; assessment?: string; strengths?: string; supports?: string; track?: string; reports?: { source: string; date: string; recommendations: string }[]; goal_details?: CaseGoal[]; outcome?: string; close_reason?: string; reopen_reason?: string };
export function caseIssues(d: { description: string; goals: string[]; plan: CasePlan }, status: string, old?: string): string[] {
  const o: string[] = []; const p = d.plan;
  if ((p.reports ?? []).some((r) => !r.source.trim() || !r.date)) o.push(tr("wp6.1479"));
  if (old === "closed" && status !== "closed" && (p.reopen_reason ?? "").trim().length < 3) o.push(tr("wp6.1480"));
  if (status === "draft") return o;
  if (d.description.trim().length < 10) o.push(tr("wp6.1481"));
  if ((p.assessment ?? "").trim().length < 10) o.push(tr("wp6.1482"));
  if (!d.goals.length || (p.goal_details ?? []).length !== d.goals.length) o.push(tr("wp6.1483"));
  (p.goal_details ?? []).forEach((g, i) => { if (!g.actions.trim() || !g.owner.trim() || !g.due || !g.indicator.trim()) o.push(tr("wp6.1484", { p1: i + 1 })); });
  if (status === "closed" && (!p.outcome || (p.close_reason ?? "").trim().length < 3)) o.push(tr("wp6.1485"));
  return o;
}
export const SESSION_STATUS: Record<string, string> = lz({ planned: "wp6.465", done: "wp6.1486", missed: "wp6.541", cancelled: "wp6.1487" });
export const SESSION_MODE: Record<string, string> = lz({ individual: "wp6.094", group: "wp6.095" });
export const PROGRESS: Record<string, string> = lz({ in_progress: "wp6.1488", partial: "wp6.1489", achieved: "wp6.1490", not_achieved: "wp6.1421" });
export const DOC_TYPE: Record<string, string> = lz({ report: "wp6.1491", observation: "wp6.1492", work_sample: "wp6.1493", correspondence: "wp6.1494", other: "wp6.863" });
/** Mirrors private.edu_case_follow: activity never counts as improvement. */
export function followIssues(f: { goal: string; progress: string; note: string }): string[] {
  const o: string[] = []; const n = f.note.trim();
  if (f.goal !== "" && !PROGRESS[f.progress]) o.push(tr("wp6.1495"));
  if (n.length < 3) o.push(tr("wp6.1496"));
  if (f.goal !== "" && f.progress === "achieved" && n.length < 15) o.push(tr("wp6.1497"));
  return o;
}
/** Mirrors private.edu_case_session_save date/topic rules. */
export function sessionIssues(s: { mode: string; caseCount: number; status: string; date: string; topic: string; activity: string }, today: string): string[] {
  const o: string[] = [];
  if (s.mode === "individual" && s.caseCount !== 1) o.push(tr("wp6.1498"));
  if (s.mode === "group" && (s.caseCount < 2 || s.caseCount > 30)) o.push(tr("wp6.1499"));
  if (s.mode === "group" && s.topic.trim().length < 2) o.push(tr("wp6.1500"));
  if (!s.date) o.push(tr("wp6.1501"));
  else if (s.status === "planned" && s.date < today) o.push(tr("wp6.1502"));
  else if (s.status === "done" && s.date > today) o.push(tr("wp6.1503"));
  if (s.activity.trim().length < 2) o.push(tr("wp6.1504"));
  return o;
}
export const PROGRAM_KIND: Record<string, string> = lz({ preventive: "wp6.1505", developmental: "wp6.1506", remedial: "wp6.1507" });
export const PROGRAM_DOMAIN: Record<string, string> = lz({ academic: "wp6.1508", behavioral: "wp6.1509", social: "wp6.1510", psychological: "wp6.1511", health: "wp6.1512", vocational: "wp6.1513", other: "wp6.863" });
export const PROGRAM_STATUS: Record<string, string> = lz({ planned: "wp6.1514", in_progress: "wp6.1515", done: "wp6.1516", cancelled: "wp6.1402" });
export type Program = { id: string; kind: string; domain: string; title: string; target: string; objectives: string; activities: string; indicator: string; start_date: string; end_date: string; status: string; outcome: string; participants: number | null; reason: string; rev: number; owner_name: string; events: { action: string; created_at: string; actor_name: string }[] };
/** Mirrors private._edu_prog_check. */
export function programIssues(p: { kind: string; domain: string; title: string; objectives: string; indicator: string; start_date: string; end_date: string }): string[] {
  const o: string[] = [];
  if (!PROGRAM_KIND[p.kind]) o.push(tr("wp6.1517"));
  if (!PROGRAM_DOMAIN[p.domain]) o.push(tr("wp6.1518"));
  if (p.title.trim().length < 3) o.push(tr("wp6.1519"));
  if (p.objectives.trim().length < 10) o.push(tr("wp6.1520"));
  if (p.indicator.trim().length < 3) o.push(tr("wp6.1521"));
  if (!p.start_date || !p.end_date || p.end_date < p.start_date) o.push(tr("wp6.1522"));
  else if ((Date.parse(p.end_date) - Date.parse(p.start_date)) / 86400000 > 366) o.push(tr("wp6.1523"));
  return o;
}
/** School year window (Sep 1 → Aug 31) containing the given date. */
export function schoolYear(today: string): { from: string; to: string } {
  const y = Number(today.slice(0, 4)); const start = today.slice(5) >= "09-01" ? y : y - 1;
  return { from: `${start}-09-01`, to: `${start + 1}-08-31` };
}
/** Statistics hide small counts (-1) for non-counselor viewers. */
export const countLabel = (n: number) => (n === -1 ? tr("wp6.1524") : String(n));
