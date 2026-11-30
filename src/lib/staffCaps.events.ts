import type { Answers, AdmCalRow, CalRow, EvtCaps, Field, GvCaps, GvVisit, Kind } from "../api/staff-events";

import { tr } from "../i18n/tr";
import { lazy } from "../i18n/lazyobj";
/**
 * ws/07: دوال صرفة تطابق الويب (src/components/events/shared.tsx و family-visits/shared.tsx).
 * الصلاحيات تأتي من الخادم: evt_caps (evt_trips/evt_general/evt_courses.* + التفويض) وgv_caps (guardian_visits.view|manage|settings|reception).
 */

export const KIND: Record<Kind, string> = lazy(() => ({ trip: tr("wp5b.staffCaps.events.1"), general: tr("wp5b.staffCaps.events.2"), course: tr("wp5b.staffCaps.events.3") }));
export const KIND_PLURAL: Record<Kind, string> = lazy(() => ({ trip: tr("wp5b.staffCaps.events.4"), general: tr("wp5b.staffCaps.events.5"), course: tr("wp5b.staffCaps.events.6") }));
export const ITEM_STATUS: Record<string, [string, "muted" | "amber" | "mint" | "danger"]> = lazy(() => ({
  draft: [tr("wp5b.staffCaps.events.7"), "muted"], published: [tr("wp5b.staffCaps.events.8"), "mint"], cancelled: [tr("wp5b.staffCaps.events.9"), "danger"], completed: [tr("wp5b.staffCaps.events.10"), "muted"], archived: [tr("wp5b.staffCaps.events.11"), "muted"],
}));
export const REG_STATE: Record<string, string> = lazy(() => ({
  open: tr("wp5b.staffCaps.events.12"), closed: tr("wp5b.staffCaps.events.13"), not_yet: tr("wp5b.staffCaps.events.14"), ended: tr("wp5b.staffCaps.events.15"), no_form: tr("wp5b.staffCaps.events.16"), draft: tr("wp5b.staffCaps.events.7"), cancelled: tr("wp5b.staffCaps.events.9"),
}));
export const APP_STATUS: Record<string, [string, "muted" | "amber" | "mint" | "danger"]> = lazy(() => ({
  new: [tr("wp5b.staffCaps.events.17"), "amber"], review: [tr("wp5b.staffCaps.events.18"), "amber"], info_needed: [tr("wp5b.staffCaps.events.19"), "amber"], accepted: [tr("wp5b.staffCaps.events.20"), "mint"], rejected: [tr("wp5b.staffCaps.events.21"), "danger"], cancelled: [tr("wp5b.staffCaps.events.22"), "muted"],
}));
export const AUDIENCE: Record<string, string> = lazy(() => ({ internal: tr("wp5b.staffCaps.events.23"), external: tr("wp5b.staffCaps.events.24"), both: tr("wp5b.staffCaps.events.25") }));
export const MODE: Record<string, string> = lazy(() => ({ in_person: tr("wp5b.staffCaps.events.26"), online: tr("wp5b.staffCaps.events.27"), hybrid: tr("wp5b.staffCaps.events.28") }));
export const ATT: Record<string, string> = lazy(() => ({ present: tr("wp5b.staffCaps.events.29"), late: tr("wp5b.staffCaps.events.30"), absent: tr("wp5b.staffCaps.events.31"), excused: tr("wp5b.staffCaps.events.32") }));
export const CATEGORY: Record<string, string> = lazy(() => ({ internal: tr("wp5b.staffCaps.events.33"), external: tr("wp5b.staffCaps.events.34") }));
export const SOURCE: Record<string, string> = lazy(() => ({ link: tr("wp5b.staffCaps.events.35"), account: tr("wp5b.staffCaps.events.36"), target: tr("wp5b.staffCaps.events.37") }));
export const FIELD_KIND: Record<Field["kind"], string> = lazy(() => ({
  section: tr("wp5b.staffCaps.events.38"), text: tr("wp5b.staffCaps.events.39"), textarea: tr("wp5b.staffCaps.events.40"), number: tr("wp5b.staffCaps.events.41"), date: tr("wp5b.staffCaps.events.42"), phone: tr("wp5b.staffCaps.events.43"), email: tr("wp5b.staffCaps.events.44"), select: tr("wp5b.staffCaps.events.45"), multi: tr("wp5b.staffCaps.events.46"), checkbox: tr("wp5b.staffCaps.events.47"), file: tr("wp5b.staffCaps.events.48"),
}));
export const ROLE: Record<string, string> = lazy(() => ({ name: tr("wp5b.staffCaps.events.49"), phone: tr("wp5b.staffCaps.events.50"), email: tr("wp5b.staffCaps.events.51"), birth_date: tr("wp5b.staffCaps.events.52"), guardian_name: tr("wp5b.staffCaps.events.53") }));
export const STAFF_CAPS: Record<string, string> = lazy(() => ({ edit: tr("wp5b.staffCaps.events.54"), apps: tr("wp5b.staffCaps.events.55"), decide: tr("wp5b.staffCaps.events.56"), attend: tr("wp5b.staffCaps.events.57") }));
export const ACCEPT: Record<string, string> = lazy(() => ({ pdf: "PDF", image: tr("wp5b.staffCaps.events.58"), doc: "Word", sheet: "Excel" }));
export const LOG: Record<string, string> = lazy(() => ({
  create: tr("wp5b.staffCaps.events.59"), edit: tr("wp5b.staffCaps.events.60"), publish: tr("wp5b.staffCaps.events.61"), open_reg: tr("wp5b.staffCaps.events.62"), close_reg: tr("wp5b.staffCaps.events.63"), cancel: tr("wp5b.staffCaps.events.64"), complete: tr("wp5b.staffCaps.events.65"), archive: tr("wp5b.staffCaps.events.66"),
  link_enable: tr("wp5b.staffCaps.events.67"), link_disable: tr("wp5b.staffCaps.events.68"), link_renew: tr("wp5b.staffCaps.events.69"), staff_set: tr("wp5b.staffCaps.events.70"), staff_remove: tr("wp5b.staffCaps.events.71"),
  form_publish: tr("wp5b.staffCaps.events.72"), form_copy: tr("wp5b.staffCaps.events.73"), consent: tr("wp5b.staffCaps.events.74"), attend: tr("wp5b.staffCaps.events.75"),
  submit: tr("wp5b.staffCaps.events.76"), review: tr("wp5b.staffCaps.events.77"), info: tr("wp5b.staffCaps.events.78"), accept: tr("wp5b.staffCaps.events.79"), reject: tr("wp5b.staffCaps.events.80"), reconsider: tr("wp5b.staffCaps.events.81"), reason: tr("wp5b.staffCaps.events.82"),
  notify: tr("wp5b.staffCaps.events.83"), withdraw: tr("wp5b.staffCaps.events.84"), complete_info: tr("wp5b.staffCaps.events.85"), file: tr("wp5b.staffCaps.events.86"), file_remove: tr("wp5b.staffCaps.events.87"), consent_reset: tr("wp5b.staffCaps.events.88"), form_from_tpl: tr("wp5b.staffCaps.events.89"), tpl_update: tr("wp5b.staffCaps.events.90"),
}));
export const TPL_KIND: Record<string, [string, string]> = lazy(() => ({
  trip: [tr("wp5b.staffCaps.events.91"), tr("wp5b.staffCaps.events.92")],
  general: [tr("wp5b.staffCaps.events.93"), tr("wp5b.staffCaps.events.94")],
  course: [tr("wp5b.staffCaps.events.95"), tr("wp5b.staffCaps.events.96")],
  apply: [tr("wp5b.staffCaps.events.97"), tr("wp5b.staffCaps.events.98")],
}));
export const TPL_SOURCE: Record<string, string> = lazy(() => ({ group: tr("wp5b.staffCaps.events.99"), school: tr("wp5b.staffCaps.events.100"), default: tr("wp5b.staffCaps.events.101") }));
export const TPL_LOG: Record<string, string> = lazy(() => ({ draft: tr("wp5b.staffCaps.events.102"), publish: tr("wp5b.staffCaps.events.103"), use_school: tr("wp5b.staffCaps.events.104"), use_group: tr("wp5b.staffCaps.events.105") }));
export const SUGGESTED: Field[] = [
  { id: "participant_name", kind: "text", label: "اسم المشارك الرباعي", required: true, role: "name", audience: "all" },
  { id: "birth_date", kind: "date", label: "تاريخ الميلاد", required: true, role: "birth_date", audience: "all" },
  { id: "age", kind: "number", label: "العمر", min: 3, max: 25, audience: "all" },
  { id: "school_name", kind: "text", label: "المدرسة الحالية", audience: "external" },
  { id: "grade", kind: "select", label: "الصف", options: ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"], audience: "all" },
  { id: "guardian_name", kind: "text", label: "اسم ولي الأمر", required: true, role: "guardian_name", audience: "external" },
  { id: "guardian_phone", kind: "phone", label: "جوال ولي الأمر", required: true, role: "phone", audience: "external" },
  { id: "contact_email", kind: "email", label: "البريد الإلكتروني", role: "email", audience: "all" },
  { id: "contact_way", kind: "select", label: "وسيلة التواصل المفضلة", options: ["اتصال", "واتساب", "بريد إلكتروني"], audience: "all" },
  { id: "notes", kind: "textarea", label: "ملاحظات التسجيل", audience: "all" },
  { id: "agree_terms", kind: "checkbox", label: "أقر بالاطلاع على شروط الدورة", required: true, audience: "all" },
];
export const CAL_KIND: Record<string, { label: string; tone: "mint" | "amber" | "blue" | "violet" | "danger" | "muted" }> = lazy(() => ({
  trip: { label: tr("wp5b.staffCaps.events.123"), tone: "mint" }, general: { label: tr("wp5b.staffCaps.events.124"), tone: "amber" }, course: { label: tr("wp5b.staffCaps.events.3"), tone: "blue" },
  task: { label: tr("wp5b.staffCaps.events.125"), tone: "amber" }, decision: { label: tr("wp5b.staffCaps.events.126"), tone: "danger" }, duty: { label: tr("wp5b.staffCaps.events.127"), tone: "mint" }, meeting: { label: tr("wp5b.staffCaps.events.128"), tone: "violet" },
}));
const EVT_KINDS = ["trip", "general", "course"];

/** نفس عرض الويب: توقيت الرياض. */
const AR = "ar-SA-u-ca-gregory-nu-latn";
export const fmtDT = (d?: string | null) => (d ? new Date(d).toLocaleString(AR, { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) : "—");
export const fmtD = (d?: string | null) => (d ? new Date(d).toLocaleDateString(AR, { timeZone: "Asia/Riyadh", dateStyle: "medium" }) : "—");
/** ISO ↔ "YYYY-MM-DDTHH:mm" بتوقيت الرياض (نفس toLocal/fromLocal في الويب). */
export const toLocal = (iso?: string | null) => (iso ? new Date(Date.parse(iso) + 3 * 3600e3).toISOString().slice(0, 16) : "");
export const fromLocal = (v: string) => (v ? new Date(Date.parse(v + ":00Z") - 3 * 3600e3).toISOString() : null);
export const splitLocal = (v: string): { d: string; t: string } => ({ d: v.slice(0, 10), t: v.slice(11, 16) });
export const joinLocal = (d: string, t: string) => (d ? `${d}T${t || "00:00"}` : "");
export const num = (s: string) => `\u2066${s}\u2069`;

/** حقول المتقدم حسب فئته (نفس تصفية الخادم). */
export const visibleFields = (fields: Field[], cat: "internal" | "external") => fields.filter((f) => !f.audience || f.audience === "all" || f.audience === cat);
export function answerText(f: Field, v: unknown): string {
  if (v === undefined || v === null || v === "") return "—";
  if (f.kind === "checkbox") return v === true ? tr("wp5b.staffCaps.events.129") : tr("wp5b.staffCaps.events.130");
  if (f.kind === "file") return Array.isArray(v) && v.length ? tr("wp5b.staffCaps.events.131", { length: v.length }) : "—";
  if (Array.isArray(v)) return v.join(tr("wp5b.staffCaps.events.132"));
  return String(v);
}
/** فحص خفيف للإلزامي فقط؛ الخادم هو الحكم. */
export function missingRequired(fields: Field[], v: Answers): string | null {
  for (const f of fields) {
    if (f.kind === "section" || !f.required) continue;
    const x = v[f.id];
    if (f.kind === "checkbox" ? x !== true : Array.isArray(x) ? x.length === 0 : !String(x ?? "").trim()) return f.label;
  }
  return null;
}
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 36) || "field";
export const newClientKey = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); });

