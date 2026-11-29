// HARNESS ONLY: حالات ws/08 (التقييم، الزيارات الصفية، الإشراف، التقارير). تُربط محليًا في Preview.tsx ولا يُعدَّل Preview في الـ commit.
import React from "react";
import { StaffEvaluation } from "../screens/staff/eval/StaffEvaluation";
import { StaffVisits } from "../screens/staff/eval/StaffVisits";
import { StaffSupervision } from "../screens/staff/eval/StaffSupervision";
import { StaffReports } from "../screens/staff/eval/StaffReports";

const spec = { teacher: true, create: ["supervisor", "principal"], sections: [
  { title: "بيانات الزيارة", fields: [{ key: "d", label: "تاريخ الزيارة", type: "date", required: true }, { key: "kind", label: "نوع الزيارة", type: "select", options: ["مجدولة", "مفاجئة"], required: true }] },
  { title: "الملاحظة", fields: [{ key: "ind", label: "مؤشرات التدريس", type: "indicators", required: true, evidence: "required", levels: ["بارز", "ممارس", "ناشئ"], items: [{ code: "a", label: "يوضح أهداف الدرس", look_for: "عرض الهدف وربطه بالتقويم" }, { code: "b", label: "يدير الوقت", look_for: "" }] }, { key: "txt", label: "ملاحظات عامة", type: "textarea", private: true }] },
] };
const src = { type: "internal", note: "نموذج داخلي" };
const form = (o: Record<string, unknown>) => ({ id: "f1", org_id: "o", school_id: null, key: "class_obs", version: 2, title: "ملاحظة صفية", purpose: "توثيق زيارة صفية بمؤشرات وصفية", kind: "observation", source: src, spec, roles: { create: "المشرف", approve: "المدير" }, acceptance: "اكتمال الحقول الإلزامية", outputs: "سجل معتمد", status: "published", rev: 1, creator: "منى الأحمد", publisher: "عبدالله الراشد", published_at: "2026-11-01T08:00:00Z", return_reason: null, can_edit: false, can_publish: false, created_by: "u", is_template: false, ...o });
const rec = (id: string, status: string, o: Record<string, unknown> = {}) => ({ id, school_id: "1", school: "مدرسة الاختبار", form_key: "class_obs", form_version: 2, title: "ملاحظة صفية", author: "منى الأحمد", author_id: "u1", handler: null, teacher: "نورة العتيبي", teacher_id: "t1", status, needs_reason: null, submitted_at: "2026-11-28T08:00:00Z", approved_at: null, approver: null, teacher_ack_at: null, teacher_comment: null, teacher_comment_at: null, rev: 1, updated_at: "2026-11-28T09:00:00Z", can_work: false, can_approve: false, can_reopen: false, is_teacher: false, needs_handover: false, assignment_id: "a1", ...o });
const sc = (o: Record<string, unknown>) => ({ id: "1", name: "مدرسة الاختبار", principal: true, can_assign: true, supervisor: false, teacher: false, dept_head: false, approver: true, ...o });
const meFull = { owner: false, forms_admin: true, schools: [sc({})], live: [], now: "2026-11-29T08:00:00Z" };
const meView = { owner: false, forms_admin: false, schools: [sc({ principal: false, can_assign: false, supervisor: false, teacher: true })], live: [], now: "2026-11-29T08:00:00Z" };
const recs = [rec("r1", "submitted", { can_approve: true }), rec("r2", "draft", { can_work: true }), rec("r3", "needs_info", { needs_reason: "أكمل الشاهد", can_work: true }), rec("r4", "approved", { teacher_ack_at: "2026-11-29T07:00:00Z" })];
const asg = [{ id: "a1", school_id: "1", school: "مدرسة الاختبار", supervisor_id: "u1", supervisor: "منى الأحمد", teacher_ids: ["t1", "t2"], course_ids: [], subject_ids: [], teachers: [{ id: "t1", name: "نورة العتيبي" }, { id: "t2", name: "فيصل الحربي" }], courses: [], subjects: [{ id: "s1", name: "الرياضيات" }], starts_at: "2026-11-01T05:00:00Z", ends_at: "2026-12-30T20:00:00Z", reason: "إشراف الفصل الأول", cancel_reason: null, state: "current", rev: 1, created_by_name: "عبدالله الراشد", updated_by_name: "عبدالله الراشد", can_manage: true, handover: 1 }];
const forms = [form({}), form({ id: "f2", key: "pd_plan", title: "خطة تطوير مهني", kind: "pd_plan", purpose: "خطة فردية", org_id: null, is_template: true, version: 1, status: "published" })];
const evMe = (caps: Record<string, boolean>) => ({ owner: false, org_read: false, due_day: 25, caps });
const allCaps = Object.fromEntries(["ev_summary.view", "ev_summary.export", "ev_guardian.view", "ev_guardian.export", "ev_visits.view", "ev_visits.execute", "ev_monthly.view", "ev_monthly.execute", "ev_monthly.approve", "ev_monthly.edit", "ev_monthly.export", "ev_forms.view", "ev_forms.edit", "ev_forms.publish"].map((k) => [k, true]));
const viewCaps = Object.fromEntries(["ev_summary.view", "ev_guardian.view", "ev_visits.view", "ev_monthly.view", "ev_forms.view"].map((k) => [k, true]));
const summary = { month: "2026-11", teachers: [{ id: "t1", name: "نورة العتيبي", school: "مدرسة الاختبار", school_id: "1", ratings: 42, raters: 18, students: 30, g_avg: 4.6, visits: 2 }, { id: "t2", name: "فيصل الحربي", school: "مدرسة الاختبار", school_id: "1", ratings: 25, raters: 12, students: 28, g_avg: 3.9, visits: 1 }], monthly: [{ school_id: "1", school: "مدرسة الاختبار", required: 12, done: 7, drafts: 2 }] };
const visits = [
  { id: "v1", teacher_id: "t1", teacher: "نورة العتيبي", visit_date: "2026-11-24", lesson: "الكسور", status: "submitted", scores: { c1: 5, c2: 4, c3: 4 }, notes: {}, summary: "حصة منظمة", return_reason: null, evaluator: "عبدالله الراشد", mine: false, can_decide: true, version: 1 },
  { id: "v2", teacher_id: "t2", teacher: "فيصل الحربي", visit_date: "2026-11-20", lesson: "المادة", status: "draft", scores: { c1: 3 }, notes: {}, summary: null, return_reason: null, evaluator: "أنا", mine: true, can_decide: false, version: 1 },
];
const SV = { sv_form_list: forms, sv_rec_list: recs, sv_asg_list: asg, sv_deleg_list: [{ id: "d1", kind: "assign", school_id: "1", school: "مدرسة الاختبار", delegate: "منى الأحمد", granter: "المالك", form_key: null, record_id: null, assignment_id: null, starts_at: "2026-11-01T05:00:00Z", ends_at: "2026-12-30T20:00:00Z", reason: "غياب المدير", revoked_at: null, live: true }] };

