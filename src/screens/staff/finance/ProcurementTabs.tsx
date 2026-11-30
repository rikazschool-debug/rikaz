import { FormBuilder } from "./ProcurementFormBuilder";
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SChips, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { Building2, BarChart3 } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { pcBranchOverview, pcCategorySave, pcReport, pcSettingsLog, pcSettingsSave, pcSummary, type PcMe, type Row } from "../../../api/staff-finance";
import { C_STATUS, MOVE, day, n2, sar } from "./shared";
import { Callout, Facts } from "./ui";
import { useExport } from "../../../components/staff/useExport";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
export const BranchOverview: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => pcBranchOverview(org), [org]);
  const { exportTable, node: exportNode } = useExport();
  if (!q.data?.length) return null;
  const rows = q.data as Row[]; const t = (k: string) => rows.reduce((a, r) => a + Number(r[k] ?? 0), 0);
  return (
    <>
      {exportNode}
      <SSection title={tx("fin.497")} />
      <StaffActions><Button title={tx("fin.373")} variant="secondary" onPress={() => void exportTable(tx("fin.498"), [tx("fin.13"), tx("fin.499"), tx("fin.500"), tx("fin.501"), tx("fin.378"), tx("fin.465"), tx("fin.502"), tx("fin.503"), tx("fin.504")],
        [...rows.map((r) => [r.name, Number(r.needs_open), Number(r.needs_done), Number(r.inv_approved), Number(r.spent), Number(r.pending_total), Number(r.inv_draft), Number(r.custodies_open), Number(r.balance)]), ...(rows.length > 1 ? [[tx("fin.392"), t("needs_open"), t("needs_done"), t("inv_approved"), t("spent"), t("pending_total"), t("inv_draft"), t("custodies_open"), t("balance")]] : [])])} /></StaffActions>
      {q.data.map((r: Row) => (
        <StaffRow key={r.id} icon={Building2} tone={Number(r.inv_draft) ? "amber" : "mint"} title={r.name}
          lines={[tx("fin.505", { needs_open: n2(r.needs_open), needs_done: n2(r.needs_done) }), tx("fin.506", { inv_approved: n2(r.inv_approved), spent: sar(r.spent) }), tx("fin.507", { inv_pending: n2(r.inv_pending), pending_total: sar(r.pending_total), inv_draft: n2(r.inv_draft) }), tx("fin.508", { custodies_open: n2(r.custodies_open), balance: sar(r.balance) })]} />
      ))}
    </>
  );
};

export const SummaryBlock: React.FC<{ org: string; me: PcMe }> = ({ org, me }) => { const thm = useTheme();
  const [school, setSchool] = useState("");
  const q = useLoad(() => pcSummary(org, school || null), [org, school]);
  const s = q.data as Row | null;
  const { exportTable, node: exportNode } = useExport();
  const cards: [string, string | number][] = s ? [[tx("fin.503"), n2(s.open)], [tx("fin.73"), n2(s.overdue)], [tx("fin.509"), n2(s.awaiting)], [tx("fin.510"), sar(s.disbursed)], [tx("fin.95"), sar(s.spent)], [tx("fin.365"), sar(s.pending)], [tx("fin.101"), sar(s.book)], [tx("fin.102"), sar(s.available)]] : [];
  return (
    <>
      {exportNode}
      <SSection title={tx("fin.511")} />
      {s ? <StaffActions><Button title={tx("fin.373")} variant="secondary" onPress={() => void exportTable(tx("fin.512", { n: school ? ` — ${me.schools.find((x) => x.id === school)?.name ?? ""}` : "" }), [tx("fin.513"), tx("fin.514"), "", "", "", ""], [...cards.map(([l, v]) => [l, v, "", "", "", ""]), ["", "", "", "", "", ""], [tx("fin.515"), tx("fin.516"), tx("fin.517"), tx("fin.518"), tx("fin.519"), tx("fin.520")], ...[...((s.by_holder ?? []) as Row[]), ...((s.by_school ?? []) as Row[])].map((r) => [r.name, Number(r.count), Number(r.disbursed), Number(r.spent), Number(r.pending), Number(r.book)])])} /></StaffActions> : null}
      {me.schools.length > 1 ? <SelectField label={tx("fin.13")} value={school} onChange={setSchool} options={[{ value: "", label: tx("fin.521") }, ...me.schools.map((x) => ({ value: x.id, label: x.name }))]} /> : null}
      {s ? (
        <>
          <Facts items={[[tx("fin.503"), n2(s.open)], [tx("fin.73"), n2(s.overdue)], [tx("fin.509"), n2(s.awaiting)], [tx("fin.510"), sar(s.disbursed)], [tx("fin.95"), sar(s.spent)], [tx("fin.365"), sar(s.pending)], [tx("fin.101"), sar(s.book)], [tx("fin.102"), sar(s.available)]]} />
          <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.491")}</AppText>
          {[[tx("fin.522"), s.by_holder], [tx("fin.523"), s.by_school]].map(([t, rows]) => (rows as Row[] | undefined)?.length ? (
            <React.Fragment key={t as string}>
              <SSection title={t as string} />
              {(rows as Row[]).map((r, i) => <StaffRow key={i} icon={BarChart3} tone="muted" title={r.name} lines={[tx("fin.524", { count: n2(r.count), disbursed: sar(r.disbursed) }), tx("fin.525", { spent: sar(r.spent), pending: sar(r.pending) }), tx("fin.526", { book: sar(r.book) })]} />)}
            </React.Fragment>
          ) : null)}
        </>
      ) : <AppText color={thm.x.subtitle}>{q.error ? tx("fin.63") : tx("fin.64")}</AppText>}
    </>
  );
};