/* ---------------- صلاحيات الفعاليات (من evt_caps) ---------------- */
export const canAny = (c: EvtCaps | undefined | null, kind: Kind, action: string) => !!c?.schools.some((s) => s[kind]?.[action]);
export const hasEvents = (c: EvtCaps | undefined | null) => !!c && (c.schools.length > 0 || c.delegated > 0);
export type EvtTab = "summary" | "trip" | "general" | "course" | "apps" | "forms" | "reports" | "family";
export const EVT_TAB_LABELS: Record<EvtTab, string> = lazy(() => ({ summary: tr("wp5b.staffCaps.events.133"), trip: tr("wp5b.staffCaps.events.4"), general: tr("wp5b.staffCaps.events.5"), course: tr("wp5b.staffCaps.events.6"), apps: tr("wp5b.staffCaps.events.134"), forms: tr("wp5b.staffCaps.events.135"), reports: tr("wp5b.staffCaps.events.136"), family: tr("wp5b.staffCaps.events.137") }));
/** التبويبات الظاهرة لهذا المستخدم، كما في صفحة الويب. */
export function evtTabs(c: EvtCaps, role: string, hasSchool: boolean): EvtTab[] {
  const staff = hasEvents(c);
  const familyRole = role === "guardian" || role === "student";
  const personalOnly = !staff && !familyRole && hasSchool;
  if (personalOnly) return ["summary", ...(c.family ? (["family"] as EvtTab[]) : [])];
  if (familyRole && !staff) return ["family"];
  if (!staff && !c.family) return [];
  if (!staff) return ["family"];
  return [
    "summary",
    ...((["general", "trip", "course"] as Kind[]).filter((k) => canAny(c, k, "view") || (k === "course" && c.delegated > 0)) as EvtTab[]),
    ...(canAny(c, "course", "apps") || c.delegated > 0 ? (["apps"] as EvtTab[]) : []),
    ...(c.tpl_view ? (["forms"] as EvtTab[]) : []),
    ...(c.schools.some((s) => s.trip["export"] || s.general["export"] || s.course["export"]) ? (["reports"] as EvtTab[]) : []),
    ...(c.family ? (["family"] as EvtTab[]) : []),
  ];
}

