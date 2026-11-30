/**
 * Harness-only (never shipped): render cases for ws/05 comm screens with mocked Supabase REST.
 * Hash = case name, e.g. #c-circ. Mounted via a local, uncommitted index.js change.
 */
import "../theme/installScale";
import React from "react";
import { Block, DeptPicker } from "../screens/staff/comm/common";
import { ROLE_AR } from "../api/staff-comm";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { AuthPreviewContext } from "../hooks/useAuth";
import { supabase } from "../api/client";
import { StaffCirculars } from "../screens/staff/comm/StaffCirculars";
import { StaffGroups } from "../screens/staff/comm/StaffGroups";
import { StaffGroupsManage, GroupWizard } from "../screens/staff/comm/StaffGroupsManage";
import { GroupPanel } from "../screens/staff/comm/GroupPanel";
import { StaffChatSettings } from "../screens/staff/comm/StaffChatSettings";
import { StaffHub, StaffNotice, Composer } from "../screens/staff/comm/StaffHub";
import { ClassGroupRoom } from "../screens/staff/comm/ClassGroupRoom";
import { ConversationList, TeacherNewChat, Thread } from "../screens/shared/Conversations";
import { SSubPage } from "../components/student/SKit";

const noop = () => undefined;
(supabase.auth as unknown as { getUser: unknown }).getUser = async () => ({ data: { user: { id: "u1" } }, error: null });
// avatars bucket: sign "ok/" paths with an inline image, deny the rest (fallback path). Other buckets keep their real behavior.
const AVATAR_URI = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAIAAABt+uBvAAABfklEQVR42u3bQQ7CMAxEUbA4DhLcB47HgZDgQCxZQAEVz9iJvpdIUPd1UtQk3R5Otw21XAEBQAABBBBAAAEEEAUQQAABBBBAAAFEPWvXpI/rZf/64fF8L29sWzvl+tallVQZ0I805Uwxis7qbw2WoJSTdEYphtMxR4m/+TZAuZfdFqIYUcdpxBBrAKS71IYQkSCAmgOpR4H690kQQAABBBBAAC2Weu5G/fskCKD+QLpRYJh7JUE9gBSX2jN170tQ7vnYFjYYYp2Asi67c12sZul59SSOf/W5ZoitO8+StXl2d/QG+izF/iD+xQACCCAKIIAAAggggCat+nc1vj6v1j6RMR/UCShxs5NNygQk2gdmYJIDGTaiSplidB31UWJ0HfWxYgId6RHz70Elr73pbkkxmU56DzxqGIE6xCe9k5hPJ7efmFInsSvuQXqgnvHJ6o0EiYE6xyelQxIEEEB9gfrfgP7vkwQBBBBAAAEEEEAAragOO+HVfZIggACS1gNkAoCx5ICrBAAAAABJRU5ErkJggg==";
const realFrom = supabase.storage.from.bind(supabase.storage);
(supabase.storage as unknown as { from: unknown }).from = (bucket: string) => bucket === "avatars"
  ? { createSignedUrl: async (path: string) => path.startsWith("ok/") ? { data: { signedUrl: AVATAR_URI }, error: null } : { data: null, error: new Error("denied") } }
  : realFrom(bucket);
