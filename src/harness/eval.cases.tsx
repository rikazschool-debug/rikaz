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

const V = (id: string, o: Record<string, unknown> = {}) => ({ id, school_id: "1", school: "مدرسة الاختبار", author_id: "u1", author: "منى الأحمد", teacher_id: "t1", teacher: "نورة العتيبي", course_id: "c1", course: "رياضيات 1/أ", period_id: null, plan_id: null, record_id: null, kind: "classroom", starts_at: "2026-11-29T05:00:00Z", ends_at: "2026-11-29T05:45:00Z", purpose: "زيارة صفية للكسور", focus: "التقويم التكويني", participant_ids: [], state: "executed", reason: null, timetable_verified: true, rev: 1, can_work: true, can_document: true, documentation_status: "approved", teacher_ack_at: null, ...o });
const REC = (o: Record<string, unknown> = {}) => ({ id: "rc1", no: 1, action: "تنويع أسئلة التقويم الختامي", responsible_id: "u2", due: "2026-12-10", expected_evidence: "نموذج اختبار قصير", state: "ongoing", update_note: null, verification_note: null, reason: null, rev: 1, can_update: true, can_verify: true, overdue: false, ...o });
const visitFull = (o: Record<string, unknown> = {}) => ({ ...V("v1", o), recommendations: [REC()], reflections: [], events: [{ action: "execute", actor: "منى الأحمد", at: "2026-11-29T05:50:00Z", details: {} }] });
const FU = [{ id: "fu1", held_on: "2026-12-01", notes: "راجعنا الأسئلة", evidence: "ورقة عمل", impact: "partial", author: "منى الأحمد" }];
const dashD = { scope: "مدرسة الاختبار", from: "2026-08-01", to: "2026-11-29", generated_at: "2026-11-29T08:00:00Z", schools: [{ id: "1", name: "مدرسة الاختبار", role: "principal" }], indicators: [
  { key: "records", label: "السجلات الإشرافية المعتمدة", definition: "عدد السجلات المعتمدة في الفترة", denominator_def: "كل السجلات المنشأة", unit: "ratio", num: 8, den: 12, count: 2, state: "value", last_update: "2026-11-28T05:00:00Z", rows: [{ id: "r1", title: "ملاحظة صفية", school: "مدرسة الاختبار", date: "2026-11-20", status: "approved", hit: true, upd: null }, { id: "r2", title: "متابعة", school: "مدرسة الاختبار", date: "2026-11-22", status: "submitted", hit: false, upd: null }], truncated: false },
  { key: "measures", label: "قياس نواتج التعلم", definition: "مقاييس منشورة", denominator_def: null, unit: "count", num: 0, den: null, count: 0, state: "not_measured", last_update: null, rows: [], truncated: false }] };
