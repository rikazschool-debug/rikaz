// Automation shared maps — verbatim from the web sources so Arabic copy and semantics match exactly.
// Sources: smart-school-management/src/components/automation/{lib.ts,page.tsx,access.tsx,channels-tab.tsx,templates.tsx,dashboard.tsx,designer/meta.ts,designer/sim.tsx,designer/groups.tsx}
import type { AuMe, Row } from "../../../api/staff-ops";
import { t as tr } from "../../../i18n";
import { getLang, type Lang } from "../../../i18n/core";

/** ثوابت بيانات على مستوى الوحدة تحتوي نصوصًا مترجمة: تُقيَّم كسلًا وتُعاد عند تغيّر اللغة. */
const lz = <T extends object>(f: () => T): T => {
  let lang: Lang | null = null;
  let value: T | null = null;
  const cur = (): T => {
    if (value === null || lang !== getLang()) { value = f(); lang = getLang(); }
    return value;
  };
  return new Proxy({} as T, {
    get: (_, p) => (cur() as Record<PropertyKey, unknown>)[p],
    has: (_, p) => p in (cur() as object),
    ownKeys: () => Reflect.ownKeys(cur() as object),
    getOwnPropertyDescriptor: (_, p) => {
      const dsc = Object.getOwnPropertyDescriptor(cur(), p);
      return dsc ? { ...dsc, configurable: true } : undefined;
    },
  });
};


// ---- lib.ts ----
export const msFmt = (v?: number | null) => (v == null ? "—" : v >= 60000 ? tr("wp2.auSh.1", { p0: Math.round(v / 60000) }) : v >= 1000 ? tr("wp2.auSh.2", { p0: (v / 1000).toFixed(1) }) : `${v} ms`);

export const can = (me: AuMe | null | undefined, k: string) => !!me && (me.owner || !!me.perms[k]);

export const RULE_ST: Record<string, [string, string, string]> = lz(() => ({
  draft: [tr("wp2.auSh.3"), "bg-muted text-muted-foreground", tr("wp2.auSh.4")],
  validated: [tr("wp2.auSh.5"), "bg-secondary text-secondary-foreground", tr("wp2.auSh.6")],
  simulated: [tr("wp2.auSh.7"), "bg-secondary text-secondary-foreground", tr("wp2.auSh.8")],
  pending_review: [tr("wp2.auSh.9"), "bg-warning/15 text-warning-foreground", tr("wp2.auSh.10")],
  pending_approval: [tr("wp2.auSh.11"), "bg-warning/15 text-warning-foreground", tr("wp2.auSh.12")],
  needs_changes: [tr("wp2.auSh.13"), "bg-destructive/10 text-destructive", tr("wp2.auSh.14")],
  rejected: [tr("wp2.auSh.15"), "bg-destructive/10 text-destructive", tr("wp2.auSh.16")],
  approved: [tr("wp2.auSh.17"), "bg-primary/10 text-primary", tr("wp2.auSh.18")],
  paused: [tr("wp2.auSh.19"), "bg-secondary text-secondary-foreground", tr("wp2.auSh.20")],
  active: [tr("wp2.auOv.22"), "bg-primary/15 text-primary", tr("wp2.auSh.21")],
  archived: [tr("wp2.auSh.22"), "bg-muted text-muted-foreground", tr("wp2.auSh.23")],
}));
export const RISK: Record<string, [string, string, string]> = lz(() => ({
  low: [tr("wp2.auSh.24"), "bg-primary/10 text-primary", tr("wp2.auSh.25")],
  medium: [tr("wp2.auSh.26"), "bg-warning/15 text-warning-foreground", tr("wp2.auSh.27")],
  high: [tr("wp2.auSh.28"), "bg-destructive/10 text-destructive", tr("wp2.auSh.29")],
}));
export const JOB_ST: Record<string, [string, string]> = lz(() => ({
  queued: [tr("wp2.auOv.6"), "bg-secondary text-secondary-foreground"], done: [tr("wp2.auOv.3"), "bg-primary/15 text-primary"],
  cancelled: [tr("wp2.auOv.5"), "bg-muted text-muted-foreground"], dead: [tr("wp2.auSh.30"), "bg-destructive/10 text-destructive"],
}));
export const SCHED: Record<string, string> = lz(() => ({
  event: tr("wp2.auSh.31"), condition: tr("wp2.auSh.32"), every_5m: tr("wp2.auSh.33"), every_15m: tr("wp2.auSh.34"), every_30m: tr("wp2.auSh.35"),
  hourly: tr("wp2.auSh.36"), daily: tr("wp2.auSh.37"), weekly: tr("wp2.auSh.38"), monthly: tr("wp2.auSh.39"), at: tr("wp2.auSh.40"), manual: tr("wp2.auSh.41"), on_change: tr("wp2.auSh.42"),
}));
export const AUDIT_ACT: Record<string, string> = lz(() => ({
  save_draft: tr("wp2.auSh.43"), approve: tr("wp2.auSh.44"), activate: tr("wp2.auRul.19"), deactivate: tr("wp2.auSh.45"), run_now: tr("wp2.auSh.46"), retry: tr("wp2.auSh.47"),
  kill_switch: tr("wp2.auSh.48"), clone: tr("wp2.auSh.49"), archive: tr("wp2.auRul.30"), unarchive: tr("wp2.auRul.28"), restore_version: tr("wp2.auSh.50"), settings: tr("wp2.auSh.51"),
  validate: tr("wp2.auSh.52"), simulate: tr("wp2.auSh.53"), submit: tr("wp2.auRul.14"), review_pass: tr("wp2.auSh.54"), return: tr("wp2.auSh.55"), reject: tr("wp2.auSh.56"), create: tr("wp2.auSh.57"),
  delegation_create: tr("wp2.auSh.58"), delegation_revoke: tr("wp2.auSh.59"), policy: tr("wp2.auSh.60"), denied: tr("wp2.auSh.61"), platform_kill: tr("wp2.auSh.62"),
}));
const ERR: [RegExp, string][] = lz(() => ([
  [/condition no longer true/, tr("wp2.auSh.63")], [/rule condition false/, tr("wp2.auSh.64")],
  [/rule inactive\/changed or killed/, tr("wp2.auSh.65")], [/school out of scope/, tr("wp2.auSh.66")],
  [/event not ready/, tr("wp2.auSh.67")], [/approval authority lost/, tr("wp2.auSh.68")],
]));
export const jobError = (e?: string | null) => (e ? ERR.find(([r]) => r.test(e))?.[1] ?? e : "—");
export const DOW = lz(() => ([tr("wp2.auSh.69"), tr("wp2.auSh.70"), tr("wp2.auSh.71"), tr("wp2.auSh.72"), tr("wp2.auSh.73"), tr("wp2.auSh.74"), tr("wp2.auSh.75")]));

