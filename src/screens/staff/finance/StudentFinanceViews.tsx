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

import { translate as tx, localeOf } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
const searchHint = () => tx("fin.1282");
const dtm = (v: unknown) => (v ? new Date(String(v)).toLocaleString(localeOf(undefined, true), { timeZone: "Asia/Riyadh", dateStyle: "short", timeStyle: "short" }) : "—");/** بحث موحد (sf_search_index): اسم الطالب/الهوية + ولي الأمر/جواله؛ نفس تطبيع الويب. */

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

export const Dashboard: React.FC<P> = ({ school, year, yearName }) => { const thm = useTheme();
  const q = useLoad(() => sfDashboard(school, year), [school, year]);
  const pend = useLoad(() => sfPendingCount(school, year), [school, year]);
  const [tab, setTab] = useState("overview");
  const d = (q.data ?? {}) as Row; const n = (k: string) => num(d[k]);
  const pct = (a: number, b: number) => (b > 0 ? `\u2066${Math.round((Math.min(a, b) * 100) / b)}%\u2069` : "—");
  const groups: { title: string; items: [string, string][] }[] = [
    { title: tx("fin.853"), items: [[tx("fin.656"), money(n("tuition"))], [tx("fin.657"), money(n("transport"))], [tx("fin.1032"), money(n("tuition") + n("transport"))], [tx("fin.1033"), money(n("discount"))], [tx("fin.1034"), money(n("sibling"))], [tx("fin.1035"), money(n("net"))]] },
    { title: tx("fin.865"), items: [[tx("fin.1036"), money(n("recorded"))], [tx("fin.1037"), money(n("previous_collected"))], [tx("fin.1038"), money(n("cash") + n("previous_collected"))], [tx("fin.1039"), money(n("today"))], [tx("fin.1040"), money(n("month"))], [tx("fin.1041"), pct(n("recorded"), n("net"))]] },
    { title: tx("fin.1042"), items: [[tx("fin.1043"), money(n("remaining"))], [tx("fin.1044"), money(n("previous_remaining"))], [tx("fin.1045"), money(n("remaining") + n("previous_remaining"))], [tx("fin.1046"), money(n("overdue") + n("previous_overdue"))]] },
    { title: tx("fin.879"), items: [[tx("fin.1047"), cnt(n("paid_full"))], [tx("fin.1048"), cnt(n("paid_partial"))], [tx("fin.1049"), cnt(n("unpaid"))], [tx("fin.1050"), cnt(n("exempt"))], [tx("fin.1051"), pend.loading ? "…" : pend.error ? "—" : cnt(pend.data ?? 0)], [tx("fin.1052"), cnt(n("previous_students"))]] },
  ];
  const hero: [string, string][] = [[tx("fin.1035"), money(n("net"))], [tx("fin.1053"), money(n("cash") + n("previous_collected"))], [tx("fin.1045"), money(n("remaining") + n("previous_remaining"))], [tx("fin.858"), money(n("overdue") + n("previous_overdue"))]];
  const monthly = ((d["monthly"] as Row[] | undefined) ?? []).slice().reverse();
  const daily = ((d["daily"] as Row[] | undefined) ?? []).slice().reverse();
  return (
    <>
      <SSection title={tx("fin.1054", { n: yearLabel(yearName) })} />
      <SChips items={[{ key: "overview", label: tx("fin.1055") }, ...groups.map((g) => ({ key: g.title, label: g.title }))]} value={tab} onChange={setTab} label={tx("fin.1056")} />
      {q.loading ? <AppText color={thm.x.subtitle}>{tx("fin.1008")}</AppText> : q.error ? <><Callout>{tx("fin.1009")}</Callout><Button title={tx("fin.417")} onPress={q.reload} /></> : (
        <>
          {tab === "overview" ? <>
            <Facts items={hero} />
            {monthly.length ? <><SSection title={tx("fin.869")} /><Facts items={monthly.map((m) => [String(m["month"]), money(m["amount"])] as [string, string])} /></> : null}
            {daily.length ? <><SSection title={tx("fin.1057")} /><Facts items={daily.slice(-10).map((x) => [String(x["day"]).slice(5), money(x["amount"])] as [string, string])} /></> : null}
          </> : <Facts items={groups.find((g) => g.title === tab)?.items ?? []} />}
          <AppText color={thm.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tx("fin.1010")}</AppText>
        </>
      )}
    </>
  );
};

type Acc = { id: string; name: string; nid: string; grade: string; placed: boolean; previous: number; prevCredit: number; tuition: number; transport: number; discount: number; net: number; recorded: number; remaining: number; credit: number; overdue: boolean; hasObs: boolean };
const STATE: Record<string, string> = { get full() { return tx("fin.1058"); }, get partial() { return tx("fin.809"); }, get unpaid() { return tx("fin.810"); }, get none() { return tx("fin.1059"); } };
const stateOf = (a: Acc) => (!a.hasObs || a.net === 0 ? "none" : a.remaining === 0 ? "full" : a.recorded > 0 ? "partial" : "unpaid");

