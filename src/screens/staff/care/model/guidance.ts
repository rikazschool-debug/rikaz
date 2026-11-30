
import { t as tt } from "../../../../i18n";
import { lazy } from "../../../../i18n/wp7.lazy";

// مصدر الويب: components/guidance/model.ts
/** Referral rules. Statuses must match public._edu_validate (kind referral); refIssues mirrors private._edu_ref_check. */
/** Referral rules. Statuses must match public._edu_validate (kind referral); refIssues mirrors private._edu_ref_check. */
export const REF_STATUS: Record<string, string> = lazy(() => ({ draft: tt("mGuid.1"), sent: tt("mGuid.2"), triage: tt("mGuid.3"), accepted: tt("mGuid.4"), needs_info: tt("mGuid.5"), closed: tt("mGuid.6") }));
export const REF_TONE: Record<string, string> = { draft: "bg-muted text-muted-foreground", sent: "bg-primary/10 text-primary", triage: "bg-secondary text-secondary-foreground", accepted: "bg-primary/15 text-primary", needs_info: "bg-accent text-accent-foreground", closed: "bg-muted text-muted-foreground" };
export const REF_CONTEXT: Record<string, string> = lazy(() => ({ class: tt("mGuid.7"), break: tt("mGuid.8"), online: tt("mGuid.9"), activity: tt("mGuid.10"), other: tt("mGuid.11") }));
export const REF_FREQUENCY: Record<string, string> = lazy(() => ({ once: tt("mGuid.12"), repeated: tt("mGuid.13"), ongoing: tt("mGuid.14") }));
export const REF_EVENT: Record<string, string> = lazy(() => ({ create: tt("mGuid.15"), update: tt("mGuid.16"), ref_triage: tt("mGuid.17"), ref_accept: tt("mGuid.18"), ref_needs_info: tt("mGuid.19"), ref_close: tt("mGuid.20"), ref_reopen: tt("mGuid.21"), ref_tips: tt("mGuid.22"), ref_open_case: tt("mGuid.23") }));
export type RefPlan = { observed_on?: string; context?: string; frequency?: string; prior_support?: string; class_tips?: string; request_note?: string; close_reason?: string; case_id?: string };
export type RefDraft = { description: string; plan: RefPlan };

/** Issues that block sending (drafts may be saved with any of these open). */
/** Issues that block sending (drafts may be saved with any of these open). */
export function refIssues(d: RefDraft, today: string): string[] {
  const out: string[] = [];
  if (d.description.trim().length < 10) out.push(tt("mGuid.24"));
  if (!d.plan.observed_on) out.push(tt("mGuid.25"));
  else if (d.plan.observed_on > today) out.push(tt("mGuid.26"));
  return out;
}
/** Which counselor actions the server allows from a status (mirrors private.edu_ref_act). */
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