type Kind = "purchases" | "person" | "person_moves" | "settlements";
const KINDS: { key: Kind; label: string }[] = [{ key: "purchases", get label() { return tx("fin.527"); } }, { key: "person", get label() { return tx("fin.528"); } }, { key: "person_moves", get label() { return tx("fin.529"); } }, { key: "settlements", get label() { return tx("fin.530"); } }];
const GROUPS: Record<string, string> = { get supplier() { return tx("fin.21"); }, get category() { return tx("fin.24"); }, get school() { return tx("fin.13"); }, get month() { return tx("fin.531"); } };

const nn = (v: unknown) => Number(v ?? 0);/** أعمدة التقارير مطابقة لـ columns() في الويب (reports.tsx). */
/** أعمدة التقارير مطابقة لـ columns() في الويب (reports.tsx). */
const reportCols = (kind: string, group: string): { h: string[]; row: (r: Row) => (string | number)[] } =>
  kind === "purchases" ? { h: [GROUPS[group] ?? "", tx("fin.532"), tx("fin.533"), tx("fin.154"), tx("fin.155"), tx("fin.392")], row: (r) => [r.name, r.count, r.tax_count, nn(r.net), nn(r.vat), nn(r.total)] }
  : kind === "person" ? { h: [tx("fin.534"), tx("fin.474"), tx("fin.361"), tx("fin.535"), tx("fin.517"), tx("fin.445"), tx("fin.518"), tx("fin.96"), tx("fin.444"), tx("fin.536"), tx("fin.519"), tx("fin.520")], row: (r) => [r.name, r.count, r.open, r.overdue, nn(r.disbursed), nn(r.carried), nn(r.spent), nn(r.refunds), nn(r.returned), nn(r.adjusted), nn(r.pending), nn(r.book)] }
  : kind === "person_moves" ? { h: [tx("fin.20"), tx("fin.14"), tx("fin.537"), tx("fin.376"), tx("fin.23"), tx("fin.26"), tx("fin.538")], row: (r) => [day(r.at), r.custody, MOVE[r.kind] ?? r.kind, r.ref, r.note ?? "", nn(r.amount), nn(r.running)] }
  : { h: [tx("fin.14"), tx("fin.85"), tx("fin.13"), tx("fin.391"), tx("fin.517"), tx("fin.518"), tx("fin.96"), tx("fin.444"), tx("fin.445"), tx("fin.536"), tx("fin.519"), tx("fin.539"), tx("fin.540")], row: (r) => [r.ref, r.holder, r.school, C_STATUS[r.status] ?? r.status, nn(r.disbursed), nn(r.spent), nn(r.refunds), nn(r.returned), nn(r.carried), nn(r.adjusted), nn(r.pending), nn(r.book), r.closed_at ? day(r.closed_at) : "—"] };
