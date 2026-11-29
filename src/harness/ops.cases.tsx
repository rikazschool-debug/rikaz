// Ops (ws/14) harness cases — self-contained (Preview.tsx untouched). The local uncommitted index.js patch
// renders this when the URL hash matches an "ops-*" case (see harness/README.md flow, same conventions).
// Cases: ops-mt, ops-mt-view, ops-bus, ops-tr, ops-sp, ops-sp-view, ops-calls, ops-calls-view, ops-au, ops-au-view.
import "../theme/installScale";
import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { AuthPreviewContext } from "../hooks/useAuth";
import { OpsMaintenance, OpsBusMaintenance } from "../screens/staff/ops/OpsMaintenance";
import { OpsTransport } from "../screens/staff/ops/OpsTransport";
import { OpsSupport } from "../screens/staff/ops/OpsSupport";
import { OpsWhatsApp, WaContact } from "../screens/staff/ops/OpsWhatsApp";
import { OpsCalls } from "../screens/staff/ops/OpsCalls";
import { OpsAutomation } from "../screens/staff/ops/OpsAutomation";

const SCHOOLS = [{ id: "s1", name: "مدرسة النور الأهلية", is_active: true }, { id: "s2", name: "مدرسة الأفق الدولية", is_active: true }];

const MT_ME_FULL = { enabled: true, owner: false, reopen_days: 3, caps: {
  school: { request: SCHOOLS, execute: SCHOOLS, follow: SCHOOLS, view: SCHOOLS, fleet: [] },
  bus: { request: SCHOOLS, execute: SCHOOLS, follow: SCHOOLS, view: SCHOOLS, fleet: SCHOOLS },
} };
const MT_ME_VIEW = { enabled: true, owner: false, reopen_days: 3, caps: {
  school: { request: [], execute: [], follow: [], view: SCHOOLS, fleet: [] },
  bus: { request: [], execute: [], follow: [], view: SCHOOLS, fleet: [] },
} };
const MT_LIST = { total: 3, rows: [
  { id: "m1", n: 1042, title: "تسريب مياه في دورة المياه", school: "مدرسة النور الأهلية", category: "سباكة", place: "الدور الأول", status: "new", priority: "high", created_at: "2026-11-29T05:00:00Z", assignee: null, updates: 0 },
  { id: "m2", n: 1041, title: "تكييف قاعة 3 لا يعمل", school: "مدرسة النور الأهلية", category: "تكييف", place: "قاعة 3", status: "assigned", priority: "medium", created_at: "2026-11-28T07:30:00Z", assignee: "سعد المطيري", updates: 2 },
  { id: "m3", n: 1039, title: "إصلاح باب المختبر", school: "مدرسة الأفق الدولية", category: "نجارة", place: "مختبر العلوم", status: "closed", priority: "low", created_at: "2026-11-25T09:00:00Z", assignee: "سعد المطيري", updates: 4 },
] };

const SP_CAPS_FULL = { view: SCHOOLS, create: SCHOOLS, assign: SCHOOLS, transfer: SCHOOLS, status: SCHOOLS, follow: SCHOOLS, followers: SCHOOLS, export: SCHOOLS, settings: true, owner: false, following: 1, assign_new: SCHOOLS };
const SP_CAPS_VIEW = { view: SCHOOLS, create: [], assign: [], transfer: [], status: [], follow: [], followers: [], export: [], settings: false, owner: false, following: 0, assign_new: [] };
const SP_LIST = [
  { id: "t1", ref: "#88", total: 2, title: "مشكلة في تسجيل الدخول", status: "open", priority: "high", school_name: "مدرسة النور الأهلية", requester_name: "أحمد السيد", requester_role: "guardian", department_name: "الدعم الفني", category: "حسابات الدخول", assignee_name: "نورة العتيبي", updated_at: "2026-11-29T06:00:00Z", overdue: false },
  { id: "t2", ref: "#87", total: 2, title: "طلب تحديث بيانات التواصل", status: "in_progress", priority: "medium", school_name: "مدرسة الأفق الدولية", requester_name: "ريم القحطاني", requester_role: "staff", department_name: "شؤون الموظفين", category: null, assignee_name: null, updated_at: "2026-11-28T10:00:00Z", overdue: true },
];

