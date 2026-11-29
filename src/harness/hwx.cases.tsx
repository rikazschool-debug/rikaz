// HARNESS ONLY: حالات ws/03-r5 (واجبات المعلم: مرفقات، نسخ كقالب، المنضمون بعد النشر، مرفقات الملاحظات، التقارير). تُربط محليًا في Preview.tsx ولا يُعدَّل Preview في الدمج.
import React from "react";
import { View } from "react-native";
import { HomeworkDetail } from "../screens/shared/HomeworkDetail";
import { NewHomework } from "../screens/teacher/NewHomework";
import { NewTest } from "../screens/teacher/NewTest";
import { ReportBar } from "../screens/shared/HomeworkExtras";

/** يضغط (في المتصفح فقط) عناصر نصها أو aria-label لها يطابق المعطى، بالتتابع، لفتح اللوحات. */
const Tap: React.FC<{ steps: string[]; children: React.ReactNode }> = ({ steps, children }) => {
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const timers = steps.map((t, i) => setTimeout(() => {
      const byLabel = Array.from(document.querySelectorAll(`[aria-label="${t}"]`));
      const byText = Array.from(document.querySelectorAll("div")).filter((d) => d.children.length === 0 && (d.textContent ?? "").trim() === t);
      ((byLabel[0] ?? byText[0]) as HTMLElement | undefined)?.click();
    }, 2500 + i * 1500));
    return () => timers.forEach(clearTimeout);
  }, [steps]);
  return <>{children}</>;
};

const hw = (o: Record<string, unknown> = {}) => ({ id: "h1", title: "حل تمارين الفصل الثالث", kind: "homework", status: "published", instructions: "حل التمارين من 1 إلى 12 في صفحة 64، مع كتابة خطوات الحل كاملة وإرفاق صورة واضحة من الدفتر.", submission_types: ["file", "text"], max_score: 10, max_attempts: 2, due_at: "2026-12-01T20:00:00Z", late_until: null, criteria: [{ label: "الفهم", max: 5 }, { label: "الخطوات", max: 5 }], school_id: "1", grading_notes: "تقبل الحلول البديلة الصحيحة", cancel_reason: null, join_policy: "review", join_days: 3, courses: { subjects: { name: "الرياضيات" } }, sections: { name: "3/أ" }, ...o });
const files = [{ id: "f1", name: "ورقة عمل الوحدة 3.pdf", storage_path: "x/1", size_bytes: 245760 }, { id: "f2", name: "نموذج الإجابة.docx", storage_path: "x/2", size_bytes: 81920 }];
const targets = [{ student_id: "s1", removed_at: null, join_status: null, students: { full_name: "سارة أحمد" } }, { student_id: "s2", removed_at: null, join_status: "added", students: { full_name: "ماجد خالد" } }];
const TBL = {
  homework: hw(), files,
  homework_targets: targets,
  homework_submissions: [{ id: "sb1", student_id: "s1", status: "submitted", attempt_count: 1, returned_reason: null }],
  homework_attempts: [{ id: "at1", student_id: "s1", attempt_no: 1, kind: "electronic", submitted_at: "2026-11-29T08:00:00Z", is_late: false, body: "الحل في الملف المرفق", link_url: null, note: null }],
  homework_grades: [{ id: "gr1", student_id: "s1", status: "graded", score: 8, feedback: "عمل جيد", attempt_no: 1, needs_review: false, published_at: null, rev: 1, criteria_scores: [4, 4] }],
  homework_submission_files: [],
  courses: [{ id: "c1", subjects: { name: "الرياضيات" }, sections: { name: "3/أ" }, academic_years: { name: "2026-2027" } }, { id: "c2", subjects: { name: "الرياضيات" }, sections: { name: "3/ب" }, academic_years: { name: "2026-2027" } }],
};
const events = [
  { id: "e1", action: "copied", created_at: "2026-11-29T05:00:00Z", details: null },
  { id: "e2", action: "revised", created_at: "2026-11-28T09:30:00Z", details: { reason: "تصحيح رقم الصفحة" } },
  { id: "e3", action: "late_join_pending", created_at: "2026-11-28T07:00:00Z", details: null },
  { id: "e4", action: "result_published", created_at: "2026-11-27T10:00:00Z", details: null },
  { id: "e5", action: "published", created_at: "2026-11-26T08:00:00Z", details: null },
  { id: "e6", action: "created", created_at: "2026-11-26T07:00:00Z", details: null },
];
const EXAM = { questions: [{ type: "single", prompt: "ما حل المعادلة 2س + 4 = 10؟", points: 5, options: ["1", "3", "5"], correct: [1], answer: "" }, { type: "essay", prompt: "اشرح خطوات الحل.", points: 5, options: [], correct: [], answer: "نقاط التصحيح" }], can_edit: true, can_grade: false, delivery: "paper", duration_minutes: 40, forms: [{ id: "a" }, { id: "b" }] };
const MOCKS = {
  exam_get: EXAM, is_course_teacher: true,
  late_joiners: [
    { student_id: "s3", full_name: "فهد العتيبي", joined_at: "2026-11-28T07:00:00Z", join_status: "pending", due: null },
    { student_id: "s2", full_name: "ماجد خالد", joined_at: "2026-11-27T07:00:00Z", join_status: "added", due: "2026-12-03T20:00:00Z" },
    { student_id: "s4", full_name: "عمر الحربي", joined_at: "2026-11-26T07:00:00Z", join_status: "declined", due: null },
  ],
  homework_report: [
    { "الطالب": "سارة أحمد", "الواجب": "حل تمارين الفصل الثالث", "الحالة": "submitted", "الدرجة": "8.00", "من": "10.00", "النسبة %": "80.00" },
    { "الطالب": "ماجد خالد", "الواجب": "حل تمارين الفصل الثالث", "الحالة": "none", "الدرجة": null, "من": "10.00", "النسبة %": null },
  ],
};
export const HWX_DATA: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {};
const cases = ["hwx-test-preview", "hwx-test-aud", "hwx-preview", "hwx-edit-test", "hwx-log", "hwx-edit", "hwx-edit2", "hwx-detail", "hwx-manage", "hwx-copy", "hwx-joiners", "hwx-draft", "hwx-feedback", "hwx-report"];
for (const k of cases) HWX_DATA[k] = { NOW: Date.parse("2026-11-29T06:41:00.000Z"), MOCKS, TBL: k === "hwx-draft" ? { ...TBL, homework_events: events, homework: hw({ status: "draft" }) } : k.startsWith("hwx-test") || k === "hwx-edit-test" ? { ...TBL, enrollments: [{ student_id: "s1", students: { full_name: "سارة أحمد", csmart_no: "C-1001" } }, { student_id: "s2", students: { full_name: "ماجد خالد", csmart_no: "C-1002" } }, { student_id: "s5", students: { full_name: "نورة العنزي", csmart_no: "C-1003" } }], courses: [{ id: "c1", section_id: "sc1", year_id: "y1", subjects: { name: "الرياضيات" }, sections: { name: "3/أ", grade_id: "g3", grades: { name: "الصف الثالث", stage_id: "st1", stages: { name: "المتوسط" } } }, academic_years: { name: "2026-2027" }, terms: { name: "الفصل الأول" } }], homework: hw({ status: "draft", kind: "test", course_id: "c1", available_from: "2026-12-02T05:20:00Z", due_at: "2026-12-02T08:05:00Z", audience: "all", selected_students: null }) } : k.startsWith("hwx-edit") || k === "hwx-preview" ? { ...TBL, homework: hw({ status: "draft", course_id: "c1", late_policy: "until", late_until: "2026-12-03T20:00:00Z", available_from: "2026-11-30T05:00:00Z", allow_resubmit: true, audience: "all", selected_students: null, remind_hours: 24, file_max_bytes: 5242880, due_at: "2026-12-01T20:30:00Z" }) } : { ...TBL, homework_events: events } };

