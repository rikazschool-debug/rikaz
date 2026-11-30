import type { Role } from "../api/types";
import { tl, lazyObj } from "../i18n/lib";

/** أقسام المنصة لكل صفة إدارية، منقولة من NAV_BY_ROLE في منصة ركاز (src/lib/roles.ts). */
export type StaffKey =
  | "academic" | "teachers" | "courses" | "students" | "guardians" | "classrooms" | "homework" | "tests" | "schedule" | "attendance" | "pickup" | "station"
  | "admin" | "duties" | "meetings" | "circulars" | "comm_groups" | "comm_manage" | "family_visits" | "events" | "collaboration" | "reports" | "results" | "grades" | "comm_hub" | "hr_leave" | "team_leave" | "hr_attendance" | "hr_payroll" | "hr_opening" | "hr_assets" | "hr_housing" | "hr_insurance" | "hr_reports" | "hr_employees" | "hr_contracts" | "hr_documents" | "hr_letters" | "hr_recruit" | "hr_performance" | "student_finance"
  | "visits" | "evaluation" | "health" | "student_guidance" | "gifted_care" | "remedial_plans" | "supervision" | "admissions" | "org_docs" | "school_map" | "tags"
  | "chat_settings" | "hr_training" | "family_requests" | "my_hr"
  | "procurement" | "finance" | "operations" | "maintenance" | "bus_maintenance" | "transport" | "hr" | "support" | "calls" | "automation";

