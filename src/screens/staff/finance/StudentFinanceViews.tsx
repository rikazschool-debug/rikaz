import React, { useMemo, useState } from "react";
import { View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Banknote, Car as Bus, FileText, ReceiptText as Receipt, UserRound } from "../../../lib/icons";
import { AppText, TextField } from "../../../components/ui";
import { SChips, SSearch, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { sfArrears, sfBusOccupancy, sfBusRoster, sfCollect, sfDashboard, sfFileUrl, sfGet, sfList, sfPendingCount, sfReceipts, sfRemind, sfReport, sfCreateTuition, sfOverride, sfReverse, sfSearchIndex, sfSiblings, sfStudentReceipts, sfTransferFiles, sfUploadTransfer, newKey, type Row } from "../../../api/staff-finance";
import { ARREAR_STATE, ADJ_LABEL, COLLECTION_STATUS, EVENT_LABEL, KIND_LABEL, METHODS, METHOD_LABEL, TERM_LABEL, TRANSPORT_LABEL, clsText, cnt, gradeKey, money, norm, num, paymentState, validAllocation, yearLabel, type Balance, type Obligation } from "./sfLabels";
import { Callout, Facts } from "./ui";
import { CreditSheet, DiscountSheet, TransportSheet } from "./StudentFileActions";
import { Linking } from "react-native";
import { todayRiyadh } from "./shared";

const SEARCH_HINT = "بحث باسم الطالب أو ولي الأمر أو الهوية أو الجوال";
const dtm = (v: unknown) => (v ? new Date(String(v)).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", dateStyle: "short", timeStyle: "short" }) : "—");

/** بحث موحد (sf_search_index): اسم الطالب/الهوية + ولي الأمر/جواله؛ نفس تطبيع الويب. */
export function useStudentSearch(school: string) {
  const idx = useLoad(() => sfSearchIndex(school), [school]);
  return (q: string, studentId: unknown, ...fallback: unknown[]) => {
    const t = norm(q.trim()); if (!t) return true;
    const hay = norm([idx.data?.[String(studentId)] ?? "", ...fallback.map((x) => String(x ?? ""))].join(" "));
    return t.split(/\s+/).every((w) => hay.includes(w)) || hay.includes(t);
  };
}

type P = { school: string; year: string; yearName: string; openStudent: (id: string, collect?: boolean) => void };

export const Dashboard: React.FC<P> = ({ school, year, yearName }) => {
  const q = useLoad(() => sfDashboard(school, year), [school, year]);
  const pend = useLoad(() => sfPendingCount(school, year), [school, year]);
  const [tab, setTab] = useState("overview");
  const d = (q.data ?? {}) as Row; const n = (k: string) => num(d[k]);
  const pct = (a: number, b: number) => (b > 0 ? `\u2066${Math.round((Math.min(a, b) * 100) / b)}%\u2069` : "—");
  const groups: { title: string; items: [string, string][] }[] = [
    { title: "الرسوم والمستحقات", items: [["الرسوم الدراسية", money(n("tuition"))], ["رسوم النقل", money(n("transport"))], ["الإجمالي قبل الخصومات", money(n("tuition") + n("transport"))], ["إجمالي الخصومات", money(n("discount"))], ["منها خصم الإخوة", money(n("sibling"))], ["صافي رسوم العام", money(n("net"))]] },
    { title: "التحصيل", items: [["المسدد من رسوم العام", money(n("recorded"))], ["المحصل من الأرصدة السابقة", money(n("previous_collected"))], ["التحصيل النقدي الفعلي", money(n("cash") + n("previous_collected"))], ["تحصيل اليوم", money(n("today"))], ["تحصيل الشهر", money(n("month"))], ["نسبة تحصيل رسوم العام", pct(n("recorded"), n("net"))]] },
    { title: "المتبقي والمتأخرات", items: [["المتبقي من رسوم العام", money(n("remaining"))], ["المتبقي من الأعوام السابقة", money(n("previous_remaining"))], ["إجمالي المتبقي", money(n("remaining") + n("previous_remaining"))], ["إجمالي المتأخرات", money(n("overdue") + n("previous_overdue"))]] },
    { title: "حالات الطلاب", items: [["مسددون بالكامل", cnt(n("paid_full"))], ["مسددون جزئيًا", cnt(n("paid_partial"))], ["غير مسددين", cnt(n("unpaid"))], ["معفيون", cnt(n("exempt"))], ["لم تُنشأ مستحقاتهم", pend.loading ? "…" : pend.error ? "—" : cnt(pend.data ?? 0)], ["لديهم أرصدة سابقة", cnt(n("previous_students"))]] },
  ];
  const hero: [string, string][] = [["صافي رسوم العام", money(n("net"))], ["المحصّل", money(n("cash") + n("previous_collected"))], ["إجمالي المتبقي", money(n("remaining") + n("previous_remaining"))], ["المتأخرات", money(n("overdue") + n("previous_overdue"))]];
  const monthly = ((d["monthly"] as Row[] | undefined) ?? []).slice().reverse();
  const daily = ((d["daily"] as Row[] | undefined) ?? []).slice().reverse();
  return (
    <>
      <SSection title={`المؤشرات المالية — ${yearLabel(yearName)}`} />
      <SChips items={[{ key: "overview", label: "نظرة عامة" }, ...groups.map((g) => ({ key: g.title, label: g.title }))]} value={tab} onChange={setTab} label="أقسام المؤشرات" />
      {q.loading ? <AppText color="#6B7F79">جارٍ تحميل المؤشرات…</AppText> : q.error ? <><Callout>تعذّر التحميل أو لا تملك صلاحية العرض.</Callout><Button title="إعادة المحاولة" onPress={q.reload} /></> : (
        <>
          {tab === "overview" ? <>
            <Facts items={hero} />
            {monthly.length ? <><SSection title="التحصيل الشهري" /><Facts items={monthly.map((m) => [String(m["month"]), money(m["amount"])] as [string, string])} /></> : null}
            {daily.length ? <><SSection title="التحصيل اليومي (آخر 30 يومًا)" /><Facts items={daily.slice(-10).map((x) => [String(x["day"]).slice(5), money(x["amount"])] as [string, string])} /></> : null}
          </> : <Facts items={groups.find((g) => g.title === tab)?.items ?? []} />}
          <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>أرقام تشغيلية من ركاز · المتأخرات بعد تاريخ استحقاق معتمد فقط · استخدام الرصيد الدائن لا يُحتسب تحصيلًا نقديًا · الأرصدة السابقة لا تُضاف إلى رسوم العام</AppText>
        </>
      )}
    </>
  );
};

type Acc = { id: string; name: string; nid: string; grade: string; placed: boolean; previous: number; prevCredit: number; tuition: number; transport: number; discount: number; net: number; recorded: number; remaining: number; credit: number; overdue: boolean; hasObs: boolean };
const STATE: Record<string, string> = { full: "مسدد بالكامل", partial: "مسدد جزئيًا", unpaid: "غير مسدد", none: "بلا مستحقات للعام" };
const stateOf = (a: Acc) => (!a.hasObs || a.net === 0 ? "none" : a.remaining === 0 ? "full" : a.recorded > 0 ? "partial" : "unpaid");

export const Accounts: React.FC<P & { mode: "accounts" | "collect" | "statements"; openStatement?: (id: string) => void }> = ({ school, year, openStudent, mode, openStatement }) => {
  const q = useLoad(() => sfReport(school, year), [school, year]);
  const match = useStudentSearch(school);
  const [search, setSearch] = useState(""); const [st, setSt] = useState(mode === "collect" ? "due" : ""); const [flag, setFlag] = useState(""); const [limit, setLimit] = useState(30);
  const rows = useMemo<Acc[]>(() => (q.data?.students ?? []).map((s: Row) => {
    const obs = ((s["obligations"] ?? []) as { kind: string; status: string; balance: Balance }[]).filter((o) => o.status !== "void");
    const sum = (k: keyof Balance, kind?: string) => obs.filter((o) => !kind || o.kind === kind).reduce((a, o) => a + num(o.balance[k]), 0);
    return { id: String(s["id"]), name: String(s["name"]), nid: String(s["national_id"] ?? ""), grade: String(s["grade"] ?? ""), placed: !!s["placed"], previous: num(s["previous"]), prevCredit: num(s["previous_credit"]), tuition: sum("gross", "tuition"), transport: sum("gross", "transport"), discount: sum("discount"), net: sum("net"), recorded: sum("recorded"), remaining: sum("remaining"), credit: sum("credit"), overdue: !!s["overdue"], hasObs: obs.length > 0 };
  }), [q.data]);
  const shown = rows.filter((r) => match(search, r.id, r.name, r.nid) && (!st || (st === "due" ? r.remaining + r.previous > 0 : stateOf(r) === st))
    && (!flag || (flag === "previous" ? r.previous > 0 : flag === "credit" ? r.credit + r.prevCredit > 0 : flag === "overdue" ? r.overdue : flag === "none" ? !r.hasObs : true)));
  const total = shown.reduce((a, r) => ({ previous: a.previous + r.previous, net: a.net + r.net, discount: a.discount + r.discount, recorded: a.recorded + r.recorded, remaining: a.remaining + r.remaining, credit: a.credit + r.credit + r.prevCredit }), { previous: 0, net: 0, discount: 0, recorded: 0, remaining: 0, credit: 0 });
  return (
    <>
      <SSection title={mode === "collect" ? "التحصيل والسداد" : mode === "statements" ? "كشوف الحسابات" : "الحسابات المالية للطلاب"} />
      <Facts items={[["الأرصدة السابقة", money(total.previous)], ["صافي رسوم العام", money(total.net)], ["الخصومات", money(total.discount)], ["المسدد", money(total.recorded)], ["المتبقي من العام", money(total.remaining)], ["الأرصدة الدائنة", money(total.credit)]]} />
      <SSearch value={search} onChange={(v) => { setSearch(v); setLimit(30); }} placeholder={SEARCH_HINT} label="بحث" />
      <SelectField label="حالة السداد" value={st} onChange={setSt} options={[{ value: "", label: "كل حالات السداد" }, { value: "due", label: "عليهم مبالغ (العام أو سابق)" }, ...Object.entries(STATE).map(([value, label]) => ({ value, label }))]} />
      <SelectField label="تصفية إضافية" value={flag} onChange={setFlag} options={[{ value: "", label: "بدون تصفية إضافية" }, { value: "previous", label: "لديهم رصيد سابق" }, { value: "credit", label: "لديهم رصيد دائن" }, { value: "overdue", label: "لديهم متأخرات" }, { value: "none", label: "بلا مستحقات" }]} />
      <AppText color="#6B7F79" style={{ fontSize: 12 }}>{cnt(shown.length)} طالبًا · أرقام تشغيلية من ركاز؛ الاعتماد المحاسبي الرسمي عبر وافق بعد تفعيل الربط.</AppText>
      <StaffList loading={q.loading} error={q.error} rows={shown.slice(0, limit)} emptyTitle="لا توجد حسابات مطابقة لهذا العام." onRetry={q.reload} render={(r: Acc) => (
        <StaffRow key={r.id} icon={UserRound} tone={r.remaining + r.previous > 0 ? (r.overdue ? "danger" : "amber") : "mint"} title={r.name} onPress={() => (mode === "statements" && openStatement ? openStatement(r.id) : openStudent(r.id))}
          chips={[{ label: STATE[stateOf(r)] ?? "" }, ...(r.overdue ? [{ label: "متأخر", tone: "danger" as const }] : [])]}
          lines={[r.grade || (r.placed ? "—" : "غير مسكّن"), `صافي الرسوم ${money(r.net)} · المسدد ${money(r.recorded)}`, `المتبقي ${money(r.remaining)}${r.previous > 0 ? ` · رصيد سابق ${money(r.previous)}` : ""}`]}>
          {mode === "statements" ? <StaffActions><Button title="كشف الحساب" variant="secondary" onPress={() => openStatement?.(r.id)} /></StaffActions> : r.remaining + r.previous > 0 ? <StaffActions><Button title="سداد" onPress={() => openStudent(r.id, true)} /></StaffActions> : null}
        </StaffRow>
      )} />
      {shown.length > limit ? <StaffActions><Button title={`عرض المزيد (${cnt(shown.length - limit)})`} variant="secondary" onPress={() => setLimit(limit + 30)} /></StaffActions> : null}
    </>
  );
};

export const ReceiptLines = (r: Row): [string, string][] => {
  const s = (r["snapshot"] ?? {}) as Row; const after = (s["after"] ?? {}) as Row; const st = (s["student"] ?? {}) as Row;
  const cls = [st["stage"], st["grade"], st["section"] && `شعبة ${st["section"]}`].filter(Boolean).join(" — ");
  const allocs = ((s["allocations"] ?? []) as Row[]).map((a) => [`${KIND_LABEL[a["kind"]] ?? a["kind"]} — ${TERM_LABEL(Number(a["term"]))}`, money(a["amount"])] as [string, string]);
  return ([
    ["رقم السند", r["number"]], ["تاريخ السداد", s["paid_at"]], ["المدرسة", s["school"]], ["الطالب", st["name"]], ["رقم الهوية", st["national_id"] ?? "—"], ...(cls ? [["الصف", cls]] : []), ...(st["guardian"] ? [["ولي الأمر", st["guardian"]]] : []),
    ["العام الدراسي", s["year"] ? yearLabel(s["year"]) : "—"], ...allocs, ["المبلغ", money(s["amount"])], ["طريقة السداد", METHOD_LABEL[s["method"]] ?? s["method"]], ["الرقم المرجعي", s["ref"] || "—"],
    ["الموظف المسدِّد", s["actor"] || s["payer"] || "—"], ["إجمالي المسدد بعد العملية", money(after["recorded"])], ["المتبقي بعد العملية", money(after["remaining"])], ["ملاحظات", s["notes"] || "—"], ["حالة السند", r["status"] === "cancelled" ? "ملغى" : "ساري"],
  ] as [string, unknown][]).map(([a, b]) => [String(a), String(b ?? "—")] as [string, string]);
};

export const Receipts: React.FC<P> = ({ school, year }) => {
  const [q, setQ] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [method, setMethod] = useState(""); const [allYears, setAllYears] = useState(false);
  const [view, setView] = useState<Row | null>(null);
  const l = useLoad(() => sfReceipts(school, { q, from, to, method, year: allYears || !year ? null : year }), [school, q, from, to, method, allYears, year]);
  const shown = l.data ?? [];
  const yAmt = (r: Row) => (r["status"] === "cancelled" ? 0 : num(r["year_amount"] ?? (r["snapshot"] as Row)?.["amount"]));
  if (view) return (
    <>
      <SSection title={`سند قبض ${String(view["number"])}`} />
      <Facts items={ReceiptLines(view)} />
      <StaffActions><Button title="رجوع" variant="ghost" onPress={() => setView(null)} /></StaffActions>
    </>
  );
  return (
    <>
      <SSection title="سندات القبض الداخلية" />
      <SSearch value={q} onChange={setQ} placeholder="رقم السند أو الرقم المرجعي أو اسم الطالب" label="بحث" />
      <DateField label="من تاريخ" value={from} onChange={setFrom} max={to || undefined} />
      <DateField label="إلى تاريخ" value={to} onChange={setTo} min={from || undefined} />
      <SelectField label="طريقة السداد" value={method} onChange={setMethod} options={[{ value: "", label: "كل الطرق" }, ...METHODS]} />
      <StaffActions><Button title={allYears ? "✓ كل الأعوام الدراسية" : "كل الأعوام الدراسية"} variant={allYears ? "primary" : "secondary"} onPress={() => setAllYears(!allYears)} /></StaffActions>
      <StaffList loading={l.loading} error={l.error} rows={shown} emptyTitle="لا توجد سندات قبض لهذا العام." onRetry={l.reload} render={(r: Row) => {
        const s = (r["snapshot"] ?? {}) as Row; const st = (s["student"] ?? {}) as Row;
        return <StaffRow key={r["id"]} icon={Receipt} tone={r["status"] === "cancelled" ? "danger" : "mint"} title={`${r["number"]} · ${st["name"] ?? ""}`} onPress={() => setView(r)}
          chips={[{ label: r["status"] === "cancelled" ? "ملغى" : "ساري", tone: r["status"] === "cancelled" ? "danger" : "mint" }]} lines={[`${s["paid_at"] ?? ""} · ${METHOD_LABEL[s["method"]] ?? s["method"] ?? ""}`, `مبلغ السند ${money((s["amount"]))}${s["ref"] ? ` · المرجع ${s["ref"]}` : ""}`]} />;
      }} />
      {shown.length > 0 ? <Callout>عدد السندات: {cnt(shown.length)} · {!allYears && year ? "إجمالي المحصّل لهذا العام" : "إجمالي السندات السارية"}: {money(shown.reduce((a: number, r: Row) => a + yAmt(r), 0))}</Callout> : null}
      <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>سندات داخلية من ركاز وليست مستندات محاسبية رسمية.</AppText>
    </>
  );
};

export const Arrears: React.FC<P & { canRemind: boolean }> = ({ school, year, openStudent, canRemind }) => {
  const q = useLoad(() => sfArrears(school, year), [school, year]);
  const match = useStudentSearch(school);
  const [s, setS] = useState(""); const [st, setSt] = useState(""); const [kind, setKind] = useState(""); const [term, setTerm] = useState(""); const [origin, setOrigin] = useState(""); const [limit, setLimit] = useState(30);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const rows = (q.data ?? []).filter((r: Row) => match(s, r["student_id"], r["name"]) && (!st || r["state"] === st) && (!kind || r["kind"] === kind) && (!term || String(r["term"]) === term) && (!origin || (origin === "prev") === !!r["previous"]));
  const total = rows.filter((r: Row) => r["state"] === "overdue").reduce((a: number, r: Row) => a + num((r["balance"] as Row)["remaining"]), 0);
  const overdueIds = rows.filter((r: Row) => r["state"] === "overdue").map((r: Row) => String(r["obligation_id"])).slice(0, 500);
  const remind = async () => {
    if (!(await ask.confirm("إرسال التذكير", `إرسال إشعار تذكير داخل المنصة لأولياء أمور ${cnt(overdueIds.length)} مستحقًا متأخرًا ظاهرًا في القائمة؟ لا يُرسل أكثر من مرة يوميًا لكل مستحق.`, "إرسال التذكير"))) return;
    let msg = "";
    const ok = await run(async () => { const d = (await sfRemind(school, overdueIds)) as Row; const n = num(d["obligations"]); msg = n ? `أُرسل التذكير لـ ${cnt(d["guardians"])} من أولياء الأمور عن ${cnt(n)} مستحقًا.` : "لم يُرسل تذكير جديد: إما أُرسل اليوم مسبقًا أو لا يوجد ولي أمر موثّق بحساب."; }, "تم");
    if (ok && msg) void msg;
  };
  return (
    <>
      {ask.node}{node}
      <SSection title="المستحقات والمتأخرات" />
      <Callout>إجمالي المتأخر: {money(total)} · لا يُعد المستحق متأخرًا إلا بعد تجاوز تاريخ استحقاق معتمد، وتُحسب أيام تأخير الرصيد السابق من تاريخ استحقاقه الأصلي.</Callout>
      <SSearch value={s} onChange={setS} placeholder={SEARCH_HINT} label="بحث" />
      <SelectField label="الحالة" value={st} onChange={setSt} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(ARREAR_STATE).map(([value, label]) => ({ value, label }))]} />
      <SelectField label="النوع" value={kind} onChange={setKind} options={[{ value: "", label: "كل الأنواع" }, { value: "tuition", label: "الرسوم الدراسية" }, { value: "transport", label: "النقل المدرسي" }]} />
      <SelectField label="الفصل" value={term} onChange={setTerm} options={[{ value: "", label: "كل الفصول" }, { value: "1", label: "الفصل الأول" }, { value: "2", label: "الفصل الثاني" }]} />
      <SelectField label="العام" value={origin} onChange={setOrigin} options={[{ value: "", label: "كل الأعوام" }, { value: "cur", label: "العام الحالي" }, { value: "prev", label: "الأعوام السابقة" }]} />
      {canRemind && overdueIds.length > 0 ? <StaffActions><Button title={`إرسال تذكير للمتأخرين (${cnt(overdueIds.length)})`} disabled={busy} onPress={() => void remind()} /></StaffActions> : null}
      <StaffList loading={q.loading} error={q.error} rows={rows.slice(0, limit)} emptyTitle="لا توجد مستحقات مطابقة." onRetry={q.reload} render={(r: Row) => {
        const b = r["balance"] as Row;
        return <StaffRow key={String(r["obligation_id"])} icon={Banknote} tone={r["state"] === "overdue" ? "danger" : "amber"} title={String(r["name"])} onPress={() => openStudent(String(r["student_id"]))}
          chips={[{ label: ARREAR_STATE[String(r["state"])] ?? "", tone: r["state"] === "overdue" ? "danger" : "amber" }]}
          lines={[`${[r["grade"], r["section"]].filter(Boolean).join(" / ")} · ${KIND_LABEL[String(r["kind"])] ?? ""} — ${TERM_LABEL(Number(r["term"]))}${r["previous"] ? ` · رصيد سابق ${yearLabel(r["year"])}` : ""}`,
            `صافي ${money(b["net"])} · المسدد ${money(b["recorded"])} · المتبقي ${money(b["remaining"])}`, `الاستحقاق ${r["due_date"] ?? "—"}${r["days_late"] != null ? ` · تأخير ${cnt(r["days_late"])} يومًا` : ""}`]} />;
      }} />
      {rows.length > limit ? <StaffActions><Button title="عرض المزيد" variant="secondary" onPress={() => setLimit(limit + 30)} /></StaffActions> : null}
    </>
  );
};

