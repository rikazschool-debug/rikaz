/** harness ws/06-r11: StudentComm, StudentAttendance (AttendanceView), GuardianAttendance, GuardianSchedule, GuardianScreens (shell + bottom bar), GuardianComm, GuardianExtras في ar/en وlight/dark. Hash: #case-lang-mode */
import "../theme/installScale";
import React from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { ThemeProvider, useTheme, type ThemeMode } from "../theme/ThemeProvider";
import { AuthPreviewContext } from "../hooks/useAuth";
import { setLangMemory } from "../i18n/core";
import "../i18n/dict";
import { supabase } from "../api/client";
import { StudentComm } from "../screens/student/StudentComm";
import { AttendanceView } from "../screens/student/StudentAttendance";
import { GuardianAttendance } from "../screens/guardian/GuardianAttendance";
import { GuardianScheduleView } from "../screens/guardian/GuardianSchedule";
import { GuardianShell } from "../screens/guardian/GuardianScreens";
import { GuardianComm } from "../screens/guardian/GuardianComm";
import { CircularDetail, Circulars, FamilyRequests, ChildFinance, Visits } from "../screens/guardian/GuardianExtras";
import { StudentScope } from "../screens/student/useStudentData";
import { SScreen, SSubBar, SSubPage, SubChromeContext } from "../components/student/SKit";
import { planDay } from "../lib/studentDay";

// Harness-only: fixed clock so date/time labels are stable.
const NOW = Date.parse("2026-11-29T06:41:00.000Z");
const RealDate = Date;
class HarnessDate extends RealDate {
  constructor(...args: unknown[]) { super(...(args.length ? args : [NOW]) as []); }
  static now() { return NOW; }
}
(globalThis as unknown as { Date: typeof Date }).Date = HarnessDate as typeof Date;

const parts = (typeof window !== "undefined" ? window.location.hash.replace("#", "") : "scomm-ar-light").split("-");
const mode = parts.pop() ?? "light";
const lang = parts.pop() ?? "ar";
const name = parts.join("-") || "scomm";
const en = lang === "en";
setLangMemory(en ? "en" : "ar");
if (typeof document !== "undefined") { document.documentElement.dir = en ? "ltr" : "rtl"; document.documentElement.lang = en ? "en" : "ar"; }
const noop = () => undefined;