/* ---------------- التقويم الموحد ---------------- */
export type CalItem = { key: string; kind: string; id: string; title: string; day: string; start: string | null; end: string | null; status: string; school?: string | null };
const riyadh = (iso: string) => { const d = new Date(Date.parse(iso) + 3 * 3600e3).toISOString(); return { day: d.slice(0, 10), time: d.slice(11, 16) }; };
export function mergeCalendar(evt: CalRow[], adm: AdmCalRow[]): CalItem[] {
  const out = new Map<string, CalItem>();
  for (const e of evt) {
    const s = riyadh(e.starts_at), en = e.ends_at ? riyadh(e.ends_at) : null;
    const key = `${e.kind}:${e.item_id}:${s.day}:${s.time}`;
    if (!out.has(key)) out.set(key, { key, kind: e.kind, id: e.item_id, title: e.session ? `${e.title} — ${e.session}` : e.title, day: s.day, start: s.time, end: en && en.day === s.day ? en.time : null, status: e.status, school: e.school });
  }
  for (const a of adm) {
    const key = `${a.kind}:${a.id}:${a.day}`;
    if (!out.has(key)) out.set(key, { key, kind: a.kind, id: a.id, title: a.title, day: a.day, start: a.start_time ? a.start_time.slice(0, 5) : null, end: a.end_time ? a.end_time.slice(0, 5) : null, status: a.status });
  }
  return [...out.values()].sort((x, y) => x.day.localeCompare(y.day) || (x.start ?? "").localeCompare(y.start ?? "") || x.title.localeCompare(y.title));
}
export const isEvtKind = (k: string) => EVT_KINDS.includes(k);

