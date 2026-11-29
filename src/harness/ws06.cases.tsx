// Harness cases for ws/06 (التكليفات والطلبات والنماذج، المناوبات، الاجتماعات والقرارات). Committed; Preview.tsx merges these locally only.
import React from "react";
import { View } from "react-native";
import { FontSetContext, READEX } from "../theme/fontSet";
import { AuthPreviewContext } from "../hooks/useAuth";
import { StaffAdmin } from "../screens/staff/admin/StaffAdmin";
import { StaffTaskDetail } from "../screens/staff/admin/TaskDetail";
import { StaffRequestDetail } from "../screens/staff/admin/RequestDetail";
import { StaffDuties } from "../screens/staff/admin/StaffDuties";
import { StaffMeetings, StaffMeetingPage, StaffMeetingForm } from "../screens/staff/admin/StaffMeetings";

const NOW = Date.parse("2026-11-29T08:30:00+03:00");
const noop = () => undefined;

const sctx = { key: "s", role: "principal", personName: "عبدالله الراشد", orgId: "o1", orgName: "مدارس الريادة", schoolId: "s1", schoolName: "مدرسة الاختبار الأهلية", departmentId: null, title: "مدير المدرسة" };
const auth = (n: React.ReactNode, perms: Record<string, boolean> | null = null) => (
  <FontSetContext.Provider value={READEX}>
    <AuthPreviewContext.Provider value={{
      session: { user: { id: "u1" } },
      fullName: "عبدالله الراشد", contexts: [sctx], active: sctx, perms,
      chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true,
    } as never}>
      <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View>
    </AuthPreviewContext.Provider>
  </FontSetContext.Provider>
);

const TASKS = [
  { id: "t1", title: "إعداد جدول الاختبارات النهائية", status: "in_progress", priority: "high", start_date: "2026-11-26", progress: 65, overdue: false, needs_me: false, blocked: false, assignee_name: "أ. نورة العتيبي", assigner_name: "وكيل الشؤون التعليمية", department: "قسم الرياضيات", total: 4 },
  { id: "t2", title: "متابعة خطة علاجية لمادة العلوم", status: "blocked", priority: "normal", start_date: "2026-11-24", progress: 30, overdue: false, needs_me: false, blocked: true, assignee_name: "أ. فيصل الحربي", assigner_name: "مدير المدرسة", department: null, total: 4 },
  { id: "t3", title: "تقرير الأداء الفصلي للقسم", status: "awaiting_confirmation", priority: "high", start_date: "2026-11-20", progress: 100, overdue: true, needs_me: true, blocked: false, assignee_name: "أ. خالد المطيري", assigner_name: "مدير المدرسة", department: "قسم اللغة العربية", total: 4 },
  { id: "t4", title: "تنظيم رحلة معرض العلوم", status: "open", priority: "low", start_date: "2026-11-29", progress: 0, overdue: false, needs_me: false, blocked: false, assignee_name: "أ. ريم القحطاني", assigner_name: "وكيل الأنشطة", department: null, total: 4 },
];

const REQUESTS = [
  { id: "r1", form_name: "طلب إجازة اضطرارية", form_version: 2, status: "submitted", submitted_by: "أ. هند الشهري", handler: "أ. عبدالله الراشد", handling: false, submitted_at: "2026-11-29T05:10:00Z", total: 3 },
  { id: "r2", form_name: "طلب بدل تالف", form_version: 1, status: "in_progress", submitted_by: "أ. سعد المطيري", handler: "أ. عبدالله الراشد", handling: true, submitted_at: "2026-11-27T08:40:00Z", total: 3 },
  { id: "r3", form_name: "طلب صيانة قاعة", form_version: 3, status: "returned", submitted_by: "أ. نورة العتيبي", handler: "مسؤول الصيانة", handling: false, submitted_at: "2026-11-25T09:00:00Z", total: 3 },
];

const FORMS = [
  { id: "f1", name: "طلب إجازة اضطرارية", description: "للظروف الطارئة خلال يومين كحد أقصى", version: 2, status: "active", audience: ["principal", "vice_principal", "teacher"], allow_files: true, purpose: "leave", handler_user: "u1", fields: [{ key: "start", label: "تاريخ البداية", type: "date", required: true, options: [] }, { key: "reason", label: "السبب", type: "text", required: true, options: [] }] },
  { id: "f2", name: "طلب صيانة قاعة", description: null, version: 3, status: "active", audience: ["teacher", "principal"], allow_files: true, purpose: "maintenance", handler_user: "u9", fields: [{ key: "room", label: "القاعة", type: "select", required: true, options: ["قاعة 3", "قاعة 5", "المعمل"] }] },
  { id: "f3", name: "طلب بدل تالف", description: null, version: 1, status: "archived", audience: ["teacher"], allow_files: false, purpose: "general", handler_user: "u1", fields: [] },
];

