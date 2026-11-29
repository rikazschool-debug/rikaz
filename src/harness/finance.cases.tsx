/** حالات harness لمسار ws/13 (مالية/مشتريات). لا يعدّل Preview.tsx: يلتف على fetch قبله ويعرض حالاته فقط. */
import { ExpenseForm } from "../screens/staff/finance/ProcurementForms";
import { StatementView } from "../screens/staff/finance/StatementView";
import "../theme/installScale";
import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { AuthPreviewContext } from "../hooks/useAuth";
import Preview from "./Preview";
import { ProcurementScreen } from "../screens/staff/finance/ProcurementScreen";
import { DiscountSheet, TransportSheet, CreditSheet } from "../screens/staff/finance/StudentFileActions";
import { REPORTS, ReportView } from "../screens/staff/finance/SfReports";
import { GuardianFamilyFinance } from "../screens/guardian/GuardianFamilyFinance";
import { GuardianGuidance } from "../screens/guardian/GuardianGuidance";
import { GiftedFamilyInbox } from "../screens/staff/care/GiftedFamilyInbox";
import { StudentFinanceScreen } from "../screens/staff/finance/StudentFinanceScreen";

const bal = (gross: number, discount: number, recorded: number) => ({ gross, discount, net: gross - discount, recorded, remaining: gross - discount - recorded, credit: 0 });
const ob = (id: string, kind: string, term: number, b: ReturnType<typeof bal>) => ({ id, term, kind, status: "pending", original: b.gross, amount: b.net, manual_override: false, year_id: "y1", balance: b });
const OBS = [ob("o1", "tuition", 1, bal(9000, 900, 4000)), ob("o2", "tuition", 2, bal(9000, 900, 0)), ob("o3", "transport", 1, bal(1500, 0, 1500))];
const ME = (caps: Record<string, string | null>) => ({ enabled: true, is_owner: false, me: "u1", limit: null, caps: { view: null, create: null, edit: null, review: null, approve: null, disburse: null, cancel: null, export: null, settings: null, ...caps }, schools: [{ id: "1", name: "مدرسة الاختبار" }], create_schools: caps["create"] ? ["1"] : [], categories: [{ id: "c1", name: "قرطاسية" }], settings: { vat_rate: 15, vat_inclusive: false, require_attachment: true, block_overdue: false, low_balance: 500, purchase_request_above: null, due_soon_days: 7, rev: 1 } });
const CUST = { total: 2, rows: [
  { id: "c1", ref: "ع-0001", purpose: "مستلزمات المختبر", status: "disbursed", overdue: false, amount: 5000, holder: "أحمد الغامدي", school: "مدرسة الاختبار", settle_due: "2026-12-20" },
  { id: "c2", ref: "ع-0002", purpose: "ضيافة اجتماع", status: "submitted", overdue: false, amount: 1200, holder: "سلمان الدوسري", school: "مدرسة الاختبار", settle_due: null },
] };
const RPC: Record<string, Record<string, unknown>> = {
  "f-pc": { pc_me: ME({ view: "branch", create: "own", edit: "own", cancel: "own" }), pc_custody_list: CUST, pc_tasks: { ack: [], custody_decide: [], custody_disburse: [], expense_decide: [], transfer_accept: [], request_decide: [], topup_disburse: [], settle_close: [], due_soon: [], refund_decide: [] }, pc_my_needs: [], pc_summary: { by_school: [], by_holder: [], book: 0, open: 0 } },
  "f-pc-view": { pc_me: ME({ view: "branch" }), pc_custody_list: CUST, pc_tasks: {}, pc_my_needs: [] },
  "f-pc-off": { pc_me: { ...ME({}), enabled: false } },
  "f-sf": { sf_can: true, sf_pending_creation: 3, sf_search_index: { s1: "منى العتيبي 1012345678", s2: "خالد الحربي 1098765432" },
    sf_dashboard: { tuition: 180000, transport: 30000, discount: 12000, sibling: 4000, net: 198000, recorded: 120000, previous_collected: 5000, cash: 118000, today: 2500, month: 31000, remaining: 78000, previous_remaining: 9000, overdue: 21000, previous_overdue: 6000, paid_full: 40, paid_partial: 22, unpaid: 15, exempt: 3, previous_students: 7, monthly: [{ month: "2026-11", amount: 31000 }], daily: [] },
    sf_report: { students: [
      { id: "s1", name: "منى العتيبي", national_id: "1012345678", grade: "الابتدائية — الثالث", placed: true, previous: 0, previous_credit: 0, overdue: true, obligations: OBS },
      { id: "s2", name: "خالد الحربي", national_id: "1098765432", grade: "المتوسطة — الأول", placed: true, previous: 800, previous_credit: 0, overdue: false, obligations: [ob("o9", "tuition", 1, bal(9000, 0, 9000))] } ] },
    sf_arrears: [{ obligation_id: "o1", student_id: "s1", name: "منى العتيبي", grade: "الثالث", section: "أ", kind: "tuition", term: 1, state: "overdue", balance: bal(9000, 900, 4000), due_date: "2026-10-01", days_late: 59, previous: false }],
    sf_receipts: [{ id: "r1", number: "س-000123", status: "active", year_amount: 4000, snapshot: { paid_at: "2026-11-20", amount: 4000, method: "bank", ref: "TR-8841", student: { name: "منى العتيبي" }, school: "مدرسة الاختبار" } }],
    sf_bus_occupancy: [{ bus_id: "b1", code: "باص 1", plate: "أ ب ج 1234", capacity: 40, students: 31, round_trip: 25, outbound: 4, return: 2, free_out: 9, free_ret: 9 }],
    sf_get: { student: { name: "منى العتيبي", placed: true }, caps: { collect: true, setup: false, transport: false, discount: false }, years: [{ id: "y1", name: "1448/1449", is_current: true }], obligations: OBS, previous: [], credit_moves: [], transport: [], discounts: [], collections: [{ id: "k1", amount: 4000, method: "bank", paid_at: "2026-11-20", ref: "TR-8841", status: "pending_accounting" }], summary: { annual: bal(19500, 1800, 5500) }, events: [] },
    sf_student_receipts: [], sf_transfer_files: [], sf_discount_list: [], sf_transport_accounts: [], sf_adjustments: [] },
};
for (const k of ["accounts", "collect", "receipts", "arrears", "buses", "file", "pay"]) RPC[`f-sf-${k}`] = RPC["f-sf"]!;
const FORM = (edit: boolean) => ({ can_edit: edit, default_core: [{ key: "description", label: "البيان", protected: true }, { key: "supplier", label: "المورد", protected: true }, { key: "invoice_no", label: "رقم الفاتورة", required: true }, { key: "notes", label: "ملاحظات", hidden: true }], versions: [{ id: "v1", version: 1, status: "published", published_by: "مدير النظام", core: [{ key: "description", label: "البيان", protected: true }, { key: "supplier", label: "المورد", protected: true }, { key: "invoice_no", label: "رقم الفاتورة", required: true }, { key: "notes", label: "ملاحظات", hidden: true }], fields: [{ key: "f1", label: "رقم أمر الشراء", type: "text", required: true }, { key: "f2", label: "طريقة الدفع", type: "choice", options: ["نقدًا", "تحويل"] }, { key: "f3", label: "صورة أمر الشراء", type: "file", required: false }] }] });
RPC["f-pc-batch"] = { ...RPC["f-pc"]!, pc_form_get: FORM(false), pc_custody_list: CUST };
RPC["f-pc-form"] = { ...RPC["f-pc"]!, pc_form_get: FORM(true), pc_settings_log: [] }; RPC["f-pc-form"]!["pc_me"] = ME({ view: "branch", settings: "org" });
RPC["f-pc-form-ro"] = { ...RPC["f-pc-form"]!, pc_form_get: FORM(false) };
RPC["f-pc-rep"] = { ...RPC["f-pc"]!, pc_report: { total: 2, sums: { count: 5, net: 1200, vat: 180, total: 1380 }, rows: [{ name: "مكتبة الرياض", count: 3, tax_count: 3, net: 900, vat: 135, total: 1035 }, { name: "مؤسسة النور", count: 2, tax_count: 1, net: 300, vat: 45, total: 345 }] } };
RPC["f-pc-rep"]!["pc_me"] = ME({ view: "branch", export: "branch" });
RPC["f-pc-rep-off"] = { ...RPC["f-pc-rep"]!, pc_me: ME({ view: "branch" }) };
RPC["f-pc-cust"] = RPC["f-pc"]!;
RPC["f-sf-view"] = { ...RPC["f-sf"]!, sf_get: { ...(RPC["f-sf"]!["sf_get"] as object), caps: { collect: false, setup: false, transport: false, discount: false } } };
const EXP = [
  { id: "e1", ref: "ف-0001", status: "submitted", rev: 1, purchase_date: "2026-11-10", supplier: "مكتبة الرياض", invoice_no: "INV-77", description: "أدوات مختبر", category: "قرطاسية", net: 400, vat: 60, total: 460, vat_inclusive: false, school: "مدرسة الاختبار" },
  { id: "e2", ref: "ف-0002", status: "approved", rev: 2, purchase_date: "2026-11-12", supplier: "شركة النور", invoice_no: "INV-81", description: "مواد تنظيف", category: "نظافة", net: 200, vat: 30, total: 230, vat_inclusive: false, school: "مدرسة الاختبار" },
];
const CGET = { id: "c1", ref: "ع-0001", purpose: "مستلزمات المختبر", status: "settling", rev: 3, amount: 5000, holder: "أحمد الغامدي", school: "مدرسة الاختبار", schools: ["مدرسة الاختبار"], creator: "المدير", settle_due: "2026-12-20", can: { edit: false, submit: false, decide: false, disburse: false, cancel: false, expense: false, close: false, return_cash: false, ack: false }, bal: { disbursed: 5000, topups: 0, spent: 230, refunds: 0, returned: 0, carried: 0, adjusted: 0, pending: 460, book: 4770, available: 4310 }, moves: [], expenses: EXP, files: [], log: [], overdue_count: 0 };
const CCAPS = { topup: true, purchase: true, settle: true, adjust: false, transfer: true, return_cash: true, carry: true, close: false, carry_targets: [{ id: "c9", ref: "ع-0009", purpose: "ضيافة" }], requests: [{ id: "r1", ref: "ط-0001", kind: "topup", status: "submitted", purpose: "تعزيز", amount: 1000 }], settlement: { ok: false, expenses: { approved: 1, net: 200, vat: 30, total: 230 }, bal: { returned: 0, carried: 0 }, items: [{ key: "pending", ok: false, label: "لا فواتير معلّقة", value: 460 }, { key: "balance", ok: false, label: "الرصيد صفر أو معاد", value: 4310 }] }, closed_by: null };
RPC["f-pc-ops"] = { ...RPC["f-pc"]!, pc_custody_get: CGET, pc_custody_caps: CCAPS, pc_expense_list: { total: 2, sums: {}, rows: EXP } };
RPC["f-pc-ops"]!["pc_me"] = ME({ view: "branch", approve: "branch", export: "branch" });
const SFF = RPC["f-sf"]!["sf_get"] as Record<string, unknown>;
const SFALL = { ...SFF, caps: { collect: true, setup: true, transport: true, discount: true }, available_discounts: [{ id: "d1", name: "خصم موظفي المدرسة", kind: "both", terms: [1, 2], value_type: "percent", value: 10 }], buses: [{ id: "b1", code: "باص 1", plate: "أ ب ج 1234", capacity: 40, op_status: "available" }], previous: [{ carry_id: "p1", year: "1447/1448", school: "مدرسة الاختبار", days_late: 0, obligation: { ...ob("op", "tuition", 2, { ...bal(9000, 0, 9500), remaining: 0, credit: 500 }) } }], discounts: [{ id: "x1", name: "خصم الإخوة", kind: "tuition", term: 1, amount: 900, active: true, manual_override: false }] };
RPC["f-sf-all"] = { ...RPC["f-sf"]!, sf_get: SFALL };
const STM = { ...SFALL, obligations: OBS.map((o) => ({ ...o, created_at: "2026-09-01" })), previous: (SFALL.previous as object[]).map((p) => ({ ...p, direction: "credit", carried_at: "2026-09-01", carried_amount: 500 })), collections: [{ id: "k1", amount: 4000, method: "bank", ref: "TR-8841", status: "active", paid_at: "2026-09-10", created_at: "2026-09-10T08:00:00Z", allocations: [{ obligation_id: "o1", amount: 4000 }] }] };
RPC["f-sf-stmt"] = { ...RPC["f-sf-all"]!, sf_get: STM }; RPC["f-sf-stmt-off"] = { ...RPC["f-sf-all"]!, sf_get: STM, sf_can: false };
RPC["f-pc-exp"] = { ...RPC["f-pc-batch"]!, pc_my_needs: [] };
const CROW = (id: string, sid: string, name: string, dir: string, rem: number, cr: number, carried: boolean) => ({ obligation_id: id, student_id: sid, name, school: "مدرسة الاختبار", year: "1447/1448", term: 1, kind: "tuition", net: 9000, recorded: 9000 - rem, remaining: rem, credit: cr, direction: dir, carried });
RPC["f-sf-carry"] = { ...RPC["f-sf"]!, sf_can: true, sf_org_years: [{ name: "1448/1449", current: true }, { name: "1447/1448" }], sf_carry_preview: [CROW("a1", "s1", "منى العتيبي", "debit", 2500, 0, false), CROW("a2", "s2", "خالد الحربي", "credit", 0, 400, false), CROW("a3", "s3", "سارة القحطاني", "debit", 1200, 0, true)], sf_carry_runs_list: [{ id: "r1", from_key: "1446/1447", to_key: "1447/1448", created_at: "2026-09-01T09:00:00Z", counts: { students: 12, items: 15 }, reason: "إقفال العام ماليًا" }] };
RPC["f-sf-bulk"] = { ...RPC["f-sf"]!, sf_can: true, sf_bulk_preview: { selected: 3, existing: 1, no_price: 1, new_total: 18000, note: "المعاينة من الخادم.", rows: [{ student_id: "s1", name: "منى العتيبي", grade: "الثالث", section: "أ", terms: [1, 2], price: 9000, state: "new" }, { student_id: "s2", name: "خالد الحربي", grade: "الرابع", section: "ب", terms: [1, 2], price: 9000, state: "new" }, { student_id: "s3", name: "سارة القحطاني", grade: "الأول", section: "أ", terms: [], price: 0, state: "no_price" }] } };
RPC["f-sf-pending"] = { ...RPC["f-sf"]!, sf_can: true, sf_pending_creation: [{ student_id: "s1", name: "منى العتيبي", grade: "الثالث", section: "أ", reason: "failed", error: "تعذر الاتصال" }, { student_id: "s3", name: "سارة القحطاني", grade: "الأول", section: "أ", reason: "no_price" }] };
RPC["f-sf-disc"] = RPC["f-sf-all"]!; RPC["f-sf-trans"] = RPC["f-sf-all"]!; RPC["f-sf-credit"] = RPC["f-sf-all"]!; RPC["f-sf-cat"] = RPC["f-sf"]!;
RPC["f-sf-rep"] = { ...RPC["f-sf"]!, sf_obligation_lines: [{ student_id: "s1", name: "منى العتيبي", cls: { stage: "الابتدائية", grade: "الثالث", section: "أ" }, year: "1448/1449", term: 1, kind: "tuition", status: "pending", balance: bal(9000, 900, 4000), previous: false, overdue: true, days_late: 59 }] };
RPC["f-sf-fees"] = { ...RPC["f-sf"]!, sf_can: true, sf_setup: { years: [{ id: "y2", name: "1448/1449", is_current: true }, { id: "y1", name: "1447/1448" }], schools: [{ id: "1", name: "مدرسة الاختبار" }], grades: [{ id: "g1", name: "الأول", stage_id: "st1", stage: "الابتدائية" }, { id: "g2", name: "الثاني", stage_id: "st1", stage: "الابتدائية" }, { id: "g3", name: "الأول المتوسط", stage_id: "st2", stage: "المتوسطة" }], prices: [{ id: "p1", year_id: "y2", kind: "tuition", grade_id: "g1", term1: 6000, term2: 6000, status: "approved", due1: "2026-09-01", school_id: "1" }, { id: "p2", year_id: "y2", kind: "tuition", grade_id: "g2", term1: 5500, term2: 5500, status: "draft" }, { id: "p3", year_id: "y2", kind: "transport", transport_type: "round_trip", term1: 1200, term2: 1200, status: "approved" }], discounts: [{ id: "d1", name: "خصم الإخوة", value_type: "percent", value: 10, kind: "tuition", terms: [1, 2], school_ids: [], stage_ids: [], grade_ids: [], starts: "2026-08-01", ends: "2027-06-30", date_status: "active", year_key: "1448/1449", sibling_min: 2, automatic: true, active: true }] }, sf_reprice_preview: { affected: 2, difference: 1000, credit: 0, rows: [{ obligation_id: "o1", name: "منى العتيبي", term: 1, old_amount: 5500, new_amount: 6000, discount: 0, recorded: 2000, remaining_before: 3500, remaining_after: 4000 }] } };
RPC["f-sf-plinks"] = { ...RPC["f-sf"]!, sf_can: true, fin_pay_get: { banks: [{ bank: "الراجحي", holder: "مدارس ركاز الأهلية", iban: "SA0380000000608010167519" }], links: [{ label: "سداد الرسوم", url: "https://pay.example.sa/rikaz" }], note: "يرجى إرفاق إيصال التحويل.", updated_at: null } };
const OB = (id: string, kind: string, term: number, net: number, rec: number) => ({ id, kind, term, status: "pending", year_id: "y1", balance: { gross: net, discount: 0, net, recorded: rec, remaining: net - rec, credit: 0 } });
const FAMILY = { years: ["1448/1449", "1447/1448"], children: [
  { student: { id: "s1", name: "منى العتيبي", school: "مدرسة الاختبار", placed: true }, updated_at: "2026-11-20T09:00:00Z", year_key: "1448/1449", obligations: [OB("o1", "tuition", 1, 6000, 6000), OB("o2", "tuition", 2, 6000, 2000), OB("o3", "transport", 1, 1200, 0)], transport: [{ active: true, transport_type: "round_trip" }], discounts: [],
    previous: [{ carry_id: "c1", year: "1447/1448", school: "مدرسة الاختبار", days_late: 12, obligation: OB("po", "tuition", 2, 3000, 500) }] },
  { student: { id: "s2", name: "خالد العتيبي", school: "مدرسة الاختبار", placed: false }, updated_at: "2026-11-21T09:00:00Z", year_key: "1448/1449", obligations: [], transport: [], discounts: [], previous: [] }] };
