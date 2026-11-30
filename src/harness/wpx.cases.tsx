/** harness ws/06-r10-wpx1: screens/shared (HomeworkDetail, HomeworkExtras, Events) في ar/en وlight/dark. Hash: #hwd-t|hwd-tm|hwd-s|hwd-g|ev|evm|hwx-ar|en-light|dark */
import "../theme/installScale";
import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { ThemeProvider, useTheme, type ThemeMode } from "../theme/ThemeProvider";
import { AuthPreviewContext } from "../hooks/useAuth";
import { setLangMemory } from "../i18n/core";
import "../i18n/dict";
import { HomeworkDetail } from "../screens/shared/HomeworkDetail";
import { Events, EventsManage } from "../screens/shared/Events";
import { ReportBar, ActivityLog } from "../screens/shared/HomeworkExtras";
import { StudentScope } from "../screens/student/useStudentData";
import type { FamilyEvents } from "../api/family";

// Harness-only: fixed clock so due/late labels are stable.
const NOW = Date.parse("2026-11-29T06:41:00.000Z");
const RealDate = Date;
class HarnessDate extends RealDate {
  constructor(...args: unknown[]) { super(...(args.length ? args : [NOW]) as []); }
  static now() { return NOW; }
}
(globalThis as unknown as { Date: typeof Date }).Date = HarnessDate as typeof Date;

const parts = (typeof window !== "undefined" ? window.location.hash.replace("#", "") : "ev-ar-light").split("-");
const mode = parts.pop() ?? "light";
const lang = parts.pop() ?? "ar";
const name = parts.join("-") || "ev";
const en = lang === "en";
setLangMemory(en ? "en" : "ar");
if (typeof document !== "undefined") { document.documentElement.dir = en ? "ltr" : "rtl"; document.documentElement.lang = en ? "en" : "ar"; }
const noop = () => undefined;

/** يضغط (في المتصفح فقط) أول عنصر نصه أو aria-label له يطابق أحد المعطيات، لفتح اللوحات. */
const Tap: React.FC<{ steps: string[]; children: React.ReactNode }> = ({ steps, children }) => {
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const timers = steps.map((txt, i) => setTimeout(() => {
      const byLabel = Array.from(document.querySelectorAll(`[aria-label="${txt}"]`));
      const byText = Array.from(document.querySelectorAll("div")).filter((d) => d.children.length === 0 && (d.textContent ?? "").trim() === txt);
      ((byLabel[0] ?? byText[0]) as HTMLElement | undefined)?.click();
    }, 2500 + i * 1500));
    return () => timers.forEach(clearTimeout);
  }, [steps]);
  return <>{children}</>;
};