/* ---------- بيانات ---------- */
const KIDS = [
  { student_id: "k1", student: "سارة أحمد", school_id: "s", school: "مدرسة الاختبار", verified: true, can_follow: true, relationship: "أب", grade: "الثالث", section: "أ" },
  { student_id: "k2", student: "يوسف أحمد", school_id: "s", school: "مدرسة الاختبار", verified: true, can_follow: true, relationship: "أب", grade: "الخامس", section: "ب" },
] as never;
const attRows = [[1,"present"],[2,"present"],[3,"present"],[4,"late"],[5,"present"],[8,"present"],[9,"present"],[10,"present"],[11,"absent"],[12,"present"],[15,"present"],[16,"present"],[17,"present"],[18,"present"],[19,"present"],[22,"present"],[23,"present"],[24,"present"],[25,"late"],[26,"present"]].map(([d, s]) => ({ date: `2026-11-${String(d).padStart(2, "0")}`, status: s as string, note: s === "absent" ? "غياب بعذر مرضي" : null })) as never;
const scommRows = [
  { id: "1", title: "أ. خالد العتيبي", kind: "student", last_body: "شكرًا أستاذ، تم رفع الواجب", last_at: "2026-11-29T09:12:00+03:00", unread: 2 },
  { id: "2", title: "أ. نورة العتيبي", kind: "student", last_body: "هل يمكن تأجيل اختبار الغد؟", last_at: "2026-11-29T08:40:00+03:00", unread: 1 },
  { id: "3", title: "إدارة المدرسة", kind: "student", last_body: "تم اعتماد جدول الأسبوع القادم", last_at: new Date(NOW - 86400_000).toISOString(), unread: 0 },
  { id: "5", title: "مجموعة الصف 3/أ", kind: "group", last_body: "تذكير: تسليم البحث يوم الأحد", last_at: new Date(NOW - 3 * 86400_000).toISOString(), unread: 1 },
] as never;
const EVT = (o: Record<string, unknown>) => ({ id: "e", kind: "general", title: "", description: null, status: "published", location: null, school: null, student_id: "s1", student: "سارة", cancel_reason: null, conditions: null, consent_required: false, consent_deadline: null, need_emergency: false, need_medical: false, sessions: [], consent: null, ...o });
const EVENTS = {
  guardian: true,
  events: [
    EVT({ id: "e1", kind: "trip", title: "رحلة معرض العلوم", description: "رحلة تعليمية إلى معرض العلوم والابتكار.", location: "مركز الملك سلمان للعلوم", school: "مدرسة الاختبار", consent_required: true, consent_deadline: "2026-12-05T20:00:00Z", sessions: [{ starts_at: "2026-12-08T07:00:00Z", ends_at: "2026-12-08T12:00:00Z", title: null }] }),
    EVT({ id: "e2", kind: "competition", title: "مسابقة القراءة الكبرى", location: "المكتبة", sessions: [{ starts_at: "2026-12-10T09:00:00Z", ends_at: null, title: null }], consent_required: true, consent: { decision: "approved", at: "2026-11-28T10:00:00Z" } }),
  ],
  courses: [{ id: "c1", title: "دورة الروبوتات", description: "مقدمة في البرمجة والروبوتات", school: "مدرسة الاختبار", location: "معمل الحاسب", trainer: "م. سامي", reg_closes: "2026-12-03T20:00:00Z", sessions: [{ starts_at: "2026-12-07T15:00:00Z" }] }],
  apps: [{ id: "a1", ref: "REQ-14", item: "دورة الروبوتات", student: "سارة", status: "review", created_at: "2026-11-28T08:00:00Z" }],
} as never;
const gkids = [{ student_id: "1", student: "سارة أحمد" }, { student_id: "2", student: "يوسف أحمد" }] as never;
const gweek = [{ label: "الأحد", day: 29 }, { label: "الإثنين", day: 30 }, { label: "الثلاثاء", day: 1 }, { label: "الأربعاء", day: 2 }, { label: "الخميس", day: 3 }] as never;
const gslots = [
  { day: 0, period: "الأولى", sort: 1, start: "07:30:00", end: "08:15:00", subject: "الرياضيات", teacher: "نورة العتيبي", room: "قاعة 3" },
  { day: 0, period: "الثانية", sort: 2, start: "08:15:00", end: "09:00:00", subject: "اللغة العربية", teacher: "ريم القحطاني", room: "قاعة 3" },
  { day: 0, period: "الثالثة", sort: 3, start: "09:00:00", end: "09:45:00", subject: "العلوم", teacher: "فيصل الحربي", room: "المعمل" },
  { day: 0, period: "الرابعة", sort: 4, start: "10:15:00", end: "11:00:00", subject: "اللغة الإنجليزية", teacher: "هند الشهري", room: "قاعة 5" },
] as never;
const gnow = Date.parse("2026-11-29T09:41:00+03:00");
const gconvs = [
  { id: "1", title: "نورة العتيبي · الرياضيات", kind: "family", last_body: "تم استلام الواجب، جزاك الله خيراً", last_at: "2026-11-29T09:12:00+03:00", unread: 2 },
  { id: "2", title: "إدارة المدرسة", kind: "direct", last_body: "تم اعتماد جدول الأسبوع القادم", last_at: "2026-11-29T08:40:00+03:00", unread: 1 },
  { id: "3", title: "فيصل الحربي · العلوم", kind: "family", last_body: "سأرسل ملخص الدرس مساءً بإذن الله", last_at: "2026-11-28T18:30:00+03:00", unread: 0 },
] as never;
const gnotifs = [
  { id: "n1", title: "تنبيه الحضور · سارة", body: "تم تسجيل حضور سارة الساعة 6:52 ص", created_at: "2026-11-29T06:52:00+03:00", read_at: "2026-11-29T07:00:00+03:00", link: null },
  { id: "n2", title: "تذكير الرسوم الدراسية", body: "موعد القسط الثالث 15 ديسمبر", created_at: "2026-11-26T08:00:00+03:00", read_at: null, link: null },
] as never;
const circ = { id: "c1", title: "جدول الاختبارات القصيرة للفصل الأول", body: "السادة أولياء الأمور، السلام عليكم ورحمة الله وبركاته، تفيدكم إدارة المدرسة بأن الاختبارات القصيرة ستُقام خلال الأسبوع القادم من يوم الأحد 6 ديسمبر إلى يوم الخميس 10 ديسمبر وفق الجدول المرفق. نأمل منكم متابعة أبنائكم ومراجعة الدروس معهم.", status: "published", created_at: "2026-11-28T08:00:00Z", published_at: "2026-11-28T08:00:00Z", version: 1, ack_required: true, circular_recipients: [{ user_id: "u1", opened_at: "2026-11-28T09:00:00Z", ack_required_version: 1 }], circular_acks: [{ user_id: "u1", version: 1 }] };

