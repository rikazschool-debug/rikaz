/** harness ws/01-r5: staff attendance. Hash: #att[@tab chip text[@click...]] | #att-view */
import "../theme/installScale";
import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { AuthPreviewContext } from "../hooks/useAuth";
import { CorrectionForm, TimelineSheet } from "../screens/staff/attendance/RecordsTab";
import { Sheet } from "../screens/staff/students/kit";
import { setLangMemory } from "../i18n";
import "../i18n/dict";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";
import { ADMISSIONS_CASE_DATA, admissionsCase } from "./admissions.cases";
import { StaffAttendance } from "../screens/staff/StaffAttendance";

const rawHash0 = typeof window !== "undefined" ? decodeURIComponent(window.location.hash.replace("#", "")) : "";
const parts = rawHash0.split("@");
let head = parts[0]!;
const dark = head.endsWith("-dark"); if (dark) head = head.slice(0, -5);
const en = head.endsWith("-en"); if (en) head = head.slice(0, -3);
const view = head.endsWith("-view");
const base = head.split("-")[0];
setLangMemory(en ? "en" : "ar");
if (typeof document !== "undefined") { document.documentElement.dir = en ? "ltr" : "rtl"; document.documentElement.lang = en ? "en" : "ar"; }
parts.slice(1).forEach((txt, i) => typeof window !== "undefined" && setTimeout(() => {
  const els = [...document.querySelectorAll("div")].filter((d) => d.children.length === 0 && d.textContent?.trim() === txt);
  const e = els[0]; if (e) { let n: HTMLElement | null = e as HTMLElement; for (let k = 0; k < 6 && n; k++) { n.dispatchEvent(new MouseEvent("click", { bubbles: true })); n = n.parentElement; } }
}, 3000 + i * 2500));

