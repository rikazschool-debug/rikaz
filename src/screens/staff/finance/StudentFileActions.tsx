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

const obLabel = (o: Obligation) => `${KIND_LABEL[o.kind]} — ${TERM_LABEL(o.term)}`;
type F = Row;

/** تطبيق خصم متاح على مستحقات مؤهلة: معاينة من الخادم ثم اعتماد (caps.discount). */
export const DiscountSheet: React.FC<{ f: F; id: string; done: () => void; cancel: () => void }> = ({ f, id, done, cancel }) => {
  const [disc, setDisc] = useState(""); const [obs, setObs] = useState<string[]>([]); const [preview, setPreview] = useState<Row[] | null>(null);
  const { busy, run, node } = useRunner();
  const avail = (f.available_discounts ?? []) as Row[]; const d = avail.find((x) => x["id"] === disc);
  const eligible = (f.obligations as Obligation[]).filter((o) => o.status === "pending" && (!d || d["kind"] === "both" || d["kind"] === o.kind) && (!d || (d["terms"] as number[]).includes(o.term)));
  return (
    <>
      <SSection title={`تطبيق خصم على ${f.student["name"]}`} />
      <SelectField label="الخصم" value={disc} onChange={(v) => { setDisc(v); setObs([]); setPreview(null); }} options={[{ value: "", label: "اختر خصمًا ساريًا" }, ...avail.map((x) => ({ value: String(x["id"]), label: `${x["name"]} — ${x["value_type"] === "percent" ? `\u2066${x["value"]}%\u2069` : money(x["value"])}` }))]} />
      {d ? (eligible.length ? eligible.map((o) => (
        <StaffRow key={o.id} icon={Receipt} tone={obs.includes(o.id) ? "mint" : "muted"} title={`${obs.includes(o.id) ? "✓ " : ""}${obLabel(o)}`} lines={[`الصافي ${money(o.balance.net)}`]} onPress={() => { setPreview(null); setObs(obs.includes(o.id) ? obs.filter((x) => x !== o.id) : [...obs, o.id]); }} />
      )) : <Callout>لا توجد مستحقات مؤهلة لهذا الخصم.</Callout>) : null}
      {preview ? preview.map((p) => <AppText key={String(p["obligation_id"])} color="#0F2A25" style={{ fontSize: 12.5, lineHeight: 20 }}>{`${KIND_LABEL[p["kind"]]} — ${TERM_LABEL(p["term"])}: خصم ${money(p["discount"])}، الصافي ${money(p["balance"]?.net)}، المتبقي ${money(p["balance"]?.remaining)}`}</AppText>) : null}
      {node}
      <StaffActions>
        <Button title="معاينة" variant="secondary" disabled={busy || !disc || !obs.length} onPress={() => void run(async () => { setPreview(await sfDiscountPreview(id, disc, obs)); }, "جاهزة للاعتماد")} />
        <Button title="اعتماد الخصم" disabled={busy || !preview} onPress={() => void run(() => sfDiscountApply(id, disc, obs), "طُبق الخصم", done)} />
        <Button title="إلغاء" variant="ghost" onPress={cancel} />
      </StaffActions>
    </>
  );
};