export const Accounts: React.FC<P & { mode: "accounts" | "collect" | "statements"; openStatement?: (id: string) => void }> = ({ school, year, openStudent, mode, openStatement }) => { const thm = useTheme();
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
      <SSection title={mode === "collect" ? tx("fin.1060") : mode === "statements" ? tx("fin.998") : tx("fin.1061")} />
      <Facts items={[[tx("fin.912"), money(total.previous)], [tx("fin.1035"), money(total.net)], [tx("fin.658"), money(total.discount)], [tx("fin.599"), money(total.recorded)], [tx("fin.1062"), money(total.remaining)], [tx("fin.914"), money(total.credit)]]} />
      <SSearch value={search} onChange={(v) => { setSearch(v); setLimit(30); }} placeholder={searchHint()} label={tx("fin.370")} />
      <SelectField label={tx("fin.936")} value={st} onChange={setSt} options={[{ value: "", label: tx("fin.1063") }, { value: "due", label: tx("fin.1064") }, ...Object.entries(STATE).map(([value, label]) => ({ value, label }))]} />
      <SelectField label={tx("fin.1065")} value={flag} onChange={setFlag} options={[{ value: "", label: tx("fin.1066") }, { value: "previous", label: tx("fin.1067") }, { value: "credit", label: tx("fin.1068") }, { value: "overdue", label: tx("fin.1069") }, { value: "none", label: tx("fin.1070") }]} />
      <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.1011", { length: cnt(shown.length) })}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={shown.slice(0, limit)} emptyTitle={tx("fin.1071")} onRetry={q.reload} render={(r: Acc) => (
        <StaffRow key={r.id} icon={UserRound} tone={r.remaining + r.previous > 0 ? (r.overdue ? "danger" : "amber") : "mint"} title={r.name} onPress={() => (mode === "statements" && openStatement ? openStatement(r.id) : openStudent(r.id))}
          chips={[{ label: STATE[stateOf(r)] ?? "" }, ...(r.overdue ? [{ label: tx("fin.1072"), tone: "danger" as const }] : [])]}
          lines={[r.grade || (r.placed ? "—" : tx("fin.817")), tx("fin.1073", { net: money(r.net), recorded: money(r.recorded) }), tx("fin.1075", { remaining: money(r.remaining), n: r.previous > 0 ? tx("fin.1074", { previous: money(r.previous) }) : "" })]}>
          {mode === "statements" ? <StaffActions><Button title={tx("fin.1076")} variant="secondary" onPress={() => openStatement?.(r.id)} /></StaffActions> : r.remaining + r.previous > 0 ? <StaffActions><Button title={tx("fin.1077")} onPress={() => openStudent(r.id, true)} /></StaffActions> : null}
        </StaffRow>
      )} />
      {shown.length > limit ? <StaffActions><Button title={tx("fin.1078", { n: cnt(shown.length - limit) })} variant="secondary" onPress={() => setLimit(limit + 30)} /></StaffActions> : null}
    </>
  );
};

export const ReceiptLines = (r: Row): [string, string][] => {
  const s = (r["snapshot"] ?? {}) as Row; const after = (s["after"] ?? {}) as Row; const st = (s["student"] ?? {}) as Row;
  const cls = [st["stage"], st["grade"], st["section"] && tx("fin.1079", { n: st["section"] })].filter(Boolean).join(" — ");
  const allocs = ((s["allocations"] ?? []) as Row[]).map((a) => [`${KIND_LABEL[a["kind"]] ?? a["kind"]} — ${TERM_LABEL(Number(a["term"]))}`, money(a["amount"])] as [string, string]);
  return ([
    [tx("fin.821"), r["number"]], [tx("fin.849"), s["paid_at"]], [tx("fin.196"), s["school"]], [tx("fin.595"), st["name"]], [tx("fin.1080"), st["national_id"] ?? "—"], ...(cls ? [[tx("fin.768"), cls]] : []), ...(st["guardian"] ? [[tx("fin.1081"), st["guardian"]]] : []),
    [tx("fin.652"), s["year"] ? yearLabel(s["year"]) : "—"], ...allocs, [tx("fin.26"), money(s["amount"])], [tx("fin.823"), METHOD_LABEL[s["method"]] ?? s["method"]], [tx("fin.1082"), s["ref"] || "—"],
    [tx("fin.1083"), s["actor"] || s["payer"] || "—"], [tx("fin.1084"), money(after["recorded"])], [tx("fin.1085"), money(after["remaining"])], [tx("fin.28"), s["notes"] || "—"], [tx("fin.1086"), r["status"] === "cancelled" ? tx("fin.830") : tx("fin.852")],
  ] as [string, unknown][]).map(([a, b]) => [String(a), String(b ?? "—")] as [string, string]);
};

