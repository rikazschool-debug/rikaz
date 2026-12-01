import "../theme/installScale";
import React from "react";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";
import { t as tr } from "../i18n";
import { setLangMemory } from "../i18n/core";
import { TeacherShell } from "../screens/teacher/TeacherShell";
import { HomeworkDetail } from "../screens/shared/HomeworkDetail";
import { Classrooms } from "../screens/shared/Classrooms";
import { Events, EventsManage } from "../screens/shared/Events";
import { CircularDetail, Circulars } from "../screens/guardian/GuardianExtras";
import { ChooseContextScreen } from "../screens/ChooseContextScreen";
import { LoginScreen, OtpStep } from "../screens/LoginScreen";
import { GuardianAccount, GuardianShell, GUARDIAN_TABS, GUARDIAN_BAR } from "../screens/guardian/GuardianScreens";
import { GuardianScheduleView } from "../screens/guardian/GuardianSchedule";
import { GuardianComm } from "../screens/guardian/GuardianComm";
import { planDay } from "../lib/studentDay";
import { ChildFinance } from "../screens/guardian/GuardianExtras";
import { StudentScope } from "../screens/student/useStudentData";
import { GuardianAttendance } from "../screens/guardian/GuardianAttendance";
import { ScrollView, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { WelcomeView } from "../screens/PostLoginWelcome";
import { ScheduleView } from "../screens/student/StudentSchedule";
import { MoreView } from "../screens/student/StudentMore";
import { StudentComm } from "../screens/student/StudentComm";
import { Thread, NewChat, TeacherNewChat } from "../screens/shared/Conversations";
import { ResultsView } from "../screens/student/StudentResults";
import { SSubBar, SubChromeContext } from "../components/student/SKit";
import { AttendanceView } from "../screens/student/StudentAttendance";
import { HomeworkListView } from "../screens/student/StudentHomework";
import { HeroS } from "../screens/shared/HomeworkDetail";
import { NotificationsList, NotificationsPage } from "../screens/shared/Notifications";
import { SSubPage } from "../components/student/SKit";
import { StudentAccount } from "../screens/student/StudentAccount";
import { TeacherHome } from "../screens/teacher/TeacherHome";
import { TeacherServices } from "../screens/teacher/TeacherShell";
import { TeacherComm } from "../screens/teacher/TeacherComm";
import { TeacherAccount } from "../screens/teacher/TeacherAccount";
import { TeacherTimetable } from "../screens/teacher/TeacherTimetable";
import { StudentPickup, GuardianPickup } from "../screens/shared/Pickup";
import { NewHomework } from "../screens/teacher/NewHomework";
import { NewTest } from "../screens/teacher/NewTest";
import { TeacherVisits } from "../screens/teacher/TeacherSections";
import { Visits, FamilyRequests } from "../screens/guardian/GuardianExtras";
import { GuardianEvaluation, GuardianGrades } from "../screens/guardian/GuardianEvaluation";
import { GuardianHomework } from "../screens/guardian/GuardianHomework";
const GKIDS = [
  { student_id: "k1", guardian_id: "g1", name: "سارة", grade: "الثالث", section: "أ" },
  { student_id: "k2", guardian_id: "g1", name: "يوسف", grade: "الخامس", section: "ب" },
] as never;
const GCONTACTS = [
  { user_id: "m1", full_name: "أ. عبدالله الغامدي", label: "مدير المدرسة", kind: "admin" },
  { user_id: "t1", full_name: "نورة العتيبي", label: "معلمة الرياضيات", kind: "teacher" },
  { user_id: "t2", full_name: "ريم القحطاني", label: "معلمة اللغة العربية", kind: "teacher" },
  { user_id: "t3", full_name: "فيصل الحربي", label: "معلم العلوم", kind: "teacher" },
  { user_id: "t4", full_name: "هند الشهري", label: "معلمة اللغة الإنجليزية", kind: "teacher" },
] as never;
const G1KID = [{ student_id: "k1", guardian_id: "g1", name: "سارة", grade: "الثالث", section: "أ" }] as never;
const G1CONTACTS = [
  { user_id: "m1", full_name: "أ. عبدالله الراشد", label: "مدير المدرسة", kind: "admin" },
  { user_id: "m2", full_name: "أ. سلطان الغامدي", label: "وكيل الشؤون الطلابية", kind: "admin" },
  { user_id: "m3", full_name: "أ. منيرة السبيعي", label: "وكيلة الشؤون التعليمية", kind: "admin" },
  { user_id: "m4", full_name: "أ. هدى الزهراني", label: "المرشدة الطلابية", kind: "admin" },
  { user_id: "m5", full_name: "أ. لمى الحربي", label: "رائدة النشاط", kind: "admin" },
  { user_id: "m6", full_name: "سكرتارية المدرسة", label: "شؤون الطلاب", kind: "admin" },
] as never;
const KIDS = [{ student_id: "k1", student: "سارة أحمد", school_id: "s", school: "مدرسة", verified: true, can_follow: true, relationship: "أب", grade: "الثالث", section: "أ" }, { student_id: "k2", student: "يوسف أحمد", school_id: "s", school: "مدرسة", verified: true, can_follow: true, relationship: "أب", grade: "الخامس", section: "ب" }] as never;
const CONTACTS = [{ user_id: "a", full_name: "شؤون الطلاب", label: "الإدارة" }, { user_id: "b", full_name: "وكيل الشؤون التعليمية", label: "الإدارة" }] as never;
import { StaffShell } from "../screens/staff/StaffShell";
import { StaffAttendance } from "../screens/staff/StaffAttendance";
import { StaffPickup } from "../screens/staff/StaffPickup";
import { EVAL_DATA, evalCase } from "./eval.cases";
import { LoadingScreen, SplashScreen } from "../components/Splash";
import { supabase } from "../api/client";
import { TodayLessons, LessonAttendance, TeacherHomework, TeacherTasks, TeacherMeetings, TeacherDuties, EduRecords } from "../screens/teacher/TeacherSections";
import { blankQuestion } from "../lib/examRules";
import { AuthProvider, AuthPreviewContext } from "../hooks/useAuth";
import { SScreen } from "../components/student/SKit";
import { StudentHomeView } from "../screens/student/StudentHome";
import { STopBar } from "../components/student/SKit";
import { BottomBar } from "../components/BottomBar";
import { GraduationCap, MessageCircle, Home, CalendarCheck, CalendarDays, MessagesSquare, LayoutGrid, UserRound, Users } from "lucide-react-native";


// Harness-only: fixed clock per case (null = real time).
let FAKE_NOW: number | null = null;
const RealDate = Date;
class HarnessDate extends RealDate {
  constructor(...args: unknown[]) { super(...(args.length ? args : [FAKE_NOW ?? RealDate.now()]) as []); }
  static now() { return FAKE_NOW ?? RealDate.now(); }
}
(globalThis as unknown as { Date: typeof Date }).Date = HarnessDate as typeof Date;

// Harness-only: per-case data overrides (keyed by case name) so each screen gets the mockup's exact sample data.
const CASE_DATA: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {
  ...EVAL_DATA,
  "s-att": { NOW: null, MOCKS: {
    attendance_board: { expected: 412, not_yet: 6, present: 371, late: 14, pending_review: 3, absent: 5, excused: 2, in_school_absent: 1, inside: 388, early_out: 2, open_requests: 4, pending_corrections: 1 },
    att_day_rows: [{ id: "d1", student_name: "فهد عبدالله الزهراني", section: "الخامس / ب", escalated_at: null }, { id: "d2", student_name: "ريان سعد القحطاني", section: "الثالث / أ", escalated_at: "2026-11-29T05:00:00Z", escalation_note: "تكرر الغياب" }],
  }, TBL: { attendance_corrections: [{ id: "c1", old_status: "absent", new_status: "late", new_late: 20, reason: "تأخر بسبب الحافلة", requested_at: "2026-11-29T05:00:00Z", attendance_days: { date: "2026-11-29", students: { full_name: "ماجد خالد العتيبي" } } }] } },
  "s-pk": { MOCKS: {
    pickup_queue: [
      { id: "q1", student_name: "سارة أحمد", section: "الثالث / أ", kind: "permission", status: "approved", pickup_name: "أحمد السيد", relationship: "الأب", delegate_mode: null, delegate_status: null },
      { id: "q2", student_name: "يوسف أحمد", section: "الخامس / ب", kind: "quick", status: "approved", pickup_name: "محمد العلي", relationship: "العم", delegate_mode: "one_time", delegate_status: "pending", phone_hint: "0555" },
      { id: "q3", student_name: "نورة خالد", section: "الأول / ج", kind: "quick", status: "ready", pickup_name: "خالد الحربي", relationship: "الأب", delegate_mode: "authorized", pickup_national_id: "١٢٣٤" },
    ],
    delegate_reviews: [{ id: "dl1", student_name: "يوسف أحمد", section: "الخامس / ب", kind: "quick", status: "approved", guardian_name: "أحمد السيد", pickup_name: "محمد العلي", relationship: "العم", phone: "0555123456", id_last4: "4821", valid_until: "2026-11-29T12:00:00Z" }],
  }, TBL: { pickup_requests: [{ id: "p1", kind: "permission", reason: "موعد طبي", pickup_name: "أحمد السيد", planned_at: "2026-11-29T08:30:00Z", created_at: "2026-11-29T05:00:00Z", students: { full_name: "سارة أحمد", enrollments: [{ status: "active", sections: { name: "أ", grades: { name: "الثالث" } } }] }, guardians: { full_name: "أحمد السيد" } }] } },
  "g-hwd": {
    TBL: {
      homework_grades: [{ id: "gr1", status: "graded", score: null, feedback: "سارة متميزة، أرجو التركيز على كتابة خطوات الحل بشكل مرتب.", published_at: "2026-11-29T05:20:00Z" }],
    },
  },
  "g-home": {
    MOCKS: {
      "family_attendance_range:1": { today: "2026-11-29", rows: [{ date: "2026-11-29", status: "present", note: null }, ...Array.from({ length: 24 }, (_, i) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, status: i === 3 ? "absent" : "present", note: null }))] },
      "family_attendance_range:2": { today: "2026-11-29", rows: [{ date: "2026-11-29", status: "present", note: null }, ...Array.from({ length: 49 }, (_, i) => ({ date: "2026-11-01", status: i === 7 ? "absent" : "present", note: null }))] },
      "student_homework:1": [
        { id: "gh1", title: "واجب الرياضيات", subject: "الرياضيات", kind: "homework", status: "published", sub_status: "none", due_at: "2026-12-01T20:00:00Z", effective_due: "2026-12-01T20:00:00Z" },
        { id: "gh2", title: "واجب العلوم", subject: "العلوم", kind: "homework", status: "published", sub_status: "none", due_at: "2026-12-02T20:00:00Z", effective_due: "2026-12-02T20:00:00Z" },
        { id: "gh3", title: "واجب سابق", subject: "اللغة العربية", kind: "homework", status: "published", sub_status: "submitted", due_at: "2026-11-25T20:00:00Z", effective_due: "2026-11-25T20:00:00Z" },
      ],
      "student_homework:2": [
        { id: "gh4", title: "واجب الرياضيات", subject: "الرياضيات", kind: "homework", status: "published", sub_status: "none", due_at: "2026-12-01T20:00:00Z", effective_due: "2026-12-01T20:00:00Z" },
        { id: "gh5", title: "واجب سابق", subject: "اللغة العربية", kind: "homework", status: "published", sub_status: "submitted", due_at: "2026-11-25T20:00:00Z", effective_due: "2026-11-25T20:00:00Z" },
      ],
      "family_child:1": { student: { id: "1", name: "سارة أحمد السيد", school: "مدرسة الاختبار", section: "أ", grade: "الثالث" }, timetable: [{ day: 0, period: "الرابعة", sort: 4, start: "08:30:00", end: "09:15:00", subject: "العلوم", teacher: "نورة العتيبي" }] },
      "family_child:2": { student: { id: "2", name: "يوسف أحمد السيد", school: "مدرسة الاختبار", section: "ب", grade: "الخامس" }, timetable: [{ day: 0, period: "الرابعة", sort: 4, start: "08:30:00", end: "09:15:00", subject: "العلوم", teacher: "خالد العتيبي" }] },
    },
    TBL: {
      "grade_results:1": [{ id: "gr1", student_id: "1", subject_name: "الرياضيات", period_name: "الفصل الأول", section_name: null, items: [], total: 89, max_total: 100, version: 1, published_at: "2026-11-20T09:00:00Z", note: null, change_note: null }],
      "grade_results:2": [{ id: "gr2", student_id: "2", subject_name: "الرياضيات", period_name: "الفصل الأول", section_name: null, items: [], total: 93, max_total: 100, version: 1, published_at: "2026-11-20T09:00:00Z", note: null, change_note: null }],
      notifications: [
        { id: "gn1", title: "تم تسجيل حضور سارة", body: "وصلت إلى المدرسة الساعة 6:52 صباحاً", link: null, created_at: "2026-11-29T03:52:00.000Z", read_at: null },
        { id: "gn2", title: "تعميم: جدول الاختبارات القصيرة", body: "من إدارة المدرسة", link: null, created_at: "2026-11-28T13:00:00.000Z", read_at: null },
      ],
    },
  },
  "s-pickup": {
    TBL: {
      students: [{ id: "st1", user_id: "u1" }],
      attendance_days: [{ student_id: "st1", date: "2026-11-29", status: "present", late_minutes: 0, first_in_at: "2026-11-29T03:52:00.000Z", note: "تم تسجيل الحضور عند البوابة" }],
      gate_movements: [],
      pickup_requests: [
        { id: "sp1", student_id: "st1", req_date: "2026-11-29", kind: "permission", status: "under_review", created_at: "2026-11-29T06:05:00.000Z", handed_at: null, pickup_name: null, planned_at: null },
        { id: "sp2", student_id: "st1", req_date: "2026-11-29", kind: "quick", status: "approved", created_at: "2026-11-29T09:40:00.000Z", handed_at: null, pickup_name: "أحمد السيد (ولي الأمر)", planned_at: "2026-11-29T10:30:00.000Z" },
        { id: "sp3", student_id: "st1", req_date: "2026-11-29", kind: "quick", status: "handed_over", created_at: "2026-11-29T10:30:00.000Z", handed_at: "2026-11-29T10:30:00.000Z", pickup_name: "أحمد السيد · ولي الأمر", planned_at: null },
      ],
    },
  },
  "t-tt": {
    NOW: Date.parse("2026-11-29T04:40:00.000Z"),
    MOCKS: { la_my_lessons: [] },
    TBL: {
      timetable_slots: [
        { id: "s1", day: 0, periods: { name: "الأولى", sort_order: 1, start_time: "07:30:00", end_time: "08:15:00" }, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "أ", grades: { name: "الثالث" } }, rooms: { name: "12" } },
        { id: "s2", day: 0, periods: { name: "الثانية", sort_order: 2, start_time: "08:20:00", end_time: "09:05:00" }, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "ب", grades: { name: "الثالث" } }, rooms: { name: "14" } },
        { id: "s3", day: 0, periods: { name: "الثالثة", sort_order: 3, start_time: "09:25:00", end_time: "10:15:00" }, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "ج", grades: { name: "الثاني" } }, rooms: { name: "9" } },
        { id: "s5", day: 0, periods: { name: "الخامسة", sort_order: 5, start_time: "11:10:00", end_time: "12:25:00" }, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "د", grades: { name: "الأول" } }, rooms: { name: "3" } },
      ],
    },
  },
  "t-lessons": {
    NOW: Date.parse("2026-11-29T06:41:00.000Z"),
    MOCKS: {
      la_my_lessons: [
        { slot_id: "s1", start: "07:30:00", end: "08:15:00", period: "الأولى", subject: "رياضيات", section: "3/أ", room: "12", session_id: "x", status: "approved", present: 24, absent: 2, late: 1, total: 27 },
        { slot_id: "s2", start: "08:20:00", end: "09:05:00", period: "الثانية", subject: "رياضيات", section: "3/ب", room: "14", session_id: "y", status: "draft", absent: 0, late: 0, total: 27 },
        { slot_id: "s3", start: "09:25:00", end: "10:10:00", period: "الثالثة", subject: "رياضيات", section: "2/ج", room: "9", session_id: null, status: "none", absent: 0, late: 0, total: 27 },
        { slot_id: "s4", start: "11:10:00", end: "11:55:00", period: "الخامسة", subject: "رياضيات", section: "1/د", room: "3", session_id: null, status: "none", absent: 0, late: 0, total: 27 },
        { slot_id: "s5", start: "12:00:00", end: "12:45:00", period: "السادسة", subject: "رياضيات", section: "3/أ", room: "12", session_id: "z", status: "approved", present: 27, absent: 0, late: 0, total: 27 },
      ],
    },
  },
  "t-att": {
    NOW: Date.parse("2026-11-29T06:41:00.000Z"),
    MOCKS: {
      la_get: { id: "x", date: "2026-11-29", status: "draft", rev: 1, can_edit: true, subject: "رياضيات", section: "3/أ", period: "الأولى", teacher: "م", approved_at: null, marks: [
        { student_id: "1", name: "سارة أحمد", status: "present", note: null }, { student_id: "2", name: "خالد المطيري", status: "present", note: null },
        { student_id: "3", name: "ريم القحطاني", status: "absent", note: null }, { student_id: "4", name: "يوسف العتيبي", status: "present", note: null },
        { student_id: "5", name: "لينا الزهراني", status: "late", note: "وصلت الساعة 7:42 ص" }, { student_id: "6", name: "فيصل الحربي", status: "present", note: null },
        { student_id: "7", name: "نورة السبيعي", status: "present", note: null }, { student_id: "8", name: "عبدالله الشمري", status: "absent", note: null },
        { student_id: "9", name: "مها الدوسري", status: "present", note: null }, { student_id: "10", name: "سعود الغامدي", status: "present", note: null },
        { student_id: "11", name: "رغد العنزي", status: "present", note: null }, { student_id: "12", name: "لمى الشهري", status: "present", note: null } ] },
    },
  },
  "t-hw": {
    NOW: Date.parse("2026-11-29T06:41:00.000Z"),
    MOCKS: {
      student_homework: [
    { id: "h1", title: "حل تمارين صفحة 45", kind: "homework", subject: "الرياضيات", sub_status: "none", due_at: "2026-11-30T20:00:00Z", effective_due: "2026-11-30T20:00:00Z" },
    { id: "h2", title: "كتابة فقرة عن الأسرة", kind: "homework", subject: "اللغة العربية", sub_status: "none", due_at: "2026-12-01T20:00:00Z", effective_due: "2026-12-01T20:00:00Z" },
    { id: "h3", title: "حفظ سورة النبأ (10 آيات)", kind: "homework", subject: "التربية الإسلامية", sub_status: "none", due_at: "2026-11-25T20:00:00Z", effective_due: "2026-11-25T20:00:00Z" },
    { id: "h4", title: "بحث عن دورة الماء", kind: "homework", subject: "العلوم", sub_status: "submitted", due_at: "2026-11-26T20:00:00Z", effective_due: "2026-11-26T20:00:00Z" },
    { id: "h5", title: "قراءة قصة مصوّرة", kind: "homework", subject: "اللغة الإنجليزية", sub_status: "returned", due_at: "2026-11-24T20:00:00Z", effective_due: "2026-11-24T20:00:00Z" },
  ],
      homework_list: [
        { id: "h1", title: "حل تمارين الفصل الثالث", kind: "homework", subject: "الرياضيات", section: "3/أ", status: "published", due_at: "2026-12-01T20:00:00Z", targets: 27, submitted: 18, late: 0, to_grade: 0, created_at: "2026-11-29T06:00:00Z" },
        { id: "t1", title: "اختبار قصير: المعادلات", kind: "test", subject: "الرياضيات", section: "3/ب", status: "scheduled", due_at: "2026-12-06T07:30:00Z", targets: null, submitted: null, late: null, to_grade: null, created_at: "2026-11-28T09:00:00Z" },
        { id: "h2", title: "ورقة عمل الدوال", kind: "homework", subject: "الرياضيات", section: "2/ج", status: "published", due_at: "2026-11-26T20:00:00Z", targets: 26, submitted: 25, late: 0, to_grade: 4, created_at: "2026-11-27T10:00:00Z" },
        { id: "t2", title: "اختبار الوحدة الثانية", kind: "test", subject: "الرياضيات", section: "3/أ", status: "closed", due_at: "2026-11-25T08:00:00Z", targets: 27, submitted: 27, late: 0, to_grade: 0, created_at: "2026-11-26T08:00:00Z" },
        { id: "h3", title: "قراءة درس الفصل الرابع", kind: "homework", subject: "الرياضيات", section: "3/أ", status: "published", due_at: "2026-12-03T20:00:00Z", targets: 25, submitted: 6, late: 0, to_grade: 0, created_at: "2026-11-25T09:00:00Z" },
        { id: "t3", title: "اختبار قصير: الجمع", kind: "test", subject: "الرياضيات", section: "1/د", status: "published", due_at: "2026-12-02T08:00:00Z", targets: 22, submitted: 0, late: 0, to_grade: 0, created_at: "2026-11-24T09:00:00Z" },
        { id: "h4", title: "تدريبات المعادلات", kind: "homework", subject: "الرياضيات", section: "3/ب", status: "published", due_at: "2026-11-27T20:00:00Z", targets: 24, submitted: 24, late: 1, to_grade: 5, created_at: "2026-11-23T09:00:00Z" },
        { id: "t4", title: "اختبار الفصل الأول", kind: "test", subject: "الرياضيات", section: "3/أ", status: "published", due_at: "2026-11-24T08:00:00Z", targets: 27, submitted: 27, late: 0, to_grade: 6, created_at: "2026-11-22T09:00:00Z" },
        { id: "h5", title: "حل مسائل الجمع", kind: "homework", subject: "الرياضيات", section: "1/د", status: "published", due_at: "2026-11-25T20:00:00Z", targets: 22, submitted: 22, late: 0, to_grade: 3, created_at: "2026-11-21T09:00:00Z" },
        { id: "t5", title: "اختبار قصير: القياس", kind: "test", subject: "الرياضيات", section: "2/ج", status: "published", due_at: "2026-11-23T08:00:00Z", targets: 26, submitted: 25, late: 0, to_grade: 4, created_at: "2026-11-20T09:00:00Z" },
        { id: "h6", title: "مراجعة الجداول", kind: "homework", subject: "الرياضيات", section: "2/ج", status: "closed", due_at: "2026-11-20T20:00:00Z", targets: 26, submitted: 26, late: 0, to_grade: 0, created_at: "2026-11-19T09:00:00Z" },
        { id: "t6", title: "اختبار الوحدة الأولى", kind: "test", subject: "الرياضيات", section: "3/أ", status: "closed", due_at: "2026-11-10T08:00:00Z", targets: 27, submitted: 27, late: 0, to_grade: 0, created_at: "2026-11-18T09:00:00Z" },
        { id: "h7", title: "واجب الكسور", kind: "homework", subject: "الرياضيات", section: "3/أ", status: "closed", due_at: "2026-11-18T20:00:00Z", targets: 27, submitted: 26, late: 0, to_grade: 0, created_at: "2026-11-17T09:00:00Z" },
        { id: "t7", title: "اختبار قصير: الأشكال", kind: "test", subject: "الرياضيات", section: "3/ب", status: "closed", due_at: "2026-11-09T08:00:00Z", targets: 24, submitted: 24, late: 0, to_grade: 0, created_at: "2026-11-16T09:00:00Z" },
        { id: "h8", title: "تمارين القسمة", kind: "homework", subject: "الرياضيات", section: "3/ب", status: "closed", due_at: "2026-11-16T20:00:00Z", targets: 24, submitted: 24, late: 0, to_grade: 0, created_at: "2026-11-15T09:00:00Z" },
        { id: "t8", title: "اختبار قصير: الأعداد", kind: "test", subject: "الرياضيات", section: "1/أ", status: "closed", due_at: "2026-11-05T08:00:00Z", targets: 22, submitted: 22, late: 0, to_grade: 0, created_at: "2026-11-14T09:00:00Z" },
        { id: "t9", title: "اختبار قصير: الطرح", kind: "test", subject: "الرياضيات", section: "1/د", status: "closed", due_at: "2026-11-04T08:00:00Z", targets: 21, submitted: 21, late: 0, to_grade: 0, created_at: "2026-11-13T09:00:00Z" },
        { id: "t10", title: "اختبار قصير: الضرب", kind: "test", subject: "الرياضيات", section: "2/ج", status: "closed", due_at: "2026-11-03T08:00:00Z", targets: 26, submitted: 26, late: 0, to_grade: 0, created_at: "2026-11-12T09:00:00Z" },
        { id: "t11", title: "اختبار قصير: الكسور", kind: "test", subject: "الرياضيات", section: "3/أ", status: "closed", due_at: "2026-11-02T08:00:00Z", targets: 27, submitted: 27, late: 0, to_grade: 0, created_at: "2026-11-11T09:00:00Z" },
        { id: "t12", title: "اختبار تجريبي", kind: "test", subject: "الرياضيات", section: "3/ب", status: "closed", due_at: "2026-10-29T08:00:00Z", targets: 24, submitted: 24, late: 0, to_grade: 0, created_at: "2026-11-10T09:00:00Z" },
      ],
    },
  },
  "t-account": {
    MOCKS: { my_profile: { full_name: "معلم اختبار تجريبي", national_id: null, email: null, phone: null } },
    TBL: { timetable_slots: [] },
  },
  "t-nchat": {
    MOCKS: {
      teacher_students: [
        { student_id: "st1", full_name: "سارة", section: "1/أ", subject: "الرياضيات" },
        { student_id: "st2", full_name: "خالد", section: "3/ب", subject: "الرياضيات" },
        { student_id: "st3", full_name: "ريم", section: "3/ب", subject: "الرياضيات" },
        { student_id: "st4", full_name: "يوسف", section: "3/ب", subject: "الرياضيات" },
        { student_id: "st5", full_name: "لينا", section: "2/ج", subject: "الرياضيات" },
      ],
    },
  },
};
// Harness-only: guardians per student for the t-nchat picker (family_contacts by _student).
const FAMILY_CONTACTS: Record<string, unknown> = {
  st1: [{ guardian_id: "g1", full_name: "أحمد السيد", relationship: "أب" }],
  st2: [{ guardian_id: "g2", full_name: "فيصل الحربي", relationship: "أب" }],
  st3: [{ guardian_id: "g3", full_name: "نورة العتيبي", relationship: "أم" }],
  st4: [{ guardian_id: "g4", full_name: "محمد القحطاني", relationship: "أب" }],
  st5: [{ guardian_id: "g5", full_name: "سلمى الزهراني", relationship: "أم" }],
};
let CURRENT_CASE = "";

