import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SChips, SSection } from "../../components/student/SKit";
import { SelectField } from "../../components/SelectField";
import { G, GHeader } from "../../components/guardian/GSub";
import { StaffBtn as Button, StaffActions, StaffRow, useStaffAsk } from "../../components/staff/StaffKit";
import { useExport } from "../../components/staff/useExport";
import { useRowSelect } from "../../components/staff/useRowSelect";
import { DateField } from "../../components/DateField";
import { sharePdfTable } from "../../lib/exportFile";
import { ReceiptText as Receipt, Wallet } from "../../lib/icons";
import { useLoad } from "../../hooks/useLoad";
import { sfFamily, sfStudentReceipts, type Row } from "../../api/staff-finance";
import { KIND_LABEL, METHOD_LABEL, TERM_LABEL, TRANSPORT_LABEL, money, num, paymentState, yearLabel } from "../staff/finance/sfLabels";
import { statementLines } from "../staff/finance/sfStatement";
import { ReceiptLines } from "../staff/finance/StudentFinanceViews";
import { Callout, Facts } from "../staff/finance/ui";

type Bal = { gross: number; discount: number; net: number; recorded: number; remaining: number; credit: number };
type Obl = { id: string; kind: string; term: number; status: string; balance: Bal };
type Prev = { carry_id: string; year: string; school: string; days_late: number | null; obligation: Obl };
export type Fin = { student: Row; updated_at: string; year_key: string | null; obligations: Obl[]; previous: Prev[]; transport: Row[]; discounts: Row[] };
type Family = { children: Fin[]; years: string[] };

const sumOf = (os: Obl[], k: keyof Bal) => os.reduce((s, o) => s + num(o.balance[k]), 0);
const prevSum = (f: Fin, k: keyof Bal) => (f.previous ?? []).reduce((s, p) => s + num(p.obligation.balance[k]), 0);
/** إجمالي المتبقي للسداد: نفس familyDue بالويب (المتبقي للعام المعروض + الأرصدة السابقة، يُحسب مرة واحدة) من sf_family. */
export const familyDue = (d: Row | null | undefined): number | null => {
  const kids = ((d as unknown as Family | null)?.children ?? []);
  if (!kids.length) return null;
  const lv = kids.flatMap((f) => f.obligations.filter((o) => o.status !== "void"));
  const prev = kids.reduce((a, f) => a + prevSum(f, "remaining"), 0);
  if (!lv.length && !kids.some((f) => f.previous?.length)) return null;
  return sumOf(lv, "remaining") + prev;
};
const live = (f: Fin) => f.obligations.filter((o) => o.status !== "void");

