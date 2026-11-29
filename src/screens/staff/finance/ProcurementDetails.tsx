import React, { useState } from "react";
import { AppText } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { TextField } from "../../../components/ui";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { FileText, Wallet } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import {
  custodyAction, custodyClose, custodyDisburse, custodyGet, expenseAction, expenseGet, needAction, needGet, newKey, pcAck, refundCreate, refundDecide, requestAction, requestGet, returnCash, topupDisburse, transferAccept,
  type PcMe, type Row,
} from "../../../api/staff-finance";
import { C_STATUS, E_STATUS, METHOD, MOVE, N_STATUS, R_KIND, R_STATUS, day, n2, num, sar, statusTone, todayRiyadh } from "./shared";
import { Attachments, Callout, Facts } from "./ui";
import type { Open } from "./ProcurementLists";
import { CustodyOps, SettlementSheet } from "./ProcurementOps";

const logLines = (log: Row[] | undefined) => (log ?? []).map((l) => `${day(l.at)} · ${l.actor ?? ""} · ${l.action}${l.note ? ` — ${l.note}` : ""}`);

type Common = { me: PcMe; back: () => void; open: Open; reload: () => void; edit: (kind: "custody" | "expense" | "request" | "need", rec: Row) => void; newExpense: (opt?: { custody?: string; need?: string; corrects?: Row }) => void; newRequest: (kind: string, custody: string) => void; org: string };

/** صرف مبلغ (عهدة أو تعزيز): الطريقة، المرجع الخارجي، تاريخ المستند، وإثبات إلزامي مرفوع. */
const PayForm: React.FC<{ entity: "custody" | "request"; rec: Row; title: string; amount: unknown; done: () => void; kind: "disburse" | "topup" }> = ({ entity, rec, title, amount, done, kind }) => {
  const [method, setMethod] = useState("transfer"); const [ext, setExt] = useState(""); const [doc, setDoc] = useState(todayRiyadh()); const [note, setNote] = useState(""); const [file, setFile] = useState("");
  const [key] = useState(newKey); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const files = useLoad(() => (entity === "custody" ? custodyGet(rec.id) : requestGet(rec.id)).then((r) => (r.files ?? []) as Row[]), [rec.id, file]);
  const go = async () => {
    if (!(await ask.confirm(title, `تأكيد صرف ${sar(amount)}؟ لا يمكن التراجع عن الحركة.`))) return;
    await run(() => (kind === "disburse"
      ? custodyDisburse({ id: rec.id, rev: rec.rev, method, ext: ext || null, file, docDate: doc, note: note || null, key })
      : topupDisburse({ id: rec.id, rev: rec.rev, method, ext: ext || null, file, docDate: doc, key })), "سُجّل الصرف", done);
  };
  return (
    <>
      {ask.node}
      <SSection title={title} />
      <SelectField label="طريقة الصرف" value={method} options={Object.entries(METHOD).map(([value, label]) => ({ value, label }))} onChange={setMethod} />
      <TextField label={`رقم العملية / المرجع الخارجي${method !== "cash" ? " (إلزامي)" : ""}`} value={ext} onChangeText={setExt} ltr />
      <DateField label="تاريخ المستند" value={doc} onChange={setDoc} max={todayRiyadh()} />
      {kind === "disburse" ? <TextField label="ملاحظة" value={note} onChangeText={setNote} /> : null}
      <Attachments entity={entity} id={rec.id} files={files.data ?? []} editable onChange={files.reload} select={file} onSelect={setFile} label="إثبات الصرف (إلزامي)" />
      <StaffActions><Button title="تأكيد الصرف" disabled={busy || !file || (method !== "cash" && !ext.trim())} onPress={() => void go()} /></StaffActions>
      {node}
    </>
  );
};

