import { getLang, localeOf } from "@/i18n/core";
import { tr } from "../../../../i18n/tr";
import { lazy } from "../../../../i18n/lazyobj";
// الإشراف التربوي (sv_*): النموذج المشترك. مصدر الويب: src/components/supervision/model.ts (missingFields تطابق private._sv_missing على الخادم).
export type FieldType = "text" | "textarea" | "date" | "datetime" | "number" | "select" | "goals" | "actions" | "recs" | "list" | "indicators";
export type SvField = { key: string; label: string; type: FieldType; required?: boolean; options?: string[]; when?: { field: string; eq?: string; in?: string[] }; help?: string; example?: string; items?: { code: string; label: string; look_for?: string }[]; levels?: string[]; level_desc?: Record<string, string>; evidence?: "required" | "optional"; private?: boolean };
export type SvSpec = { sections: { title: string; fields: SvField[] }[]; teacher?: boolean; ack?: boolean; embedded?: boolean; create?: string[]; approve?: string; autofill?: string[]; sv3_plan?: boolean; steps?: boolean; print?: { section_breaks?: boolean } };
export type SvRef = { kind: "saudi" | "intl" | "internal"; issuer: string; title: string; version: string; url?: string; checked_on: string; use: string; limits: string };
export type SvSource = { type: "official" | "internal"; issuer?: string; title?: string; version?: string; url?: string; checked_on?: string; limits?: string; note?: string; refs?: SvRef[] };
export type SvForm = { id: string; org_id: string | null; school_id: string | null; school?: string | null; key: string; version: number; title: string; purpose: string; kind: string; source: SvSource; spec: SvSpec; roles: Record<string, string>; acceptance: string; outputs: string; status: "draft" | "review" | "published" | "archived"; rev: number; creator: string; publisher: string | null; published_at: string | null; return_reason: string | null; can_edit: boolean; can_publish: boolean; created_by: string | null; is_template?: boolean; usable?: boolean; can_adopt?: boolean; adopter?: string | null; adopted_at?: string | null; based_on?: string | null };
export type SvSchool = { id: string; name: string; principal: boolean; can_assign: boolean; supervisor: boolean; teacher: boolean; dept_head: boolean; approver: boolean };
export type SvMe = { owner: boolean; forms_admin: boolean; schools: SvSchool[]; live: { id: string; school_id: string; teacher_ids: string[]; ends_at: string }[]; now: string };
export type Named = { id: string; name: string };
export type SvAssignment = { id: string; school_id: string; school: string; supervisor_id: string; supervisor: string; teacher_ids: string[]; course_ids: string[]; subject_ids: string[]; teachers: Named[]; courses: Named[]; subjects: Named[]; starts_at: string; ends_at: string; reason: string; cancel_reason: string | null; state: "current" | "future" | "ended" | "cancelled"; rev: number; created_by_name: string; updated_by_name: string; can_manage: boolean; handover: number };
export type SvRecordStatus = "draft" | "submitted" | "needs_info" | "approved";
export type SvRecord = { id: string; school_id: string; school: string; form_key: string; form_version: number; title: string; author: string; author_id: string; handler: string | null; teacher: string | null; teacher_id: string | null; status: SvRecordStatus; needs_reason: string | null; submitted_at: string | null; approved_at: string | null; approver: string | null; teacher_ack_at: string | null; teacher_comment: string | null; teacher_comment_at: string | null; rev: number; updated_at: string; can_work: boolean; can_approve: boolean; can_reopen: boolean; is_teacher: boolean; needs_handover: boolean; assignment_id: string | null };
export type SvRecordFull = SvRecord & { data: Record<string, unknown>; form_snapshot: { title: string; purpose: string; spec: SvSpec; source: SvSource; acceptance: string }; missing: string[]; private_hidden?: boolean; events: { action: string; actor: string; at: string; details: Record<string, unknown> | null }[] };
export type SvDelegation = { id: string; kind: "assign" | "forms" | "approve" | "read"; school_id: string | null; school: string | null; delegate: string; granter?: string; form_key: string | null; record_id: string | null; assignment_id: string | null; starts_at: string; ends_at: string; reason: string; revoked_at: string | null; live: boolean };

export const REC_STATUS: Record<SvRecordStatus, string> = lazy(() => ({ draft: tr("wp5.model.1"), submitted: tr("wp5.model.2"), needs_info: tr("wp5.model.3"), approved: tr("wp5.model.4") }));
export const ASG_STATE: Record<SvAssignment["state"], string> = lazy(() => ({ current: tr("wp5.model.5"), future: tr("wp5.model.6"), ended: tr("wp5.model.7"), cancelled: tr("wp5.model.8") }));
export const FORM_STATUS: Record<SvForm["status"], string> = lazy(() => ({ draft: tr("wp5.model.1"), review: tr("wp5.model.9"), published: tr("wp5.model.10"), archived: tr("wp5.model.11") }));
export const DELEG_KIND: Record<SvDelegation["kind"], string> = lazy(() => ({ assign: tr("wp5.model.12"), forms: tr("wp5.model.13"), approve: tr("wp5.model.14"), read: tr("wp5.model.15") }));
export const ACTION_LABEL: Record<string, string> = lazy(() => ({ create: tr("wp5.model.16"), save: tr("wp5.model.17"), update: tr("wp5.model.18"), submit: tr("wp5.model.19"), request_info: tr("wp5.model.20"), approve: tr("wp5.model.21"), reopen: tr("wp5.model.22"), ack: tr("wp5.model.23"), comment: tr("wp5.model.24"), handover: tr("wp5.model.25"), end: tr("wp5.model.26"), cancel: tr("wp5.model.27"), grant: tr("wp5.model.28"), revoke: tr("wp5.model.27"), draft: tr("wp5.model.29"), review: tr("wp5.model.30"), return: tr("wp5.model.31"), publish: tr("wp5.model.32"), archive: tr("wp5.model.33"), adopt: tr("wp5.model.34") }));
export const NL = "nl", NA = "na";