/** «الحسابات المالية» + «سندات القبض» لولي الأمر: قراءة فقط من sf_family وsf_student_receipts (الخادم يتحقق من الربط). */
export const GuardianFamilyFinance: React.FC<{ studentId?: string; onBack: () => void }> = ({ studentId, onBack }) => {
  const [year, setYear] = useState<string | null>(null);
  const q = useLoad(() => sfFamily(year), [year]);
  const [open, setOpen] = useState<string | null>(studentId ?? null);
  const [stmt, setStmt] = useState<Fin[] | null>(null);
  const d = q.data as unknown as Family | null;
  const forbidden = !!(d as unknown as { forbidden?: boolean } | null)?.forbidden;
  const kids = forbidden ? [] : d?.children ?? [];
  const yearsList = [...(d?.years ?? [])].sort().reverse();
  const shownYear = year ?? kids[0]?.year_key ?? "";
  const all = kids.flatMap(live);
  const by = (k: string) => all.filter((o) => o.kind === k);
  const liveIds = new Set(all.map((o) => o.id));
  const sib = kids.flatMap((f) => f.discounts).filter((x) => liveIds.has(String(x["obligation_id"])) && x["active"] !== false && ((x["snapshot"] as Row | undefined)?.["sibling_min"] ?? null) != null).reduce((s, x) => s + num(x["amount"]), 0);
  const prevRem = kids.reduce((s, f) => s + prevSum(f, "remaining"), 0), prevCredit = kids.reduce((s, f) => s + prevSum(f, "credit"), 0);
  const overdue = kids.reduce((s, f) => s + (f.previous ?? []).filter((p) => p.days_late).reduce((a, p) => a + num(p.obligation.balance.remaining), 0), 0);
  const latest = kids.map((k) => k.updated_at).sort().at(-1);
  if (stmt) return <StatementPane fins={stmt} onBack={() => setStmt(null)} />;
  return (
    <View style={st.screen}>
      <GHeader title="الحسابات المالية" subtitle={shownYear ? yearLabel(shownYear) : undefined} onBack={onBack} />
      <ScrollView contentContainerStyle={st.content}>
        <DataState loading={q.loading && !d} error={q.error} empty={false} emptyTitle="" onRetry={q.reload}>
          {forbidden ? <Callout>القسم المالي غير مفعّل لمدرسة أحد الأبناء.</Callout> : !kids.length ? <Callout>لا توجد بيانات مالية للأبناء المرتبطين بحسابك.</Callout> : (
            <>
              {yearsList.length > 1 ? <SelectField label="العام الدراسي" value={shownYear} onChange={setYear} options={yearsList.map((y) => ({ value: y, label: yearLabel(y) }))} /> : null}
              {kids.length > 1 ? <StaffActions><Button title="كشف حساب مجمع لجميع الأبناء" variant="secondary" onPress={() => setStmt(kids)} /></StaffActions> : null}
              <Facts items={[
                ["الأبناء", String(kids.length)], ["الرسوم الدراسية", money(sumOf(by("tuition"), "gross"))], ["رسوم النقل", money(sumOf(by("transport"), "gross"))],
                ["إجمالي الخصومات", money(sumOf(all, "discount"))], ["منها خصم الإخوة", money(sib)], ["صافي رسوم العام", money(sumOf(all, "net"))],
                ["المسدد من رسوم العام", money(sumOf(all, "recorded"))], ["المتبقي من رسوم العام", money(sumOf(all, "remaining"))], ["الرصيد السابق المتبقي", money(prevRem)],
                ["إجمالي المطلوب سداده", money(sumOf(all, "remaining") + prevRem)], ["الأرصدة الدائنة", money(sumOf(all, "credit") + prevCredit)], ["متأخرات الأرصدة السابقة", money(overdue)],
              ]} />
              <AppText color={G.muted} style={{ fontSize: 11.5, lineHeight: 18 }}>{`آخر تحديث: ${latest ? new Date(latest).toLocaleString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh" }) : "—"} · خصم الإخوة محسوب ضمن الخصومات مرة واحدة · الأرصدة السابقة منفصلة عن رسوم العام · المبالغ للاطلاع فقط`}</AppText>
              {kids.map((f) => {
                const id = String(f.student["id"]); const os = live(f); const pr = prevSum(f, "remaining"); const placed = f.student["placed"] !== false;
                return (
                  <View key={id} style={{ gap: 8 }}>
                    <StaffRow icon={Wallet} tone={os.length && sumOf(os, "remaining") > 0 ? "amber" : "mint"} title={String(f.student["name"])} onPress={() => setOpen(open === id ? null : id)}
                      lines={[String(f.student["school"] ?? ""), `${os.length ? `المتبقي ${money(sumOf(os, "remaining"))}` : placed ? "الرسوم غير مهيأة" : "غير مسكّن بعد"}${pr > 0 ? ` · رصيد سابق ${money(pr)}` : ""}`]} />
                    {open === id ? <ChildTable f={f} onStatement={() => setStmt([f])} /> : null}
                  </View>
                );
              })}
              <FamilyReceipts kids={kids} />
            </>
          )}
        </DataState>
      </ScrollView>
    </View>
  );
};

