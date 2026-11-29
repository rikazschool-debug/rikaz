/** حالات المعاينة لـ ws/03 (أكاديمي، مقررات، نتائج، أرشيف الدرجات). تُدمج في Preview.tsx محليًا فقط (انظر README التسليم). */
import React from "react";
import { View } from "react-native";
import { AuthPreviewContext } from "../hooks/useAuth";
import { FontSetContext, READEX } from "../theme/fontSet";
import { StaffAcademic } from "../screens/staff/academic/StaffAcademic";
import { StaffCourses } from "../screens/staff/academic/StaffCourses";
import { StaffResults } from "../screens/staff/academic/StaffResults";
import { StaffGrades } from "../screens/staff/academic/StaffGrades";

const noop = () => undefined;
/** يضغط (في المتصفح فقط) أول عنصر نصّه المعطى بعد التحميل، لتصوير الأوراق السفلية. */
const Tap: React.FC<{ text: string | string[]; children: React.ReactNode }> = ({ text, children }) => {
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const steps = Array.isArray(text) ? text : [text];
    const timers = steps.map((t, i) => setTimeout(() => {
      const hits = Array.from(document.querySelectorAll("div")).filter((d) => d.children.length === 0 && (d.textContent ?? "").trim() === t);
      (hits[hits.length > 1 && i > 0 ? hits.length - 1 : 0] as HTMLElement | undefined)?.click();
    }, 2500 + i * 1800));
    return () => timers.forEach(clearTimeout);
  }, [text]);
  return <>{children}</>;
};
const mk = (role: string, perms: Record<string, boolean> | null, n: React.ReactNode) => {
  const c = { key: "s", role, personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "إدارة" };
  return <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [c], active: c, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View></AuthPreviewContext.Provider></FontSetContext.Provider>;
};
const sections = [
  { id: "se1", name: "أ", year_id: "y1", capacity: 30, available: true, grades: { name: "الثالث", stage_id: "st1" }, academic_years: { name: "2026-2027" }, enrollments: [{ count: 24 }] },
  { id: "se2", name: "ب", year_id: "y1", capacity: 30, available: true, grades: { name: "الثالث", stage_id: "st1" }, academic_years: { name: "2026-2027" }, enrollments: [{ count: 27 }] },
  { id: "se3", name: "أ", year_id: "y1", capacity: 28, available: false, grades: { name: "الخامس", stage_id: "st1" }, academic_years: { name: "2026-2027" }, enrollments: [{ count: 0 }] },
];
const subjects = [
  { id: "sb1", name: "الرياضيات", code: "MATH", department_id: "d1", departments: { name: "العلوم والرياضيات" } },
  { id: "sb2", name: "اللغة العربية", code: "ARB", department_id: "d2", departments: { name: "اللغات" } },
];
const courses = [
  { id: "c1", section_id: "se1", year_id: "y1", subject_id: "sb1", weekly_periods: 5, academic_years: { name: "2026-2027" }, subjects: { name: "الرياضيات", department_id: "d1" }, sections: { name: "أ", grades: { name: "الثالث" } }, teacher_assignments: [{ status: "approved", teachers: { full_name: "نورة العتيبي" } }] },
  { id: "c2", section_id: "se2", year_id: "y1", subject_id: "sb2", weekly_periods: 6, academic_years: { name: "2026-2027" }, subjects: { name: "اللغة العربية", department_id: "d2" }, sections: { name: "ب", grades: { name: "الثالث" } }, teacher_assignments: [] },
];
const assignments = [
  { id: "a1", status: "pending", start_date: "2026-12-01", end_date: null, created_at: "2026-11-28T08:00:00Z", teachers: { full_name: "نورة العتيبي" }, courses: { subjects: { name: "الرياضيات", department_id: "d1" }, sections: { name: "أ", grades: { name: "الثالث" } } } },
  { id: "a2", status: "approved", start_date: "2026-09-01", end_date: null, created_at: "2026-08-20T08:00:00Z", teachers: { full_name: "ريم القحطاني" }, courses: { subjects: { name: "اللغة العربية", department_id: "d2" }, sections: { name: "ب", grades: { name: "الثالث" } } } },
];
const TBL = {
  sections, subjects, courses, teacher_assignments: assignments,
  stages: [{ id: "st1", name: "الابتدائية", sort_order: 1, available: true }],
  grades: [{ id: "g1", name: "الثالث", sort_order: 3, available: true, stage_id: "st1", stages: { name: "الابتدائية" } }, { id: "g2", name: "الخامس", sort_order: 5, available: true, stage_id: "st1", stages: { name: "الابتدائية" } }],
  departments: [{ id: "d1", name: "العلوم والرياضيات" }, { id: "d2", name: "اللغات" }],
  academic_years: [{ id: "y1", name: "2026-2027", is_current: true }],
  grade_results: [
    { id: "r1", student_id: "1", student_name: "سارة أحمد", section_name: "الثالث / أ", subject_name: "الرياضيات", period_name: "الفصل الدراسي الأول", items: [{ name: "اختبار", score: 18, max: 20 }], total: 19, max_total: 20, complete: true, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null },
    { id: "r2", student_id: "1", student_name: "سارة أحمد", section_name: "الثالث / أ", subject_name: "العلوم", period_name: "الفصل الدراسي الأول", items: [], total: 17, max_total: 20, complete: true, version: 1, published_at: "2026-11-20T06:00:00Z", note: null, change_note: null },
  ],
  grade_periods: [{ id: "p1", name: "الفصل الدراسي الأول", status: "open", entry_start: "2026-11-01", entry_end: "2026-12-10", submit_by: "2026-12-12", review_by: "2026-12-14", approve_by: "2026-12-16", publish_by: "2026-12-18", status_reason: null }],
  grade_plans: [{ id: "pl1", name: "خطة الفصل", version: 1, status: "approved", scope: "school", total: 100, decimals: 1, absent_policy: "incomplete", exempt_policy: "redistribute", effective_from: "2026-09-01", academic_years: { name: "2026-2027" }, terms: { name: "الفصل الأول" }, grades: null, subjects: null, grade_plan_items: [{ id: "i1", name: "اختبار قصير", max_score: 20, weight: 30, source: "manual", sort_order: 1 }, { id: "i2", name: "الواجبات", max_score: 10, weight: 70, source: "homework", sort_order: 2 }] }],
};
const MOCKS = {
  workspace_teacher_options: [{ id: "t1", full_name: "نورة العتيبي" }, { id: "t2", full_name: "ريم القحطاني" }],
  org_year_list: [{ id: "y1", name: "2026-2027", start_date: "2026-08-23", end_date: "2027-06-24", is_current: true, available: true, terms: [{ name: "الفصل الأول", start_date: "2026-08-23", end_date: "2026-12-31" }, { name: "الفصل الثاني", start_date: "2027-01-10", end_date: "2027-06-24" }] }],
  staff_scope_list: [{ user_id: "u1", full_name: "خالد المطيري", role: "vice_principal", kind: "departments", departments: ["d1"], teachers: [] }],
  gb_overview: [{ course_id: "c1", gradebook_id: "gb1", course_label: "الرياضيات — الثالث/أ", teacher_name: "نورة العتيبي", status: "submitted", students: 24, filled: 40, missing: 8, cells: 48, computed: 20, average: 16.4, pending_corrections: 1, drift: 0, dept_missing: false }, { course_id: "c2", gradebook_id: null, course_label: "اللغة العربية — الثالث/ب", teacher_name: "ريم القحطاني", status: "not_started", students: 27, filled: 0, missing: 54, cells: 54, computed: 0, average: null, pending_corrections: 0, drift: 0, dept_missing: true }],
  gb_corrections_report: [{ id: "k1", student_name: "ماجد خالد", course_label: "الرياضيات — الثالث/أ", item_name: "اختبار قصير", old_status: "score", old_score: 12, new_status: "score", new_score: 15, reason: "خطأ في الجمع", evidence: null, decision_note: null, status: "pending" }],
  gb_sheet: { gradebook: { id: "gb1", status: "submitted", course_label: "الرياضيات — الثالث/أ", revision: 3, reviewed_revision: null, approved_revision: null, last_saved_at: "2026-11-28T08:00:00Z", last_saved_by_name: "نورة العتيبي", dept_missing: false, return_reason: null }, plan: { name: "خطة الفصل", version: 1, total: 100 }, period: { name: "الفصل الدراسي الأول", entry_start: "2026-11-01", entry_end: "2026-12-10" }, items: [{ id: "i1", name: "اختبار قصير", max_score: 20, weight: 30 }, { id: "i2", name: "الواجبات", max_score: 10, weight: 70 }], students: [{ id: "s1", name: "سارة أحمد", active: true, total: 92, note: "أداء ممتاز" }, { id: "s2", name: "ماجد خالد", active: true, total: null, note: null }], entries: [{ student_id: "s1", item_id: "i1", status: "score", score: 19 }, { student_id: "s1", item_id: "i2", status: "score", score: 9 }, { student_id: "s2", item_id: "i1", status: "score", score: 12 }], events: [{ action: "submitted", by: "نورة العتيبي", at: "2026-11-28T08:00:00Z", details: { revision: 3 } }], exceptions: [], drift: [] },
};
export const ACADEMIC_DATA: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {};
export const ACADEMIC_CASES: Record<string, () => React.ReactNode> = {
  "ac-vice": () => mk("vice_principal", {}, <StaffAcademic onBack={noop} />),
  "ac-principal": () => mk("principal", {}, <StaffAcademic onBack={noop} />),
  "ac-grants": () => mk("principal", { "academic_subjects.edit": true, "academic_departments.edit": true, "academic_scopes.edit": true }, <StaffAcademic onBack={noop} />),
  "ac-subjects": () => mk("supervisor", { "academic_subjects.edit": true, "academic_departments.view": true }, <StaffAcademic onBack={noop} />),
  "ac-scopes": () => mk("supervisor", { "academic_scopes.edit": true }, <StaffAcademic onBack={noop} />),
  "ac-structure": () => mk("principal", { "academic_stages.view": true }, <StaffAcademic onBack={noop} />),
  "ac-vice-add": () => mk("vice_principal", {}, <Tap text="إضافة"><StaffAcademic onBack={noop} /></Tap>),
  "ac-vice-edit": () => mk("vice_principal", {}, <Tap text="تعديل"><StaffAcademic onBack={noop} /></Tap>),
  "co-assign": () => mk("principal", { "course_setup.view": true, "course_setup.create": true, "course_setup.edit": true, "course_assignments.view": true, "course_assignments.assign": true, "course_assignments.approve": true, "course_assignments.cancel": true }, <Tap text="تكليف"><StaffCourses onBack={noop} /></Tap>),
  "co-add": () => mk("principal", { "course_setup.view": true, "course_setup.create": true, "course_setup.edit": true, "course_assignments.view": true }, <Tap text="إضافة مقرر"><StaffCourses onBack={noop} /></Tap>),
  "gr-sheet": () => mk("principal", {}, <Tap text="فتح"><StaffGrades onBack={noop} /></Tap>),
  "ac-pick": () => mk("vice_principal", {}, <Tap text={["إضافة", "اختر"]}><StaffAcademic onBack={noop} /></Tap>),
  "co-date": () => mk("principal", { "course_setup.view": true, "course_assignments.view": true, "course_assignments.assign": true }, <Tap text={["تكليف", "29 نوفمبر 2026"]}><StaffCourses onBack={noop} /></Tap>),
  "co-edit": () => mk("principal", { "course_setup.view": true, "course_setup.create": true, "course_setup.edit": true, "course_assignments.view": true, "course_assignments.assign": true, "course_assignments.approve": true, "course_assignments.cancel": true }, <StaffCourses onBack={noop} />),
  "co-view": () => mk("principal", { "course_setup.view": true, "course_assignments.view": true }, <StaffCourses onBack={noop} />),
  "res": () => mk("principal", {}, <StaffResults onBack={noop} />),
  "gr": () => mk("principal", {}, <StaffGrades onBack={noop} />),
};
for (const k of Object.keys(ACADEMIC_CASES)) ACADEMIC_DATA[k] = { MOCKS, TBL };
