import type { Role } from "../api/types";

/** أقسام المنصة لكل صفة إدارية، منقولة من NAV_BY_ROLE في منصة ركاز (src/lib/roles.ts). */
export type StaffKey =
  | "academic" | "teachers" | "courses" | "students" | "guardians" | "classrooms" | "homework" | "tests" | "schedule" | "attendance" | "pickup" | "station"
  | "admin" | "duties" | "meetings" | "circulars" | "comm_groups" | "comm_manage" | "family_visits" | "events" | "collaboration" | "reports" | "results"
  | "visits" | "evaluation" | "health" | "student_guidance" | "gifted_care" | "remedial_plans" | "supervision" | "admissions" | "org_docs" | "school_map" | "tags"
  | "chat_settings" | "hr_training" | "family_requests" | "my_hr";

export const STAFF_ITEM: Record<StaffKey, { label: string; hint: string; path: string }> = {
  academic: { label: "الهيكل الأكاديمي", hint: "المراحل والصفوف والشعب", path: "/app/academic" },
  teachers: { label: "الكادر التعليمي", hint: "الملفات والمتابعة", path: "/app/teachers" },
  courses: { label: "المقررات وإسنادها", hint: "المقررات والتكليفات", path: "/app/courses" },
  students: { label: "الطلاب", hint: "بحث وملفات", path: "/app/students" },
  guardians: { label: "أولياء الأمور", hint: "الارتباط والبيانات", path: "/app/guardians" },
  classrooms: { label: "الفصول الرقمية", hint: "شعب المواد والمنشورات", path: "/app/classrooms" },
  homework: { label: "مذكرة الواجبات", hint: "الواجبات والمتابعة", path: "/app/homework" },
  tests: { label: "الاختبارات", hint: "الاختبارات والنتائج", path: "/app/tests" },
  schedule: { label: "الجدول المدرسي", hint: "الجداول والبدلاء", path: "/app/schedule" },
  attendance: { label: "المواظبة والاستئذان", hint: "حضور اليوم والمراجعة", path: "/app/attendance" },
  pickup: { label: "الخروج والاستئذان", hint: "طلبات اليوم", path: "/app/pickup" },
  station: { label: "المسح والبوابة والنداء", hint: "بوابة المدرسة", path: "/app/attendance-station" },
  admin: { label: "التكليفات", hint: "المهام واللجان", path: "/app/admin" },
  duties: { label: "المناوبات", hint: "جدول المناوبة", path: "/app/admin/duties" },
  meetings: { label: "الاجتماعات", hint: "المجالس والاجتماعات", path: "/app/admin/meetings" },
  circulars: { label: "التعاميم", hint: "التعاميم والتواصل", path: "/app/circulars" },
  comm_groups: { label: "المجموعات", hint: "مجموعات التواصل", path: "/app/communication" },
  comm_manage: { label: "إدارة المجموعات", hint: "إنشاء وضبط", path: "/app/communication" },
  family_visits: { label: "الزيارات", hint: "مواعيد أولياء الأمور", path: "/app/family-visits" },
  events: { label: "الأنشطة والفعاليات", hint: "المعارض والمسابقات", path: "/app/events" },
  collaboration: { label: "المجتمع المهني والمكتبة", hint: "التعاون وتبادل الخبرات", path: "/app/collaboration" },
  reports: { label: "منشئ التقارير", hint: "مؤشرات المدرسة", path: "/app/reports" },
  results: { label: "النتائج", hint: "الدرجات والنتائج", path: "/app/results" },
  visits: { label: "الزيارات الصفية", hint: "الإشراف والمتابعة", path: "/app/visits" },
  evaluation: { label: "نظام التقييم الشامل", hint: "التقييم والمتابعة", path: "/app/evaluation" },
  health: { label: "الصحة المدرسية", hint: "الحالات الصحية", path: "/app/health" },
  student_guidance: { label: "التوجيه الطلابي", hint: "الحالات والدعم", path: "/app/student-guidance" },
  gifted_care: { label: "رعاية الموهوبين", hint: "المشاريع والابتكار", path: "/app/gifted-care" },
  remedial_plans: { label: "الخطط العلاجية", hint: "دعم التحصيل الدراسي", path: "/app/remedial-plans" },
  supervision: { label: "الإشراف التربوي", hint: "التطوير المهني", path: "/app/supervision" },
  admissions: { label: "القبول والتسجيل", hint: "طلبات القبول", path: "/app/admissions" },
  org_docs: { label: "الوثائق والعقود", hint: "الملفات الرسمية", path: "/app/org-docs" },
  school_map: { label: "الخريطة المدرسية", hint: "المباني والمرافق", path: "/app/school-map" },
  tags: { label: "الوسوم", hint: "تصنيف الطلاب", path: "/app/tags" },
  chat_settings: { label: "ضبط المحادثات", hint: "إعدادات التواصل", path: "/app/chat-settings" },
  hr_training: { label: "التدريب والتطوير", hint: "الدورات والتطوير", path: "/app/hr/training" },
  family_requests: { label: "طلبات ولي الأمر", hint: "طلبات الأسر", path: "/app/family-requests" },
  my_hr: { label: "ملفي الوظيفي", hint: "الحضور والإجازات والراتب والعقد", path: "/app/my-employment" },
};