const SUMK: Record<string, string> = { get net() { return tx("fin.154"); }, get vat() { return tx("fin.155"); }, get total() { return tx("fin.392"); }, get count() { return tx("fin.541"); }, get disbursed() { return tx("fin.542"); }, get spent() { return tx("fin.518"); }, get pending() { return tx("fin.519"); }, get book() { return tx("fin.520"); }, get returned() { return tx("fin.444"); }, get in() { return tx("fin.543"); }, get out() { return tx("fin.544"); } };
export const ReportsBlock: React.FC<{ org: string; me: PcMe }> = ({ org, me }) => { const thm = useTheme();
  const [kind, setKind] = useState<Kind>("purchases"); const [group, setGroup] = useState("supplier");
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [school, setSchool] = useState(""); const [holder, setHolder] = useState("");
  const d = { from: from || null, to: to || null, school: school || null, holder: holder || null, group };
  const holders = useLoad(() => pcReport(org, "person", {}, 200, 0).then((r) => (r.rows ?? []) as Row[]), [org]);
  const ready = kind !== "person_moves" || !!holder;
  const q = useLoad(() => (ready ? pcReport(org, kind, d, 50, 0) : Promise.resolve(null)), [org, kind, group, from, to, school, holder, ready]);
  const { exportTable, node: exportNode } = useExport();
  const { busy: xbusy, run: xrun, node: xnode } = useRunner();
  const data = q.data as Row | null;
  const cols = reportCols(kind, group);
  const doExport = () => xrun(async () => {
    const all = (await pcReport(org, kind, d, 5000, 0)) as Row;
    const sch = me.schools.find((x) => x.id === school)?.name;
    const note = all.sums ? Object.entries(all.sums as Record<string, unknown>).map(([k, v]) => `${SUMK[k] ?? k}: ${k === "count" ? String(v) : sar(v)}`).join(" · ") : "";
    const title = tx("fin.545", { n: KINDS.find((k) => k.key === kind)?.label ?? "", n2: kind === "person_moves" && all.name ? ` — ${all.name}` : "" });
    const filters = [kind === "purchases" ? tx("fin.546", { n: GROUPS[group] }) : "", from && tx("fin.547", { from }), to && tx("fin.548", { to }), sch ? tx("fin.549", { sch }) : ""].filter(Boolean).join(" · ");
    await exportTable(`${title}${filters ? `\n${filters}` : ""}${note ? `\n${note}` : ""}`, cols.h, (all.rows as Row[]).map(cols.row));
  }, "");
  const s = data?.sums as Row | undefined;
  return (
    <>
      {exportNode}{xnode}
      <SChips items={KINDS} value={kind} onChange={setKind} label={tx("fin.550")} />
      {kind === "purchases" ? <SelectField label={tx("fin.551")} value={group} onChange={setGroup} options={Object.entries(GROUPS).map(([value, l]) => ({ value, label: tx("fin.552", { l }) }))} /> : null}
      {(kind === "person_moves" || kind === "settlements" || kind === "purchases") && (holders.data?.length ?? 0) > 0
        ? <SelectField label={tx("fin.534")} value={holder} onChange={setHolder} placeholder={tx("fin.553")} options={[...(kind === "person_moves" ? [] : [{ value: "", label: tx("fin.554") }]), ...holders.data!.map((h) => ({ value: h.holder_id, label: h.name }))]} /> : null}
      {me.schools.length > 1 ? <SelectField label={tx("fin.13")} value={school} onChange={setSchool} options={[{ value: "", label: tx("fin.287") }, ...me.schools.map((x) => ({ value: x.id, label: x.name }))]} /> : null}
      <DateField label={tx("fin.371")} value={from} onChange={setFrom} max={to || undefined} />
      <DateField label={tx("fin.372")} value={to} onChange={setTo} min={from || undefined} />
      {!ready ? <Callout>{tx("fin.492")}</Callout> : q.loading ? <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText> : q.error ? <Button title={tx("fin.417")} onPress={q.reload} /> : !data?.rows?.length ? <Callout>{tx("fin.493")}</Callout> : (
        <>
          {s ? <Callout>{kind === "purchases" ? tx("fin.555", { count: n2(s.count), net: sar(s.net), vat: sar(s.vat), total: sar(s.total) }) : kind === "person_moves" ? tx("fin.556", { in: sar(s.in), out: sar(s.out), net: sar(s.net) }) : tx("fin.557", { disbursed: sar(s.disbursed), spent: sar(s.spent), pending: sar(s.pending), book: sar(s.book) })}</Callout> : null}
          {(data.rows as Row[]).map((r, i) => (
            <StaffRow key={i} icon={BarChart3} tone="muted"
              title={kind === "purchases" ? String(r.name) : kind === "person" ? String(r.name) : kind === "person_moves" ? `${MOVE[r.kind] ?? r.kind} · ${sar(r.amount)}` : `${r.ref} · ${r.holder}`}
              lines={kind === "purchases" ? [tx("fin.558", { count: n2(r.count), tax_count: n2(r.tax_count) }), tx("fin.559", { net: sar(r.net), vat: sar(r.vat), total: sar(r.total) })]
                : kind === "person" ? [tx("fin.560", { count: n2(r.count), open: n2(r.open), overdue: n2(r.overdue) }), tx("fin.561", { disbursed: sar(r.disbursed), spent: sar(r.spent), pending: sar(r.pending) }), tx("fin.526", { book: sar(r.book) })]
                : kind === "person_moves" ? [`${day(r.at)} · ${r.custody} · ${r.ref}`, tx("fin.562", { n: r.note ?? "", running: sar(r.running) })]
                : [`${r.school} · ${C_STATUS[r.status] ?? r.status}`, tx("fin.561", { disbursed: sar(r.disbursed), spent: sar(r.spent), pending: sar(r.pending) }), tx("fin.564", { book: sar(r.book), n: r.closed_at ? tx("fin.563", { closed_at: day(r.closed_at) }) : "" })]} />
          ))}
          {me.caps.export && (data.rows as Row[]).length > 0 ? <StaffActions><Button title={tx("fin.565")} variant="secondary" disabled={xbusy} onPress={() => void doExport()} /></StaffActions> : null}
          {data.total > 50 ? <Callout>{tx("fin.494", { total: n2(data.total) })}</Callout> : null}
        </>
      )}
    </>
  );
};