const MQ_CAPS_FULL = { enabled: true, owner: false, view: true, own: true, link: true, listen: true, download: true, export: true, schools: SCHOOLS, agents: [{ id: "u1", name: "نورة العتيبي" }], sync: { at: "2026-11-29T04:00:00Z", ok: true }, dialer_url: "https://example.com/dialer" };
const MQ_CAPS_VIEW = { enabled: true, owner: false, view: true, own: false, link: false, listen: false, download: false, export: false, schools: SCHOOLS, agents: [{ id: "u1", name: "نورة العتيبي" }], sync: { at: "2026-11-29T04:00:00Z", ok: true }, dialer_url: null };
const MQ_LIST = { total: 2, rows: [
  { id: "c1", other_number: "+966501234821", contact: "أحمد السيد", match_count: 1, direction: "inbound", missed: false, state: "completed", duration: 185, started_at: "2026-11-29T06:10:00Z", school: "مدرسة النور الأهلية", agent: "نورة العتيبي", tickets: 1, open_followups: 0 },
  { id: "c2", other_number: "+966555001122", contact: null, match_count: 0, direction: "outbound", missed: true, state: "no_answer", duration: 0, started_at: "2026-11-28T13:40:00Z", school: null, agent: "نورة العتيبي", tickets: 0, open_followups: 1 },
] };

const AU_ME_OWNER = { owner: true, full: true, perms: {}, separate_approver: false, delegations: [] };
const AU_ME_VIEW = { owner: false, full: false, separate_approver: false, delegations: [{ all_schools: true, schools: [], ends_at: "2027-06-01T00:00:00Z", live: true }], perms: { "au_view.center": true, "au_view.dashboard": true, "au_view.events": true, "au_view.runs": true } };
const AU_REGISTRY = {
  sections: [{ key: "finance", label: "المالية والمحاسبة", status: "wired" }, { key: "attendance", label: "الحضور", status: "wired" }],
  events: [{ code: "fee_late", label: "متأخرات رسوم", section: "finance", source: "fees", timing: "يوميًا", delivery: "scheduled_scan", sensitivity: "normal", status: "tested", recipients: ["guardian"], covered: [], dedupe: "يوميًا", existing: null }],
  variables: [{ event_code: "fee_late", key: "amount", label: "المبلغ المتأخر", type: "number", options: [] }],
  operators: [{ code: "gt", label: "أكبر من", types: ["number", "percent"] }],
  actions: [{ code: "notify", label: "إشعار داخلي", service: "notifications", required: ["title"], risk: "منخفضة", needs_human: false, retry: "5 محاولات", readiness: "ready" }],
  recipients: [{ code: "principal", label: "مدير المدرسة", available: true, resolver: "من سياق المدرسة" }, { code: "guardian", label: "ولي الأمر", available: true, resolver: "أولياء الطالب في السجل" }],
  triggers: [{ code: "daily", label: "يوميًا", note: "بتوقيت الرياض", available: true }],
  gaps: { unregistered_sections: [], sections_without_events: [], events_bad_section: [], excluded_without_reason: [] },
};
const AU_DASH = {
  filters: { from: null, to: null },
  engine: { kill: false, platform_kill: false, last_tick: "2026-11-29T05:59:00Z", last_tick_ms: 820 },
  scheduler: { job: "rikaz-automation", active: true, last_start: "2026-11-29T05:59:00Z", last_status: "succeeded", next_expected: "2026-11-29T06:00:00Z", runs_24h: 1420, failed_24h: 0 },
  rules: { total: 6, archived: 1, active: 3, paused: 1, approved: 0, draft: 1, pending: 1, returned: 0 },
  jobs: { done: 96, dead: 2, retrying: 1, queued: 4, deferred: 1, cancelled: 3, avg_exec_ms: 640, avg_wait_ms: 42000 },
  series: [{ day: "2026-11-28", done: 40, dead: 1, cancelled: 2 }, { day: "2026-11-29", done: 56, dead: 1, cancelled: 1 }],
  top_rules: [{ name: "متابعة المتأخرات", n: 61 }, { name: "تذكير الحضور", n: 28 }],
  by_school: [{ name: "مدرسة النور الأهلية", n: 70 }, { name: "مدرسة الأفق الدولية", n: 26 }],
  by_section: [{ name: "المالية والمحاسبة", n: 61 }, { name: "الحضور", n: 35 }],
  actions: [{ type: "notify", n: 4 }, { type: "reminder", n: 2 }],
  failures: [{ reason: "rule inactive/changed or killed", n: 2 }],
};

