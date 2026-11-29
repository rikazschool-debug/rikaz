/** Harness-only cases for ws/11 (HR-A). Preview.tsx (local, uncommitted) spreads DATA into CASE_DATA and calls CASES[name]. */
import React from "react";
import { View } from "react-native";
import { AuthPreviewContext } from "../hooks/useAuth";
import { FontSetContext, READEX } from "../theme/fontSet";
import { StaffHrContracts, StaffHrDocuments, StaffHrEmployees, StaffHrLetters, StaffHrPerformance, StaffHrRecruit, StaffHrTraining } from "../screens/staff/hr-a";

const noop = () => {};
const ctx = { key: "s", role: "principal", personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
const wrap = (n: React.ReactNode, perms: Record<string, boolean> | null = null) => (
  <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [ctx], active: ctx, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
    <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View></AuthPreviewContext.Provider></FontSetContext.Provider>
);
const sch = [{ id: "s1", name: "مدرسة الاختبار" }];
const ev = (n: boolean) => ({ view: true, create: n, edit: n, sensitive: n, export: n, print: n });
const emp = (i: number, name: string, job: string, st = "active") => ({ id: `e${i}`, employee_no: `E-${100 + i}`, full_name: name, job_title: job, status: st, hire_date: "2024-08-15", phone: "0555000111", email: null, sensitive: true, assignments: [{ id: `a${i}`, school_id: "s1", school: "مدرسة الاختبار", job_title: job, department: null, manager: null, teacher_id: null, start_date: "2024-08-15", end_date: null, is_primary: true, active: true }] });
const emps = [emp(1, "سعد محمد الدوسري", "معلم رياضيات"), emp(2, "هند عبدالله القحطاني", "معلمة علوم"), emp(3, "خالد أحمد العتيبي", "مشرف إداري", "on_leave")];
const crow = (i: number, st: string, who: string) => ({ id: `c${i}`, contract_no: `CN-2026-00${i}`, status: st, employee_id: `e${i}`, employee: who, employee_no: `E-10${i}`, school_id: "s1", school: "مدرسة الاختبار", kind: "fixed", job_title: "معلم", start_date: "2026-09-01", end_date: "2027-08-31", in_force: st === "active" ? 1 : null, expired: false, days_left: 280, pending_version: st === "pending" ? 2 : null, draft_version: st === "draft" ? 1 : null, basic: { amount: 9000, currency: "SAR", period: "monthly" } });
const dver = (st: string) => ({ id: "v1", version: 1, status: st, title: "صورة الهوية", doc_no: "1098765432", issuer: "الأحوال المدنية", issued_on: "2023-01-01", expires_on: "2027-01-01", has_file: true, file_name: "id.pdf", uploaded_at: "2026-11-20T08:00:00Z", uploaded_by: "الموارد البشرية", reviewed_at: null, reviewed_by: null, review_reason: null });
const drow = (i: number, who: string, st: string) => ({ id: `d${i}`, employee_id: `e${i}`, employee: who, employee_no: `E-10${i}`, school: "مدرسة الاختبار", type_id: "t1", type: "الهوية الوطنية", confidential: true, status: st, accepted_version: st === "accepted" ? 1 : null, current: st === "accepted" ? dver("accepted") : null, latest: dver(st) });
const lrow = (i: number, who: string, st: string) => ({ id: `l${i}`, employee_id: `e${i}`, employee: who, employee_no: `E-10${i}`, school: "مدرسة الاختبار", template_id: "lt1", template: "تعريف بالراتب", kind: "salary", template_version: 2, needs_review: true, has_comp: true, status: st, rev: 1, purpose: "تقديم لجهة بنكية", addressee: "بنك الراجحي", requested_by: who, requested_at: "2026-11-25T08:00:00Z", mine_request: false, reviewed_by: null, reviewed_at: null, decision_reason: null, ref_no: st === "issued" ? "LT-2026-0042" : null, issued_by: null, issued_at: null, cancel_reason: null, cancelled_at: null, parent_id: null, parent_ref: null, children: [], org_name: "مؤسسة الاختبار", body: "نفيدكم بأن الموظف يعمل لدينا منذ 2024.", can: { review: st === "requested", issue: st === "approved", edit: false, cancel: true, reissue: false }, events: [] });
const vac = (n: boolean) => [
  { id: "v1", ref: "VAC-26-001", school: "مدرسة الاختبار", job_title: "معلم لغة إنجليزية", subject: "اللغة الإنجليزية", stage: "المتوسطة", seats: 2, reason: "انتقال معلم", status: "open", rev: 1, created_by: "الموارد البشرية", decided_by: "المالك", decision_reason: null, candidates: 3, hired: 0, can: { decide: false, add: n, close: n } },
  { id: "v2", ref: "VAC-26-002", school: "مدرسة الاختبار", job_title: "أخصائي اجتماعي", subject: null, stage: null, seats: 1, reason: "شاغر جديد", status: "requested", rev: 1, created_by: "الموارد البشرية", decided_by: null, decision_reason: null, candidates: 0, hired: 0, can: { decide: n, add: false, close: false } },
];
const pcaps = (n: boolean) => ({ view: true, manage: n, approve: n, convert: n, export: n, org: n, sensitive: n, assign: n, review: n, publish: n, evaluator: n, evidence: n });
const extl = (n: boolean) => ({ owner: n, hr: true, items: [{ ext: "recruit", enabled: true, reason: "قرار المالك", by: "المالك", at: "2026-09-01" }, { ext: "performance", enabled: true, reason: null, by: null, at: "2026-09-01" }, { ext: "insurance", enabled: false, reason: null, by: null, at: "" }, { ext: "housing", enabled: false, reason: null, by: null, at: "" }], recruit: pcaps(n), recruit_schools: sch, housing: pcaps(false), insurance: pcaps(false), performance: pcaps(n) });
const crit = [{ key: "c1", label: "جودة التدريس", weight: 60, max: 5 }, { key: "c2", label: "الالتزام", weight: 40, max: 5 }];
const pfs = (n: boolean) => ({ caps: { view: true, assign: n, review: n, publish: n, evidence: n, export: n }, forms: [{ id: "f1", name: "تقييم المعلمين", category: "teacher", active: true, version: 2, criteria: crit }], cycles: [{ id: "cy1", name: "الفصل الأول 2026", period_start: "2026-09-01", period_end: "2026-12-31", status: "open" }], schools: sch });
const pfl = [{ id: "r1", cycle: "الفصل الأول 2026", cycle_id: "cy1", employee_id: "e1", employee: "سعد محمد الدوسري", employee_no: "E-101", school: "مدرسة الاختبار", form: "تقييم المعلمين", criteria: crit, evaluator: "منى الشهري", status: "submitted", scores: { c1: 4, c2: 5 }, total: 88, comments: null, evidence: null, evidence_hidden: false, sources: null, reviewer: null, review_note: null, publisher: null, published_at: null, published_total: null, objection: null, resolution: null, resolution_note: null, resolved_by: null, final_total: null, can: { evaluate: false, review: true, publish: false, resolve: false } }, { id: "r2", cycle: "الفصل الأول 2026", cycle_id: "cy1", employee_id: "e2", employee: "هند عبدالله القحطاني", employee_no: "E-102", school: "مدرسة الاختبار", form: "تقييم المعلمين", criteria: crit, evaluator: "منى الشهري", status: "published", scores: {}, total: 92, comments: null, evidence: null, evidence_hidden: false, sources: null, reviewer: null, review_note: null, publisher: null, published_at: null, published_total: 92, objection: null, resolution: null, resolution_note: null, resolved_by: null, final_total: 92, can: { evaluate: false, review: false, publish: false, resolve: false } }];
const hrs = { schools: sch, rows: [{ school_id: "s1", school: "مدرسة الاختبار", user_id: "u1", name: "سعد محمد الدوسري", program_id: "p1", program: "استراتيجيات التعلم النشط", mode: "in_person", session_id: "ss1", starts_at: "2026-11-10T06:00:00Z", ends_at: "2026-11-10T08:00:00Z", hours: 2 }, { school_id: "s1", school: "مدرسة الاختبار", user_id: "u2", name: "هند عبدالله القحطاني", program_id: "p1", program: "استراتيجيات التعلم النشط", mode: "virtual", session_id: "ss1", starts_at: "2026-11-10T06:00:00Z", ends_at: "2026-11-10T08:00:00Z", hours: 2 }] };
const me = (n: boolean) => ({ enabled: true, owner: n, caps: ev(n), org_wide: true, schools: sch.map((s) => ({ ...s, create: n })), me: null, team: false });
const ccaps = (n: boolean) => ({ enabled: true, caps: { view: true, draft: n, approve: n, comp_view: n, comp_edit: n, export: n }, templates_admin: n, schools: sch.map((s) => ({ ...s, draft: n })) });
const dcaps = (n: boolean) => ({ enabled: true, types_admin: n, caps: { view: true, sensitive: n, upload: n, review: n, download: n, export: n, settings: n }, schools: sch });
const lcaps = (n: boolean) => ({ enabled: true, templates_admin: n, vars: [{ key: "employee_name", label: "اسم الموظف" }], caps: { view: true, create: n, review: n, issue: n, comp: n, templates: n, export: n } });
const mk = (n: boolean) => ({
  hr_me: me(n), hr_employee_list: emps, hr_candidates: { accounts: [], teachers: [] },
  hr_contract_caps: ccaps(n), hr_contract_list: [crow(1, "active", "سعد محمد الدوسري"), crow(2, "pending", "هند عبدالله القحطاني"), crow(3, "draft", "خالد أحمد العتيبي")], hr_template_list: [],
  hr_doc_caps: dcaps(n), hr_doc_types_list: [{ id: "t1", name: "الهوية الوطنية", needs_number: true, needs_expiry: true }], hr_doc_list: [drow(1, "سعد محمد الدوسري", "accepted"), drow(2, "هند عبدالله القحطاني", "pending")],
  hr_letter_caps: lcaps(n), hr_letter_templates: [], hr_letter_list: [lrow(1, "سعد محمد الدوسري", "requested"), lrow(2, "هند عبدالله القحطاني", "issued")],
  hr_ext_list: extl(n), hr_rc_vacancies: vac(n), hr_rc_candidates: [], hr_pf_setup: pfs(n), hr_pf_list: pfl, sv4_hr_hours_org: hrs,
});
const NAMES = ["emp", "ctr", "doc", "let", "rec", "perf", "trn"] as const;
const COMP = { emp: StaffHrEmployees, ctr: StaffHrContracts, doc: StaffHrDocuments, let: StaffHrLetters, rec: StaffHrRecruit, perf: StaffHrPerformance, trn: StaffHrTraining };
export const CASES: Record<string, () => React.ReactNode> = {};
export const DATA: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {};
for (const k of NAMES) {
  const C = COMP[k];
  CASES[`hr-${k}`] = () => wrap(<C onBack={noop} />);
  CASES[`hr-${k}-view`] = () => wrap(<C onBack={noop} />, { hr_view: true });
  DATA[`hr-${k}`] = { MOCKS: mk(true) };
  DATA[`hr-${k}-view`] = { MOCKS: mk(false) };
}
