// Automation shared maps — verbatim from the web sources so Arabic copy and semantics match exactly.
// Sources: smart-school-management/src/components/automation/{lib.ts,page.tsx,access.tsx,channels-tab.tsx,templates.tsx,dashboard.tsx,designer/meta.ts,designer/sim.tsx,designer/groups.tsx}
import type { AuMe, Row } from "../../../api/staff-ops";
import { t } from "../../../i18n";

/** خريطة عرض مترجمة عند الوصول (القيم مفاتيح au.sh.*). */
const tg = <T extends Record<string, string>>(m: T, prefix: string): T => {
  const o = {} as T;
  for (const k of Object.keys(m)) Object.defineProperty(o, k, { get: () => t(`${prefix}${k}`), enumerable: true });
  return o;
};
/** ثلاثيات [تسمية، صنف ويب، وصف]: التسمية والوصف يُترجمان عند الوصول وصنف الويب يبقى كما هو. */
const tg3 = <T extends Record<string, [string, string, string]>>(m: T, prefix: string): T => {
  const o = {} as T;
  for (const k of Object.keys(m)) {
    const tuple = ["", m[k][1], ""] as [string, string, string];
    Object.defineProperty(tuple, 0, { get: () => t(`${prefix}${k}`), enumerable: true });
    Object.defineProperty(tuple, 2, { get: () => t(`${prefix}${k}.d`), enumerable: true });
    o[k as keyof T] = tuple as T[keyof T];
  }
  return o;
};
/** ثنائيات [تسمية، صنف ويب]: التسمية تُترجم عند الوصول. */
const tg2 = <T extends Record<string, [string, string]>>(m: T, prefix: string): T => {
  const o = {} as T;
  for (const k of Object.keys(m)) {
    const tuple = ["", m[k][1]] as [string, string];
    Object.defineProperty(tuple, 0, { get: () => t(`${prefix}${k}`), enumerable: true });
    o[k as keyof T] = tuple as T[keyof T];
  }
  return o;
};
/** أزواج [قيمة، تسمية]: التسمية تُترجم عند الوصول. */
const tgP = (rows: [string, string][], prefix: string): [string, string][] =>
  rows.map(([k]) => {
    const row = [k, ""] as [string, string];
    Object.defineProperty(row, 1, { get: () => t(`${prefix}${k}`), enumerable: true });
    return row;
  });
/** مصفوفة أيام مترجمة عند الوصول (مفتاح sp.days المشترك). */
const arr7 = (key: string): string[] => {
  const a = new Array(7);
  for (let i = 0; i < 7; i++) Object.defineProperty(a, i, { get: () => t(key).split(",")[i], enumerable: true });
  return a as string[];
};

// ---- lib.ts ----
export const msFmt = (v?: number | null) => (v == null ? "—" : v >= 60000 ? t("au.sh.msMin", { v: Math.round(v / 60000) }) : v >= 1000 ? t("au.sh.msSec", { v: (v / 1000).toFixed(1) }) : `${v} ms`);

export const can = (me: AuMe | null | undefined, k: string) => !!me && (me.owner || !!me.perms[k]);

