/** Translate dictionary-backed labels on access, including nested arrays. Server values are never passed here. */
export function lz<T>(value: T): T {
  if (typeof value === "string") return (value.startsWith("wp6.") ? tr(value) : value) as T;
  if (!value || typeof value !== "object") return value;
  return new Proxy(value as object, { get(target, key, receiver) { return lz(Reflect.get(target, key, receiver)); } }) as T;
}
import { t as translate, fmtNumber, getLang, type Params } from "../../../../i18n";
/** Format UI counts in interpolated copy without changing IDs or server strings. */
export const tr = (key: string, params?: Params): string => translate(key, params && Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === "number" ? fmtNumber(v) : v])));
export const flowArrow = () => getLang() === "ar" ? "←" : "→";
// مصدر الويب: components/education/model.ts (نسخة حرفية للقواعد والتسميات)
export type EduKind = "case" | "referral" | "talent" | "student_plan" | "teacher_plan" | "supervision";
export const EDU_LABELS: Record<EduKind, string> = lz({ case: "wp6.1335", referral: "wp6.1334", talent: "wp6.135", student_plan: "wp6.1139", teacher_plan: "wp6.1138", supervision: "wp6.1333" });
export const EDU_STATUS: Record<string, string> = lz({ open: "wp6.1332", following: "wp6.637", completed: "wp6.1331", closed: "wp6.1330" });
export const EDU_PRIORITY: Record<string, string> = lz({ low: "wp6.1329", normal: "wp6.1328", high: "wp6.1327", urgent: "wp6.1326" });
export const EDU_LEVELS: Record<string, string> = lz({ school: "wp6.779", district: "wp6.1325", national: "wp6.1324", international: "wp6.1323" });
/** Must match private.edu_options(kind,'category') on the server. */
export const EDU_CATEGORIES: Record<EduKind, Record<string, string>> = lz({
  case: { social: "wp6.1322", psychological: "wp6.1321", behavioral: "wp6.1320", borderline: "wp6.1319", academic: "wp6.1318", attendance: "wp6.1315" },
  referral: { academic: "wp6.1317", behavioral: "wp6.1316", attendance: "wp6.1315", social: "wp6.1314", psychological: "wp6.1313", health: "wp6.1312", other: "wp6.863" },
  talent: { inventory: "wp6.1311", care_plan: "wp6.179", program: "wp6.145", achievement: "wp6.1310" },
  student_plan: { reading: "wp6.1309", writing: "wp6.1308", math: "wp6.1307", comprehension: "wp6.1306", skills: "wp6.1305", learning_behavior: "wp6.1304" },
  teacher_plan: { planning: "wp6.1303", classroom: "wp6.1263", strategies: "wp6.1302", assessment: "wp6.1301", technology: "wp6.1300", content: "wp6.1299" },
  supervision: { classroom: "wp6.1298", supervision: "wp6.1182", exchange: "wp6.1297", followup: "wp6.1296", model_lesson: "wp6.1269" },
});
/** Must match private.edu_options(kind,'area'). */
export const EDU_AREAS: Record<EduKind, { label: string; options: Record<string, string> }> = lz({
  case: { label: "wp6.1295", options: { individual: "wp6.1294", group: "wp6.1293", family: "wp6.1292", external: "wp6.1291", observation: "wp6.1290" } },
  referral: { label: "wp6.1289", options: { teacher: "wp6.547", guardian: "wp6.780", administration: "wp6.1288", self: "wp6.1287" } },
  talent: { label: "wp6.1286", options: { intellectual: "wp6.1285", academic: "wp6.1284", creative: "wp6.1283", leadership: "wp6.1282", artistic: "wp6.1281", sports: "wp6.1280", technology: "wp6.1279" } },
  student_plan: { label: "wp6.1278", options: { individual: "wp6.1277", small_group: "wp6.1276", peer: "wp6.1275", home: "wp6.1274", digital: "wp6.1273" } },
  teacher_plan: { label: "wp6.1272", options: { workshop: "wp6.1271", peer_visit: "wp6.1270", model_lesson: "wp6.1269", reading: "wp6.1268", coaching: "wp6.1267" } },
  supervision: { label: "wp6.1266", options: { planning: "wp6.1265", delivery: "wp6.1264", classroom: "wp6.1263", assessment: "wp6.1262", differentiation: "wp6.1261", technology: "wp6.1260" } },
});
export const EDU_TEXT: Record<EduKind, { description: string; actions: string; goals: string; hint: string }> = lz({
  case: { description: "wp6.1259", actions: "wp6.1258", goals: "wp6.1257", hint: "wp6.1256" },
  referral: { description: "wp6.667", actions: "wp6.1255", goals: "wp6.1240", hint: "wp6.1254" },
  talent: { description: "wp6.1253", actions: "wp6.1252", goals: "wp6.1251", hint: "wp6.1250" },
  student_plan: { description: "wp6.1249", actions: "wp6.1248", goals: "wp6.1247", hint: "wp6.1246" },
  teacher_plan: { description: "wp6.1245", actions: "wp6.1244", goals: "wp6.1243", hint: "wp6.1242" },
  supervision: { description: "wp6.645", actions: "wp6.1241", goals: "wp6.1240", hint: "wp6.1239" },
});
export type Follow = { id: string; goal_index: number | null; completed: boolean | null; note: string; actor_name: string; created_at: string; mark?: "activity" | "mastery" };
export type Session = { id: string; goal_index: number | null; session_date: string; activity: string; achieved: string; note: string; actor_name: string; created_at: string };
export type Measure = { id: string; goal_index: number | null; phase: "pre" | "formative" | "post"; scale: "count" | "scale"; score: number | null; total: number | null; level: string; scale_label: string; tool: string; sample: number | null; measured_on: string; note: string; actor_name: string; created_at: string };
export type Evidence = { id: string; goal_index: number | null; session_id: string | null; title: string; note: string; kind: "upload" | "link"; link_type: "homework" | "exam" | null; link_id: string | null; link_title?: string | null; shared: boolean; actor_name: string; created_at: string; files: { id: string; name: string; mime: string; size: number; path: string }[] };
export type EduEvent = { action: string; details: Record<string, unknown>; created_at: string; actor_name: string };
export type EduRecord = { id: string; kind: EduKind; category: string; student_id: string | null; teacher_id: string | null; course_id: string | null; person: string; course?: string; title: string; description: string; record_date: string; goals: string[]; shared: boolean; status: string; rev: number; can_edit: boolean; can_ack?: boolean; priority: string; due_date: string | null; area: string; actions: string; level: string; rating: number | null; goals_done?: number; followups?: Follow[]; acks?: { name: string; user_id: string; created_at: string }[]; plan?: PlanData; sessions?: Session[]; measures?: Measure[]; events?: EduEvent[]; evidence?: Evidence[]; guardian_view?: boolean; owner_name?: string; skill?: string; responsible?: string; section_label?: string | null; next_date?: string | null; last_session?: string | null; mastered?: number; attention?: boolean; can_self_note?: boolean; self_notes?: { id: string; note: string; goal_index: number | null; created_at: string; name: string }[]; visit?: { id?: string; title?: string; record_date?: string; visible: boolean } | null; can_home_note?: boolean; progress?: { activity: boolean; mastery: boolean; latest: string | null }[]; home_notes?: { id: string; note: string; created_at: string; name: string }[] };
export type EduStats = { total: number; open: number; overdue: number; urgent: number; this_month: number; shared: number; avg_rating: number | null; goals_total: number; goals_done: number; people: number; by_status: Record<string, number>; by_category: Record<string, number>; by_priority: Record<string, number>; by_area: Record<string, number>; by_month: { month: string; n: number }[]; top_people: { name: string; n: number }[]; goals_mastered?: number; active?: number; attention?: number; closed?: number; mine?: number; by_outcome?: Record<string, number> };
export type EduFilter = { q: string; category: string; area: string; status: string; priority: string; from: string; to: string; overdue: boolean };
export const EMPTY_FILTER: EduFilter = { q: "", category: "", area: "", status: "", priority: "", from: "", to: "", overdue: false };
export function goalDone(followups: Follow[], index: number, mark: "activity" | "mastery" = "activity") { return followups.filter((f) => f.goal_index === index && (f.mark ?? "activity") === mark).at(-1)?.completed === true; }
export function goalMark(followups: Follow[], index: number, mark: "activity" | "mastery") { return followups.filter((f) => f.goal_index === index && (f.mark ?? "activity") === mark).at(-1); }
export function planProgress(goals: string[], followups: Follow[]) { return { done: goals.filter((_, i) => goalDone(followups, i)).length, total: goals.length }; }
export function isOverdue(r: Pick<EduRecord, "due_date" | "status">, today: string) { return !!r.due_date && r.due_date < today && r.status !== "completed" && r.status !== "closed"; }
export function filterLabels(kind: EduKind, f: EduFilter) {
  return [f.q && tr("wp6.1238", { q: f.q }), f.category && EDU_CATEGORIES[kind][f.category], f.area && EDU_AREAS[kind].options[f.area], f.status && statusOptions(kind)[f.status], f.priority && tr("wp6.1237", { p1: EDU_PRIORITY[f.priority] }), f.from && tr("wp6.1115", { from: f.from }), f.to && tr("wp6.1114", { to: f.to }), f.overdue && tr("wp6.1099")].filter(Boolean) as string[];
}

