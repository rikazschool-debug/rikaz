/** Harness-only cases for ws/11 (HR-A). Preview.tsx (local, uncommitted) spreads DATA into CASE_DATA and calls CASES[name]. */
import React, { useEffect } from "react";
import { View } from "react-native";
import { AuthPreviewContext } from "../hooks/useAuth";
import { FontSetContext, READEX } from "../theme/fontSet";
import { GuardianImport } from "../screens/staff/students/GuardianImport";
import { ContractMatch } from "../screens/staff/students/ContractMatch";
import { AcademicAllocation, AcademicCatalogEditor } from "../screens/staff/academic/AcademicAllocation";
import { SSubPage } from "../components/student/SKit";
import { ImportEmployees } from "../screens/staff/hr-a/ImportEmployees";
import { StaffHrContracts, StaffHrDocuments, StaffHrEmployees, StaffHrLetters, StaffHrPerformance, StaffHrRecruit, StaffHrTraining } from "../screens/staff/hr-a";

const noop = () => {};
const ctx = { key: "s", role: "principal", personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
const wrap = (n: React.ReactNode, perms: Record<string, boolean> | null = null) => (
  <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [ctx], active: ctx, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
    <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View></AuthPreviewContext.Provider></FontSetContext.Provider>
);
/** Harness-only: tap elements by exact visible text, in order (web DOM). */
const AutoTap: React.FC<{ steps: string[]; children: React.ReactNode }> = ({ steps, children }) => {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const ts = steps.map((t, i) => setTimeout(() => {
      const all = Array.from(document.querySelectorAll("div,span")) as HTMLElement[];
      const el = all.filter((e) => (e.textContent ?? "").trim() === t && e.children.length <= 1).pop();
      el?.click();
    }, 2500 + i * 1800));
    return () => ts.forEach(clearTimeout);
  }, []);
  return <>{children}</>;
};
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
const cand = { id: "k1", vacancy_id: "v1", vacancy: "معلم لغة إنجليزية", vacancy_ref: "VAC-26-001", school: "مدرسة الاختبار", full_name: "ريم صالح الحربي", email: "reem@example.com", phone: "0555123456", national_id: "1087654321", sensitive: true, education: "بكالوريوس لغة إنجليزية", experience: "5 سنوات", languages: "العربية، الإنجليزية", stage: "interview", stage_reason: null, rev: 1, employee_id: null, converted_by: null };
const candD = (n: boolean) => ({ ...cand, interviews: [{ id: "i1", held_on: "2026-11-20", panel: "المدير والمشرف", criteria: [{ name: "اللغة", score: 5 }, { name: "التواصل", score: 4 }], result: "pass", notes: "مرشحة قوية", by: "الموارد البشرية" }], offers: [{ id: "o1", version: 1, terms: { job_title: "معلم لغة إنجليزية", start_date: "2027-01-10", basic: 8500, allowances: "سكن ونقل", notes: null }, status: "draft", created_by: "الموارد البشرية", approved_by: null, response_ref: null, response_reason: null, can_approve: n }], can: { manage: n, convert: n } });
const cver = { id: "cv1", version: 1, status: "active", effective_from: "2026-09-01", reason: null, updated_at: "2026-08-20T08:00:00Z", data: { kind: "fixed", job_title: "معلم رياضيات", start_date: "2026-09-01", end_date: "2027-08-31", probation_days: 90, probation_terms: null, terms: "شروط العقد", notes: null, assignment_id: null, template_id: null, comp: [{ kind: "basic" as const, label: "الأساسي", amount: "9000", currency: "SAR", period: "monthly" as const }] }, comp_hidden: false, created_by: "الموارد البشرية", issued_by: "المالك", issued_at: "2026-08-25T08:00:00Z", ack_at: "2026-08-26T08:00:00Z", ack_source: "paper", ack_reason: null, ack_by: "الموارد البشرية" };
const cdet = (n: boolean) => ({ contract: { id: "c1", contract_no: "CN-2026-001", status: "active", in_force: 1, start_date: "2026-09-01", end_date: "2027-08-31", ended_on: null, school: "مدرسة الاختبار", employee_id: "e1", employee: "سعد محمد الدوسري", employee_no: "E-101" }, versions: [cver], renewals: [], can: { draft: n, approve: n, comp_view: n, comp_edit: n }, events: [{ at: "2026-08-25T08:00:00Z", action: "issue", reason: null, by: "المالك" }] });
const mk = (n: boolean) => ({
  hr_contract_get: cdet(n), hr_doc_get: { ...drow(1, "سعد محمد الدوسري", "accepted"), versions: [dver("accepted")], self: false, can: { review: n, download: n, upload: n }, events: [] }, hr_letter_get: lrow(1, "سعد محمد الدوسري", "requested"),
  hr_rc_candidates: [cand], hr_rc_candidate_get: candD(n), hr_pf_get: { ...pfl[0], objection: "أرى أن تقييم التخطيط أقل من المستحق", evidence: [], sources: [{ source: "visit", ref: "x1", date: "2026-10-12", label: "زيارة صفية", summary: "ممتاز" }], events: [{ at: "2026-11-20T08:00:00Z", action: "submit", reason: null, by: "منى الشهري" }], can: { evaluate: n, review: n, publish: false, resolve: n } },
  hr_employee_get: { view: "hr", employee: emps[0], assignments: emps[0].assignments, can_edit: n, events: [] }, hr_employee_account: { has_login: false, self_access: false, roles: [], templates: [] }, hr_employee_profile_get: { sensitive: n },
  hr_cat_list: [{ id: "k1", name: "إداري", is_active: true, used: 4 }, { id: "k2", name: "فني وخدمات", is_active: true, used: 2 }, { id: "k3", name: "قديم", is_active: false, used: 0 }],
  hr_employee_children: [{ id: "c1", name: "ريان سعد الدوسري", school: "مدرسة الاختبار", section: "الصف الثالث / أ", relationship: "ابن", verified: true }],
  hr_asset_emp_open: [{ id: "a1", asset: "حاسوب محمول", serial: "LT-2291", school: "مدرسة الاختبار", handed_at: "2026-09-02" }],
  hr_login_roles: ["teacher", "supervisor", "principal"], hr_login_central_roles: ["hr_director", "accountant"],
  hr_id_readiness: [{ id: "e2", full_name: "هند عبدالله القحطاني", employee_no: "E-102", job_title: "معلمة علوم", national_id: "•••••4321", has_id: true, has_phone: true, has_account: true, state: "ready", problem: null }, { id: "e3", full_name: "خالد أحمد العتيبي", employee_no: "E-103", job_title: "مشرف إداري", national_id: null, has_id: false, has_phone: true, has_account: false, state: "missing", problem: "رقم الهوية" }, { id: "e1", full_name: "سعد محمد الدوسري", employee_no: "E-101", job_title: "معلم رياضيات", national_id: "•••••7654", has_id: true, has_phone: true, has_account: false, state: "conflict", problem: "رقم الجوال مستخدم لحساب شخص آخر" }],
  hr_employee_bulk: [], hr_org_owners: [{ user_id: "u1", name: "عبدالله الراشد", employee_id: null }],
  hr_title_role_list: [{ title: "معلم", norm: "معلم", base: "teacher" }],
  hr_login_plan: { "1098765432|+966555000111": { action: "create" }, "1087654321|+966555000222": { action: "link", user_id: "u9", name: "منى الشهري", roles: ["teacher"], schools: ["مدرسة الاختبار"] } },
  hr_me: me(n), hr_employee_list: emps, hr_employee_print: { items: emps.slice(0, 2).map((e) => ({ employee: e, assignments: e.assignments, profile: { national_id: "1098765432", birth_date: "1990-05-12" }, account: null })), refused: 1 }, hr_candidates: { accounts: [], teachers: [] },
  hr_contract_caps: ccaps(n), hr_contract_list: [crow(1, "active", "سعد محمد الدوسري"), crow(2, "pending", "هند عبدالله القحطاني"), crow(3, "draft", "خالد أحمد العتيبي")], hr_template_list: [],
  hr_doc_caps: dcaps(n), hr_doc_types_list: [{ id: "t1", name: "الهوية الوطنية", needs_number: true, needs_expiry: true }], hr_doc_list: [drow(1, "سعد محمد الدوسري", "accepted"), drow(2, "هند عبدالله القحطاني", "pending")],
  hr_letter_caps: lcaps(n), hr_letter_templates: [], hr_letter_list: [lrow(1, "سعد محمد الدوسري", "requested"), lrow(2, "هند عبدالله القحطاني", "issued")],
  hr_ext_list: extl(n), hr_rc_vacancies: vac(n), hr_pf_setup: pfs(n), hr_pf_list: pfl, sv4_hr_hours_org: hrs,
});
const NAMES = ["emp", "ctr", "doc", "let", "rec", "perf", "trn"] as const;
const COMP = { emp: StaffHrEmployees, ctr: StaffHrContracts, doc: StaffHrDocuments, let: StaffHrLetters, rec: StaffHrRecruit, perf: StaffHrPerformance, trn: StaffHrTraining };
export const CASES: Record<string, () => React.ReactNode> = {};
export const DATA: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {};
const NX0 = 0;
const NX = (k: number) => ["إضافة موظف", ...Array(k).fill("التالي")];
const TAPS: Record<string, string[]> = {
  "emp-new-2": NX(1), "emp-new-3": NX(2), "emp-new-4": NX(3), "emp-new-5": NX(4), "emp-new-8": NX(7),
  "emp-link": ["إضافة موظف", "ربط بحساب موجود", "التالي", "التالي", "التالي", "التالي"],
  "emp-print": ["سعد محمد الدوسري", "طباعة بيانات الموظف"], "emp-printsel": ["تحديد الكل", "طباعة المحددين (3)"],
  "emp-tools": ["أدوات الملفات"], "emp-bulk": ["تحديد الكل"],
  "emp-hijri": ["إضافة موظف", "التالي", "اختيار من التقويم (هجري / ميلادي)", "هجري (أم القرى)"],
  "emp-cats": ["التصنيفات الوظيفية (3)"], "emp-kids": ["سعد محمد الدوسري"],
  "ctr-tpl-new": ["القوالب", "قالب جديد"],
  "perf-form": ["النماذج والدورات", "نموذج جديد"], "perf-cycle": ["النماذج والدورات", "دورة جديدة"],
  "rec-int": ["معلم لغة إنجليزية — مدرسة الاختبار", "ريم صالح الحربي", "تسجيل مقابلة"],
  "rec-offer": ["معلم لغة إنجليزية — مدرسة الاختبار", "ريم صالح الحربي", "إصدار جديد للعرض"],
  "perf-resolve": ["سعد محمد الدوسري", "البت في الاعتراض"],
  "emp-new": ["إضافة موظف"], "emp-open": ["سعد محمد الدوسري"],
  "ctr-new": ["عقد جديد"], "ctr-tpl": ["القوالب"], "ctr-open": ["سعد محمد الدوسري"],
  "doc-up": ["رفع مستند"], "doc-open": ["سعد محمد الدوسري"],
  "let-new": ["خطاب لموظف"], "let-open": ["سعد محمد الدوسري"],
  "rec-new": ["احتياج جديد"], "rec-cand": ["معلم لغة إنجليزية — مدرسة الاختبار", "ريم صالح الحربي"],
  "perf-setup": ["النماذج والدورات"], "perf-open": ["سعد محمد الدوسري"],
};
for (const [t, steps] of Object.entries(TAPS)) {
  const k = t.split("-")[0] as (typeof NAMES)[number]; const C = COMP[k];
  for (const v of ["", "-view"]) {
    CASES[`hr-${t}${v}`] = () => wrap(<AutoTap steps={steps}><C onBack={noop} /></AutoTap>, v ? { hr_view: true } : null);
    DATA[`hr-${t}${v}`] = { MOCKS: mk(!v) };
  }
}
for (const k of NAMES) {
  const C = COMP[k];
  CASES[`hr-${k}`] = () => wrap(<C onBack={noop} />);
  CASES[`hr-${k}-view`] = () => wrap(<C onBack={noop} />, { hr_view: true });
  DATA[`hr-${k}`] = { MOCKS: mk(true) };
  DATA[`hr-${k}-view`] = { MOCKS: mk(false) };
}