const DUTIES_MINE = [
  { id: "d1", post: "الفناء الرئيسي", date: "2026-11-29", start_time: "06:45", end_time: "07:30", status: "assigned", substitute: false, exec_status: "pending", ack_at: null, open_change: null, cancel_reason: null, exec_note: null, rev: 1 },
  { id: "d2", post: "الانصراف - البوابة الشمالية", date: "2026-11-30", start_time: "13:00", end_time: "13:45", status: "assigned", substitute: false, exec_status: "pending", ack_at: "2026-11-29T05:00:00Z", open_change: null, cancel_reason: null, exec_note: null, rev: 2 },
  { id: "d3", post: "الممر الغربي", date: "2026-12-01", start_time: "09:30", end_time: "10:00", status: "assigned", substitute: true, exec_status: "done", ack_at: "2026-11-28T06:00:00Z", open_change: null, cancel_reason: null, exec_note: "تم التنفيذ دون ملاحظات", rev: 1 },
];

const ROSTER = [{ id: "ro1", school_id: "s1", week_start: "2026-11-29", status: "published", version: 3, rev: 4, effective_from: "2026-11-29", published_at: "2026-11-28T10:00:00Z", report: { method: "auto", gaps: [{ date: "2026-12-02", post: "الانصراف - البوابة الشمالية", start: "13:00", missing: 1, eligible: 5, reasons: { max_per_week: 2, exempt: 1 } }] } }];

const COVERAGE = [
  { date: "2026-11-29", post: "الفناء الرئيسي", post_id: "p1", kind: "corridor", start_time: "06:45", end_time: "07:30", required: 2, assigned: 2, names: "أ. نورة العتيبي، أ. فيصل الحربي" },
  { date: "2026-11-30", post: "الانصراف - البوابة الشمالية", post_id: "p2", kind: "gate", start_time: "13:00", end_time: "13:45", required: 2, assigned: 1, names: "أ. خالد المطيري" },
  { date: "2026-12-02", post: "الانصراف - البوابة الشمالية", post_id: "p2", kind: "gate", start_time: "13:00", end_time: "13:45", required: 2, assigned: 1, names: "أ. ريم القحطاني" },
];

const DUTY_WEEK = [
  { id: "w1", post: "الفناء الرئيسي", post_id: "p1", date: "2026-11-29", start_time: "06:45", end_time: "07:30", status: "assigned", substitute: false, exec_status: "pending", ack_at: null, rev: 1, user_id: "u2", user_name: "أ. نورة العتيبي", kind: "corridor", conflict: null, roster_status: "published" },
  { id: "w2", post: "الفناء الرئيسي", post_id: "p1", date: "2026-11-29", start_time: "06:45", end_time: "07:30", status: "assigned", substitute: false, exec_status: "pending", ack_at: null, rev: 1, user_id: "u3", user_name: "أ. فيصل الحربي", kind: "corridor", conflict: null, roster_status: "published" },
  { id: "w3", post: "الانصراف - البوابة الشمالية", post_id: "p2", date: "2026-11-30", start_time: "13:00", end_time: "13:45", status: "assigned", substitute: true, exec_status: "pending", ack_at: "2026-11-29T05:00:00Z", rev: 2, user_id: "u4", user_name: "أ. خالد المطيري", kind: "gate", conflict: "لديه اجتماع 13:15", roster_status: "published" },
];

const MEETINGS = [
  { id: "m1", title: "اجتماع التحضير للاختبارات النهائية", status: "scheduled", live_status: null, mode: "in_person", scope: "school", privacy: "normal", starts_at: "2026-12-01T09:00:00+03:00", duration_min: 45, location: "قاعة الاجتماعات", school_name: null, organizer_name: "أ. عبدالله الراشد", members: 8, my_rsvp: "accepted", am_organizer: true, total: 3 },
  { id: "m2", title: "لقاء أولياء الأمور الدوري", status: "scheduled", live_status: null, mode: "online", scope: "school", privacy: "normal", starts_at: "2026-12-03T17:30:00+03:00", duration_min: 60, location: null, school_name: null, organizer_name: "وكيل الشؤون التعليمية", members: 24, my_rsvp: null, am_organizer: false, total: 3 },
  { id: "m3", title: "مراجعة خطة الأنشطة الفصلية", status: "scheduled", live_status: "ended", mode: "in_person", scope: "school", privacy: "normal", starts_at: "2026-11-24T10:00:00+03:00", duration_min: 30, location: "مكتب الأنشطة", school_name: null, organizer_name: "أ. عبدالله الراشد", members: 6, my_rsvp: "accepted", am_organizer: true, total: 3 },
];