/* ---------- محاكاة REST/RPC ---------- */
const MOCKS: Record<string, unknown> = {
  my_profile: { full_name: "أحمد السيد", national_id: null, phone: "0512345678", email: null, section: null },
  family_children: [
    { student_id: "1", student: "سارة أحمد السيد", school_id: "1", grade: "الثالث", section: "أ", verified: true, can_follow: true },
    { student_id: "2", student: "يوسف أحمد السيد", school_id: "1", grade: "الخامس", section: "ب", verified: true, can_follow: true },
  ],
  "family_child:1": { student: { id: "1", name: "سارة أحمد السيد", school: "مدرسة الاختبار", section: "أ", grade: "الثالث" }, timetable: [{ day: 0, period: "الرابعة", sort: 4, start: "08:30:00", end: "09:15:00", subject: "العلوم", teacher: "نورة العتيبي" }] },
  "family_child:k1": { student: { id: "k1", name: "سارة أحمد", school: "مدرسة الاختبار", section: "أ", grade: "الثالث" }, timetable: [] },
  family_child: { finance: { linked: true, balance: 4500, currency: "ر.س", note: "القسط القادم 15 ديسمبر", synced_at: "2026-11-29T05:00:00Z", payments: [{ amount: 5500, paid_at: "2026-10-01T09:00:00Z", ref: "2041" }], banks: [], links: [] } },
  student_homework: [
    { id: "h1", title: "حل تمارين صفحة 45", kind: "homework", subject: "الرياضيات", sub_status: "none", due_at: "2026-11-30T20:00:00Z", effective_due: "2026-11-30T20:00:00Z" },
    { id: "h4", title: "بحث عن دورة الماء", kind: "homework", subject: "العلوم", sub_status: "submitted", due_at: "2026-11-26T20:00:00Z", effective_due: "2026-11-26T20:00:00Z" },
  ],
  family_attendance_range: { today: "2026-11-29", rows: attRows },
  evt_family: EVENTS,
  my_conversations: gconvs,
  sf_family: { forbidden: true },
  gv_expire_due: null,
  gv_list: [{ id: "v1", student_id: "k1", student: "سارة أحمد", reason_cat: "متابعة دراسية", details: "مناقشة مستوى سارة في الرياضيات", status: "confirmed", slot_date: "2026-12-01", slot_time: "13:30:00", rev: 1 }] ,
  gv_slots: [{ day: "2026-11-29", at: "13:00:00", free: true }, { day: "2026-11-29", at: "13:30:00", free: false }, { day: "2026-11-29", at: "14:00:00", free: true }],
};
const TBL: Record<string, unknown> = {
  notifications: gnotifs,
  family_requests: [{ id: "r1", student_id: "k1", kind: "data_update", status: "pending", payload: { phone: "0500000000" }, created_at: "2026-11-27T10:00:00Z", decision_note: null, students: { full_name: "سارة أحمد" } }],
};
(supabase.auth as unknown as { getUser: unknown }).getUser = async () => ({ data: { user: { id: "u1" } }, error: null });
const realFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) {
    const fn = m[1]!;
    let body: Record<string, unknown> = {}; try { body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>; } catch { /* ignore */ }
    const v = MOCKS[`${fn}:${String(body._student ?? "")}`] ?? MOCKS[fn];
    return Promise.resolve(new Response(JSON.stringify(v ?? null), { status: 200, headers: { "content-type": "application/json" } }));
  }
  if (/\/rest\/v1\/circulars\?/.test(url)) return Promise.resolve(new Response(JSON.stringify([circ]), { status: 200, headers: { "content-type": "application/json" } }));
  const tb = url.match(/\/rest\/v1\/(\w+)\?/);
  if (tb) {
    const tv = TBL[tb[1]!];
    if (tv !== undefined) return Promise.resolve(new Response(JSON.stringify(tv), { status: 200, headers: { "content-type": "application/json" } }));
    return Promise.resolve(new Response("[]", { status: 200, headers: { "content-type": "application/json" } }));
  }
  return realFetch(input as never, init);
}) as typeof fetch;

