import { tr } from "./edu";
import { lz } from "./edu";
// مصدر الويب: components/gifted/model.ts
export type GtTab = "board" | "nominations" | "students" | "plans" | "programs" | "works" | "reports";
export type GtSearch = { tab?: GtTab; id?: string };
const TABS: GtTab[] = ["board", "nominations", "students", "plans", "programs", "works", "reports"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function gtSearch(s: Record<string, unknown>): GtSearch {
  const tab = TABS.includes(s["tab"] as GtTab) ? (s["tab"] as GtTab) : undefined;
  const id = typeof s["id"] === "string" && UUID.test(s["id"]) ? s["id"] : undefined;
  return { ...(tab ? { tab } : {}), ...(id ? { id } : {}) };
}
export const GT_DOMAINS: Record<string, string> = lz({ intellectual: "wp6.1285", academic: "wp6.1284", scientific: "wp6.1443", technology: "wp6.1279", creative: "wp6.1283", linguistic: "wp6.1442", artistic: "wp6.1441", leadership: "wp6.1282", sports: "wp6.1280", other: "wp6.1440" });
export const GT_SOURCES: Record<string, string> = lz({ teacher: "wp6.1439", coordinator: "wp6.1438", competition: "wp6.1437", family: "wp6.1436", self: "wp6.1435" });
export const GT_STATUS: Record<string, string> = lz({ draft: "wp6.1233", sent: "wp6.1434", review: "wp6.1433", needs_info: "wp6.1432", approved: "wp6.1431", rejected: "wp6.1430" });
export const GT_TONE: Record<string, string> = { draft: "bg-muted text-muted-foreground", sent: "bg-secondary", review: "bg-accent text-accent-foreground", needs_info: "bg-destructive/10 text-destructive", approved: "bg-primary/15 text-primary", rejected: "bg-muted text-muted-foreground line-through" };
export type Indicator = { domain: string; note: string; date: string; added?: boolean };
export type Nomination = { id: string; no: number; student_id: string; student: string; csmart: string | null; grade: string | null; section: string | null; stage: string | null; domains: string[]; indicators: Indicator[]; indicator_count: number; source: string; status: string; request_note: string | null; decision_reason: string | null; nominator: string | null; mine: boolean; decider: string | null; decided_at: string | null; rev: number; updated_at: string; year: string | null };
export type GtMe = { coord: boolean; viewer: boolean; nominate: boolean };

/** Mirrors gt_nom_save: sending needs ≥1 domain and every indicator with ≥10 chars and a date not after today. */
export function nomIssues(domains: string[], ind: Indicator[], today: string): string[] {
  const out: string[] = [];
  if (!domains.length) out.push(tr("wp6.1429"));
  if (!ind.length) out.push(tr("wp6.1428"));
  ind.forEach((x, i) => { if (x.note.trim().length < 10) out.push(tr("wp6.1427", { p1: i + 1 })); if (!x.date) out.push(tr("wp6.1426", { p1: i + 1 })); else if (x.date > today) out.push(tr("wp6.1425", { p1: i + 1 })); });
  return out;
}
/** Mirrors gt_nom_act transitions. */
export function nomActions(status: string): ("review" | "needs_info" | "approve" | "reject")[] {
  if (status === "sent") return ["review", "needs_info", "approve", "reject"];
  if (status === "review") return ["needs_info", "approve", "reject"];
  return [];
}

export const PLAN_STATUS: Record<string, string> = lz({ draft: "wp6.1233", ready: "wp6.1236", running: "wp6.1235", review: "wp6.1234", closed: "wp6.636" });
export const GOAL_STATUS: Record<string, string> = lz({ open: "wp6.1424", progress: "wp6.1423", achieved: "wp6.1422", not_achieved: "wp6.1421" });
export const ACT_TYPES: Record<string, string> = lz({ research: "wp6.1420", applied: "wp6.1419", workshop: "wp6.1418", challenge: "wp6.1417", enrichment: "wp6.1416", mentoring: "wp6.1294", other: "wp6.1415" });
export type Goal = { text: string; criteria: string; owner: string; due: string };
export type Activity = { type: string; title: string };
export type PlanStudent = { id: string; name: string; goal_status: Record<string, { status: string; evidence?: string; on?: string }>; acts_done: number[]; last: string | null };
export type Followup = { id: string; student_id: string; on_date: string; feedback: string; student_note: string | null; changes: { goal: number; status: string; evidence?: string }[]; by: string | null };
export type Plan = { id: string; no: number; kind: "individual" | "group"; title: string; domain: string; strengths: string | null; need: string | null; resources: string | null; outputs: string | null; owner_name: string | null; start_date: string | null; end_date: string | null; goals: Goal[]; activities: Activity[]; status: string; close_result: string | null; rev: number; students: PlanStudent[]; followups: Followup[] };
export type PlanDraft = Pick<Plan, "kind" | "title" | "domain" | "goals" | "activities"> & { need: string; owner_name: string; start_date: string; end_date: string; strengths: string; resources: string; outputs: string; students: string[] };

/** Mirrors private._gt_plan_check (required before ready/running). */
export function planIssues(p: PlanDraft): string[] {
  const o: string[] = [];
  if (p.title.trim().length < 3) o.push(tr("wp6.1414"));
  if (!p.students.length) o.push(tr("wp6.1413"));
  if (p.kind === "individual" && p.students.length > 1) o.push(tr("wp6.1412"));
  if (!p.need.trim()) o.push(tr("wp6.1411"));
  if (!p.owner_name.trim()) o.push(tr("wp6.1410"));
  if (!p.start_date || !p.end_date || p.end_date < p.start_date) o.push(tr("wp6.1409"));
  if (!p.goals.length) o.push(tr("wp6.1175"));
  if (p.goals.some((g) => g.text.trim().length < 5 || !g.criteria.trim() || !g.owner.trim() || !g.due)) o.push(tr("wp6.1408"));
  if (!p.activities.length) o.push(tr("wp6.1407"));
  return o;
}
/** Activities done and goals achieved are reported separately — finishing activities never marks a goal achieved. */
export function planProgress(p: Pick<Plan, "goals" | "activities">, s: Pick<PlanStudent, "goal_status" | "acts_done">) {
  const achieved = Object.values(s.goal_status).filter((g) => g.status === "achieved").length;
  return { goals: `${achieved}/${p.goals.length}`, acts: `${s.acts_done.length}/${p.activities.length}`, achieved, actsDone: s.acts_done.length };
}
export function planActions(status: string): { a: string; label: string }[] {
  return ({ draft: [{ a: "ready", label: tr("wp6.1236") }], ready: [{ a: "start", label: tr("wp6.428") }, { a: "draft", label: tr("wp6.1406") }], running: [{ a: "review", label: tr("wp6.1405") }, { a: "close", label: tr("wp6.1403") }], review: [{ a: "resume", label: tr("wp6.1404") }, { a: "close", label: tr("wp6.1403") }] } as Record<string, { a: string; label: string }[]>)[status] ?? [];
}

export const PROG_STATUS: Record<string, string> = lz({ draft: "wp6.1233", open: "wp6.1332", closed: "wp6.1330", cancelled: "wp6.1402" });
export const PART_LABELS = lz({
  nom: { nominated: "wp6.1401", approved: "wp6.1400", declined: "wp6.1399" },
  reg: { none: "wp6.1398", registered: "wp6.1397", withdrawn: "wp6.1396" },
  att: { none: "wp6.1393", attending: "wp6.1395", absent: "wp6.1394" },
  done: { none: "wp6.1393", completed: "wp6.1392", incomplete: "wp6.1391" },
  consent: { not_needed: "wp6.060", pending: "wp6.1390", granted: "wp6.1389", refused: "wp6.1388" },
} as const);
export type Participant = { student_id: string; name: string; grade: string | null; section: string | null; nom: string; reg: string; att: string; done: string; consent: string; consent_at: string | null; ack_at: string | null; note: string | null; rev: number };
export type Program = { id: string; no: number; kind: "school" | "external"; title: string; domain: string; organizer: string | null; audience: string | null; description: string | null; owner_name: string | null; starts_on: string; ends_on: string | null; apply_by: string | null; seats: number | null; needs_consent: boolean; source_url: string | null; verified_on: string | null; status: string; rev: number; counts: { total: number; approved: number; registered: number; attending: number; completed: number; consent_pending: number }; participants: Participant[] };

/** Mirrors gt_part_act registration rule. */
export function canRegister(p: Pick<Participant, "nom" | "consent" | "reg">, prog: Pick<Program, "status" | "seats" | "counts">): string | null {
  if (prog.status !== "open") return tr("wp6.1387");
  if (p.nom !== "approved") return tr("wp6.1386");
  if (!["granted", "not_needed"].includes(p.consent)) return tr("wp6.1385");
  if (prog.seats != null && prog.counts.registered >= prog.seats) return tr("wp6.1384");
  return null;
}
export type CalItem = { date: string; label: string; kind: "program" | "deadline" | "goal" | "plan_end"; ref: string };
export function calendarItems(progs: Pick<Program, "id" | "title" | "starts_on" | "ends_on" | "apply_by" | "status">[], plans: Pick<Plan, "id" | "title" | "end_date" | "status" | "goals">[]): CalItem[] {
  const out: CalItem[] = [];
  for (const p of progs) { if (p.status === "cancelled") continue; out.push({ date: p.starts_on, label: tr("wp6.1383", { title: p.title }), kind: "program", ref: p.id }); if (p.apply_by) out.push({ date: p.apply_by, label: tr("wp6.1382", { title: p.title }), kind: "deadline", ref: p.id }); if (p.ends_on && p.ends_on !== p.starts_on) out.push({ date: p.ends_on, label: tr("wp6.1381", { title: p.title }), kind: "program", ref: p.id }); }
  for (const p of plans) { if (p.status === "closed") continue; if (p.end_date) out.push({ date: p.end_date, label: tr("wp6.1380", { title: p.title }), kind: "plan_end", ref: p.id }); p.goals.forEach((g, i) => g.due && out.push({ date: g.due, label: tr("wp6.1379", { p1: i + 1, title: p.title }), kind: "goal", ref: p.id })); }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export const WORK_KIND: Record<string, string> = lz({ project: "wp6.1378", participation: "wp6.1377", achievement: "wp6.1376" });
export const WORK_LEVEL: Record<string, string> = lz({ school: "wp6.045", district: "wp6.1375", region: "wp6.1374", national: "wp6.1373", international: "wp6.1323" });
export const VERIFY: Record<string, string> = lz({ pending: "wp6.1372", verified: "wp6.1371", rejected: "wp6.024" });
export type Work = { id: string; no: number; kind: string; title: string; domain: string; description: string | null; supervisor: string | null; stages: { title: string; done?: boolean }[]; outputs: string | null; event_name: string | null; organizer: string | null; event_date: string | null; level: string | null; result: string | null; program_id: string | null; program: string | null; links: { title: string; url: string }[]; verify: string; verify_note: string | null; verifier: string | null; verified_at: string | null; by: string | null; rev: number; members: { student_id: string; name: string; role: string | null }[]; files: { id: string; name: string; mime: string; path: string; title: string | null }[] };

/** Group achievements count once; per-student counts are a separate figure. */
export function workStats(ws: Pick<Work, "kind" | "verify" | "members">[]) {
  const ach = ws.filter((w) => w.kind === "achievement");
  return { achievements: ach.length, verified: ach.filter((w) => w.verify === "verified").length, participations: ws.filter((w) => w.kind === "participation").length, projects: ws.filter((w) => w.kind === "project").length, students: new Set(ach.flatMap((w) => w.members.map((m) => m.student_id))).size };
}

// ---- Stage 5: board, reports, family ----
export type GtStudentRow = { id: string; name: string; csmart: string | null; grade: string | null; section: string | null; stage: string | null; domains: string[]; care: string; last: string | null };
export const CARE_LABEL: Record<string, string> = lz({ nominated: "wp6.1370", approved: "wp6.1369", active: "wp6.1368" });
const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** Board figures. Every student is counted once per figure; follow-up is due when a running plan has no follow-up for `gap` days. */
export function boardStats(plans: Pick<Plan, "status" | "start_date" | "students">[], progs: Pick<Program, "status" | "starts_on" | "apply_by">[], works: Pick<Work, "kind" | "verify" | "members">[], today: string, gap = 14) {
  const live = plans.filter((p) => p.status === "running" || p.status === "review");
  const inPlan = new Set(live.flatMap((p) => p.students.map((s) => s.id)));
  const due = new Set<string>();
  for (const p of live.filter((x) => x.status === "running")) for (const s of p.students) { const ref = s.last ?? p.start_date ?? today; if (ref <= addDays(today, -gap)) due.add(s.id); }
  const soon = addDays(today, gap);
  const near = progs.filter((p) => p.status === "open" && [p.apply_by, p.starts_on].some((d) => !!d && d >= today && d <= soon)).length;
  const ver = works.filter((w) => w.verify === "verified");
  return { inPlan: inPlan.size, dueFollow: due.size, dueIds: [...due], near, participations: ver.filter((w) => w.kind === "participation").length, achievements: ver.filter((w) => w.kind === "achievement").length };
}

/** Owner shown on the board = owner_name of the student's latest live plan. */
export function ownerOf(plans: Pick<Plan, "status" | "owner_name" | "start_date" | "students">[], sid: string): string | null {
  const p = plans.filter((x) => ["running", "review", "ready"].includes(x.status) && x.students.some((s) => s.id === sid)).sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? ""))[0];
  return p?.owner_name ?? null;
}