type ListKind = "sf_discount_list" | "sf_transport_accounts" | "sf_adjustments";
export const AppliedList: React.FC<P & { kind: ListKind }> = ({ school, year, kind, openStudent }) => {
  const q = useLoad(() => sfList(kind, school, year), [kind, school, year]);
  const match = useStudentSearch(school);
  const [s, setS] = useState(""); const [grade, setGrade] = useState(""); const [term, setTerm] = useState(""); const [k, setK] = useState(""); const [limit, setLimit] = useState(30); const [adj, setAdj] = useState<Row | null>(null);
  const all = q.data ?? [];
  const grades = [...new Set(all.map((r: Row) => gradeKey(r["cls"])).filter(Boolean))].sort() as string[];
  const rows = all.filter((r: Row) => (kind === "sf_adjustments" ? (!s || match(s, r["student_id"], r["name"], r["number"])) && (!k || r["action"] === k) : match(s, r["student_id"], r["name"]) && (!grade || gradeKey(r["cls"]) === grade) && (!term || String(r["term"]) === term)));
  const title = kind === "sf_discount_list" ? "الخصومات المطبقة" : kind === "sf_transport_accounts" ? "حسابات النقل المدرسي" : "التسويات المالية";
  const note = kind === "sf_discount_list" ? "الإجماليات تشمل الخصومات النشطة فقط؛ تعديل الخصم أو إلغاؤه من حساب الطالب ولمدير النظام فقط، ولا يُعاد تطبيق الخصم المستثنى."
    : kind === "sf_transport_accounts" ? "مصدرها اشتراكات النقل نفسها في كشوف الباصات؛ الطالب المعفى يبقى في كشف الباص ما دام اشتراكه نشطًا، وإلغاء الرسوم لا يلغي الاشتراك."
    : "سجل للاطلاع: كل تسوية معتمدة مرتبطة بمستحقها الأصلي ولا تُحذف؛ تنفيذها من حساب الطالب ولمدير النظام فقط. استخدام الرصيد الدائن لا يُحتسب تحصيلًا نقديًا.";
  if (adj) {
    const d = adj; const df = d["old"] == null || d["new"] == null ? null : num(d["new"]) - num(d["old"]);
    return (<>
      <SSection title={`التسوية ${String(d["number"] ?? "")}`} />
      <Facts items={[["الطالب", String(d["name"] ?? "على مستوى المجموعة")], ["المدرسة", String(d["school"] ?? "—")], ["العام الدراسي الأصلي", d["year"] ? yearLabel(d["year"]) : "—"], ["الفصل", d["term"] ? TERM_LABEL(Number(d["term"])) : "—"], ["نوع التسوية", ADJ_LABEL[String(d["action"])] ?? String(d["action"])],
        ["القيمة السابقة", d["old"] == null ? "—" : money(d["old"])], ["القيمة الجديدة", d["new"] == null ? "—" : money(d["new"])], ["الفرق", df == null ? "—" : money(df)], ["السبب", String(d["reason"] || "—")], ["المستخدم المسؤول", String(d["actor"] || "—")], ["التاريخ والوقت", dtm(d["created_at"])]]} />
      <StaffActions><Button title="رجوع" variant="ghost" onPress={() => setAdj(null)} />{d["student_id"] ? <Button title="فتح حساب الطالب" variant="secondary" onPress={() => openStudent(String(d["student_id"]))} /> : null}</StaffActions>
    </>);
  }
  return (
    <>
      <SSection title={title} />
      <Callout>{note}</Callout>
      <SSearch value={s} onChange={setS} placeholder={kind === "sf_adjustments" ? `${SEARCH_HINT} أو رقم التسوية` : SEARCH_HINT} label="بحث" />
      {kind !== "sf_adjustments" ? <>
        <SelectField label="الصف" value={grade} onChange={setGrade} options={[{ value: "", label: "كل الصفوف" }, ...grades.map((g) => ({ value: g, label: g }))]} />
        <SelectField label="الفصل" value={term} onChange={setTerm} options={[{ value: "", label: "كل الفصول" }, { value: "1", label: "الفصل الأول" }, { value: "2", label: "الفصل الثاني" }]} />
      </> : <SelectField label="نوع التسوية" value={k} onChange={setK} options={[{ value: "", label: "كل الأنواع" }, ...Object.entries(ADJ_LABEL).map(([value, label]) => ({ value, label }))]} />}
      <StaffList loading={q.loading} error={q.error} rows={rows.slice(0, limit)} emptyTitle={kind === "sf_discount_list" ? "لا توجد خصومات مطابقة." : kind === "sf_transport_accounts" ? "لا توجد اشتراكات نقل مطابقة." : "لا توجد تسويات مسجلة."} onRetry={q.reload} render={(r: Row, i: number) => {
        if (kind === "sf_discount_list") return <StaffRow key={i} icon={Receipt} tone={r["active"] ? "mint" : "muted"} title={`${r["name"]} · ${r["discount"]}`} onPress={() => openStudent(String(r["student_id"]))} chips={[{ label: r["active"] ? (r["edited"] ? "نشط — معدَّل" : "نشط") : r["obligation_status"] === "void" ? "ملغى مع المستحق" : r["manual_override"] ? "ملغى — مستثنى يدويًا" : "غير نشط", tone: r["active"] ? "mint" : "muted" }]}
          lines={[`${clsText(r["cls"])} · ${yearLabel(r["year"])} · ${TERM_LABEL(Number(r["term"]))}`, `${KIND_LABEL[String(r["fee_kind"])] ?? ""} · ${money(r["amount"])} · ${r["automatic"] ? "تلقائي" : "يدوي"}`]} />;
        if (kind === "sf_transport_accounts") { const b = (r["balance"] ?? {}) as Row; return <StaffRow key={i} icon={Bus} tone={r["overdue"] ? "danger" : "blue"} title={String(r["name"])} onPress={() => openStudent(String(r["student_id"]))}
          lines={[`${clsText(r["cls"])} · الباص ${r["bus"] ?? "—"} · ${TERM_LABEL(Number(r["term"]))}`, r["active"] ? TRANSPORT_LABEL[String(r["transport_type"])] ?? "—" : "غير مشترك", `الرسوم ${money(b["gross"])} · الخصم ${money(b["discount"])} · المسدد ${money(b["recorded"])} · المتبقي ${money(b["remaining"])}`]} />; }
        return <StaffRow key={i} icon={FileText} tone="amber" title={`${r["number"]} · ${ADJ_LABEL[String(r["action"])] ?? r["action"]}`} onPress={() => setAdj(r)} lines={[`${r["name"] ?? "على مستوى المجموعة"} · ${dtm(r["created_at"])}`, `${r["old"] == null ? "" : money(r["old"])} ${r["new"] == null ? "" : `← ${money(r["new"])}`} · ${r["actor"] ?? ""}`]} />;
      }} />
      {rows.length > limit ? <StaffActions><Button title="عرض المزيد" variant="secondary" onPress={() => setLimit(limit + 30)} /></StaffActions> : null}
    </>
  );
};