/** نص مشاركة جدول (بديل Excel/PDF/طباعة على الجوال: مشاركة نصية بفواصل tab). */
export const tableText = (title: string, head: string[], rows: (string | number)[][]) => [title, head.join("\t"), ...rows.map((r) => r.join("\t"))].join("\n");

/* ---------------- الزيارات ---------------- */
export const GV_STATUS: Record<string, [string, "muted" | "amber" | "mint" | "danger"]> = lazy(() => ({
  pending: [tr("wp5b.staffCaps.events.138"), "amber"], proposed: [tr("wp5b.staffCaps.events.139"), "amber"], confirmed: [tr("wp5b.staffCaps.events.140"), "mint"], rejected: [tr("wp5b.staffCaps.events.141"), "danger"],
  cancelled: [tr("wp5b.staffCaps.events.9"), "danger"], arrived: [tr("wp5b.staffCaps.events.142"), "mint"], no_show: [tr("wp5b.staffCaps.events.143"), "danger"], completed: [tr("wp5b.staffCaps.events.10"), "muted"], expired: [tr("wp5b.staffCaps.events.144"), "muted"],
}));
export const GV_REASONS: Record<string, string> = lazy(() => ({ academic: tr("wp5b.staffCaps.events.145"), behavior: tr("wp5b.staffCaps.events.146"), attendance: tr("wp5b.staffCaps.events.147"), health: tr("wp5b.staffCaps.events.148"), admin: tr("wp5b.staffCaps.events.149"), other: tr("wp5b.staffCaps.events.150") }));
export const GV_SOURCE: Record<string, string> = lazy(() => ({ school: tr("wp5b.staffCaps.events.151"), guardian: tr("wp5b.staffCaps.events.152") }));
export const GV_EVENT: Record<string, string> = lazy(() => ({
  create: tr("wp5b.staffCaps.events.153"), confirm: tr("wp5b.staffCaps.events.154"), propose: tr("wp5b.staffCaps.events.155"), keep: tr("wp5b.staffCaps.events.156"), decline: tr("wp5b.staffCaps.events.157"),
  cancel: tr("wp5b.staffCaps.events.64"), arrive: tr("wp5b.staffCaps.events.158"), no_show: tr("wp5b.staffCaps.events.143"), depart: tr("wp5b.staffCaps.events.159"), note: tr("wp5b.staffCaps.events.160"), host: tr("wp5b.staffCaps.events.161"), expired: tr("wp5b.staffCaps.events.162"), proposal_expired: tr("wp5b.staffCaps.events.163"),
}));
export const GV_DAYS = lazy(() => ([tr("wp5b.staffCaps.events.164"), tr("wp5b.staffCaps.events.165"), tr("wp5b.staffCaps.events.166"), tr("wp5b.staffCaps.events.167"), tr("wp5b.staffCaps.events.168"), tr("wp5b.staffCaps.events.169"), tr("wp5b.staffCaps.events.170")]));
export type GvTab = "calendar" | "mine" | "school" | "reception" | "settings";
export function gvTabs(c: GvCaps, guardian: boolean): [GvTab, string][] {
  return [["calendar", tr("wp5b.staffCaps.events.171")], ["mine", guardian ? tr("wp5b.staffCaps.events.172") : tr("wp5b.staffCaps.events.173")],
    ...(c.view ? [["school", tr("wp5b.staffCaps.events.174")] as [GvTab, string]] : []), ...(c.reception ? [["reception", tr("wp5b.staffCaps.events.175")] as [GvTab, string]] : []),
    ...(c.settings ? [["settings", tr("wp5b.staffCaps.events.176")] as [GvTab, string]] : [])];
}
export function awaitingText(v: Pick<GvVisit, "status" | "awaiting">, mySide: "guardian" | "school" | null) {
  if (!["pending", "proposed"].includes(v.status) || !v.awaiting) return null;
  if (mySide && v.awaiting === mySide) return tr("wp5b.staffCaps.events.177");
  return v.awaiting === "guardian" ? tr("wp5b.staffCaps.events.178") : tr("wp5b.staffCaps.events.179");
}
/** الشريط: أيام فيها خانة حرة → عدد الخانات (نفس CalendarSlotPicker في الويب). */
export function freeByDay(rows: { day: string; free: boolean }[]) {
  const m = new Map<string, number>();
  for (const r of rows) if (r.free) m.set(r.day, (m.get(r.day) ?? 0) + 1);
  return m;
}