export const RULE_ST: Record<string, [string, string, string]> = tg3({
  draft: ["", "bg-muted text-muted-foreground", ""], validated: ["", "bg-secondary text-secondary-foreground", ""], simulated: ["", "bg-secondary text-secondary-foreground", ""], pending_review: ["", "bg-warning/15 text-warning-foreground", ""], pending_approval: ["", "bg-warning/15 text-warning-foreground", ""], needs_changes: ["", "bg-destructive/10 text-destructive", ""], rejected: ["", "bg-destructive/10 text-destructive", ""], approved: ["", "bg-primary/10 text-primary", ""], paused: ["", "bg-secondary text-secondary-foreground", ""], active: ["", "bg-primary/15 text-primary", ""], archived: ["", "bg-muted text-muted-foreground", ""],
}, "au.sh.ruleSt.");
export const RISK: Record<string, [string, string, string]> = tg3({
  low: ["", "bg-primary/10 text-primary", ""], medium: ["", "bg-warning/15 text-warning-foreground", ""], high: ["", "bg-destructive/10 text-destructive", ""],
}, "au.sh.risk.");
export const JOB_ST: Record<string, [string, string]> = tg2({queued: ["", "bg-secondary text-secondary-foreground"], done: ["", "bg-primary/15 text-primary"], cancelled: ["", "bg-muted text-muted-foreground"], dead: ["", "bg-destructive/10 text-destructive"]}, "au.sh.jobSt.");
export const SCHED: Record<string, string> = tg({event: "", condition: "", every_5m: "", every_15m: "", every_30m: "", hourly: "", daily: "", weekly: "", monthly: "", at: "", manual: "", on_change: ""}, "au.sh.sched.");
export const AUDIT_ACT: Record<string, string> = tg({save_draft: "", approve: "", activate: "", deactivate: "", run_now: "", retry: "", kill_switch: "", clone: "", archive: "", unarchive: "", restore_version: "", settings: "", validate: "", simulate: "", submit: "", review_pass: "", return: "", reject: "", create: "", delegation_create: "", delegation_revoke: "", policy: "", denied: "", platform_kill: ""}, "au.sh.audit.");
const ERR: [RegExp, string][] = [
  [/condition no longer true/, "au.job.1"], [/rule condition false/, "au.job.2"],
  [/rule inactive\/changed or killed/, "au.job.3"], [/school out of scope/, "au.job.4"],
  [/event not ready/, "au.job.5"], [/approval authority lost/, "au.job.6"],
];
export const jobError = (e?: string | null) => (e ? (ERR.find(([r]) => r.test(e))?.[1] ? t(ERR.find(([r]) => r.test(e))![1]) : e) : "—");
export const DOW: string[] = arr7("sp.days");