// استيراد Excel: ملف محمّل مسبقًا (المنتقي الحقيقي لا يعمل في المتصفح).
const SHEET = { name: "موظفون.xlsx", sheets: [{ name: "البيانات", raw: [] as unknown[][], txt: [] as string[][] }] };
const rowsX = [["#", "الاسم الكامل", "رقم الهوية", "الرقم الوظيفي", "المسمى الوظيفي", "الفرع", "الجوال", "رقم المسؤول المباشر"],
  [1, "ماجد سعد الحربي", "1098765432", "E-201", "معلم", "مدرسة الاختبار", "0555000111", "E-101"],
  [2, "منى علي الشهري", "1087654321", "E-202", "معلم", "مدرسة الاختبار", "0555000222", ""],
  [3, "هند عبدالله القحطاني", "", "E-102", "معلمة علوم", "مدرسة الاختبار", "", ""],
  [4, "فهد ناصر", "1011111111", "E-204", "حارس", "مدرسة غير معروفة", "0555000333", ""]];
SHEET.sheets[0]!.raw = rowsX; SHEET.sheets[0]!.txt = rowsX.map((r) => r.map(String));
for (const v of ["", "-view"]) {
  CASES[`hr-emp-import${v}`] = () => wrap(<ImportEmployees org="o" m={me(!v) as never} initial={SHEET} onClose={noop} onDone={noop} />, v ? { hr_view: true } : null);
  DATA[`hr-emp-import${v}`] = { MOCKS: { ...mk(!v), hr_login_roles: ["teacher", "supervisor"], hr_employee_list: [...emps, ...Array.from({ length: 8 }, (_, i) => emp(10 + i, `موظف إضافي ${i + 1}`, "إداري"))] } };
}