export const Buses: React.FC<P> = ({ year }) => {
  const [term, setTerm] = useState("1"); const [bus, setBus] = useState<Row | null>(null);
  return (
    <BusesInner year={year} term={term} setTerm={setTerm} bus={bus} setBus={setBus} />
  );
};
const BusesInner: React.FC<{ year: string; term: string; setTerm: (v: string) => void; bus: Row | null; setBus: (b: Row | null) => void }> = ({ year, term, setTerm, bus, setBus }) => {
  const { school } = useSchoolCtx();
  const q = useLoad(() => sfBusOccupancy(school, year, Number(term)), [school, year, term]);
  const r = useLoad(() => (bus ? sfBusRoster(String(bus["bus_id"]), year, Number(term)) : Promise.resolve([] as Row[])), [bus, year, term]);
  const [s, setS] = useState(""); const [t, setT] = useState("");
  if (bus) {
    const rows = (r.data ?? []).filter((x: Row) => (!s || String(x["name"]).includes(s)) && (!t || x["transport_type"] === t));
    return (
      <>
        <SSection title={`كشف طلاب الباص ${String(bus["code"])}`} />
        <SSearch value={s} onChange={setS} placeholder="بحث بالاسم" label="بحث" />
        <SelectField label="نوع الاشتراك" value={t} onChange={setT} options={[{ value: "", label: "كل الأنواع" }, ...Object.entries(TRANSPORT_LABEL).map(([value, label]) => ({ value, label }))]} />
        <StaffList loading={r.loading} error={r.error} rows={rows} emptyTitle="لا يوجد طلاب مشتركون." onRetry={r.reload} render={(x: Row, i: number) => {
          const b = (x["balance"] ?? null) as Row | null; const rem = num(b?.["remaining"]);
          const st = x["exempt"] ? "معفى" : !b ? "لم تُنشأ الرسوم" : rem <= 0 ? "مسدد" : num(b["recorded"]) > 0 ? "مسدد جزئيًا" : "غير مسدد";
          return <StaffRow key={i} icon={Bus} tone="blue" title={String(x["name"])} chips={[{ label: TRANSPORT_LABEL[String(x["transport_type"])] ?? "—" }, { label: st }]} lines={b ? [`الصافي ${money(b["net"])} · المسدد ${money(b["recorded"])} · المتبقي ${money(b["remaining"])}`] : []} />;
        }} />
        <StaffActions><Button title="إغلاق" variant="ghost" onPress={() => setBus(null)} /></StaffActions>
      </>
    );
  }
  return (
    <>
      <SSection title="إشغال الباصات" />
      <SelectField label="الفصل" value={term} onChange={setTerm} options={[{ value: "1", label: "الفصل الأول" }, { value: "2", label: "الفصل الثاني" }]} />
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد باصات مسجلة لهذا الفرع." onRetry={q.reload} render={(b: Row) => (
        <StaffRow key={String(b["bus_id"])} icon={Bus} tone="blue" title={`${b["code"]} ${b["plate"] ?? ""}`} onPress={() => setBus(b)}
          lines={[`السعة ${cnt(b["capacity"])} · الطلاب ${cnt(b["students"])}`, `ذهاب وعودة ${cnt(b["round_trip"])} · ذهاب فقط ${cnt(b["outbound"])} · عودة فقط ${cnt(b["return"])}`, `متاح للذهاب ${cnt(b["free_out"])} · متاح للعودة ${cnt(b["free_ret"] ?? b["free_return"])}`]} />
      )} />
    </>
  );
};
const SchoolCtx = React.createContext<{ school: string }>({ school: "" });
export const SchoolProvider = SchoolCtx.Provider;
const useSchoolCtx = () => React.useContext(SchoolCtx);