export const Receipts: React.FC<P> = ({ school, year }) => { const thm = useTheme();
  const [q, setQ] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [method, setMethod] = useState(""); const [allYears, setAllYears] = useState(false);
  const [view, setView] = useState<Row | null>(null);
  const l = useLoad(() => sfReceipts(school, { q, from, to, method, year: allYears || !year ? null : year }), [school, q, from, to, method, allYears, year]);
  const shown = l.data ?? [];
  const yAmt = (r: Row) => (r["status"] === "cancelled" ? 0 : num(r["year_amount"] ?? (r["snapshot"] as Row)?.["amount"]));
  if (view) return (
    <>
      <SSection title={tx("fin.1087", { n: String(view["number"]) })} />
      <Facts items={ReceiptLines(view)} />
      <StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={() => setView(null)} /></StaffActions>
    </>
  );
  return (
    <>
      <SSection title={tx("fin.1088")} />
      <SSearch value={q} onChange={setQ} placeholder={tx("fin.1089")} label={tx("fin.370")} />
      <DateField label={tx("fin.371")} value={from} onChange={setFrom} max={to || undefined} />
      <DateField label={tx("fin.372")} value={to} onChange={setTo} min={from || undefined} />
      <SelectField label={tx("fin.823")} value={method} onChange={setMethod} options={[{ value: "", label: tx("fin.1090") }, ...METHODS]} />
      <StaffActions><Button title={allYears ? tx("fin.1091") : tx("fin.1092")} variant={allYears ? "primary" : "secondary"} onPress={() => setAllYears(!allYears)} /></StaffActions>
      <StaffList loading={l.loading} error={l.error} rows={shown} emptyTitle={tx("fin.1093")} onRetry={l.reload} render={(r: Row) => {
        const s = (r["snapshot"] ?? {}) as Row; const st = (s["student"] ?? {}) as Row;
        return <StaffRow key={r["id"]} icon={Receipt} tone={r["status"] === "cancelled" ? "danger" : "mint"} title={`${r["number"]} · ${st["name"] ?? ""}`} onPress={() => setView(r)}
          chips={[{ label: r["status"] === "cancelled" ? tx("fin.830") : tx("fin.852"), tone: r["status"] === "cancelled" ? "danger" : "mint" }]} lines={[`${s["paid_at"] ?? ""} · ${METHOD_LABEL[s["method"]] ?? s["method"] ?? ""}`, tx("fin.1095", { n: money((s["amount"])), n2: s["ref"] ? tx("fin.1094", { n: s["ref"] }) : "" })]} />;
      }} />
      {shown.length > 0 ? <Callout>{tx("fin.1012", { length: cnt(shown.length) })}{!allYears && year ? tx("fin.1096") : tx("fin.1097")}: {money(shown.reduce((a: number, r: Row) => a + yAmt(r), 0))}</Callout> : null}
      <AppText color={thm.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tx("fin.1013")}</AppText>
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
    if (!(await ask.confirm(tx("fin.1098"), tx("fin.1099", { length: cnt(overdueIds.length) }), tx("fin.1098")))) return;
    let msg = "";
    const ok = await run(async () => { const d = (await sfRemind(school, overdueIds)) as Row; const n = num(d["obligations"]); msg = n ? tx("fin.1100", { n: cnt(d["guardians"]), n2: cnt(n) }) : tx("fin.1101"); }, tx("fin.188"));
    if (ok && msg) void msg;
  };
  return (
    <>
      {ask.node}{node}
      <SSection title={tx("fin.1102")} />
      <Callout>{tx("fin.1014", { n: money(total) })}</Callout>
      <SSearch value={s} onChange={setS} placeholder={searchHint()} label={tx("fin.370")} />
      <SelectField label={tx("fin.391")} value={st} onChange={setSt} options={[{ value: "", label: tx("fin.1103") }, ...Object.entries(ARREAR_STATE).map(([value, label]) => ({ value, label }))]} />
      <SelectField label={tx("fin.240")} value={kind} onChange={setKind} options={[{ value: "", label: tx("fin.398") }, { value: "tuition", label: tx("fin.656") }, { value: "transport", label: tx("fin.896") }]} />
      <SelectField label={tx("fin.812")} value={term} onChange={setTerm} options={[{ value: "", label: tx("fin.1104") }, { value: "1", label: tx("fin.684") }, { value: "2", label: tx("fin.685") }]} />
      <SelectField label={tx("fin.811")} value={origin} onChange={setOrigin} options={[{ value: "", label: tx("fin.1105") }, { value: "cur", label: tx("fin.1106") }, { value: "prev", label: tx("fin.1107") }]} />
      {canRemind && overdueIds.length > 0 ? <StaffActions><Button title={tx("fin.1108", { length: cnt(overdueIds.length) })} disabled={busy} onPress={() => void remind()} /></StaffActions> : null}
      <StaffList loading={q.loading} error={q.error} rows={rows.slice(0, limit)} emptyTitle={tx("fin.1109")} onRetry={q.reload} render={(r: Row) => {
        const b = r["balance"] as Row;
        return <StaffRow key={String(r["obligation_id"])} icon={Banknote} tone={r["state"] === "overdue" ? "danger" : "amber"} title={String(r["name"])} onPress={() => openStudent(String(r["student_id"]))}
          chips={[{ label: ARREAR_STATE[String(r["state"])] ?? "", tone: r["state"] === "overdue" ? "danger" : "amber" }]}
          lines={[`${[r["grade"], r["section"]].filter(Boolean).join(" / ")} · ${KIND_LABEL[String(r["kind"])] ?? ""} — ${TERM_LABEL(Number(r["term"]))}${r["previous"] ? tx("fin.1110", { n: yearLabel(r["year"]) }) : ""}`,
            tx("fin.1111", { n: money(b["net"]), n2: money(b["recorded"]), n3: money(b["remaining"]) }), tx("fin.1113", { n: r["due_date"] ?? "—", n2: r["days_late"] != null ? tx("fin.1112", { n: cnt(r["days_late"]) }) : "" })]} />;
      }} />
      {rows.length > limit ? <StaffActions><Button title={tx("fin.939")} variant="secondary" onPress={() => setLimit(limit + 30)} /></StaffActions> : null}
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
  const title = kind === "sf_discount_list" ? tx("fin.888") : kind === "sf_transport_accounts" ? tx("fin.1114") : tx("fin.929");
  const note = kind === "sf_discount_list" ? tx("fin.1115")
    : kind === "sf_transport_accounts" ? tx("fin.1116")
    : tx("fin.1117");
  if (adj) {
    const d = adj; const df = d["old"] == null || d["new"] == null ? null : num(d["new"]) - num(d["old"]);
    return (<>
      <SSection title={tx("fin.1118", { n: String(d["number"] ?? "") })} />
      <Facts items={[[tx("fin.595"), String(d["name"] ?? tx("fin.1119"))], [tx("fin.196"), String(d["school"] ?? "—")], [tx("fin.1120"), d["year"] ? yearLabel(d["year"]) : "—"], [tx("fin.812"), d["term"] ? TERM_LABEL(Number(d["term"])) : "—"], [tx("fin.1121"), ADJ_LABEL[String(d["action"])] ?? String(d["action"])],
        [tx("fin.1122"), d["old"] == null ? "—" : money(d["old"])], [tx("fin.1123"), d["new"] == null ? "—" : money(d["new"])], [tx("fin.1124"), df == null ? "—" : money(df)], [tx("fin.66"), String(d["reason"] || "—")], [tx("fin.1125"), String(d["actor"] || "—")], [tx("fin.1126"), dtm(d["created_at"])]]} />
      <StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={() => setAdj(null)} />{d["student_id"] ? <Button title={tx("fin.1127")} variant="secondary" onPress={() => openStudent(String(d["student_id"]))} /> : null}</StaffActions>
    </>);
  }
  return (
    <>
      <SSection title={title} />
      <Callout>{note}</Callout>
      <SSearch value={s} onChange={setS} placeholder={kind === "sf_adjustments" ? tx("fin.1128", { SEARCH_HINT: searchHint() }) : searchHint()} label={tx("fin.370")} />
      {kind !== "sf_adjustments" ? <>
        <SelectField label={tx("fin.768")} value={grade} onChange={setGrade} options={[{ value: "", label: tx("fin.769") }, ...grades.map((g) => ({ value: g, label: g }))]} />
        <SelectField label={tx("fin.812")} value={term} onChange={setTerm} options={[{ value: "", label: tx("fin.1104") }, { value: "1", label: tx("fin.684") }, { value: "2", label: tx("fin.685") }]} />
      </> : <SelectField label={tx("fin.1121")} value={k} onChange={setK} options={[{ value: "", label: tx("fin.398") }, ...Object.entries(ADJ_LABEL).map(([value, label]) => ({ value, label }))]} />}
      <StaffList loading={q.loading} error={q.error} rows={rows.slice(0, limit)} emptyTitle={kind === "sf_discount_list" ? tx("fin.1129") : kind === "sf_transport_accounts" ? tx("fin.1130") : tx("fin.1131")} onRetry={q.reload} render={(r: Row, i: number) => {
        if (kind === "sf_discount_list") return <StaffRow key={i} icon={Receipt} tone={r["active"] ? "mint" : "muted"} title={`${r["name"]} · ${r["discount"]}`} onPress={() => openStudent(String(r["student_id"]))} chips={[{ label: r["active"] ? (r["edited"] ? tx("fin.1132") : tx("fin.642")) : r["obligation_status"] === "void" ? tx("fin.1133") : r["manual_override"] ? tx("fin.1134") : tx("fin.1135"), tone: r["active"] ? "mint" : "muted" }]}
          lines={[`${clsText(r["cls"])} · ${yearLabel(r["year"])} · ${TERM_LABEL(Number(r["term"]))}`, `${KIND_LABEL[String(r["fee_kind"])] ?? ""} · ${money(r["amount"])} · ${r["automatic"] ? tx("fin.715") : tx("fin.828")}`]} />;
        if (kind === "sf_transport_accounts") { const b = (r["balance"] ?? {}) as Row; return <StaffRow key={i} icon={Bus} tone={r["overdue"] ? "danger" : "blue"} title={String(r["name"])} onPress={() => openStudent(String(r["student_id"]))}
          lines={[tx("fin.1136", { n: clsText(r["cls"]), n2: r["bus"] ?? "—", n3: TERM_LABEL(Number(r["term"])) }), r["active"] ? TRANSPORT_LABEL[String(r["transport_type"])] ?? "—" : tx("fin.833"), tx("fin.1137", { n: money(b["gross"]), n2: money(b["discount"]), n3: money(b["recorded"]), n4: money(b["remaining"]) })]} />; }
        return <StaffRow key={i} icon={FileText} tone="amber" title={`${r["number"]} · ${ADJ_LABEL[String(r["action"])] ?? r["action"]}`} onPress={() => setAdj(r)} lines={[`${r["name"] ?? tx("fin.1119")} · ${dtm(r["created_at"])}`, `${r["old"] == null ? "" : money(r["old"])} ${r["new"] == null ? "" : `← ${money(r["new"])}`} · ${r["actor"] ?? ""}`]} />;
      }} />
      {rows.length > limit ? <StaffActions><Button title={tx("fin.939")} variant="secondary" onPress={() => setLimit(limit + 30)} /></StaffActions> : null}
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
        <SSection title={tx("fin.1138", { n: String(bus["code"]) })} />
        <SSearch value={s} onChange={setS} placeholder={tx("fin.1139")} label={tx("fin.370")} />
        <SelectField label={tx("fin.832")} value={t} onChange={setT} options={[{ value: "", label: tx("fin.398") }, ...Object.entries(TRANSPORT_LABEL).map(([value, label]) => ({ value, label }))]} />
        <StaffList loading={r.loading} error={r.error} rows={rows} emptyTitle={tx("fin.1140")} onRetry={r.reload} render={(x: Row, i: number) => {
          const b = (x["balance"] ?? null) as Row | null; const rem = num(b?.["remaining"]);
          const st = x["exempt"] ? tx("fin.806") : !b ? tx("fin.1141") : rem <= 0 ? tx("fin.808") : num(b["recorded"]) > 0 ? tx("fin.809") : tx("fin.810");
          return <StaffRow key={i} icon={Bus} tone="blue" title={String(x["name"])} chips={[{ label: TRANSPORT_LABEL[String(x["transport_type"])] ?? "—" }, { label: st }]} lines={b ? [tx("fin.1142", { n: money(b["net"]), n2: money(b["recorded"]), n3: money(b["remaining"]) })] : []} />;
        }} />
        <StaffActions><Button title={tx("fin.1143")} variant="ghost" onPress={() => setBus(null)} /></StaffActions>
      </>
    );
  }
  return (
    <>
      <SSection title={tx("fin.1144")} />
      <SelectField label={tx("fin.812")} value={term} onChange={setTerm} options={[{ value: "1", label: tx("fin.684") }, { value: "2", label: tx("fin.685") }]} />
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tx("fin.1145")} onRetry={q.reload} render={(b: Row) => (
        <StaffRow key={String(b["bus_id"])} icon={Bus} tone="blue" title={`${b["code"]} ${b["plate"] ?? ""}`} onPress={() => setBus(b)}
          lines={[tx("fin.1146", { n: cnt(b["capacity"]), n2: cnt(b["students"]) }), tx("fin.1147", { n: cnt(b["round_trip"]), n2: cnt(b["outbound"]), n3: cnt(b["return"]) }), tx("fin.1148", { n: cnt(b["free_out"]), n2: cnt(b["free_ret"] ?? b["free_return"]) })]} />
      )} />
    </>
  );
};
const SchoolCtx = React.createContext<{ school: string }>({ school: "" });
export const SchoolProvider = SchoolCtx.Provider;
const useSchoolCtx = () => React.useContext(SchoolCtx);