/** Plan statuses for student_plan/teacher_plan; must match public._edu_validate. Overdue is derived from due_date, never a status. */
export const PLAN_STATUS: Record<string, string> = lz({ draft: "wp6.1233", ready: "wp6.1236", active: "wp6.1235", review: "wp6.1234", closed: "wp6.636" });
export const isPlanKind = (k: EduKind) => k === "student_plan" || k === "teacher_plan";
/** Referral statuses mirror public._edu_validate (see src/components/guidance/model.ts REF_STATUS). */
export const REFERRAL_STATUS: Record<string, string> = lz({ draft: "wp6.1233", sent: "wp6.1232", triage: "wp6.713", accepted: "wp6.1231", needs_info: "wp6.711", closed: "wp6.636" });
export const statusOptions = (k: EduKind) => (isPlanKind(k) ? PLAN_STATUS : k === "referral" ? REFERRAL_STATUS : EDU_STATUS);
/** Must match private.edu_plan_check evidence list. */
export const EVIDENCE_SOURCES: Record<string, string> = lz({ diagnostic: "wp6.1230", prior_test: "wp6.1229", homework: "wp6.1228", observation: "wp6.1227", work_sample: "wp6.1226" });
export const OUTCOMES: Record<string, string> = lz({ achieved: "wp6.1225", partial: "wp6.1224", revise: "wp6.1223" });
export type Baseline = { type: "" | "count" | "scale"; score?: string; total?: string; level?: string; scale?: string };
export type GoalDetail = { skill: string; baseline: string; target: string; mastery: string; activity: string; strategy: string; resources: string; owner: string; start: string; review: string; end: string; verify: string; evidence: string };
export type PlanData = { skills: string[]; unit: string; strengths: string; evidence: string[]; baseline: Baseline; notes: string; goal_details: GoalDetail[]; outcome?: string; outcome_note?: string; next_step?: string; share_intent?: boolean; home_activities?: string; share?: Share; source?: string; visit_id?: string; opportunity?: string; support_notes?: string };
/** What the guardian sees; must match private._edu_share defaults (goals, dates on). */
export type Share = { goals: boolean; home: boolean; dates: boolean; progress: boolean; home_notes: boolean };
export const DEFAULT_SHARE: Share = { goals: true, home: false, dates: true, progress: false, home_notes: false };
export const SHARE_LABELS: Record<keyof Share, string> = lz({ goals: "wp6.1222", home: "wp6.1014", dates: "wp6.1221", progress: "wp6.1220", home_notes: "wp6.1219" });
export const EMPTY_GOAL: GoalDetail = { skill: "", baseline: "", target: "", mastery: "", activity: "", strategy: "", resources: "", owner: "", start: "", review: "", end: "", verify: "", evidence: "" };
export const emptyPlan = (): PlanData => ({ skills: [], unit: "", strengths: "", evidence: [], baseline: { type: "" }, notes: "", goal_details: [] });
export function baselineText(b: Baseline | undefined) {
  if (!b?.type) return "";
  return b.type === "count" ? tr("wp6.1218", { p1: b.score ?? "", p2: b.total ?? "" }) : `${b.level ?? ""}${b.scale ? ` (${b.scale})` : ""}`;
}
/** Client mirror of private.edu_plan_check: issues that block leaving draft. Empty list = ready. */
export function planIssues(p: { description: string; goals: string[]; plan: PlanData }, status: string): string[] {
  const out: string[] = []; const b = p.plan.baseline;
  if (b.type === "count") { const s = Number(b.score), t = Number(b.total); if (b.score === "" || b.total === "" || !Number.isFinite(s) || !Number.isFinite(t) || t <= 0 || s < 0 || s > t) out.push(tr("wp6.1217")); }
  if (status === "draft") return out;
  if (!p.plan.skills.length) out.push(tr("wp6.1216"));
  if (!p.description.trim()) out.push(tr("wp6.1215"));
  if (!p.plan.evidence.length) out.push(tr("wp6.1214"));
  if (!b.type || (b.type === "scale" && !b.level?.trim())) out.push(tr("wp6.1213"));
  if (!p.goals.length) out.push(tr("wp6.1175"));
  if (p.plan.goal_details.length !== p.goals.length) out.push(tr("wp6.1174"));
  p.plan.goal_details.forEach((g, i) => {
    if (!g.target.trim() || !g.mastery.trim() || !g.activity.trim() || !g.verify.trim()) out.push(tr("wp6.1212", { p1: i + 1 }));
    if (g.start && g.end && g.end < g.start) out.push(tr("wp6.1172", { p1: i + 1 }));
  });
  if (status === "closed" && (!p.plan.outcome || !OUTCOMES[p.plan.outcome] || !p.plan.outcome_note?.trim())) out.push(tr("wp6.1211"));
  return out;
}
/** Editable starting points per category — never auto-applied targets or mastery thresholds. */
export const GOAL_TEMPLATES: Record<string, { goal: string; activity: string; verify: string }[]> = lz({
  reading: [{ goal: "wp6.1210", activity: "wp6.1209", verify: "wp6.1208" }],
  writing: [{ goal: "wp6.1207", activity: "wp6.1206", verify: "wp6.1205" }],
  math: [{ goal: "wp6.1204", activity: "wp6.1203", verify: "wp6.1202" }],
  comprehension: [{ goal: "wp6.1201", activity: "wp6.1200", verify: "wp6.1199" }],
  skills: [{ goal: "wp6.1198", activity: "wp6.1197", verify: "wp6.1196" }],
  learning_behavior: [{ goal: "wp6.1195", activity: "wp6.1194", verify: "wp6.1193" }],
});

