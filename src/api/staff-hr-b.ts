import { supabase } from "./client";
import "../i18n/dict";
import { localeOf, translate as t } from "../i18n/core";

/**
 * الموارد البشرية (2): الإجازات، حضور الموظفين، القرارات والمسير، الأرصدة الافتتاحية، العهد العينية، السكن، التأمين، التقارير، طلبات الفريق.
 * مصدر الويب: smart-school-management / src/routes/_authenticated/app/hr_.{leave,attendance,payroll,opening,assets,housing,insurance,reports}.tsx و team-leave.tsx
 * وsrc/components/hr/{leave,attendance,money,p10,assets,extensions,pay-policies}.tsx. كل القراءات والكتابات عبر نفس RPCs الويب؛ الخادم هو الحكم.
 */
export const rpc = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};
const clean = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));

/* ---------- تواريخ وأرقام ---------- */
export const riyadhToday = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => new Date(new Date(d + "T00:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);
export const AR_MONTHS: string[] = (() => { const k = ["month.jan", "month.feb", "month.mar", "month.apr", "month.may", "month.jun", "month.jul", "month.aug", "month.sep", "month.oct", "month.nov", "month.dec"]; const a = new Array<string>(12); k.forEach((x, i) => Object.defineProperty(a, i, { get: () => t(x), enumerable: true, configurable: true })); return a; })();
export const mon = (m: string | null | undefined) => {
  const x = /^(\d{4})-(\d{2})/.exec(m ?? "");
  if (!x) return "—";
  const i = Number(x[2]) - 1;
  return i >= 0 && i < 12 ? `${AR_MONTHS[i]} ${x[1]}` : "—";
};
const riyadhYm = (offset: number) => {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const y = Number(p.find((q) => q.type === "year")!.value), mo = Number(p.find((q) => q.type === "month")!.value) - 1 + offset;
  const d = new Date(Date.UTC(y, mo, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
export const thisMonth = () => riyadhYm(0);
export const nextMonth = () => riyadhYm(1);
export const sar = (n: number | string | null | undefined, cur = "SAR") => `${Number(n ?? 0).toLocaleString(localeOf(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur === "SAR" ? t("hr.curSar") : cur}`;
export const tm = (s: string | null | undefined) => (s ? new Date(s).toLocaleTimeString(localeOf(), { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : "—");
export const dtm = (s: string) => new Date(s).toLocaleString(localeOf(), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Riyadh" });
export const mins = (n: number) => (n ? t("hr.hrMin", { h: Math.floor(n / 60), m: n % 60 }) : "0");
export const dt16 = (s: string | null | undefined) => (s ? s.slice(0, 16).replace("T", " ") : "");
/** تحويل الأرقام العربية-الهندية إلى لاتينية (للإدخال). */
export const latin = (s: string) => s.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
export const LTR = (s: string | number | null | undefined) => `\u2066${s ?? ""}\u2069`;

/* ---------- الإجازات ---------- */
export type LeaveCan = { manager: boolean; hr: boolean; edit: boolean; cancel: boolean; change: boolean; early_return: boolean };
export type LeaveRow = {
  id: string; employee_id: string; employee: string; employee_no: string; school: string | null; type_id: string; type: string;
  start_date: string; end_date: string; actual_end: string | null; days: number; taken: number; note: string | null; status: string; rev: number; requested_at: string;
  manager: string | null; manager_by: string | null; manager_at: string | null; hr_by: string | null; hr_at: string | null; decision_reason: string | null;
  cancel_reason: string | null; cancelled_at: string | null; parent_id: string | null; parent: { start_date: string; end_date: string; days: number } | null;
  open_change: string | null; teacher_days: number; can: LeaveCan; events?: { at: string; action: string; reason: string | null; by: string }[] | null;
};
export type LeavePolicy = { id: string; school_id: string | null; school: string | null; version: number; effective_from: string; effective_to: string | null; uses_balance: boolean; annual_days: number | null; count_mode: "calendar" | "work"; max_days: number | null; allow_negative: boolean; created_by: string | null; created_at: string };
export type LeaveType = { id: string; name: string; is_active: boolean; policies: LeavePolicy[] };
export type LeaveCaps = { enabled: boolean; settings_admin: boolean; team: boolean; caps: Record<"view" | "approve" | "balances" | "settings" | "export", boolean> };
export type LeaveSetup = { work_days: number[] | null; updated_at: string | null; can_edit: boolean; schools: { id: string; name: string }[]; types: LeaveType[] };
export type BalRow = { employee_id: string; employee: string; employee_no: string; school: string | null; type_id: string; type: string; year: number; opening?: number; granted: number; adjusted: number; taken: number; balance: number; pending: number };
export const LV_STATUS: Record<string, string> = { get pending_manager() { return t("hr.lv.pending_manager"); }, get pending_hr() { return t("hr.lv.pending_hr"); }, get returned() { return t("hr.lv.returned"); }, get rejected() { return t("hr.lv.rejected"); }, get approved() { return t("hr.lv.approved"); }, get cancelled() { return t("hr.lv.cancelled"); }, get superseded() { return t("hr.lv.superseded"); } };
export const LV_EVENT: Record<string, string> = { get request() { return t("hr.lvEv.request"); }, get resubmit() { return t("hr.lvEv.resubmit"); }, get "manager:approve"() { return t("hr.lvEv.manager:approve"); }, get "manager:return"() { return t("hr.lvEv.manager:return"); }, get "manager:reject"() { return t("hr.lvEv.manager:reject"); }, get "hr:approve"() { return t("hr.lvEv.hr:approve"); }, get "hr:return"() { return t("hr.lvEv.hr:return"); }, get "hr:reject"() { return t("hr.lvEv.hr:reject"); }, get cancel() { return t("hr.lvEv.cancel"); }, get change() { return t("hr.lvEv.change"); }, get early_return() { return t("hr.lvEv.early_return"); } };
export const WEEKDAYS: string[] = (() => { const k = ["day.sun", "day.mon", "day.tue", "day.wed", "day.thu", "day.fri", "day.sat"]; const a = new Array<string>(7); k.forEach((x, i) => Object.defineProperty(a, i, { get: () => t(x), enumerable: true, configurable: true })); return a; })();
export const daysTxt = (n: number) => t("hr.days", { n: Number(n) });
export const policyTxt = (p: LeavePolicy) => [p.uses_balance ? t("hr.pol.annualEntitlement", { n: Number(p.annual_days) }) : t("hr.pol.noBalanceDeduct"), p.count_mode === "work" ? t("hr.pol.workDaysCounted") : t("hr.pol.calendarDaysCounted"), p.max_days ? t("hr.pol.maxRequest", { n: Number(p.max_days) }) : null, p.allow_negative ? t("hr.pol.allowNegative") : null].filter(Boolean).join(" · ");
export const leaveCaps = (org: string) => rpc<LeaveCaps>("hr_leave_caps", { _org: org });
export const leaveSetup = (org: string) => rpc<LeaveSetup>("hr_leave_setup", { _org: org });
export const leaveList = (org: string, f: Record<string, string>) => rpc<LeaveRow[]>("hr_leave_list", { _org: org, _f: clean(f) });
export const leaveTeam = (org: string) => rpc<LeaveRow[]>("hr_leave_team", { _org: org });
export const leaveGet = (id: string) => rpc<LeaveRow>("hr_leave_get", { _id: id });
export const leaveBalances = (org: string, f: Record<string, string>) => rpc<BalRow[]>("hr_leave_balances", { _org: org, _f: clean(f) });
export const leaveDecide = (id: string, rev: number, decision: "approve" | "return" | "reject", reason?: string) => rpc("hr_leave_decide", { _id: id, _rev: rev, _decision: decision, ...(reason ? { _reason: reason } : {}) });
export const leaveCancel = (id: string, rev: number, reason: string) => rpc("hr_leave_cancel", { _id: id, _rev: rev, _reason: reason });
export const leaveUpdate = (id: string, rev: number, from: string, to: string, note: string) => rpc("hr_leave_update", { _id: id, _rev: rev, _from: from, _to: to, _note: note });
export const leaveChange = (id: string, to: string, reason: string) => rpc("hr_leave_change", { _id: id, _to: to, _reason: reason });
export const leaveReturn = (id: string, rev: number, back: string, reason: string) => rpc("hr_leave_return", { _id: id, _rev: rev, _back: back, _reason: reason });
export const leaveGrant = (org: string, type: string, year: number, school: string | null) => rpc<{ granted: number; skipped: number }>("hr_leave_grant", { _org: org, _type: type, _year: year, _school: school });
export const leaveAdjust = (emp: string, type: string, year: number, days: number, reason: string) => rpc("hr_leave_adjust", { _emp: emp, _type: type, _year: year, _days: days, _reason: reason, _key: `${emp}:${type}:${Date.now()}:${Math.random().toString(36).slice(2)}` });
export const leaveWorkdaysSave = (org: string, days: number[]) => rpc("hr_leave_workdays_save", { _org: org, _days: days });
export const leaveTypeSave = (org: string, id: string | null, name: string, active: boolean) => rpc("hr_leave_type_save", { _org: org, _id: id, _name: name, _active: active });
export const leavePolicySave = (org: string, type: string, p: Record<string, unknown>) => rpc("hr_leave_policy_save", { _org: org, _type: type, _p: p });

/* ---------- الاستئذان بالساعة ---------- */
export type PermRow = { id: string; employee: string; employee_no: string; school: string | null; kind: string; kind_label: string; date_from: string; date_to: string | null; time_from: string | null; time_to: string | null; minutes: number | null; reason: string; status: string; rev: number; requested_at: string; manager: string | null; manager_by: string | null; hr_by: string | null; decision_reason: string | null; can: { decide: boolean; cancel: boolean } };
const pmPair = (v: string, key: string): [string, string] => { const a = [v, ""] as unknown as [string, string]; Object.defineProperty(a, 1, { get: () => t(key), enumerable: true, configurable: true }); return a; };
export const PM_KIND: [string, string][] = [pmPair("late_arrival", "hr.pmKind.late_arrival"), pmPair("early_exit", "hr.pmKind.early_exit"), pmPair("out_return", "hr.pmKind.out_return"), pmPair("mission", "hr.pmKind.mission"), pmPair("absence", "hr.pmKind.absence")];
export const PM_STATUS: Record<string, string> = { get pending_manager() { return t("hr.pm.pending_manager"); }, get pending_hr() { return t("hr.pm.pending_hr"); }, get approved() { return t("hr.pm.approved"); }, get rejected() { return t("hr.pm.rejected"); }, get cancelled() { return t("hr.pm.cancelled"); } };
export const permList = (org: string, f: { team?: boolean; status?: string; kind?: string }) => rpc<PermRow[]>("hr_perm_list", { _org: org, _f: { ...(f.team ? { team: true } : {}), ...(f.status ? { status: f.status } : {}), ...(f.kind ? { kind: f.kind } : {}) } });
export const permDecide = (id: string, rev: number, decision: "approve" | "reject", reason: string | null) => rpc("hr_perm_decide", { _id: id, _rev: rev, _decision: decision, _reason: reason });

/* ---------- حضور الموظفين ---------- */
export type AttDay = { date: string; status: string; shift: string | null; first_in: string | null; last_out: string | null; late_min: number; early_min: number; worked_min: number; punches: number; duplicates: number; closed: boolean };
export type AttCaps = { enabled: boolean; settings_admin: boolean; team: boolean; caps: Record<"view" | "record" | "correct" | "settings" | "close" | "export", boolean> };
export type AttDevice = { id: string; name: string; school_id?: string | null; school?: string | null; serial_no?: string | null; is_active: boolean; last_seen_at?: string | null };
export type AttShift = { id: string; name: string; school_id: string | null; school: string | null; start_time: string; end_time: string; night: boolean; grace_in_min: number; grace_out_min: number; break_min: number; is_active: boolean; used: boolean; assigned: number };
export type AttSetup = { can_edit: boolean; work_days: number[] | null; allow_self_punch: boolean; require_location: boolean; schools: { id: string; name: string }[]; shifts: AttShift[]; holidays: { id: string; date: string; name: string; school: string | null }[]; devices: AttDevice[] };
export type AttEmp = { employee_id: string; employee: string; employee_no: string; school: string | null };
export type BoardRow = AttEmp & AttDay & { can_record: boolean };
export type Board = { date: string; closed: { school_id: string; school: string; closed: boolean; can_close: boolean; log: { action: string; reason: string | null; at: string; by: string | null }[] }[]; rows: BoardRow[] };
export type AttAssign = AttEmp & { id: string; shift: string; shift_id: string; start_date: string; end_date: string | null; live: boolean };
export type AttCorr = AttEmp & { id: string; date: string; kind: string; at: string | null; reason: string; status: string; created_at: string; decided_by: string | null; decision_reason: string | null; can_decide: boolean };
export type AttRep = AttEmp & { present: number; late: number; absent: number; incomplete: number; leave: number; excused: number; late_min: number; early_min: number; worked_min: number };
export type EmpDays = { employee: { employee: string; employee_no: string; school: string | null }; days: AttDay[]; punches: { at: string; source: string; reason: string | null }[] };
export type AttSite = { school_id: string; school: string; lat: number | null; lng: number | null; radius_m: number | null; max_accuracy_m: number | null };
export type TeamAttRow = { employee: string; status: string; first_in: string | null; last_out: string | null; late_min: number; early_min: number };
export const AT_STATUS: Record<string, string> = { get present() { return t("hr.at.present"); }, get late() { return t("hr.at.late"); }, get absent() { return t("hr.at.absent"); }, get incomplete() { return t("hr.at.incomplete"); }, get leave() { return t("hr.at.leave"); }, get off() { return t("hr.at.off"); }, get holiday() { return t("hr.at.holiday"); }, get excused() { return t("hr.at.excused"); }, get no_shift() { return t("hr.at.no_shift"); }, get pending() { return t("hr.at.pending"); } };
export const SOURCE: Record<string, string> = { get manual() { return t("hr.src.manual"); }, get import() { return t("hr.src.import"); }, get device() { return t("hr.src.device"); }, get mobile() { return t("hr.src.mobile"); }, get correction() { return t("hr.src.correction"); } };
export const attCaps = (org: string) => rpc<AttCaps>("hr_att_caps", { _org: org });
export const attBoard = (org: string, date: string, f: Record<string, string>) => rpc<Board>("hr_att_board", { _org: org, _date: date, _f: clean(f) });
export const attEmpDays = (emp: string, from: string, to: string) => rpc<EmpDays>("hr_att_emp_days", { _emp: emp, _from: from, _to: to });
export const attClose = (school: string, date: string) => rpc("hr_att_close", { _school: school, _date: date });
export const attReopen = (school: string, date: string, reason: string) => rpc("hr_att_reopen", { _school: school, _date: date, _reason: reason });
export const attPunchAdd = (emp: string, at: string, reason: string) => rpc<{ duplicate: boolean }>("hr_att_punch_add", { _emp: emp, _at: at, _source: "manual", _reason: reason, _key: `m:${emp}:${at}:${Date.now()}` });
export const attCorrList = (org: string, status: string) => rpc<AttCorr[]>("hr_att_corr_list", { _org: org, _status: status });
export const attCorrDecide = (id: string, ok: boolean, reason: string | null) => rpc("hr_att_corr_decide", { _id: id, _approve: ok, _reason: reason });
export const attReport = (org: string, from: string, to: string, q: string) => rpc<AttRep[]>("hr_att_report", { _org: org, _from: from, _to: to, _f: q ? { q } : {} });
export const attSetup = (org: string) => rpc<AttSetup>("hr_att_setup", { _org: org });
export const attAssignments = (org: string, all = false) => rpc<AttAssign[]>("hr_att_assignments", { _org: org, _f: all ? { all: true } : {} });
export const attUnassigned = (org: string) => rpc<AttEmp[]>("hr_att_unassigned", { _org: org });
export const attShiftSave = (org: string, id: string | null, p: Record<string, unknown>) => rpc("hr_att_shift_save", { _org: org, _id: id, _p: p });
export const attAssign = (org: string, emps: string[], shift: string, from: string, to: string | null) => rpc<{ assigned: number }>("hr_att_assign", { _org: org, _emps: emps, _shift: shift, _from: from, _to: to });
export const attAssignEnd = (id: string, end: string, reason: string) => rpc("hr_att_assign_end", { _id: id, _end: end, _reason: reason });
export const attHolidaySave = (org: string, school: string | null, date: string, name: string) => rpc("hr_att_holiday_save", { _org: org, _school: school, _date: date, _name: name });
export const attHolidayDelete = (id: string) => rpc("hr_att_holiday_delete", { _id: id });
export const attSettingsSave = (org: string, self: boolean, loc: boolean) => rpc("hr_att_settings_save", { _org: org, _self: self, _require_location: loc });
export const attSites = (org: string) => rpc<AttSite[]>("hr_att_sites_list", { _org: org });
export const attSiteSave = (school: string, lat: number, lng: number, radius: number, accuracy: number) => rpc("hr_att_site_save", { _school: school, _lat: lat, _lng: lng, _radius: radius, _accuracy: accuracy });
export const attDeviceToggle = (id: string, on: boolean) => rpc("hr_att_device_toggle", { _id: id, _active: on });
export const attTeam = (org: string, date: string) => rpc<TeamAttRow[]>("hr_att_team", { _org: org, _date: date });

/* ---------- القرارات والسلف والمسير ---------- */
export type PayItem = { kind: "earning" | "deduction"; label: string; amount: number; source: string; ref?: string };
export type Advance = { id: string; employee_id: string; employee?: string; employee_no?: string; school?: string | null; amount: number; installments: number; installment_amount: number; start_month: string; reason: string; self_request: boolean; status: string; rev: number; requested_by: string; requested_at: string; decided_by: string; decided_at: string | null; decision_reason: string | null; payment_status: string; payment_ref: string | null; paid_at: string | null; outstanding: number; repaid: number; moves: { kind: string; month: string; amount: number }[]; can: { approve: boolean; pay: boolean; cancel: boolean } };
export type MoneyCaps = { enabled: boolean; owner: boolean; link: boolean; money: Record<"view" | "draft" | "approve" | "items" | "export", boolean>; pay: Record<"view" | "prepare" | "finance_review" | "approve" | "post" | "pay" | "export", boolean> };
export type Topic = "proration" | "gosi" | "overtime" | "eos" | "unpaid_leave";
export type Pol = { version: number; status: "set" | "not_applicable"; params: Record<string, unknown>; effective_from: string; reason: string; by: string; at: string } | null;
export type RunCan = Record<"prepare" | "submit" | "review" | "return" | "approve" | "publish" | "post" | "pay", boolean>;
export type Run = { id: string; month: string; status: string; version: number; rev: number; totals: { employees?: number; gross?: number; deductions?: number; net?: number; blocked?: number; excluded?: number; exceptions?: number; employer_gosi?: number }; notes: string[]; prepared_by: string; prepared_at: string | null; submitted_by: string; reviewed_version: number | null; reviewed_by: string; approved_by: string; approved_version: number | null; return_reason: string | null; published_at: string | null; posting_status: string; posting_ref: string | null; payment_status: string; payment_ref: string | null; link: boolean; can: RunCan };
export type RunLine = { id: string; employee_id: string; employee: string; employee_no: string; school: string | null; status: string; items: PayItem[]; gross: number; deductions: number; net: number; currency: string | null; blockers: { code: string; msg: string }[]; notes: string[]; exclude_reason: string | null; exception: { kind: string; reason: string; effect: string; by?: string } | null; resolution: { mode: string; reason: string } | null };
export type RunD = Run & { policies: Record<Topic, Pol>; allow_partial_exception: boolean; lines: RunLine[]; versions: { version: number; by: string; at: string }[]; events: { at: string; action: string; reason: string | null; by: string }[] };
export type Dec = { id: string; employee_id: string; employee: string; employee_no: string; item: string; kind: string; amount: number | null; hours: number | null; category: string; mode: string; from_month: string; to_month: string | null; reason: string; status: string; rev: number; created_by: string; approved_by: string; cancel_reason: string | null; can: { approve: boolean; cancel: boolean } };
export type PaySetup = { items: { id: string; name: string; kind: string; is_active: boolean }[]; leave_types: { id: string; name: string }[]; unpaid_leave_types: string[]; day_divisor: number | null; finance_link: string | null; link_by: string; link_at: string | null; can_items: boolean; can_settings: boolean };
export type PayPolList = { current: Record<Topic, Pol>; history: (NonNullable<Pol> & { topic: Topic })[]; can_edit: boolean; allow_partial_exception: boolean; exc_by: string | null; exc_at: string | null; exc_reason: string | null; is_owner: boolean; leave_types: { id: string; name: string }[] };
export const RUN_STATUS: Record<string, string> = { get draft() { return t("hr.run.draft"); }, get finance_review() { return t("hr.run.finance_review"); }, get approved() { return t("hr.run.approved"); } };
export const POST_STATUS: Record<string, string> = { get pending_link() { return t("hr.post.pending_link"); }, get posted() { return t("hr.post.posted"); } };
export const PAY_STATUS: Record<string, string> = { get pending_link() { return t("hr.pay.pending_link"); }, get paid() { return t("hr.pay.paid"); } };
export const ADV_STATUS: Record<string, string> = { get requested() { return t("hr.adv.requested"); }, get approved() { return t("hr.adv.approved"); }, get rejected() { return t("hr.adv.rejected"); }, get cancelled() { return t("hr.adv.cancelled"); }, get closed() { return t("hr.adv.closed"); } };
export const DEC_STATUS: Record<string, string> = { get draft() { return t("hr.dec.draft"); }, get approved() { return t("hr.dec.approved"); }, get cancelled() { return t("hr.dec.cancelled"); } };
export const KIND_L: Record<string, string> = { get earning() { return t("hr.kind.earning"); }, get deduction() { return t("hr.kind.deduction"); } };
export const SRC_L: Record<string, string> = { get contract() { return t("hr.srcL.contract"); }, get decision() { return t("hr.srcL.decision"); }, get advance() { return t("hr.srcL.advance"); }, get leave() { return t("hr.srcL.leave"); }, get overtime() { return t("hr.srcL.overtime"); }, get gosi() { return t("hr.srcL.gosi"); } };
export const CAT_L: Record<string, string> = { get general() { return t("hr.cat.general"); }, get bonus() { return t("hr.cat.bonus"); }, get penalty() { return t("hr.cat.penalty"); }, get promotion() { return t("hr.cat.promotion"); }, get comp_change() { return t("hr.cat.comp_change"); }, get overtime() { return t("hr.cat.overtime"); }, get settlement() { return t("hr.cat.settlement"); } };
export const RUN_EV: Record<string, string> = { get create() { return t("hr.runEv.create"); }, get prepare() { return t("hr.runEv.prepare"); }, get submit() { return t("hr.runEv.submit"); }, get review() { return t("hr.runEv.review"); }, get return() { return t("hr.runEv.return"); }, get approve() { return t("hr.runEv.approve"); }, get publish() { return t("hr.runEv.publish"); }, get post() { return t("hr.runEv.post"); }, get pay() { return t("hr.runEv.pay"); }, get "resolve:exclude"() { return t("hr.runEv.resolve:exclude"); }, get "resolve:confirm"() { return t("hr.runEv.resolve:confirm"); }, get "resolve:clear"() { return t("hr.runEv.resolve:clear"); } };
export const TOPIC_L: Record<Topic, string> = { get proration() { return t("hr.topic.proration"); }, get gosi() { return t("hr.topic.gosi"); }, get overtime() { return t("hr.topic.overtime"); }, get eos() { return t("hr.topic.eos"); }, get unpaid_leave() { return t("hr.topic.unpaid_leave"); } };
export const HOLD_L: Record<Topic, string> = { get proration() { return t("hr.hold.proration"); }, get gosi() { return t("hr.hold.gosi"); }, get overtime() { return t("hr.hold.overtime"); }, get eos() { return t("hr.hold.eos"); }, get unpaid_leave() { return t("hr.hold.unpaid_leave"); } };
export function policySummary(topic: Topic, p: Pol, leaveTypes: { id: string; name: string }[] = []) {
  if (!p) return t("hr.polUnset");
  if (p.status === "not_applicable") return t("hr.polNA");
  const x = p.params as { method?: string; divisor?: number; base?: string; employee_rate?: number; employer_rate?: number; cap?: number | null; nationalities?: string[]; month_days?: number; day_hours?: number; multiplier?: number; basis?: string; types?: string[] };
  if (topic === "proration") return x.method === "calendar" ? t("hr.polActualDays") : t("hr.polFixedMonth", { n: x.divisor ?? 0 });
  if (topic === "gosi") return t("hr.polGosi", { er: x.employee_rate ?? 0, em: x.employer_rate ?? 0, base: x.base === "basic" ? t("hr.baseBasic") : t("hr.baseAllItems") }) + (x.cap ? t("hr.polCap", { cap: x.cap }) : "") + (x.nationalities?.length ? t("hr.polNats", { list: x.nationalities.join(t("adm.listSep")) }) : "");
  if (topic === "overtime") return t("hr.polOvertime", { base: x.base === "basic" ? t("hr.baseBasic") : t("hr.baseMonthlyItems"), md: x.month_days ?? 0, dh: x.day_hours ?? 0, mul: x.multiplier ?? 0 });
  if (topic === "eos") return t("hr.polEos", { basis: x.basis ?? "" });
  return t("hr.polUnpaid", { types: (x.types ?? []).map((id) => leaveTypes.find((l) => l.id === id)?.name ?? t("hr.polType")).join(t("adm.listSep")), div: x.divisor ?? 0 });
}
export const moneyCaps = (org: string) => rpc<MoneyCaps>("hr_money_caps", { _org: org });
export const payRuns = (org: string) => rpc<Run[]>("hr_pay_runs", { _org: org });
export const payRunGet = (id: string) => rpc<RunD>("hr_pay_run_get", { _id: id });
export const payRunCreate = (org: string, month: string) => rpc<string>("hr_pay_run_create", { _org: org, _month: month });
export const payRunAct = (id: string, rev: number, action: string, reason: string | null, ref: string | null) => rpc("hr_pay_run_act", { _id: id, _rev: rev, _action: action, _reason: reason, _ref: ref });
export const payLineResolve = (run: string, rev: number, emp: string, mode: string, reason: string | null) => rpc("hr_pay_line_resolve", { _run: run, _rev: rev, _emp: emp, _mode: mode, _reason: reason });
export const moneyPeople = (org: string) => rpc<{ id: string; full_name: string; employee_no: string }[]>("hr_money_people", { _org: org });
export const paySetup = (org: string) => rpc<PaySetup>("hr_pay_setup", { _org: org });
export const decList = (org: string, status: string) => rpc<Dec[]>("hr_decision_list", { _org: org, _f: status ? { status } : {} });
export const decSave = (org: string, p: Record<string, unknown>) => rpc("hr_decision_save", { _org: org, _p: p });
export const decAct = (id: string, rev: number, action: string, reason: string | null) => rpc("hr_decision_act", { _id: id, _rev: rev, _action: action, _reason: reason });
export const advList = (org: string, status: string) => rpc<Advance[]>("hr_advance_list", { _org: org, _f: status ? { status } : {} });
export const advSave = (org: string, p: Record<string, unknown>) => rpc("hr_advance_save", { _org: org, _p: p });
export const advAct = (id: string, rev: number, action: string, reason: string | null, ref: string | null) => rpc("hr_advance_act", { _id: id, _rev: rev, _action: action, _reason: reason, _ref: ref });
export const payItemSave = (org: string, id: string | null, name: string, kind: string, active: boolean) => rpc("hr_pay_item_save", { _org: org, _id: id, _name: name, _kind: kind, _active: active });
export const paySettingsSave = (org: string, p: Record<string, unknown>) => rpc("hr_pay_settings_save", { _org: org, _p: p });
export const payPolicies = (org: string) => rpc<PayPolList>("hr_pay_policies_list", { _org: org });
export const payPolicySave = (org: string, topic: Topic, p: Record<string, unknown>) => rpc("hr_pay_policy_save", { _org: org, _topic: topic, _p: p });
export const payExceptionSet = (org: string, on: boolean, reason: string) => rpc("hr_pay_exception_set", { _org: org, _on: on, _reason: reason });

/* ---------- الأرصدة الافتتاحية ---------- */
export type PreviewRow = { i: number; employee_no: string; employee: string | null; school: string | null; status: "ok" | "dup" | "error"; errors: string[]; type?: string; year?: number; days?: number; amount?: number; remaining?: number; installment_amount?: number; start_month?: string };
export type OpenBatch = { id: string; kind: string; title: string; source_ref: string; source_rows: number; source_total: number; row_count: number; skipped: number; total: number; by_school: Record<string, { rows: number; total: number }>; status: string; rev: number; prepared_by: string; prepared_at: string; approved_by: string | null; approved_at: string | null; cancel_reason: string | null; matches: boolean; rows: PreviewRow[]; can: { approve: boolean; cancel: boolean } };
export const openList = (org: string, kind: string) => rpc<OpenBatch[]>("hr_open_list", { _org: org, _kind: kind });
export type OpenPreview = { rows: PreviewRow[]; input_rows: number; ok: number; errors: number; duplicates: number; total: number; by_school: Record<string, { rows: number; total: number }> };
export const openPreview = (org: string, kind: string, rows: Record<string, unknown>[]) => rpc<OpenPreview>("hr_open_preview", { _org: org, _kind: kind, _rows: rows });
export const openSave = (org: string, kind: string, p: Record<string, unknown>) => rpc<string>("hr_open_save", { _org: org, _kind: kind, _p: p });
export const openApprove = (id: string, rev: number) => rpc("hr_open_approve", { _id: id, _rev: rev });
export const openCancel = (id: string, rev: number, reason: string) => rpc("hr_open_cancel", { _id: id, _rev: rev, _reason: reason });

/* ---------- العهد العينية ---------- */
export type AssetCustody = { id: string; employee_id: string; employee: string; handed_at: string; condition_out: string; ack_at: string | null; closed_at: string | null; outcome: string | null; condition_in: string | null; close_note: string | null };
export type Asset = { id: string; school_id: string; school: string; name: string; category: string; serial: string | null; notes: string | null; status: string; can_manage: boolean; open: AssetCustody | null; history: AssetCustody[] };
export type AssetCaps = { hr: boolean; schools: { id: string; name: string; manage: boolean; export: boolean }[] };
export const AS_CAT: Record<string, string> = { get device() { return t("hr.asCat.device"); }, get key() { return t("hr.asCat.key"); }, get vehicle() { return t("hr.asCat.vehicle"); }, get furniture() { return t("hr.asCat.furniture"); }, get uniform() { return t("hr.asCat.uniform"); }, get other() { return t("hr.asCat.other"); } };
export const AS_STATUS: Record<string, string> = { get available() { return t("hr.asStatus.available"); }, get assigned() { return t("hr.asStatus.assigned"); }, get lost() { return t("hr.asStatus.lost"); }, get damaged() { return t("hr.asStatus.damaged"); }, get retired() { return t("hr.asStatus.retired"); } };
export const AS_OUT: Record<string, string> = { get returned() { return t("hr.asOut.returned"); }, get transferred() { return t("hr.asOut.transferred"); }, get lost() { return t("hr.asOut.lost"); }, get damaged() { return t("hr.asOut.damaged"); } };
export const assetCaps = (org: string) => rpc<AssetCaps>("hr_asset_caps", { _org: org });
export const assetList = (org: string, school: string, q: string, status: string) => rpc<Asset[]>("hr_asset_list", { _org: org, _school: school || null, _q: q.trim() || null, _status: status || null });
export const assetSave = (org: string, p: { school: string; name: string; category: string; serial: string; notes: string }) => rpc("hr_asset_save", { _org: org, _id: null, _school: p.school, _name: p.name, _category: p.category, _serial: p.serial, _notes: p.notes });
export const assetPeople = (school: string) => rpc<{ id: string; name: string; no: string }[]>("hr_asset_people", { _school: school });
export const assetHand = (asset: string, emp: string, condition: string) => rpc("hr_asset_hand", { _asset: asset, _emp: emp, _condition: condition });
export const assetClose = (custody: string, outcome: string, condition: string, note: string, toEmp: string | null) => rpc("hr_asset_close", { _custody: custody, _outcome: outcome, _condition: condition, _note: note, _to_emp: toEmp });
export const assetSetStatus = (asset: string, status: string, reason: string) => rpc("hr_asset_set_status", { _asset: asset, _status: status, _reason: reason });

/* ---------- السكن والتأمين (امتدادات) ---------- */
type ExtCaps = Record<"view" | "manage" | "approve" | "convert" | "export" | "org" | "sensitive" | "assign" | "review" | "publish" | "evaluator" | "evidence", boolean>;
export type Ext = { owner: boolean; hr: boolean; items: { ext: string; enabled: boolean; reason: string | null; by: string | null; at: string }[]; housing: ExtCaps; housing_schools: { id: string; name: string }[]; insurance: ExtCaps; insurance_schools: { id: string; name: string }[] };
export type ExtPerson = { id: string; name: string; employee_no: string; job_title: string | null };
export const EXT_L: Record<string, string> = { get recruit() { return t("hr.ext.recruit"); }, get performance() { return t("hr.ext.performance"); }, get insurance() { return t("hr.ext.insurance"); }, get housing() { return t("hr.ext.housing"); } };
export const extList = (org: string) => rpc<Ext>("hr_ext_list", { _org: org });
export const extPeople = (school: string, ext: string) => rpc<ExtPerson[]>("hr_ext_people", { _school: school, _ext: ext });
export const extSet = (org: string, ext: string, on: boolean, reason: string) => rpc("hr_ext_set", { _org: org, _ext: ext, _on: on, _reason: reason });

export type Occ = { stay_id: string; employee_id: string; employee: string; employee_no: string; start_date: string };
export type HsUnit = { id: string; label: string; capacity: number; active: boolean; occupants: Occ[] };
export type HsProp = { id: string; name: string; kind: string; address: string | null; notes: string | null; active: boolean; school_id: string; school: string; can_manage: boolean; units: HsUnit[] };
export type HsHist = { id: string; employee: string; employee_no: string; property: string; unit: string; school: string; start_date: string; end_date: string | null; end_kind: string | null; end_reason: string | null; by: string; closed_by: string | null };
export const HS_KIND: Record<string, string> = { get building() { return t("hr.hsKind.building"); }, get apartment() { return t("hr.hsKind.apartment"); }, get compound() { return t("hr.hsKind.compound"); }, get house() { return t("hr.hsKind.house"); } };
export const HS_END: Record<string, string> = { get vacated() { return t("hr.hsEnd.vacated"); }, get moved() { return t("hr.hsEnd.moved"); } };
export const hsList = (org: string) => rpc<HsProp[]>("hr_hs_list", { _org: org });
export const hsHistory = (org: string, f: { state: string; from: string; to: string }) => rpc<HsHist[]>("hr_hs_history", { _org: org, _f: f });
export const hsPropertySave = (org: string, p: Record<string, unknown>) => rpc("hr_hs_property_save", { _org: org, _id: null, _p: p });
export const hsUnitSave = (property: string, p: Record<string, unknown>) => rpc("hr_hs_unit_save", { _property: property, _id: null, _p: p });
export const hsAssign = (unit: string, emp: string, start: string) => rpc("hr_hs_assign", { _unit: unit, _emp: emp, _start: start });
export const hsMove = (stay: string, unit: string, date: string, reason: string) => rpc("hr_hs_move", { _stay: stay, _unit: unit, _date: date, _reason: reason });
export const hsVacate = (stay: string, date: string, reason: string) => rpc("hr_hs_vacate", { _stay: stay, _date: date, _reason: reason });

export type InCls = { id: string; name: string; coverage: string | null; annual_limit: number | null };
export type InPol = { id: string; policy_no: string; company_id: string; company: string; start_date: string; end_date: string; alert_days: number; renewal_of: string | null; renewed: boolean; state: string; classes: InCls[]; members: number };
export type InOv = { can_org: boolean; integration: string; companies: { id: string; name: string; contact: string | null; active: boolean }[]; policies: InPol[] };
export type InMember = { id: string; kind: string; employee_id: string; employee: string; employee_no?: string; school?: string; policy_id: string; policy_no: string; company: string; class: string; coverage: string | null; annual_limit: number | null; dep_name: string | null; dep_relation: string | null; dep_national_id: string | null; dep_birth: string | null; member_no: string | null; start_date: string; end_date: string; end_reason?: string | null; status: string };
export const IN_ST: Record<string, string> = { get active() { return t("hr.inSt.active"); }, get expiring() { return t("hr.inSt.expiring"); }, get pending() { return t("hr.inSt.pending"); }, get expired() { return t("hr.inSt.expired"); }, get ended() { return t("hr.inSt.ended"); } };
export const IN_REL: Record<string, string> = { get spouse() { return t("hr.inRel.spouse"); }, get son() { return t("hr.inRel.son"); }, get daughter() { return t("hr.inRel.daughter"); }, get father() { return t("hr.inRel.father"); }, get mother() { return t("hr.inRel.mother"); }, get other() { return t("hr.inRel.other"); } };
export const inOverview = (org: string) => rpc<InOv>("hr_in_overview", { _org: org });
export const inMembers = (org: string, policy: string, status: string) => rpc<InMember[]>("hr_in_members", { _org: org, _f: { policy, status } });
export const inCompanySave = (org: string, p: Record<string, unknown>) => rpc("hr_in_company_save", { _org: org, _id: null, _p: p });
export const inPolicySave = (org: string, p: Record<string, unknown>) => rpc<string>("hr_in_policy_save", { _org: org, _id: null, _p: p });
export const inPolicyRenew = (policy: string, p: Record<string, unknown>, carry: boolean) => rpc<string>("hr_in_policy_renew", { _policy: policy, _p: p, _carry: carry });
export const inMemberAdd = (cls: string, emp: string, p: Record<string, unknown>) => rpc("hr_in_member_add", { _class: cls, _emp: emp, _p: p });
export const inMemberEnd = (id: string, date: string, reason: string) => rpc<number>("hr_in_member_end", { _id: id, _date: date, _reason: reason });

/* ---------- التقارير ---------- */
export type RepCat = { key: string; title: string; sec: string; ext?: string; source: string; filters: string[]; rule?: string; unavailable?: string; status: "ready" | "ext_off" | "unavailable"; can_export: boolean; can_print: boolean };
export type Rep = { key: string; title: string; columns: string[]; rows: (string | number | boolean | null)[][]; count: number; totals: Record<string, number | string>; note: string | null };
export type HrMe = { enabled: boolean; owner: boolean; org_wide: boolean; schools: { id: string; name: string; create: boolean }[]; me: string | null; team: boolean };
export const hrMe = (org: string) => rpc<HrMe>("hr_me", { _org: org });
export const repCatalog = (org: string) => rpc<RepCat[]>("hr_report_catalog", { _org: org });
export const repRun = (org: string, key: string, f: Record<string, string>, mode: "view" | "export" | "print" = "view") => rpc<Rep>("hr_report", { _org: org, _key: key, _f: f, _mode: mode });