const dec = (v: string) => v.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9.]/g, "");
export const SettingsBlock: React.FC<{ org: string; me: PcMe; reload: () => void }> = ({ org, me, reload }) => { const thm = useTheme();
  const st = me.settings ?? { vat_rate: 15, vat_inclusive: false, require_attachment: true, block_overdue: true, low_balance: 0, purchase_request_above: null, due_soon_days: 3, rev: 0 };
  const [f, setF] = useState({ vat_rate: String(st.vat_rate), vat_inclusive: st.vat_inclusive, require_attachment: st.require_attachment, block_overdue: st.block_overdue, low_balance: String(st.low_balance), purchase_above: st.purchase_request_above == null ? "" : String(st.purchase_request_above), due_soon: String(st.due_soon_days ?? 3) });
  const [cat, setCat] = useState("");
  const log = useLoad(() => pcSettingsLog(org), [org]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const save = async () => { const reason = await ask.askText({ title: tx("fin.566"), label: tx("fin.66"), required: true }); if (!reason) return; await run(() => pcSettingsSave(org, f, st.rev, reason), tx("fin.567"), () => { log.reload(); reload(); }); };
  return (
    <>
      {ask.node}{node}
      <SSection title={tx("fin.568")} />
      <TextField label={tx("fin.569")} value={f.vat_rate} onChangeText={(v) => setF({ ...f, vat_rate: dec(v) })} keyboardType="decimal-pad" ltr />
      <TextField label={tx("fin.570")} value={f.low_balance} onChangeText={(v) => setF({ ...f, low_balance: dec(v) })} keyboardType="decimal-pad" ltr />
      <TextField label={tx("fin.571")} value={f.purchase_above} onChangeText={(v) => setF({ ...f, purchase_above: dec(v) })} keyboardType="decimal-pad" ltr />
      <TextField label={tx("fin.572")} value={f.due_soon} onChangeText={(v) => setF({ ...f, due_soon: dec(v) })} keyboardType="number-pad" ltr />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title={f.vat_inclusive ? tx("fin.573") : tx("fin.574")} variant={f.vat_inclusive ? "primary" : "secondary"} onPress={() => setF({ ...f, vat_inclusive: !f.vat_inclusive })} />
        <Button title={f.block_overdue ? tx("fin.575") : tx("fin.576")} variant={f.block_overdue ? "primary" : "secondary"} onPress={() => setF({ ...f, block_overdue: !f.block_overdue })} />
      </View>
      <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.495")}</AppText>
      <StaffActions><Button title={tx("fin.352")} disabled={busy} onPress={() => void save()} /></StaffActions>
      <SSection title={tx("fin.577")} />
      <TextField label={tx("fin.578")} value={cat} onChangeText={setCat} />
      <StaffActions><Button title={tx("fin.579")} disabled={cat.trim().length < 2 || busy} onPress={() => void run(() => pcCategorySave(org, null, cat.trim(), false), tx("fin.580"), () => { setCat(""); reload(); })} /></StaffActions>
      {me.categories.map((c) => <StaffRow key={c.id} icon={BarChart3} tone="muted" title={c.name}><StaffActions><Button title={tx("fin.581")} variant="ghost" onPress={() => void run(() => pcCategorySave(org, c.id, c.name, true), tx("fin.582"), reload)} /></StaffActions></StaffRow>)}
      <FormBuilder org={org} />
      <SSection title={tx("fin.583")} />
      {!log.data?.length ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.496")}</AppText> : log.data.map((l: Row, i: number) => <AppText key={i} color={thm.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{`${day(l.at)} · ${l.action} · ${l.actor}${l.reason ? ` «${l.reason}»` : ""}`}</AppText>)}
    </>
  );
};