// Harness-only: canned REST answers so data-bound screens render without a session.
const MOCKS: Record<string, unknown> = {
  my_profile: { full_name: "أحمد السيد", national_id: null, phone: "0512345678", email: null, section: null },
  family_children: [
    { student_id: "1", student: "سارة أحمد السيد", school_id: "1", grade: "الثالث", section: "أ", verified: true, can_follow: true },
    { student_id: "2", student: "يوسف أحمد السيد", school_id: "1", grade: "الخامس", section: "ب", verified: true, can_follow: true }
  ],
  edu_find: { total: 3, rows: [
    { id: "e1", person: "نورة العتيبي", course: "3/أ", title: "برنامج إثراء الرياضيات", description: "", record_date: "2026-11-24", goals: [], status: "active", priority: "normal", due_date: null, goals_done: 0, actions: "", rating: null },
    { id: "e2", person: "ماجد الحربي", course: "2/ب", title: "مشروع علمي مبتكر", description: "", record_date: "2026-11-21", goals: [], status: "review", priority: "normal", due_date: null, goals_done: 0, actions: "", rating: null },
    { id: "e3", person: "ريم القحطاني", course: "3/ج", title: "مسار القيادة الطلابية", description: "", record_date: "2026-11-17", goals: [], status: "completed", priority: "normal", due_date: null, goals_done: 0, actions: "", rating: null },
  ] },
  adm_task_list: [
    { id: "k1", title: "إعداد جدول الاختبارات النهائية", assigner_name: "قسم الرياضيات", status: "in_progress", priority: "high", due_date: "2026-12-03", progress: 65 },
    { id: "k2", title: "لجنة الأنشطة الطلابية", assigner_name: "رئيس اللجنة: أ. خالد", status: "in_progress", priority: "normal", due_date: "2026-12-01", progress: 40 },
    { id: "k3", title: "لجنة التوجيه والإرشاد", assigner_name: "عضو", status: "done", priority: "normal", due_date: "2026-11-24", progress: 100 },
    { id: "k4", title: "تقرير الأداء الفصلي للقسم", assigner_name: "وكيل الشؤون التعليمية", status: "in_progress", priority: "high", due_date: "2026-11-26", progress: 80 },
    { id: "k5", title: "لجنة اليوم الوطني", assigner_name: "عضو", status: "new", priority: "normal", due_date: "2026-12-05", progress: 0 },
  ],
  adm_duty_list: [
    { id: "d1", post: "الطابور الصباحي", date: "2026-11-29", start_time: "06:45:00", end_time: "07:00:00", status: "assigned", exec_status: "done", ack_at: "2026-11-29T03:50:00Z", rev: 1 },
    { id: "d2", post: "مناوبة الفسحة", date: "2026-12-01", start_time: "09:15:00", end_time: "09:35:00", status: "assigned", exec_status: "pending", ack_at: null, rev: 1 },
    { id: "d3", post: "مناوبة الانصراف", date: "2026-12-03", start_time: "12:45:00", end_time: "13:15:00", status: "assigned", exec_status: "pending", ack_at: null, rev: 1 },
  ],
  adm_meeting_list: [
    { id: "m1", title: "اجتماع قسم الرياضيات", mode: "virtual", starts_at: "2026-11-29T06:30:00Z", duration_min: 45, location: null, organizer_name: "أ. خالد", status: "scheduled", live_status: "live", am_organizer: false, participants: 12 },
    { id: "m2", title: "مجلس المعلمين الشهري", mode: "in_person", starts_at: "2026-11-29T09:00:00Z", duration_min: 60, location: "قاعة الاجتماعات", organizer_name: "وكيل الشؤون التعليمية", status: "scheduled", live_status: null, am_organizer: false },
    { id: "m3", title: "اجتماع الإدارة المدرسية", mode: "virtual", starts_at: "2026-11-30T08:00:00Z", duration_min: 60, location: null, organizer_name: "مدير المدرسة", status: "scheduled", live_status: null, am_organizer: false },
    { id: "m4", title: "لجنة التوجيه والإرشاد", mode: "in_person", starts_at: "2026-12-01T07:30:00Z", duration_min: 60, location: "قاعة الإرشاد", organizer_name: "رئيس اللجنة", status: "scheduled", live_status: null, am_organizer: false },
  ],
  student_homework: [
    { id: "h1", title: "حل تمارين صفحة 45", kind: "homework", subject: "الرياضيات", sub_status: "none", due_at: "2026-11-30T20:00:00Z", effective_due: "2026-11-30T20:00:00Z" },
    { id: "h2", title: "كتابة فقرة عن الأسرة", kind: "homework", subject: "اللغة العربية", sub_status: "none", due_at: "2026-12-01T20:00:00Z", effective_due: "2026-12-01T20:00:00Z" },
    { id: "h3", title: "حفظ سورة النبأ (10 آيات)", kind: "homework", subject: "التربية الإسلامية", sub_status: "none", due_at: "2026-11-25T20:00:00Z", effective_due: "2026-11-25T20:00:00Z" },
    { id: "h4", title: "بحث عن دورة الماء", kind: "homework", subject: "العلوم", sub_status: "submitted", due_at: "2026-11-26T20:00:00Z", effective_due: "2026-11-26T20:00:00Z" },
    { id: "h5", title: "قراءة قصة مصوّرة", kind: "homework", subject: "اللغة الإنجليزية", sub_status: "returned", due_at: "2026-11-24T20:00:00Z", effective_due: "2026-11-24T20:00:00Z" },
  ],
  homework_list: [
    { id: "h1", title: "حل تمارين صفحة 45", kind: "homework", subject: "الرياضيات", section: "3/أ", status: "published", due_at: "2026-11-30T20:00:00Z", targets: 28, submitted: 18, late: 2, to_grade: 6 },
    { id: "h2", title: "كتابة فقرة عن الأسرة", kind: "homework", subject: "اللغة العربية", section: "3/ب", status: "published", due_at: "2026-12-01T20:00:00Z", targets: 26, submitted: 9, late: 0, to_grade: 0 },
    { id: "h3", title: "بحث عن دورة الماء", kind: "homework", subject: "العلوم", section: "3/أ", status: "draft", due_at: null, targets: null, submitted: null, late: null, to_grade: null },
  ],
  family_child: { finance: { linked: true, balance: 4500, currency: "ر.س", note: "القسط القادم 15 ديسمبر", synced_at: "2026-11-29T05:00:00Z", payments: [{ amount: 5500, paid_at: "2026-10-01T09:00:00Z", ref: "2041" }, { amount: 5000, paid_at: "2026-09-01T09:00:00Z", ref: "1873" }], banks: [], links: [] } },
  family_attendance_range: { today: "2026-11-29", rows: [1,2,3,4,5,8,9,11,12,15,16,17,19,22,23,25,26].map((d) => ({ date: `2026-11-${String(d).padStart(2, "0")}`, status: d === 10 ? "absent" : d === 24 ? "late" : "present", note: null as string | null })).concat([{ date: "2026-11-10", status: "absent", note: "غياب بدون عذر" }, { date: "2026-11-18", status: "absent", note: "غياب بعذر مرضي" }, { date: "2026-11-24", status: "late", note: "تأخر 12 دقيقة" }]) },
  la_my_lessons: [
    { slot_id: "s1", start: "07:30:00", end: "08:15:00", period: "الأولى", subject: "رياضيات", section: "3/أ", session_id: "x", status: "approved", absent: 2, late: 1 },
    { slot_id: "s2", start: "08:20:00", end: "09:05:00", period: "الثانية", subject: "رياضيات", section: "3/ب", session_id: "y", status: "draft", absent: 0, late: 0 },
    { slot_id: "s3", start: "09:25:00", end: "10:10:00", period: "الثالثة", subject: "رياضيات", section: "2/ح", session_id: null, status: "none", absent: 0, late: 0 },
  ],
  section_rooms_list: [
    { id: "r1", title: "الرياضيات · الصف 3/أ", subjects: 1, posts: 3 }, { id: "r2", title: "العلوم · الصف 3/أ", subjects: 1, posts: 1 },
    { id: "r3", title: "اللغة العربية · الصف 3/أ", subjects: 1, posts: 0 }, { id: "r4", title: "اللغة الإنجليزية · الصف 3/أ", subjects: 1, posts: 2 } ],
  evt_family: { guardian: false, courses: [], apps: [], events: [
    { id: "e1", kind: "exhibition", title: "معرض العلوم", description: null, status: "published", location: "قاعة الأنشطة", school: "مدرسة الاختبار", student_id: null, student: null, cancel_reason: null, conditions: null, consent_required: false, consent_deadline: null, need_emergency: false, need_medical: false, sessions: [{ starts_at: "2026-11-30T07:00:00Z", ends_at: null, title: null }], consent: null },
    { id: "e2", kind: "competition", title: "مسابقة الإلقاء", description: null, status: "published", location: "المسرح المدرسي", school: "مدرسة الاختبار", student_id: null, student: null, cancel_reason: null, conditions: null, consent_required: false, consent_deadline: null, need_emergency: false, need_medical: false, sessions: [{ starts_at: "2026-12-02T08:00:00Z", ends_at: null, title: null }], consent: null },
    { id: "e3", kind: "trip", title: "رحلة متحف العلوم", description: null, status: "published", location: "الرياض", school: "مدرسة الاختبار", student_id: null, student: null, cancel_reason: null, conditions: null, consent_required: false, consent_deadline: null, need_emergency: false, need_medical: false, sessions: [{ starts_at: "2026-12-10T04:30:00Z", ends_at: null, title: null }], consent: null } ] },
  current_timetable: "tt1",
  is_course_teacher: true,
  gv_expire_due: null,
  gv_list: [],
  gv_slots: [{ day: "2026-11-29", at: "12:00:00", free: true },{ day: "2026-11-29", at: "12:30:00", free: true },{ day: "2026-11-29", at: "13:00:00", free: false },{ day: "2026-11-29", at: "13:30:00", free: true },{ day: "2026-11-29", at: "14:00:00", free: true },{ day: "2026-11-29", at: "14:30:00", free: true },{ day: "2026-11-30", at: "12:00:00", free: true },{ day: "2026-11-30", at: "12:30:00", free: true },{ day: "2026-11-30", at: "13:00:00", free: false },{ day: "2026-11-30", at: "13:30:00", free: true },{ day: "2026-11-30", at: "14:00:00", free: true },{ day: "2026-11-30", at: "14:30:00", free: true },{ day: "2026-12-01", at: "12:00:00", free: true },{ day: "2026-12-01", at: "12:30:00", free: true },{ day: "2026-12-01", at: "13:00:00", free: false },{ day: "2026-12-01", at: "13:30:00", free: true },{ day: "2026-12-01", at: "14:00:00", free: true },{ day: "2026-12-01", at: "14:30:00", free: true },{ day: "2026-12-02", at: "12:00:00", free: true },{ day: "2026-12-02", at: "12:30:00", free: true },{ day: "2026-12-02", at: "13:00:00", free: false },{ day: "2026-12-02", at: "13:30:00", free: true },{ day: "2026-12-02", at: "14:00:00", free: true },{ day: "2026-12-02", at: "14:30:00", free: true },{ day: "2026-12-03", at: "12:00:00", free: true },{ day: "2026-12-03", at: "12:30:00", free: true },{ day: "2026-12-03", at: "13:00:00", free: false },{ day: "2026-12-03", at: "13:30:00", free: true },{ day: "2026-12-03", at: "14:00:00", free: true },{ day: "2026-12-03", at: "14:30:00", free: true }],
  hw_state: { can_submit: false, reason: "guardian", effective_due: "2026-11-30T09:00:00Z", attempts: 0, max_attempts: 2 },
  la_get: { id: "x", date: "2026-11-29", status: "draft", rev: 1, can_edit: true, subject: "رياضيات", section: "3/أ", period: "الأولى", teacher: "م", approved_at: null, marks: [
    { student_id: "1", name: "سارة أحمد", status: "present", note: null }, { student_id: "2", name: "خالد المطيري", status: "present", note: null },
    { student_id: "3", name: "ريم القحطاني", status: "absent", note: null }, { student_id: "4", name: "يوسف العتيبي", status: "present", note: null },
    { student_id: "5", name: "لينا الزهراني", status: "late", note: null } ] },
};
(supabase.auth as unknown as { getUser: unknown }).getUser = async () => ({ data: { user: { id: "u1" } }, error: null });
const MOCKS_EXTRA = {
  my_conversations: [
    { id: "v1", kind: "family", title: "أحمد السيد (ولي أمر)", unread: 2, last_at: "2026-11-29T06:12:00Z", last_body: "شكراً أستاذ، سأتابع الواجب مع سارة" },
    { id: "v2", kind: "family", title: "نورة العتيبي", unread: 1, last_at: "2026-11-29T05:40:00Z", last_body: "هل يمكن تأجيل اختبار الغد؟" },
  ],
};
Object.assign(MOCKS, MOCKS_EXTRA);
const TBL: Record<string, unknown> = {
  teachers: [{ id: "t1" }],
  timetable_slots: [
    { id: "s1", day: 0, periods: { name: "الأولى", sort_order: 1, start_time: "07:00:00", end_time: "07:45:00" }, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "أ", grades: { name: "الثالث" } }, rooms: { name: "قاعة 3" } },
    { id: "s2", day: 0, periods: { name: "الثالثة", sort_order: 3, start_time: "08:50:00", end_time: "09:35:00" }, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "ب", grades: { name: "الخامس" } }, rooms: { name: "قاعة 5" } },
    { id: "s3", day: 1, periods: { name: "الثانية", sort_order: 2, start_time: "07:45:00", end_time: "08:30:00" }, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "أ", grades: { name: "الثالث" } }, rooms: { name: "قاعة 3" } },
  ],
  student_guardians: [{ student_id: "k1", can_pickup: true, verified: true, students: { full_name: "سارة أحمد" } }, { student_id: "k2", can_pickup: true, verified: true, students: { full_name: "يوسف أحمد" } }],
  authorized_pickups: [{ id: "a1", full_name: "محمد السيد", relationship: "عم" }],
  pickup_requests: [{ id: "p1", student_id: "k1", kind: "quick", status: "approved", reason: null, pickup_name: null, planned_at: null, created_at: "2026-11-29T06:20:00Z", decision_note: null, handed_at: null, students: { full_name: "سارة" } }],
  family_requests: [{ id: "r1", kind: "data_change", status: "review", body: null, response: null, rejection_reason: null, created_at: "2026-11-29T05:05:00Z", students: { full_name: "سارة" } }, { id: "r2", kind: "withdrawal", status: "accepted", body: null, response: null, rejection_reason: null, created_at: "2026-11-14T05:05:00Z", students: { full_name: "يوسف" } }, { id: "r3", kind: "other", status: "rejected", body: null, response: null, rejection_reason: null, created_at: "2026-11-08T05:05:00Z", students: { full_name: "يوسف" } }],
  grade_results: [
    { id: "g1", student_id: "1", subject_name: "الرياضيات", period_name: "الفصل الدراسي الأول", section_name: "نورة العتيبي", total: 19, max_total: 20, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null },
    { id: "g2", student_id: "1", subject_name: "اللغة العربية", period_name: "الفصل الدراسي الأول", section_name: "ريم القحطاني", total: 18, max_total: 20, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null },
    { id: "g3", student_id: "1", subject_name: "العلوم", period_name: "الفصل الدراسي الأول", section_name: "فيصل الحربي", total: 17, max_total: 20, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null },
    { id: "g4", student_id: "1", subject_name: "اللغة الإنجليزية", period_name: "الفصل الدراسي الأول", section_name: "هند الشهري", total: 16, max_total: 20, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null },
    { id: "g5", student_id: "1", subject_name: "التربية الإسلامية", period_name: "الفصل الدراسي الأول", section_name: "خالد المطيري", total: 20, max_total: 20, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null },
    { id: "g6", student_id: "1", subject_name: "الاجتماعيات", period_name: "الفصل الدراسي الأول", section_name: "سلمان الدوسري", total: 17, max_total: 20, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null },
  ],
  courses: [{ id: "c1", section_id: "se1", year_id: "y1", subjects: { name: "الرياضيات" }, sections: { name: "3/أ" } }, { id: "c3", section_id: "se3", year_id: "y1", subjects: { name: "الرياضيات" }, sections: { name: "3/ب" } }, { id: "c2", section_id: "se2", year_id: "y1", subjects: { name: "العلوم" }, sections: { name: "2/ب" } }],
};
const realFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const OV = CASE_DATA[CURRENT_CASE] ?? {};
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) {
    const fn = m[1]!;
    let body: Record<string, unknown> = {}; try { body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>; } catch { /* ignore */ }
    let v: unknown = fn === "family_contacts" ? (FAMILY_CONTACTS[String(body._student ?? "")] ?? []) : ((OV.MOCKS ?? {})[`${fn}:${String(body._student ?? "")}`] ?? (OV.MOCKS ?? {})[fn] ?? MOCKS[`${fn}:${String(body._student ?? "")}`] ?? MOCKS[fn]);
    if (fn === "homework_list" && Array.isArray(v)) v = (v as { kind?: string }[]).filter((r) => !body._kind || r.kind === body._kind);
    return Promise.resolve(new Response(JSON.stringify(v ?? null), { status: 200, headers: { "content-type": "application/json" } }));
  }
  const tb = url.match(/\/rest\/v1\/(\w+)\?/);
  if (tb) {
    const sq = url.match(/[?&]student_id=eq\.([^&]+)/);
    const keyed = sq ? ((OV.TBL ?? {})[`${tb[1]!}:${sq[1]!}`] ?? TBL[`${tb[1]!}:${sq[1]!}`]) : undefined;
    const tv = keyed ?? (OV.TBL ?? {})[tb[1]!] ?? TBL[tb[1]!];
    if (tv !== undefined) return Promise.resolve(new Response(JSON.stringify(tv), { status: 200, headers: { "content-type": "application/json" } }));
  }
  if (/\/rest\/v1\/circulars\?/.test(url)) return Promise.resolve(new Response(JSON.stringify([
    { id: "c1", title: "تعميم 24: جدول الاختبارات القصيرة", body: "تفيدكم إدارة المدرسة بأن الاختبارات القصيرة ستُقام خلال الأسبوع القادم وفق الجدول المرفق.", status: "published", created_at: "2026-11-28T08:00:00Z", published_at: "2026-11-28T08:00:00Z", version: 1, ack_required: true, circular_recipients: [{ user_id: "u1", opened_at: null, ack_required_version: 1 }], circular_acks: [] },
    { id: "c2", title: "إجازة اليوم الوطني", body: "يُعلن عن تعليق الدراسة يوم الأربعاء، ويُستأنف الدوام يوم الأحد.", status: "published", created_at: "2026-11-26T08:00:00Z", published_at: "2026-11-26T08:00:00Z", version: 1, ack_required: false, circular_recipients: [{ user_id: "u1", opened_at: null, ack_required_version: null }], circular_acks: [] },
    { id: "c3", title: "اجتماع أولياء الأمور", body: "ندعوكم لحضور لقاء أولياء الأمور يوم الخميس الساعة 5 مساءً.", status: "published", created_at: "2026-11-22T08:00:00Z", published_at: "2026-11-22T08:00:00Z", version: 1, ack_required: false, circular_recipients: [{ user_id: "u1", opened_at: "2026-11-22T09:00:00Z", ack_required_version: null }], circular_acks: [] },
    { id: "c4", title: "تحديث مواعيد الحافلات", body: "تم تعديل مواعيد خطوط النقل المدرسي اعتباراً من الأسبوع القادم.", status: "published", created_at: "2026-11-18T08:00:00Z", published_at: "2026-11-18T08:00:00Z", version: 1, ack_required: false, circular_recipients: [{ user_id: "u1", opened_at: "2026-11-18T09:00:00Z", ack_required_version: null }], circular_acks: [] } ]), { status: 200, headers: { "content-type": "application/json" } }));
  if (/\/rest\/v1\/homework\?/.test(url)) return Promise.resolve(new Response(JSON.stringify({ id: "h1", title: "حل تمارين صفحة 45", kind: "homework", status: "published", instructions: "حل التمارين من 1 إلى 8 في صفحة 45 من كتاب الطالب، مع كتابة خطوات الحل كاملة في دفتر الواجبات. يرجى مراجعة ملخص الدرس قبل البدء.", submission_types: ["file"], max_score: 10, max_attempts: 2, due_at: "2026-11-30T09:00:00Z", late_until: null, criteria: null, school_id: "s", courses: { subjects: { name: "الرياضيات" } }, sections: { name: "3/أ" } }), { status: 200, headers: { "content-type": "application/json" } }));
  if (/\/rest\/v1\/files\?/.test(url)) return Promise.resolve(new Response(JSON.stringify([{ id: "f1", name: "ملخص الدرس.pdf", storage_path: "x", size_bytes: 245760 }]), { status: 200, headers: { "content-type": "application/json" } }));
  if (/\/rest\/v1\//.test(url)) return Promise.resolve(new Response("[]", { status: 200, headers: { "content-type": "application/json" } }));
  return realFetch(input as never, init);
}) as typeof fetch;
const noop = () => undefined;
if (typeof document !== "undefined") { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar{width:0!important;height:0!important} html,body{scrollbar-width:none!important}"; document.head.appendChild(st); }
const slots = [
  { day: 0, period: "الأولى", sort: 1, start: "07:00:00", end: "07:45:00", subject: "اللغة العربية", teacher: "ريم القحطاني" },
  { day: 0, period: "الثانية", sort: 2, start: "07:45:00", end: "08:30:00", subject: "التربية الإسلامية", teacher: "فيصل الحربي" },
  { day: 0, period: "الثالثة", sort: 3, start: "08:50:00", end: "09:35:00", subject: "اللغة الإنجليزية", teacher: "هند الدوسري" },
  { day: 0, period: "الرابعة", sort: 4, start: "09:35:00", end: "10:20:00", subject: "الرياضيات", teacher: "خالد العتيبي" },
  { day: 0, period: "الخامسة", sort: 5, start: "10:25:00", end: "11:10:00", subject: "العلوم", teacher: "نورة العتيبي" },
  { day: 0, period: "السادسة", sort: 6, start: "11:15:00", end: "12:00:00", subject: "الاجتماعيات", teacher: "سعد المطيري" },
  { day: 0, period: "السابعة", sort: 7, start: "12:05:00", end: "12:50:00", subject: "الحاسب الآلي", teacher: "ماجد الشمري" },
];
const vslots = [
  { day: "2026-11-29", at: "16:00:00", free: true }, { day: "2026-11-29", at: "16:20:00", free: false }, { day: "2026-11-29", at: "16:40:00", free: true },
  { day: "2026-11-29", at: "17:00:00", free: true }, { day: "2026-11-29", at: "17:20:00", free: false }, { day: "2026-11-29", at: "17:40:00", free: true },
];
const vrows = [
  { id: "v1", rev: 1, school_id: "s", student_id: "k1", student: "سارة", guardian: "أحمد السيد", section: "3/أ", host: null, slot_date: "2026-11-29", slot_time: "16:20:00", status: "confirmed", source: "guardian", reason_cat: null, details: null, awaiting: null, conf_date: null, conf_time: null, decision_reason: null },
  { id: "v2", rev: 1, school_id: "s", student_id: "k2", student: "ماجد", guardian: "فيصل الحربي", section: "2/ب", host: null, slot_date: "2026-11-29", slot_time: "17:20:00", status: "pending", source: "guardian", reason_cat: null, details: null, awaiting: null, conf_date: null, conf_time: null, decision_reason: null },
] as never;
const mevents = [
  { id: "m1", kind: "exhibition", title: "اليوم الوطني للمملكة", status: "published", location: "الساحة الرئيسية", student: null, sessions: [{ starts_at: "2026-12-01T16:30:00Z", ends_at: null, title: null }], consent: null },
  { id: "m2", kind: "competition", title: "مسابقة القراءة الكبرى", status: "published", location: "المكتبة", student: null, sessions: [{ starts_at: "2026-12-05T13:00:00Z", ends_at: null, title: null }], consent: null },
  { id: "m3", kind: "trip", title: "دوري كرة القدم المدرسي", status: "published", location: "الملعب", student: null, sessions: [{ starts_at: "2026-12-09T07:00:00Z", ends_at: null, title: null }], consent: null },
  { id: "m4", kind: "exhibition", title: "معرض العلوم والابتكار", status: "published", location: "قاعة المعارض", student: null, sessions: [{ starts_at: "2026-12-14T07:00:00Z", ends_at: null, title: null }], consent: null },
] as never;
const bar = [
  { key: "home", label: "الرئيسية", icon: GraduationCap }, { key: "schedule", label: "جدولي", icon: CalendarDays }, { key: "comm", label: "التواصل", icon: MessageCircle },
  { key: "more", label: "الخدمات", icon: LayoutGrid }, { key: "account", label: "حسابي", icon: UserRound },
];
const BAR = { active: "#0F5145", inactive: "#7C908A", surface: "#FFFFFF" };
const TCTX = { key: "t1", role: "teacher", orgId: null, orgName: "", schoolId: "s", schoolName: "مدرسة الاختبار", departmentId: null } as never;
const TA_AUTH = { status: "signedIn", session: { user: { id: "u1" } }, fullName: "معلم اختبار تجريبي", contexts: [TCTX], active: TCTX, mustChoose: false, contextsLoading: false, contextsError: false, contextFailure: null, perms: null, switching: false, can: () => false, chooseContext: async () => undefined, reloadContexts: async () => undefined, signOut: async () => true } as never;

const todayAt = (h: number, m: number) => { const d = new Date(); d.setUTCHours(h - 3, m, 0, 0); return d.toISOString(); };
const msgs = [
  { id: "1", seq: 1, body: "السلام عليكم أستاذ أحمد، أود إبلاغكم أن سارة تفوّقت في اختبار الرياضيات اليوم.", mine: false, sender_name: "نورة", created_at: todayAt(9, 2) },
  { id: "2", seq: 2, body: "وعليكم السلام ورحمة الله. جزاك الله خيراً، سعدت جداً بهذا الخبر.", mine: true, created_at: todayAt(9, 5) },
  { id: "3", seq: 3, body: "هل يوجد اختبار قريب؟", mine: true, created_at: todayAt(9, 6) },
  { id: "4", seq: 4, body: "هذا ملخص الدرس للمراجعة في البيت.", mine: false, sender_name: "نورة", created_at: todayAt(9, 10), files: [{ id: "f", name: "ملخص الدرس.pdf", mime: "application/pdf", size_bytes: 245760 }] },
  { id: "5", seq: 5, body: "نعم، اختبار قصير يوم الأحد القادم بإذن الله.", mine: false, sender_name: "نورة", created_at: todayAt(9, 12) },
  { id: "6", seq: 6, body: "شكراً أستاذة، سأتابع الواجب مع سارة", mine: true, created_at: todayAt(9, 14) },
];
const conv = { id: "c", kind: "student", title: "نورة العتيبي", status: "active", student_name: "سارة 3/أ" } as never;
const contacts = [["مدير المدرسة", "أ. عبدالله الراشد"], ["وكيل الشؤون الطلابية", "أ. سلطان الغامدي"], ["وكيلة الشؤون التعليمية", "أ. منيرة السبيعي"], ["المرشدة الطلابية", "أ. هدى الزهراني"], ["رائدة النشاط", "أ. لمى الحربي"], ["شؤون الطالبات", "سكرتارية المدرسة"]].map(([l, n], i) => ({ user_id: "u" + i, full_name: n!, label: l! }));
const res = [["الرياضيات", 96], ["العلوم", 91], ["اللغة العربية", 94], ["اللغة الإنجليزية", 88], ["الدراسات الاجتماعية", 90], ["التربية الإسلامية", 98]].map(([n, t], i) => ({ id: "r" + i, student_id: "s", subject_name: n as string, period_name: "الفصل الأول", section_name: null, items: [], total: t as number, max_total: 100, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null }));
const attRows = [[1,"present"],[2,"present"],[3,"present"],[4,"late"],[5,"present"],[8,"present"],[9,"present"],[10,"present"],[11,"absent"],[12,"present"],[15,"present"],[16,"present"],[17,"present"],[18,"present"],[19,"present"],[22,"present"],[23,"present"],[24,"present"],[25,"late"],[26,"present"]].map(([d, s]) => ({ date: `2026-11-${String(d).padStart(2, "0")}`, status: s as string, note: s === "absent" ? "غياب بعذر مرضي" : null })) as never;
const hw = [
  { id: "a", title: "واجب: الكسور العشرية", subject: "الرياضيات", kind: "homework", sub_status: "none", due_at: "2026-11-29T20:00:00Z", effective_due: "2026-11-29T20:00:00Z" },
  { id: "b", title: "تقرير: دورة الماء", subject: "العلوم", kind: "homework", sub_status: "draft", due_at: "2026-12-01T20:00:00Z", effective_due: "2026-12-01T20:00:00Z" },
  { id: "c", title: "اختبار قصير: المفردات", subject: "اللغة الإنجليزية", kind: "test", sub_status: "none", due_at: "2026-12-07T07:30:00Z", effective_due: "2026-12-07T07:30:00Z" },
  { id: "d", title: "واجب: القراءة والفهم", subject: "اللغة العربية", kind: "homework", sub_status: "submitted", due_at: "2026-11-25T20:00:00Z", effective_due: "2026-11-25T20:00:00Z" },
] as never;
const hd = { id: "a", title: "واجب: الكسور العشرية", kind: "homework", status: "published", due_at: "2026-11-29T20:00:00Z", max_score: 10, max_attempts: 2, submission_types: ["text", "file"], instructions: "حل التمارين من 1 إلى 8 في صفحة 54 من كتاب الطالب، مع كتابة خطوات الحل كاملة. راجع ملخص الدرس قبل البدء، ويمكنك إرفاق صورة واضحة للحل.", courses: { subjects: { name: "الرياضيات" } }, sections: null, files: [{ id: "f", name: "ملخص الدرس.pdf", size_bytes: 245760 }] } as never;
const nowIso = new Date().toISOString();
const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();
const tconv = { id: "c", kind: "family", title: "أحمد السيد", student_name: "سارة", status: "active" } as never;
const tmsgs = [
  { id: "1", seq: 1, body: "السلام عليكم أستاذ، كيف مستوى سارة في الرياضيات هذا الأسبوع؟", mine: false, created_at: todayAt(9, 2) },
  { id: "2", seq: 2, body: "وعليكم السلام ورحمة الله، مستواها ممتاز، وحلّت واجب الأمس بالكامل.", mine: true, created_at: todayAt(9, 5) },
  { id: "3", seq: 3, body: "هذا ملخص الدرس للمراجعة في البيت.", mine: true, created_at: todayAt(9, 6), files: [{ id: "f1", name: "ملخص الدرس.pdf", mime: "application/pdf", size_bytes: 245760 }] },
  { id: "4", seq: 4, body: "جزاك الله خيراً. هل يوجد اختبار قريب؟", mine: false, created_at: todayAt(9, 10) },
  { id: "5", seq: 5, body: "شكراً أستاذ، سأتابع الواجب مع سارة", mine: false, created_at: todayAt(9, 12) },
  { id: "6", seq: 6, body: "نعم، اختبار قصير يوم الأحد القادم بإذن الله.", mine: true, created_at: todayAt(9, 14) },
];
const nrows = [
  { id: "1", title: "واجب جديد في الرياضيات", body: "أضاف الأستاذ واجب الوحدة الرابعة", created_at: todayAt(9, 12), read_at: null, link: null },
  { id: "2", title: "رسالة من نورة العتيبي", body: "هل يمكن تأجيل اختبار الغد؟", created_at: todayAt(8, 40), read_at: null, link: null },
  { id: "3", title: "تم تسجيل حضور سارة", body: "حضرت الحصة الأولى · رياضيات", created_at: todayAt(7, 55), read_at: null, link: null },
  { id: "4", title: "اجتماع أولياء الأمور", body: "الخميس القادم، الساعة 6:00 م", created_at: ago(27), read_at: nowIso, link: null },
  { id: "5", title: "تم اعتماد جدول الأسبوع", body: "اطلع على الجدول الجديد", created_at: ago(27), read_at: nowIso, link: null },
  { id: "6", title: "تنبيه غياب", body: "غابت سارة عن الحصة الثالثة", created_at: ago(24 * 4), read_at: nowIso, link: null },
] as never;
const dayAt = (back: number, h: number, m: number) => { const d = new Date(); d.setDate(d.getDate() - back); d.setHours(h, m, 0, 0); return d.toISOString(); };
const srows = [
  { id: "1", title: "واجب جديد في الرياضيات", body: "نشر أ. محمد الغامدي واجب «الكسور العشرية». التسليم الأحد.", created_at: dayAt(0, 9, 6), read_at: null, link: null },
  { id: "2", title: "تم نشر درجة جديدة", body: "درجة اختبار العلوم القصير: 19 من 20.", created_at: dayAt(0, 8, 40), read_at: null, link: null },
  { id: "3", title: "حصة مباشرة بعد قليل", body: "الرياضيات · الصف 3/أ تبدأ الساعة 9:00 ص.", created_at: dayAt(0, 8, 45), read_at: null, link: null },
  { id: "4", title: "إعلان من إدارة المدرسة", body: "تم اعتماد جدول الأسبوع القادم.", created_at: dayAt(1, 16, 15), read_at: nowIso, link: null },
  { id: "5", title: "تأكيد الاستلام", body: "تم استلام الطالبة من البوابة 2 الساعة 1:30 م.", created_at: dayAt(1, 13, 32), read_at: nowIso, link: null },
  { id: "6", title: "تسجيل تأخر", body: "تم تسجيل تأخر 12 دقيقة يوم الأربعاء 25 نوفمبر.", created_at: dayAt(3, 7, 12), read_at: nowIso, link: null },
  { id: "7", title: "موعد فعالية قريب", body: "معرض العلوم يوم 30 نوفمبر في قاعة الأنشطة.", created_at: dayAt(3, 10, 0), read_at: nowIso, link: null },
] as never;
const Screen: React.FC<{ name: string; dark?: boolean }> = ({ name }) => {
  const th = useTheme();
  CURRENT_CASE = name;
  FAKE_NOW = CASE_DATA[name]?.NOW ?? null;
const sctx = { key: "s", role: "principal", personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" }; const sauth = (n: React.ReactNode, perms: Record<string, boolean> | null = null, ctx: Record<string, unknown> = sctx) => <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [ctx], active: ctx, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View></AuthPreviewContext.Provider></FontSetContext.Provider>;
  { const ev = evalCase(name, sauth, noop); if (ev) return ev; }
  if (name === "s-att") return sauth(<StaffAttendance onBack={noop} />);
  if (name === "s-att-view") return sauth(<StaffAttendance onBack={noop} />, { "attendance.view": true });
  if (name === "s-pk") return sauth(<StaffPickup onBack={noop} />);
  if (name === "s-pk-nogate") return sauth(<StaffPickup onBack={noop} />, { "attendance.view": true });
  if (name.startsWith("s-vp")) { const vp = { ...sctx, role: "vice_principal", title: "وكيل المدرسة" }; const [, , tab, sec] = name.split("-"); return sauth(<StaffShell onSwitch={noop} initialTab={(tab as never) || "home"} initialSec={(sec as never) || undefined} />, null, vp); }
  if (name === "s-shell") return sauth(<StaffShell onSwitch={noop} />);
  if (name === "g-att") return <FontSetContext.Provider value={READEX}><SubChromeContext.Provider value={{ unread: true, onBell: noop }}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><StudentScope studentId="1" schoolId="1"><GuardianAttendance onBack={noop} childName="سارة · الثالث أ" kids={KIDS} kid="k1" onKid={noop} /></StudentScope></View></SubChromeContext.Provider></FontSetContext.Provider>;
  if (name === "g-fin") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><ChildFinance studentId="1" name="سارة" onBack={noop} /></View></FontSetContext.Provider>;
  if (name === "t-tt") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><View style={{ paddingTop: 10 }}><STopBar hideAvatar title="جدولي" subtitle="29 نوفمبر - 3 ديسمبر" unread onBell={noop} onAccount={noop} /></View><View style={{ flex: 1 }}><TeacherTimetable onLesson={noop} onDuties={noop} /></View><BottomBar items={bar as never} value="schedule" onChange={noop} palette={BAR} /></View></FontSetContext.Provider>;
  if (name === "t-hw") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><View style={{ flex: 1 }}><TeacherHomework onBack={noop} /></View><BottomBar items={bar as never} value="more" onChange={noop} palette={BAR} /></View></FontSetContext.Provider>;
  if (name === "t-svc") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><STopBar hideAvatar title="الخدمات" subtitle="كل ما تحتاجه في مكان واحد" unread onBell={noop} onAccount={noop} /><View style={{ flex: 1 }}><TeacherServices onSec={noop} onComm={noop} onSchedule={noop} /></View><BottomBar items={bar as never} value="more" onChange={noop} palette={BAR} /></View></FontSetContext.Provider>;
  if (name === "t-tasks") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><TeacherTasks onBack={noop} /></View></FontSetContext.Provider>;
  if (name === "t-meet") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><TeacherMeetings onBack={noop} /></View></FontSetContext.Provider>;
  if (name === "t-edu") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><EduRecords kind={"talent" as never} onBack={noop} /></View></FontSetContext.Provider>;
  if (name.startsWith("t-shell")) return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><TeacherShell onSwitch={noop} /></View></FontSetContext.Provider>;
  if (name === "otp") return <OtpStep portal="guardian" state={{ nid: "1084257390", id: "x", masked: "•••••• 4821" }} onBack={noop} onResent={noop} initialCode="471" initialLeft={42} />;
  if (name === "choose") {
    const cs = [
      { key: "a", role: "guardian", orgId: "o", orgName: "مدرسة النور الأهلية", schoolId: "s1", schoolName: "مدرسة النور الأهلية", departmentId: null },
      { key: "b", role: "student", personName: "سارة أحمد", title: "طالبة · الصف الثالث", orgId: "o", orgName: "مدرسة النور الأهلية", schoolId: "s1", schoolName: "مدرسة النور الأهلية", departmentId: null },
      { key: "c", role: "teacher", orgId: "o2", orgName: "مدرسة الأفق الدولية", schoolId: "s2", schoolName: "مدرسة الأفق الدولية", departmentId: null },
    ];
    return <AuthPreviewContext.Provider value={{ fullName: "أحمد السيد", contexts: cs, active: cs[0], chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><ChooseContextScreen onBack={noop} /></AuthPreviewContext.Provider>;
  }
  if (name === "login") return <LoginScreen />;
  if (name === "s-rooms") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><Classrooms onBack={noop} canComment grid /></View></FontSetContext.Provider>;
  if (name === "t-events") return <FontSetContext.Provider value={READEX}><EventsManage previewEvents={mevents} onBack={noop} /></FontSetContext.Provider>;
  if (name === "s-events") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><Events onBack={noop} /></View></FontSetContext.Provider>;
  if (name === "g-circ") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><SubChromeContext.Provider value={{ unread: false, onBell: noop }}><SSubPage card title="التعاميم" subtitle="إعلانات إدارة المدرسة" onBack={noop}><Circulars /></SSubPage></SubChromeContext.Provider></View></FontSetContext.Provider>;
  if (name === "g-circd") {
    const c1 = { id: "c1", title: "جدول الاختبارات القصيرة للفصل الأول", body: "السادة أولياء الأمور، السلام عليكم ورحمة الله وبركاته، تفيدكم إدارة المدرسة بأن الاختبارات القصيرة ستُقام خلال الأسبوع القادم من يوم الأحد 6 ديسمبر إلى يوم الخميس 10 ديسمبر وفق الجدول المرفق. نأمل منكم متابعة أبنائكم ومراجعة الدروس معهم، والحرص على حضورهم في الوقت المحدد. وتقبلوا خالص التحية والتقدير.", status: "published", created_at: "2026-11-28T08:00:00Z", published_at: "2026-11-28T08:00:00Z", version: 1, ack_required: true, circular_recipients: [{ user_id: "u1", opened_at: "2026-11-28T09:00:00Z", ack_required_version: 1 }], circular_acks: [{ user_id: "u1", version: 1 }] } as never;
    return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><SubChromeContext.Provider value={{ unread: false, onBell: noop }}><SSubPage card title="تعميم رقم 24" subtitle="28 نوفمبر 2026" onBack={noop}><CircularDetail c={c1} me="u1" /></SSubPage></SubChromeContext.Provider></View></FontSetContext.Provider>;
  }
  if (name === "g-account") {
    const gprofile = { full_name: "أحمد السيد", phone: "+966501234821", email: "ahmed.alsayed@example.com" } as never;
    return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: th.isDark ? th.c.background : "#F3F9F6" }}><STopBar hideAvatar title={tr("tabs.account")} subtitle={tr("gScr.48")} unread onBell={noop} onAccount={noop} accountActive /><View style={{ flex: 1 }}><SScreen><GuardianAccount name="أحمد السيد" schoolName="مدرسة الاختبار" schoolId="1" kids={KIDS} profile={gprofile} /></SScreen></View><BottomBar items={GUARDIAN_TABS as never} value="account" onChange={noop} palette={th.isDark ? undefined : GUARDIAN_BAR} /></View></FontSetContext.Provider>;
  }
  if (name === "t-tt2") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><TeacherTimetable onLesson={noop} onDuties={noop} /></View></FontSetContext.Provider>;
  if (name === "s-pickup") return <FontSetContext.Provider value={READEX}><SubChromeContext.Provider value={{ unread: true, onBell: noop }}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><View style={{ flex: 1 }}><StudentPickup onBack={noop} /></View><BottomBar items={bar as never} value="more" onChange={noop} palette={BAR} /></View></SubChromeContext.Provider></FontSetContext.Provider>;
  if (name === "g-pickup") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><GuardianPickup onBack={noop} /></View></FontSetContext.Provider>;
  if (name === "splash") return <SplashScreen />;
  if (name === "loading") return <LoadingScreen />;
  if (name === "t-nhw") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><NewHomework onBack={noop} onCreated={noop} preview={{ course_id: "c1", title: "حل تمارين الفصل الثالث", instructions: "حل التمارين من 1 إلى 12 في صفحة 64، مع كتابة خطوات الحل كاملة وإرفاق صورة واضحة من الدفتر.", due: { d: "2026-12-01", t: "23:59" }, max_score: "10", late_policy: "allow" }} /></View></FontSetContext.Provider>;
  if (name === "t-ntest") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><NewTest onBack={noop} onCreated={noop} preview={{ course_id: "c3", title: "اختبار قصير: المعادلات", instructions: "أحضروا أدوات الرياضيات. لا يسمح باستخدام الآلة الحاسبة. اكتبوا خطوات الحل في ورقة الإجابة.", from: { d: "2026-12-06", t: "08:20" }, due: { d: "2026-12-06", t: "23:59" }, duration: "30" }} previewQs={[{ ...blankQuestion(), points: 20 }]} /></View></FontSetContext.Provider>;
  if (name === "t-dut") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><TeacherDuties onBack={noop} /></View></FontSetContext.Provider>;
  if (name === "t-vis") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><TeacherVisits onBack={noop} previewSlots={vslots} previewRows={vrows} initialPick="16:40:00" /></View></FontSetContext.Provider>;
  if (name === "g-vis") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><ScrollView><Visits kids={KIDS} onBack={noop} /></ScrollView></View></FontSetContext.Provider>;
  if (name === "g-fam") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><ScrollView><FamilyRequests kids={KIDS} onBack={noop} /></ScrollView></View></FontSetContext.Provider>;
  if (name === "g-grades") return <FontSetContext.Provider value={READEX}><SubChromeContext.Provider value={{ unread: true, onBell: noop }}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><StudentScope studentId="1" schoolId="1"><GuardianGrades onBack={noop} childName="سارة" kids={KIDS} kid="k1" onKid={noop} rank="الترتيب 4 من 28" trend="+3%" heroNote="أداء مستقر مع تحسن في الرياضيات" previewEvals={[{ icon: "quiz", title: "اختبار قصير · الرياضيات", date: "الأحد 22 نوفمبر", badge: "9/10", tone: "blue" }, { icon: "heart", title: "مشاركة صفية · العلوم", date: "الخميس 19 نوفمبر", badge: "ممتاز", tone: "mint" }]} /></StudentScope></View></SubChromeContext.Provider></FontSetContext.Provider>;
  if (name === "g-eval") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><GuardianEvaluation onBack={noop} /></View></FontSetContext.Provider>;
  if (name === "s-nchat") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><NewChat role="student" onBack={noop} onCreated={noop} previewContacts={CONTACTS} /></View></FontSetContext.Provider>;
  if (name === "t-nchat") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><TeacherNewChat onBack={noop} onCreated={noop} previewPicked={["g1", "g2"]} /></View></FontSetContext.Provider>;
  if (name === "g-hw") return <FontSetContext.Provider value={READEX}><SubChromeContext.Provider value={{ unread: true, onBell: noop }}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><StudentScope studentId="1" schoolId="1"><GuardianHomework onBack={noop} childName="سارة · الثالث أ" kids={KIDS} kid="k1" onKid={noop} /></StudentScope></View></SubChromeContext.Provider></FontSetContext.Provider>;
  if (name === "g-hwd") return <FontSetContext.Provider value={READEX}><SubChromeContext.Provider value={{ unread: true, onBell: noop }}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><StudentScope studentId="1" schoolId="1"><HomeworkDetail id="h1" role="guardian" onBack={noop} childName="سارة" onMessageTeacher={noop} /></StudentScope></View></SubChromeContext.Provider></FontSetContext.Provider>;
  if (name === "g-services") { const gctx = { key: "g", role: "guardian", personName: "أحمد السيد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null }; return <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "أحمد السيد", contexts: [gctx], active: gctx, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><GuardianShell onSwitch={noop} initialTab="more" /></View></AuthPreviewContext.Provider></FontSetContext.Provider>; }
  if (name.startsWith("g-home")) { const gctx = { key: "g", role: "guardian", personName: "أحمد السيد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null }; return <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "أحمد السيد", contexts: [gctx], active: gctx, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><GuardianShell onSwitch={noop} previewName="أحمد السيد" previewSchool="مدرسة الاختبار" /></View></AuthPreviewContext.Provider></FontSetContext.Provider>; }
  if (name === "t-lessons") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><STopBar hideAvatar title="تحضير الحصص" subtitle="رصد حضور حصص اليوم" unread onBell={noop} onAccount={noop} /><View style={{ flex: 1 }}><SScreen><TodayLessons embedded onOpen={noop} /></SScreen></View><BottomBar items={bar as never} value="home" onChange={noop} palette={BAR} /></View></FontSetContext.Provider>;
  if (name === "t-att") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><LessonAttendance lesson={{ slot_id: "s1", start: "07:30:00", end: "08:15:00", period: "الأولى", subject: "رياضيات", section: "3/أ", room: "12", session_id: "x", status: "draft", present: 24, absent: 2, late: 1, total: 27 }} onBack={noop} /></View></FontSetContext.Provider>;
  if (name === "t-comm") {
    const rows = [
      { id: "1", title: "أحمد السيد (ولي أمر)", kind: "family", last_body: "شكراً أستاذ، سأتابع الواجب مع سارة", last_at: todayAt(9, 12), unread: 2 },
      { id: "2", title: "نورة العتيبي", kind: "student", last_body: "هل يمكن تأجيل اختبار الغد؟", last_at: todayAt(8, 40), unread: 1 },
      { id: "3", title: "إدارة المدرسة", kind: "group", last_body: "تم اعتماد جدول الأسبوع القادم", last_at: ago(27), unread: 0 },
      { id: "4", title: "فيصل الحربي (ولي أمر)", kind: "family", last_body: "تمام، بإذن الله سأحضر الاجتماع", last_at: ago(30), unread: 0 },
      { id: "5", title: "شعبة ٣/أ · مجموعة الصف", kind: "group", last_body: "تذكير: تسليم البحث يوم الأحد", last_at: ago(74), unread: 1 },
      { id: "6", title: "ريم القحطاني", kind: "student", last_body: "تم استلام الواجب، جزاك الله خيراً", last_at: ago(98), unread: 0 },
    ] as never;
    return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><View style={{ flex: 1 }}><ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}><TeacherComm tab="chats" onTab={noop} onOpen={noop} onNew={noop} previewRows={rows} /></ScrollView></View><BottomBar items={bar as never} value="comm" onChange={noop} palette={BAR} /></View></FontSetContext.Provider>;
  }
  if (name === "t-account") return <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={TA_AUTH}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><STopBar title="حسابي" subtitle="معلم اختبار تجريبي" unread onBell={noop} onAccount={noop} accountActive /><View style={{ flex: 1 }}><TeacherAccount onSwitch={noop} onNotifications={noop} /></View><BottomBar items={bar as never} value="account" onChange={noop} palette={BAR} /></View></AuthPreviewContext.Provider></FontSetContext.Provider>;
  if (name === "t-home") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><STopBar title="معلم اختبار تجريبي" subtitle="مدرسة الاختبار" unread onBell={noop} onAccount={noop} /><View style={{ flex: 1 }}><TeacherHome name="معلم" revision={0} onLesson={noop} onSec={noop} onAll={noop} onSchedule={noop} /></View><BottomBar items={bar as never} value="home" onChange={noop} palette={BAR} /></View></FontSetContext.Provider>;
  if (name === "account") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><STopBar title="حسابي" subtitle="سارة أحمد السيد" unread onBell={noop} onAccount={noop} accountActive /><View style={{ flex: 1 }}><StudentAccount onSwitch={noop} preview={{ profile: { full_name: "سارة أحمد السيد", national_id: null, section: "الصف 3/أ" }, attendancePct: 95, gpa: 92.4, school: "مدرسة الاختبار", subjects: 6 }} /></View><BottomBar items={bar as never} value="account" onChange={noop} palette={BAR} /></View></FontSetContext.Provider>;
  if (name === "notifs") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><SSubPage title="الإشعارات" subtitle="2 غير مقروءة" onBack={noop}><NotificationsList cards previewRows={nrows} /></SSubPage></View></FontSetContext.Provider>;
  if (name === "notifs2") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><NotificationsPage onBack={noop} previewRows={nrows} /></View></FontSetContext.Provider>;
  if (name === "notifs-empty") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><NotificationsPage onBack={noop} previewRows={[]} /></View></FontSetContext.Provider>;
  if (name === "s-notifs") return <FontSetContext.Provider value={READEX}><SubChromeContext.Provider value={{ unread: true, onBell: noop }}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><SSubPage title="الإشعارات" subtitle="3 غير مقروءة" onBack={noop}><NotificationsList cards previewRows={srows} /></SSubPage><BottomBar items={bar as never} value="more" onChange={noop} palette={BAR} /></View></SubChromeContext.Provider></FontSetContext.Provider>;
  if (name === "g-nchat1") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><NewChat role="guardian" onBack={noop} onCreated={noop} previewKids={G1KID} previewContacts={G1CONTACTS} previewTo="m3" /></View></FontSetContext.Provider>;
  if (name === "g-nchat") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><NewChat role="guardian" onBack={noop} onCreated={noop} previewKids={GKIDS} previewContacts={GCONTACTS} previewTo="t1" /></View></FontSetContext.Provider>;
  if (name === "hwd") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><SSubBar title="تفاصيل الواجب" subtitle="الرياضيات" onBack={noop} /><ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}><HeroS h={hd} /></ScrollView></View></FontSetContext.Provider>;
  if (name === "homework") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><SSubBar title="الواجبات والاختبارات" subtitle="4 مطلوبة" onBack={noop} /><ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}><HomeworkListView rows={hw} tab="all" onTab={noop} now={new Date("2026-11-28T09:00:00Z").getTime()} onOpen={noop} /></ScrollView></View></FontSetContext.Provider>;
  if (name === "attendance") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><SSubBar title="الحضور والغياب" subtitle="نوفمبر 2026" onBack={noop} /><ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}><AttendanceView ym={{ y: 2026, m: 10 }} rows={attRows} today="2026-11-28" pick={null} onPick={noop} onMove={noop} /></ScrollView></View></FontSetContext.Provider>;
  if (name === "results") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><SSubBar title="الدرجات والنتائج" subtitle="الفصل الأول · المنشورة فقط" onBack={noop} /><ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}><ResultsView rows={res} periods={["الفصل الأول", "الفصل الثاني"]} period="الفصل الأول" onPeriod={noop} /></ScrollView></View></FontSetContext.Provider>;
  if (name === "thread") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><Thread conv={tconv} onBack={noop} preview={tmsgs as never} eyebrow="ولي أمر سارة" /></View></FontSetContext.Provider>;
  if (name === "g-thread") return <FontSetContext.Provider value={READEX}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><Thread conv={conv} onBack={noop} preview={msgs as never} eyebrow="معلمة الرياضيات · سارة 3/أ" peerOnline /></View></FontSetContext.Provider>;
  if (name === "newchat") return <FontSetContext.Provider value={READEX}><NewChat role="student" onBack={noop} onCreated={noop} previewContacts={contacts} /></FontSetContext.Provider>;
  if (name === "welcome") return <WelcomeView first="أحمد" school="مدرسة النور الأهلية" roleName="ولي أمر" guardian kidNames={["سارة", "يوسف"]} onStart={noop} onSwitch={noop} />;
  if (name === "student-home")
    return (
      <FontSetContext.Provider value={READEX}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>
          <STopBar title="أهلاً، سارة" subtitle="الصف 3/أ · مدرسة الاختبار" unread onBell={noop} onAccount={noop} />
          <View style={{ flex: 1 }}>
            <StudentHomeView today={slots} nowMin={9 * 60 + 41} homeworkCount={3} schoolName="مدرسة الاختبار" dateLabel="الأحد 29 نوفمبر" onTab={noop} onOpen={noop} />
          </View>
          <BottomBar items={bar as never} value="home" onChange={noop} palette={BAR} />
        </View>
      </FontSetContext.Provider>
    );
  if (name === "schedule")
    return (
      <FontSetContext.Provider value={READEX}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>
          <STopBar title="الجدول" subtitle="الأسبوع الدراسي · 29 نوفمبر - 3 ديسمبر" unread onBell={noop} onAccount={noop} />
          <View style={{ flex: 1 }}>
            <SScreen>
              <ScheduleView week={[{ label: "الأحد", day: 29 }, { label: "الإثنين", day: 30 }, { label: "الثلاثاء", day: 1 }, { label: "الأربعاء", day: 2 }, { label: "الخميس", day: 3 }]} day={0} today={0} onDay={noop} rows={slots} now={9 * 60 + 41} />
            </SScreen>
          </View>
          <BottomBar items={bar as never} value="schedule" onChange={noop} palette={BAR} />
        </View>
      </FontSetContext.Provider>
    );
  if (name === "more")
    return (
      <FontSetContext.Provider value={READEX}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>
          <STopBar title="المزيد" subtitle="كل خدماتك في مكان واحد" unread onBell={noop} onAccount={noop} />
          <View style={{ flex: 1 }}><SScreen><MoreView q="" onQ={noop} onGo={noop} /></SScreen></View>
          <BottomBar items={bar as never} value="more" onChange={noop} palette={BAR} />
        </View>
      </FontSetContext.Provider>
    );
  if (name === "comm") {
    const rows = [
      { id: "1", title: "أ. خالد العتيبي", kind: "student", last_body: "شكرًا أستاذ، تم رفع الواجب", last_at: "2026-11-29T09:12:00+03:00", unread: 2 },
      { id: "2", title: "أ. نورة العتيبي", kind: "student", last_body: "هل يمكن تأجيل اختبار الغد؟", last_at: "2026-11-29T08:40:00+03:00", unread: 1 },
      { id: "3", title: "إدارة المدرسة", kind: "student", last_body: "تم اعتماد جدول الأسبوع القادم", last_at: new Date(Date.now() - 86400_000).toISOString(), unread: 0 },
      { id: "4", title: "أ. ريم القحطاني", kind: "student", last_body: "أحسنتِ في الإلقاء، استمري", last_at: new Date(Date.now() - 90000_000).toISOString(), unread: 0 },
      { id: "5", title: "مجموعة الصف 3/أ", kind: "group", last_body: "تذكير: تسليم البحث يوم الأحد", last_at: new Date(Date.now() - 3 * 86400_000).toISOString(), unread: 1 },
      { id: "6", title: "أ. فيصل الحربي", kind: "student", last_body: "تم استلام الواجب، جزاك الله خيرًا", last_at: new Date(Date.now() - 4 * 86400_000).toISOString(), unread: 0 },
    ] as never;
    return (
      <FontSetContext.Provider value={READEX}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>
          <View style={{ flex: 1 }}><StudentComm onOpen={noop} onNew={noop} onAccount={noop} previewRows={rows} /></View>
          <BottomBar items={bar as never} value="comm" onChange={noop} palette={BAR} />
        </View>
      </FontSetContext.Provider>
    );
  }

  if (name === "g-sched") {
    const gslots = [
      { day: 0, period: "الأولى", sort: 1, start: "07:30:00", end: "08:15:00", subject: "الرياضيات", teacher: "نورة العتيبي", room: "قاعة 3" },
      { day: 0, period: "الثانية", sort: 2, start: "08:15:00", end: "09:00:00", subject: "اللغة العربية", teacher: "ريم القحطاني", room: "قاعة 3" },
      { day: 0, period: "الثالثة", sort: 3, start: "09:00:00", end: "09:45:00", subject: "العلوم", teacher: "فيصل الحربي", room: "المعمل" },
      { day: 0, period: "الرابعة", sort: 4, start: "10:15:00", end: "11:00:00", subject: "اللغة الإنجليزية", teacher: "هند الشهري", room: "قاعة 5" },
      { day: 0, period: "الخامسة", sort: 5, start: "11:00:00", end: "11:45:00", subject: "التربية الإسلامية", teacher: "خالد المطيري", room: "قاعة 3" },
      { day: 0, period: "السادسة", sort: 6, start: "11:45:00", end: "12:30:00", subject: "الاجتماعيات", teacher: "سلمان الدوسري", room: "قاعة 2" },
    ];
    const gkids = [{ student_id: "1", student: "سارة أحمد" }, { student_id: "2", student: "يوسف أحمد" }];
    const gweek = [{ label: "الأحد", day: 29 }, { label: "الإثنين", day: 30 }, { label: "الثلاثاء", day: 1 }, { label: "الأربعاء", day: 2 }, { label: "الخميس", day: 3 }];
    return (
      <FontSetContext.Provider value={READEX}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>
          <STopBar hideAvatar title="الجدول" subtitle="الأسبوع الدراسي · 29 نوفمبر" unread onBell={noop} onAccount={noop} />
          <View style={{ flex: 1 }}>
            <GuardianScheduleView kids={gkids} selected="1" onSelect={noop} week={gweek} day={0} today={0} onDay={noop} items={planDay(gslots, 9 * 60 + 41)} />
          </View>
          <BottomBar items={GUARDIAN_TABS as never} value="kids" onChange={noop} palette={GUARDIAN_BAR} />
        </View>
      </FontSetContext.Provider>
    );
  }
  if (name === "g-comm") {
    const gnow = Date.parse("2026-11-29T09:41:00+03:00");
    const gconvs = [
      { id: "1", title: "نورة العتيبي · الرياضيات", kind: "family", last_body: "تم استلام الواجب، جزاك الله خيراً", last_at: "2026-11-29T09:12:00+03:00", unread: 2 },
      { id: "2", title: "إدارة المدرسة", kind: "direct", last_body: "تم اعتماد جدول الأسبوع القادم", last_at: "2026-11-29T08:40:00+03:00", unread: 1 },
      { id: "3", title: "فيصل الحربي · العلوم", kind: "family", last_body: "سأرسل ملخص الدرس مساءً بإذن الله", last_at: "2026-11-28T18:30:00+03:00", unread: 0 },
      { id: "4", title: "ريم القحطاني · اللغة العربية", kind: "family", last_body: "تم استلام الواجب، جزاك الله خيراً", last_at: "2026-11-25T19:00:00+03:00", unread: 0 },
    ] as never;
    const gnotifs = [
      { id: "n1", title: "تنبيه الحضور · سارة", body: "تم تسجيل حضور سارة الساعة 6:52 ص", created_at: "2026-11-29T06:52:00+03:00", read_at: "2026-11-29T07:00:00+03:00", link: null },
      { id: "n2", title: "تذكير الرسوم الدراسية", body: "موعد القسط الثالث 15 ديسمبر", created_at: "2026-11-26T08:00:00+03:00", read_at: null, link: null },
      { id: "n3", title: "تنبيه تأخر · يوسف", body: "وصل يوسف متأخراً 12 دقيقة", created_at: "2026-11-24T07:30:00+03:00", read_at: "2026-11-24T08:00:00+03:00", link: null },
    ] as never;
    return (
      <FontSetContext.Provider value={READEX}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>
          <View style={{ flex: 1 }}><SScreen><GuardianComm tab="feed" onTab={noop} onOpen={noop} onNew={noop} previewConvs={gconvs} previewNotifs={gnotifs} previewCirculars={2} nowMs={gnow} /></SScreen></View>
          <BottomBar items={GUARDIAN_TABS as never} value="comm" onChange={noop} palette={GUARDIAN_BAR} />
        </View>
      </FontSetContext.Provider>
    );
  }
  return <View />;
};

export default function Preview() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  const parts = typeof window !== "undefined" ? window.location.hash.replace("#", "").split(":") : [""];
  const name = parts[0];
  const flags = parts.slice(1);
  const inset = flags.includes("i");
  const dark = flags.includes("d");
  const en = flags.includes("en");
  setLangMemory(en ? "en" : "ar");
  return <SafeAreaProvider><ThemeProvider initialMode={dark ? "dark" : "light"}><View style={{ flex: 1, paddingTop: inset ? 38 : 0, backgroundColor: dark ? "#0B1512" : "#F3F9F6" }} {...({ dir: en ? "ltr" : "rtl" } as object)}>{ok || err ? <AuthProvider><Screen name={name} dark={dark} /></AuthProvider> : <View />}</View></ThemeProvider></SafeAreaProvider>;
}
