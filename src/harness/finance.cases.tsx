/** حالات harness لمسار ws/13 (مالية/مشتريات). لا يعدّل Preview.tsx: يلتف على fetch قبله ويعرض حالاته فقط. */
import "../theme/installScale";
import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { AuthPreviewContext } from "../hooks/useAuth";
import Preview from "./Preview";
import { ProcurementScreen } from "../screens/staff/finance/ProcurementScreen";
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
RPC["f-pc-cust"] = RPC["f-pc"]!;
RPC["f-sf-view"] = { ...RPC["f-sf"]!, sf_get: { ...(RPC["f-sf"]!["sf_get"] as object), caps: { collect: false, setup: false, transport: false, discount: false } } };
const NAME = typeof window !== "undefined" ? window.location.hash.replace("#", "").split(":")[0] ?? "" : "";
const prev = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(typeof input === "string" ? input : (input as Request).url ?? input);
  const m = url.match(/\/rest\/v1\/rpc\/(\w+)/);
  const set = RPC[NAME];
  if (m && set && m[1]! in set) return Promise.resolve(new Response(JSON.stringify(set[m[1]!] ?? null), { status: 200, headers: { "content-type": "application/json" } }));
  if (set && /\/rest\/v1\/academic_years\?/.test(url)) return Promise.resolve(new Response(JSON.stringify([{ id: "y1", name: "1448/1449", is_current: true, start_date: "2026-08-20" }]), { status: 200, headers: { "content-type": "application/json" } }));
  return prev(input as never, init);
}) as typeof fetch;

const ctx = { key: "s", role: "principal", personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "مدير المدرسة" };
const noop = () => undefined;
const SFV: Record<string, string> = { "f-sf-accounts": "accounts", "f-sf-collect": "collect", "f-sf-receipts": "receipts", "f-sf-arrears": "arrears", "f-sf-buses": "buses" };
export default function Entry() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  if (!NAME.startsWith("f-")) return <Preview />;
  const perms = NAME === "f-sf-off" ? {} : { "student_finance.view": true };
  const role = NAME.startsWith("f-pc") ? "branch_manager" : "principal";
  const auth = { status: "signedIn", session: { user: { id: "u1" } }, fullName: "عبدالله الراشد", contexts: [{ ...ctx, role }], active: { ...ctx, role }, mustChoose: false, contextsLoading: false, contextsError: false, contextFailure: null, perms, switching: false, can: (k: string) => !!(perms as Record<string, boolean>)[k], chooseContext: async () => undefined, reloadContexts: async () => undefined, signOut: async () => true } as never;
  return (
    <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: "rtl" } as object)}>{ok || err ? (
      <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={auth}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>
        {NAME.startsWith("f-pc") ? <ProcurementScreen onBack={noop} {...(NAME === "f-pc-cust" ? { initialTab: "custodies" } : {})} /> : <StudentFinanceScreen onBack={noop} {...(SFV[NAME] ? { initialView: SFV[NAME] } : {})} {...(NAME === "f-sf-file" || NAME === "f-sf-view" ? { initialStudent: { id: "s1", collect: false } } : NAME === "f-sf-pay" ? { initialStudent: { id: "s1", collect: true } } : {})} />}
      </View></AuthPreviewContext.Provider></FontSetContext.Provider>) : <View />}</View></SafeAreaProvider>
  );
}