let CASE = "";
const P = (n: number, t: string) => ({ user_id: `p${n}`, full_name: t, roles: ["teacher"], school_id: "1", school_name: "مدرسة الاختبار", dept_name: "الرياضيات", job_title: null });
const GROUP = { id: "g1", title: "لجنة الاختبارات", description: "تنسيق جداول الاختبارات", group_type: "committee", membership_mode: "manual", post_policy: "all", history_policy: "from_join", allow_attachments: true, status: "active", expires_at: null, school_id: "1", org_id: "o", updated_at: "2026-11-20T00:00:00Z", departments: null, created_at: "2026-11-01T00:00:00Z" };
const CS = { caps: { replies: true, autoreply: true, media: true }, settings: { voice_enabled: true, voice_max_sec: 120, voice_max_bytes: 5242880, attachments_enabled: true }, replies: [{ id: "r1", title: "ترحيب", shortcut: "welcome", body: "حياك الله {الاسم}", roles: ["all"], active: true }, { id: "r2", title: "استلام الواجب", shortcut: "hw", body: "تم الاستلام", roles: ["teacher", "principal"], active: false }], rules: [{ id: "u1", kind: "off_hours", name: "خارج الدوام", body: "سنرد صباحًا", school_ids: [], recipient_roles: ["teacher"], priority: 100, cooldown_hours: 12, hours: { days: [0, 1, 2, 3, 4], start: "07:00", end: "14:00" }, sender_label: "رد آلي", active: true, runs: 14 }], schools: [{ id: "1", name: "مدرسة الاختبار" }], log: [{ at: "2026-11-28T09:00:00Z", entity: "reply", action: "create", actor: "عبدالله الراشد" }], runs: [{ at: "2026-11-28T18:00:00Z", rule: "خارج الدوام", result: "sent" }] };
const BC_ITEMS = [
  { id: "n1", ref: "BC-0012", title: "تنبيه: تعديل مواعيد الباصات", status: "sent", rev: 2, sent_at: "2026-11-28T08:00:00Z", created_at: "2026-11-28T07:00:00Z", sender: "عبدالله الراشد", mine: true, recipients: 120, read: 80, failed: 1, schools: ["مدرسة الاختبار"], categories: ["أولياء الأمور"], mode: "all" },
  { id: "n2", ref: null, title: "دعوة لحضور لقاء الأولياء", status: "draft", rev: 1, sent_at: null, created_at: "2026-11-29T06:00:00Z", sender: "عبدالله الراشد", mine: true, recipients: null, read: 0, failed: 0, schools: ["مدرسة الاختبار"], categories: ["أولياء الأمور", "الطلاب"], mode: "pick" },
];
const SCOPE = { view: ["1"], draft: ["1"], send: ["1"], any: true, schools: [{ id: "1", name: "مدرسة الاختبار" }], departments: [{ id: "d1", name: "الرياضيات", school_id: "1" }] };
const BC_PEOPLE = [{ user_id: "p1", name: "نورة العتيبي", category_label: "ولي أمر", school: "مدرسة الاختبار" }, { user_id: "p2", name: "فيصل الحربي", category_label: "ولي أمر", school: "مدرسة الاختبار" }];
const D: Record<string, { rpc?: Record<string, unknown>; tbl?: Record<string, unknown> }> = {
  "c-circ": { tbl: { circulars: [
    { id: "c1", title: "تعميم 24: جدول الاختبارات القصيرة", body: "تفيدكم الإدارة بأن الاختبارات القصيرة ستُقام الأسبوع القادم.", status: "published", priority: "urgent", scope: "school", target_schools: ["1"], publisher_label: "إدارة المدرسة", requires_ack: true, ack_due: "2026-12-02", version: 2, published_at: "2026-11-28T08:00:00Z", created_at: "2026-11-27T08:00:00Z", circular_recipients: [{ user_id: "u1", opened_at: null, ack_required_version: 2, first_version: 1 }], circular_acks: [] },
    { id: "c2", title: "إجازة اليوم الوطني", body: "تعليق الدراسة الأربعاء.", status: "draft", priority: "normal", scope: "school", target_schools: ["1"], publisher_label: "إدارة المدرسة", requires_ack: false, ack_due: null, version: 0, published_at: null, created_at: "2026-11-26T08:00:00Z", circular_recipients: [], circular_acks: [] },
    { id: "c3", title: "تحديث مواعيد الحافلات", body: "تعديل الخطوط.", status: "archived", priority: "important", scope: "school", target_schools: ["1"], publisher_label: "الشؤون الإدارية", requires_ack: false, ack_due: null, version: 1, published_at: "2026-11-18T08:00:00Z", created_at: "2026-11-18T08:00:00Z", circular_recipients: [], circular_acks: [] }], schools: [{ id: "1", name: "مدرسة الاختبار" }] } },
  "c-groups": { rpc: { my_conversations: [
    { id: "a", kind: "group", group_type: "committee", title: "لجنة الاختبارات", unread: 3, last_at: "2026-11-29T06:12:00Z", last_body: "تم اعتماد الجدول", status: "active" },
    { id: "b", kind: "group", group_type: "department", title: "قسم الرياضيات", unread: 0, last_at: "2026-11-28T06:12:00Z", last_body: "اجتماع الخميس", status: "active", muted: true },
    { id: "c", kind: "group", group_type: "section", title: "شعبة 3/أ", unread: 1, last_at: "2026-11-28T06:12:00Z", last_body: "x", status: "active" },
    { id: "d", kind: "family", title: "ولي أمر", unread: 1, last_at: "2026-11-28T06:12:00Z", last_body: "x", status: "active" }] } },
  "c-manage": { tbl: { conversations: [GROUP, { ...GROUP, id: "g2", title: "فريق النشاط", group_type: "team", membership_mode: "derived", school_id: null, status: "archived" }], message_reports: [{ id: "m1", reason: "محتوى غير لائق", status: "open", created_at: "2026-11-29T05:00:00Z", decision: null }], comm_settings: { staff_direct_enabled: true, edit_window_minutes: 15, dept_head_groups: false, family_admin_roles: ["principal", "vice_principal"] } } },
  "c-panel": { rpc: { presence_conv: [{ user_id: "u1", online: true, last_seen: null }, { user_id: "p1", online: false, last_seen: new Date(Date.now() - 12 * 60000).toISOString() }], conversation_people: [{ user_id: "u1", full_name: "عبدالله الراشد", role: "owner", source: "manual" }, { user_id: "p1", full_name: "نورة العتيبي", role: "moderator", source: "manual" }, { user_id: "p2", full_name: "فيصل الحربي", role: "member", source: "derived" }] }, tbl: { conversations: GROUP, comm_audit: [{ id: "x", action: "member_add", details: { user: "p1" }, created_at: "2026-11-20T08:00:00Z", actor: "u1" }] } },
  "c-wizard": { rpc: { people_pick: [P(1, "نورة العتيبي"), P(2, "فيصل الحربي")], people_pick_facets: [{ kind: "role", id: "teacher", label: "المعلم" }] }, tbl: { departments: [{ id: "d1", name: "الرياضيات" }], academic_years: [{ id: "y1", name: "1448" }] } },
  "c-cs": { rpc: { cs_admin: CS } },
  "c-hub": { rpc: { bc_scope: SCOPE, bc_list: BC_ITEMS } },
  "c-comp": { rpc: { bc_scope: SCOPE, bc_people: BC_PEOPLE } },
  "c-notice": { rpc: { bc_my: { id: "n1", ref: "BC-0012", title: "تنبيه: تعديل مواعيد الباصات", body: "تم تعديل مواعيد الخطوط اعتبارًا من الأحد.", sent_at: "2026-11-28T08:00:00Z", sender: "عبدالله الراشد" }, bc_files: [{ id: "f1", name: "الجدول.pdf", mime: "application/pdf", size: 245760, path: "x", uploaded: true }] } },
};
D["c-circ-view"] = D["c-circ"]!; for (const k of ["c-circ-d", "c-circ-mgr", "c-circ-ed"]) D[k] = D["c-circ"]!; for (const k of ["c-wiz2", "c-wiz3", "c-wiz4", "c-wiz5"]) D[k] = D["c-wizard"]!;
D["c-rep"] = { ...D["c-manage"]!, rpc: { report_detail: [{ sender: "فيصل الحربي", conversation_title: "لجنة الاختبارات", sent_at: "2026-11-29T04:00:00Z", deleted: false, body: "نص الرسالة المُبلَّغ عنها للمراجعة" }] } }; D["c-rep2"] = D["c-rep"]!;
for (const k of ["c-pub", "c-rev"]) D[k] = { ...D["c-circ"]!, rpc: { circular_draft_preview: { fp: "fp1", rows: [{ user_id: "a", full_name: "نورة العتيبي", school_name: "مدرسة الاختبار", role: "teacher", included: true, reason: null }, { user_id: "b", full_name: "فيصل الحربي", school_name: "مدرسة الاختبار", role: "guardian", included: true, reason: null }, { user_id: "c", full_name: "سلمان الدوسري", school_name: "مدرسة الاختبار", role: "teacher", included: false, reason: "مجاز" }] } } };
D["c-comp2"] = { rpc: { bc_scope: SCOPE, bc_people: BC_PEOPLE, bc_preview: { count: 120, fingerprint: "f", by_school: { "مدرسة الاختبار": 120 }, by_category: { "أولياء الأمور": 120 }, people: [{ user_id: "p1", name: "نورة العتيبي", category_label: "ولي أمر", school: "مدرسة الاختبار" }], dropped: [{ user_id: "p9", name: "سلمان الدوسري" }] } } };
D["c-hub-d"] = { rpc: { bc_scope: SCOPE, bc_list: BC_ITEMS, bc_get: { id: "n1", ref: "BC-0012", title: "تنبيه: تعديل مواعيد الباصات", body: "تم تعديل مواعيد الخطوط اعتبارًا من الأحد.", status: "sent", rev: 2, target: { schools: ["1"], categories: ["guardian"], departments: [], mode: "all", users: [] }, sent_at: "2026-11-28T08:00:00Z", sender: "عبدالله الراشد", copied_from: null, can: { edit: false, send: false, copy: true }, recipients: [{ name: "نورة العتيبي", school: "مدرسة الاختبار", category_label: "ولي أمر", notified: true, read_at: "2026-11-28T09:00:00Z" }, { name: "فيصل الحربي", school: "مدرسة الاختبار", category_label: "ولي أمر", notified: true, read_at: null }], log: [{ action: "draft", at: "2026-11-28T07:00:00Z", by: "عبدالله الراشد" }, { action: "send", at: "2026-11-28T08:00:00Z", by: "عبدالله الراشد" }] }, bc_files: [] } }; D["c-cs-view"] = { rpc: { cs_admin: { ...CS, caps: { replies: false, autoreply: false, media: false } } } }; D["c-hub-forbid"] = { rpc: { bc_scope: { ...SCOPE, any: false, draft: [] } } };
const KM = (id: string, seq: number, body: string, extra: Record<string, unknown> = {}) => ({ id, seq, body, mine: false, sender_name: "فيصل الحربي", sender_label: "معلم", created_at: "2026-11-29T06:00:00Z", ...extra });
D["k-chat"] = { rpc: {
  presence_conv: [{ user_id: "p1", online: true, last_seen: null }, { user_id: "p2", online: false, last_seen: new Date(Date.now() - 12 * 60000).toISOString() }],
  my_section_groups: [{ conversation_id: "cg1", section_id: "s1", section_label: "الثالث المتوسط / أ", students: 28, members: 41, post_policy: "moderators", can_manage: true, children: null, unread: 0 }],
  my_conversations: [{ id: "cg1", kind: "group", group_type: "section", title: "الثالث المتوسط / أ", status: "active", my_role: "moderator", allow_replies: true, allow_attachments: true, post_policy: "moderators", muted: true }],
  conv_messages: [KM("m1", 1, "مرحبًا بالجميع في مجموعة الشعبة", { pinned_at: "2026-11-29T06:05:00Z" }), KM("m2", 2, "تم تحديث الجدول", { mine: true, edited_at: "2026-11-29T06:10:00Z", reply_to: "m1" }), KM("m4", 4, "شكرًا", { reply_to: "m0" }), KM("m3", 3, "", { deleted_at: "2026-11-29T06:11:00Z" })],
  class_group_members: [
    { user_id: "p1", full_name: "نورة العتيبي", role: "moderator", reasons: ["teacher"], removed: false, overridden: false },
    { user_id: "p2", full_name: "فيصل الحربي", role: "member", reasons: ["manual"], removed: false, overridden: true },
    { user_id: "p3", full_name: "سلمان الدوسري", role: "member", reasons: [], removed: true, override_reason: "انتقل من الشعبة" }],
  class_group_candidates: [{ user_id: "p9", full_name: "هدى القحطاني", label: "مرشدة · مدرسة الاختبار" }],
} };
D["k-succ"] = { rpc: { ...D["k-chat"]!.rpc, my_conversations: [{ id: "cg1", kind: "group", group_type: "course", title: "الرياضيات / الثالث", status: "archived", my_role: "member", allow_replies: true }], class_group_successor: "cg2", class_group_room: "r1" } };
for (const k of ["k-members", "k-adding", "k-settings"]) D[k] = D["k-chat"]!;
D["k-newchat"] = { rpc: {
  xb_get: { mode: "all", schools: [], roles: [], me: true, owner: false }, cs_comm_me: true,
  staff_directory: [{ user_id: "p1", full_name: "نورة العتيبي", role: "teacher", department: "الرياضيات" }],
  people_pick: [{ user_id: "x1", full_name: "ماجد السبيعي", roles: ["vice_principal"], school_id: "2", school_name: "مدرسة الفرع الثاني", dept_name: null }],
} };
D["k-newchat2"] = D["k-newchat"]!;
D["k-list"] = { rpc: { my_conversations: [
  { id: "v1", kind: "family", title: "أ. نورة العتيبي", avatar_path: "ok/avatar.png", unread: 2, last_at: "2026-11-30T05:12:00Z", last_body: "شكرًا جزيلًا أستاذ", status: "active", counterpart: "ولي الأمر", student_name: "سارة" },
  { id: "v2", kind: "direct", title: "فيصل الحربي", avatar_path: "missing/avatar.png", last_at: "2026-11-29T06:12:00Z", last_body: "تم الإرسال", status: "active" },
  { id: "v3", kind: "family", title: "أ. سلمان الدوسري", last_at: "2026-11-28T06:12:00Z", last_body: "أرجو مراجعة الواجب", status: "active", counterpart: "ولي الأمر", student_name: "محمد" },
  { id: "v4", kind: "group", group_type: "committee", title: "لجنة الاختبارات", unread: 3, last_at: "2026-11-27T06:12:00Z", last_body: "تم اعتماد الجدول", status: "active" }] } };