const DAYS = [
  { id: "d1", student_id: "s1", student_name: "سارة أحمد السيد", section: "الرابع أ", date: "2026-11-29", status: "late", late_minutes: 12, first_in_at: "2026-11-29T04:12:00Z", escalated_at: null },
  { id: "d2", student_id: "s2", student_name: "يوسف خالد العتيبي", section: "الرابع ب", date: "2026-11-29", status: "absent", late_minutes: 0, first_in_at: null, escalated_at: "2026-11-29T06:00:00Z", escalation_note: "تعذر التواصل" },
  { id: "d3", student_id: "s3", student_name: "ريم عبدالله", section: "الرابع أ", date: "2026-11-29", status: "present", late_minutes: 0, first_in_at: "2026-11-29T03:50:00Z", escalated_at: null },
];
const PENDING = [{ id: "p1", student_id: "s2", student_name: "يوسف خالد العتيبي", section: "الرابع ب", date: "2026-11-29", status: "pending_review", escalated_at: null }];
const LESSONS = [
  { slot_id: "sl1", start: "07:00:00", period: "الأولى", subject: "التحضير اليومي", section: "الرابع أ", teacher: "أ. منى", session_id: "ss1", status: "approved", absent: 1, late: 1, kind: "daily", in_school_absent: 1 },
  { slot_id: "sl2", start: "08:00:00", period: "الثانية", subject: "رياضيات", section: "الرابع ب", teacher: "أ. خالد", session_id: null, status: "none", absent: 0, late: 0, kind: "lesson" },
  { slot_id: "sl3", start: "07:00:00", period: "الأولى", subject: "التحضير اليومي", section: "الرابع ب", session_id: null, status: "none", absent: 0, late: 0, kind: "daily", no_taker: true },
];
const RPC: Record<string, unknown> = {
  att_tick_status: { school_day: true, cutoff: "09:00:00", overdue: false, today: { status: "ok", ran_at: "2026-11-29T06:02:00Z", added: 3, attempts: 1 }, last_ok_at: "2026-11-29T06:02:00Z" },
  attendance_board: { expected: 320, not_yet: 12, present: 280, late: 14, pending_review: 3, escalated: 1, absent: 4, excused: 2, in_school_absent: 1, inside: 290, early_out: 2, open_requests: 5, policy: { day_start: "07:00:00", grace_minutes: 10, late_from: "day_start", absence_review_at: "09:00:00" } },
  build_absence_review: 3,
  att_day_rows: DAYS, attendance_alerts: [{ student_id: "s2", student_name: "يوسف خالد العتيبي", section: "الرابع ب", late: 2, absent: 4, early_out: 0 }],
  la_school_day: LESSONS,
  la_get: { id: "ss1", date: "2026-11-29", status: "approved", rev: 2, can_edit: true, subject: "التحضير اليومي", section: "الرابع أ", period: "الأولى", teacher: "أ. منى", approved_at: "2026-11-29T04:30:00Z", approved_by: "أ. منى", exception_reason: null,
    marks: [{ student_id: "s1", name: "سارة أحمد السيد", status: "late", note: null, gate_in: "2026-11-29T04:12:00Z", gate_by: null }, { student_id: "s2", name: "يوسف خالد العتيبي", status: "absent", note: null, gate_in: "2026-11-29T03:55:00Z", gate_by: "أ. فهد" }],
    events: [{ action: "approve", at: "2026-11-29T04:30:00Z", by: "أ. منى", reason: null, changes: [] }, { action: "late_arrival", at: "2026-11-29T05:00:00Z", by: "أ. فهد", reason: "ظرف عائلي", changes: [] }] },
};
const POLICY = { id: "pol1", school_id: "1", version: 2, effective_from: "2026-09-01", study_days: [0, 1, 2, 3, 4], holidays: ["2026-12-01"], extra_days: [], arrival_open: "06:30:00", day_start: "07:00:00", day_end: "13:00:00", grace_minutes: 10, late_from: "day_start", absence_review_at: "09:00:00", approver_roles: ["vice_principal"], guardian_cancel_until: "arrived", notify_arrival: true, call_point: "البوابة الرئيسية" };
const TBL: Record<string, unknown> = {
  schools: { org_id: "o" },
  students: [{ id: "s1", full_name: "سارة أحمد السيد", status: "active", enrollments: [{ status: "active", sections: { name: "أ", grades: { name: "الرابع" } } }] }, { id: "s2", full_name: "يوسف خالد العتيبي", status: "active", enrollments: [{ status: "active", sections: { name: "ب", grades: { name: "الرابع" } } }] }],
  student_cards: [{ id: "c1", student_id: "s1", token: "abc", status: "active", issued_at: "2026-09-02T08:00:00Z" }],
  authorized_pickups: [{ id: "a1", student_id: "s1", full_name: "عمر السيد", relationship: "عم", national_id: "1099887766", phone: "966555000111", active: true }],
  attendance_corrections: [{ id: "k1", old_status: "absent", new_status: "late", new_late: 20, reason: "تأخر الحافلة", requested_at: "2026-11-29T07:00:00Z", attendance_days: { date: "2026-11-29", students: { full_name: "يوسف خالد العتيبي" } } }],
  attendance_days: [{ date: "2026-11-28", status: "late", late_minutes: 9, first_in_at: "2026-11-28T04:09:00Z", note: null }],
  gate_movements: [], pickup_requests: [], att_daily_settings: { teacher_edit_days: 2, updated_at: "2026-11-01T00:00:00Z" },
  attendance_policies: [POLICY, { ...POLICY, id: "pol0", version: 1, effective_from: "2026-06-01", school_id: null, principal_editable: ["day_start", "grace_minutes", "arrival_open", "day_end", "absence_review_at", "call_point", "notify_arrival", "holidays", "extra_days"] }],
};
const AD = ADMISSIONS_CASE_DATA[head] ?? { MOCKS: {}, TBL: {} };
Object.assign(RPC, AD.MOCKS ?? {}); Object.assign(TBL, AD.TBL ?? {});
const realFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const hd = { "content-type": "application/json" };
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) {
    const pend = m[1] === "att_day_rows" && String(init?.body ?? "").includes("_status");
    return Promise.resolve(new Response(JSON.stringify(pend ? PENDING : RPC[m[1]!] ?? null), { status: 200, headers: hd }));
  }
  const t = url.match(/\/rest\/v1\/(\w+)\?/);
  if (t && t[1]! in TBL) {
    const v = TBL[t[1]!]; const arr = Array.isArray(v) ? v : [v];
    const single = JSON.stringify(init?.headers ?? {}).includes("vnd.pgrst.object") || !Array.isArray(v);
    return Promise.resolve(new Response(JSON.stringify(single ? arr[0] : v), { status: 200, headers: { ...hd, "content-range": `0-${arr.length - 1}/${arr.length}` } }));
  }
  return realFetch(input, init);
}) as typeof fetch;

const sctx = { key: "s", role: view ? "counselor" : "principal", personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
const perms = view ? { "attendance.view": true } : { "attendance.approve": true, "gate.operate": true, "attendance.settings": true };
const Inner: React.FC = () => {
  const t = useTheme();
  const wrap = (n: React.ReactNode) => <View style={{ flex: 1, backgroundColor: t.s.canvas }}>{n}</View>;
  const adm = base === "a" ? admissionsCase(head, wrap) : null;
  return adm ?? wrap(<StaffAttendance onBack={() => undefined} />);
};
export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return <ThemeProvider initialMode={dark ? "dark" : "light"}><SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: en ? "ltr" : "rtl" } as object)}>{ok || err ? (
    <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [sctx], active: sctx, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><Inner /></AuthPreviewContext.Provider></FontSetContext.Provider>) : <View />}</View></SafeAreaProvider></ThemeProvider>;
}
