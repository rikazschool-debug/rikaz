import React, { useState } from "react";
import { AppText, TextField } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { FileText, Wallet } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { carryCustody, custodyCaps, expenseAction, expenseList, expenseReviewEdit, newKey, type PcMe, type Row } from "../../../api/staff-finance";
import { E_STATUS, R_KIND, R_STATUS, day, n2, num, sar, statusTone } from "./shared";
import { Callout, Facts } from "./ui";
import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
import { useExport } from "../../../components/staff/useExport";/** إجراءات العهدة: طلبات مرتبطة، ترحيل المتبقي، مطابقة التسوية وطلبات العهدة. الخادم يعيد كل فحص (pc_custody_caps). */

/** إجراءات العهدة: طلبات مرتبطة، ترحيل المتبقي، مطابقة التسوية وطلبات العهدة. الخادم يعيد كل فحص (pc_custody_caps). */
export const CustodyOps: React.FC<{ c: Row; me: PcMe; newRequest: (kind: string, custody: string) => void; openRequest: (id: string) => void; reload: () => void }> = ({ c, me, newRequest, openRequest, reload }) => { const thm = useTheme();
  const q = useLoad(() => custodyCaps(c.id), [c.id, c.rev]);
  const [carry, setCarry] = useState(false);
  const [amount, setAmount] = useState(""); const [target, setTarget] = useState(""); const [reason, setReason] = useState(""); const [key] = useState(newKey);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const k = q.data as Row | null;
  if (!k) return null;
  const done = () => { setCarry(false); setAmount(""); setTarget(""); setReason(""); q.reload(); reload(); };
  const reqs = (k["requests"] ?? []) as Row[];
  const actions: [string, string, boolean][] = [[tx("fin.426"), "topup", !!k["topup"]], [tx("fin.427"), "purchase", !!k["purchase"]], [tx("fin.428"), "settlement", !!k["settle"]], [tx("fin.429"), "adjust", !!k["adjust"]], [tx("fin.430"), "transfer", !!k["transfer"]]];
  const shown = actions.filter((a) => a[2]);
  const st = k["settlement"] as Row | null;
  const transferDone = reqs.find((x) => x["kind"] === "transfer" && x["status"] === "done");
  return (
    <>
      {ask.node}
      {shown.length || k["carry"] ? (
        <>
          <SSection title={tx("fin.431")} />
          <StaffActions>
            {shown.map(([t, kind]) => <Button key={kind} title={t} variant="secondary" onPress={() => newRequest(kind, c.id)} />)}
            {k["carry"] ? <Button title={tx("fin.432")} variant="secondary" onPress={() => setCarry(!carry)} /> : null}
          </StaffActions>
        </>
      ) : null}
      {carry ? (
        <>
          <SSection title={tx("fin.433")} />
          {!((k["carry_targets"] ?? []) as Row[]).length ? <Callout>{tx("fin.420", { holder: c.holder })}</Callout> : (
            <>
              <SelectField label={tx("fin.434")} value={target} onChange={setTarget} options={[{ value: "", label: tx("fin.15") }, ...((k["carry_targets"] ?? []) as Row[]).map((t) => ({ value: String(t["id"]), label: `${t["ref"]} · ${t["purpose"]}` }))]} />
              <TextField label={tx("fin.435", { available: sar(c.bal.available) })} value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad" ltr />
              <TextField label={tx("fin.66")} value={reason} onChangeText={setReason} />
              {node}
              <StaffActions>
                <Button title={tx("fin.436")} disabled={busy || !target || !Number(amount) || reason.trim().length < 3} onPress={async () => { if (await ask.confirm(tx("fin.437"), tx("fin.438", { n: sar(amount) }), tx("fin.436"))) await run(() => carryCustody(c.id, target, Number(amount), reason, key), tx("fin.439"), done); }} />
                <Button title={tx("fin.39")} variant="ghost" onPress={() => setCarry(false)} />
              </StaffActions>
            </>
          )}
        </>
      ) : null}
      {c.status === "closed" && transferDone ? (
        <>
          <Callout>{tx("fin.421")}</Callout>
          <StaffActions><Button title={tx("fin.440", { n: transferDone["ref"] })} variant="secondary" onPress={() => openRequest(String(transferDone["id"]))} /></StaffActions>
          {c.closed_at ? <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.422", { closed_at: day(c.closed_at), n: String(k["closed_by"] ?? "") })}</AppText> : null}
        </>
      ) : null}
      {st && (c.status === "settling" || (c.status === "closed" && !transferDone)) ? (
        <>
          <SSection title={c.status === "closed" ? tx("fin.441") : tx("fin.442")} />
          <Facts items={[[tx("fin.443"), n2(st["expenses"]["approved"])], [tx("fin.154"), sar(st["expenses"]["net"])], [tx("fin.155"), sar(st["expenses"]["vat"])], [tx("fin.392"), sar(st["expenses"]["total"])], [tx("fin.444"), sar(st["bal"]["returned"])], [tx("fin.445"), sar(st["bal"]["carried"])]]} />
          {((st["items"] ?? []) as Row[]).map((x) => <AppText key={String(x["key"])} color={x["ok"] ? thm.x.link : thm.s.danger} style={{ fontSize: 13, lineHeight: 21 }}>{`${x["ok"] ? "✓" : "✗"} ${x["label"]}${!x["ok"] && x["value"] != null ? ` (${x["key"] === "balance" || x["key"] === "pending" ? sar(x["value"]) : x["value"]})` : ""}`}</AppText>)}
          {c.closed_at ? <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.422", { closed_at: day(c.closed_at), n: String(k["closed_by"] ?? "") })}</AppText> : null}
          {c.status === "settling" && !k["close"] && me.caps.approve ? <AppText color={thm.x.subtitle} style={{ fontSize: 12 }}>{tx("fin.423")}</AppText> : null}
        </>
      ) : null}
      {reqs.length > 0 ? (
        <>
          <SSection title={tx("fin.446", { length: n2(reqs.length) })} />
          {reqs.map((r) => <StaffRow key={String(r["id"])} icon={Wallet} tone={statusTone(String(r["status"]))} title={`${r["ref"]} · ${R_KIND[String(r["kind"])] ?? r["kind"]}`} onPress={() => openRequest(String(r["id"]))} chips={[{ label: R_STATUS[String(r["status"])] ?? String(r["status"]), tone: statusTone(String(r["status"])) }]} lines={[String(r["purpose"] ?? ""), r["amount"] != null ? sar(r["amount"]) : ""]} />)}
        </>
      ) : null}
    </>
  );
};/** كشف مشتريات عهدة: كل فواتيرها للمراجعة (اعتماد/إعادة/رفض/تعديل مع سبب). الخادم يطبّق فصل المهام والحدود (pc_expense_action). */

/** كشف مشتريات عهدة: كل فواتيرها للمراجعة (اعتماد/إعادة/رفض/تعديل مع سبب). الخادم يطبّق فصل المهام والحدود (pc_expense_action). */
export const SettlementSheet: React.FC<{ org: string; custodyId: string; title: string; me: PcMe; open: (id: string) => void; readOnly?: boolean }> = ({ org, custodyId, title, me, open, readOnly }) => { const thm = useTheme();
  const q = useLoad(() => expenseList({ org, custody: custodyId, limit: 200 }), [org, custodyId]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<Row | null>(null);
  const [d, setD] = useState({ supplier: "", invoice_no: "", description: "", purchase_date: "", amount: "" });
  const rows = [...((q.data?.rows ?? []) as Row[])].sort((a, b) => String(a["purchase_date"]).localeCompare(String(b["purchase_date"])));
  const approved = rows.filter((r) => r["status"] === "approved");
  const pending = rows.filter((r) => ["submitted", "in_review"].includes(r["status"]));
  const sum = (xs: Row[], k: string) => xs.reduce((s, x) => s + num(x[k]), 0);
  const act = async (e: Row, action: "approve" | "return" | "reject") => {
    let reason: string | null = null;
    if (action === "approve") { if (!(await ask.confirm(tx("fin.447"), tx("fin.448", { n: e["ref"], n2: sar(e["total"]) })))) return; }
    else { reason = await ask.askText({ title: action === "return" ? tx("fin.449") : tx("fin.132"), label: tx("fin.66"), required: true }); if (!reason) return; }
    await run(() => expenseAction(String(e["id"]), action, Number(e["rev"]), reason), action === "approve" ? tx("fin.450") : action === "return" ? tx("fin.451") : tx("fin.81"), q.reload);
  };
  const startEdit = (e: Row) => { setEdit(e); setD({ supplier: e["supplier"] ?? "", invoice_no: e["invoice_no"] ?? "", description: e["description"] ?? "", purchase_date: e["purchase_date"] ?? "", amount: String(e["vat_inclusive"] ? e["total"] : e["net"]) }); };
  const save = async () => {
    if (!edit) return; const p: Row = {};
    for (const k of ["supplier", "invoice_no", "description", "purchase_date"] as const) if (d[k] !== (edit[k] ?? "")) p[k] = d[k];
    if (Number(d.amount) !== num(edit["vat_inclusive"] ? edit["total"] : edit["net"])) p["amount"] = Number(d.amount);
    if (!Object.keys(p).length) { setEdit(null); return; }
    const reason = await ask.askText({ title: tx("fin.452"), label: tx("fin.66"), required: true });
    if (!reason) return;
    await run(() => expenseReviewEdit(String(edit["id"]), Number(edit["rev"]), p, reason), tx("fin.453"), () => { setEdit(null); q.reload(); });
  };
  const { exportTable, node: exportNode } = useExport();
  const share = () => exportTable(title, ["#", tx("fin.376"), tx("fin.138"), tx("fin.13"), tx("fin.21"), tx("fin.22"), tx("fin.23"), tx("fin.24"), tx("fin.154"), tx("fin.155"), tx("fin.392"), tx("fin.391")],
    [...rows.map((e, i) => [i + 1, e["ref"], e["purchase_date"], e["school"] ?? "", e["supplier"], e["invoice_no"] ?? "", e["description"], e["category"] ?? "", num(e["net"]), num(e["vat"]), num(e["total"]), E_STATUS[e["status"]] ?? e["status"]] as (string | number)[]),
      ["", tx("fin.454"), "", "", "", "", "", "", sum(approved, "net"), sum(approved, "vat"), sum(approved, "total"), ""]]);
  if (edit) return (
    <>
      {ask.node}
      <SSection title={tx("fin.455", { n: edit["ref"] })} />
      <TextField label={tx("fin.21")} value={d.supplier} onChangeText={(v) => setD({ ...d, supplier: v })} />
      <TextField label={tx("fin.22")} value={d.invoice_no} onChangeText={(v) => setD({ ...d, invoice_no: v })} />
      <TextField label={tx("fin.23")} value={d.description} onChangeText={(v) => setD({ ...d, description: v })} />
      <DateField label={tx("fin.138")} value={d.purchase_date} onChange={(v) => setD({ ...d, purchase_date: v })} />
      <TextField label={tx("fin.456")} value={d.amount} onChangeText={(v) => setD({ ...d, amount: v.replace(/[^0-9.]/g, "") })} keyboardType="decimal-pad" ltr />
      {node}
      <StaffActions><Button title={tx("fin.352")} disabled={busy} onPress={() => void save()} /><Button title={tx("fin.457")} variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
    </>
  );
  return (
    <>
      {ask.node}{node}{exportNode}
      <SSection title={tx("fin.459", { title, length: n2(rows.length), n: pending.length ? tx("fin.458", { length: n2(pending.length) }) : "" })} />
      {q.loading ? <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText> : null}
      {!q.loading && !rows.length ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.424")}</AppText> : null}
      {rows.map((e, i) => {
        const decide = !readOnly && me.caps.approve && ["submitted", "in_review"].includes(e["status"]);
        return (
          <StaffRow key={String(e["id"])} icon={FileText} tone={statusTone(e["status"])} title={`${i + 1}. ${e["ref"]} · ${e["description"] ?? ""}`} onPress={() => open(String(e["id"]))} chips={[{ label: E_STATUS[e["status"]] ?? e["status"], tone: statusTone(e["status"]) }]}
            lines={[`${day(e["purchase_date"])} · ${e["supplier"] ?? ""}${e["invoice_no"] ? ` · ${e["invoice_no"]}` : ""}`, tx("fin.460", { n: e["category"] ?? "", n2: sar(e["net"]), n3: sar(e["vat"]), n4: sar(e["total"]) })]}>
            {decide ? <StaffActions>
              <Button title={tx("fin.77")} disabled={busy} onPress={() => void act(e, "approve")} />
              <Button title={tx("fin.74")} variant="secondary" onPress={() => startEdit(e)} />
              <Button title={tx("fin.461")} variant="secondary" onPress={() => void act(e, "return")} />
              <Button title={tx("fin.80")} variant="ghost" onPress={() => void act(e, "reject")} />
            </StaffActions> : null}
          </StaffRow>
        );
      })}
      {rows.length ? <Facts items={[[tx("fin.462", { length: n2(rows.length) }), sar(sum(rows, "total"))], [tx("fin.154"), sar(sum(rows, "net"))], [tx("fin.155"), sar(sum(rows, "vat"))], [tx("fin.463", { length: n2(approved.length) }), sar(sum(approved, "total"))],
        ...(rows.some((r) => ["draft", "returned"].includes(r["status"])) ? [[tx("fin.60"), tx("fin.464")] as [string, string]] : pending.length ? [[tx("fin.465"), sar(sum(pending, "total"))] as [string, string]] : [])]} /> : null}
      {me.caps.export && rows.length > 0 ? <StaffActions><Button title={tx("fin.466")} variant="secondary" onPress={() => void share()} /></StaffActions> : null}
      {!readOnly ? <AppText color={thm.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tx("fin.425")}</AppText> : null}
    </>
  );
};