/* ---------------- التعاون ---------------- */
const ORD = lazy(() => ([tr("wp5b.staffCaps.events.110"), tr("wp5b.staffCaps.events.111"), tr("wp5b.staffCaps.events.112"), tr("wp5b.staffCaps.events.113"), tr("wp5b.staffCaps.events.114"), tr("wp5b.staffCaps.events.115")]));
export function standardGrades(stage: string): string[] {
  if (stage.includes("رياض") || stage.includes("طفول")) return [tr("wp5b.staffCaps.events.182"), tr("wp5b.staffCaps.events.183"), tr("wp5b.staffCaps.events.184")];
  if (stage.includes("ابتدائ")) return ORD.map((o) => tr("wp5b.staffCaps.events.186", { o }));
  if (stage.includes("متوسط")) return ORD.slice(0, 3).map((o) => tr("wp5b.staffCaps.events.188", { o }));
  if (stage.includes("ثانو")) return ORD.slice(0, 3).map((o) => tr("wp5b.staffCaps.events.190", { o }));
  return [];
}
export const CO_ROLE: Record<string, string> = lazy(() => ({ org_owner: tr("wp5b.staffCaps.events.191"), principal: tr("wp5b.staffCaps.events.192"), vice_principal: tr("wp5b.staffCaps.events.193"), dept_head: tr("wp5b.staffCaps.events.194"), supervisor: tr("wp5b.staffCaps.events.195"), student_affairs: tr("wp5b.staffCaps.events.196"), teacher: tr("wp5b.staffCaps.events.197"), counselor: tr("wp5b.staffCaps.events.198"), nurse: tr("wp5b.staffCaps.events.199"), security: tr("wp5b.staffCaps.events.200") }));
export const RES_KIND: Record<string, string> = lazy(() => ({ bulletin: tr("wp5b.staffCaps.events.201"), guide: tr("wp5b.staffCaps.events.202"), strategy: tr("wp5b.staffCaps.events.203"), assessment_tool: tr("wp5b.staffCaps.events.204"), template: tr("wp5b.staffCaps.events.205"), training: tr("wp5b.staffCaps.events.206") }));
export const RES_INTERNAL_NOTE = "نموذج داخلي — إعداد المؤسسة وليس اعتمادًا رسميًا من الوزارة أو أي جهة.";
/** حذف المادة: كاتبها أو مالك المجموعة (كما في الويب)؛ الخادم يعيد التحقق. */
export const canDeleteMaterial = (author: string, me: string, role: string) => author === me || role === "org_owner";