const ChildTable: React.FC<{ f: Fin; onStatement: () => void }> = ({ f, onStatement }) => {
  const os = live(f);
  const cell = (k: string, t: number) => os.find((o) => o.kind === k && o.term === t);
  const tr = f.transport.find((x) => x["active"] !== false);
  const credit = sumOf(os, "credit");
  const line = (label: string, pick: (t: number) => number | null): [string, string] => { const a = pick(1), b = pick(2); return [label, a == null && b == null ? "—" : `الأول ${a == null ? "—" : money(a)}\nالثاني ${b == null ? "—" : money(b)}\nالإجمالي ${money((a ?? 0) + (b ?? 0))}`]; };
  const one = (k: string, key: keyof Bal) => (t: number) => { const o = cell(k, t); return o ? num(o.balance[key]) : null; };
  const tot = (key: keyof Bal) => (t: number) => { const xs = os.filter((o) => o.term === t); return xs.length ? sumOf(xs, key) : null; };
  const rows: [string, string][] = (["tuition", "transport"] as const).flatMap((k) => { const n = k === "tuition" ? "الرسوم الدراسية" : "النقل"; return [line(k === "tuition" ? "الرسوم الدراسية" : "رسوم النقل المدرسي", one(k, "gross")), line(`خصومات ${n}`, one(k, "discount")), line(`صافي ${n}`, one(k, "net")), line(`المسدد من ${n}`, one(k, "recorded")), line(`المتبقي من ${n}`, one(k, "remaining"))]; });
  return (
    <View style={{ gap: 8 }}>
      <StaffActions><Button title={`كشف حساب ${String(f.student["name"])}`} variant="secondary" onPress={onStatement} /></StaffActions>
      <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 19 }}>{`النقل المدرسي: ${tr ? `مشترك — ${TRANSPORT_LABEL[String(tr["transport_type"])] ?? "—"}` : "غير مشترك"} · حالة السداد: ${os.length ? [1, 2].map((t) => `${TERM_LABEL(t)}: ${paymentState((cell("tuition", t) ?? null) as never)}`).join(" · ") : "الرسوم غير مهيأة"}`}</AppText>
      {!os.length ? <Callout>{f.student["placed"] === false ? "لم يتم تسكين الطالب أكاديميًا بعد، ولم تُنشأ مستحقاته الدراسية الحالية." : "لم تُهيأ رسوم هذا الطالب لهذا العام بعد."}</Callout> : (
        <>
          <Facts items={[...rows, line("إجمالي صافي المستحقات", tot("net")), line("إجمالي المسدد", tot("recorded")), line("إجمالي المتبقي", tot("remaining"))]} />
        </>
      )}
      {credit > 0 ? <AppText weight="bold" color={G.ink}>{`رصيد دائن: ${money(credit)}`}</AppText> : null}
      {(f.previous ?? []).length > 0 ? (
        <>
          <SSection title="الأرصدة السابقة" />
          {f.previous.map((p) => { const b = p.obligation.balance; return (
            <StaffRow key={p.carry_id} icon={Wallet} tone={p.days_late ? "danger" : "muted"} title={`${yearLabel(p.year)} · ${p.school}`}
              lines={[`${KIND_LABEL[p.obligation.kind] ?? p.obligation.kind} — ${TERM_LABEL(p.obligation.term)}`, `المستحق ${money(b.net)} · المسدد ${money(b.recorded)} · ${num(b.credit) > 0 ? `دائن ${money(b.credit)}` : `المتبقي ${money(b.remaining)}`}`, p.days_late ? `متأخر ${p.days_late} يومًا` : num(b.remaining) > 0 ? "غير متأخر" : null]} />
          ); })}
        </>
      ) : null}
    </View>
  );
};