export type ReportId = "inventory" | "plans" | "programs" | "attendance" | "participations" | "achievements";
export const REPORTS: Record<ReportId, { title: string; def: string }> = lz({
  inventory: { title: "wp6.1367", def: "wp6.1366" },
  plans: { title: "wp6.179", def: "wp6.1365" },
  programs: { title: "wp6.174", def: "wp6.1364" },
  attendance: { title: "wp6.1363", def: "wp6.1362" },
  participations: { title: "wp6.1361", def: "wp6.1360" },
  achievements: { title: "wp6.1359", def: "wp6.1358" },
});
type Cell = string | number;
export function buildReport(id: ReportId, d: { students: GtStudentRow[]; plans: Plan[]; progs: Program[]; works: Work[] }): { headers: string[]; rows: Cell[][]; summary: string } {
  const dom = (k: string) => GT_DOMAINS[k] ?? k;
  if (id === "inventory") return { headers: [tr("wp6.348"), "C‑Smart", tr("wp6.011"), tr("wp6.010"), tr("wp6.009"), tr("wp6.1357"), tr("wp6.103"), tr("wp6.1074")], rows: d.students.map((s) => [s.name, s.csmart ?? "", s.stage ?? "", s.grade ?? "", s.section ?? "", s.domains.map(dom).join(tr("wp6.019")), CARE_LABEL[s.care] ?? s.care, s.last ?? ""]), summary: tr("wp6.1356", { p1: new Set(d.students.map((s) => s.id)).size }) };
  if (id === "plans") return { headers: [tr("wp6.1094"), tr("wp6.161"), tr("wp6.008"), tr("wp6.006"), tr("wp6.007"), tr("wp6.147"), tr("wp6.088"), tr("wp6.1355"), tr("wp6.086"), tr("wp6.1354")], rows: d.plans.map((p) => [p.title, p.kind === "group" ? tr("wp6.095") : tr("wp6.094"), dom(p.domain), PLAN_STATUS[p.status] ?? p.status, p.owner_name ?? "", p.students.length, p.goals.length * p.students.length, p.students.reduce((n, s) => n + planProgress(p, s).achieved, 0), p.activities.length * p.students.length, p.students.reduce((n, s) => n + s.acts_done.length, 0)]), summary: tr("wp6.1353", { length: d.plans.length, p2: new Set(d.plans.flatMap((p) => p.students.map((s) => s.id))).size }) };
  if (id === "programs") return { headers: [tr("wp6.030"), tr("wp6.161"), tr("wp6.034"), tr("wp6.1352"), tr("wp6.006"), tr("wp6.063"), tr("wp6.1351"), tr("wp6.1350"), tr("wp6.1349"), tr("wp6.1348"), tr("wp6.1347")], rows: d.progs.map((p) => [p.title, p.kind === "external" ? tr("wp6.1346") : tr("wp6.045"), p.organizer ?? "", p.starts_on, PROG_STATUS[p.status] ?? p.status, p.seats ?? "", p.counts.approved, p.counts.registered, p.counts.attending, p.counts.completed, p.counts.consent_pending]), summary: tr("wp6.1345", { length: d.progs.length }) };
  if (id === "attendance") { const rows = d.progs.flatMap((p) => (p.participants ?? []).map((s) => [p.title, s.name, s.grade ?? "", s.section ?? "", PART_LABELS.nom[s.nom as keyof typeof PART_LABELS.nom] ?? s.nom, PART_LABELS.reg[s.reg as keyof typeof PART_LABELS.reg] ?? s.reg, PART_LABELS.att[s.att as keyof typeof PART_LABELS.att] ?? s.att, PART_LABELS.done[s.done as keyof typeof PART_LABELS.done] ?? s.done, PART_LABELS.consent[s.consent as keyof typeof PART_LABELS.consent] ?? s.consent] as Cell[])); return { headers: [tr("wp6.030"), tr("wp6.348"), tr("wp6.010"), tr("wp6.009"), tr("wp6.248"), tr("wp6.246"), tr("wp6.245"), tr("wp6.244"), tr("wp6.062")], rows, summary: tr("wp6.1344", { length: rows.length }) }; }
  const kind = id === "participations" ? "participation" : "achievement";
  const ws = d.works.filter((w) => w.kind === kind && w.verify === "verified");
  return { headers: [tr("wp6.231"), tr("wp6.035"), tr("wp6.034"), tr("wp6.033"), ...(kind === "achievement" ? [tr("wp6.032"), tr("wp6.031")] : []), tr("wp6.147"), tr("wp6.1343")], rows: ws.map((w) => [w.title, w.event_name ?? "", w.organizer ?? "", w.event_date ?? "", ...(kind === "achievement" ? [WORK_LEVEL[w.level ?? ""] ?? "", w.result ?? ""] : []), w.members.map((m) => m.name).join(tr("wp6.019")), w.members.length > 1 ? tr("wp6.1342") : tr("wp6.1341")]), summary: tr("wp6.1340", { length: ws.length, p2: kind === "achievement" ? tr("wp6.1376") : tr("wp6.1377"), p3: new Set(ws.flatMap((w) => w.members.map((m) => m.student_id))).size }) };
}