/* ------------------------------------------------------------------ ملف الطالب والتحصيل */
type Fin = { student: Row; caps: Record<string, boolean>; years: Row[]; obligations: Obligation[]; previous: Row[]; credit_moves: Row[]; transport: Row[]; discounts: Row[]; collections: Row[]; summary: Record<string, Row>; events: Row[] };
const obLabel = (o: Obligation) => `${KIND_LABEL[o.kind]} — ${TERM_LABEL(o.term)}`;

/** «الإخوة في المجموعة» (sf_siblings): عرض فقط بعلاقات أسرية موثقة؛ خصم الإخوة يحسبه الخادم. */
const Siblings: React.FC<{ id: string; year: string }> = ({ id, year }) => {
  const q = useLoad(() => sfSiblings(id, year), [id, year]);
  const all = (q.data ?? []) as Row[]; const others = all.filter((x) => x["id"] !== id);
  return (
    <>
      <SSection title={`الإخوة في المجموعة · ${cnt(others.length)}`} />
      {q.loading && !q.data ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>جارٍ التحميل…</AppText> : !others.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا يوجد إخوة مسجلون بعلاقة أسرية موثقة.</AppText> : (
        <>
          {!all.find((x) => x["id"] === id)?.["rank"] ? <Callout>هذا الطالب غير مسكّن في فصل لهذا العام، لذلك لا تُنشأ له رسوم ولا يُطبق عليه خصم الإخوة حتى يُسكَّن.</Callout> : null}
          {others.map((x) => (
            <StaffRow key={String(x["id"])} icon={Receipt} tone="muted" title={String(x["name"])}
              lines={[String(x["school"] ?? ""), [x["stage"], x["grade"]].filter(Boolean).join(" — ") || "غير مسكّن هذا العام", x["rank"] ? `الترتيب ${cnt(x["rank"])}` : "لا يُحتسب في خصم الإخوة حتى يُسكَّن في فصل", num(x["sibling_discount"]) > 0 ? `خصم إخوة ${money(x["sibling_discount"])}` : "لا يوجد خصم إخوة مطبق"]} />
          ))}
        </>
      )}
    </>
  );
};