export const PHASES: Record<string, string> = lz({ pre: "wp6.1192", formative: "wp6.1191", post: "wp6.1190" });
export function measureText(m: Pick<Measure, "scale" | "score" | "total" | "level" | "scale_label">) { return m.scale === "count" ? tr("wp6.1189", { p1: Number(m.score), p2: Number(m.total) }) : `${m.level}${m.scale_label ? ` (${m.scale_label})` : ""}`; }
/** Start vs latest for one goal. Change is shown only when both use the same count scale, total and tool; a percentage only with a pre measure and a later one on that same basis. */
export function compareMeasures(ms: Measure[]): { start?: Measure; latest?: Measure; change?: string; reason?: string } {
  const sorted = [...ms].sort((a, b) => (a.measured_on + a.created_at).localeCompare(b.measured_on + b.created_at));
  const start = sorted.find((m) => m.phase === "pre") ?? sorted[0]; const latest = sorted.at(-1);
  if (!start || !latest) return { reason: tr("wp6.1188") };
  if (start === latest) return { start, latest, reason: tr("wp6.1187") };
  if (start.scale !== "count" || latest.scale !== "count") return { start, latest, reason: tr("wp6.1186") };
  if (Number(start.total) !== Number(latest.total) || start.tool.trim() !== latest.tool.trim()) return { start, latest, reason: tr("wp6.1185") };
  const d = Number(latest.score) - Number(start.score); const pts = tr("wp6.1184", { p1: d > 0 ? "+" : "", d, p3: Number(start.total) });
  return { start, latest, change: start.phase === "pre" ? tr("wp6.1183", { pts, p2: d > 0 ? "+" : "", p3: Math.round((d / Number(start.total)) * 100) }) : pts };
}