export const FamilyReceipts: React.FC<{ kids: Fin[]; startOpen?: boolean }> = ({ kids, startOpen }) => {
  const ids = kids.map((k) => String(k.student["id"]));
  const q = useLoad(async () => (await Promise.all(ids.map((id) => sfStudentReceipts(id)))).flat(), [ids.join(",")]);
  const [kid, setKid] = useState(""); const [stt, setStt] = useState(""); const [viewSel, setViewSel] = useState<Row | null>(null);
  const ask = useStaffAsk();
  const pdf = (r: Row) => sharePdfTable(`سند قبض ${String(r["number"])}`, [["البند", "القيمة"], ...ReceiptLines(r)]).catch((e: unknown) => ask.info("تعذّر إنشاء الملف", e instanceof Error ? e.message : "حاول مرة أخرى."));
  const rows = (q.data ?? []).filter((r) => (!kid || r["student_id"] === kid) && (!stt || r["status"] === stt)).sort((a, b) => String(b["issued_at"]).localeCompare(String(a["issued_at"])));
  const [auto, setAuto] = useState(!!startOpen);
  const view = viewSel ?? (auto ? rows[0] ?? null : null); const setView = (r: Row | null) => { setViewSel(r); if (!r) setAuto(false); };
  if (view) return (<><SSection title={`سند قبض ${String(view["number"])}`} /><Facts items={ReceiptLines(view)} /><StaffActions><Button title="تصدير PDF" variant="secondary" onPress={() => void pdf(view)} /><Button title="رجوع" variant="ghost" onPress={() => setView(null)} /></StaffActions>{ask.node}</>);
  return (
    <View style={{ gap: 8 }}>
      <SSection title="سندات القبض" />
      <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 19 }}>سندات داخلية صادرة من ركاز للاطلاع، وليست سندات محاسبية رسمية.</AppText>
      {kids.length > 1 ? <SelectField label="الابن" value={kid} onChange={setKid} options={[{ value: "", label: "كل الأبناء" }, ...kids.map((k) => ({ value: String(k.student["id"]), label: String(k.student["name"]) }))]} /> : null}
      <SChips items={[{ key: "", label: "كل الحالات" }, { key: "valid", label: "صالح" }, { key: "cancelled", label: "ملغى" }]} value={stt} onChange={setStt} label="حالة السند" />
      {q.loading && !q.data ? <AppText color={G.muted}>جارٍ التحميل…</AppText> : q.error ? <Callout>تعذر تحميل السندات.</Callout> : !rows.length ? <Callout>لا توجد سندات قبض.</Callout> : rows.map((r) => {
        const sn = (r["snapshot"] ?? {}) as Row; const items = (sn["allocations"] as Row[] | undefined) ?? [];
        return (
          <StaffRow key={String(r["id"])} icon={Receipt} tone={r["status"] === "cancelled" ? "danger" : "mint"} title={`${r["number"]} · ${String((sn["student"] as Row | undefined)?.["name"] ?? "")}`} onPress={() => setView(r)}
            chips={[{ label: r["status"] === "cancelled" ? "ملغى" : "صالح", tone: r["status"] === "cancelled" ? "danger" : "mint" }]}
            lines={[`${sn["paid_at"] ?? "—"} · ${METHOD_LABEL[String(sn["method"])] ?? "—"}`, `${items.map((i) => `${KIND_LABEL[String(i["kind"])] ?? ""} ${i["term"] ? TERM_LABEL(Number(i["term"])) : ""}`).join("، ") || "—"} · ${money(sn["amount"])}`]} />
        );
      })}
    </View>
  );
};