/* ---- ws/11 r5: استيراد أولياء الأمور، مطابقة العقود، تخصيص المحددات ---- */
const GSHEET = { name: "أولياء-الأمور.xlsx", sheets: [{ name: "البيانات", raw: [] as unknown[][], txt: [
  ["اسم ولي الأمر", "هوية ولي الأمر أو إقامته", "الجوال المعتمد", "صلة القرابة", "هوية الابن", "رقم الابن في C‑Smart"],
  ["سعد محمد الدوسري", "1098765432", "0555000111", "أب", "1087654321", ""],
  ["سعد محمد الدوسري", "1098765432", "0555000111", "أب", "", "C-2201"],
  ["منى علي الشهري", "1087654399", "05550", "أم", "1011111111", ""],
] }] };
const ownerCtx = { ...ctx, role: "org_owner" };
const wrapO = (n: React.ReactNode) => (
  <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [ownerCtx], active: ownerCtx, perms: {}, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
    <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{n}</View></AuthPreviewContext.Provider></FontSetContext.Provider>
);
const CTGRID = [["كشف الطلاب — مدارس", "", "", ""], ["م", "رقم الهوية / الإقامة", "حالة العقد", "نوع العقد"], ["1", "1098765432", "فعال", "جديد"], ["2", "1087654321", "فعال", "مستمر"], ["3", "1011111111", "ملغي", "مستمر"]];
const side = (s: string | null, t: string | null) => ({ year: "1447/1448", status: s, type: t });
const plan = { year: "1447/1448", empty: false, year_mismatch: [], no_id_rows: 0, active_without_id: 0, problems: [{ line: "5", nid: "10123", why: "رقم هوية غير صالح" }], unknown: [{ line: "6", nid: "1099999999" }],
  matched: [{ id: "e1", name: "سعد محمد الدوسري", nid: "1098765432", old: side("يحتاج تحديث", "لا يوجد"), new: side("فعال", "جديد"), changed: true, newer: false }, { id: "e2", name: "هند عبدالله القحطاني", nid: "1087654321", old: side("فعال", "مستمر"), new: side("فعال", "مستمر"), changed: false, newer: false }],
  missing: [{ id: "e3", name: "خالد أحمد العتيبي", nid: "1011111111", old: side("فعال", "مستمر"), changed: true, newer: false }] };
