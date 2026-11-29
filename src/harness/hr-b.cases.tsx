// Harness cases for ws/12 (hr-b). Dev only. Wire locally in Preview.tsx (see report); never ship.
import React from "react";
import { HR_B_SCREENS } from "../screens/staff/hr-b";

type D = { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> };
const S = [{ id: "1", name: "مدرسة الاختبار" }];
const lv = (id: string, who: string, st: string, can: boolean) => ({ id, employee_id: "e" + id, employee: who, employee_no: "1" + id, school: "مدرسة الاختبار", type_id: "t1", type: "إجازة سنوية", start_date: "2026-12-06", end_date: "2026-12-10", actual_end: null, days: 5, taken: 0, note: "سفر عائلي", status: st, rev: 1, requested_at: "2026-11-28T06:00:00Z", manager: "أ. خالد", manager_by: null, manager_at: null, hr_by: null, hr_at: null, decision_reason: null, cancel_reason: null, cancelled_at: null, parent_id: null, parent: null, open_change: null, teacher_days: 0, can: { manager: false, hr: can, edit: false, cancel: can, change: false, early_return: false }, events: [] });
const pol = { id: "p1", school_id: null, school: null, version: 1, effective_from: "2026-01-01", effective_to: null, uses_balance: true, annual_days: 21, count_mode: "work", max_days: 30, allow_negative: false, created_by: "x", created_at: "2026-01-01T00:00:00Z" };
const perm = (id: string, who: string, can: boolean) => ({ id, employee: who, employee_no: "2" + id, school: "مدرسة الاختبار", kind: "late_arrival", kind_label: "تأخر صباحي", date_from: "2026-11-30", date_to: null, time_from: "08:00", time_to: null, minutes: 45, reason: "موعد طبي", status: "pending_hr", rev: 1, requested_at: "2026-11-29T05:00:00Z", manager: "أ. خالد", manager_by: "أ. خالد", hr_by: null, decision_reason: null, can: { decide: can, cancel: can } });
const shift = { id: "sh1", name: "الدوام الصباحي", school_id: "1", school: "مدرسة الاختبار", start_time: "07:00:00", end_time: "14:00:00", night: false, grace_in_min: 10, grace_out_min: 0, break_min: 30, is_active: true, used: true, assigned: 12 };
const brow = (id: string, who: string, st: string, can: boolean) => ({ employee_id: "e" + id, employee: who, employee_no: "3" + id, school: "مدرسة الاختبار", date: "2026-11-29", status: st, shift: "الدوام الصباحي", first_in: "2026-11-29T04:05:00Z", last_out: null, late_min: st === "late" ? 22 : 0, early_min: 0, worked_min: 0, punches: 1, duplicates: 0, closed: false, can_record: can });
const run = (can: boolean) => ({ id: "r1", month: "2026-11-01", status: "finance_review", version: 2, rev: 3, totals: { employees: 42, gross: 285000, deductions: 21400, net: 263600, blocked: 1, excluded: 0, exceptions: 0, employer_gosi: 18000 }, notes: [], prepared_by: "سارة", prepared_at: "2026-11-27T06:00:00Z", submitted_by: "سارة", reviewed_version: null, reviewed_by: "", approved_by: "", approved_version: null, return_reason: null, published_at: null, posting_status: "pending_link", posting_ref: null, payment_status: "pending_link", payment_ref: null, link: false, can: { prepare: can, submit: can, review: can, return: can, approve: can, publish: can, post: false, pay: false } });
const dec = (id: string, who: string, can: boolean) => ({ id, employee_id: "e" + id, employee: who, employee_no: "4" + id, item: "مكافأة تميز", kind: "earning", amount: 1500, hours: null, category: "bonus", mode: "once", from_month: "2026-11-01", to_month: null, reason: "أداء متميز", status: "draft", rev: 1, created_by: "سارة", approved_by: "", cancel_reason: null, can: { approve: can, cancel: can } });
const adv = (can: boolean) => ({ id: "a1", employee_id: "e1", employee: "ماجد العتيبي", employee_no: "501", school: "مدرسة الاختبار", amount: 6000, installments: 6, installment_amount: 1000, start_month: "2026-12-01", reason: "ظرف طارئ", self_request: false, status: "requested", rev: 1, requested_by: "سارة", requested_at: "2026-11-25T06:00:00Z", decided_by: "", decided_at: null, decision_reason: null, payment_status: "pending", payment_ref: null, paid_at: null, outstanding: 6000, repaid: 0, moves: [], can: { approve: can, pay: false, cancel: can } });
const batch = (can: boolean) => ({ id: "b1", kind: "leave", title: "أرصدة الإجازات الافتتاحية 2026", source_ref: "opening.xlsx", source_rows: 40, source_total: 840, row_count: 40, skipped: 0, total: 840, by_school: { "مدرسة الاختبار": { rows: 40, total: 840 } }, status: "prepared", rev: 1, prepared_by: "سارة", prepared_at: "2026-11-26T06:00:00Z", approved_by: null, approved_at: null, cancel_reason: null, matches: true, rows: [], can: { approve: can, cancel: can } });
const asset = (can: boolean) => ({ id: "as1", school_id: "1", school: "مدرسة الاختبار", name: "حاسوب محمول Dell", category: "device", serial: "DL-2291", notes: null, status: "assigned", can_manage: can, open: { id: "cu1", employee_id: "e1", employee: "نورة العتيبي", handed_at: "2026-09-01T06:00:00Z", condition_out: "جيدة", ack_at: null, closed_at: null, outcome: null, condition_in: null, close_note: null }, history: [] });
const ec = (v: boolean, m: boolean) => ({ view: v, manage: m, approve: false, convert: false, export: m, org: m, sensitive: m, assign: false, review: false, publish: false, evaluator: false, evidence: false });
const ext = (m: boolean, on = true) => ({ owner: m, hr: true, items: [{ ext: "housing", enabled: on, reason: null, by: null, at: "2026-10-01T00:00:00Z" }, { ext: "insurance", enabled: on, reason: null, by: null, at: "2026-10-01T00:00:00Z" }], housing: ec(true, m), housing_schools: S, insurance: ec(true, m), insurance_schools: S });
const cat = [
  { key: "HR-01", title: "ملخص الإجازات", sec: "leave", source: "طلبات الإجازة", filters: ["school", "status", "from", "to"], rule: "حسب نطاقك", status: "ready", can_export: false, can_print: false },
  { key: "HR-07", title: "مسير الرواتب الشهري", sec: "payroll", source: "المسيرات", filters: ["month"], rule: "بعد المراجعة المالية", status: "ready", can_export: false, can_print: false },
  { key: "HR-12", title: "وثائق التأمين", sec: "insurance", ext: "insurance", source: "التأمين الطبي", filters: [], status: "ext_off", can_export: false, can_print: false },
  { key: "HR-15", title: "تقرير غير مرتبط", sec: "x", source: "—", filters: [], unavailable: "مصدر البيانات غير جاهز بعد", status: "unavailable", can_export: false, can_print: false },
];
const rep = { key: "HR-01", title: "ملخص الإجازات", columns: ["الموظف", "النوع", "الأيام", "الحالة"], rows: [["نورة العتيبي", "إجازة سنوية", 5, "approved"], ["ماجد خالد", "إجازة مرضية", 2, "pending_hr"]], count: 2, totals: { days: 7 }, note: "الأرقام حسب الطلبات المعتمدة وبانتظار الاعتماد." };