export const StudentFile: React.FC<{ id: string; yearInit: string; startCollect: boolean; school: string; back: () => void }> = ({ id, yearInit, startCollect, back }) => {
  const [year, setYear] = useState<string | undefined>(yearInit || undefined);
  const q = useLoad<Fin>(() => sfGet(id, year || null) as Promise<Fin>, [id, year]);
  const tf = useLoad(() => sfTransferFiles(id), [id]);
  const rc = useLoad(() => sfStudentReceipts(id), [id]);
  const [collecting, setCollecting] = useState(startCollect);
  const [dlg, setDlg] = useState<"" | "discount" | "transport" | { credit: Row; refund: boolean }>("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const f = q.data;
  if (q.loading && !f) return <AppText color="#6B7F79">جارٍ التحميل…</AppText>;
  if (q.error || !f) return <><Callout>لا تتوفر لك صلاحية عرض البيانات المالية لهذا الطالب، أو القسم المالي غير مفعّل.</Callout><StaffActions><Button title="رجوع" variant="ghost" onPress={back} /></StaffActions></>;
  const refresh = () => { q.reload(); tf.reload(); rc.reload(); };
  const a = (f.summary["annual"] ?? {}) as Row;
  const prev = f.previous ?? [];
  const prevRem = prev.reduce((s: number, p: Row) => s + num((p["obligation"] as Row)["balance"]["remaining"]), 0);
  const prevCredit = prev.reduce((s: number, p: Row) => s + num((p["obligation"] as Row)["balance"]["credit"]), 0);
  const yid = year ?? (f.years.find((y) => y["is_current"]) ?? f.years[0])?.["id"] as string | undefined;
  const cell = (kind: string, term: number) => f.obligations.find((o) => o.kind === kind && o.term === term && (!yid || o.year_id === yid));
  if (dlg === "discount" && f.caps["discount"]) return <DiscountSheet f={f} id={id} done={() => { setDlg(""); refresh(); }} cancel={() => setDlg("")} />;
  if (dlg === "transport" && f.caps["transport"] && yid) return <TransportSheet f={f} id={id} yearId={yid} done={() => { setDlg(""); refresh(); }} cancel={() => setDlg("")} />;
  if (typeof dlg === "object" && f.caps["setup"]) return <CreditSheet f={f} id={id} p={dlg.credit} refund={dlg.refund} done={() => { setDlg(""); refresh(); }} cancel={() => setDlg("")} />;
  if (collecting && f.caps["collect"]) return <CollectForm f={f} id={id} done={() => { setCollecting(false); refresh(); }} cancel={() => setCollecting(false)} />;
  return (
    <>
      {ask.node}{node}
      <SSection title={String(f.student["name"])} />
      <SelectField label="العام الدراسي" value={yid ?? ""} onChange={setYear} options={f.years.map((y) => ({ value: String(y["id"]), label: `${yearLabel(y["name"])}${y["is_current"] ? " (الحالي)" : ""}` }))} />
      <Callout>تشغيلي — الربط المحاسبي مع وافق غير مفعّل</Callout>
      <Facts items={[["إجمالي الرسوم قبل الخصم", money(a["gross"])], ["إجمالي الخصومات", money(a["discount"])], ["صافي رسوم العام", money(a["net"])], ["المسدد من رسوم العام", money(a["recorded"])], ["المتبقي من رسوم العام", money(a["remaining"])],
        ["المتبقي من الأرصدة السابقة", money(prevRem)], ["إجمالي المطلوب سداده", money(num(a["remaining"]) + prevRem)], ["الرصيد الدائن المتاح", money(num(a["credit"]) + prevCredit)]]} />
      {f.student["placed"] === false && !f.obligations.length ? <Callout>لم يتم تسكين الطالب أكاديميًا بعد، ولم تُنشأ مستحقاته الدراسية الحالية.</Callout> : null}
      {(["tuition", "transport"] as const).flatMap((k) => [1, 2].map((t) => ({ k, t, o: cell(k, t) }))).filter((r) => r.k === "tuition" || (!!r.o && r.o.status !== "void")).map(({ k, t, o }) => (
        <StaffRow key={`${k}${t}`} icon={Receipt} tone={o && num(o.balance.remaining) > 0 ? "amber" : "mint"} title={`${KIND_LABEL[k]} — ${TERM_LABEL(t)}`} chips={[{ label: paymentState(o) }]}
          lines={o ? [`الأصلية ${money(o.balance.gross)} · الخصومات ${num(o.balance.discount) ? `− ${money(o.balance.discount)}` : "—"}`, `الصافي ${money(o.balance.net)} · المسدد ${money(o.balance.recorded)} · المتبقي ${money(o.balance.remaining)}`] : ["الرسوم غير مهيأة"]} />
      ))}
      {f.caps["collect"] ? <StaffActions><Button title="سداد الرسوم" disabled={!f.obligations.some((o) => num(o.balance.remaining) > 0) && prevRem <= 0} onPress={() => setCollecting(true)} /></StaffActions>
        : <Callout>عرض فقط — لا تملك صلاحية التحصيل.</Callout>}
      {f.caps["setup"] || f.caps["transport"] || f.caps["discount"] ? (
        <StaffActions>
          {f.caps["setup"] && yid ? <Button title="إنشاء مستحقات الرسوم الدراسية" variant="secondary" disabled={busy} onPress={async () => { if (await ask.confirm("إنشاء المستحقات", "إنشاء مستحقات الرسوم الدراسية للعام المحدد؟")) await run(() => sfCreateTuition(id, yid), "أُنشئت مستحقات الرسوم الدراسية", refresh); }} /> : null}
          {f.caps["transport"] && yid ? <Button title="اشتراك النقل" variant="secondary" onPress={() => setDlg("transport")} /> : null}
          {f.caps["discount"] ? <Button title="تطبيق خصم" variant="secondary" disabled={!f.obligations.length} onPress={() => setDlg("discount")} /> : null}
        </StaffActions>
      ) : null}
      {prev.length > 0 && year ? <>
        <SSection title="الأرصدة السابقة" />
        {prev.map((p: Row) => { const o = p["obligation"] as Obligation; const b = o.balance; return <StaffRow key={String(p["carry_id"])} icon={Banknote} tone={num(b.remaining) > 0 ? "danger" : "muted"} title={`${obLabel(o)} · ${yearLabel(p["year"])}`}
          lines={[String(p["school"] ?? ""), `صافي ${money(b.net)} · المسدد ${money(b.recorded)} · المتبقي ${money(b.remaining)}`, p["days_late"] ? `متأخر ${cnt(p["days_late"])} يومًا` : num(b.remaining) > 0 ? "غير متأخر" : num(b.credit) > 0 ? "رصيد دائن" : "مسدد"]}>
          {f.caps["setup"] && num(b.credit) > 0 ? <StaffActions><Button title="استخدام الرصيد" variant="secondary" onPress={() => setDlg({ credit: p, refund: false })} /><Button title="استرداد" variant="ghost" onPress={() => setDlg({ credit: p, refund: true })} /></StaffActions> : null}
        </StaffRow>; })}
      </> : null}
      <SSection title={`النقل المدرسي · ${cnt(f.transport.length)}`} />
      {f.transport.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا اشتراكات.</AppText> : f.transport.map((t: Row) => (
        <StaffRow key={String(t["id"])} icon={Bus} tone="blue" title={TERM_LABEL(Number(t["term"]))} lines={t["active"] ? [`${TRANSPORT_LABEL[String(t["transport_type"])] ?? ""} · الباص ${(t["bus"] as Row | null)?.["code"] ?? "—"} (${(t["bus"] as Row | null)?.["plate"] ?? ""})`, `من ${t["starts"]}`] : ["غير مشترك"]} chips={t["exempt"] ? [{ label: "معفى" }] : []} />
      ))}
      {yid ? <Siblings id={id} year={yid} /> : null}
      <SSection title={`الخصومات المطبقة · ${cnt(f.discounts.length)}`} />
      {f.discounts.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا توجد خصومات.</AppText> : f.discounts.map((d: Row) => (
        <StaffRow key={String(d["id"])} icon={Receipt} tone={d["active"] ? "mint" : "muted"} title={String(d["name"])} chips={d["active"] ? [] : [{ label: `غير فعال${d["manual_override"] ? " (مستثنى يدويًا)" : ""}` }]} lines={[`${KIND_LABEL[String(d["kind"])] ?? ""} — ${TERM_LABEL(Number(d["term"]))}`, money(d["amount"])]}>
          {f.caps["setup"] ? <StaffActions>
            {d["active"] ? <Button title="تعديل" variant="secondary" disabled={busy} onPress={async () => { const amt = await ask.askText({ title: "القيمة الجديدة للخصم (ر.س)", message: `الحالية: ${money(d["amount"])}`, label: "القيمة", numeric: true, required: true }); if (amt === null) return; const r = await ask.askText({ title: "سبب التعديل", label: "السبب", required: true }); if (r) await run(() => sfOverride(id, "discount_edit", String(d["id"]), Number(amt), r), "عُدّل الخصم", refresh); }} /> : null}
            {d["active"] ? <Button title="حذف" variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "سبب حذف الخصم (يبقى في السجل ولا يُعاد تطبيقه تلقائيًا)", label: "السبب", required: true }); if (r) await run(() => sfOverride(id, "discount_remove", String(d["id"]), null, r), "حُذف الخصم", refresh); }} /> : null}
            {d["manual_override"] && !d["active"] ? <Button title="إعادة التقييم" variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "سبب إعادة تقييم الخصم", label: "السبب", required: true }); if (r) await run(() => sfOverride(id, "exception_clear", String(d["id"]), null, r), "أُعيد التقييم", refresh); }} /> : null}
          </StaffActions> : null}
        </StaffRow>
      ))}
      <SSection title={`سجل السداد · ${cnt(f.collections.length)}`} />
      {f.collections.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا توجد عمليات سداد.</AppText> : f.collections.map((c: Row) => {
        const r = (rc.data ?? []).find((x: Row) => x["collection_id"] === c["id"]);
        const files = (tf.data ?? []).filter((x) => x.collection_id === c["id"]);
        return (
          <StaffRow key={String(c["id"])} icon={Receipt} tone={c["status"] === "reversed" ? "danger" : "mint"} title={money(c["amount"])} chips={[{ label: COLLECTION_STATUS[String(c["status"])] ?? String(c["status"]), tone: c["status"] === "reversed" ? "danger" : "mint" }]}
            lines={[`${METHOD_LABEL[String(c["method"])] ?? ""} · ${c["paid_at"]}${c["ref"] ? ` · المرجع ${c["ref"]}` : ""}`, r ? `سند القبض ${r["number"]}` : null]}>
            <StaffActions>
              {files.map((x, i) => <Button key={x.id} title={`صورة الحوالة${files.length > 1 ? ` ${i + 1}` : ""}`} variant="secondary" onPress={async () => { const u = await sfFileUrl(x.path); if (u) void Linking.openURL(u); }} />)}
              {c["method"] === "bank" && f.caps["collect"] && c["status"] !== "reversed" && files.length < 3 ? <Button title="إرفاق صورة الحوالة" variant="secondary" disabled={busy} onPress={async () => {
                const d = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true, type: ["image/jpeg", "image/png", "image/webp", "application/pdf"] });
                if (d.canceled || !d.assets[0]) return; const as = d.assets[0];
                await run(() => sfUploadTransfer(String(c["id"]), { uri: as.uri, name: as.name, mime: as.mimeType || "application/octet-stream", size: as.size ?? 0 }), "أُرفقت صورة الحوالة", refresh);
              }} /> : null}
              {f.caps["setup"] && c["status"] !== "reversed" && !c["accounting_confirmed"] ? <Button title="إلغاء العملية" variant="ghost" onPress={async () => { const why = await ask.askText({ title: "إلغاء عملية السداد (تبقى في السجل)", label: "السبب", required: true }); if (why) await run(() => sfReverse(id, String(c["id"]), why), "أُلغيت العملية", refresh); }} /> : null}
            </StaffActions>
          </StaffRow>
        );
      })}
      <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>لكل عملية سند قبض داخلي من ركاز؛ المستند المحاسبي الرسمي يصدر من وافق بعد تفعيل الربط.</AppText>
      {f.events.length > 0 ? <><SSection title={`سجل العمليات المالية · ${cnt(f.events.length)}`} />{[...f.events].reverse().slice(0, 30).map((e: Row) => <AppText key={String(e["id"])} color="#475569" style={{ fontSize: 12, lineHeight: 19 }}>{`${dtm(e["created_at"])} · ${EVENT_LABEL[String(e["action"])] ?? e["action"]}${e["reason"] ? ` — ${e["reason"]}` : ""}`}</AppText>)}</> : null}
      <StaffActions><Button title="رجوع" variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};