const PFI = (id: string, st: string, o: Record<string, unknown> = {}) => ({ id, school_id: "1", school: "مدرسة الاختبار", teacher_id: "t1", teacher: "نورة العتيبي", source_kind: "record", source_id: "r1", source: { title: "ملاحظة صفية", date: "2026-11-20", detail: "زيارة صفية" }, source_date: "2026-11-20", year: "1448", term: "الفصل الأول", domain: "instruction", title: "تطبيق التعلم النشط", reflection: "طبقت استراتيجية التعاون", status: st, review_note: null, verifier: null, verified_at: null, rev: 1, updated_at: "2026-11-28T05:00:00Z", is_teacher: false, can_edit: false, can_review: false, can_open: true, ...o });
const common = { sv_me: meFull, sv5_res_list: RES, sv5_res_scopes: [{ id: null, name: "المؤسسة" }], sv_form_list: forms, sv_rec_list: recs, sv_asg_list: asg, sv3_plan_list: [], sv3_visit_list: [V("v1"), V("v2", { starts_at: "2026-11-30T06:00:00Z", state: "scheduled", teacher: "فيصل الحربي", purpose: "زيارة تبادلية" })], sv3_indicators: { open: 3, overdue: 1, submitted: 1, verified: 2 }, sv3_my_actions: [], sv3_followup_list: FU, sv5_dash: dashD, sv5_pf_list: [PFI("p1", "proposed", { can_review: true }), PFI("p2", "verified", { verifier: "منى الأحمد", verified_at: "2026-11-28T06:00:00Z", domain: "planning" })], sv5_pf_candidates: [] };
const viewOnly = { ...common, sv_me: meView, sv5_res_scopes: [], sv5_res_list: RES.map((r) => ({ ...r, can_edit: false, can_publish: false })), sv3_visit_list: [V("v1", { can_work: false, can_document: false })], sv5_pf_list: [PFI("p2", "verified", { verifier: "منى الأحمد", verified_at: "2026-11-28T06:00:00Z", can_open: false })] };
const detailE = { ...common, sv3_visit_get: visitFull(), sv5_res_get: { ...RES[1], body: "نص الدليل كاملًا هنا للمعاينة", file_list: [{ id: "f1", name: "دليل.pdf", mime_type: "application/pdf", size_bytes: 20480, storage_path: "x" }], versions: [{ id: "r2", version: 1, status: "draft", published_at: null }], log: [{ action: "create", note: null, by: "منى الأحمد", at: "2026-11-28T05:00:00Z" }] }, sv_form_get: forms[0] };
const draftForm = { ...forms[0], id: "fd", status: "draft", can_edit: true, is_template: false };
const edMocks = { ...common, sv_form_list: [draftForm] };
const detailV = { ...viewOnly, sv3_visit_get: { ...visitFull({ can_work: false, can_document: false }), recommendations: [REC({ can_update: false, can_verify: false })] }, sv5_res_get: { ...detailE.sv5_res_get, can_edit: false, can_publish: false, status: "published" } };
Object.assign(EVAL_DATA, {
  "sv-work-cal": { MOCKS: common }, "sv-work-visit": { MOCKS: detailE }, "sv-work-visit-view": { MOCKS: detailV }, "sv-work-view": { MOCKS: viewOnly },
  "sv-dash": { MOCKS: common }, "sv-dash-view": { MOCKS: viewOnly }, "sv-pf": { MOCKS: common }, "sv-pf-view": { MOCKS: viewOnly },
  "sv-res-manage": { MOCKS: common }, "sv-res-detail": { MOCKS: detailE }, "sv-res-view": { MOCKS: viewOnly }, "sv-res-detail-view": { MOCKS: detailV },
  "sv-form-editor": { MOCKS: edMocks },
  "sv-lo-view": { MOCKS: viewOnly }, "sv-pd-view": { MOCKS: viewOnly },
});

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
    case "sv-work-cal": return wrap(<StaffSupervision onBack={noop} initialTab="work" sub={{ view: "visits", cal: "week" }} />);
    case "sv-work-view": return wrap(<StaffSupervision onBack={noop} initialTab="work" sub={{ view: "visits" }} />);
    case "sv-work-visit": return wrap(<StaffSupervision onBack={noop} initialTab="work" sub={{ view: "visits", open: "v1" }} />);
    case "sv-work-visit-view": return wrap(<StaffSupervision onBack={noop} initialTab="work" sub={{ view: "visits", open: "v1" }} />);
    case "sv-dash": case "sv-dash-view": return wrap(<StaffSupervision onBack={noop} initialTab="resources" sub={{ res: "dashboard" }} />);
    case "sv-pf": case "sv-pf-view": return wrap(<StaffSupervision onBack={noop} initialTab="resources" sub={{ res: "portfolio" }} />);
    case "sv-res-manage": return wrap(<StaffSupervision onBack={noop} initialTab="resources" sub={{ res: "manage" }} />);
    case "sv-res-detail": return wrap(<StaffSupervision onBack={noop} initialTab="resources" sub={{ res: "manage", resId: "r2" }} />);
    case "sv-res-detail-view": return wrap(<StaffSupervision onBack={noop} initialTab="resources" sub={{ res: "library", resId: "r2" }} />);
    case "sv-form-editor": return wrap(<StaffSupervision onBack={noop} initialTab="forms" sub={{ formId: "fd" }} />);
    case "sv-res-view": return wrap(<StaffSupervision onBack={noop} initialTab="resources" />);
    case "sv-lo-view": return wrap(<StaffSupervision onBack={noop} initialTab="outcomes" />);
    case "sv-pd-view": return wrap(<StaffSupervision onBack={noop} initialTab="pd" />);
    case "sv-deleg": return wrap(<StaffSupervision onBack={noop} initialTab="deleg" />);
    case "rpt-build": return wrap(<StaffReports onBack={noop} />);
    case "rpt-auto": return wrap(<StaffReports onBack={noop} initialMode="auto" />);
    default: return null;
  }
}
