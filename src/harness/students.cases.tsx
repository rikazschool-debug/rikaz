/** harness ws/01: students, guardians, tags, family requests. Hash: #st | #st-view | #gd | #tg | #tg-view | #fr | #fr-view */
import "../theme/installScale";
import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { AuthPreviewContext } from "../hooks/useAuth";
import { StaffStudents } from "../screens/staff/students/StaffStudents";
import { StaffGuardians } from "../screens/staff/students/StaffGuardians";
import { StaffTags } from "../screens/staff/students/StaffTags";
import { StaffFamilyRequests, Detail } from "../screens/staff/students/StaffFamilyRequests";
import { PersonCardSheet } from "../screens/staff/students/PersonCardSheet";
import { StudentEditSheet, PlaceSheet, GuardianLinksSheet, LinkAddSheet } from "../screens/staff/students/StudentSheets";
import { GuardianFormSheet, GuardianDetailSheet } from "../screens/staff/students/GuardianSheets";
import { BulkBar } from "../screens/staff/students/BulkBar";
import { Sheet } from "../screens/staff/students/kit";

const rawHash = typeof window !== "undefined" ? decodeURIComponent(window.location.hash.replace("#", "")) : "";
const hash = rawHash.split("@")[0]!;
const clickText = rawHash.split("@")[1];
if (typeof document !== "undefined") document.documentElement.dir = "rtl"; // الـ Modal على الويب يُرسم خارج الجذر؛ على الجهاز RTL مفروض عبر I18nManager
if (clickText && typeof window !== "undefined") setTimeout(() => {
  const els = [...document.querySelectorAll("div")].filter((d) => d.children.length === 0 && d.textContent?.trim() === clickText);
  const e = els[0]; if (e) { let n: HTMLElement | null = e as HTMLElement; for (let i = 0; i < 6 && n; i++) { n.dispatchEvent(new MouseEvent("click", { bubbles: true })); n = n.parentElement; } }
}, 3500);
const view = hash.endsWith("-view");
const TAGS = [
  { id: "t1", name: "موهوب", color: "green", kinds: ["student", "teacher"], active: true, uses: 4 },
  { id: "t2", name: "يحتاج متابعة", color: "amber", kinds: ["student", "guardian"], active: true, uses: 2 },
  { id: "t3", name: "قديم", color: "slate", kinds: ["student"], active: false, uses: 0 },
];
const STUDENTS = [
  { id: "s1", full_name: "سارة أحمد السيد", display_name: null, national_id: "1098765432", csmart_no: "C-1001", birth_date: "2016-03-04", gender: "female", email: null, status: "active", contract_type: "annual", enrollments: [{ status: "active", sections: { name: "أ", grades: { name: "الثالث", stages: { name: "الابتدائية" } } } }] },
  { id: "s2", full_name: "يوسف خالد العتيبي", display_name: null, national_id: null, csmart_no: null, birth_date: null, gender: "male", email: null, status: "transferred", enrollments: [] },
];
const GUARDIANS = [
  { id: "g1", full_name: "أحمد محمد السيد", display_name: null, national_id: "1011223344", phone: "966501234567", email: null, user_id: "u1", student_guardians: [{ id: "l1", verified: true }, { id: "l2", verified: false }] },
  { id: "g2", full_name: "نورة سعد الحربي", display_name: null, national_id: null, phone: null, email: null, user_id: null, student_guardians: [] },
];
const REQS = [
  { id: "r1", ref: "FR-1024", kind: "withdrawal", status: "processing", body: "أرغب في سحب ملف ابني.", school_id: "1", created_at: "2026-11-28T08:00:00Z", students: { full_name: "سارة أحمد" }, schools: { name: "مدرسة الاختبار" } },
  { id: "r2", ref: "FR-1020", kind: "data_change", status: "accepted", body: "تعديل رقم الجوال.", school_id: "1", created_at: "2026-11-20T08:00:00Z", students: { full_name: "يوسف خالد" }, schools: { name: "مدرسة الاختبار" } },
];
const RPC: Record<string, unknown> = {
  staff_view: true, can_place_students: !view,
  pp_caps: { view: true, bulk: !view, export: false, tags_assign: !view, accounts: !view, tags_manage: !view },
  pp_tag_list: TAGS, pp_tag_ids: [], ad_me: { enabled: true, org_level: false, caps: { view: [{ id: "1", name: "مدرسة الاختبار" }], view_branch: [], decide: view ? [] : [{ id: "1", name: "مدرسة الاختبار" }], export: [] } },
  pp_card: { kind: "student", id: "s1", full_name: "سارة أحمد السيد", display_name: null, status: "active", schools: [{ id: "1", name: "مدرسة الاختبار" }], has_login: true, account: [{ school: "1", role: "student", active: true }], categories: null, tags: [{ id: "t1", name: "موهوب", color: "green" }],
    notes: [{ id: "n1", body: "تحتاج متابعة في الرياضيات.", school: "1", by: "أ. عبدالله", at: "2026-11-27T08:00:00Z", edited: false, updated_at: "2026-11-27T08:00:00Z", can_edit: true }], events: [{ at: "2026-11-26T08:00:00Z", type: "pickup", title: "استلام من البوابة", by: "ولي الأمر", status: "done" }], caps: { notes_view: true, notes_add: !view, note_schools: [{ id: "1", name: "مدرسة الاختبار" }], tags_assign: !view } },
  pp_bulk: { repeat: false, ok: 2, refused: 0, failed: 0, results: [] },
  family_request_detail: { request: { ...REQS[0] }, student: "سارة أحمد", history: [{ id: "h1", status: "processing", actor_name: "ولي الأمر", created_at: "2026-11-28T08:00:00Z", response: null, rejection_reason: null }] },
};
const TBL: Record<string, unknown> = { schools: { org_id: "o" }, students: STUDENTS, guardians: GUARDIANS, family_requests: REQS, enrollments: [{ id: "e1", status: "active", start_date: "2026-09-01", end_date: null, created_at: "2026-09-01T00:00:00Z", sections: { name: "أ", grades: { name: "الثالث", stages: { name: "الابتدائية" } } }, academic_years: { name: "2026/2027" } }, { id: "e0", status: "completed", start_date: "2025-09-01", end_date: "2026-06-20", created_at: "2025-09-01T00:00:00Z", sections: { name: "ب", grades: { name: "الثاني", stages: { name: "الابتدائية" } } }, academic_years: { name: "2025/2026" } }],
  sections: [{ id: "x1", name: "أ", grades: { name: "الرابع" }, academic_years: { name: "2026/2027" } }, { id: "x2", name: "ب", grades: { name: "الرابع" }, academic_years: { name: "2026/2027" } }],
  student_guardians: [{ id: "l1", guardian_id: "g1", relationship: "father", can_follow: true, can_pickup: true, verified: true, guardians: { full_name: "أحمد محمد السيد", national_id: "1011223344", user_id: "u1", phone: "966501234567" }, students: { full_name: "سارة أحمد", csmart_no: "C-1001" } }, { id: "l2", guardian_id: "g2", relationship: "mother", can_follow: true, can_pickup: false, verified: false, guardians: { full_name: "نورة سعد الحربي", national_id: null, user_id: null, phone: null }, students: { full_name: "يوسف خالد", csmart_no: null } }] };
const realFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const hd = { "content-type": "application/json" };
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) return Promise.resolve(new Response(JSON.stringify(RPC[m[1]!] ?? null), { status: 200, headers: hd }));
  const t = url.match(/\/rest\/v1\/(\w+)\?/);
  if (t && t[1]! in TBL) {
    const v = TBL[t[1]!]; const arr = Array.isArray(v) ? v : [v];
    const single = JSON.stringify(init?.headers ?? {}).includes("vnd.pgrst.object") || !Array.isArray(v);
    return Promise.resolve(new Response(JSON.stringify(single ? arr[0] : v), { status: 200, headers: { ...hd, "content-range": `0-${arr.length - 1}/${arr.length}` } }));
  }
  return realFetch(input, init);
}) as typeof fetch;

const noop = () => undefined;
const sctx = { key: "s", role: view ? "principal" : "student_affairs", personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
const perms = view ? { "people_family.view": true } : { "people_family.view": true, "people_family.edit": true, "people.view": true };
const base = hash.split("-")[0];
const Screen = base === "gd" ? StaffGuardians : base === "tg" ? StaffTags : base === "fr" ? StaffFamilyRequests : StaffStudents;
const S = (n: React.ReactNode) => <View style={{ flex: 1 }}>{n}</View>;
const none = () => undefined;
const CASES: Record<string, React.ReactNode> = {
  card: <PersonCardSheet kind="student" id="s1" tags={TAGS as never} onClose={none} onChanged={none} />,
  edit: <StudentEditSheet row={STUDENTS[0] as never} tags={TAGS as never} rowTags={[TAGS[0]] as never} canTag onClose={none} onSaved={none} onTagChanged={none} />,
  place: <PlaceSheet row={STUDENTS[0] as never} school="1" onClose={none} onDone={none} />,
  links: <GuardianLinksSheet row={STUDENTS[0] as never} canWrite={!view} onClose={none} onChanged={none} />,
  linkadd: <LinkAddSheet row={STUDENTS[0] as never} school="1" onClose={none} onChanged={none} />,
  gform: <GuardianFormSheet open row={GUARDIANS[0] as never} school="1" tags={TAGS as never} rowTags={[]} canTag onClose={none} onSaved={none} onTagChanged={none} />,
  gdetail: <GuardianDetailSheet row={GUARDIANS[0] as never} canManage={!view} onClose={none} onChanged={none} />,
  frd: <Sheet visible title="تفاصيل الطلب" onClose={none} tall><Detail id="r1" decideSchools={view ? [] : ["1"]} onChanged={none} /></Sheet>,
  bulk: <View style={{ padding: 12, justifyContent: "flex-end", flex: 1 }}><BulkBar kind="student" school="1" caps={RPC["pp_caps"] as never} tags={TAGS as never} canPlace count={2} all={false} total={2} pageCount={2} names={() => "سارة"} onPage={none} onAll={none} onClear={none} resolveIds={async () => ["s1", "s2"]} onDone={none} /></View>,
};
export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: "rtl" } as object)}>{ok || err ? (
    <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [sctx], active: sctx, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
      <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{CASES[base] ? S(CASES[base]) : <Screen onBack={noop} />}</View>
    </AuthPreviewContext.Provider></FontSetContext.Provider>) : <View />}</View></SafeAreaProvider>;
}