const MEETING_DETAIL = [{
  id: "m1", title: "اجتماع التحضير للاختبارات النهائية", purpose: "توزيع مهام التحضير والمراقبة والتصحيح", status: "scheduled", mode: "in_person", scope: "school", privacy: "normal",
  starts_at: "2026-12-01T09:00:00+03:00", duration_min: 45, location: "قاعة الاجتماعات", link: null, agenda: "١. جدول المراقبة\n٢. آلية التصحيح\n٣. موعد الرصد", needs_rsvp: true,
  minutes_writer: "u2", organizer: "u1", school_id: "s1", org_id: "o1", rev: 2, audience: { categories: ["teachers"] }, cancel_reason: null, live_status: null,
}];

const MEMBERS = [
  { meeting_id: "m1", user_id: "u1", rsvp: "accepted", attended: null, role: "organizer" },
  { meeting_id: "m1", user_id: "u2", rsvp: "accepted", attended: null, role: null },
  { meeting_id: "m1", user_id: "u3", rsvp: "declined", attended: null, role: null },
  { meeting_id: "m1", user_id: "u4", rsvp: null, attended: null, role: null },
];

const MINUTES = [{ id: "min1", meeting_id: "m1", version: 1, status: "draft", rev: 1, topics: [{ title: "جدول المراقبة", discussion: "اعتمد التوزيع الأولي مع تعديل يوم الأربعاء" }], present: ["u1", "u2"], absent: ["u3"], written_by: "u2", saved_at: "2026-12-01T09:50:00+03:00", confirmed_at: null, confirmed_by: null }];

const DECISIONS = [
  { id: "dc1", body: "اعتماد جدول المراقبة بعد تعديل يوم الأربعاء", assignee_name: "أ. نورة العتيبي", due_date: "2026-12-03", priority: "high", status: "new", overdue: false, meeting_title: "اجتماع التحضير للاختبارات النهائية", task_id: null, total: 2 },
  { id: "dc2", body: "تجهيز نموذج رصد الدرجات الموحد", assignee_name: "أ. خالد المطيري", due_date: "2026-11-28", priority: "normal", status: "new", overdue: true, meeting_title: "مراجعة خطة الأنشطة الفصلية", task_id: "t3", total: 2 },
];

const NAMES = [
  { user_id: "u1", full_name: "أ. عبدالله الراشد" },
  { user_id: "u2", full_name: "أ. نورة العتيبي" },
  { user_id: "u3", full_name: "أ. فيصل الحربي" },
  { user_id: "u4", full_name: "أ. خالد المطيري" },
  { user_id: "u5", full_name: "أ. ريم القحطاني" },
];

const vctx = { key: "v", role: "vice_principal", personName: "سالم القحطاني", orgId: "o1", orgName: "مدارس الريادة", schoolId: "s1", schoolName: "مدرسة الاختبار الأهلية", departmentId: null, title: "وكيل" };
const tctx = { key: "t", role: "teacher", personName: "نورة العتيبي", orgId: "o1", orgName: "مدارس الريادة", schoolId: "s1", schoolName: "مدرسة الاختبار الأهلية", departmentId: null, title: "معلمة" };
const tauth = (n: React.ReactNode) => (
  <FontSetContext.Provider value={READEX}>
    <AuthPreviewContext.Provider value={{
      session: { user: { id: "u9" } },
      fullName: "نورة العتيبي", contexts: [tctx], active: tctx, perms: null,
      chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true,
    } as never}>
      <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View>
    </AuthPreviewContext.Provider>
  </FontSetContext.Provider>
);