const THREAD_CONVS: Record<string, Record<string, unknown>> = {
  "k-thread": { id: "v1", kind: "family", title: "أ. نورة العتيبي", avatar_path: "ok/avatar.png", status: "active", allow_replies: true, allow_attachments: true, counterpart: "ولي الأمر", student_name: "سارة العتيبي" },
  "k-thread-old": { id: "v2", kind: "family", title: "أ. سلمان الدوسري", status: "active", allow_replies: true, allow_attachments: true, counterpart: "ولي الأمر", student_name: "محمد الدوسري" },
};
D["k-thread"] = { rpc: { conv_messages: [KM("t1", 1, "السلام عليكم أستاذ، متى موعد تسليم البحث؟"), KM("t2", 2, "وعليكم السلام ورحمة الله، الخميس القادم إن شاء الله.", { mine: true, sender_name: "عبدالله الراشد" })] } };
D["k-thread-old"] = D["k-thread"]!;
const J = (v: unknown) => new Response(JSON.stringify(v ?? null), { status: 200, headers: { "content-type": "application/json" } });
const realFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const d = D[CASE] ?? {};
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) return Promise.resolve(J(d.rpc?.[m[1]!] ?? (m[1] === "can_manage_circular" ? true : [])));
  const tb = url.match(/\/rest\/v1\/(\w+)\?/);
  if (tb) {
    const v = d.tbl?.[tb[1]!];
    const h = JSON.stringify(init?.headers ?? {});
    if (v === undefined) return Promise.resolve(J(/pgrst\.object/.test(h) ? {} : []));
    return Promise.resolve(J(/pgrst\.object/.test(h) && Array.isArray(v) ? v[0] : v));
  }
  if (/\/rest\/v1\//.test(url)) return Promise.resolve(J([]));
  return realFetch(input as never, init);
}) as typeof fetch;