// ---- designer/meta.ts (serverMsg) ----
const SERVER: [RegExp, string][] = [
  [/forbidden|permission denied|42501/, "au.srv.1"],
  [/simulate the saved rule first/, "au.srv.2"], [/submit for approval first/, "au.srv.3"],
  [/no changes to approve/, "au.srv.4"], [/rule changed since submission/, "au.srv.5"],
  [/rule is not awaiting review/, "au.srv.6"], [/rule is not awaiting a decision/, "au.srv.7"],
  [/high risk rules are approved by the system manager only/, "au.srv.8"],
  [/high risk rules are activated by the system manager only/, "au.srv.9"],
  [/cannot approve your own or reviewed rule/, "au.srv.10"], [/cannot decide on your own rule/, "au.srv.11"],
  [/separate approver required/, "au.srv.12"], [/submitter delegation ended/, "au.srv.13"],
  [/approval authority ended/, "au.srv.14"], [/reason required/, "au.srv.15"],
  [/cannot delegate to yourself/, "au.srv.16"], [/user already has full authority/, "au.srv.17"],
  [/not a staff member/, "au.srv.18"], [/scope exceeds the user's schools/, "au.srv.19"],
  [/end must be after start/, "au.srv.20"], [/action not delegable/, "au.srv.21"],
  [/choose schools or all/, "au.srv.22"], [/already revoked/, "au.srv.23"],
  [/recipient (\w+) already notified by an existing service/, "au.srv.24"],
  [/recipient (\w+) not allowed/, "au.srv.25"], [/assignee (\w+) not allowed/, "au.srv.26"],
  [/guardian not allowed/, "au.srv.27"], [/central events notify the owner only/, "au.srv.28"],
  [/variables are not allowed in family messages/, "au.srv.29"], [/variable (\w+) not allowed/, "au.srv.30"],
  [/message may not contain code or markup/, "au.srv.31"], [/schedule (\w+) does not fit this event/, "au.srv.32"],
  [/at needs a future Riyadh time/, "au.srv.33"], [/tasks need a school event/, "au.srv.34"],
  [/too many steps/, "au.srv.35"], [/too many conditions/, "au.srv.36"], [/nesting too deep/, "au.srv.37"],
  [/unknown operator|operator .* not valid/, "au.srv.38"], [/number expected|percent 0..100|date YYYY-MM-DD|boolean expected|text expected|unknown status value|one value required|list value required/, "au.srv.39"],
  [/unknown variable/, "au.srv.40"], [/name 3..120/, "au.srv.41"], [/event not ready/, "au.srv.42"],
  [/step (\w+) not available/, "au.srv.43"], [/archived rule/, "au.srv.44"], [/approve first/, "au.srv.45"],
  [/choose a maintenance category/, "au.srv.46"],
  [/this event has no employee/, "au.srv.47"], [/choose an active letter template/, "au.srv.48"],
  [/choose who may open the report/, "au.srv.49"], [/report fields/, "au.srv.50"], [/report source not available/, "au.srv.51"],
  [/field\/value not allowed/, "au.srv.52"], [/grouped mode/, "au.srv.53"],
  [/check every|maximum wait/, "au.srv.54"], [/wait until: choose a date field/, "au.srv.55"],
  [/choose an approved WhatsApp template/, "au.srv.56"], [/map every template variable/, "au.srv.57"],
  [/template variable (\w+) needs a value/, "au.srv.58"], [/channel (\w+) is not ready/, "au.srv.59"], [/template set without the WhatsApp channel/, "au.srv.60"],
  [/escalation uses internal notifications only/, "au.srv.61"], [/WhatsApp is not allowed for restricted events/, "au.srv.62"],
  [/choose a bus maintenance category/, "au.srv.63"], [/choose a bus/, "au.srv.64"], [/document text/, "au.srv.65"], [/choose who may open the document/, "au.srv.66"],
  [/instant reaction is not available/, "au.srv.67"],
  [/school/i, "au.srv.68"],
];
export function serverMsg(m: string): string {
  for (const [r, k] of SERVER) { const x = r.exec(m); if (x) return t(k, { v: x[1] ?? "" }); }
  return m;
}

// ---- page.tsx maps ----
export const EV_ST: Record<string, string> = tg({tested: "", wired: "", registered: "", blocked: ""}, "au.sh.evSt.");
export const AC_ST: Record<string, string> = tg({ready: "", registered: "", forbidden: ""}, "au.sh.acSt.");
export const SEC_ST: Record<string, string> = tg({wired: "", pending: "", excluded: ""}, "au.sh.secSt.");
export const DELIV: Record<string, string> = tg({captured_instant: "", scheduled_scan: ""}, "au.sh.deliv.");
export const MANAGE: Record<string, string> = tg({keep: "", candidate: "", later: "", engine: ""}, "au.sh.manage.");
const SKIP: Record<string, string> = tg({"not_allowed": "", "conflict:other_rule_first": "", "cap:deferred_next_day": "", "cap:cancelled_after_0_days": "", "loop_guard:automated_source": "", "task:no_authorized_assignee": "", "review:no_authorized_assignee": ""}, "au.sh.skip.");
export const skipLabel = (k: string) => SKIP[k] ?? (k.startsWith("not_allowed") ? `${SKIP["not_allowed"]} (${k.split(":")[1]})` : k.startsWith("cap:cancelled") ? t("au.sh.skipCapCancelled") : k);
export const SENS: Record<string, string> = tg({normal: "", sensitive: "", restricted: ""}, "au.sh.sens.");
export const TYPE: Record<string, string> = tg({number: "", percent: "", text: "", status: "", date: "", bool: "", uuid: ""}, "au.sh.type.");

// ---- tabs (page.tsx AU_GROUPS/TAB_PERM) ----
export type AuTab = "overview" | "rules" | "designer" | "approvals" | "events" | "conditions" | "actions" | "schedule" | "simulate" | "monitor" | "failed" | "existing" | "audit" | "channels" | "access" | "settings" | "templates";
const AU_GROUPS_RAW: { l: string; d: string; tabs: { k: AuTab; l: string }[] }[] = [
  { l: "au.sh.grp0.l", d: "au.sh.grp0.d", tabs: [{ k: "overview", l: "au.sh.tab.overview" }, { k: "rules", l: "au.sh.tab.rules" }, { k: "templates", l: "au.sh.tab.templates" }, { k: "designer", l: "au.sh.tab.designer" }, { k: "approvals", l: "au.sh.tab.approvals" }] },
  { l: "au.sh.grp1.l", d: "au.sh.grp1.d", tabs: [{ k: "events", l: "au.sh.tab.events" }, { k: "conditions", l: "au.sh.tab.conditions" }, { k: "actions", l: "au.sh.tab.actions" }, { k: "schedule", l: "au.sh.tab.schedule" }] },
  { l: "au.sh.grp2.l", d: "au.sh.grp2.d", tabs: [{ k: "simulate", l: "au.sh.tab.simulate" }, { k: "monitor", l: "au.sh.tab.monitor" }, { k: "failed", l: "au.sh.tab.failed" }, { k: "existing", l: "au.sh.tab.existing" }, { k: "channels", l: "au.sh.tab.channels" }, { k: "audit", l: "au.sh.tab.audit" }] },
  { l: "au.sh.grp3.l", d: "au.sh.grp3.d", tabs: [{ k: "access", l: "au.sh.tab.access" }, { k: "settings", l: "au.sh.tab.settings" }] },
];
/** تسميات المجموعات والتبويبات تُترجم عند الوصول (المفاتيح au.sh.grp* وau.sh.tab.*). */
export const AU_GROUPS: { l: string; d: string; tabs: { k: AuTab; l: string }[] }[] = AU_GROUPS_RAW.map((g) => ({
  get l() { return t(g.l); }, get d() { return t(g.d); },
  tabs: g.tabs.map((x) => ({ k: x.k, get l() { return t(x.l); } })),
}));
const TAB_PERM: Record<AuTab, string[] | "owner"> = {
  overview: ["au_view.dashboard"], rules: ["au_view.rules"], designer: ["au_manage.designer"], approvals: ["au_control.review", "au_control.approve", "au_control.reject"],
  events: ["au_view.events"], conditions: ["au_view.conditions"], actions: ["au_view.actions"], schedule: ["au_view.schedule"], simulate: ["au_manage.simulate"],
  monitor: ["au_view.runs"], failed: ["au_view.failed"], existing: ["au_view.jobs"], channels: ["au_view.runs"], audit: ["au_view.audit"], access: "owner", settings: "owner", templates: ["au_view.center"],
};
export const tabAllowed = (me: AuMe | null | undefined, t: AuTab) => { const p = TAB_PERM[t]; return !!me && (me.owner || (p !== "owner" && p.some((k) => can(me, k)))); };
export const allowedGroups = (me: AuMe | null | undefined) =>
  AU_GROUPS.map((g) => ({ ...g, tabs: g.tabs.filter((t) => tabAllowed(me, t.k)) })).filter((g) => g.tabs.length > 0);

// ---- access.tsx ----
export const DST: Record<string, string> = tg({live: "", scheduled: "", expired: "", revoked: ""}, "au.sh.dst.");
export const ACTS: [string, string][] = tgP([["notify", ""], ["reminder", ""], ["escalate", ""], ["task", ""], ["review", ""]], "au.sh.acts.");
export const ROLE: Record<string, string> = tg({principal: "", vice_principal: "", teacher: "", dept_head: "", supervisor: "", student_affairs: "", counselor: "", nurse: "", security: ""}, "au.sh.role.");

// ---- channels-tab.tsx ----
export const MSG_ST: Record<string, string> = tg({simulated: "", queued: "", sending: "", accepted: "", delivered: "", read: "", failed: "", unknown: "", cancelled: ""}, "au.sh.msgSt.");
export const READY: Record<string, string> = tg({ready: "", simulation: "", not_ready: ""}, "au.sh.ready.");

// ---- templates.tsx ----
export const TPL_RISK: Record<string, string> = tg({low: "", medium: "", high: ""}, "au.sh.tplRisk.");
export const TPL_ST: Record<string, string> = tg({ready: "", draft: "", archived: ""}, "au.sh.tplSt.");
export const OPS: Record<string, string> = tg({eq: "", neq: "", gt: "", lt: "", gte: "", lte: "", contains: "", not_contains: "", in: "", not_in: "", between: "", empty: "", not_empty: "", before: "", after: "", within_days: ""}, "au.sh.ops.");
export const TPL_SCHED: Record<string, string> = tg({daily: "", weekly: "", monthly: "", condition: "", on_change: "", hourly: "", manual: ""}, "au.sh.tplSched.");

// ---- dashboard.tsx STEP ----
export const STEP: Record<string, string> = tg({notify: "", reminder: "", escalate: "", task: "", review: "", wait: "", if: "", parallel: "", stop: ""}, "au.sh.step.");

// ---- designer/groups.tsx (groupLabel + BY) ----
export const BY: [string, string][] = tgP([["role", ""], ["person", ""], ["record", ""], ["title", ""], ["category", ""], ["dept", ""], ["manager", ""], ["step", ""]], "au.sh.by.");
export const groupLabel = (via: string) => { const f = via?.startsWith("fallback:"); const k = f ? via.slice(9) : via; return (f ? t("au.sh.fallback") : "") + (BY.find((b) => b[0] === k)?.[1] ?? k); };

// ---- designer/sim.tsx ----
export const SIM_STEP: Record<string, string> = tg({notify: "", reminder: "", escalate: "", task: "", review: ""}, "au.sh.simStep.");
export const SIM_EXCL: Record<string, string> = tg({outside_scope: "", condition_false: ""}, "au.sh.simExcl.");
export const simRC = (r: Row | null | undefined, c: string) => ((r?.recipients ?? []) as Row[]).find((x) => x.code === c)?.label ?? c;