/* ------------------------------------------------------------------ ملف الطالب والتحصيل */
type Fin = { student: Row; caps: Record<string, boolean>; years: Row[]; obligations: Obligation[]; previous: Row[]; credit_moves: Row[]; transport: Row[]; discounts: Row[]; collections: Row[]; summary: Record<string, Row>; events: Row[] };
const obLabel = (o: Obligation) => `${KIND_LABEL[o.kind]} — ${TERM_LABEL(o.term)}`;/** «الإخوة في المجموعة» (sf_siblings): عرض فقط بعلاقات أسرية موثقة؛ خصم الإخوة يحسبه الخادم. */

/** «الإخوة في المجموعة» (sf_siblings): عرض فقط بعلاقات أسرية موثقة؛ خصم الإخوة يحسبه الخادم. */
const Siblings: React.FC<{ id: string; year: string }> = ({ id, year }) => { const thm = useTheme();
  const q = useLoad(() => sfSiblings(id, year), [id, year]);
  const all = (q.data ?? []) as Row[]; const others = all.filter((x) => x["id"] !== id);
  return (
    <>
      <SSection title={tx("fin.1149", { length: cnt(others.length) })} />
      {q.loading && !q.data ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.64")}</AppText> : !others.length ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.1015")}</AppText> : (
        <>
          {!all.find((x) => x["id"] === id)?.["rank"] ? <Callout>{tx("fin.1016")}</Callout> : null}
          {others.map((x) => (
            <StaffRow key={String(x["id"])} icon={Receipt} tone="muted" title={String(x["name"])}
              lines={[String(x["school"] ?? ""), [x["stage"], x["grade"]].filter(Boolean).join(" — ") || tx("fin.1150"), x["rank"] ? tx("fin.1151", { n: cnt(x["rank"]) }) : tx("fin.1152"), num(x["sibling_discount"]) > 0 ? tx("fin.1153", { n: money(x["sibling_discount"]) }) : tx("fin.1154")]} />
          ))}
        </>
      )}
    </>
  );
};

