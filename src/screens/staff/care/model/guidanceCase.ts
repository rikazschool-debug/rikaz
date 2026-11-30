
import { t as tt } from "../../../../i18n";
import { lazy } from "../../../../i18n/wp7.lazy";

// مصدر الويب: components/guidance/case-model.ts
/** Case rules mirror private.edu_case_check. */
/** Case rules mirror private.edu_case_check. */
export const CASE_STATUS: Record<string, string> = lazy(() => ({ draft: tt("mGuidCase.1"), open: tt("mGuidCase.2"), following: tt("mGuidCase.3"), closed: tt("mGuidCase.4") }));
export const CASE_SOURCE: Record<string, string> = lazy(() => ({ referral: tt("mGuidCase.5"), observation: tt("mGuidCase.6"), guardian: tt("mGuidCase.7"), self: tt("mGuidCase.8"), administration: tt("mGuidCase.9"), other: tt("mGuidCase.10") }));
export const CASE_TRACK: Record<string, string> = lazy(() => ({ school: tt("mGuidCase.11"), specialist: tt("mGuidCase.12") }));
export const CASE_OUTCOME: Record<string, string> = lazy(() => ({ improved: tt("mGuidCase.13"), partial: tt("mGuidCase.14"), no_change: tt("mGuidCase.15"), referred_out: tt("mGuidCase.16") }));
export type CaseGoal = { actions: string; owner: string; due: string; indicator: string };
export type CasePlan = { source?: string; referral_id?: string; facts?: string; statements?: string; assessment?: string; strengths?: string; supports?: string; track?: string; reports?: { source: string; date: string; recommendations: string }[]; goal_details?: CaseGoal[]; outcome?: string; close_reason?: string; reopen_reason?: string };
export function caseIssues(d: { description: string; goals: string[]; plan: CasePlan }, status: string, old?: string): string[] {
  const o: string[] = []; const p = d.plan;
  if ((p.reports ?? []).some((r) => !r.source.trim() || !r.date)) o.push(tt("mGuidCase.17"));
  if (old === "closed" && status !== "closed" && (p.reopen_reason ?? "").trim().length < 3) o.push(tt("mGuidCase.18"));
  if (status === "draft") return o;
  if (d.description.trim().length < 10) o.push(tt("mGuidCase.19"));
  if ((p.assessment ?? "").trim().length < 10) o.push(tt("mGuidCase.20"));
  if (!d.goals.length || (p.goal_details ?? []).length !== d.goals.length) o.push(tt("mGuidCase.21"));
  (p.goal_details ?? []).forEach((g, i) => { if (!g.actions.trim() || !g.owner.trim() || !g.due || !g.indicator.trim()) o.push(tt("mGuidCase.22", { v0: i + 1 })); });
  if (status === "closed" && (!p.outcome || (p.close_reason ?? "").trim().length < 3)) o.push(tt("mGuidCase.23"));
  return o;
}
export const SESSION_STATUS: Record<string, string> = lazy(() => ({ planned: tt("mGuidCase.24"), done: tt("mGuidCase.25"), missed: tt("mGuidCase.26"), cancelled: tt("mGuidCase.27") }));
export const SESSION_MODE: Record<string, string> = lazy(() => ({ individual: tt("mGuidCase.28"), group: tt("mGuidCase.29") }));
export const PROGRESS: Record<string, string> = lazy(() => ({ in_progress: tt("mGuidCase.30"), partial: tt("mGuidCase.31"), achieved: tt("mGuidCase.32"), not_achieved: tt("mGuidCase.33") }));
export const DOC_TYPE: Record<string, string> = lazy(() => ({ report: tt("mGuidCase.34"), observation: tt("mGuidCase.35"), work_sample: tt("mGuidCase.36"), correspondence: tt("mGuidCase.37"), other: tt("mGuidCase.10") }));
/** Mirrors private.edu_case_follow: activity never counts as improvement. */
/** Mirrors private.edu_case_follow: activity never counts as improvement. */
export function followIssues(f: { goal: string; progress: string; note: string }): string[] {
  const o: string[] = []; const n = f.note.trim();
  if (f.goal !== "" && !PROGRESS[f.progress]) o.push(tt("mGuidCase.38"));
  if (n.length < 3) o.push(tt("mGuidCase.39"));
  if (f.goal !== "" && f.progress === "achieved" && n.length < 15) o.push(tt("mGuidCase.40"));
  return o;
}
/** Mirrors private.edu_case_session_save date/topic rules. */
/** Mirrors private.edu_case_session_save date/topic rules. */
export function sessionIssues(s: { mode: string; caseCount: number; status: string; date: string; topic: string; activity: string }, today: string): string[] {
  const o: string[] = [];
  if (s.mode === "individual" && s.caseCount !== 1) o.push(tt("mGuidCase.41"));
  if (s.mode === "group" && (s.caseCount < 2 || s.caseCount > 30)) o.push(tt("mGuidCase.42"));
  if (s.mode === "group" && s.topic.trim().length < 2) o.push(tt("mGuidCase.43"));
  if (!s.date) o.push(tt("mGuidCase.44"));
  else if (s.status === "planned" && s.date < today) o.push(tt("mGuidCase.45"));
  else if (s.status === "done" && s.date > today) o.push(tt("mGuidCase.46"));
  if (s.activity.trim().length < 2) o.push(tt("mGuidCase.47"));
  return o;
}
export const PROGRAM_KIND: Record<string, string> = lazy(() => ({ preventive: tt("mGuidCase.48"), developmental: tt("mGuidCase.49"), remedial: tt("mGuidCase.50") }));
export const PROGRAM_DOMAIN: Record<string, string> = lazy(() => ({ academic: tt("mGuidCase.51"), behavioral: tt("mGuidCase.52"), social: tt("mGuidCase.53"), psychological: tt("mGuidCase.54"), health: tt("mGuidCase.55"), vocational: tt("mGuidCase.56"), other: tt("mGuidCase.10") }));
export const PROGRAM_STATUS: Record<string, string> = lazy(() => ({ planned: tt("mGuidCase.57"), in_progress: tt("mGuidCase.58"), done: tt("mGuidCase.59"), cancelled: tt("mGuidCase.60") }));
export type Program = { id: string; kind: string; domain: string; title: string; target: string; objectives: string; activities: string; indicator: string; start_date: string; end_date: string; status: string; outcome: string; participants: number | null; reason: string; rev: number; owner_name: string; events: { action: string; created_at: string; actor_name: string }[] };
/** Mirrors private._edu_prog_check. */
/** Mirrors private._edu_prog_check. */
export function programIssues(p: { kind: string; domain: string; title: string; objectives: string; indicator: string; start_date: string; end_date: string }): string[] {
  const o: string[] = [];
  if (!PROGRAM_KIND[p.kind]) o.push(tt("mGuidCase.61"));
  if (!PROGRAM_DOMAIN[p.domain]) o.push(tt("mGuidCase.62"));
  if (p.title.trim().length < 3) o.push(tt("mGuidCase.63"));
  if (p.objectives.trim().length < 10) o.push(tt("mGuidCase.64"));
  if (p.indicator.trim().length < 3) o.push(tt("mGuidCase.65"));
  if (!p.start_date || !p.end_date || p.end_date < p.start_date) o.push(tt("mGuidCase.66"));
  else if ((Date.parse(p.end_date) - Date.parse(p.start_date)) / 86400000 > 366) o.push(tt("mGuidCase.67"));
  return o;
}
/** School year window (Sep 1 → Aug 31) containing the given date. */
/** School year window (Sep 1 → Aug 31) containing the given date. */
export function schoolYear(today: string): { from: string; to: string } {
  const y = Number(today.slice(0, 4)); const start = today.slice(5) >= "09-01" ? y : y - 1;
  return { from: `${start}-09-01`, to: `${start + 1}-08-31` };
}
/** Statistics hide small counts (-1) for non-counselor viewers. */
/** Statistics hide small counts (-1) for non-counselor viewers. */
export const countLabel = (n: number) => (n === -1 ? tt("mGuidCase.68") : String(n));