CASES["r5-gimp"] = () => wrapO(<GuardianImport school="1" initial={GSHEET} onClose={noop} onDone={noop} />);
DATA["r5-gimp"] = { MOCKS: { import_guardian_row: { action: "create", reason: "سيُنشأ ولي الأمر ويُربط بالابن (بانتظار التوثيق)" } }, TBL: { schools: { name: "مدرسة الاختبار" }, guardians: [], student_guardians: [] } };
for (const [k, steps] of Object.entries({ "r5-ct": [], "r5-ct-plan": ["اختر العام", "1447/1448 (الحالي)", "معاينة المطابقة"] } as Record<string, string[]>))
  CASES[k] = () => wrapO(<AutoTap steps={steps}><ContractMatch school="1" initial={{ name: "كشف-الطلاب.xlsx", grid: CTGRID }} onClose={noop} onDone={noop} /></AutoTap>);
for (const k of ["r5-ct", "r5-ct-plan"]) DATA[k] = { MOCKS: { ct_preview: plan }, TBL: { schools: { name: "مدرسة الاختبار" }, academic_years: [{ id: "y1", name: "1447/1448", is_current: true, start_date: "2025-08-24" }, { id: "y0", name: "1446/1447", is_current: false, start_date: "2024-08-24" }] } };
CASES["r5-alloc"] = () => wrapO(<AutoTap steps={["نوع المحدد", "صف", "المرحلة", "الابتدائية"]}><SSubPage title="الإعداد الأكاديمي" subtitle="مدرسة الاختبار" onBack={noop}><AcademicCatalogEditor org="o" /><AcademicAllocation school="1" org="o" /></SSubPage></AutoTap>);
DATA["r5-alloc"] = { TBL: { academic_catalog: [{ id: "c1", kind: "stage", name: "الابتدائية", stage: null }, { id: "c2", kind: "year", name: "1447/1448", stage: null }, { id: "c3", kind: "grade", name: "الأول", stage: "الابتدائية" }], org_academic_catalog: [{ id: "o1", kind: "year", name: "1448/1449", stage: null }], stages: [{ id: "s1", name: "الابتدائية" }] } };