const WA_ME = { owner: true, mine: true, branch: true, name: "عبدالله الراشد", synced_at: "2026-11-29T05:30:00Z", sync_error: null };
const WA_CONVS = [
  { id: "cv1", contact_name: "أم محمد", wa_id: "966501234821", last_text: "السلام عليكم، أستفسر عن الرسوم", last_at: "2026-11-29T06:10:00Z", unread: 2, mine: true, assignee_name: "نورة العتيبي", branches: ["مدرسة النور الأهلية"], bot_branch: null, unmapped_op: false, unmapped_team: false },
  { id: "cv2", contact_name: null, wa_id: "966555001122", last_text: "شكرًا لكم", last_at: "2026-11-28T15:00:00Z", unread: 0, mine: false, assignee_name: null, branches: [], bot_branch: "مدرسة الأفق الدولية", unmapped_op: true, unmapped_team: false },
];
const WA_THREAD = {
  conversation: { contact_name: "أم محمد", wa_id: "966501234821", window_open: true, bot_branch: null },
  messages: [
    { id: "w1", direction: "in", kind: "text", body: "السلام عليكم، أستفسر عن الرسوم المتبقية", at: "2026-11-29T06:05:00Z", status: "received", choice: false, has_media: false },
    { id: "w2", direction: "out", kind: "text", body: "وعليكم السلام ورحمة الله، أهلًا بك. المتبقي ١٢٠٠ ريال تُسدد قبل نهاية الشهر.", at: "2026-11-29T06:07:00Z", status: "delivered", operator_name: "نورة العتيبي" },
    { id: "w3", direction: "in", kind: "image", body: null, file_name: "receipt.jpg", at: "2026-11-29T06:09:00Z", status: "received", has_media: true },
  ],
};
const WA_CARD = {
  name: "أم محمد", phone: "966501234821", assignee: { name: "نورة العتيبي" }, contact_owner: "نورة العتيبي",
  branches: ["مدرسة النور الأهلية"], contact_teams: ["فريق الاستقبال"],
  students: [{ id: "st1", name: "محمد أحمد السيد", school: "مدرسة النور الأهلية", relationship: "أم" }],
  tickets: [{ id: "t1", ref: "#88", title: "مشكلة في تسجيل الدخول" }],
  tags: [{ name: "ولي أمر", sync: "ok" }, { name: "متابعة رسوم", sync: "failed", error: "وسم غير معرّف في WATI" }],
  notes: [{ id: "n1", body: "طلبت التواصل بعد الدوام الرسمي.", by: "نورة العتيبي", at: "2026-11-28T12:00:00Z" }],
};
const WA_MOCKS = {
  wa_org_ok: true, wa_me: WA_ME, wa_conversations_list: WA_CONVS, wa_messages_list: WA_THREAD,
  wa_contact_card: WA_CARD, wa_act_caps: { template: true, bot: false, unresolved: null }, wa_act_log: [],
  wa_transfer_options: { can: true, branches: [], unresolved: null }, wa_transfer_log: [],
  wa_tag_defs_for: [{ id: "d1", name: "ولي أمر" }, { id: "d2", name: "متابعة رسوم" }, { id: "d3", name: "عاجل" }],
  wa_tag_org: "o", wa_tag_can_manage: true, wa_quick_list0: [{ id: "q1", title: "ترحيب", body: "أهلًا بك، كيف نخدمك؟", is_active: true }],
};
const CASES: Record<string, { MOCKS: Record<string, unknown>; TBL?: Record<string, unknown> }> = {
  "ops-mt": { MOCKS: { mt_me: MT_ME_FULL, mt_list: MT_LIST, mt_categories_list: [{ id: "k1", name: "سباكة" }], mt_buses_list: [] } },
  "ops-mt-view": { MOCKS: { mt_me: MT_ME_VIEW, mt_list: MT_LIST, mt_categories_list: [], mt_buses_list: [] } },
  "ops-bus": { MOCKS: { mt_me: MT_ME_FULL, mt_list: MT_LIST, mt_categories_list: [], mt_buses_list: [{ id: "b1", code: "12", plate: "أ ب ج 4321", driver: "خالد العتيبي", active: true }] } },
  "ops-tr": { MOCKS: {} },
  "ops-sp": { MOCKS: { support_caps: SP_CAPS_FULL, support_list_details: SP_LIST, support_summary: {} }, TBL: { schools: SCHOOLS, support_categories: [], support_settings: [] } },
  "ops-sp-view": { MOCKS: { support_caps: SP_CAPS_VIEW, support_list_details: SP_LIST, support_summary: {} }, TBL: { schools: SCHOOLS, support_categories: [], support_settings: [] } },
  "ops-calls": { MOCKS: { mq_caps: MQ_CAPS_FULL, support_caps: SP_CAPS_VIEW, mq_calls_list: MQ_LIST, mq_link_info: {}, mq_recent_calls: [], mq_followups_list: [], mq_report: {}, mq_settings: {} } },
  "ops-calls-view": { MOCKS: { mq_caps: MQ_CAPS_VIEW, support_caps: SP_CAPS_VIEW, mq_calls_list: MQ_LIST, mq_link_info: {}, mq_recent_calls: [], mq_followups_list: [] } },
  "ops-wa": { MOCKS: { support_caps: SP_CAPS_FULL, support_list_details: SP_LIST, support_summary: {}, ...WA_MOCKS }, TBL: { schools: SCHOOLS, support_categories: [], support_settings: [] } },
  "ops-wa-thread": { MOCKS: WA_MOCKS },
  "ops-wa-contact": { MOCKS: WA_MOCKS },
  "ops-au": { MOCKS: { au_me: AU_ME_OWNER, au_registry: AU_REGISTRY, au_dashboard: AU_DASH, au_log_denied: null }, TBL: { schools: SCHOOLS } },
  "ops-au-view": { MOCKS: { au_me: AU_ME_VIEW, au_registry: AU_REGISTRY, au_dashboard: AU_DASH }, TBL: { schools: SCHOOLS } },
};

globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const name = typeof window !== "undefined" ? window.location.hash.replace("#", "").split(":")[0] : "";
  const OV = CASES[name]?.MOCKS ?? {}; const TB = CASES[name]?.TBL ?? {};
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) return Promise.resolve(new Response(JSON.stringify(OV[m[1]!] ?? null), { status: 200, headers: { "content-type": "application/json" } }));
  const tb = url.match(/\/rest\/v1\/(\w+)\?/);
  if (tb && TB[tb[1]!] !== undefined) return Promise.resolve(new Response(JSON.stringify(TB[tb[1]!]), { status: 200, headers: { "content-type": "application/json" } }));
  if (/\/rest\/v1\//.test(url)) return Promise.resolve(new Response("[]", { status: 200, headers: { "content-type": "application/json" } }));
  if (/\/storage\/v1\//.test(url)) return Promise.resolve(new Response(JSON.stringify({ signedUrl: "https://example.com/f" }), { status: 200, headers: { "content-type": "application/json" } }));
  return Promise.resolve(new Response("null", { status: 200, headers: { "content-type": "application/json" } }));
}) as typeof fetch;
if (typeof document !== "undefined") { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar{width:0!important;height:0!important} html,body{scrollbar-width:none!important}"; document.head.appendChild(st); }

const noop = () => undefined;
const sctx = { key: "s", role: "principal", personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "s1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
const sauth = (n: React.ReactNode, perms: Record<string, boolean> | null = null) => (
  <FontSetContext.Provider value={READEX}>
    <AuthPreviewContext.Provider value={{ status: "ready", session: { user: { id: "u1" } }, fullName: "عبدالله الراشد", contexts: [sctx], active: sctx, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
      <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View>
    </AuthPreviewContext.Provider>
  </FontSetContext.Provider>
);

export default function OpsCases() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  const hash = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
  const name = hash.split(":")[0];
  const sub = hash.split(":")[1] ?? "";
  if (!ok && !err) return <View />;
  let body: React.ReactNode = <View />;
  if (name === "ops-mt" || name === "ops-mt-view") body = sauth(<OpsMaintenance onBack={noop} />);
  if (name === "ops-bus") body = sauth(<OpsBusMaintenance onBack={noop} />);
  if (name === "ops-tr") body = sauth(<OpsTransport onBack={noop} />);
  if (name === "ops-sp" || name === "ops-sp-view") body = sauth(<OpsSupport />);
  if (name === "ops-calls" || name === "ops-calls-view") body = sauth(<OpsCalls initial={(sub || "calls") as never} />);
  if (name === "ops-wa") body = sauth(<OpsSupport initial="whatsapp" />);
  if (name === "ops-wa-thread") body = sauth(<OpsWhatsApp orgId="o" initialOpen="cv1" />);
  if (name === "ops-wa-contact") body = sauth(<WaContact conv="cv1" reloadThread={() => undefined} />);
  if (name === "ops-au" || name === "ops-au-view") body = sauth(<OpsAutomation />);
  return <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: "rtl" } as object)}>{body}</View></SafeAreaProvider>;
}