export const WS06_CASES: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {
  "w06-admin": { NOW, MOCKS: {
    adm_summary: { tasks_today: 3, tasks_overdue: 2, tasks_needs_action: 1, requests_new: 4, requests_open_mine: 2, duty_gaps_week: 1, duty_changes_open: 2, duties_today_mine: 1, meetings_upcoming_mine: 2, decisions_open_mine: 2 },
    adm_task_list: TASKS,
  } },
  "w06-admin-req": { NOW, MOCKS: {
    adm_summary: { tasks_today: 3, tasks_overdue: 2, tasks_needs_action: 1, requests_new: 4, requests_open_mine: 2, duty_gaps_week: 1, duty_changes_open: 2, duties_today_mine: 1, meetings_upcoming_mine: 2, decisions_open_mine: 2 },
    adm_request_list: REQUESTS,
  } },
  "w06-admin-forms": { NOW, MOCKS: { adm_summary: {} }, TBL: { adm_forms: FORMS } },
  "w06-task": { NOW, MOCKS: { adm_party_names: NAMES }, TBL: {
    adm_tasks: [{
      id: "t1", title: "إعداد جدول الاختبارات النهائية", description: "إعداد جدول الاختبارات النهائية لجميع الصفوف مع توزيع القاعات والمراقبين، واعتماده من وكيل الشؤون التعليمية قبل نهاية الأسبوع.", status: "in_progress", priority: "high",
      start_date: "2026-11-26", due_date: "2026-12-03", progress: 65, rev: 3, assignee: "u2", assigner: "u1", participants: ["u3"], acknowledged_at: "2026-11-26T07:00:00Z",
      proof_required: "file", needs_confirmation: true, blocked_reason: null, done_at: null,
    }],
    adm_events: [
      { id: "e1", entity: "task", entity_id: "t1", action: "created", details: null, created_at: "2026-11-26T06:30:00Z" },
      { id: "e2", entity: "task", entity_id: "t1", action: "acknowledged", details: null, created_at: "2026-11-26T07:00:00Z" },
      { id: "e3", entity: "task", entity_id: "t1", action: "progress", details: { note: "أنجزت توزيع الصفوف العليا" }, created_at: "2026-11-28T09:15:00Z" },
    ],
    files: [{ id: "fl1", name: "مسودة الجدول.pdf", storage_path: "x", size_bytes: 245760, uploaded_by: "u2", created_at: "2026-11-27T10:00:00Z", source_type: "admin", category: "task", source_id: "t1" }],
  } },
  "w06-req": { NOW, MOCKS: { adm_party_names: NAMES }, TBL: {
    adm_requests: [{
      id: "r1", form_id: "f1", form_name: "طلب إجازة اضطرارية", form_version: 2, status: "in_progress", rev: 2, submitted_by: "u5", handler_user: "u1", handler_note: null,
      answers: { start: "2026-11-30", reason: "ظرف عائلي طارئ يستدعي السفر" }, fields: FORMS[0]!.fields, updated_at: "2026-11-29T05:30:00Z",
    }],
    adm_forms: FORMS,
    adm_events: [
      { id: "e1", entity: "request", entity_id: "r1", action: "submitted", details: null, created_at: "2026-11-29T05:10:00Z" },
      { id: "e2", entity: "request", entity_id: "r1", action: "in_progress", details: null, created_at: "2026-11-29T05:30:00Z" },
    ],
    files: [],
  } },
  "w06-duties": { NOW, MOCKS: {
    adm_duty_list: DUTY_WEEK,
    adm_duty_coverage: COVERAGE,
    adm_party_names: NAMES,
  }, TBL: { adm_duty_rosters: ROSTER, adm_events: [
    { id: "e1", entity: "duty", entity_id: "ro1", action: "published", details: { note: "نشر الإصدار 3" }, created_at: "2026-11-28T10:00:00Z" },
  ] } },
  "w06-duties-mine": { NOW, MOCKS: { adm_duty_list: DUTIES_MINE } },
  "w06-duties-setup": { NOW, MOCKS: { staff_directory: NAMES.map((n) => ({ user_id: n.user_id, full_name: n.full_name, role: "teacher" })).concat([{ user_id: "u9", full_name: "أ. سعد المطيري", role: "teacher" }]) }, TBL: {
    adm_duty_settings: [{ school_id: "s1", max_per_week: 3, load_weeks: 4 }],
    adm_duty_posts: [
      { id: "p1", school_id: "s1", name: "الفناء الرئيسي", kind: "corridor", days: [0, 1, 2, 3, 4], start_time: "06:45", end_time: "07:30", required: 2, eligible_roles: ["teacher", "vice_principal"], active: true },
      { id: "p2", school_id: "s1", name: "الانصراف - البوابة الشمالية", kind: "gate", days: [0, 1, 2, 3, 4], start_time: "13:00", end_time: "13:45", required: 2, eligible_roles: ["teacher"], active: true },
    ],
    adm_duty_exempt: [{ user_id: "u9", reason: "مهمة رسمية خارج المدرسة", until: "2026-12-15" }],
  } },
  "w06-meetings": { NOW, MOCKS: { adm_meeting_list: MEETINGS } },
  "w06-decisions": { NOW, MOCKS: { adm_decision_list: DECISIONS } },
  "w06-admin-v": { NOW, MOCKS: {
    adm_summary: { tasks_today: 1, tasks_overdue: 0, tasks_needs_action: 2, requests_new: 0, requests_open_mine: 1, duties_today_mine: 1, meetings_upcoming_mine: 2, decisions_open_mine: 2 },
    adm_task_list: TASKS,
  } },
  "w06-task-v": { NOW, MOCKS: { adm_party_names: NAMES }, TBL: {
    adm_tasks: [{
      id: "t1", title: "إعداد جدول الاختبارات النهائية", description: "إعداد جدول الاختبارات النهائية لجميع الصفوف مع توزيع القاعات والمراقبين.", status: "in_progress", priority: "high",
      start_date: "2026-11-26", due_date: "2026-12-03", progress: 65, rev: 3, assignee: "u2", assigner: "u1", participants: [], acknowledged_at: "2026-11-26T07:00:00Z",
      proof_required: "file", needs_confirmation: true, blocked_reason: null, done_at: null,
    }],
    adm_events: [{ id: "e1", entity: "task", entity_id: "t1", action: "created", details: null, created_at: "2026-11-26T06:30:00Z" }],
    files: [],
  } },
  "w06-meetings-v": { NOW, MOCKS: { adm_meeting_list: MEETINGS } },
  "w06-duty-changes": { NOW, MOCKS: {
    adm_duty_change_list: [
      { id: "ch1", user_name: "أ. نورة العتيبي", post: "الفناء الرئيسي", date: "2026-11-30", kind: "excuse", status: "open", reason: "موعد طبي لا يمكن تأجيله", decision_note: null },
      { id: "ch2", user_name: "أ. فيصل الحربي", post: "الانصراف - البوابة الشمالية", date: "2026-12-01", kind: "change", status: "open", reason: "أرغب بالتبديل مع أ. خالد ليوم الأربعاء", decision_note: null },
      { id: "ch3", user_name: "أ. ريم القحطاني", post: "الممر الغربي", date: "2026-11-27", kind: "excuse", status: "accepted", reason: "ظرف عائلي", decision_note: "قُبل مع تعيين بديل" },
    ],
  } },
  "w06-duty-list": { NOW, MOCKS: {
    adm_duty_list: DUTY_WEEK.map((x) => ({ ...x, total: 3 })),
    adm_duty_load: [
      { user_id: "u2", name: "أ. نورة العتيبي", count: 4 },
      { user_id: "u3", name: "أ. فيصل الحربي", count: 3 },
      { user_id: "u4", name: "أ. خالد المطيري", count: 2 },
    ],
  }, TBL: { adm_duty_posts: [
    { id: "p1", school_id: "s1", name: "الفناء الرئيسي", kind: "corridor", days: [0, 1, 2, 3, 4], start_time: "06:45", end_time: "07:30", required: 2, eligible_roles: ["teacher", "vice_principal"], active: true },
    { id: "p2", school_id: "s1", name: "الانصراف - البوابة الشمالية", kind: "gate", days: [0, 1, 2, 3, 4], start_time: "13:00", end_time: "13:45", required: 2, eligible_roles: ["teacher"], active: true },
  ] } },
  "w06-admin-new": { NOW, MOCKS: { adm_summary: {} }, TBL: { adm_forms: FORMS.filter((f) => f.status === "active") } },
  "w06-meeting-new": { NOW, MOCKS: { staff_directory: NAMES.map((n) => ({ user_id: n.user_id, full_name: n.full_name, role: "teacher" })) } },
  "w06-meeting-draft": { NOW, MOCKS: {
    adm_party_names: NAMES,
    adm_decision_list: [],
  }, TBL: {
    adm_meetings: [{ ...MEETING_DETAIL[0], status: "draft", live_status: null }],
    adm_meeting_members: MEMBERS,
    adm_minutes: [],
    adm_events: [{ id: "e1", entity: "meeting", entity_id: "m1", action: "created", details: null, created_at: "2026-11-27T08:00:00Z" }],
    files: [],
  } },
  "w06-req-draft": { NOW, MOCKS: { adm_party_names: NAMES }, TBL: {
    adm_requests: [{
      id: "r1", form_id: "f1", form_name: "طلب إجازة اضطرارية", form_version: 2, status: "draft", rev: 1, submitted_by: "u1", handler_user: null, handler_note: null,
      answers: { start: "2026-11-30", reason: "" }, fields: FORMS[0].fields, updated_at: "2026-11-29T05:00:00Z",
    }],
    adm_forms: FORMS,
    adm_events: [{ id: "e1", entity: "request", entity_id: "r1", action: "created", details: null, created_at: "2026-11-29T05:00:00Z" }],
    files: [],
  } },
  "w06-duties-v": { NOW, MOCKS: {
    adm_duty_list: DUTY_WEEK,
    adm_duty_coverage: COVERAGE,
    adm_party_names: NAMES,
  }, TBL: { adm_duty_rosters: ROSTER, adm_events: [] } },
  "w06-meeting": { NOW, MOCKS: {
    adm_party_names: NAMES,
    adm_decision_list: DECISIONS.slice(0, 1),
  }, TBL: {
    adm_meetings: MEETING_DETAIL,
    adm_meeting_members: MEMBERS,
    adm_minutes: MINUTES,
    adm_events: [
      { id: "e1", entity: "meeting", entity_id: "m1", action: "created", details: null, created_at: "2026-11-27T08:00:00Z" },
      { id: "e2", entity: "meeting", entity_id: "m1", action: "invited", details: { note: "أرسلت الدعوة إلى 8 أعضاء" }, created_at: "2026-11-27T08:05:00Z" },
    ],
    files: [],
  } },
};

