import { lz, tr } from "./edu";
// مصدر الويب: components/guidance/model.ts
/** Referral rules. Statuses must match public._edu_validate (kind referral); refIssues mirrors private._edu_ref_check. */
export const REF_STATUS: Record<string, string> = lz({ draft: "wp6.1233", sent: "wp6.1232", triage: "wp6.713", accepted: "wp6.1231", needs_info: "wp6.711", closed: "wp6.636" });
export const REF_TONE: Record<string, string> = { draft: "bg-muted text-muted-foreground", sent: "bg-primary/10 text-primary", triage: "bg-secondary text-secondary-foreground", accepted: "bg-primary/15 text-primary", needs_info: "bg-accent text-accent-foreground", closed: "bg-muted text-muted-foreground" };
export const REF_CONTEXT: Record<string, string> = lz({ class: "wp6.1455", break: "wp6.1456", online: "wp6.1457", activity: "wp6.1458", other: "wp6.1459" });
export const REF_FREQUENCY: Record<string, string> = lz({ once: "wp6.1460", repeated: "wp6.1461", ongoing: "wp6.1462" });
export const REF_EVENT: Record<string, string> = lz({ create: "wp6.1463", update: "wp6.1464", ref_triage: "wp6.699", ref_accept: "wp6.698", ref_needs_info: "wp6.141", ref_close: "wp6.1171", ref_reopen: "wp6.053", ref_tips: "wp6.1465", ref_open_case: "wp6.1466" });
export type RefPlan = { observed_on?: string; context?: string; frequency?: string; prior_support?: string; class_tips?: string; request_note?: string; close_reason?: string; case_id?: string };
export type RefDraft = { description: string; plan: RefPlan };

/** Issues that block sending (drafts may be saved with any of these open). */
export function refIssues(d: RefDraft, today: string): string[] {
  const out: string[] = [];
  if (d.description.trim().length < 10) out.push(tr("wp6.1467"));
  if (!d.plan.observed_on) out.push(tr("wp6.1468"));
  else if (d.plan.observed_on > today) out.push(tr("wp6.1469"));
  return out;
}
/** Which counselor actions the server allows from a status (mirrors private.edu_ref_act). */
export function refActions(status: string, hasCase: boolean): string[] {
  const a: string[] = [];
  if (status === "sent") a.push("triage");
  if (status === "sent" || status === "triage") a.push("accept", "needs_info");
  if (!hasCase && ["sent", "triage", "accepted"].includes(status)) a.push("open_case");
  if (!["draft", "closed"].includes(status)) a.push("tips", "close");
  if (status === "closed") a.push("reopen");
  return a;
}