const GRCP = [{ id: "r1", number: "R-0001", student_id: "s1", status: "valid", issued_at: "2026-10-01T09:00:00Z", snapshot: { paid_at: "2026-10-01", amount: 6000, method: "bank", student: { name: "منى العتيبي" }, allocations: [{ kind: "tuition", term: 1, amount: 6000 }] } }];
RPC["f-sf"]!["sf_siblings"] = [{ id: "s1", name: "منى العتيبي", school: "مدرسة الاختبار", stage: "الابتدائية", grade: "الثالث", rank: 1, sibling_discount: 0 }, { id: "s9", name: "ريم العتيبي", school: "فرع البنات", stage: "المتوسطة", grade: "الأول", rank: 2, sibling_discount: 450 }, { id: "s8", name: "سعد العتيبي", school: "مدرسة الاختبار", stage: null, grade: null, rank: null, sibling_discount: 0 }];
RPC["f-g-fin"] = { sf_family: FAMILY, sf_student_receipts: GRCP };
RPC["f-g-guid"] = { edu_family_guidance: [{ id: "g1", date: "2026-11-10", summary: "لاحظنا تحسنًا في التفاعل الصفي خلال الأسبوعين الماضيين.", recommendations: "تشجيع القراءة اليومية لمدة 15 دقيقة.", read: false }, { id: "g2", date: "2026-10-20", summary: "جلسة متابعة سلوكية.", recommendations: "", read: true }] };
RPC["f-gt-inbox"] = { gt_family_inbox: [{ id: "n1", student: "منى العتيبي", kind: "evidence", body: "شاركت في مسابقة الرياضيات الإقليمية.", url: "https://example.com/cert", by_role: "guardian", status: "pending", review_note: null, at: "2026-11-15T10:00:00Z" }, { id: "n2", student: "خالد الحربي", kind: "note", body: "يحب البرمجة ويعمل على مشروع منزلي.", url: null, by_role: "student", status: "rejected", review_note: "يلزم شاهد موثق.", at: "2026-11-01T10:00:00Z" }] };
const NAME = typeof window !== "undefined" ? window.location.hash.replace("#", "").split(":")[0] ?? "" : "";
const prev = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  const set = RPC[NAME];
  if (m && set && m[1]! in set) return Promise.resolve(new Response(JSON.stringify(set[m[1]!] ?? null), { status: 200, headers: { "content-type": "application/json" } }));
  if (set && /\/rest\/v1\/academic_years\?/.test(url)) return Promise.resolve(new Response(JSON.stringify([{ id: "y1", name: "1448/1449", is_current: true, start_date: "2026-08-20" }]), { status: 200, headers: { "content-type": "application/json" } }));
  if (set && /\/rest\/v1\/schools\?/.test(url)) return Promise.resolve(new Response(JSON.stringify([{ id: "1", name: "مدرسة الاختبار" }, { id: "2", name: "فرع البنات" }]), { status: 200, headers: { "content-type": "application/json" } }));
  return prev(input as never, init);
}) as typeof fetch;