/* ---------- بيانات الواجب (نفس نموذج hwx.cases) ---------- */
const hw = (o: Record<string, unknown> = {}) => ({ id: "h1", title: "حل تمارين الفصل الثالث", kind: "homework", status: "published", instructions: "حل التمارين من 1 إلى 12 في صفحة 64، مع كتابة خطوات الحل كاملة وإرفاق صورة واضحة من الدفتر.", submission_types: ["file", "text"], max_score: 10, max_attempts: 2, due_at: "2026-12-01T20:00:00Z", late_until: null, criteria: [{ label: "الفهم", max: 5 }, { label: "الخطوات", max: 5 }], school_id: "1", grading_notes: "تقبل الحلول البديلة الصحيحة", cancel_reason: null, join_policy: "review", join_days: 3, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "3/أ" }, ...o });
const TBL: Record<string, unknown> = {
  homework: hw(),
  files: [{ id: "f1", name: "ورقة عمل الوحدة 3.pdf", storage_path: "x/1", size_bytes: 245760 }, { id: "f2", name: "نموذج الإجابة.docx", storage_path: "x/2", size_bytes: 81920 }],
  homework_targets: [{ student_id: "s1", removed_at: null, join_status: null, students: { full_name: "سارة أحمد" } }, { student_id: "s2", removed_at: null, join_status: "added", students: { full_name: "ماجد خالد" } }],
  homework_submissions: [{ id: "sb1", student_id: "s1", status: "submitted", attempt_count: 1, returned_reason: null }],
  homework_attempts: [{ id: "at1", student_id: "s1", attempt_no: 1, kind: "electronic", submitted_at: "2026-11-29T08:00:00Z", is_late: false, body: "الحل في الملف المرفق", link_url: null, note: null }],
  homework_grades: [{ id: "gr1", student_id: "s1", status: "graded", score: 8, feedback: "عمل جيد", attempt_no: 1, needs_review: false, published_at: "2026-11-29T09:00:00Z", rev: 1, criteria_scores: [4, 4] }],
  homework_drafts: null,
  homework_submission_files: [],
  homework_events: [
    { id: "e1", action: "result_published", created_at: "2026-11-27T10:00:00Z", details: null },
    { id: "e2", action: "published", created_at: "2026-11-26T08:00:00Z", details: null },
    { id: "e3", action: "created", created_at: "2026-11-26T07:00:00Z", details: null },
  ],
  courses: [{ id: "c1", subjects: { name: "الرياضيات" }, sections: { name: "3/أ" }, academic_years: { name: "2026-2027" } }],
  // maybeSingle لقراءات الطالب/ولي الأمر (student_id=eq.s1)
  "homework_submissions:s1": { id: "sb1", student_id: "s1", status: "submitted", attempt_count: 1, returned_reason: null },
  "homework_grades:s1": { id: "gr1", student_id: "s1", status: "graded", score: 8, feedback: "عمل جيد", attempt_no: 1, needs_review: false, published_at: "2026-11-29T09:00:00Z", rev: 1, criteria_scores: [4, 4] },
  "homework_drafts:s1": null,
};
const MOCKS: Record<string, unknown> = {
  hw_state: { can_submit: true, reason: null, effective_due: "2026-12-01T20:00:00Z", attempts: 1, max_attempts: 2, is_late_now: false },
  is_course_teacher: true,
  late_joiners: [
    { student_id: "s3", full_name: "فهد العتيبي", joined_at: "2026-11-28T07:00:00Z", join_status: "pending", due: null },
    { student_id: "s2", full_name: "ماجد خالد", joined_at: "2026-11-27T07:00:00Z", join_status: "added", due: "2026-12-03T20:00:00Z" },
  ],
  homework_report: [
    { "الطالب": "سارة أحمد", "الواجب": "حل تمارين الفصل الثالث", "الحالة": "submitted", "الدرجة": "8.00", "من": "10.00", "النسبة %": "80.00" },
    { "الطالب": "ماجد خالد", "الواجب": "حل تمارين الفصل الثالث", "الحالة": "none", "الدرجة": null, "من": "10.00", "النسبة %": null },
  ],
};

/* ---------- بيانات الفعاليات ---------- */
const EVT = (o: Record<string, unknown>) => ({ id: "e", kind: "general", title: "", description: null, status: "published", location: null, school: null, student_id: "s1", student: "سارة", cancel_reason: null, conditions: null, consent_required: false, consent_deadline: null, need_emergency: false, need_medical: false, sessions: [], consent: null, ...o });
const EVENTS: FamilyEvents = {
  guardian: true,
  events: [
    EVT({ id: "e1", kind: "trip", title: "رحلة معرض العلوم", description: "رحلة تعليمية إلى معرض العلوم والابتكار مع أنشطة تفاعلية للطلاب.", location: "مركز الملك سلمان للعلوم", school: "مدرسة الاختبار", consent_required: true, consent_deadline: "2026-12-05T20:00:00Z", need_emergency: true, need_medical: true, conditions: "الزي المدرسي الرسمي", sessions: [{ starts_at: "2026-12-08T07:00:00Z", ends_at: "2026-12-08T12:00:00Z", title: null }] }),
    EVT({ id: "e2", kind: "competition", title: "مسابقة القراءة الكبرى", description: null, location: "المكتبة", sessions: [{ starts_at: "2026-12-10T09:00:00Z", ends_at: null, title: null }], consent: { decision: "approved", at: "2026-11-28T10:00:00Z" }, consent_required: true }),
    EVT({ id: "e3", kind: "exhibition", title: "معرض الفنون", status: "cancelled", cancel_reason: "تعارض مع الاختبارات", sessions: [{ starts_at: "2026-11-20T09:00:00Z", ends_at: null, title: null }] }),
  ] as never,
  courses: [{ id: "c1", title: "دورة الروبوتات", description: "مقدمة في البرمجة والروبوتات", school: "مدرسة الاختبار", location: "معمل الحاسب", trainer: "م. سامي", reg_closes: "2026-12-03T20:00:00Z", sessions: [{ starts_at: "2026-12-07T15:00:00Z" }] }],
  apps: [{ id: "a1", ref: "REQ-14", item: "دورة الروبوتات", student: "سارة", status: "review", created_at: "2026-11-28T08:00:00Z" }, { id: "a2", ref: null, item: "نادي الخط العربي", student: "سارة", status: "accepted", created_at: "2026-11-20T08:00:00Z" }],
};
const MEVENTS = [
  { id: "m1", kind: "trip", title: "رحلة معرض العلوم", status: "published", location: "مركز الملك سلمان للعلوم", student: null, sessions: [{ starts_at: "2026-12-08T07:00:00Z", ends_at: null, title: null }], consent: null },
  { id: "m2", kind: "competition", title: "مسابقة القراءة الكبرى", status: "published", location: "المكتبة", student: null, sessions: [{ starts_at: "2026-12-10T09:00:00Z", ends_at: null, title: null }], consent: null },
  { id: "m3", kind: "exhibition", title: "معرض الفنون", status: "cancelled", location: "قاعة المعارض", student: null, sessions: [{ starts_at: "2026-11-20T09:00:00Z", ends_at: null, title: null }], consent: null },
] as never;
MOCKS["evt_family"] = EVENTS;