export type FamilyFile = {
  viewer: "student" | "guardian"; domains: string[]; can_send: boolean;
  plans: { id: string; title: string; kind: string; domain: string; status: string; start_date: string | null; end_date: string | null; owner_name: string | null; goals: { text: string; due: string; status: string }[]; activities: { title: string; type: string; done: boolean }[]; close_result: string | null }[];
  programs: { id: string; title: string; kind: string; organizer: string | null; starts_on: string; ends_on: string | null; apply_by: string | null; status: string; needs_consent: boolean; source_url: string | null; verified_on: string | null; reg: string; att: string; done: string; consent: string; consent_at: string | null; ack_at: string | null }[];
  works: { id: string; kind: string; title: string; domain: string; event_name: string | null; organizer: string | null; event_date: string | null; level: string | null; result: string | null; role: string | null; group: boolean }[];
  notes: { id: string; kind: string; body: string; url: string | null; by_role: string; status: string; review_note: string | null; at: string }[];
};
export const NOTE_STATUS: Record<string, string> = lz({ pending: "wp6.1339", accepted: "wp6.1338", rejected: "wp6.1337" });
/** Mirrors gt_family_note validation. */
export function familyNoteIssues(kind: string, body: string, url: string): string[] {
  const o: string[] = [];
  const b = body.trim();
  if (b.length < 10 || b.length > 2000) o.push(tr("wp6.1336"));
  if (kind === "evidence" && !/^https:\/\//.test(url.trim())) o.push("الشاهد يحتاج رابطًا آمنًا يبدأ بـ https://");
  else if (url.trim() && !/^https:\/\//.test(url.trim())) o.push("رابط غير صالح");
  return o;
}
/** Guardian may decide consent only when needed, still pending/decided-not-registered, and program open. */
export function consentOpen(p: Pick<FamilyFile["programs"][number], "needs_consent" | "status" | "reg">) {
  return p.needs_consent && p.status === "open" && p.reg !== "registered";
}