const ctx = { key: "s", role: "principal", personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
const noop = () => undefined;
const SFV: Record<string, string> = { "f-sf-accounts": "accounts", "f-sf-collect": "collect", "f-sf-receipts": "receipts", "f-sf-arrears": "arrears", "f-sf-buses": "buses", "f-sf-cat": "reports", "f-sf-carry": "carry", "f-sf-bulk": "bulk", "f-sf-pending": "pending", "f-sf-fees": "fees", "f-sf-plinks": "pay" };
export default function Entry() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  if (!NAME.startsWith("f-")) return <Preview />;
  const noopf = () => undefined;
  const sf = SFALL as never;
  const sheet = (n: React.ReactNode) => <SafeAreaProvider><View style={{ flex: 1, padding: 16, gap: 10 }} {...({ dir: "rtl" } as object)}><FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ status: "signedIn", active: { ...ctx, role: "principal" }, perms: { "student_finance.view": true }, can: () => true, contexts: [], session: null } as never}>{ok || err ? n : null}</AuthPreviewContext.Provider></FontSetContext.Provider></View></SafeAreaProvider>;
  if (NAME === "f-g-fin") return sheet(<GuardianFamilyFinance studentId="s1" onBack={noopf} />);
  if (NAME === "f-g-guid") return sheet(<GuardianGuidance studentId="s1" name="منى العتيبي" onBack={noopf} />);
  if (NAME === "f-gt-inbox") return sheet(<GiftedFamilyInbox school="1" />);
  if (NAME === "f-sf-stmt" || NAME === "f-sf-stmt-off") return sheet(<StatementView id="s1" year="y1" canExport={NAME === "f-sf-stmt"} back={noopf} />);
  if (NAME === "f-pc-exp") return sheet(<ExpenseForm org="1" me={ME({ view: "branch", create: "own", edit: "own" }) as never} initial={{ id: "e1", ref: "م-0007", rev: 1, own_funds: true, custody_id: null, school_id: "s1", description: "أدوات مختبر", supplier: "مكتبة الرياض", files: [{ id: "fl1", name: "فاتورة.pdf" }], custom: { f1: "PO-77", f3: "fl1" }, lines: [{ description: "أنابيب", amount: 300, taxable: true }] }} onDone={noopf} onCancel={noopf} />);
  if (NAME === "f-sf-disc") return sheet(<DiscountSheet f={sf} id="s1" done={noopf} cancel={noopf} />);
  if (NAME === "f-sf-trans") return sheet(<TransportSheet f={sf} id="s1" yearId="y1" done={noopf} cancel={noopf} />);
  if (NAME === "f-sf-credit") return sheet(<CreditSheet f={sf} id="s1" p={(SFALL.previous as never[])[0]} refund={false} done={noopf} cancel={noopf} />);
  if (NAME === "f-sf-rep") return sheet(<ReportView rep={REPORTS.find((r) => r.key === "overdue")!} school="1" year="y1" openStudent={noopf} back={noopf} />);
  const perms = NAME === "f-sf-off" ? {} : { "student_finance.view": true };
  const role = NAME.startsWith("f-pc") ? "branch_manager" : "principal";
  const auth = { status: "signedIn", session: { user: { id: "u1" } }, fullName: "عبدالله الراشد", contexts: [{ ...ctx, role }], active: { ...ctx, role }, mustChoose: false, contextsLoading: false, contextsError: false, contextFailure: null, perms, switching: false, can: (k: string) => !!(perms as Record<string, boolean>)[k], chooseContext: async () => undefined, reloadContexts: async () => undefined, signOut: async () => true } as never;
  return (
    <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: "rtl" } as object)}>{ok || err ? (
      <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={auth}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>
        {NAME.startsWith("f-pc") ? <ProcurementScreen onBack={noop} {...(NAME === "f-pc-cust" ? { initialTab: "custodies" } : NAME.startsWith("f-pc-rep") ? { initialTab: "reports" } : NAME.startsWith("f-pc-form") ? { initialTab: "settings" } : {})} {...(NAME === "f-pc-batch" ? { initialBatch: true } : {})} {...(NAME === "f-pc-ops" ? { initialDetail: { kind: "custody" as const, id: "c1" } } : {})} /> : <StudentFinanceScreen onBack={noop} {...(SFV[NAME] ? { initialView: SFV[NAME] } : {})} {...(NAME === "f-sf-file" || NAME === "f-sf-view" || NAME === "f-sf-all" ? { initialStudent: { id: "s1", collect: false } } : NAME === "f-sf-pay" ? { initialStudent: { id: "s1", collect: true } } : {})} />}
      </View></AuthPreviewContext.Provider></FontSetContext.Provider>) : <View />}</View></SafeAreaProvider>
  );
}