/* ---------- محاكاة REST/RPC ---------- */
const realFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) return Promise.resolve(new Response(JSON.stringify(MOCKS[m[1]!] ?? null), { status: 200, headers: { "content-type": "application/json" } }));
  const tb = url.match(/\/rest\/v1\/(\w+)\?/);
  if (tb) {
    const sq = url.match(/[?&]student_id=eq\.([^&]+)/);
    const v = (sq ? TBL[`${tb[1]!}:${sq[1]!}`] : undefined) ?? TBL[tb[1]!];
    if (v !== undefined) return Promise.resolve(new Response(JSON.stringify(v), { status: 200, headers: { "content-type": "application/json" } }));
    return Promise.resolve(new Response("[]", { status: 200, headers: { "content-type": "application/json" } }));
  }
  return realFetch(input as never, init);
}) as typeof fetch;

/* ---------- سياقات ---------- */
const sctx = { key: "s", role: "student", personName: "سارة أحمد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "طالب" };
const tctx = { key: "t", role: "teacher", personName: "نورة العتيبي", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "معلم" };
const gctx = { key: "g", role: "guardian", personName: "أحمد السيد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "ولي أمر" };
const ctxFor = name.startsWith("hwd-t") ? tctx : name === "hwd-g" || name === "ev" ? gctx : sctx;

const Body: React.FC = () => {
  const t = useTheme();
  return (
  <View style={{ flex: 1, backgroundColor: t.s.canvas }}>
    {name === "hwd-t" ? <HomeworkDetail id="h1" role="teacher" onBack={noop} /> : null}
    {name === "hwd-tm" ? <Tap steps={[en ? "Manage homework" : "إدارة الواجب"]}><HomeworkDetail id="h1" role="teacher" onBack={noop} /></Tap> : null}
    {name === "hwd-s" ? <StudentScope studentId="s1" schoolId="1"><HomeworkDetail id="h1" role="student" onBack={noop} /></StudentScope> : null}
    {name === "hwd-g" ? <StudentScope studentId="s1" schoolId="1"><HomeworkDetail id="h1" role="guardian" onBack={noop} childName="سارة" onMessageTeacher={noop} /></StudentScope> : null}
    {name === "ev" ? <Events onBack={noop} /> : null}
    {name === "evm" ? <EventsManage previewEvents={MEVENTS} onBack={noop} /> : null}
    {name === "hwx" ? <View style={{ flex: 1 }}><ReportBar course="c1" kinds={["homework", "submissions", "pending", "results"]} /><ActivityLog id="h1" /></View> : null}
  </View>
  );
};

export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return (
    <ThemeProvider initialMode={mode as ThemeMode}>
      <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: en ? "ltr" : "rtl" } as object)}>{ok || err ? (
        <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ session: { user: { id: "u1" } }, fullName: ctxFor.personName, contexts: [ctxFor], active: ctxFor, perms: null, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><Body /></AuthPreviewContext.Provider></FontSetContext.Provider>
      ) : <View />}</View></SafeAreaProvider>
    </ThemeProvider>
  );
}