export const STAFF_GROUPS: { title: string; keys: StaffKey[] }[] = [
  { title: "الطلاب وأولياء الأمور", keys: ["attendance", "pickup", "station", "students", "guardians", "family_visits", "family_requests", "health", "admissions", "tags"] },
  { title: "الأكاديمي", keys: ["academic", "courses", "classrooms", "homework", "tests", "schedule", "results", "student_guidance", "gifted_care", "remedial_plans"] },
  { title: "الكادر والإشراف", keys: ["teachers", "supervision", "visits", "evaluation", "hr_training", "my_hr"] },
  { title: "الإدارة والتشغيل", keys: ["admin", "duties", "meetings", "events", "org_docs", "school_map"] },
  { title: "التواصل", keys: ["circulars", "comm_groups", "comm_manage", "chat_settings", "collaboration"] },
  { title: "التقارير", keys: ["reports"] },
];

const MANAGE: StaffKey[] = ["academic", "teachers", "courses", "students", "guardians", "classrooms", "homework", "schedule", "attendance", "admin", "duties", "meetings"];
const NAV: Partial<Record<Role, StaffKey[]>> = {
  principal: [...MANAGE, "visits", "evaluation", "family_visits", "events", "collaboration", "reports", "pickup", "station", "health", "results", "circulars", "comm_groups", "comm_manage", "chat_settings", "admissions", "org_docs", "school_map", "tags"],
  vice_principal: [...MANAGE.filter((k) => k !== "attendance"), "family_visits", "events", "collaboration", "reports"],
  student_affairs: ["students", "guardians", "schedule", "attendance", "admin", "duties", "meetings", "events", "family_visits", "reports"],
  dept_head: ["teachers", "courses", "classrooms", "homework", "schedule", "admin", "duties", "meetings", "events", "family_visits"],
  supervisor: ["teachers", "courses", "classrooms", "homework", "schedule", "visits", "admin", "duties", "meetings", "events", "family_visits", "collaboration"],
  counselor: ["attendance", "admin", "duties", "meetings", "events", "family_visits"],
  nurse: ["health", "admin", "duties", "meetings", "events", "family_visits"],
  security: ["attendance", "station", "admin", "duties", "meetings", "events", "family_visits"],
};
/** إضافات المنصة حسب الدور (extra في NAV_BY_ROLE). */
function extras(r: Role): StaffKey[] {
  const e: StaffKey[] = [];
  if (["principal", "vice_principal", "teacher", "student_affairs"].includes(r)) e.push("gifted_care");
  if (["counselor"].includes(r)) e.push("student_guidance");
  if (["principal", "vice_principal", "supervisor", "dept_head"].includes(r)) e.push("supervision");
  if (["principal", "vice_principal", "supervisor"].includes(r)) e.push("remedial_plans");
  if (["principal", "vice_principal", "student_affairs", "dept_head", "supervisor", "counselor", "nurse", "security"].includes(r)) e.push("tests");
  return e;
}
/** كل الأدوار الإدارية تضم «ملفي الوظيفي». */
export function staffKeys(role: Role): StaffKey[] {
  return [...new Set<StaffKey>([...(NAV[role] ?? NAV.principal ?? []), ...extras(role), "my_hr"])];
}
/** المجموعات التي تظهر لهذه الصفة فقط (مع ترتيب المجموعة). */
export function staffGroups(role: Role) {
  const have = new Set(staffKeys(role));
  return STAFF_GROUPS.map((g) => ({ title: g.title, keys: g.keys.filter((k) => have.has(k)) })).filter((g) => g.keys.length);
}