/* ---------- سياق الدخول ---------- */
const gctx = { key: "g", role: "guardian", personName: "أحمد السيد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "ولي أمر" };
const sctx = { key: "s", role: "student", personName: "سارة أحمد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "طالب" };
const ctxFor = name.startsWith("s") ? sctx : gctx;

const Body: React.FC = () => {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.s.canvas }}>
      {name === "scomm" ? <StudentComm onOpen={noop} onNew={noop} onAccount={noop} previewRows={scommRows} previewEvents={EVENTS as never} /> : null}
      {name === "scomm-ev" ? <StudentComm onOpen={noop} onNew={noop} onAccount={noop} initial="events" previewRows={scommRows} previewEvents={EVENTS as never} /> : null}
      {name === "satt" ? <View style={{ flex: 1 }}><SSubBar title="الحضور والغياب" subtitle="نوفمبر 2026" onBack={noop} /><ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}><AttendanceView ym={{ y: 2026, m: 10 }} rows={attRows} today="2026-11-28" pick={null} onPick={noop} onMove={noop} /></ScrollView></View> : null}
      {name === "gatt" ? <SubChromeContext.Provider value={{ unread: true, onBell: noop }}><StudentScope studentId="1" schoolId="1"><GuardianAttendance onBack={noop} childName="سارة · الثالث أ" kids={KIDS} kid="k1" onKid={noop} /></StudentScope></SubChromeContext.Provider> : null}
      {name === "gsched" ? <GuardianScheduleView kids={gkids} selected="1" onSelect={noop} week={gweek} day={0} today={0} onDay={noop} items={planDay(gslots, 9 * 60 + 41) as never} /> : null}
      {name === "gcomm" ? <SScreen><GuardianComm tab="feed" onTab={noop} onOpen={noop} onNew={noop} previewConvs={gconvs} previewNotifs={gnotifs} previewCirculars={2} nowMs={gnow} /></SScreen> : null}
      {name === "gshell" ? <GuardianShell onSwitch={noop} previewName="أحمد السيد" previewSchool="مدرسة الاختبار" /> : null}
      {name === "gcirc" ? <SubChromeContext.Provider value={{ unread: false, onBell: noop }}><SSubPage card title="التعاميم" subtitle="إعلانات إدارة المدرسة" onBack={noop}><Circulars /></SSubPage></SubChromeContext.Provider> : null}
      {name === "gcircd" ? <SubChromeContext.Provider value={{ unread: false, onBell: noop }}><SSubPage card title="تعميم رقم 24" subtitle="28 نوفمبر 2026" onBack={noop}><CircularDetail c={circ as never} me="u1" /></SSubPage></SubChromeContext.Provider> : null}
      {name === "gfam" ? <ScrollView><FamilyRequests kids={KIDS} onBack={noop} /></ScrollView> : null}
      {name === "gfin" ? <ChildFinance studentId="k1" name="سارة" onBack={noop} /> : null}
      {name === "gvis" ? <ScrollView><Visits kids={KIDS} onBack={noop} /></ScrollView> : null}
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