const ctx = { key: "s", role: "principal", personName: "عبدالله الراشد", orgId: "o", orgName: "مؤسسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
const auth = (n: React.ReactNode, perms: Record<string, boolean> | null = null, role = "principal") => (
  <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [{ ...ctx, role }], active: { ...ctx, role }, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View></AuthPreviewContext.Provider></FontSetContext.Provider>
);
const WZ: Record<string, { step?: number; title?: string; members?: string[]; mode?: string } | undefined> = { "c-wiz2": { step: 2, title: "لجنة الاختبارات" }, "c-wiz3": { step: 3, title: "لجنة الاختبارات", members: ["p1"] }, "c-wiz4": { step: 4, title: "لجنة الاختبارات" }, "c-wiz5": { step: 5, title: "لجنة الاختبارات", members: ["p1", "p2"] } };
const Screen: React.FC<{ name: string }> = ({ name }) => {
  CASE = name;
  switch (name) {
    case "r-dept": return auth(<DeptDemo />);
    case "c-circ": case "c-pub": case "c-rev": case "c-circ-d": case "c-circ-mgr": case "c-circ-ed": return auth(<StaffCirculars onBack={noop} />);
    case "c-circ-view": return auth(<StaffCirculars onBack={noop} />, { "circulars.publish": false }, "vice_principal");
    case "c-groups": return auth(<StaffGroups onBack={noop} />);
    case "c-manage": case "c-rep": case "c-rep2": return auth(<StaffGroupsManage onBack={noop} />);
    case "c-manage-view": return auth(<StaffGroupsManage onBack={noop} />, { "groups.create": false }, "vice_principal");
    case "c-panel": return auth(<SSubPage title="لوحة المجموعة" onBack={noop}><GroupPanel convId="g1" myRole={null} onChanged={noop} /></SSubPage>);
    case "c-wizard": case "c-wiz2": case "c-wiz3": case "c-wiz4": case "c-wiz5": return auth(<SSubPage title="إنشاء مجموعة" onBack={noop}><GroupWizard onDone={noop} init={WZ[name]} /></SSubPage>);
    case "c-cs": return auth(<StaffChatSettings onBack={noop} />);
    case "c-cs-view": return auth(<StaffChatSettings onBack={noop} />);
    case "c-hub": case "c-hub-d": return auth(<StaffHub onBack={noop} />);
    case "c-hub-forbid": return auth(<StaffHub onBack={noop} />);
    case "c-comp": case "c-comp2": return auth(<Composer org="o" k={SCOPE} id={null} onBack={noop} onClose={noop} init={name === "c-comp2" ? { title: "دعوة لحضور لقاء الأولياء", body: "ندعوكم لحضور اللقاء يوم الخميس.", t: { schools: ["1"], categories: ["guardian"], departments: [], mode: "all", users: [] } } : undefined} />);
    case "k-succ": case "k-chat": case "k-members": case "k-adding": case "k-settings": return auth(<ClassGroupRoom conv="cg1" school="1" onBack={noop} />);
    case "k-newchat": case "k-newchat2": return auth(<TeacherNewChat onBack={noop} onCreated={noop} />);
    case "k-list": return auth(<ConversationList role="teacher" onOpen={noop} />);
    case "k-thread": case "k-thread-old": return auth(<Thread conv={THREAD_CONVS[name] as never} onBack={noop} />);
    case "c-notice": return auth(<StaffNotice id="n1" onBack={noop} />);
    default: return <View />;
  }
};
/** Tap helper: hash "#case~tap text~=0|typed text" clicks the control whose text matches, or types into the nth input. */
const useTaps = (steps: string[]) => {
  React.useEffect(() => {
    if (typeof document === "undefined" || !steps.length) return;
    let i = 0;
    const next = () => {
      const s = steps[i++]; if (!s) return;
      if (s.startsWith("=")) {
        const [idx, val] = s.slice(1).split("|");
        const el = document.querySelectorAll("input,textarea")[Number(idx)] as HTMLInputElement | undefined;
        if (el) { const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, val); el.dispatchEvent(new Event("input", { bubbles: true })); }
      } else {
        const all = Array.from(document.querySelectorAll("div,span")) as HTMLElement[];
        const hit = all.filter((e) => (e.textContent ?? "").trim() === s && !Array.from(e.children).some((c) => (c.textContent ?? "").trim() === s)).pop();
        let t: HTMLElement | null = hit ?? null;
        while (t && !(t.getAttribute("role") === "button" || t.getAttribute("role") === "radio" || t.getAttribute("role") === "checkbox" || t.tabIndex >= 0)) t = t.parentElement;
        (t ?? hit)?.click();
      }
      setTimeout(next, 900);
    };
    setTimeout(next, 1800);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
};
export default function CommPreview() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  const parts = typeof window !== "undefined" ? decodeURIComponent(window.location.hash.replace("#", "")).split("~") : [""];
  const name = parts[0]!;
  useTaps(parts.slice(1));
  return <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: "rtl" } as object)}>{ok || err ? <Screen name={name} /> : <View />}</View></SafeAreaProvider>;
}

const DEPT_ROWS = [
  { id: "d1", name: "الرياضيات", school_id: "1", school_name: "مدرسة الاختبار", people: [{ user_id: "a", name: "نورة العتيبي", role: "teacher" }, { user_id: "b", name: "فيصل الحربي", role: "dept_head" }] },
  { id: "d2", name: "العلوم", school_id: "1", school_name: "مدرسة الاختبار", people: [] },
  { id: "d3", name: "اللغة العربية", school_id: "2", school_name: "فرع البنات", people: [{ user_id: "c", name: "سارة القحطاني", role: "teacher" }] },
];
const DeptDemo = () => { const [v, setV] = React.useState<string[]>(["d3"]); return <SSubPage title="الأقسام" onBack={noop}><Block title="الأقسام والأشخاص المرتبطون بها (اختياري)"><DeptPicker rows={DEPT_ROWS} value={v} onChange={setV} roleLabel={(r) => ROLE_AR[r] ?? r} /></Block></SSubPage>; };
