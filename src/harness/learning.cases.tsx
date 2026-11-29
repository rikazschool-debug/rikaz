import React from "react";
import { View } from "react-native";
import { AuthPreviewContext } from "../hooks/useAuth";
import { FontSetContext, READEX } from "../theme/fontSet";
import { Room, StaffClassrooms } from "../screens/staff/learning/StaffClassrooms";
import { HwDetail, StaffHomework, StaffTests } from "../screens/staff/learning/StaffHomework";

/** حالات harness للفصول والواجبات والاختبارات (ws/15). تُدمج في Preview محليا من المُدمِج؛ لا تعدّل Preview.tsx. الاسم = hash الصفحة. */
const noop = () => undefined;
const wrap = (role: string, perms: Record<string, boolean> | null, node: React.ReactNode) => {
  const c = { key: "s", role, personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
  return (
    <FontSetContext.Provider value={READEX}>
      <AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [c], active: c, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{node}</View>
      </AuthPreviewContext.Provider>
    </FontSetContext.Provider>
  );
};
const NOW = Date.parse("2026-11-29T06:00:00Z");
const subjects = [
  { classroom_id: "k1", course_id: "c1", subject: "الرياضيات", can_post: false, teachers: ["محمد الغامدي"] },
  { classroom_id: "k2", course_id: "c2", subject: "العلوم", can_post: true, teachers: ["سلمان الدوسري", "ريم القحطاني"] },
];
const room = (view: string) => ({ id: "r1", title: "الثالث المتوسط / أ", school_id: "1", view, subjects, students: ["أحمد خالد العتيبي", "فهد عبدالله الزهراني", "ماجد سعد القحطاني"], guardians: view === "staff" ? [{ name: "خالد العتيبي", child: "أحمد خالد العتيبي", relationship: "father", verified: true, account: true }, { name: "هند الزهراني", child: "فهد عبدالله الزهراني", relationship: "mother", verified: false, account: false }] : null, class_group: "g1" });
const hw = (id: string, title: string, kind: string, status: string, extra: Record<string, unknown> = {}) => ({ id, title, kind, status, due_at: "2026-12-02T08:00:00Z", subject: "الرياضيات", section: "الثالث / أ", submitted: 18, targets: 28, late: 3, to_grade: 5, max_score: 20, published_results: 10, unpublished: 4, total: 23, ...extra });
const list = [hw("h1", "تمارين الفصل الثالث", "homework", "published"), hw("h2", "مشروع المجسمات", "homework", "closed", { late: 0, to_grade: 0 }), hw("h3", "اختبار قصير: المعادلات", "test", "published", { max_score: 30 }), hw("h4", "واجب ملغى", "homework", "cancelled", { submitted: 0, to_grade: 0, late: 0, published_results: 0 })];
const stu = (id: string, n: string) => ({ id: `t-${id}`, homework_id: "h1", student_id: id, removed_at: null, students: { full_name: n, user_id: `u${id}`, csmart_no: "1" } });
const base = {
  MOCKS: { section_rooms_list: [{ id: "r1", title: "الثالث المتوسط / أ", stage: "المتوسط", grade: "الثالث المتوسط", section: "أ", year: "1448", subjects: 6, teachers: 5, students: 28, posts: 14, mine: false }, { id: "r2", title: "الثالث المتوسط / ب", stage: "المتوسط", grade: "الثالث المتوسط", section: "ب", year: "1448", subjects: 0, teachers: 0, students: 26, posts: 0, mine: false }], section_room_get: room("staff"), is_course_teacher: false,
    homework_list: list.slice(0, 2).map((x) => x), homework_people: [{ author_name: "محمد الغامدي", author_is_current: true, current_teachers: ["محمد الغامدي"] }],
    exam_get: { questions: [{ type: "mcq", prompt: "ما حل المعادلة 2س + 4 = 10؟", points: 5, options: ["1", "3", "5"], correct: [1] }, { type: "mcq", prompt: "ناتج 7 × 8", points: 5, options: ["54", "56"], correct: [1] }], can_edit: false, can_grade: false, delivery: "online", duration_minutes: 30, forms: [] } },
  TBL: {
    classroom_posts: [{ id: "p1", title: "تذكير بالاختبار", body: "الاختبار يوم الأحد القادم في الحصة الثانية.", pinned: true, status: "published", created_at: "2026-11-28T05:00:00Z", school_id: "1", comments_enabled: true, audience: "students_guardians", author_user_id: "x" }, { id: "p2", title: "ملخص الدرس", body: "مرفق ملخص الفصل الثالث.", pinned: false, status: "draft", created_at: "2026-11-27T05:00:00Z", school_id: "1", comments_enabled: false, audience: "students", author_user_id: "x" }],
    files: [{ id: "f1", name: "ملخص.pdf", storage_path: "a/b", source_id: "p1", source_type: "post", size_bytes: 20480 }],
    post_comments: [{ id: "cm1", body: "شكرًا أستاذ", created_at: "2026-11-28T06:00:00Z", author_user_id: "y" }],
    courses: [{ id: "c1", subjects: { name: "الرياضيات" }, sections: { name: "أ" } }, { id: "c2", subjects: { name: "العلوم" }, sections: { name: "ب" } }],
    homework: [{ id: "h1", title: "تمارين الفصل الثالث", kind: "homework", status: "published", due_at: "2026-12-02T08:00:00Z", publish_at: "2026-11-26T05:00:00Z", late_policy: "allow", submission_types: ["text", "file"], instructions: "حل التمارين من 1 إلى 10 في الصفحة 45 وأرفق صورة الحل.", criteria: "الدقة والترتيب (10) والتحقق من الحل (10).", max_score: 20, course_id: "c1", courses: { subjects: { name: "الرياضيات" } }, sections: { name: "أ", grades: { name: "الثالث المتوسط", stages: { name: "المتوسط" } } }, link: null, cancel_reason: null }],
    homework_targets: [stu("s1", "أحمد خالد العتيبي"), stu("s2", "فهد عبدالله الزهراني"), stu("s3", "ماجد سعد القحطاني")],
    homework_submissions: [{ id: "sb1", homework_id: "h1", student_id: "s1", status: "submitted", attempt_count: 1 }, { id: "sb2", homework_id: "h1", student_id: "s2", status: "returned", attempt_count: 1 }],
    homework_attempts: [{ id: "a1", homework_id: "h1", student_id: "s1", attempt_no: 1, submitted_at: "2026-12-02T09:00:00Z", is_late: true, body: "تم حل جميع التمارين", link: null }],
    homework_grades: [{ id: "g1", homework_id: "h1", student_id: "s1", status: "published", score: 18, feedback: "عمل ممتاز", needs_review: false }],
    homework_submission_files: [], homework_events: [{ id: "e1", homework_id: "h1", action: "published", created_at: "2026-11-26T05:00:00Z", details: null }, { id: "e2", homework_id: "h1", action: "extended_all", created_at: "2026-11-30T05:00:00Z", details: { reason: "ظرف عام" } }],
  },
};
const testsBase = { ...base, MOCKS: { ...base.MOCKS, homework_list: [list[2]] } };
const PERMS_BLOCK = { "bt_classroom.view": false, "bt_homework.view": false };
const mk = (b: typeof base, render: () => React.ReactNode) => ({ NOW, ...b, render });

export const LEARNING_CASES: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown>; render: () => React.ReactNode }> = {
  "ln-cls": mk(base, () => wrap("principal", null, <StaffClassrooms onBack={noop} />)),
  "ln-room": mk(base, () => wrap("principal", null, <Room id="r1" onBack={noop} />)),
  "ln-room-guardians": mk(base, () => wrap("principal", null, <Room id="r1" onBack={noop} initialTab="guardians" />)),
  "ln-room-teacher": mk({ ...base, MOCKS: { ...base.MOCKS, section_room_get: room("teacher"), is_course_teacher: true } }, () => wrap("principal", null, <Room id="r1" onBack={noop} />)),
  "ln-hw": mk(base, () => wrap("principal", null, <StaffHomework onBack={noop} />)),
  "ln-tests": mk(testsBase, () => wrap("principal", null, <StaffTests onBack={noop} />)),
  "ln-hw-detail": mk(base, () => wrap("principal", null, <HwDetail id="h1" onBack={noop} />)),
  "ln-test-detail": mk({ ...base, TBL: { ...base.TBL, homework: [{ ...base.TBL.homework[0], kind: "test", title: "اختبار قصير: المعادلات" }] } }, () => wrap("principal", null, <HwDetail id="h1" onBack={noop} />)),
  "ln-hw-blocked": mk(base, () => wrap("principal", PERMS_BLOCK, <StaffHomework onBack={noop} />)),
  "ln-cls-blocked": mk(base, () => wrap("principal", PERMS_BLOCK, <StaffClassrooms onBack={noop} />)),
};