const common = (e: boolean): Record<string, unknown> => ({
  hr_me: { enabled: true, owner: e, org_wide: e, schools: [{ id: "1", name: "مدرسة الاختبار", create: e }], me: "e0", team: true },
  hr_leave_caps: { enabled: true, settings_admin: e, team: true, caps: { view: true, approve: e, balances: e, settings: e, export: false } },
  hr_leave_list: [lv("1", "نورة العتيبي", "pending_hr", e), lv("2", "ماجد خالد", "approved", e)],
  hr_leave_team: [lv("3", "هند الشهري", "pending_manager", false)],
  hr_leave_setup: { work_days: [0, 1, 2, 3, 4], updated_at: null, can_edit: e, schools: S, types: [{ id: "t1", name: "إجازة سنوية", is_active: true, policies: [pol] }] },
  hr_leave_balances: [{ employee_id: "e1", employee: "نورة العتيبي", employee_no: "101", school: "مدرسة الاختبار", type_id: "t1", type: "إجازة سنوية", year: 2026, granted: 21, adjusted: 0, taken: 5, balance: 16, pending: 0 }],
  hr_perm_list: [perm("1", "فيصل الحربي", e)],
  hr_att_caps: { enabled: true, settings_admin: e, team: true, caps: { view: true, record: e, correct: e, settings: e, close: e, export: false } },
  hr_att_board: { date: "2026-11-29", closed: [{ school_id: "1", school: "مدرسة الاختبار", closed: false, can_close: e, log: [] }], rows: [brow("1", "نورة العتيبي", "present", e), brow("2", "ريم القحطاني", "late", e)] },
  hr_att_corr_list: [], hr_att_report: [], hr_att_assignments: [], hr_att_unassigned: [], hr_att_sites_list: [], hr_att_team: [],
  hr_att_device_rotate: { id: "dev-uuid-1", secret: "FAKE-SECRET-FOR-RENDER" },
  adms_overview: { bound: true, bridge_org_id: "org-9", cursor: 42, last_health_at: null, last_sync_at: "2026-11-29T09:00:00Z", last_sync_items: 3, last_error: null, last_error_at: null, processing_enabled: true, states: { stored: 2, processed: 10 }, schools: [{ id: "1", name: "مدرسة الاختبار" }], admin_sites: [], legacy_devices: [{ id: "d1", name: "جهاز البوابة", serial_no: "SN123", linked: false }], sites: [{ id: "bs1", name: "البوابة الرئيسية", mode: "x", active: true, removed: false, school_id: "1", admin_site_id: null, linked_at: null }], devices: [{ id: "bd1", site_id: "bs1", name: "ZK-1", serial_no: "ZK123", model: "x", active: true, removed: false, last_contact_at: "2026-11-29T09:00:00Z", last_punch_at: null, legacy_device_id: null, unmatched: 1, pins: 4 }] },
  adms_events_list: { total: 1, rows: [{ event_id: "e1", device_name: "ZK-1", device_pin: "17", raw_device_time: "2026-11-29 07:01:00", received_at: "2026-11-29T04:02:00Z", state: "stored", receipt_id: "r-abc", quality: "ok" }] },
  hr_att_setup: { can_edit: e, work_days: [0, 1, 2, 3, 4], allow_self_punch: true, require_location: false, schools: S, shifts: [shift], holidays: [{ id: "h1", date: "2026-12-02", name: "إجازة رسمية", school: null }], devices: [{ id: "d1", name: "جهاز البوابة", school_id: "1", school: "مدرسة الاختبار", serial_no: "SN123", is_active: true, last_seen_at: "2026-11-29T10:00:00Z", unmatched: 2 }] },
  hr_money_caps: { enabled: true, owner: e, link: false, money: { view: true, draft: e, approve: e, items: e, export: false }, pay: { view: true, prepare: e, finance_review: e, approve: e, post: false, pay: false, export: false } },
  hr_pay_runs: [run(e)], hr_decision_list: [dec("1", "ريم القحطاني", e)], hr_advance_list: [adv(e)], hr_money_people: [],
  hr_pay_setup: { items: [{ id: "i1", name: "بدل سكن", kind: "earning", is_active: true }], leave_types: [], unpaid_leave_types: [], day_divisor: 30, finance_link: null, link_by: "", link_at: null, can_items: e, can_settings: e },
  hr_pay_policies_list: { current: { proration: null, gosi: null, overtime: null, eos: null, unpaid_leave: null }, history: [], can_edit: e, allow_partial_exception: false, exc_by: null, exc_at: null, exc_reason: null, is_owner: e, leave_types: [] },
  hr_open_list: [batch(e)],
  hr_asset_caps: { hr: e, schools: [{ id: "1", name: "مدرسة الاختبار", manage: e, export: false }] },
  hr_asset_list: [asset(e)],
  hr_ext_list: ext(e),
  hr_hs_list: [{ id: "hp1", name: "مجمع الواحة", kind: "compound", address: "حي النخيل", notes: null, active: true, school_id: "1", school: "مدرسة الاختبار", can_manage: e, units: [{ id: "u1", label: "شقة 3", capacity: 2, active: true, occupants: [{ stay_id: "st1", employee_id: "e1", employee: "نورة العتيبي", employee_no: "101", start_date: "2026-09-01" }] }] }],
  hr_hs_history: [],
  hr_in_overview: { can_org: e, integration: "none", companies: [{ id: "c1", name: "بوبا العربية", contact: null, active: true }], policies: [{ id: "ip1", policy_no: "POL-2026-77", company_id: "c1", company: "بوبا العربية", start_date: "2026-01-01", end_date: "2026-12-31", alert_days: 60, renewal_of: null, renewed: false, state: "expiring", classes: [{ id: "k1", name: "الفئة ب", coverage: "تنويم وعيادات", annual_limit: 250000 }], members: 18 }] },
  hr_in_members: [{ id: "m1", kind: "employee", employee_id: "e1", employee: "نورة العتيبي", employee_no: "101", school: "مدرسة الاختبار", policy_id: "ip1", policy_no: "POL-2026-77", company: "بوبا العربية", class: "الفئة ب", coverage: "تنويم وعيادات", annual_limit: 250000, dep_name: null, dep_relation: null, dep_national_id: null, dep_birth: null, member_no: "M-1", start_date: "2026-01-01", end_date: "2026-12-31", status: "active" }],
  hr_ext_people: [{ id: "e1", name: "نورة العتيبي", employee_no: "101", job_title: "معلمة" }],
  hr_leave_get: { ...lv("1", "نورة العتيبي", "pending_hr", e), events: [{ at: "2026-11-28T06:00:00Z", action: "request", reason: null, by: "نورة العتيبي" }, { at: "2026-11-28T09:00:00Z", action: "manager:approve", reason: null, by: "أ. خالد" }] },
  hr_pay_run_get: { ...run(e), policies: { proration: null, gosi: null, overtime: null, eos: null, unpaid_leave: null }, allow_partial_exception: false, lines: [{ id: "l1", employee_id: "e1", employee: "نورة العتيبي", employee_no: "101", school: "مدرسة الاختبار", status: "ok", items: [{ kind: "earning", label: "الراتب الأساسي", amount: 8000, source: "contract" }, { kind: "deduction", label: "التأمينات", amount: 780, source: "gosi" }], gross: 8000, deductions: 780, net: 7220, currency: "SAR", blockers: [], notes: [], exclude_reason: null, exception: null, resolution: null }], versions: [{ version: 2, by: "سارة", at: "2026-11-27T06:00:00Z" }], events: [] },
  hr_report_catalog: cat, hr_report: rep,
});
import { SubScreen } from "../components/teacher/TInner";
import { HrTeamSection } from "../screens/teacher/hr/HrTeam";
export const HR_B_CASES: Record<string, D> = {};
const NAMES: [string, string][] = [["leave", "hr_leave"], ["att", "hr_attendance"], ["pay", "hr_payroll"], ["open", "hr_opening"], ["assets", "hr_assets"], ["housing", "hr_housing"], ["ins", "hr_insurance"], ["rep", "hr_reports"], ["team", "team_leave"]];
for (const [n] of NAMES) { HR_B_CASES[`hb-${n}`] = { NOW: null, MOCKS: common(true) }; HR_B_CASES[`hb-${n}-v`] = { NOW: null, MOCKS: common(false) }; }
HR_B_CASES["hb-tteam"] = { NOW: null, MOCKS: { ...common(true), hr_team: [{ id: "t1", employee_no: "301", full_name: "هند الشهري", job_title: "معلمة", school: "مدرسة الاختبار", status: "active" }, { id: "t2", employee_no: "302", full_name: "فيصل الحربي", job_title: "معلم", school: "مدرسة الاختبار", status: "suspended" }] } };
HR_B_CASES["hb-housing-off"] = { NOW: null, MOCKS: { ...common(true), hr_ext_list: ext(true, false) } };
/** returns the screen element for a case name, or null. */
export const hrbScreen = (name: string, onBack: () => void): React.ReactNode | null => {
  if (name === "hb-tteam") return <SubScreen title="ملفي الوظيفي" onBack={onBack}><HrTeamSection org="org" onOpen={() => undefined} /></SubScreen>;
  const m = name.match(/^hb-([a-z]+)(-v|-off)?$/); if (!m) return null;
  const k = NAMES.find(([n]) => n === m[1])?.[1]; const C = k ? HR_B_SCREENS[k] : null;
  return C ? <C onBack={onBack} /> : null;
};
