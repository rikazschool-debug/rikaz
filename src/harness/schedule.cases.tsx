import React from "react";
import { View } from "react-native";
import { AuthPreviewContext } from "../hooks/useAuth";
import { FontSetContext, READEX } from "../theme/fontSet";
import { GenerateSheet } from "../screens/staff/schedule/GenerateSheet";
import { StaffSchedule } from "../screens/staff/schedule/StaffSchedule";

/** حالات harness للجدول المدرسي (ws/04). تُدمج في Preview محليا من المُدمِج؛ لا تعدّل Preview.tsx. الاسم = hash الصفحة. */
const noop = () => undefined;
const ctx = (role: string, extra: Record<string, unknown> = {}) => ({ key: "s", role, personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة", ...extra });
const wrap = (role: string, perms: Record<string, boolean> | null, node: React.ReactNode, extra: Record<string, unknown> = {}) => {
  const c = ctx(role, extra);
  return (
    <FontSetContext.Provider value={READEX}>
      <AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [c], active: c, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{node}</View>
      </AuthPreviewContext.Provider>
    </FontSetContext.Provider>
  );
};
const P = (id: string, name: string, sort: number, s: string, e: string, kind = "lesson") => ({ id, name, sort_order: sort, start_time: `${s}:00`, end_time: `${e}:00`, kind, days: null, school_id: "1" });
const periods = [P("p1", "الحصة الأولى", 1, "07:00", "07:45"), P("p2", "الحصة الثانية", 2, "07:50", "08:35"), P("pb", "الفسحة", 3, "08:35", "08:55", "break"), P("p3", "الحصة الثالثة", 4, "08:55", "09:40")];
const sl = (id: string, day: number, p: string, pn: string, so: number, s: string, e: string, subj: string, sec: string, t: string, tid: string, pinned = false, room: string | null = null) => ({
  id, timetable_id: "tt1", day, period_id: p, course_id: `c-${id}`, section_id: `se-${sec}`, teacher_id: tid, room_id: room ? "r1" : null, pinned,
  periods: { name: pn, sort_order: so, start_time: `${s}:00`, end_time: `${e}:00` }, courses: { subjects: { name: subj, department_id: "d1" } }, sections: { name: sec, grades: { name: "الثالث" } }, teachers: { full_name: t, department_id: "d1" }, rooms: room ? { name: room } : null,
});
const slots = [
  sl("a1", 0, "p1", "الحصة الأولى", 1, "07:00", "07:45", "الرياضيات", "أ", "محمد الغامدي", "t1", true),
  sl("a2", 0, "p1", "الحصة الأولى", 1, "07:00", "07:45", "العلوم", "ب", "سلمان الدوسري", "t2", false, "معمل العلوم"),
  sl("a3", 0, "p2", "الحصة الثانية", 2, "07:50", "08:35", "اللغة العربية", "أ", "ريم القحطاني", "t3"),
  sl("a4", 0, "p3", "الحصة الثالثة", 4, "08:55", "09:40", "الرياضيات", "ب", "محمد الغامدي", "t1"),
];
const tts = [
  { id: "tt1", name: "الجدول الأساسي", kind: "basic", status: "published", version: 3, is_active: true, activated_at: "2026-09-01T00:00:00Z", effective_from: "2026-09-01", year_id: "y1", school_id: "1", created_at: "2026-08-01T00:00:00Z" },
  { id: "tt2", name: "الجدول الأساسي", kind: "basic", status: "draft", version: null, is_active: false, year_id: "y1", school_id: "1", based_on: "tt1", created_at: "2026-11-20T00:00:00Z" },
];
const base = {
  TBL: {
    school_day_settings: [{ school_id: "1", study_days: [0, 1, 2, 3, 4], subs_in_daily: true }], periods, rooms: [{ id: "r1", name: "معمل العلوم", kind: "معمل", capacity: 24, is_active: true }, { id: "r2", name: "قاعة الحاسب", kind: "حاسب", capacity: 30, is_active: false }],
    timetables: tts, timetable_slots: slots, substitutions: [{ id: "s1", slot_id: "a1", date: "2026-11-29", status: "active", substitute_teacher_id: "t3", teachers: { full_name: "ريم القحطاني" }, reason: null }],
    teacher_absences: [{ id: "ab1", note: "ظرف طارئ", teacher_id: "t1", teachers: { full_name: "محمد الغامدي" } }],
    teachers: [{ id: "t1", full_name: "محمد الغامدي" }, { id: "t2", full_name: "سلمان الدوسري" }, { id: "t3", full_name: "ريم القحطاني" }],
    academic_years: [{ id: "y1", name: "1448", is_current: true, start_date: "2026-08-20" }], terms: [{ id: "tm1", name: "الفصل الأول", year_id: "y1", start_date: "2026-08-20" }], departments: [{ id: "d1", name: "الرياضيات" }],
    supervisor_teachers: [{ teacher_id: "t1" }, { teacher_id: "t3" }],
    courses: [
      { id: "c1", term_id: null, weekly_periods: 5, daily_max: 2, needs_double: false, room_kind: null, day_prefs: [0, 2], subjects: { name: "الرياضيات" }, sections: { name: "أ", grades: { name: "الثالث" } }, teacher_assignments: [{ teacher_id: "t1", status: "approved", start_date: null, end_date: null, teachers: { full_name: "محمد الغامدي", status: "active" } }] },
      { id: "c2", term_id: null, weekly_periods: 4, daily_max: null, needs_double: true, room_kind: "معمل", day_prefs: null, subjects: { name: "العلوم" }, sections: { name: "ب", grades: { name: "الثالث" } }, teacher_assignments: [] },
    ],
    teacher_loads: [{ id: "l1", teacher_id: "t1", year_id: "y1", term_id: null, weekly_max: 18, daily_max: 5 }],
    teacher_unavailability: [{ id: "u1", day: 1, kind: "last2", hard: true, valid_from: null, valid_to: null, reason: "ظرف صحي", teacher_id: "t1", teachers: { full_name: "محمد الغامدي" }, periods: null }],
    teacher_assignments: [{ teacher_id: "t1", course_id: "c1", teachers: { full_name: "محمد الغامدي" }, courses: { year_id: "y1", section_id: "se-أ", subjects: { name: "الرياضيات" }, sections: { name: "أ", grades: { name: "الثالث" } } } }],
  },
  MOCKS: {
    current_timetable: "tt1", schedule_teacher_names: [], schedule_slot_subjects: [],
    affected_slots: [{ slot_id: "a1", period_name: "الحصة الأولى", start_time: "07:00:00", subject: "الرياضيات", section: "أ", substitute_name: "ريم القحطاني" }, { slot_id: "a4", period_name: "الحصة الثالثة", start_time: "08:55:00", subject: "الرياضيات", section: "ب", substitute_name: null }],
    available_substitutes: [{ teacher_id: "t2", full_name: "سلمان الدوسري", same_department: true }],
    tt_validate: [{ slot_id: "a2", message: "المعلم سلمان الدوسري غير متاح في هذه الحصة" }],
    workspace_teacher_options: [{ id: "t1", full_name: "محمد الغامدي", status: "active", department_id: "d1" }, { id: "t2", full_name: "سلمان الدوسري", status: "active", department_id: "d1" }],
    workspace_teacher_accounts: [{ id: "t1", has_account: true }, { id: "t2", has_account: false }],
  },
};
const FULL = Object.fromEntries(["schedule_drafts.view", "schedule_drafts.create", "schedule_drafts.edit", "schedule_drafts.generate", "schedule_drafts.publish", "schedule_drafts.revise", ...["day", "rooms", "loads", "availability", "requirements", "sub_policy"].flatMap((k) => [`schedule_${k}.view`, `schedule_${k}.edit`])].map((k) => [k, true]));
const VIEWSET = Object.fromEntries(["day", "rooms", "loads", "availability", "requirements", "sub_policy"].map((k) => [`schedule_${k}.view`, true]));
const page = (role: string, perms: Record<string, boolean> | null, extra: Record<string, unknown> = {}, initialTab?: "timetable" | "subs" | "settings") => () => wrap(role, perms, <StaffSchedule onBack={noop} {...(initialTab ? { initialTab } : {})} />, extra);

export const SCHEDULE_CASES: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown>; render: () => React.ReactNode }> = {
  "sch-mgr": { NOW: Date.parse("2026-11-29T06:00:00Z"), ...base, render: page("principal", FULL) },
  "sch-subs": { NOW: Date.parse("2026-11-29T06:00:00Z"), ...base, render: page("principal", FULL, {}, "subs") },
  "sch-settings": { NOW: Date.parse("2026-11-29T06:00:00Z"), ...base, render: page("principal", FULL, {}, "settings") },
  "sch-gen": { NOW: Date.parse("2026-11-29T06:00:00Z"), ...base, render: () => wrap("principal", FULL, <GenerateSheet tt={{ id: "tt1" }} open onClose={noop} onApplied={noop} />) },
  "sch-viewer": { NOW: Date.parse("2026-11-29T06:00:00Z"), ...base, render: page("supervisor", { "school_schedule.view": true }) },
  "sch-viewer-vice": { NOW: Date.parse("2026-11-29T06:00:00Z"), ...base, TBL: { ...base.TBL, vice_scopes: [{ id: "v1" }] }, render: page("vice_principal", {}) },
  "sch-settings-view": { NOW: Date.parse("2026-11-29T06:00:00Z"), ...base, render: page("dept_head", VIEWSET, { departmentId: "d1" }) },
};