export function hwxCase(name: string, wrap: (n: React.ReactNode, perms?: Record<string, boolean> | null) => React.ReactElement, noop: () => void): React.ReactElement | null {
  const det = (steps: string[], expanded?: string) => wrap(<Tap steps={steps}><HomeworkDetail id="h1" role="teacher" onBack={noop} previewExpanded={expanded} /></Tap>);
  switch (name) {
    case "hwx-detail": return det([]);
    case "hwx-log": return det([], undefined);
    case "hwx-preview": return wrap(<Tap steps={["معاينة كالطالب"]}><NewHomework editId="h1" onBack={noop} onCreated={noop} /></Tap>);
    case "hwx-test-preview": return wrap(<Tap steps={["معاينة نسخة الطالب", "نموذج ب"]}><NewTest editId="h1" onBack={noop} onCreated={noop} /></Tap>);
    case "hwx-test-aud": return wrap(<Tap steps={["طلاب محددون"]}><NewTest editId="h1" onBack={noop} onCreated={noop} /></Tap>);
    case "hwx-edit-test": return wrap(<NewTest editId="h1" onBack={noop} onCreated={noop} />);
    case "hwx-edit": case "hwx-edit2": return wrap(<NewHomework editId="h1" onBack={noop} onCreated={noop} />);
    case "hwx-draft": return det(["إدارة الواجب"]);
    case "hwx-manage": case "hwx-joiners": return det(["إدارة الواجب"]);
    case "hwx-copy": return det(["إدارة الواجب", "نسخ كقالب"]);
    case "hwx-feedback": return det(["المحاولات وخيارات التصحيح"], "s1");
    case "hwx-report": return wrap(<View style={{ padding: 16 }}><Tap steps={["معاينة النطاق"]}><ReportBar course="c1" kinds={["homework", "submissions", "pending", "results"]} /></Tap></View>);
    default: return null;
  }
}