export const StudentFile: React.FC<{ id: string; yearInit: string; startCollect: boolean; school: string; back: () => void }> = ({ id, yearInit, startCollect, back }) => { const thm = useTheme();
  const [year, setYear] = useState<string | undefined>(yearInit || undefined);
  const q = useLoad<Fin>(() => sfGet(id, year || null) as Promise<Fin>, [id, year]);
  const tf = useLoad(() => sfTransferFiles(id), [id]);
  const rc = useLoad(() => sfStudentReceipts(id), [id]);
  const [collecting, setCollecting] = useState(startCollect);
  const [dlg, setDlg] = useState<"" | "discount" | "transport" | { credit: Row; refund: boolean }>("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const f = q.data;
  if (q.loading && !f) return <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText>;
  if (q.error || !f) return <><Callout>{tx("fin.1017")}</Callout><StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={back} /></StaffActions></>;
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
      <SelectField label={tx("fin.652")} value={yid ?? ""} onChange={setYear} options={f.years.map((y) => ({ value: String(y["id"]), label: `${yearLabel(y["name"])}${y["is_current"] ? tx("fin.1001") : ""}` }))} />
      <Callout>{tx("fin.1018")}</Callout>
      <Facts items={[[tx("fin.1155"), money(a["gross"])], [tx("fin.1033"), money(a["discount"])], [tx("fin.1035"), money(a["net"])], [tx("fin.1036"), money(a["recorded"])], [tx("fin.1043"), money(a["remaining"])],
        [tx("fin.1156"), money(prevRem)], [tx("fin.1157"), money(num(a["remaining"]) + prevRem)], [tx("fin.1158"), money(num(a["credit"]) + prevCredit)]]} />
      {f.student["placed"] === false && !f.obligations.length ? <Callout>{tx("fin.1019")}</Callout> : null}
      {(["tuition", "transport"] as const).flatMap((k) => [1, 2].map((t) => ({ k, t, o: cell(k, t) }))).filter((r) => r.k === "tuition" || (!!r.o && r.o.status !== "void")).map(({ k, t, o }) => (
        <StaffRow key={`${k}${t}`} icon={Receipt} tone={o && num(o.balance.remaining) > 0 ? "amber" : "mint"} title={`${KIND_LABEL[k]} — ${TERM_LABEL(t)}`} chips={[{ label: paymentState(o) }]}
          lines={o ? [tx("fin.1159", { gross: money(o.balance.gross), n: num(o.balance.discount) ? `− ${money(o.balance.discount)}` : "—" }), tx("fin.1160", { net: money(o.balance.net), recorded: money(o.balance.recorded), remaining: money(o.balance.remaining) })] : [tx("fin.1161")]} />
      ))}
      {f.caps["collect"] ? <StaffActions><Button title={tx("fin.1162")} disabled={!f.obligations.some((o) => num(o.balance.remaining) > 0) && prevRem <= 0} onPress={() => setCollecting(true)} /></StaffActions>
        : <Callout>{tx("fin.1020")}</Callout>}
      {f.caps["setup"] || f.caps["transport"] || f.caps["discount"] ? (
        <StaffActions>
          {f.caps["setup"] && yid ? <Button title={tx("fin.1163")} variant="secondary" disabled={busy} onPress={async () => { if (await ask.confirm(tx("fin.763"), tx("fin.1164"))) await run(() => sfCreateTuition(id, yid), tx("fin.1165"), refresh); }} /> : null}
          {f.caps["transport"] && yid ? <Button title={tx("fin.1166")} variant="secondary" onPress={() => setDlg("transport")} /> : null}
          {f.caps["discount"] ? <Button title={tx("fin.1167")} variant="secondary" disabled={!f.obligations.length} onPress={() => setDlg("discount")} /> : null}
        </StaffActions>
      ) : null}
      {prev.length > 0 && year ? <>
        <SSection title={tx("fin.912")} />
        {prev.map((p: Row) => { const o = p["obligation"] as Obligation; const b = o.balance; return <StaffRow key={String(p["carry_id"])} icon={Banknote} tone={num(b.remaining) > 0 ? "danger" : "muted"} title={`${obLabel(o)} · ${yearLabel(p["year"])}`}
          lines={[String(p["school"] ?? ""), tx("fin.1168", { net: money(b.net), recorded: money(b.recorded), remaining: money(b.remaining) }), p["days_late"] ? tx("fin.1169", { n: cnt(p["days_late"]) }) : num(b.remaining) > 0 ? tx("fin.1170") : num(b.credit) > 0 ? tx("fin.807") : tx("fin.808")]}>
          {f.caps["setup"] && num(b.credit) > 0 ? <StaffActions><Button title={tx("fin.1171")} variant="secondary" onPress={() => setDlg({ credit: p, refund: false })} /><Button title={tx("fin.136")} variant="ghost" onPress={() => setDlg({ credit: p, refund: true })} /></StaffActions> : null}
        </StaffRow>; })}
      </> : null}
      <SSection title={tx("fin.1172", { length: cnt(f.transport.length) })} />
      {f.transport.length === 0 ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.1021")}</AppText> : f.transport.map((t: Row) => (
        <StaffRow key={String(t["id"])} icon={Bus} tone="blue" title={TERM_LABEL(Number(t["term"]))} lines={t["active"] ? [tx("fin.1173", { n: TRANSPORT_LABEL[String(t["transport_type"])] ?? "", n2: (t["bus"] as Row | null)?.["code"] ?? "—", n3: (t["bus"] as Row | null)?.["plate"] ?? "" }), tx("fin.1174", { n: t["starts"] })] : [tx("fin.833")]} chips={t["exempt"] ? [{ label: tx("fin.806") }] : []} />
      ))}
      {yid ? <Siblings id={id} year={yid} /> : null}
      <SSection title={tx("fin.1175", { length: cnt(f.discounts.length) })} />
      {f.discounts.length === 0 ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.1022")}</AppText> : f.discounts.map((d: Row) => (
        <StaffRow key={String(d["id"])} icon={Receipt} tone={d["active"] ? "mint" : "muted"} title={String(d["name"])} chips={d["active"] ? [] : [{ label: tx("fin.1177", { n: d["manual_override"] ? tx("fin.1176") : "" }) }]} lines={[`${KIND_LABEL[String(d["kind"])] ?? ""} — ${TERM_LABEL(Number(d["term"]))}`, money(d["amount"])]}>
          {f.caps["setup"] ? <StaffActions>
            {d["active"] ? <Button title={tx("fin.74")} variant="secondary" disabled={busy} onPress={async () => { const amt = await ask.askText({ title: tx("fin.1178"), message: tx("fin.1179", { n: money(d["amount"]) }), label: tx("fin.514"), numeric: true, required: true }); if (amt === null) return; const r = await ask.askText({ title: tx("fin.1180"), label: tx("fin.66"), required: true }); if (r) await run(() => sfOverride(id, "discount_edit", String(d["id"]), Number(amt), r), tx("fin.1181"), refresh); }} /> : null}
            {d["active"] ? <Button title={tx("fin.31")} variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tx("fin.1182"), label: tx("fin.66"), required: true }); if (r) await run(() => sfOverride(id, "discount_remove", String(d["id"]), null, r), tx("fin.1183"), refresh); }} /> : null}
            {d["manual_override"] && !d["active"] ? <Button title={tx("fin.1184")} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tx("fin.1185"), label: tx("fin.66"), required: true }); if (r) await run(() => sfOverride(id, "exception_clear", String(d["id"]), null, r), tx("fin.1186"), refresh); }} /> : null}
          </StaffActions> : null}
        </StaffRow>
      ))}
      <SSection title={tx("fin.1187", { length: cnt(f.collections.length) })} />
      {f.collections.length === 0 ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.1023")}</AppText> : f.collections.map((c: Row) => {
        const r = (rc.data ?? []).find((x: Row) => x["collection_id"] === c["id"]);
        const files = (tf.data ?? []).filter((x) => x.collection_id === c["id"]);
        return (
          <StaffRow key={String(c["id"])} icon={Receipt} tone={c["status"] === "reversed" ? "danger" : "mint"} title={money(c["amount"])} chips={[{ label: COLLECTION_STATUS[String(c["status"])] ?? String(c["status"]), tone: c["status"] === "reversed" ? "danger" : "mint" }]}
            lines={[`${METHOD_LABEL[String(c["method"])] ?? ""} · ${c["paid_at"]}${c["ref"] ? tx("fin.1094", { n: c["ref"] }) : ""}`, r ? tx("fin.1188", { n: r["number"] }) : null]}>
            <StaffActions>
              {files.map((x, i) => <Button key={x.id} title={tx("fin.1189", { n: files.length > 1 ? ` ${i + 1}` : "" })} variant="secondary" onPress={async () => { const u = await sfFileUrl(x.path); if (u) void Linking.openURL(u); }} />)}
              {c["method"] === "bank" && f.caps["collect"] && c["status"] !== "reversed" && files.length < 3 ? <Button title={tx("fin.1190")} variant="secondary" disabled={busy} onPress={async () => {
                const d = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true, type: ["image/jpeg", "image/png", "image/webp", "application/pdf"] });
                if (d.canceled || !d.assets[0]) return; const as = d.assets[0];
                await run(() => sfUploadTransfer(String(c["id"]), { uri: as.uri, name: as.name, mime: as.mimeType || "application/octet-stream", size: as.size ?? 0 }), tx("fin.1191"), refresh);
              }} /> : null}
              {f.caps["setup"] && c["status"] !== "reversed" && !c["accounting_confirmed"] ? <Button title={tx("fin.1192")} variant="ghost" onPress={async () => { const why = await ask.askText({ title: tx("fin.1193"), label: tx("fin.66"), required: true }); if (why) await run(() => sfReverse(id, String(c["id"]), why), tx("fin.1194"), refresh); }} /> : null}
            </StaffActions>
          </StaffRow>
        );
      })}
      <AppText color={thm.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tx("fin.1024")}</AppText>
      {f.events.length > 0 ? <><SSection title={tx("fin.1195", { length: cnt(f.events.length) })} />{[...f.events].reverse().slice(0, 30).map((e: Row) => <AppText key={String(e["id"])} color={thm.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{`${dtm(e["created_at"])} · ${EVENT_LABEL[String(e["action"])] ?? e["action"]}${e["reason"] ? ` — ${e["reason"]}` : ""}`}</AppText>)}</> : null}
      <StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};

