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
import { StaffFamilyRequests } from "../screens/staff/students/StaffFamilyRequests";

const hash = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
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
  family_request_detail: { request: { ...REQS[0] }, student: "سارة أحمد", history: [{ id: "h1", status: "processing", actor_name: "ولي الأمر", created_at: "2026-11-28T08:00:00Z", response: null, rejection_reason: null }] },
};
const TBL: Record<string, unknown> = { schools: { org_id: "o" }, students: STUDENTS, guardians: GUARDIANS, family_requests: REQS, enrollments: [], sections: [], student_guardians: [] };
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
export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: "rtl" } as object)}>{ok || err ? (
    <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [sctx], active: sctx, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
      <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><Screen onBack={noop} /></View>
    </AuthPreviewContext.Provider></FontSetContext.Provider>) : <View />}</View></SafeAreaProvider>;
}