const blank = (v: unknown) => v === null || v === undefined || (typeof v === "string" ? v.trim() === "" : typeof v === "object" ? false : String(v).trim() === "");
const s = (v: unknown) => (typeof v === "string" ? v.trim() : v === null || v === undefined ? "" : String(v));
export function shown(f: SvField, data: Record<string, unknown>): boolean {
  if (!f.when) return true; const v = s(data[f.when.field]);
  return f.when.in ? f.when.in.includes(v) : v === (f.when.eq ?? "");
}
/** الناقص قبل الإرسال بنفس ترتيب الخادم وصياغته (المسودة قد تكون ناقصة). */
export function missingFields(spec: SvSpec, data: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const sec of spec.sections ?? []) for (const f of sec.fields ?? []) {
    if (!shown(f, data) || !f.required) continue;
    const v = data[f.key]; const arr = Array.isArray(v) ? (v as Record<string, unknown>[]) : null;
    if (f.type === "goals") { if (!arr?.length) out.push(f.label); else arr.forEach((it, i) => { if (spec.sv3_plan) { if (!s(it["goal"]) || !s(it["indicator"]) || !s(it["owner"]) || !s(it["due"])) out.push(tr("wp5.model.35", { label: f.label, v1: i + 1 })); } else if (!s(it["goal"]) || !s(it["indicator"]) || !s(it["baseline"]) || !s(it["target"])) out.push(tr("wp5.model.36", { label: f.label, v1: i + 1 })); }); }
    else if (f.type === "actions") { if (!arr?.length) out.push(f.label); else arr.forEach((it, i) => { if (!s(it["action"]) || !s(it["owner"]) || !s(it["due"]) || !s(it["evidence"])) out.push(tr("wp5.model.37", { label: f.label, v1: i + 1 })); }); }
    else if (f.type === "recs") { if (!arr?.length) out.push(f.label); else arr.forEach((it, i) => { if (!s(it["text"]) || !s(it["follow_due"])) out.push(tr("wp5.model.38", { label: f.label, v1: i + 1 })); }); }
    else if (f.type === "list") { if (!Array.isArray(v) || !(v as unknown[]).some((x) => s(x) !== "")) out.push(f.label); }
    else if (f.type === "indicators") {
      const m = (v ?? {}) as Record<string, { level?: string; state?: string; reason?: string }>;
      for (const it of f.items ?? []) { const e = m[it.code];
        if (!e || (!s(e.level) && e.state !== NL && e.state !== NA)) out.push(`${f.label}: ${it.label}`);
        else if (e.state === NA && !s(e.reason)) out.push(tr("wp5.model.39", { label: f.label, label2: it.label })); }
    } else if (blank(v)) out.push(f.label);
  }
  for (const sec of spec.sections ?? []) for (const f of sec.fields ?? []) {
    if (f.type !== "indicators" || f.evidence !== "required" || !shown(f, data)) continue;
    const m = (data[f.key] ?? {}) as Record<string, { level?: string; evidence?: string }>;
    for (const it of f.items ?? []) { const e = m[it.code]; if (e && typeof e === "object" && s(e.level) && !s(e.evidence)) out.push(tr("wp5.model.40", { label: f.label, label2: it.label })); }
  }
  return out;
}
/** الأدوار التي يستطيع بها المستخدم إنشاء سجل من النموذج في الفرع (يطابق sv_rec_save). */
export function canCreate(spec: SvSpec, sc: SvSchool | undefined): boolean {
  if (!sc || spec.embedded) return false; const r = spec.create ?? [];
  return (r.includes("supervisor") && sc.supervisor) || (r.includes("principal") && sc.principal) || (r.includes("teacher") && sc.teacher) || (r.includes("dept_head") && sc.dept_head);
}
/** الرياض UTC+3 طوال العام. */
export function riyadhParts(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: "", time: "" }; const d = new Date(new Date(iso).getTime() + 3 * 3600_000).toISOString(); return { date: d.slice(0, 10), time: d.slice(11, 16) };
}
export function fromRiyadh(date: string, time: string): string | null { return date ? new Date(`${date}T${time || "00:00"}:00+03:00`).toISOString() : null; }
export function riyadhText(iso: string | null | undefined): string {
  if (!iso) return "—"; return new Intl.DateTimeFormat(localeOf(getLang(), true), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) + tr("wp5.model.41");
}
export const recordNo = (id: string) => `SV-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
export const sourceLine = (src: SvSource) => (src.type === "official" ? tr("wp5.model.42", { title: (src.title) ?? "", issuer: (src.issuer) ?? "" }) : src.refs?.length ? tr("wp5.model.43") : tr("wp5.model.44"));