export const CustodyDetail: React.FC<{ id: string } & Common> = ({ id, me, back, open, reload, edit, newExpense, newRequest, org }) => {
  const q = useLoad(() => custodyGet(id), [id]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [pay, setPay] = useState(false);
  const [mode, setMode] = useState<"" | "return" | "carry">("");
  const c = q.data as Row | null;
  if (q.loading || !c) return <AppText color="#6B7F79">{q.error ? "تعذّر التحميل." : "جارٍ التحميل…"}</AppText>;
  const refresh = () => { q.reload(); reload(); };
  const act = async (action: string, msg: string, needReason = false, exception?: string | null) => {
    let reason: string | null = null;
    if (needReason) { reason = await ask.askText({ title: "اذكر السبب", label: "السبب", required: true }); if (!reason) return; }
    await run(() => custodyAction(c.id, action, c.rev, reason, exception), msg, refresh);
  };
  const approve = async () => {
    let exc: string | null = null;
    if (c.overdue_count > 0 && me.settings?.block_overdue) {
      exc = await ask.askText({ title: "استثناء الاعتماد", message: `للمستلم ${n2(c.overdue_count)} عهدة متأخرة التسوية. اكتب سبب الاستثناء للاعتماد:`, label: "سبب الاستثناء", required: true });
      if (!exc) return;
    } else if (!(await ask.confirm("اعتماد العهدة", `اعتماد عهدة ${sar(c.amount)} لـ ${c.holder}؟ الاعتماد لا يعني الصرف.`))) return;
    await act("approve", "اعتُمدت العهدة", false, exc);
  };
  const ackMoves = (c.moves as Row[]).filter((m) => ["disburse", "topup", "carry_in"].includes(m.kind) && !m.ack_at);
  const bal = c.bal as Row;
  return (
    <>
      {ask.node}{node}
      <StaffRow icon={Wallet} tone={statusTone(c.status)} title={`${c.ref} · ${c.purpose}`} chips={[{ label: C_STATUS[c.status] ?? c.status, tone: statusTone(c.status) }, ...(c.overdue ? [{ label: "متأخرة التسوية", tone: "danger" as const }] : [])]}>
        <StaffActions>
          {c.can.edit ? <Button title="تعديل" variant="secondary" onPress={() => edit("custody", c)} /> : null}
          {c.can.submit ? <Button title="إرسال للاعتماد" disabled={busy} onPress={() => void act("submit", "أُرسلت للاعتماد")} /> : null}
          {c.can.decide ? <><Button title="اعتماد" disabled={busy} onPress={() => void approve()} /><Button title="إعادة للاستكمال" variant="secondary" onPress={() => void act("return", "أُعيدت للاستكمال", true)} /><Button title="رفض" variant="secondary" onPress={() => void act("reject", "رُفضت", true)} /></> : null}
          {c.can.disburse && !pay ? <Button title="صرف" onPress={() => setPay(true)} /> : null}
          {c.can.cancel ? <Button title="إلغاء" variant="ghost" onPress={() => void act("cancel", "أُلغيت", true)} /> : null}
          {c.can.expense ? <Button title="تسجيل مصروف" onPress={() => newExpense({ custody: c.id })} /> : null}
        </StaffActions>
      </StaffRow>
      <Facts items={[["المستلم", c.holder], ["الفرع", c.school], ["المبلغ", sar(c.amount)], ["موعد التسوية", day(c.settle_due)], ["مقدّم الطلب", c.creator],
        ...((c.schools ?? []).filter((n: string) => n !== c.school).length ? [["فروع مستفيدة", (c.schools as string[]).filter((n) => n !== c.school).join("، ")] as [string, string]] : []),
        ...(c.decider ? [["القرار", `${c.decider} — ${day(c.decided_at)}${c.decision_reason ? ` «${c.decision_reason}»` : ""}`] as [string, string]] : [])]} />
      {c.overdue_exception ? <Callout>استثناء عهدة متأخرة: {c.overdue_exception}</Callout> : null}
      {c.status === "submitted" && !c.can.decide && me.caps.approve ? <Callout>لا يمكنك البت فيها (مقدّمها/مستلمها أو تتجاوز حدّك{me.limit != null ? ` ${sar(me.limit)}` : ""}).</Callout> : null}
      {c.can.ack && ackMoves.length > 0 ? (
        <>
          <Callout>صُرف لك {sar(ackMoves.reduce((s, m) => s + Number(m.amount), 0))} — أكّد استلامك للمبلغ.</Callout>
          <StaffActions>{ackMoves.map((m) => <Button key={m.id} title={`تأكيد استلام ${sar(m.amount)}`} disabled={busy} onPress={() => void run(() => pcAck(m.id), "تم تأكيد الاستلام", refresh)} />)}</StaffActions>
        </>
      ) : null}
      {pay ? <PayForm entity="custody" kind="disburse" rec={c} title={`صرف العهدة ${sar(c.amount)}`} amount={c.amount} done={() => { setPay(false); refresh(); }} /> : null}
      {["disbursed", "settling", "closed"].includes(c.status) ? (
        <Facts items={[["المصروف للعهدة", sar(Number(bal.disbursed) + Number(bal.topups))], ["المعتمد صرفه", sar(bal.spent)], ["الاستردادات", sar(bal.refunds)],
          ...(Number(bal.returned) ? [["المعاد للإدارة", sar(bal.returned)] as [string, string]] : []), ...(Number(bal.carried) ? [["المرحّل (±)", sar(bal.carried)] as [string, string]] : []), ...(Number(bal.adjusted) ? [["فروق معالجة (±)", sar(bal.adjusted)] as [string, string]] : []),
          ["قيد المراجعة (معلّق ولا يُخصم بعد)", sar(bal.pending)], ["الرصيد الدفتري", sar(bal.book)], ["المتاح للصرف", sar(bal.available)]]} />
      ) : null}
      {Number(me.settings?.low_balance ?? 0) > 0 && c.status === "disbursed" && Number(bal.available) <= Number(me.settings!.low_balance) ? <Callout>الرصيد المتاح منخفض (أقل من {sar(me.settings!.low_balance)}).</Callout> : null}
      {c.can.close ? <StaffActions><Button title="إغلاق بعد التسوية" variant="secondary" onPress={async () => { const why = await ask.askText({ title: "إغلاق العهدة", label: "ملاحظة الإغلاق", required: true }); if (why) await run(() => custodyClose(c.id, c.rev, why), "أُغلقت العهدة", refresh); }} /></StaffActions> : null}
      {c.can.return_cash ? <ReturnCash c={c} onDone={refresh} /> : null}
      <CustodyOps c={c} me={me} newRequest={newRequest} openRequest={(rid) => open("request", rid)} reload={refresh} />
      {c.status === "closed" || c.status === "settling" ? <SettlementSheet org={org} custodyId={c.id} me={me} open={(eid) => open("expense", eid)} readOnly title={`كشف مشتريات العهدة ${c.ref} — ${c.school}`} /> : null}
      <SSection title={`كشف حساب العهدة · ${n2(c.moves.length)}`} />
      {c.moves.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا حركات بعد — الرصيد يبدأ عند الصرف الفعلي.</AppText> : null}
      {(c.moves as Row[]).map((m) => (
        <StaffRow key={m.id} icon={Wallet} tone={Number(m.amount) < 0 ? "danger" : "mint"} title={`${MOVE[m.kind] ?? m.kind}${m.method ? ` (${METHOD[m.method] ?? m.method})` : ""} · ${sar(m.amount)}`}
          lines={[`${day(m.at)} · ${m.ref ?? ""} · ${m.actor ?? ""}`, `${m.note ?? m.external_ref ?? ""}${m.ack_at ? " · استُلم" : ""}`, `الرصيد: ${sar(m.balance)}`]} onPress={m.expense_id ? () => open("expense", m.expense_id) : undefined} />
      ))}
      {c.expenses.length > 0 ? <SSection title={`المصروفات على العهدة · ${n2(c.expenses.length)}`} /> : null}
      {(c.expenses as Row[]).map((e) => <StaffRow key={e.id} icon={FileText} tone={statusTone(e.status)} title={`${e.ref} · ${e.description}`} lines={[`${e.supplier ?? ""}${e.invoice_no ? ` · ${e.invoice_no}` : ""}`, sar(e.total)]} chips={[{ label: E_STATUS[e.status] ?? e.status, tone: statusTone(e.status) }]} onPress={() => open("expense", e.id)} />)}
      <Attachments entity="custody" id={c.id} files={c.files ?? []} editable={false} onChange={refresh} label="المرفقات" />
      {logLines(c.log).length ? <><SSection title="السجل" />{logLines(c.log).map((l, i) => <AppText key={i} color="#475569" style={{ fontSize: 12, lineHeight: 19 }}>{l}</AppText>)}</> : null}
      <StaffActions><Button title="رجوع" variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};

const ReturnCash: React.FC<{ c: Row; onDone: () => void }> = ({ c, onDone }) => {
  const [amount, setAmount] = useState(""); const [method, setMethod] = useState("cash"); const [reason, setReason] = useState(""); const [file, setFile] = useState(""); const [key] = useState(newKey);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const files = useLoad(() => custodyGet(c.id).then((r) => (r.files ?? []) as Row[]), [c.id, file]);
  return (
    <>
      {ask.node}
      <SSection title="استلام مبلغ معاد من المستلم" />
      <TextField label="المبلغ (ريال سعودي)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" ltr />
      <SelectField label="الطريقة" value={method} options={Object.entries(METHOD).map(([value, label]) => ({ value, label }))} onChange={setMethod} />
      <TextField label="ملاحظة" value={reason} onChangeText={setReason} />
      <Attachments entity="custody" id={c.id} files={files.data ?? []} editable onChange={files.reload} select={file} onSelect={setFile} label="إثبات الاستلام" />
      <StaffActions><Button title="تأكيد الاستلام" disabled={busy || !file || !Number(amount)} onPress={async () => { if (await ask.confirm("تأكيد الاستلام", `تأكيد استلام ${sar(amount)} نقدًا/تحويلًا من ${c.holder}؟`)) await run(() => returnCash({ custody: c.id, amount: Number(amount), method, file, docDate: todayRiyadh(), note: reason || null, key }), "سُجّل الاستلام", onDone); }} /></StaffActions>
      {node}
    </>
  );
};

export const ExpenseDetail: React.FC<{ id: string } & Common> = ({ id, me, back, open, reload, edit, newExpense }) => {
  const q = useLoad(() => expenseGet(id), [id]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [refund, setRefund] = useState(false); const [ramount, setRamount] = useState(""); const [rreason, setRreason] = useState(""); const [rkey] = useState(newKey);
  const e = q.data as Row | null;
  if (q.loading || !e) return <AppText color="#6B7F79">{q.error ? "تعذّر التحميل." : "جارٍ التحميل…"}</AppText>;
  const refresh = () => { q.reload(); reload(); };
  const act = async (action: string, msg: string, prompt?: string) => {
    let reason: string | null = null;
    if (prompt) { reason = await ask.askText({ title: prompt, label: prompt, required: true }); if (!reason) return; }
    await run(() => expenseAction(e.id, action, e.rev, reason), msg, refresh);
  };
  return (
    <>
      {ask.node}{node}
      <StaffRow icon={FileText} tone={statusTone(e.status)} title={`${e.ref} · ${e.description}`} chips={[{ label: E_STATUS[e.status] ?? e.status, tone: statusTone(e.status) }]}>
        <StaffActions>
          {e.can.edit ? <><Button title="تعديل" variant="secondary" onPress={() => edit("expense", e)} /><Button title="إرسال للمراجعة" disabled={busy} onPress={() => void act("submit", "أُرسل للمراجعة")} /></> : null}
          {e.can.review ? <Button title="بدء المراجعة" variant="secondary" onPress={() => void act("review", "بدأت المراجعة")} /> : null}
          {e.can.decide ? <Button title="اعتماد" disabled={busy} onPress={async () => { if (await ask.confirm("اعتماد المصروف", `اعتماد ${sar(e.total)}؟ سيُخصم من رصيد العهدة مرة واحدة.`)) await act("approve", "اعتُمد المصروف"); }} /> : null}
          {e.can.return ? <Button title="إعادة للاستكمال" variant="secondary" onPress={() => void act("return", "أُعيد للاستكمال", "ما المطلوب استكماله؟")} /> : null}
          {e.can.decide ? <Button title="رفض" variant="secondary" onPress={() => void act("reject", "رُفض", "سبب الرفض")} /> : null}
          {e.can.edit ? <Button title="إلغاء" variant="ghost" onPress={() => void act("cancel", "أُلغي", "سبب الإلغاء")} /> : null}
          {e.can.correct ? <Button title="قيد تصحيح" variant="secondary" onPress={() => newExpense({ corrects: e })} /> : null}
          {e.can.refund ? <Button title="استرداد" variant="secondary" onPress={() => setRefund(!refund)} /> : null}
        </StaffActions>
      </StaffRow>
      <Facts items={[["المورد", e.supplier], ["رقم الفاتورة", e.invoice_no], ["تاريخ الفاتورة", day(e.invoice_date)], ["تاريخ الشراء", day(e.purchase_date)], ["العهدة", e.custody_ref ?? (e.own_funds ? "من مالي الخاص" : "—")], ["الفرع", e.school], ["التصنيف", e.category], ["مقدّم الفاتورة", e.creator]]} />
      {e.notes ? <Callout>ملاحظات: {e.notes}</Callout> : null}
      {e.decision_reason ? <Callout>سبب القرار: {e.decision_reason}</Callout> : null}
      {e.dup_ref ? <Callout>تنبيه: المورد ورقم الفاتورة يطابقان {e.dup_ref} — لا يُعتمد مكرر.</Callout> : null}
      {e.corrects_id ? <StaffActions><Button title="المصروف الأصلي" variant="secondary" onPress={() => open("expense", e.corrects_id)} /></StaffActions> : null}
      {refund ? (
        <>
          <TextField label="مبلغ الاسترداد" value={ramount} onChangeText={setRamount} keyboardType="decimal-pad" ltr />
          <TextField label="السبب" value={rreason} onChangeText={setRreason} />
          <StaffActions><Button title="طلب استرداد" disabled={busy || !Number(ramount) || rreason.trim().length < 3} onPress={() => void run(() => refundCreate(e.id, Number(ramount), rreason, rkey), "سُجّل طلب الاسترداد — لا يرفع الرصيد قبل التأكيد", () => { setRefund(false); refresh(); })} /></StaffActions>
        </>
      ) : null}
      <SSection title={`بنود الفاتورة · ${n2(e.lines.length)}`} />
      {(e.lines as Row[]).map((l) => <StaffRow key={l.id} icon={FileText} tone="muted" title={`${n2(l.ord)}. ${l.description}`} lines={[`قبل الضريبة ${sar(l.net)} · الضريبة ${sar(l.vat)} · ${e.tax_invoice && l.taxable ? "خاضع" : "غير خاضع"}`, `الإجمالي ${sar(l.total)}`]} />)}
      <Facts items={[[`الإجمالي${e.tax_invoice ? ` (ضريبة ${n2(e.vat_rate)}% ${e.vat_inclusive ? "شاملة" : "مضافة"})` : ""}`, sar(e.total)], ["قبل الضريبة", sar(e.net)], ["الضريبة", sar(e.vat)]]} />
      <Attachments entity="expense" id={e.id} files={e.files ?? []} editable={!!e.can.edit} onChange={refresh} label="الفاتورة والمرفقات" />
      {(e.corrections ?? []).length > 0 ? <><SSection title="قيود التصحيح" />{(e.corrections as Row[]).map((x) => <StaffRow key={x.id} icon={FileText} tone={statusTone(x.status)} title={`${x.ref} · ${sar(x.total)}`} chips={[{ label: E_STATUS[x.status] ?? x.status }]} onPress={() => open("expense", x.id)} />)}</> : null}
      {(e.refunds ?? []).length > 0 ? <SSection title="الاستردادات" /> : null}
      {(e.refunds as Row[] | undefined ?? []).map((r) => (
        <StaffRow key={r.id} icon={Wallet} tone={r.status === "collected" ? "mint" : r.status === "rejected" ? "danger" : "amber"} title={`${sar(r.amount)} · ${r.reason}`} lines={[`${r.by} · ${day(r.at)}`]}
          chips={[{ label: r.status === "collected" ? "مُستلم" : r.status === "rejected" ? "مرفوض" : "بانتظار التأكيد" }]}>
          {r.status === "pending" && (r.created_by === me.me || r.can_decide) ? <Attachments entity="refund" id={r.id} files={r.files ?? []} editable onChange={refresh} label="سند الاسترداد" /> : null}
          {r.can_decide ? <StaffActions>
            <Button title="تأكيد الاستلام" disabled={busy} onPress={() => void run(() => refundDecide(r.id, true, null), "تأكد الاسترداد وأُضيف للرصيد", refresh)} />
            <Button title="رفض" variant="secondary" onPress={async () => { const why = await ask.askText({ title: "رفض الاسترداد", label: "سبب الرفض", required: true }); if (why) await run(() => refundDecide(r.id, false, why), "رُفض", refresh); }} />
          </StaffActions> : null}
        </StaffRow>
      ))}
      {logLines(e.log).length ? <><SSection title="السجل" />{logLines(e.log).map((l, i) => <AppText key={i} color="#475569" style={{ fontSize: 12, lineHeight: 19 }}>{l}</AppText>)}</> : null}
      <StaffActions><Button title="رجوع" variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};

export const RequestDetail: React.FC<{ id: string } & Common> = ({ id, me, back, open, reload, edit, org }) => {
  const q = useLoad(() => requestGet(id), [id]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [pay, setPay] = useState(false);
  const r = q.data as Row | null;
  if (q.loading || !r) return <AppText color="#6B7F79">{q.error ? "تعذّر التحميل." : "جارٍ التحميل…"}</AppText>;
  const refresh = () => { q.reload(); reload(); };
  const act = async (action: string, msg: string, prompt?: string) => {
    let reason: string | null = null;
    if (prompt) { reason = await ask.askText({ title: prompt, label: prompt, required: true }); if (!reason) return; }
    else if (action === "approve" && !(await ask.confirm("اعتماد الطلب", `اعتماد ${R_KIND[r.kind]} ${r.ref}${r.amount != null ? ` بمبلغ ${sar(r.amount)}` : ""}؟`))) return;
    await run(() => requestAction(r.id, action, r.rev, reason), msg, refresh);
  };
  return (
    <>
      {ask.node}{node}
      <StaffRow icon={Wallet} tone={statusTone(r.status)} title={`${r.ref} · ${R_KIND[r.kind]}`} lines={[r.purpose]} chips={[{ label: R_STATUS[r.status] ?? r.status, tone: statusTone(r.status) }]}>
        <StaffActions>
          {r.can.edit ? <><Button title="تعديل" variant="secondary" onPress={() => edit("request", r)} /><Button title="إرسال" disabled={busy} onPress={() => void act("submit", "أُرسل الطلب")} /></> : null}
          {r.can.decide ? <><Button title="اعتماد" disabled={busy} onPress={() => void act("approve", r.kind === "adjust" ? "اعتُمد ونُفّذ القيد" : "اعتُمد الطلب")} /><Button title="إعادة للاستكمال" variant="secondary" onPress={() => void act("return", "أُعيد للاستكمال", "ما المطلوب استكماله؟")} /><Button title="رفض" variant="secondary" onPress={() => void act("reject", "رُفض", "سبب الرفض")} /></> : null}
          {r.can.disburse && !pay ? <Button title="صرف التعزيز" onPress={() => setPay(true)} /> : null}
          {r.can.accept ? <>
            <Button title="تسلّم العهدة" disabled={busy} onPress={async () => { if (await ask.confirm("تسلّم العهدة", `تسلّم العهدة ${r.custody_ref} برصيد ${sar(r.bal?.book)}؟ ستصبح مسؤولًا عنها.`)) await run(() => transferAccept(r.id), "تسلّمت العهدة", refresh); }} />
            <Button title="اعتذار" variant="secondary" onPress={() => void act("decline", "اعتذرت عن التسلّم", "سبب الاعتذار")} /></> : null}
          {r.can.cancel ? <Button title="إلغاء" variant="ghost" onPress={() => void act("cancel", "أُلغي", "سبب الإلغاء")} /> : null}
        </StaffActions>
      </StaffRow>
      <Facts items={[
        ...(r.custody_id ? [["العهدة", `${r.custody_ref} (${r.holder})`] as [string, string]] : []), ["الفرع", r.school], ["مقدّم الطلب", r.creator], ["التاريخ", day(r.created_at)],
        ...(r.amount != null ? [["المبلغ", `${sar(r.amount)}${r.kind === "adjust" ? (Number(r.amount) < 0 ? " (عجز)" : " (زيادة)") : ""}`] as [string, string]] : []),
        ...(r.supplier ? [["المورد المتوقع", `${r.supplier}${r.category ? ` · ${r.category}` : ""}`] as [string, string]] : []),
        ...(r.to_holder_name ? [["المستلم الجديد", `${r.to_holder_name}${r.new_custody_ref ? ` · ${r.new_custody_ref}` : ""}`] as [string, string]] : []),
        ...(r.bal ? [["رصيد العهدة الآن", `${sar(r.bal.book)} · المتاح ${sar(r.bal.available)}`] as [string, string]] : []),
        ...(r.decider ? [["القرار", `${r.decider} — ${day(r.decided_at)}${r.decision_reason ? ` «${r.decision_reason}»` : ""}`] as [string, string]] : [])]} />
      {r.status === "submitted" && !r.can.decide && me.caps.approve ? <Callout>لا يمكنك البت فيه (طلبك أو عهدتك، أو يتجاوز حدّك).</Callout> : null}
      {r.kind === "transfer" && r.status === "approved" && !r.can.accept ? <Callout>معتمد — بانتظار تسلّم {r.to_holder_name ?? "المستلم الجديد"}. تبقى العهدة لدى حاملها الحالي حتى التسلّم.</Callout> : null}
      {r.kind === "purchase" && r.status === "approved" ? <Callout>طلب الشراء المعتمد لا يخصم الرصيد؛ اربطه بالفاتورة عند تسجيل المصروف.</Callout> : null}
      {pay ? <PayForm entity="request" kind="topup" rec={r} title={`صرف التعزيز ${sar(r.amount)}`} amount={r.amount} done={() => { setPay(false); refresh(); }} /> : null}
      {r.custody_id ? <StaffActions><Button title="فتح العهدة" variant="secondary" onPress={() => open("custody", r.custody_id)} /></StaffActions> : null}
      {r.kind === "settlement" && r.custody_id ? <SettlementSheet org={r.org_id ?? org} custodyId={r.custody_id} me={me} open={(eid) => open("expense", eid)} readOnly={r.status !== "submitted" && r.status !== "approved"} title={`كشف مشتريات العهدة ${r.custody_ref} — ${r.school}`} /> : null}
      <Attachments entity="request" id={r.id} files={r.files ?? []} editable={!!r.can.edit} onChange={refresh} label="المرفقات" />
      {(r.expenses ?? []).length > 0 ? <><SSection title="الفواتير المرتبطة" />{(r.expenses as Row[]).map((e) => <StaffRow key={e.id} icon={FileText} tone="muted" title={`${e.ref} · ${sar(e.total)}`} onPress={() => open("expense", e.id)} />)}</> : null}
      <StaffActions><Button title="رجوع" variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};

export const NeedDetail: React.FC<{ id: string } & Common> = ({ id, me, back, open, reload, edit, newExpense }) => {
  const q = useLoad(() => needGet(id), [id]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [to, setTo] = useState("");
  const r = q.data as Row | null;
  if (q.loading || !r) return <AppText color="#6B7F79">{q.error ? "تعذّر التحميل." : "جارٍ التحميل…"}</AppText>;
  const can = r.can as Record<string, boolean>;
  const refresh = () => { q.reload(); reload(); };
  const act = async (action: string, prompt: string | null, required: boolean, user: string | null = null) => {
    let reason: string | null = null;
    if (prompt) { reason = await ask.askText({ title: prompt, label: prompt, required }); if (reason === null) return; }
    await run(() => needAction(id, action, r.rev, reason, user), "تم", refresh);
  };
  const partial = (r.lines as Row[]).some((l) => Number(l.approved) < Number(l.qty));
  return (
    <>
      {ask.node}{node}
      <StaffRow icon={FileText} tone={statusTone(r.status)} title={`${r.ref} · ${r.purpose}`} chips={[{ label: N_STATUS[r.status] ?? r.status, tone: statusTone(r.status) }]}>
        <StaffActions>
          {can["edit"] ? <Button title="تعديل" variant="secondary" onPress={() => edit("need", r)} /> : null}
          {can["approve"] ? <Button title="اعتماد الاحتياج وإرساله" disabled={busy} onPress={() => void act("approve", "ملاحظة الاعتماد (اختياري)", false)} /> : null}
          {can["claim"] ? <Button title="استلام الطلب" disabled={busy} onPress={() => void act("assign", null, false, me.me)} /> : null}
          {can["invoice"] ? <Button title="تسجيل فاتورة شراء" onPress={() => newExpense({ need: id })} /> : null}
          {can["close"] ? <Button title="إغلاق الطلب" variant="secondary" onPress={() => void act("close", partial ? "تنفيذ جزئي — سبب الإغلاق" : "ملاحظة الإغلاق (اختياري)", partial)} /> : null}
          {can["cancel"] ? <Button title="إلغاء" variant="ghost" onPress={() => void act("cancel", "سبب الإلغاء", true)} /> : null}
        </StaffActions>
      </StaffRow>
      <Facts items={[["المدرسة", r.school], ["طلبه", r.creator], ["اعتمد الاحتياج", r.approver_name ?? "—"],
        ["مسؤول المشتريات", r.assigned_name ?? (r.status === "awaiting_assignment" ? (r.officers_count ? "لم يُسند بعد" : "لا يوجد مسؤول مخوّل للفرع") : "—")], ["التقدير", r.amount == null ? "—" : sar(r.amount)],
        ...(r.close_note ? [["سبب الإغلاق", r.close_note] as [string, string]] : [])]} />
      {r.status === "awaiting_assignment" ? <Callout>بانتظار الإسناد: أُخطر مالك المؤسسة{r.officers_count ? "، ويمكن لمسؤول مشتريات مخوّل للفرع استلامه" : ""}.</Callout> : null}
      {can["assign"] && (r.officers as Row[]).length > 0 ? (
        <>
          <SelectField label="إسناد إلى مسؤول مشتريات" value={to || null} options={(r.officers as Row[]).map((o) => ({ value: o.id, label: o.name }))} onChange={setTo} placeholder="— اختر —" />
          <StaffActions><Button title="إسناد" disabled={!to || busy} onPress={() => void act("assign", r.assigned_to ? "سبب إعادة الإسناد" : "ملاحظة (اختياري)", !!r.assigned_to, to)} /></StaffActions>
        </>
      ) : null}
      <SSection title={`البنود والمتبقي · ${n2(r.lines.length)}`} />
      {(r.lines as Row[]).map((l) => (
        <StaffRow key={l.id} icon={FileText} tone={Number(l.remaining) > 0 ? "mint" : "muted"} title={`${l.description}${l.category ? ` · ${l.category}` : ""}`}
          lines={[`المطلوب ${n2(l.qty)} · في فواتير ${n2(l.committed)} · معتمد ${n2(l.approved)} · المتبقي ${n2(l.remaining)}`, `صُرف ${sar(l.spent)}${l.unit_price != null ? ` من تقدير ${sar(Number(l.qty) * Number(l.unit_price))}` : ""}`]} />
      ))}
      <SSection title={`فواتير الشراء المرتبطة · ${n2(r.expenses.length)}`} />
      {r.expenses.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا فواتير بعد.</AppText> : null}
      {(r.expenses as Row[]).map((e) => <StaffRow key={e.id} icon={FileText} tone={statusTone(e.status)} title={`${e.ref} · ${e.supplier ?? ""}`} lines={[sar(e.total)]} chips={[{ label: E_STATUS[e.status] ?? e.status }]} onPress={me.caps.view ? () => open("expense", e.id) : undefined} />)}
      <StaffActions><Button title="رجوع" variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};
export { num };