/** Teacher improvement plans (supervisor-owned); must match private.edu_tplan_check. */
export const TEACHER_SOURCES: Record<string, string> = lz({ visit: "wp6.1182", observation: "wp6.1181", results: "wp6.1180", self: "wp6.1179", other: "wp6.863" });
export type TGoal = { indicator: string; support: string; owner: string; start: string; review: string; end: string; evidence: string; feedback: string; impact: string };
export const EMPTY_TGOAL: TGoal = { indicator: "", support: "", owner: "", start: "", review: "", end: "", evidence: "", feedback: "", impact: "" };
export function tPlanIssues(p: { description?: string; goals: string[]; plan: { source?: string; opportunity?: string; goal_details?: Partial<TGoal>[] } }, status: string): string[] {
  if (status === "draft") return [];
  const out: string[] = []; const d = p.plan.goal_details ?? [];
  if (!p.plan.source) out.push(tr("wp6.1178"));
  if (!p.plan.opportunity?.trim()) out.push(tr("wp6.1177"));
  if (p.description !== undefined && !p.description.trim()) out.push(tr("wp6.1176"));
  if (!p.goals.length) out.push(tr("wp6.1175"));
  if (d.length !== p.goals.length) out.push(tr("wp6.1174"));
  d.forEach((g, i) => { if (!g.indicator?.trim() || !g.support?.trim()) out.push(tr("wp6.1173", { p1: i + 1 })); if (g.start && g.end && g.end < g.start) out.push(tr("wp6.1172", { p1: i + 1 })); });
  return out;
}

/** Plan dashboard filters; keys match private.edu_match (tab/stage/grade/section/course/teacher). */
export type PlanTab = "" | "mine" | "active" | "attention" | "closed";
export const PLAN_TABS: Record<Exclude<PlanTab, "">, string> = lz({ mine: "wp6.1134", active: "wp6.1133", attention: "wp6.1121", closed: "wp6.710" });
export type PlanFilter = EduFilter & { tab: PlanTab; stage: string; grade: string; section: string; course: string; teacher: string };
export const EMPTY_PLAN_FILTER: PlanFilter = { ...EMPTY_FILTER, tab: "active", stage: "", grade: "", section: "", course: "", teacher: "" };
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