const CollectForm: React.FC<{ f: Fin; id: string; done: () => void; cancel: () => void }> = ({ f, id, done, cancel }) => { const thm = useTheme();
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
    if (!(await ask.confirm(tx("fin.1196"), tx("fin.1197", { n: money(total) }), tx("fin.1196")))) return;
    await run(async () => {
      // الدافع هو الموظف المسجِّل ويفرضه الخادم؛ لا نرسل قيمة من الجهاز.
      const cid = await sfCollect(id, key, { method: v.method, paid_at: v.paid_at, ref: v.ref, payer: "", notes: v.notes, allocations: rows });
      let failed = 0;
      if (v.method === "bank") for (const t of transfer) { try { await sfUploadTransfer(String(cid), t); } catch { failed++; } }
      const r = (await sfStudentReceipts(id)).find((x: Row) => x["collection_id"] === cid) ?? null;
      setReceipt(r ?? ({ number: "—", snapshot: {} } as Row));
      if (failed) throw new Error(tx("fin.1198", { failed }));
    }, tx("fin.1199"));
  };
  if (receipt) return (
    <>
      <SSection title={tx("fin.1188", { n: String(receipt["number"]) })} />
      <Facts items={receipt["snapshot"] && Object.keys(receipt["snapshot"] as object).length ? ReceiptLines(receipt) : [[tx("fin.1200"), tx("fin.1201")]]} />
      <StaffActions><Button title={tx("fin.188")} onPress={done} /></StaffActions>
    </>
  );
  return (
    <>
      {ask.node}{node}
      <SSection title={tx("fin.1202", { n: String(f.student["name"]) })} />
      <Facts items={[[tx("fin.1203"), money(remainingAll)], [tx("fin.1204"), money(total)]]} />
      <StaffActions><Button title={tx("fin.1205")} variant="secondary" onPress={() => setAmounts(Object.fromEntries(open.map((o) => [o.id, String(o.balance.remaining)])))} /></StaffActions>
      {open.length === 0 ? <AppText color={thm.x.subtitle}>{tx("fin.1025")}</AppText> : null}
      {open.map((o) => (
        <View key={o.id} style={{ gap: 6 }}>
          <AppText weight="bold" color={thm.x.title} style={{ fontSize: 13.5 }}>{obLabel(o)}</AppText>
          {prevYear.has(o.id) ? <AppText color={thm.s.danger} style={{ fontSize: 11.5 }}>{tx("fin.1026", { id: yearLabel(prevYear.get(o.id)) })}</AppText> : null}
          <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.1027", { remaining: money(o.balance.remaining) })}</AppText>
          <TextField label={tx("fin.1206", { n: obLabel(o) })} value={amounts[o.id] ?? ""} onChangeText={(t) => setAmounts({ ...amounts, [o.id]: t.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9.]/g, "") })} keyboardType="decimal-pad" ltr />
          <StaffActions><Button title={tx("fin.985")} variant="secondary" onPress={() => setAmounts({ ...amounts, [o.id]: String(o.balance.remaining) })} /></StaffActions>
        </View>
      ))}
      <AppText color={thm.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tx("fin.1028")}</AppText>
      <SSection title={tx("fin.1207")} />
      <SelectField label={tx("fin.823")} value={v.method} onChange={(m) => setV({ ...v, method: m })} options={METHODS} />
      <DateField label={tx("fin.849")} value={v.paid_at} onChange={(d) => setV({ ...v, paid_at: d })} max={todayRiyadh()} />
      <TextField label={tx("fin.1208", { n: v.method === "cash" ? tx("fin.334") : "" })} value={v.ref} onChangeText={(t) => setV({ ...v, ref: t })} ltr />
      <Callout>{tx("fin.1029")}</Callout>
      {v.method === "bank" ? (
        <>
          <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.1030")}</AppText>
          {transfer.map((t, i) => <StaffRow key={i} icon={FileText} tone="muted" title={t.name}><StaffActions><Button title={tx("fin.1209")} variant="ghost" onPress={() => setTransfer(transfer.filter((_, j) => j !== i))} /></StaffActions></StaffRow>)}
          {transfer.length < 3 ? <StaffActions><Button title={transfer.length ? tx("fin.1210") : tx("fin.1211")} variant="secondary" onPress={async () => {
            const d = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true, type: ["image/jpeg", "image/png", "image/webp", "application/pdf"] });
            if (d.canceled || !d.assets[0]) return; const as = d.assets[0];
            setTransfer([...transfer, { uri: as.uri, name: as.name, mime: as.mimeType || "application/octet-stream", size: as.size ?? 0 }].slice(0, 3));
          }} /></StaffActions> : null}
        </>
      ) : null}
      <TextField label={tx("fin.28")} value={v.notes} onChangeText={(t) => setV({ ...v, notes: t })} />
      {!ok && rows.length > 0 ? <Callout>{tx("fin.1031")}</Callout> : null}
      <StaffActions><Button title={busy ? tx("fin.1212") : tx("fin.1213", { n: money(total) })} disabled={!ok || busy} onPress={() => void submit()} /><Button title={tx("fin.39")} variant="ghost" onPress={cancel} /></StaffActions>
    </>
  );
};
export { sfCollect };