export const WS06Screen: React.FC<{ name: string }> = ({ name }) => {
  if (name === "w06-admin") return auth(<StaffAdmin onBack={noop} />);
  if (name === "w06-admin-req") return auth(<StaffAdmin onBack={noop} initialTab="requests" />);
  if (name === "w06-admin-forms") return auth(<StaffAdmin onBack={noop} initialTab="forms" />);
  if (name === "w06-task") return auth(<StaffTaskDetail id="t1" onBack={noop} />);
  if (name === "w06-req") return auth(<StaffRequestDetail id="r1" onBack={noop} />);
  if (name === "w06-duties") return auth(<StaffDuties onBack={noop} />);
  if (name === "w06-duties-mine") return auth(<StaffDuties onBack={noop} initialTab="mine" />);
  if (name === "w06-duties-setup") return auth(<StaffDuties onBack={noop} initialTab="setup" />);
  if (name === "w06-meetings") return auth(<StaffMeetings onBack={noop} />);
  if (name === "w06-decisions") return auth(<StaffMeetings onBack={noop} initialTab="decisions" />);
  if (name === "w06-meeting") return auth(<StaffMeetingPage id="m1" school="s1" onBack={noop} />);
  if (name === "w06-admin-v") return tauth(<StaffAdmin onBack={noop} />);
  if (name === "w06-task-v") return tauth(<StaffTaskDetail id="t1" onBack={noop} />);
  if (name === "w06-meetings-v") return tauth(<StaffMeetings onBack={noop} />);
  if (name === "w06-duty-changes") return auth(<StaffDuties onBack={noop} initialTab="changes" />);
  if (name === "w06-duty-list") return auth(<StaffDuties onBack={noop} initialTab="list" />);
  if (name === "w06-admin-new") return auth(<StaffAdmin onBack={noop} initialTab="new" />);
  if (name === "w06-meeting-new") return auth(<StaffMeetingForm school="s1" onCancel={noop} onDone={noop} />);
  if (name === "w06-meeting-draft") return auth(<StaffMeetingPage id="m1" school="s1" onBack={noop} />);
  if (name === "w06-req-draft") return auth(<StaffRequestDetail id="r1" onBack={noop} />);
  if (name === "w06-duties-v") return (<FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{
      session: { user: { id: "u8" } },
      fullName: "سالم القحطاني", contexts: [vctx], active: vctx, perms: { "duty_rosters.view": true, "duty_rosters.edit": false },
      chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true,
    } as never}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><StaffDuties onBack={noop} initialTab="week" /></View></AuthPreviewContext.Provider></FontSetContext.Provider>);
  return null;
};