export const StatementPane: React.FC<{ fins: Fin[]; onBack: () => void }> = ({ fins, onBack }) => {
  const [term, setTerm] = useState("0"); const [kind, setKind] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const s = statementLines(fins as unknown as Record<string, unknown>[], { ...(Number(term) ? { term: Number(term) } : {}), ...(kind ? { kind } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) });
  const debit = s.lines.reduce((a, l) => a + l.debit, 0), credit = s.lines.reduce((a, l) => a + l.credit, 0);
  const title = fins.length > 1 ? "كشف حساب مجمع لجميع الأبناء" : `كشف حساب ${String(fins[0]?.student["name"] ?? "")}`;
  const { exportTable, node: exportNode } = useExport();
  const rs = useRowSelect(s.lines.length);
  const picked = rs.pick(s.lines);
  // نفس أعمدة تصدير الويب (التاريخ، الطالب، البيان، مدين، دائن، الرصيد) وللصفوف المحددة فقط إن وُجد تحديد
  const head = ["التاريخ", "الطالب", "البيان", "مدين", "دائن", "الرصيد"];
  const filters = [Number(term) ? `الفصل ${term === "1" ? "الأول" : "الثاني"}` : "", kind === "tuition" ? "الرسوم الدراسية" : kind === "transport" ? "النقل" : "", from ? `من ${from}` : "", to ? `إلى ${to}` : "", picked.length !== s.lines.length ? `حركات محددة: ${picked.length}` : ""].filter(Boolean);
  const doExport = () => exportTable(filters.length ? `${title} (${filters.join(" · ")})` : title, head, [...picked.map((l) => [l.date.slice(0, 10), l.student, l.text, l.debit || "", l.credit || "", l.balance]), ["", "", "الإجمالي", picked.reduce((a, l) => a + l.debit, 0), picked.reduce((a, l) => a + l.credit, 0), s.closing]]);
  return (
    <View style={st.screen}>
      <GHeader title={title} onBack={onBack} />
      <ScrollView contentContainerStyle={st.content}>
        <Facts items={[["الرصيد الافتتاحي", money(s.opening)], ["إجمالي المدين", money(debit)], ["إجمالي الدائن", money(credit)], ["الرصيد الختامي", money(s.closing)]]} />
        <SelectField label="الفصل" value={term} onChange={setTerm} options={[{ value: "0", label: "الفصلان" }, { value: "1", label: "الفصل الأول" }, { value: "2", label: "الفصل الثاني" }]} />
        <SelectField label="نوع الرسوم" value={kind} onChange={setKind} options={[{ value: "", label: "كل الرسوم" }, { value: "tuition", label: "الرسوم الدراسية" }, { value: "transport", label: "النقل المدرسي" }]} />
        <DateField label="من" value={from} onChange={setFrom} placeholder="اختر التاريخ" />
        <DateField label="إلى" value={to} onChange={setTo} placeholder="اختر التاريخ" />
        {s.lines.length ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            {rs.head}
            <AppText color={G.muted} style={{ fontSize: 12, flex: 1 }}>{rs.count ? `محدد ${rs.count}: التصدير للمحدد فقط` : "تحديد الكل (التصدير لكل الحركات المعروضة)"}</AppText>
            {rs.count ? <Button title="إلغاء" variant="ghost" onPress={rs.reset} /> : null}
          </View>
        ) : null}
        <StaffActions><Button title={rs.count ? `تصدير المحدد (${rs.count})` : "تصدير الكشف (Excel / PDF / CSV)"} variant="secondary" disabled={!s.lines.length} onPress={() => void doExport()} /></StaffActions>
        {exportNode}
        {!s.lines.length ? <Callout>لا توجد حركات ضمن التصفية.</Callout> : s.lines.map((l, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
            {rs.cell(i)}
            <View style={{ flex: 1 }}><StaffRow icon={Receipt} tone={l.credit ? "mint" : "amber"} title={l.text} lines={[l.date.slice(0, 10), `${fins.length > 1 ? `${l.student} · ` : ""}${l.debit ? `مدين ${money(l.debit)}` : ""}${l.debit && l.credit ? " · " : ""}${l.credit ? `دائن ${money(l.credit)}` : ""} · الرصيد ${money(l.balance)}`]} /></View>
          </View>
        ))}
        <AppText color={G.muted} style={{ fontSize: 11.5, lineHeight: 18 }}>كشف للاطلاع فقط وليس مستندًا محاسبيًا رسميًا.</AppText>
      </ScrollView>
    </View>
  );
};

const st = StyleSheet.create({ screen: { flex: 1, backgroundColor: G.canvas }, content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 12 } });