export const STAFF_ITEM = lazyObj<Record<StaffKey, { label: string; hint: string; path: string }>>(() => ({
  academic: { label: tl("الهيكل الأكاديمي"), hint: tl("المراحل والصفوف والشعب"), path: "/app/academic" },
  teachers: { label: tl("الكادر التعليمي"), hint: tl("الملفات والمتابعة"), path: "/app/teachers" },
  courses: { label: tl("المقررات وإسنادها"), hint: tl("المقررات والتكليفات"), path: "/app/courses" },
  students: { label: tl("الطلاب"), hint: tl("بحث وملفات"), path: "/app/students" },
  guardians: { label: tl("أولياء الأمور"), hint: tl("الارتباط والبيانات"), path: "/app/guardians" },
  classrooms: { label: tl("الفصول الرقمية"), hint: tl("شعب المواد والمنشورات"), path: "/app/classrooms" },
  homework: { label: tl("مذكرة الواجبات"), hint: tl("الواجبات والمتابعة"), path: "/app/homework" },
  tests: { label: tl("الاختبارات"), hint: tl("الاختبارات والنتائج"), path: "/app/tests" },
  schedule: { label: tl("الجدول المدرسي"), hint: tl("الجداول والبدلاء"), path: "/app/schedule" },
  attendance: { label: tl("المواظبة والاستئذان"), hint: tl("حضور اليوم والمراجعة"), path: "/app/attendance" },
  pickup: { label: tl("الخروج والاستئذان"), hint: tl("طلبات اليوم"), path: "/app/pickup" },
  station: { label: tl("المسح والبوابة والنداء"), hint: tl("بوابة المدرسة"), path: "/app/attendance-station" },
  admin: { label: tl("التكليفات"), hint: tl("المهام واللجان"), path: "/app/admin" },
  duties: { label: tl("المناوبات"), hint: tl("جدول المناوبة"), path: "/app/admin/duties" },
  meetings: { label: tl("الاجتماعات"), hint: tl("المجالس والاجتماعات"), path: "/app/admin/meetings" },
  circulars: { label: tl("التعاميم"), hint: tl("التعاميم والتواصل"), path: "/app/circulars" },
  comm_groups: { label: tl("المجموعات"), hint: tl("مجموعات التواصل"), path: "/app/communication" },
  comm_manage: { label: tl("إدارة المجموعات"), hint: tl("إنشاء وضبط"), path: "/app/communication" },
  family_visits: { label: tl("الزيارات"), hint: tl("مواعيد أولياء الأمور"), path: "/app/family-visits" },
  events: { label: tl("الأنشطة والفعاليات"), hint: tl("المعارض والمسابقات"), path: "/app/events" },
  collaboration: { label: tl("المجتمع المهني والمكتبة"), hint: tl("التعاون وتبادل الخبرات"), path: "/app/collaboration" },
  reports: { label: tl("منشئ التقارير"), hint: tl("مؤشرات المدرسة"), path: "/app/reports" },
  results: { label: tl("النتائج"), hint: tl("الدرجات والنتائج"), path: "/app/results" },
  grades: { label: tl("أرشيف الدرجات الفصلية"), hint: tl("الدرجات الفصلية"), path: "/app/grades" },
  visits: { label: tl("الزيارات الصفية"), hint: tl("الإشراف والمتابعة"), path: "/app/visits" },
  evaluation: { label: tl("نظام التقييم الشامل"), hint: tl("التقييم والمتابعة"), path: "/app/evaluation" },
  health: { label: tl("الصحة المدرسية"), hint: tl("الحالات الصحية"), path: "/app/health" },
  student_guidance: { label: tl("التوجيه الطلابي"), hint: tl("الحالات والدعم"), path: "/app/student-guidance" },
  gifted_care: { label: tl("رعاية الموهوبين"), hint: tl("المشاريع والابتكار"), path: "/app/gifted-care" },
  remedial_plans: { label: tl("الخطط العلاجية"), hint: tl("دعم التحصيل الدراسي"), path: "/app/remedial-plans" },
  supervision: { label: tl("الإشراف التربوي"), hint: tl("التطوير المهني"), path: "/app/supervision" },
  admissions: { label: tl("القبول والتسجيل"), hint: tl("طلبات القبول"), path: "/app/admissions" },
  org_docs: { label: tl("الوثائق والعقود"), hint: tl("الملفات الرسمية"), path: "/app/org-docs" },
  school_map: { label: tl("الخريطة المدرسية"), hint: tl("المباني والمرافق"), path: "/app/school-map" },
  tags: { label: tl("الوسوم"), hint: tl("تصنيف الطلاب"), path: "/app/tags" },
  chat_settings: { label: tl("ضبط المحادثات"), hint: tl("إعدادات التواصل"), path: "/app/chat-settings" },
  hr_training: { label: tl("التدريب والتطوير"), hint: tl("الدورات والتطوير"), path: "/app/hr/training" },
  family_requests: { label: tl("طلبات ولي الأمر"), hint: tl("طلبات الأسر"), path: "/app/family-requests" },
  procurement: { label: tl("العهد والمشتريات"), hint: tl("الطلبات والعهد والصرف"), path: "/app/procurement" },
  finance: { label: tl("حسابات الطلاب"), hint: tl("الرسوم والمدفوعات"), path: "/app/finance" },
  operations: { label: tl("بوابة النقل والصيانة"), hint: tl("طلبات التشغيل"), path: "/app/operations" },
  maintenance: { label: tl("إدارة صيانة المباني"), hint: tl("طلبات صيانة المدارس"), path: "/app/maintenance" },
  bus_maintenance: { label: tl("تشغيل وصيانة الباصات"), hint: tl("طلبات الباصات"), path: "/app/bus-maintenance" },
  transport: { label: tl("النقل المدرسي"), hint: tl("الباصات والحركة"), path: "/app/transport" },
  hr: { label: tl("الموارد البشرية"), hint: tl("الموظفون والإجازات والمسير"), path: "/app/hr" },
  support: { label: tl("الدعم والمساعدة"), hint: tl("التذاكر"), path: "/app/support" },
  calls: { label: tl("المكالمات الهاتفية"), hint: tl("سجل المكالمات"), path: "/app/calls" },
  automation: { label: tl("مركز الأتمتة الذكية"), hint: tl("القواعد والاعتماد"), path: "/app/automation" },
  comm_hub: { label: tl("الإشعارات"), hint: tl("إشعارات موجّهة"), path: "/app/hub" },
  hr_leave: { label: tl("الإجازات والاستئذان"), hint: tl("الطلبات والقرارات"), path: "/app/hr/leave" },
  team_leave: { label: tl("إجازات فريقي"), hint: tl("طلبات من أتبعهم"), path: "/app/hr/team-leave" },
  hr_attendance: { label: tl("حضور الموظفين"), hint: tl("الحضور والتصحيح"), path: "/app/hr/attendance" },
  hr_payroll: { label: tl("الرواتب والمسير"), hint: tl("المسيرات والبنود"), path: "/app/hr/payroll" },
  hr_opening: { label: tl("الأرصدة الافتتاحية"), hint: tl("أرصدة الإجازات"), path: "/app/hr/opening" },
  hr_assets: { label: tl("العهد والأصول"), hint: tl("عهد الموظفين"), path: "/app/hr/assets" },
  hr_housing: { label: tl("السكن"), hint: tl("وحدات السكن"), path: "/app/hr/housing" },
  hr_insurance: { label: tl("التأمين"), hint: tl("وثائق التأمين"), path: "/app/hr/insurance" },
  hr_reports: { label: tl("تقارير الموارد البشرية"), hint: tl("تقارير جاهزة"), path: "/app/hr/reports" },
  hr_employees: { label: tl("الموظفون"), hint: tl("ملفات الموظفين"), path: "/app/hr/employees" },
  hr_contracts: { label: tl("العقود"), hint: tl("عقود الموظفين"), path: "/app/hr/contracts" },
  hr_documents: { label: tl("مستندات الموظفين"), hint: tl("الوثائق والتنبيهات"), path: "/app/hr/documents" },
  hr_letters: { label: tl("الخطابات"), hint: tl("خطابات الموارد البشرية"), path: "/app/hr/letters" },
  hr_recruit: { label: tl("التوظيف"), hint: tl("الوظائف والمتقدمون"), path: "/app/hr/recruit" },
  hr_performance: { label: tl("تقييم الأداء"), hint: tl("دورات التقييم"), path: "/app/hr/performance" },
  student_finance: { label: tl("الحسابات المالية للطلاب"), hint: tl("الرسوم والمدفوعات"), path: "/app/finance" },
  my_hr: { label: tl("ملفي الوظيفي"), hint: tl("الحضور والإجازات والراتب والعقد"), path: "/app/my-employment" },
}));