export const EVAL_DATA: Record<string, { MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {
  "ev-edit": { MOCKS: { ev_me: evMe(allCaps), ev_summary: summary, ev_forms_list: [], ev_m_staff: [] } },
  "ev-view": { MOCKS: { ev_me: evMe(viewCaps), ev_summary: summary, ev_forms_list: [], ev_m_staff: [] } },
  "visits-edit": { MOCKS: { cv_list: visits, cv_teachers: [{ id: "t1", name: "نورة العتيبي" }] } },
  "visits-view": { MOCKS: { cv_list: visits.map((v) => ({ ...v, can_decide: false, mine: false })), cv_teachers: [] } },
  "sv-records": { MOCKS: { sv_me: meFull, ...SV } },
  "sv-records-view": { MOCKS: { sv_me: meView, ...SV, sv_rec_list: [rec("r4", "approved", { is_teacher: true })] } },
  "sv-assign": { MOCKS: { sv_me: meFull, ...SV } },
  "sv-forms": { MOCKS: { sv_me: meFull, ...SV } },
  "sv-deleg": { MOCKS: { sv_me: { ...meFull, owner: true }, ...SV } },
  "rpt-build": { MOCKS: {}, TBL: {} },
  "rpt-auto": { MOCKS: { au_reports_list: [{ id: "x1", title: "تقرير الغياب الأسبوعي", school: "مدرسة الاختبار", rule: "غياب أسبوعي", rows: 34, created_at: "2026-11-28T05:00:00Z" }] } },
};

const RES = [{ id: "r1", org_id: "o", school_id: null, scope: "المؤسسة", series_id: "sr1", version: 1, version_of: null, kind: "bulletin", title: "نشرة التعلم النشط", summary: "نشرة عن استراتيجيات التعلم النشط في الصفوف", domain: "التدريس", subjects: ["الرياضيات"], stages: ["المتوسطة"], keywords: [], source: "إعداد داخلي", usage_rights: "للاستخدام الداخلي", no_personal_data: true, status: "published", review_note: null, creator: "منى الأحمد", editor: "منى الأحمد", publisher: null, published_at: null, retired_at: null, submitted_at: null, rev: 1, updated_at: "2026-11-28T05:00:00Z", files: 1, missing: [], can_edit: true, can_publish: true, can_version: false, can_retire: false }, { id: "r2", org_id: "o", school_id: null, scope: "المؤسسة", series_id: "sr2", version: 1, version_of: null, kind: "bulletin", title: "دليل التقويم التكويني", summary: "نشرة عن استراتيجيات التعلم النشط في الصفوف", domain: "التدريس", subjects: ["الرياضيات"], stages: ["المتوسطة"], keywords: [], source: "إعداد داخلي", usage_rights: "للاستخدام الداخلي", no_personal_data: true, status: "draft", review_note: null, creator: "منى الأحمد", editor: "منى الأحمد", publisher: null, published_at: null, retired_at: null, submitted_at: null, rev: 1, updated_at: "2026-11-28T05:00:00Z", files: 1, missing: [], can_edit: true, can_publish: true, can_version: false, can_retire: false }];
const resMocks = { sv_me: meFull, sv5_res_list: RES, sv5_res_scopes: [{ id: null, name: "المؤسسة" }], sv5_measure_list: [], sv5_act_list: [], sv_form_list: forms, sv_rec_list: recs };
EVAL_DATA["sv-res"] = { MOCKS: resMocks };
EVAL_DATA["sv-lo"] = { MOCKS: resMocks };
EVAL_DATA["sv-pd"] = { MOCKS: resMocks };
EVAL_DATA["sv-work"] = { MOCKS: resMocks };

export function evalCase(name: string, wrap: (n: React.ReactNode, perms?: Record<string, boolean> | null) => React.ReactElement, noop: () => void): React.ReactElement | null {
  switch (name) {
    case "ev-edit": case "ev-view": return wrap(<StaffEvaluation onBack={noop} />);
    case "visits-edit": case "visits-view": return wrap(<StaffVisits onBack={noop} />);
    case "sv-records": case "sv-records-view": return wrap(<StaffSupervision onBack={noop} />);
    case "sv-assign": return wrap(<StaffSupervision onBack={noop} initialTab="assign" />);
    case "sv-forms": return wrap(<StaffSupervision onBack={noop} initialTab="forms" />);
    case "sv-res": return wrap(<StaffSupervision onBack={noop} initialTab="resources" />);
    case "sv-lo": return wrap(<StaffSupervision onBack={noop} initialTab="outcomes" />);
    case "sv-pd": return wrap(<StaffSupervision onBack={noop} initialTab="pd" />);
    case "sv-work": return wrap(<StaffSupervision onBack={noop} initialTab="work" />);
    case "sv-deleg": return wrap(<StaffSupervision onBack={noop} initialTab="deleg" />);
    case "rpt-build": return wrap(<StaffReports onBack={noop} />);
    case "rpt-auto": return wrap(<StaffReports onBack={noop} initialMode="auto" />);
    default: return null;
  }
}