const CollectForm: React.FC<{ f: Fin; id: string; done: () => void; cancel: () => void }> = ({ f, id, done, cancel }) => {
  const [key] = useState(newKey);
  const prevYear = new Map((f.previous ?? []).map((p: Row) => [(p["obligation"] as Obligation).id, p["year"]]));
  const open = [...f.obligations, ...(f.previous ?? []).map((p: Row) => p["obligation"] as Obligation)].filter((o, i, all) => o.status === "pending" && num(o.balance.remaining) > 0 && all.findIndex((x) => x.id === o.id) === i);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [v, setV] = useState({ method: "cash", paid_at: todayRiyadh(), ref: "", notes: "" });
  const [transfer, setTransfer] = useState<{ uri: string; name: string; mime: string; size: number }[]>([]);
  const [receipt, setReceipt] = useState<Row | null>(null);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const rows = open.filter((o) => amounts[o.id]).map((o) => ({ obligation_id: o.id, amount: Number(amounts[o.id]) }));
  const ok = rows.length > 0 && rows.every((r) => validAllocation(r.amount, num(open.find((o) => o.id === r.obligation_id)?.balance.remaining)));
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const remainingAll = open.reduce((s, o) => s + num(o.balance.remaining), 0);
  const submit = async () => {
    if (!(await ask.confirm("تسجيل السداد", `تأكيد تسجيل سداد ${money(total)}؟`, "تسجيل السداد"))) return;
    await run(async () => {
      // الدافع هو الموظف المسجِّل ويفرضه الخادم؛ لا نرسل قيمة من الجهاز.
      const cid = await sfCollect(id, key, { method: v.method, paid_at: v.paid_at, ref: v.ref, payer: "", notes: v.notes, allocations: rows });
      let failed = 0;
      if (v.method === "bank") for (const t of transfer) { try { await sfUploadTransfer(String(cid), t); } catch { failed++; } }
      const r = (await sfStudentReceipts(id)).find((x: Row) => x["collection_id"] === cid) ?? null;
      setReceipt(r ?? ({ number: "—", snapshot: {} } as Row));
      if (failed) throw new Error(`سُجّل السداد، لكن تعذر رفع ${failed} من مرفقات الحوالة؛ أعد إرفاقها من سجل السداد`);
    }, "سُجلت عملية السداد");
  };
  if (receipt) return (
    <>
      <SSection title={`سند القبض ${String(receipt["number"])}`} />
      <Facts items={receipt["snapshot"] && Object.keys(receipt["snapshot"] as object).length ? ReceiptLines(receipt) : [["العملية", "سُجّلت"]]} />
      <StaffActions><Button title="تم" onPress={done} /></StaffActions>
    </>
  );
  return (
    <>
      {ask.node}{node}
      <SSection title={`سداد الرسوم — ${String(f.student["name"])}`} />
      <Facts items={[["المتبقي على الطالب", money(remainingAll)], ["المبلغ المحدد للسداد", money(total)]]} />
      <StaffActions><Button title="سداد كامل المتبقي" variant="secondary" onPress={() => setAmounts(Object.fromEntries(open.map((o) => [o.id, String(o.balance.remaining)])))} /></StaffActions>
      {open.length === 0 ? <AppText color="#6B7F79">لا توجد مبالغ متبقية.</AppText> : null}
      {open.map((o) => (
        <View key={o.id} style={{ gap: 6 }}>
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13.5 }}>{obLabel(o)}</AppText>
          {prevYear.has(o.id) ? <AppText color="#E11D48" style={{ fontSize: 11.5 }}>رصيد سابق — {yearLabel(prevYear.get(o.id))}</AppText> : null}
          <AppText color="#6B7F79" style={{ fontSize: 12 }}>المتبقي {money(o.balance.remaining)}</AppText>
          <TextField label={`مبلغ ${obLabel(o)}`} value={amounts[o.id] ?? ""} onChangeText={(t) => setAmounts({ ...amounts, [o.id]: t.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9.]/g, "") })} keyboardType="decimal-pad" ltr />
          <StaffActions><Button title="كامل" variant="secondary" onPress={() => setAmounts({ ...amounts, [o.id]: String(o.balance.remaining) })} /></StaffActions>
        </View>
      ))}
      <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>الأرصدة السابقة تُسدَّد على مستحقها الأصلي ولا تُطبق عليها خصومات العام الحالي.</AppText>
      <SSection title="بيانات السداد" />
      <SelectField label="طريقة السداد" value={v.method} onChange={(m) => setV({ ...v, method: m })} options={METHODS} />
      <DateField label="تاريخ السداد" value={v.paid_at} onChange={(d) => setV({ ...v, paid_at: d })} max={todayRiyadh()} />
      <TextField label={`رقم المرجع${v.method === "cash" ? " (اختياري)" : ""}`} value={v.ref} onChangeText={(t) => setV({ ...v, ref: t })} ltr />
      <Callout>الموظف المسدِّد: حسابك الحالي (يفرضه الخادم).</Callout>
      {v.method === "bank" ? (
        <>
          <AppText color="#6B7F79" style={{ fontSize: 12 }}>صورة الحوالة (اختياري، حتى 3 ملفات: صورة أو PDF)</AppText>
          {transfer.map((t, i) => <StaffRow key={i} icon={FileText} tone="muted" title={t.name}><StaffActions><Button title="إزالة" variant="ghost" onPress={() => setTransfer(transfer.filter((_, j) => j !== i))} /></StaffActions></StaffRow>)}
          {transfer.length < 3 ? <StaffActions><Button title={transfer.length ? "إضافة ملف آخر" : "اختيار صورة أو PDF"} variant="secondary" onPress={async () => {
            const d = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true, type: ["image/jpeg", "image/png", "image/webp", "application/pdf"] });
            if (d.canceled || !d.assets[0]) return; const as = d.assets[0];
            setTransfer([...transfer, { uri: as.uri, name: as.name, mime: as.mimeType || "application/octet-stream", size: as.size ?? 0 }].slice(0, 3));
          }} /></StaffActions> : null}
        </>
      ) : null}
      <TextField label="ملاحظات" value={v.notes} onChangeText={(t) => setV({ ...v, notes: t })} />
      {!ok && rows.length > 0 ? <Callout>المبلغ يجب أن يكون موجبًا ولا يتجاوز المتبقي.</Callout> : null}
      <StaffActions><Button title={busy ? "جارٍ التسجيل…" : `تسجيل السداد ${money(total)}`} disabled={!ok || busy} onPress={() => void submit()} /><Button title="إلغاء" variant="ghost" onPress={cancel} /></StaffActions>
    </>
  );
};
export { sfCollect };