/* تواريخ (YYYY-MM-DD) مطابقة لـ admin/shared بالويب */
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const weekStartOf = (d: string) => addDays(d, -new Date(d + "T00:00:00Z").getUTCDay());
export const dayName = (d: string) => GV_DAYS[new Date(d + "T00:00:00Z").getUTCDay()]!;

export const TASK_STATUS: Record<string, string> = lazy(() => ({ new: tr("wp5b.staffCaps.events.17"), in_progress: tr("wp5b.staffCaps.events.207"), awaiting_confirmation: tr("wp5b.staffCaps.events.138"), done: tr("wp5b.staffCaps.events.208"), returned: tr("wp5b.staffCaps.events.209"), cancelled: tr("wp5b.staffCaps.events.22") }));
export const EXEC_STATUS: Record<string, string> = lazy(() => ({ pending: tr("wp5b.staffCaps.events.210"), done: tr("wp5b.staffCaps.events.211"), not_done: tr("wp5b.staffCaps.events.212") }));
export const MEETING_STATUS: Record<string, string> = lazy(() => ({ draft: tr("wp5b.staffCaps.events.7"), scheduled: tr("wp5b.staffCaps.events.213"), cancelled: tr("wp5b.staffCaps.events.22"), held: tr("wp5b.staffCaps.events.214") }));
export const EVT_STATUS_TXT: Record<string, string> = lazy(() => ({ draft: tr("wp5b.staffCaps.events.7"), published: tr("wp5b.staffCaps.events.8"), completed: tr("wp5b.staffCaps.events.10"), cancelled: tr("wp5b.staffCaps.events.9") }));
export const calStatusLabel = (kind: string, status: string) =>
  (kind === "duty" ? EXEC_STATUS[status] : kind === "meeting" ? MEETING_STATUS[status] : ["task", "decision"].includes(kind) ? TASK_STATUS[status] : EVT_STATUS_TXT[status]) ?? status;
export const kb = (n: number) => tr("wp5b.staffCaps.events.215", { v0: Math.max(1, Math.round(n / 1024)) });