// ---- designer/meta.ts (serverMsg) ----
const SERVER: [RegExp, string][] = lz(() => ([
  [/forbidden|permission denied|42501/, tr("wp2.auAcc.1")],
  [/simulate the saved rule first/, tr("wp2.auSh.76")], [/submit for approval first/, tr("wp2.auSh.77")],
  [/no changes to approve/, tr("wp2.auSh.78")], [/rule changed since submission/, tr("wp2.auSh.79")],
  [/rule is not awaiting review/, tr("wp2.auSh.80")], [/rule is not awaiting a decision/, tr("wp2.auSh.81")],
  [/high risk rules are approved by the system manager only/, tr("wp2.auSh.82")],
  [/high risk rules are activated by the system manager only/, tr("wp2.auSh.83")],
  [/cannot approve your own or reviewed rule/, tr("wp2.auSh.84")], [/cannot decide on your own rule/, tr("wp2.auSh.85")],
  [/separate approver required/, tr("wp2.auSh.86")], [/submitter delegation ended/, tr("wp2.auSh.87")],
  [/approval authority ended/, tr("wp2.auSh.88")], [/reason required/, tr("wp2.auSh.89")],
  [/cannot delegate to yourself/, tr("wp2.auSh.90")], [/user already has full authority/, tr("wp2.auSh.91")],
  [/not a staff member/, tr("wp2.auSh.92")], [/scope exceeds the user's schools/, tr("wp2.auSh.94")],
  [/end must be after start/, tr("wp2.auSh.95")], [/action not delegable/, tr("wp2.auSh.96")],
  [/choose schools or all/, tr("wp2.auAcc.28")], [/already revoked/, tr("wp2.auSh.97")],
  [/recipient (\w+) already notified by an existing service/, tr("wp2.auSh.98")],
  [/recipient (\w+) not allowed/, tr("wp2.auSh.99")], [/assignee (\w+) not allowed/, tr("wp2.auSh.100")],
  [/guardian not allowed/, tr("wp2.auSh.101")], [/central events notify the owner only/, tr("wp2.auSh.102")],
  [/variables are not allowed in family messages/, tr("wp2.auSh.103")], [/variable (\w+) not allowed/, tr("wp2.auSh.104")],
  [/message may not contain code or markup/, tr("wp2.auSh.105")], [/schedule (\w+) does not fit this event/, tr("wp2.auSh.106")],
  [/at needs a future Riyadh time/, tr("wp2.auSh.107")], [/tasks need a school event/, tr("wp2.auSh.108")],
  [/too many steps/, tr("wp2.auSh.109")], [/too many conditions/, tr("wp2.auSh.110")], [/nesting too deep/, tr("wp2.auSh.111")],
  [/unknown operator|operator .* not valid/, tr("wp2.auSh.112")], [/number expected|percent 0..100|date YYYY-MM-DD|boolean expected|text expected|unknown status value|one value required|list value required/, tr("wp2.auSh.113")],
  [/unknown variable/, tr("wp2.auSh.114")], [/name 3..120/, tr("wp2.auSh.115")], [/event not ready/, tr("wp2.auSh.116")],
  [/step (\w+) not available/, tr("wp2.auSh.117")], [/archived rule/, tr("wp2.auSh.118")], [/approve first/, tr("wp2.auSh.119")],
  [/choose a maintenance category/, tr("wp2.auSh.120")],
  [/this event has no employee/, tr("wp2.auSh.121")], [/choose an active letter template/, tr("wp2.auSh.122")],
  [/choose who may open the report/, tr("wp2.auSh.123")], [/report fields/, tr("wp2.auSh.124")], [/report source not available/, tr("wp2.auSh.125")],
  [/field\/value not allowed/, tr("wp2.auSh.126")], [/grouped mode/, tr("wp2.auSh.127")],
  [/check every|maximum wait/, tr("wp2.auSh.128")], [/wait until: choose a date field/, tr("wp2.auSh.129")],
  [/choose an approved WhatsApp template/, tr("wp2.auSh.130")], [/map every template variable/, tr("wp2.auSh.131")],
  [/template variable (\w+) needs a value/, tr("wp2.auSh.132")], [/channel (\w+) is not ready/, tr("wp2.auSh.133")], [/template set without the WhatsApp channel/, tr("wp2.auSh.134")],
  [/escalation uses internal notifications only/, tr("wp2.auSh.135")], [/WhatsApp is not allowed for restricted events/, tr("wp2.auSh.136")],
  [/choose a bus maintenance category/, tr("wp2.auSh.137")], [/choose a bus/, tr("wp2.auSh.138")], [/document text/, tr("wp2.auSh.139")], [/choose who may open the document/, tr("wp2.auSh.140")],
  [/instant reaction is not available/, tr("wp2.auSh.141")],
  [/school/i, tr("wp2.auSh.142")],
]));
export function serverMsg(m: string): string {
  for (const [r, s] of SERVER) { const x = r.exec(m); if (x) return s.replace("$1", x[1] ?? ""); }
  return m;
}

// ---- page.tsx maps ----
export const EV_ST: Record<string, string> = lz(() => ({ tested: tr("wp2.auSh.143"), wired: tr("wp2.auSh.144"), registered: tr("wp2.auSh.145"), blocked: tr("wp2.auSh.146") }));
export const AC_ST: Record<string, string> = lz(() => ({ ready: tr("wp2.spForm.31"), registered: tr("wp2.auSh.147"), forbidden: tr("wp2.auSh.148") }));
export const SEC_ST: Record<string, string> = lz(() => ({ wired: tr("wp2.auSh.144"), pending: tr("wp2.auSh.145"), excluded: tr("wp2.auSh.149") }));
export const DELIV: Record<string, string> = lz(() => ({ captured_instant: tr("wp2.auSh.150"), scheduled_scan: tr("wp2.auSh.151") }));
export const MANAGE: Record<string, string> = lz(() => ({ keep: tr("wp2.auSh.152"), candidate: tr("wp2.auSh.153"), later: tr("wp2.auSh.154"), engine: tr("wp2.auSh.155") }));
const SKIP: Record<string, string> = lz(() => ({ "not_allowed": tr("wp2.auSh.156"), "conflict:other_rule_first": tr("wp2.auSh.157"), "cap:deferred_next_day": tr("wp2.auSh.158"), "cap:cancelled_after_0_days": tr("wp2.auSh.159"), "loop_guard:automated_source": tr("wp2.auSh.160"), "task:no_authorized_assignee": tr("wp2.auRun.26"), "review:no_authorized_assignee": tr("wp2.auSh.161") }));
export const skipLabel = (k: string) => SKIP[k] ?? (k.startsWith("not_allowed") ? `${SKIP["not_allowed"]} (${k.split(":")[1]})` : k.startsWith("cap:cancelled") ? tr("wp2.auSh.162") : k);
export const SENS: Record<string, string> = lz(() => ({ normal: tr("wp2.auSh.163"), sensitive: tr("wp2.auSh.164"), restricted: tr("wp2.auSh.165") }));
export const TYPE: Record<string, string> = lz(() => ({ number: tr("wp2.auSh.166"), percent: tr("wp2.auSh.167"), text: tr("wp2.auSh.168"), status: tr("wp2.auSh.169"), date: tr("wp2.auSh.170"), bool: tr("wp2.auSh.171"), uuid: tr("wp2.auSh.172") }));

// ---- tabs (page.tsx AU_GROUPS/TAB_PERM) ----
export type AuTab = "overview" | "rules" | "designer" | "approvals" | "events" | "conditions" | "actions" | "schedule" | "simulate" | "monitor" | "failed" | "existing" | "audit" | "channels" | "access" | "settings" | "templates";
export const AU_GROUPS: { l: string; d: string; tabs: { k: AuTab; l: string }[] }[] = lz(() => ([
  { l: tr("wp2.auSh.173"), d: tr("wp2.auSh.174"), tabs: [{ k: "overview", l: tr("wp2.auSh.175") }, { k: "rules", l: tr("wp2.auSh.176") }, { k: "templates", l: tr("wp2.auSh.177") }, { k: "designer", l: tr("wp2.auSh.178") }, { k: "approvals", l: tr("wp2.auSh.179") }] },
  { l: tr("wp2.auSh.180"), d: tr("wp2.auSh.181"), tabs: [{ k: "events", l: tr("wp2.auSh.182") }, { k: "conditions", l: tr("wp2.auSh.183") }, { k: "actions", l: tr("wp2.auSh.184") }, { k: "schedule", l: tr("wp2.auSh.185") }] },
  { l: tr("wp2.auSh.186"), d: tr("wp2.auSh.187"), tabs: [{ k: "simulate", l: tr("wp2.auSh.188") }, { k: "monitor", l: tr("wp2.auSh.189") }, { k: "failed", l: tr("wp2.auSh.190") }, { k: "existing", l: tr("wp2.auSh.191") }, { k: "channels", l: tr("wp2.auSh.192") }, { k: "audit", l: tr("wp2.auSh.193") }] },
  { l: tr("wp2.auSh.194"), d: tr("wp2.auSh.195"), tabs: [{ k: "access", l: tr("wp2.auSh.196") }, { k: "settings", l: tr("wp2.auSh.197") }] },
]));
const TAB_PERM: Record<AuTab, string[] | "owner"> = {
  overview: ["au_view.dashboard"], rules: ["au_view.rules"], designer: ["au_manage.designer"], approvals: ["au_control.review", "au_control.approve", "au_control.reject"],
  events: ["au_view.events"], conditions: ["au_view.conditions"], actions: ["au_view.actions"], schedule: ["au_view.schedule"], simulate: ["au_manage.simulate"],
  monitor: ["au_view.runs"], failed: ["au_view.failed"], existing: ["au_view.jobs"], channels: ["au_view.runs"], audit: ["au_view.audit"], access: "owner", settings: "owner", templates: ["au_view.center"],
};
export const tabAllowed = (me: AuMe | null | undefined, t: AuTab) => { const p = TAB_PERM[t]; return !!me && (me.owner || (p !== "owner" && p.some((k) => can(me, k)))); };
export const allowedGroups = (me: AuMe | null | undefined) =>
  AU_GROUPS.map((g) => ({ ...g, tabs: g.tabs.filter((t) => tabAllowed(me, t.k)) })).filter((g) => g.tabs.length > 0);

// ---- access.tsx ----
export const DST: Record<string, string> = lz(() => ({ live: tr("wp2.auSh.198"), scheduled: tr("wp2.auSh.199"), expired: tr("wp2.auSh.200"), revoked: tr("wp2.auSh.201") }));
export const ACTS: [string, string][] = lz(() => ([["notify", tr("wp2.auSh.202")], ["reminder", tr("wp2.auSh.203")], ["escalate", tr("wp2.auSh.204")], ["task", tr("wp2.auSh.205")], ["review", tr("wp2.auSh.206")]]));
export const ROLE: Record<string, string> = lz(() => ({ principal: tr("wp2.auSh.207"), vice_principal: tr("wp2.auSh.208"), teacher: tr("wp2.auSh.209"), dept_head: tr("wp2.auSh.210"), supervisor: tr("wp2.auSh.211"), student_affairs: tr("wp2.auSh.212"), counselor: tr("wp2.auSh.213"), nurse: tr("wp2.auSh.214"), security: tr("wp2.auSh.215") }));

// ---- channels-tab.tsx ----
export const MSG_ST: Record<string, string> = lz(() => ({
  simulated: tr("wp2.auSh.53"), queued: tr("wp2.auOv.6"), sending: tr("wp2.auSh.216"),
  accepted: tr("wp2.auSh.217"), delivered: tr("wp2.auSh.218"), read: tr("wp2.auSh.219"),
  failed: tr("wp2.auSh.220"), unknown: tr("wp2.auSh.221"), cancelled: tr("wp2.auSh.222"),
}));
export const READY: Record<string, string> = lz(() => ({ ready: tr("wp2.auSh.223"), simulation: tr("wp2.auSh.224"), not_ready: tr("wp2.auSh.225") }));

// ---- templates.tsx ----
export const TPL_RISK: Record<string, string> = lz(() => ({ low: tr("wp2.auSh.226"), medium: tr("wp2.auSh.227"), high: tr("wp2.auSh.228") }));
export const TPL_ST: Record<string, string> = lz(() => ({ ready: tr("wp2.auSh.229"), draft: tr("wp2.auSh.3"), archived: tr("wp2.auSh.230") }));
export const OPS: Record<string, string> = lz(() => ({ eq: tr("wp2.auSh.231"), neq: tr("wp2.auSh.232"), gt: tr("wp2.auSh.233"), lt: tr("wp2.auSh.234"), gte: tr("wp2.auSh.235"), lte: tr("wp2.auSh.236"), contains: tr("wp2.auSh.237"), not_contains: tr("wp2.auSh.238"), in: tr("wp2.auSh.239"), not_in: tr("wp2.auSh.240"), between: tr("wp2.auSh.241"), empty: tr("wp2.auSh.242"), not_empty: tr("wp2.auSh.243"), before: tr("wp2.auSh.244"), after: tr("wp2.auSh.245"), within_days: tr("wp2.auSh.246") }));
export const TPL_SCHED: Record<string, string> = lz(() => ({ daily: tr("wp2.auSh.37"), weekly: tr("wp2.auSh.38"), monthly: tr("wp2.auSh.39"), condition: tr("wp2.auSh.32"), on_change: tr("wp2.auSh.247"), hourly: tr("wp2.auSh.36"), manual: tr("wp2.auSh.248") }));

// ---- dashboard.tsx STEP ----
export const STEP: Record<string, string> = lz(() => ({ notify: tr("wp2.auSh.249"), reminder: tr("wp2.auSh.203"), escalate: tr("wp2.auSh.204"), task: tr("wp2.auSh.250"), review: tr("wp2.auSh.206"), wait: tr("wp2.auSh.251"), if: tr("wp2.auSh.252"), parallel: tr("wp2.auSh.253"), stop: tr("wp2.auSh.254") }));

// ---- designer/groups.tsx (groupLabel + BY) ----
export const BY: [string, string][] = lz(() => ([
  ["role", tr("wp2.auSh.255")], ["person", tr("wp2.auSh.256")], ["record", tr("wp2.auSh.257")], ["title", tr("wp2.auSh.258")],
  ["category", tr("wp2.auSh.259")], ["dept", tr("wp2.auSh.260")], ["manager", tr("wp2.auSh.261")], ["step", tr("wp2.auSh.262")],
]));
export const groupLabel = (via: string) => { const f = via?.startsWith("fallback:"); const k = f ? via.slice(9) : via; return (f ? tr("wp2.auSh.263") : "") + (BY.find((b) => b[0] === k)?.[1] ?? k); };

// ---- designer/sim.tsx ----
export const SIM_STEP: Record<string, string> = lz(() => ({ notify: tr("wp2.auSh.249"), reminder: tr("wp2.auSh.203"), escalate: tr("wp2.auSh.204"), task: tr("wp2.auSh.250"), review: tr("wp2.auSh.206") }));
export const SIM_EXCL: Record<string, string> = lz(() => ({ outside_scope: tr("wp2.auSh.264"), condition_false: tr("wp2.auSh.265") }));
export const simRC = (r: Row | null | undefined, c: string) => ((r?.recipients ?? []) as Row[]).find((x) => x.code === c)?.label ?? c;
