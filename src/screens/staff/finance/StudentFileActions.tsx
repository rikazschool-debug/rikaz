import React, { useState } from "react";
import { AppText, TextField } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { ReceiptText as Receipt } from "../../../lib/icons";
import { newKey, sfCreditRefund, sfCreditUse, sfDiscountApply, sfDiscountPreview, sfTransportSave, type Row } from "../../../api/staff-finance";
import { KIND_LABEL, TERM_LABEL, TRANSPORT_LABEL, money, num, validAllocation, yearLabel, type Obligation } from "./sfLabels";
import { Callout } from "./ui";
import { todayRiyadh } from "./shared";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
const obLabel = (o: Obligation) => `${KIND_LABEL[o.kind]} — ${TERM_LABEL(o.term)}`;
type F = Row;/** تطبيق خصم متاح على مستحقات مؤهلة: معاينة من الخادم ثم اعتماد (caps.discount). */

/** تطبيق خصم متاح على مستحقات مؤهلة: معاينة من الخادم ثم اعتماد (caps.discount). */
export const DiscountSheet: React.FC<{ f: F; id: string; done: () => void; cancel: () => void }> = ({ f, id, done, cancel }) => { const thm = useTheme();
  const [disc, setDisc] = useState(""); const [obs, setObs] = useState<string[]>([]); const [preview, setPreview] = useState<Row[] | null>(null);
  const { busy, run, node } = useRunner();
  const avail = (f.available_discounts ?? []) as Row[]; const d = avail.find((x) => x["id"] === disc);
  const eligible = (f.obligations as Obligation[]).filter((o) => o.status === "pending" && (!d || d["kind"] === "both" || d["kind"] === o.kind) && (!d || (d["terms"] as number[]).includes(o.term)));
  return (
    <>
      <SSection title={tx("fin.956", { n: f.student["name"] })} />
      <SelectField label={tx("fin.814")} value={disc} onChange={(v) => { setDisc(v); setObs([]); setPreview(null); }} options={[{ value: "", label: tx("fin.957") }, ...avail.map((x) => ({ value: String(x["id"]), label: `${x["name"]} — ${x["value_type"] === "percent" ? `\u2066${x["value"]}%\u2069` : money(x["value"])}` }))]} />
      {d ? (eligible.length ? eligible.map((o) => (
        <StaffRow key={o.id} icon={Receipt} tone={obs.includes(o.id) ? "mint" : "muted"} title={`${obs.includes(o.id) ? "✓ " : ""}${obLabel(o)}`} lines={[tx("fin.958", { net: money(o.balance.net) })]} onPress={() => { setPreview(null); setObs(obs.includes(o.id) ? obs.filter((x) => x !== o.id) : [...obs, o.id]); }} />
      )) : <Callout>{tx("fin.953")}</Callout>) : null}
      {preview ? preview.map((p) => <AppText key={String(p["obligation_id"])} color={thm.x.title} style={{ fontSize: 12.5, lineHeight: 20 }}>{tx("fin.959", { n: KIND_LABEL[p["kind"]], n2: TERM_LABEL(p["term"]), n3: money(p["discount"]), net: money(p["balance"]?.net), remaining: money(p["balance"]?.remaining) })}</AppText>) : null}
      {node}
      <StaffActions>
        <Button title={tx("fin.245")} variant="secondary" disabled={busy || !disc || !obs.length} onPress={() => void run(async () => { setPreview(await sfDiscountPreview(id, disc, obs)); }, tx("fin.960"))} />
        <Button title={tx("fin.961")} disabled={busy || !preview} onPress={() => void run(() => sfDiscountApply(id, disc, obs), tx("fin.962"), done)} />
        <Button title={tx("fin.39")} variant="ghost" onPress={cancel} />
      </StaffActions>
    </>
  );
};/** اشتراك النقل لكل فصل: الباص المتاح ونوع الاشتراك وتاريخ البداية (caps.transport). */