export const STAFF_GROUPS = lazyObj<{ title: string; keys: StaffKey[] }[]>(() => [
  { title: tl("الطلاب وأولياء الأمور"), keys: ["attendance", "pickup", "station", "students", "guardians", "family_visits", "family_requests", "health", "admissions", "tags"] },
  { title: tl("الأكاديمي"), keys: ["academic", "courses", "classrooms", "homework", "tests", "schedule", "results", "student_guidance", "gifted_care", "remedial_plans"] },
  { title: tl("الكادر والإشراف"), keys: ["teachers", "supervision", "visits", "evaluation", "hr", "hr_employees", "hr_contracts", "hr_documents", "hr_letters", "hr_recruit", "hr_performance", "hr_leave", "team_leave", "hr_attendance", "hr_payroll", "hr_opening", "hr_assets", "hr_housing", "hr_insurance", "hr_reports", "hr_training", "my_hr"] },
  { title: tl("الإدارة والتشغيل"), keys: ["admin", "duties", "meetings", "events", "org_docs", "school_map", "operations", "maintenance", "bus_maintenance", "transport"] },
  { title: tl("المالية"), keys: ["procurement", "finance", "student_finance"] },
  { title: tl("التواصل"), keys: ["comm_hub", "circulars", "comm_groups", "comm_manage", "chat_settings", "collaboration", "support", "calls", "automation"] },
  { title: tl("التقارير"), keys: ["reports"] },
]);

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
const anyOf = (p: Record<string, boolean> | null | undefined, keys: string[]) => keys.some((k) => p?.[k] === true);
export const HR_SUB: StaffKey[] = ["hr_employees", "hr_contracts", "hr_documents", "hr_letters", "hr_recruit", "hr_performance", "hr_leave", "team_leave", "hr_attendance", "hr_payroll", "hr_opening", "hr_assets", "hr_housing", "hr_insurance", "hr_reports"];
const ACADEMIC = ["academic_years", "academic_terms", "academic_stages", "academic_grades", "academic_sections", "academic_departments", "academic_subjects", "academic_scopes"];
const SCHEDULE_PERMS = ["school_schedule.view", "schedule_drafts.view", "schedule_drafts.create", "schedule_drafts.edit", "schedule_drafts.generate", "schedule_drafts.publish", "schedule_drafts.revise", "schedule_day.view", "schedule_day.edit", "schedule_rooms.view", "schedule_rooms.edit", "schedule_loads.view", "schedule_loads.edit", "schedule_availability.view", "schedule_availability.edit", "schedule_requirements.view", "schedule_requirements.edit", "schedule_sub_policy.view", "schedule_sub_policy.edit", "bt_schedule.view"];
/** الأقسام التي تضيفها صلاحيات المالك الإضافية (perm_my_school)، بنفس منطق الويب. الخادم يعيد التحقق في كل إجراء. */
export function grantKeys(p: Record<string, boolean> | null | undefined): StaffKey[] {
  const k: StaffKey[] = [];
  if (!p) return k;
  if (ACADEMIC.some((a) => anyOf(p, [`${a}.view`, `${a}.edit`]))) k.push("academic");
  if (anyOf(p, ["course_setup.view", "course_setup.create", "course_setup.edit", "course_assignments.view", "course_assignments.assign", "course_assignments.approve", "course_assignments.cancel"])) k.push("courses");
  if (anyOf(p, ["admin_tasks.view", "admin_tasks.create", "admin_tasks.manage", "admin_requests.view", "admin_requests.submit", "admin_requests.manage", "admin_forms.view", "admin_forms.edit"])) k.push("admin");
  if (anyOf(p, SCHEDULE_PERMS)) k.push("schedule");
  if (p["bt_classroom.view"]) k.push("classrooms");
  if (p["bt_homework.view"]) k.push("homework", "tests");
  for (const s of ["student_guidance", "gifted_care", "remedial_plans"] as const) if (anyOf(p, [`${s}.view`, `${s}.record`, `${s}.manage`])) k.push(s);
  if (p["bt_chat_direct.use"] || p["bt_chat_groups.use"]) k.push("comm_groups");
  if (anyOf(p, ["gate.operate", "attendance.approve", "attendance.follow", "attendance.view", "attendance.record"])) k.push("attendance");
  if (p["gate.operate"]) k.push("station");
  if (anyOf(p, ["org_docs.view"])) k.push("org_docs");
  if (anyOf(p, ["school_map.view"])) k.push("school_map");
  if (anyOf(p, ["health.view", "health.record", "health.manage"])) k.push("health");
  if (anyOf(p, ["people.view"])) k.push("tags");
  if (p["student_finance.view"]) k.push("student_finance");
  if (anyOf(p, ["notices.view", "notices.send"])) k.push("comm_hub");
  if (["view", "replies", "autoreply", "media"].some((a) => p[`chat_settings.${a}`])) k.push("chat_settings");
  if (p["groups.create"]) k.push("comm_manage");
  if (Object.entries(p).some(([key, v]) => key.startsWith("ev_") && v)) k.push("evaluation");
  if (Object.entries(p).some(([key, v]) => key.startsWith("hr_") && v)) k.push("hr_training", ...HR_SUB);
  if (Object.entries(p).some(([key, v]) => key.startsWith("evt_") && v)) k.push("events");
  if (anyOf(p, ["people_family.view", "people_family.edit"])) k.push("students", "guardians");
  return k;
}
/** أدوات الدور التي أوقفها المالك لهذا الشخص (bt_*=false). */
const BT_OFF: [string, StaffKey[]][] = [["bt_schedule.view", ["schedule"]], ["bt_classroom.view", ["classrooms"]], ["bt_homework.view", ["homework", "tests"]]];
/** قائمة الأقسام = قائمة الدور + إضافات صلاحيات المالك − ما أوقفه المالك. كل الأدوار الإدارية تضم «ملفي الوظيفي». */
export function staffKeys(role: Role, perms?: Record<string, boolean> | null): StaffKey[] {
  const granted = grantKeys(perms);
  let out = [...new Set<StaffKey>([...(NAV[role] ?? NAV.principal ?? []), ...extras(role), ...granted, "my_hr"])];
  for (const [perm, ks] of BT_OFF) if (perms && perms[perm] === false) out = out.filter((k) => !ks.includes(k) || granted.includes(k));
  return out;
}
/** تجميع مفاتيح معيّنة في مجموعات العرض بالترتيب. */
export function groupKeys(keys: StaffKey[]) {
  const have = new Set(keys);
  const hasSub = HR_SUB.some((k) => have.has(k));
  if (hasSub) have.add("hr");
  HR_SUB.forEach((k) => have.delete(k)); // فروع الموارد البشرية تظهر داخل صفحة «الموارد البشرية» فقط
  return STAFF_GROUPS.map((g) => ({ title: g.title, keys: g.keys.filter((k) => have.has(k)) })).filter((g) => g.keys.length);
}
/** كل مفاتيح الدور بعد التوسعة (يشمل فروع الموارد البشرية لصفحة التجميع). */
export function hubKeys(keys: StaffKey[]): StaffKey[] {
  const out = new Set(keys);
  if (out.has("hr")) HR_SUB.forEach((k) => out.add(k));
  return [...out];
}
/** المجموعات التي تظهر لهذه الصفة فقط (مع ترتيب المجموعة). */
export function staffGroups(role: Role, perms?: Record<string, boolean> | null) {
  return groupKeys(staffKeys(role, perms));
}
