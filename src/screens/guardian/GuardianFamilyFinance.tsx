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
import { t as tt } from "../../i18n";
import { getLang, localeOf } from "../../i18n/core";

import { useTheme, type Theme } from "../../theme/ThemeProvider";
type Bal = { gross: number; discount: number; net: number; recorded: number; remaining: number; credit: number };
type Obl = { id: string; kind: string; term: number; status: string; balance: Bal };
type Prev = { carry_id: string; year: string; school: string; days_late: number | null; obligation: Obl };
export type Fin = { student: Row; updated_at: string; year_key: string | null; obligations: Obl[]; previous: Prev[]; transport: Row[]; discounts: Row[] };
type Family = { children: Fin[]; years: string[] };

const sumOf = (os: Obl[], k: keyof Bal) => os.reduce((s, o) => s + num(o.balance[k]), 0);
const prevSum = (f: Fin, k: keyof Bal) => (f.previous ?? []).reduce((s, p) => s + num(p.obligation.balance[k]), 0);
/** إجمالي المتبقي للسداد: نفس familyDue بالويب (المتبقي للعام المعروض + الأرصدة السابقة، يُحسب مرة واحدة) من sf_family. */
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
/** «الحسابات المالية» + «سندات القبض» لولي الأمر: قراءة فقط من sf_family وsf_student_receipts (الخادم يتحقق من الربط). */
export const GuardianFamilyFinance: React.FC<{ studentId?: string; onBack: () => void }> = ({ studentId, onBack }) => { const th = useTheme(); const G = th.s; const st = React.useMemo(() => mk_st(th), [th]); 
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
      <GHeader title={tt("gFin.1")} subtitle={shownYear ? yearLabel(shownYear) : undefined} onBack={onBack} />
      <ScrollView contentContainerStyle={st.content}>
        <DataState loading={q.loading && !d} error={q.error} empty={false} emptyTitle="" onRetry={q.reload}>
          {forbidden ? <Callout>{tt("gFin.2")}</Callout> : !kids.length ? <Callout>{tt("gFin.3")}</Callout> : (
            <>
              {yearsList.length > 1 ? <SelectField label={tt("gFin.4")} value={shownYear} onChange={setYear} options={yearsList.map((y) => ({ value: y, label: yearLabel(y) }))} /> : null}
              {kids.length > 1 ? <StaffActions><Button title={tt("gFin.5")} variant="secondary" onPress={() => setStmt(kids)} /></StaffActions> : null}
              <Facts items={[
                [tt("gFin.6"), String(kids.length)], [tt("gFin.7"), money(sumOf(by("tuition"), "gross"))], [tt("gFin.8"), money(sumOf(by("transport"), "gross"))],
                [tt("gFin.9"), money(sumOf(all, "discount"))], [tt("gFin.10"), money(sib)], [tt("gFin.11"), money(sumOf(all, "net"))],
                [tt("gFin.12"), money(sumOf(all, "recorded"))], [tt("gFin.13"), money(sumOf(all, "remaining"))], [tt("gFin.14"), money(prevRem)],
                [tt("gFin.15"), money(sumOf(all, "remaining") + prevRem)], [tt("gFin.16"), money(sumOf(all, "credit") + prevCredit)], [tt("gFin.17"), money(overdue)],
              ]} />
              <AppText color={G.muted} style={{ fontSize: 11.5, lineHeight: 18 }}>{tt("gFin.18", { v0: latest ? new Date(latest).toLocaleString(localeOf(getLang()), { timeZone: "Asia/Riyadh" }) : "—" })}</AppText>
              {kids.map((f) => {
                const id = String(f.student["id"]); const os = live(f); const pr = prevSum(f, "remaining"); const placed = f.student["placed"] !== false;
                return (
                  <View key={id} style={{ gap: 8 }}>
                    <StaffRow icon={Wallet} tone={os.length && sumOf(os, "remaining") > 0 ? "amber" : "mint"} title={String(f.student["name"])} onPress={() => setOpen(open === id ? null : id)}
                      lines={[String(f.student["school"] ?? ""), `${os.length ? tt("gFin.19", { v0: money(sumOf(os, "remaining")) }) : placed ? tt("gFin.20") : tt("gFin.21")}${pr > 0 ? tt("gFin.22", { v0: money(pr) }) : ""}`]} />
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

const ChildTable: React.FC<{ f: Fin; onStatement: () => void }> = ({ f, onStatement }) => { const th = useTheme(); const G = th.s; 
  const os = live(f);
  const cell = (k: string, t: number) => os.find((o) => o.kind === k && o.term === t);
  const tr = f.transport.find((x) => x["active"] !== false);
  const credit = sumOf(os, "credit");
  const line = (label: string, pick: (t: number) => number | null): [string, string] => { const a = pick(1), b = pick(2); return [label, a == null && b == null ? "—" : tt("gFin.23", { v0: a == null ? "—" : money(a), v1: b == null ? "—" : money(b), v2: money((a ?? 0) + (b ?? 0)) })]; };
  const one = (k: string, key: keyof Bal) => (t: number) => { const o = cell(k, t); return o ? num(o.balance[key]) : null; };
  const tot = (key: keyof Bal) => (t: number) => { const xs = os.filter((o) => o.term === t); return xs.length ? sumOf(xs, key) : null; };
  const rows: [string, string][] = (["tuition", "transport"] as const).flatMap((k) => { const n = k === "tuition" ? tt("gFin.7") : tt("gFin.24"); return [line(k === "tuition" ? tt("gFin.7") : tt("gFin.25"), one(k, "gross")), line(tt("gFin.26", { n }), one(k, "discount")), line(tt("gFin.27", { n }), one(k, "net")), line(tt("gFin.28", { n }), one(k, "recorded")), line(tt("gFin.29", { n }), one(k, "remaining"))]; });
  return (
    <View style={{ gap: 8 }}>
      <StaffActions><Button title={tt("gFin.30", { v0: String(f.student["name"]) })} variant="secondary" onPress={onStatement} /></StaffActions>
      <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 19 }}>{tt("gFin.33", { v0: tr ? tt("gFin.31", { v0: TRANSPORT_LABEL[String(tr["transport_type"])] ?? "—" }) : tt("gFin.32"), v1: os.length ? [1, 2].map((t) => `${TERM_LABEL(t)}: ${paymentState((cell("tuition", t) ?? null) as never)}`).join(" · ") : tt("gFin.20") })}</AppText>
      {!os.length ? <Callout>{f.student["placed"] === false ? tt("gFin.34") : tt("gFin.35")}</Callout> : (
        <>
          <Facts items={[...rows, line(tt("gFin.36"), tot("net")), line(tt("gFin.37"), tot("recorded")), line(tt("gFin.38"), tot("remaining"))]} />
        </>
      )}
      {credit > 0 ? <AppText weight="bold" color={G.ink}>{tt("gFin.39", { v0: money(credit) })}</AppText> : null}
      {(f.previous ?? []).length > 0 ? (
        <>
          <SSection title={tt("gFin.40")} />
          {f.previous.map((p) => { const b = p.obligation.balance; return (
            <StaffRow key={p.carry_id} icon={Wallet} tone={p.days_late ? "danger" : "muted"} title={`${yearLabel(p.year)} · ${p.school}`}
              lines={[`${KIND_LABEL[p.obligation.kind] ?? p.obligation.kind} — ${TERM_LABEL(p.obligation.term)}`, tt("gFin.42", { v0: money(b.net), v1: money(b.recorded), v2: num(b.credit) > 0 ? tt("gFin.41", { v0: money(b.credit) }) : tt("gFin.19", { v0: money(b.remaining) }) }), p.days_late ? tt("gFin.43", { days_late: p.days_late }) : num(b.remaining) > 0 ? tt("gFin.44") : null]} />
          ); })}
        </>
      ) : null}
    </View>
  );
};

export const FamilyReceipts: React.FC<{ kids: Fin[]; startOpen?: boolean }> = ({ kids, startOpen }) => { const th = useTheme(); const G = th.s; 
  const ids = kids.map((k) => String(k.student["id"]));
  const q = useLoad(async () => (await Promise.all(ids.map((id) => sfStudentReceipts(id)))).flat(), [ids.join(",")]);
  const [kid, setKid] = useState(""); const [stt, setStt] = useState(""); const [viewSel, setViewSel] = useState<Row | null>(null);
  const ask = useStaffAsk();
  const pdf = (r: Row) => sharePdfTable(tt("gFin.45", { v0: String(r["number"]) }), [[tt("gFin.46"), tt("gFin.47")], ...ReceiptLines(r)]).catch((e: unknown) => ask.info(tt("gFin.48"), e instanceof Error ? e.message : tt("gFin.49")));
  const rows = (q.data ?? []).filter((r) => (!kid || r["student_id"] === kid) && (!stt || r["status"] === stt)).sort((a, b) => String(b["issued_at"]).localeCompare(String(a["issued_at"])));
  const [auto, setAuto] = useState(!!startOpen);
  const view = viewSel ?? (auto ? rows[0] ?? null : null); const setView = (r: Row | null) => { setViewSel(r); if (!r) setAuto(false); };
  if (view) return (<><SSection title={tt("gFin.45", { v0: String(view["number"]) })} /><Facts items={ReceiptLines(view)} /><StaffActions><Button title={tt("gFin.50")} variant="secondary" onPress={() => void pdf(view)} /><Button title={tt("gFin.51")} variant="ghost" onPress={() => setView(null)} /></StaffActions>{ask.node}</>);
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tt("gFin.52")} />
      <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 19 }}>{tt("gFin.53")}</AppText>
      {kids.length > 1 ? <SelectField label={tt("gFin.54")} value={kid} onChange={setKid} options={[{ value: "", label: tt("gFin.55") }, ...kids.map((k) => ({ value: String(k.student["id"]), label: String(k.student["name"]) }))]} /> : null}
      <SChips items={[{ key: "", label: tt("gFin.56") }, { key: "valid", label: tt("gFin.57") }, { key: "cancelled", label: tt("gFin.58") }]} value={stt} onChange={setStt} label={tt("gFin.59")} />
      {q.loading && !q.data ? <AppText color={G.muted}>{tt("gFin.60")}</AppText> : q.error ? <Callout>{tt("gFin.61")}</Callout> : !rows.length ? <Callout>{tt("gFin.62")}</Callout> : rows.map((r) => {
        const sn = (r["snapshot"] ?? {}) as Row; const items = (sn["allocations"] as Row[] | undefined) ?? [];
        return (
          <StaffRow key={String(r["id"])} icon={Receipt} tone={r["status"] === "cancelled" ? "danger" : "mint"} title={`${r["number"]} · ${String((sn["student"] as Row | undefined)?.["name"] ?? "")}`} onPress={() => setView(r)}
            chips={[{ label: r["status"] === "cancelled" ? tt("gFin.58") : tt("gFin.57"), tone: r["status"] === "cancelled" ? "danger" : "mint" }]}
            lines={[`${sn["paid_at"] ?? "—"} · ${METHOD_LABEL[String(sn["method"])] ?? "—"}`, `${items.map((i) => `${KIND_LABEL[String(i["kind"])] ?? ""} ${i["term"] ? TERM_LABEL(Number(i["term"])) : ""}`).join(tt("gFin.63")) || "—"} · ${money(sn["amount"])}`]} />
        );
      })}
    </View>
  );
};

export const StatementPane: React.FC<{ fins: Fin[]; onBack: () => void }> = ({ fins, onBack }) => { const th = useTheme(); const G = th.s; const st = React.useMemo(() => mk_st(th), [th]); 
  const [term, setTerm] = useState("0"); const [kind, setKind] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const s = statementLines(fins as unknown as Record<string, unknown>[], { ...(Number(term) ? { term: Number(term) } : {}), ...(kind ? { kind } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) });
  const debit = s.lines.reduce((a, l) => a + l.debit, 0), credit = s.lines.reduce((a, l) => a + l.credit, 0);
  const title = fins.length > 1 ? tt("gFin.5") : tt("gFin.30", { v0: String(fins[0]?.student["name"] ?? "") });
  const { exportTable, node: exportNode } = useExport();
  const rs = useRowSelect(s.lines.length);
  const picked = rs.pick(s.lines);
  // نفس أعمدة تصدير الويب (التاريخ، الطالب، البيان، مدين، دائن، الرصيد) وللصفوف المحددة فقط إن وُجد تحديد
  const head = [tt("gFin.64"), tt("gFin.65"), tt("gFin.66"), tt("gFin.67"), tt("gFin.68"), tt("gFin.69")];
  const filters = [Number(term) ? tt("gFin.72", { v0: term === "1" ? tt("gFin.70") : tt("gFin.71") }) : "", kind === "tuition" ? tt("gFin.7") : kind === "transport" ? tt("gFin.24") : "", from ? tt("gFin.73", { from }) : "", to ? tt("gFin.74", { to }) : "", picked.length !== s.lines.length ? tt("gFin.75", { length: picked.length }) : ""].filter(Boolean);
  const doExport = () => exportTable(filters.length ? `${title} (${filters.join(" · ")})` : title, head, [...picked.map((l) => [l.date.slice(0, 10), l.student, l.text, l.debit || "", l.credit || "", l.balance]), ["", "", tt("gFin.76"), picked.reduce((a, l) => a + l.debit, 0), picked.reduce((a, l) => a + l.credit, 0), s.closing]]);
  return (
    <View style={st.screen}>
      <GHeader title={title} onBack={onBack} />
      <ScrollView contentContainerStyle={st.content}>
        <Facts items={[[tt("gFin.77"), money(s.opening)], [tt("gFin.78"), money(debit)], [tt("gFin.79"), money(credit)], [tt("gFin.80"), money(s.closing)]]} />
        <SelectField label={tt("gFin.81")} value={term} onChange={setTerm} options={[{ value: "0", label: tt("gFin.82") }, { value: "1", label: tt("gFin.83") }, { value: "2", label: tt("gFin.84") }]} />
        <SelectField label={tt("gFin.85")} value={kind} onChange={setKind} options={[{ value: "", label: tt("gFin.86") }, { value: "tuition", label: tt("gFin.7") }, { value: "transport", label: tt("gFin.87") }]} />
        <DateField label={tt("gFin.88")} value={from} onChange={setFrom} placeholder={tt("gFin.89")} />
        <DateField label={tt("gFin.90")} value={to} onChange={setTo} placeholder={tt("gFin.89")} />
        {s.lines.length ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            {rs.head}
            <AppText color={G.muted} style={{ fontSize: 12, flex: 1 }}>{rs.count ? tt("gFin.91", { count: rs.count }) : tt("gFin.92")}</AppText>
            {rs.count ? <Button title={tt("gFin.93")} variant="ghost" onPress={rs.reset} /> : null}
          </View>
        ) : null}
        <StaffActions><Button title={rs.count ? tt("gFin.94", { count: rs.count }) : tt("gFin.95")} variant="secondary" disabled={!s.lines.length} onPress={() => void doExport()} /></StaffActions>
        {exportNode}
        {!s.lines.length ? <Callout>{tt("gFin.96")}</Callout> : s.lines.map((l, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
            {rs.cell(i)}
            <View style={{ flex: 1 }}><StaffRow icon={Receipt} tone={l.credit ? "mint" : "amber"} title={l.text} lines={[l.date.slice(0, 10), tt("gFin.98", { v0: fins.length > 1 ? `${l.student} · ` : "", v1: l.debit ? tt("gFin.97", { v0: money(l.debit) }) : "", v2: l.debit && l.credit ? " · " : "", v3: l.credit ? tt("gFin.41", { v0: money(l.credit) }) : "", v4: money(l.balance) })]} /></View>
          </View>
        ))}
        <AppText color={G.muted} style={{ fontSize: 11.5, lineHeight: 18 }}>{tt("gFin.99")}</AppText>
      </ScrollView>
    </View>
  );
};

const mk_st = (th: Theme) => { const G = th.s;  return StyleSheet.create({ screen: { flex: 1, backgroundColor: G.canvas }, content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 12 } }); };