/** اشتراك النقل لكل فصل: الباص المتاح ونوع الاشتراك وتاريخ البداية (caps.transport). */
export const TransportSheet: React.FC<{ f: F; id: string; yearId: string; done: () => void; cancel: () => void }> = ({ f, id, yearId, done, cancel }) => { const thm = useTheme();
  const cur = (t: number) => (f.transport as Row[]).find((x) => x["term"] === t && x["year_id"] === yearId);
  const init = (t: number) => ({ active: !!cur(t)?.["active"], bus_id: String(cur(t)?.["bus_id"] ?? ""), transport_type: String(cur(t)?.["transport_type"] ?? "round_trip") });
  const [subscribed, setSubscribed] = useState((f.transport as Row[]).some((x) => x["active"] && x["year_id"] === yearId));
  const [terms, setTerms] = useState<Record<number, ReturnType<typeof init>>>({ 1: init(1), 2: init(2) });
  const [starts, setStarts] = useState(todayRiyadh());
  const { busy, run, node } = useRunner();
  const buses = ((f.buses ?? []) as Row[]).filter((b) => b["op_status"] === "available");
  const save = async () => {
    for (const t of [1, 2]) {
      const v = terms[t]!; const active = subscribed && v.active;
      if (!active && !cur(t)?.["active"]) continue;
      try { await sfTransportSave(id, yearId, t, { active, bus_id: active ? v.bus_id : null, transport_type: active ? v.transport_type : null, starts }); } catch (e) { throw new Error(`${TERM_LABEL(t)}: ${e instanceof Error ? e.message : tx("fin.4")}`); }
    }
  };
  return (
    <>
      <SSection title={tx("fin.963", { n: f.student["name"] })} />
      <SelectField label={tx("fin.964")} value={subscribed ? "1" : "0"} onChange={(v) => setSubscribed(v === "1")} options={[{ value: "0", label: tx("fin.965") }, { value: "1", label: tx("fin.966") }]} />
      {subscribed ? <>
        <DateField label={tx("fin.967")} value={starts} onChange={setStarts} />
        {[1, 2].map((t) => (
          <React.Fragment key={t}>
            <SelectField label={`${TERM_LABEL(t)}`} value={terms[t]!.active ? "1" : "0"} onChange={(v) => setTerms({ ...terms, [t]: { ...terms[t]!, active: v === "1" } })} options={[{ value: "0", label: tx("fin.968") }, { value: "1", label: tx("fin.969") }]} />
            {terms[t]!.active ? <>
              <SelectField label={tx("fin.970", { n: TERM_LABEL(t) })} value={terms[t]!.bus_id} onChange={(v) => setTerms({ ...terms, [t]: { ...terms[t]!, bus_id: v } })} options={[{ value: "", label: tx("fin.971") }, ...buses.map((b) => ({ value: String(b["id"]), label: tx("fin.972", { n: b["code"], n2: b["plate"], n3: b["capacity"] }) }))]} />
              <SelectField label={tx("fin.973", { n: TERM_LABEL(t) })} value={terms[t]!.transport_type} onChange={(v) => setTerms({ ...terms, [t]: { ...terms[t]!, transport_type: v } })} options={Object.entries(TRANSPORT_LABEL).map(([value, label]) => ({ value, label }))} />
            </> : null}
          </React.Fragment>
        ))}
      </> : null}
      <AppText color={thm.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tx("fin.954")}</AppText>
      {node}
      <StaffActions><Button title={busy ? tx("fin.803") : tx("fin.974")} disabled={busy || (subscribed && [1, 2].some((t) => terms[t]!.active && !terms[t]!.bus_id))} onPress={() => void run(save, tx("fin.975"), done)} /><Button title={tx("fin.39")} variant="ghost" onPress={cancel} /></StaffActions>
    </>
  );
};/** استخدام رصيد دائن سابق لسداد مستحق، أو استرداده (caps.setup؛ لا يُحتسب تحصيلًا نقديًا). */

/** استخدام رصيد دائن سابق لسداد مستحق، أو استرداده (caps.setup؛ لا يُحتسب تحصيلًا نقديًا). */
export const CreditSheet: React.FC<{ f: F; id: string; p: Row; refund: boolean; done: () => void; cancel: () => void }> = ({ f, id, p, refund, done, cancel }) => { const thm = useTheme();
  const o = p["obligation"] as Obligation; const avail = num(o.balance.credit);
  const targets = (f.obligations as Obligation[]).filter((x) => x.status === "pending" && num(x.balance.remaining) > 0 && x.id !== o.id);
  const [target, setTarget] = useState(targets[0]?.id ?? ""); const [amount, setAmount] = useState(""); const [reason, setReason] = useState(""); const [method, setMethod] = useState("bank"); const [key] = useState(newKey);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const max = refund ? avail : Math.min(avail, num(targets.find((x) => x.id === target)?.balance.remaining));
  const v = Number(amount); const ok = validAllocation(v, max) && reason.trim().length >= 3 && (refund || !!target);
  return (
    <>
      {ask.node}
      <SSection title={tx("fin.977", { n: refund ? tx("fin.136") : tx("fin.976"), n2: f.student["name"] })} />
      <AppText color={thm.x.title} style={{ fontSize: 13 }}>{tx("fin.978", { n: obLabel(o), n2: yearLabel(p["year"]), n3: money(avail) })}</AppText>
      {!refund ? (targets.length ? <SelectField label={tx("fin.979")} value={target} onChange={setTarget} options={targets.map((x) => ({ value: x.id, label: tx("fin.980", { n: obLabel(x), remaining: money(x.balance.remaining) }) }))} /> : <Callout>{tx("fin.955")}</Callout>)
        : <SelectField label={tx("fin.981")} value={method} onChange={setMethod} options={[{ value: "bank", label: tx("fin.982") }, { value: "cash", label: tx("fin.983") }, { value: "other", label: tx("fin.984") }]} />}
      <TextField label={tx("fin.26")} value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad" ltr />
      <StaffActions><Button title={tx("fin.985")} variant="secondary" onPress={() => setAmount(String(max))} /></StaffActions>
      <TextField label={tx("fin.986")} value={reason} onChangeText={setReason} />
      {node}
      <StaffActions>
        <Button title={refund ? tx("fin.987") : tx("fin.988")} disabled={!ok || busy} onPress={async () => { if (await ask.confirm(refund ? tx("fin.989") : tx("fin.990"), tx("fin.991", { n: refund ? tx("fin.136") : tx("fin.976"), n2: money(v) }))) await run(() => (refund ? sfCreditRefund(id, key, o.id, v, method, reason) : sfCreditUse(id, key, o.id, target, v, reason)), refund ? tx("fin.992") : tx("fin.993"), done); }} />
        <Button title={tx("fin.39")} variant="ghost" onPress={cancel} />
      </StaffActions>
    </>
  );
};