/** اشتراك النقل لكل فصل: الباص المتاح ونوع الاشتراك وتاريخ البداية (caps.transport). */
export const TransportSheet: React.FC<{ f: F; id: string; yearId: string; done: () => void; cancel: () => void }> = ({ f, id, yearId, done, cancel }) => {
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
      try { await sfTransportSave(id, yearId, t, { active, bus_id: active ? v.bus_id : null, transport_type: active ? v.transport_type : null, starts }); } catch (e) { throw new Error(`${TERM_LABEL(t)}: ${e instanceof Error ? e.message : "تعذّر الحفظ"}`); }
    }
  };
  return (
    <>
      <SSection title={`اشتراك النقل — ${f.student["name"]}`} />
      <SelectField label="حالة الاشتراك" value={subscribed ? "1" : "0"} onChange={(v) => setSubscribed(v === "1")} options={[{ value: "0", label: "غير مشترك في النقل المدرسي" }, { value: "1", label: "مشترك في النقل المدرسي" }]} />
      {subscribed ? <>
        <DateField label="تاريخ بداية الاشتراك" value={starts} onChange={setStarts} />
        {[1, 2].map((t) => (
          <React.Fragment key={t}>
            <SelectField label={`${TERM_LABEL(t)}`} value={terms[t]!.active ? "1" : "0"} onChange={(v) => setTerms({ ...terms, [t]: { ...terms[t]!, active: v === "1" } })} options={[{ value: "0", label: "بدون نقل" }, { value: "1", label: "مشترك" }]} />
            {terms[t]!.active ? <>
              <SelectField label={`الباص — ${TERM_LABEL(t)}`} value={terms[t]!.bus_id} onChange={(v) => setTerms({ ...terms, [t]: { ...terms[t]!, bus_id: v } })} options={[{ value: "", label: "اختر الباص" }, ...buses.map((b) => ({ value: String(b["id"]), label: `${b["code"]} — ${b["plate"]} (سعة ${b["capacity"]})` }))]} />
              <SelectField label={`نوع الاشتراك — ${TERM_LABEL(t)}`} value={terms[t]!.transport_type} onChange={(v) => setTerms({ ...terms, [t]: { ...terms[t]!, transport_type: v } })} options={Object.entries(TRANSPORT_LABEL).map(([value, label]) => ({ value, label }))} />
            </> : null}
          </React.Fragment>
        ))}
      </> : null}
      <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>يحدّث الحفظ كشف الباص ورسوم النقل؛ الخادم يتحقق من السعة والصلاحية.</AppText>
      {node}
      <StaffActions><Button title={busy ? "جارٍ الحفظ…" : "حفظ الاشتراك"} disabled={busy || (subscribed && [1, 2].some((t) => terms[t]!.active && !terms[t]!.bus_id))} onPress={() => void run(save, "حُدّث اشتراك النقل وكشف الباص", done)} /><Button title="إلغاء" variant="ghost" onPress={cancel} /></StaffActions>
    </>
  );
};

/** استخدام رصيد دائن سابق لسداد مستحق، أو استرداده (caps.setup؛ لا يُحتسب تحصيلًا نقديًا). */
export const CreditSheet: React.FC<{ f: F; id: string; p: Row; refund: boolean; done: () => void; cancel: () => void }> = ({ f, id, p, refund, done, cancel }) => {
  const o = p["obligation"] as Obligation; const avail = num(o.balance.credit);
  const targets = (f.obligations as Obligation[]).filter((x) => x.status === "pending" && num(x.balance.remaining) > 0 && x.id !== o.id);
  const [target, setTarget] = useState(targets[0]?.id ?? ""); const [amount, setAmount] = useState(""); const [reason, setReason] = useState(""); const [method, setMethod] = useState("bank"); const [key] = useState(newKey);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const max = refund ? avail : Math.min(avail, num(targets.find((x) => x.id === target)?.balance.remaining));
  const v = Number(amount); const ok = validAllocation(v, max) && reason.trim().length >= 3 && (refund || !!target);
  return (
    <>
      {ask.node}
      <SSection title={`${refund ? "استرداد" : "استخدام"} رصيد دائن — ${f.student["name"]}`} />
      <AppText color="#0F2A25" style={{ fontSize: 13 }}>{`الرصيد المتاح من ${obLabel(o)} (${yearLabel(p["year"])}): ${money(avail)}`}</AppText>
      {!refund ? (targets.length ? <SelectField label="المستحق المراد سداده" value={target} onChange={setTarget} options={targets.map((x) => ({ value: x.id, label: `${obLabel(x)} — المتبقي ${money(x.balance.remaining)}` }))} /> : <Callout>لا توجد مستحقات متبقية في هذا العام.</Callout>)
        : <SelectField label="طريقة الاسترداد" value={method} onChange={setMethod} options={[{ value: "bank", label: "تحويل بنكي" }, { value: "cash", label: "نقدًا" }, { value: "other", label: "أخرى" }]} />}
      <TextField label="المبلغ" value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad" ltr />
      <StaffActions><Button title="كامل" variant="secondary" onPress={() => setAmount(String(max))} /></StaffActions>
      <TextField label="سبب العملية (إلزامي)" value={reason} onChangeText={setReason} />
      {node}
      <StaffActions>
        <Button title={refund ? "اعتماد الاسترداد" : "اعتماد الاستخدام"} disabled={!ok || busy} onPress={async () => { if (await ask.confirm(refund ? "تأكيد الاسترداد" : "تأكيد الاستخدام", `${refund ? "استرداد" : "استخدام"} رصيد دائن بمبلغ ${money(v)}؟ لا يُحتسب تحصيلًا نقديًا جديدًا.`)) await run(() => (refund ? sfCreditRefund(id, key, o.id, v, method, reason) : sfCreditUse(id, key, o.id, target, v, reason)), refund ? "سُجّل الاسترداد" : "استُخدم الرصيد الدائن", done); }} />
        <Button title="إلغاء" variant="ghost" onPress={cancel} />
      </StaffActions>
    </>
  );
};
