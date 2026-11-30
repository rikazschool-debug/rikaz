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

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
const logLines = (log: Row[] | undefined) => (log ?? []).map((l) => `${day(l.at)} · ${l.actor ?? ""} · ${l.action}${l.note ? ` — ${l.note}` : ""}`);

type Common = { me: PcMe; back: () => void; open: Open; reload: () => void; edit: (kind: "custody" | "expense" | "request" | "need", rec: Row) => void; newExpense: (opt?: { custody?: string; need?: string; corrects?: Row }) => void; newRequest: (kind: string, custody: string) => void; org: string };/** صرف مبلغ (عهدة أو تعزيز): الطريقة، المرجع الخارجي، تاريخ المستند، وإثبات إلزامي مرفوع. */

/** صرف مبلغ (عهدة أو تعزيز): الطريقة، المرجع الخارجي، تاريخ المستند، وإثبات إلزامي مرفوع. */
const PayForm: React.FC<{ entity: "custody" | "request"; rec: Row; title: string; amount: unknown; done: () => void; kind: "disburse" | "topup" }> = ({ entity, rec, title, amount, done, kind }) => {
  const [method, setMethod] = useState("transfer"); const [ext, setExt] = useState(""); const [doc, setDoc] = useState(todayRiyadh()); const [note, setNote] = useState(""); const [file, setFile] = useState("");
  const [key] = useState(newKey); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const files = useLoad(() => (entity === "custody" ? custodyGet(rec.id) : requestGet(rec.id)).then((r) => (r.files ?? []) as Row[]), [rec.id, file]);
  const go = async () => {
    if (!(await ask.confirm(title, tx("fin.54", { n: sar(amount) })))) return;
    await run(() => (kind === "disburse"
      ? custodyDisburse({ id: rec.id, rev: rec.rev, method, ext: ext || null, file, docDate: doc, note: note || null, key })
      : topupDisburse({ id: rec.id, rev: rec.rev, method, ext: ext || null, file, docDate: doc, key })), tx("fin.55"), done);
  };
  return (
    <>
      {ask.node}
      <SSection title={title} />
      <SelectField label={tx("fin.56")} value={method} options={Object.entries(METHOD).map(([value, label]) => ({ value, label }))} onChange={setMethod} />
      <TextField label={tx("fin.58", { n: method !== "cash" ? tx("fin.57") : "" })} value={ext} onChangeText={setExt} ltr />
      <DateField label={tx("fin.59")} value={doc} onChange={setDoc} max={todayRiyadh()} />
      {kind === "disburse" ? <TextField label={tx("fin.60")} value={note} onChangeText={setNote} /> : null}
      <Attachments entity={entity} id={rec.id} files={files.data ?? []} editable onChange={files.reload} select={file} onSelect={setFile} label={tx("fin.61")} />
      <StaffActions><Button title={tx("fin.62")} disabled={busy || !file || (method !== "cash" && !ext.trim())} onPress={() => void go()} /></StaffActions>
      {node}
    </>
  );
};

export const CustodyDetail: React.FC<{ id: string } & Common> = ({ id, me, back, open, reload, edit, newExpense, newRequest, org }) => { const thm = useTheme();
  const q = useLoad(() => custodyGet(id), [id]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [pay, setPay] = useState(false);
  const [mode, setMode] = useState<"" | "return" | "carry">("");
  const c = q.data as Row | null;
  if (q.loading || !c) return <AppText color={thm.x.subtitle}>{q.error ? tx("fin.63") : tx("fin.64")}</AppText>;
  const refresh = () => { q.reload(); reload(); };
  const act = async (action: string, msg: string, needReason = false, exception?: string | null) => {
    let reason: string | null = null;
    if (needReason) { reason = await ask.askText({ title: tx("fin.65"), label: tx("fin.66"), required: true }); if (!reason) return; }
    await run(() => custodyAction(c.id, action, c.rev, reason, exception), msg, refresh);
  };
  const approve = async () => {
    let exc: string | null = null;
    if (c.overdue_count > 0 && me.settings?.block_overdue) {
      exc = await ask.askText({ title: tx("fin.67"), message: tx("fin.68", { overdue_count: n2(c.overdue_count) }), label: tx("fin.69"), required: true });
      if (!exc) return;
    } else if (!(await ask.confirm(tx("fin.70"), tx("fin.71", { amount: sar(c.amount), holder: c.holder })))) return;
    await act("approve", tx("fin.72"), false, exc);
  };
  const ackMoves = (c.moves as Row[]).filter((m) => ["disburse", "topup", "carry_in"].includes(m.kind) && !m.ack_at);
  const bal = c.bal as Row;
  return (
    <>
      {ask.node}{node}
      <StaffRow icon={Wallet} tone={statusTone(c.status)} title={`${c.ref} · ${c.purpose}`} chips={[{ label: C_STATUS[c.status] ?? c.status, tone: statusTone(c.status) }, ...(c.overdue ? [{ label: tx("fin.73"), tone: "danger" as const }] : [])]}>
        <StaffActions>
          {c.can.edit ? <Button title={tx("fin.74")} variant="secondary" onPress={() => edit("custody", c)} /> : null}
          {c.can.submit ? <Button title={tx("fin.75")} disabled={busy} onPress={() => void act("submit", tx("fin.76"))} /> : null}
          {c.can.decide ? <><Button title={tx("fin.77")} disabled={busy} onPress={() => void approve()} /><Button title={tx("fin.78")} variant="secondary" onPress={() => void act("return", tx("fin.79"), true)} /><Button title={tx("fin.80")} variant="secondary" onPress={() => void act("reject", tx("fin.81"), true)} /></> : null}
          {c.can.disburse && !pay ? <Button title={tx("fin.82")} onPress={() => setPay(true)} /> : null}
          {c.can.cancel ? <Button title={tx("fin.39")} variant="ghost" onPress={() => void act("cancel", tx("fin.83"), true)} /> : null}
          {c.can.expense ? <Button title={tx("fin.84")} onPress={() => newExpense({ custody: c.id })} /> : null}
        </StaffActions>
      </StaffRow>
      <Facts items={[[tx("fin.85"), c.holder], [tx("fin.13"), c.school], [tx("fin.26"), sar(c.amount)], [tx("fin.86"), day(c.settle_due)], [tx("fin.87"), c.creator],
        ...((c.schools ?? []).filter((n: string) => n !== c.school).length ? [[tx("fin.88"), (c.schools as string[]).filter((n) => n !== c.school).join(tx("fin.89"))] as [string, string]] : []),
        ...(c.decider ? [[tx("fin.90"), `${c.decider} — ${day(c.decided_at)}${c.decision_reason ? ` «${c.decision_reason}»` : ""}`] as [string, string]] : [])]} />
      {c.overdue_exception ? <Callout>{tx("fin.40", { overdue_exception: c.overdue_exception })}</Callout> : null}
      {c.status === "submitted" && !c.can.decide && me.caps.approve ? <Callout>{tx("fin.41")}{me.limit != null ? ` ${sar(me.limit)}` : ""}).</Callout> : null}
      {c.can.ack && ackMoves.length > 0 ? (
        <>
          <Callout>{tx("fin.42", { n: sar(ackMoves.reduce((s, m) => s + Number(m.amount), 0)) })}</Callout>
          <StaffActions>{ackMoves.map((m) => <Button key={m.id} title={tx("fin.91", { amount: sar(m.amount) })} disabled={busy} onPress={() => void run(() => pcAck(m.id), tx("fin.92"), refresh)} />)}</StaffActions>
        </>
      ) : null}
      {pay ? <PayForm entity="custody" kind="disburse" rec={c} title={tx("fin.93", { amount: sar(c.amount) })} amount={c.amount} done={() => { setPay(false); refresh(); }} /> : null}
      {["disbursed", "settling", "closed"].includes(c.status) ? (
        <Facts items={[[tx("fin.94"), sar(Number(bal.disbursed) + Number(bal.topups))], [tx("fin.95"), sar(bal.spent)], [tx("fin.96"), sar(bal.refunds)],
          ...(Number(bal.returned) ? [[tx("fin.97"), sar(bal.returned)] as [string, string]] : []), ...(Number(bal.carried) ? [[tx("fin.98"), sar(bal.carried)] as [string, string]] : []), ...(Number(bal.adjusted) ? [[tx("fin.99"), sar(bal.adjusted)] as [string, string]] : []),
          [tx("fin.100"), sar(bal.pending)], [tx("fin.101"), sar(bal.book)], [tx("fin.102"), sar(bal.available)]]} />
      ) : null}
      {Number(me.settings?.low_balance ?? 0) > 0 && c.status === "disbursed" && Number(bal.available) <= Number(me.settings!.low_balance) ? <Callout>{tx("fin.43", { low_balance: sar(me.settings!.low_balance) })}</Callout> : null}
      {c.can.close ? <StaffActions><Button title={tx("fin.103")} variant="secondary" onPress={async () => { const why = await ask.askText({ title: tx("fin.104"), label: tx("fin.105"), required: true }); if (why) await run(() => custodyClose(c.id, c.rev, why), tx("fin.106"), refresh); }} /></StaffActions> : null}
      {c.can.return_cash ? <ReturnCash c={c} onDone={refresh} /> : null}
      <CustodyOps c={c} me={me} newRequest={newRequest} openRequest={(rid) => open("request", rid)} reload={refresh} />
      {c.status === "closed" || c.status === "settling" ? <SettlementSheet org={org} custodyId={c.id} me={me} open={(eid) => open("expense", eid)} readOnly title={tx("fin.107", { ref: c.ref, school: c.school })} /> : null}
      <SSection title={tx("fin.108", { length: n2(c.moves.length) })} />
      {c.moves.length === 0 ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.44")}</AppText> : null}
      {(c.moves as Row[]).map((m) => (
        <StaffRow key={m.id} icon={Wallet} tone={Number(m.amount) < 0 ? "danger" : "mint"} title={`${MOVE[m.kind] ?? m.kind}${m.method ? ` (${METHOD[m.method] ?? m.method})` : ""} · ${sar(m.amount)}`}
          lines={[`${day(m.at)} · ${m.ref ?? ""} · ${m.actor ?? ""}`, `${m.note ?? m.external_ref ?? ""}${m.ack_at ? tx("fin.109") : ""}`, tx("fin.110", { balance: sar(m.balance) })]} onPress={m.expense_id ? () => open("expense", m.expense_id) : undefined} />
      ))}
      {c.expenses.length > 0 ? <SSection title={tx("fin.111", { length: n2(c.expenses.length) })} /> : null}
      {(c.expenses as Row[]).map((e) => <StaffRow key={e.id} icon={FileText} tone={statusTone(e.status)} title={`${e.ref} · ${e.description}`} lines={[`${e.supplier ?? ""}${e.invoice_no ? ` · ${e.invoice_no}` : ""}`, sar(e.total)]} chips={[{ label: E_STATUS[e.status] ?? e.status, tone: statusTone(e.status) }]} onPress={() => open("expense", e.id)} />)}
      <Attachments entity="custody" id={c.id} files={c.files ?? []} editable={false} onChange={refresh} label={tx("fin.112")} />
      {logLines(c.log).length ? <><SSection title={tx("fin.113")} />{logLines(c.log).map((l, i) => <AppText key={i} color={thm.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{l}</AppText>)}</> : null}
      <StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={back} /></StaffActions>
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
      <SSection title={tx("fin.115")} />
      <TextField label={tx("fin.116")} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" ltr />
      <SelectField label={tx("fin.117")} value={method} options={Object.entries(METHOD).map(([value, label]) => ({ value, label }))} onChange={setMethod} />
      <TextField label={tx("fin.60")} value={reason} onChangeText={setReason} />
      <Attachments entity="custody" id={c.id} files={files.data ?? []} editable onChange={files.reload} select={file} onSelect={setFile} label={tx("fin.118")} />
      <StaffActions><Button title={tx("fin.119")} disabled={busy || !file || !Number(amount)} onPress={async () => { if (await ask.confirm(tx("fin.119"), tx("fin.120", { n: sar(amount), holder: c.holder }))) await run(() => returnCash({ custody: c.id, amount: Number(amount), method, file, docDate: todayRiyadh(), note: reason || null, key }), tx("fin.121"), onDone); }} /></StaffActions>
      {node}
    </>
  );
};

export const ExpenseDetail: React.FC<{ id: string } & Common> = ({ id, me, back, open, reload, edit, newExpense }) => { const thm = useTheme();
  const q = useLoad(() => expenseGet(id), [id]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [refund, setRefund] = useState(false); const [ramount, setRamount] = useState(""); const [rreason, setRreason] = useState(""); const [rkey] = useState(newKey);
  const e = q.data as Row | null;
  if (q.loading || !e) return <AppText color={thm.x.subtitle}>{q.error ? tx("fin.63") : tx("fin.64")}</AppText>;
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
          {e.can.edit ? <><Button title={tx("fin.74")} variant="secondary" onPress={() => edit("expense", e)} /><Button title={tx("fin.122")} disabled={busy} onPress={() => void act("submit", tx("fin.123"))} /></> : null}
          {e.can.review ? <Button title={tx("fin.124")} variant="secondary" onPress={() => void act("review", tx("fin.125"))} /> : null}
          {e.can.decide ? <Button title={tx("fin.77")} disabled={busy} onPress={async () => { if (await ask.confirm(tx("fin.126"), tx("fin.127", { total: sar(e.total) }))) await act("approve", tx("fin.128")); }} /> : null}
          {e.can.return ? <Button title={tx("fin.78")} variant="secondary" onPress={() => void act("return", tx("fin.129"), tx("fin.130"))} /> : null}
          {e.can.decide ? <Button title={tx("fin.80")} variant="secondary" onPress={() => void act("reject", tx("fin.131"), tx("fin.132"))} /> : null}
          {e.can.edit ? <Button title={tx("fin.39")} variant="ghost" onPress={() => void act("cancel", tx("fin.133"), tx("fin.134"))} /> : null}
          {e.can.correct ? <Button title={tx("fin.135")} variant="secondary" onPress={() => newExpense({ corrects: e })} /> : null}
          {e.can.refund ? <Button title={tx("fin.136")} variant="secondary" onPress={() => setRefund(!refund)} /> : null}
        </StaffActions>
      </StaffRow>
      <Facts items={[[tx("fin.21"), e.supplier], [tx("fin.22"), e.invoice_no], [tx("fin.137"), day(e.invoice_date)], [tx("fin.138"), day(e.purchase_date)], [tx("fin.14"), e.custody_ref ?? (e.own_funds ? tx("fin.139") : "—")], [tx("fin.13"), e.school], [tx("fin.24"), e.category], [tx("fin.140"), e.creator]]} />
      {e.notes ? <Callout>{tx("fin.45", { notes: e.notes })}</Callout> : null}
      {e.decision_reason ? <Callout>{tx("fin.46", { decision_reason: e.decision_reason })}</Callout> : null}
      {e.dup_ref ? <Callout>{tx("fin.47", { dup_ref: e.dup_ref })}</Callout> : null}
      {e.corrects_id ? <StaffActions><Button title={tx("fin.141")} variant="secondary" onPress={() => open("expense", e.corrects_id)} /></StaffActions> : null}
      {refund ? (
        <>
          <TextField label={tx("fin.142")} value={ramount} onChangeText={setRamount} keyboardType="decimal-pad" ltr />
          <TextField label={tx("fin.66")} value={rreason} onChangeText={setRreason} />
          <StaffActions><Button title={tx("fin.143")} disabled={busy || !Number(ramount) || rreason.trim().length < 3} onPress={() => void run(() => refundCreate(e.id, Number(ramount), rreason, rkey), tx("fin.144"), () => { setRefund(false); refresh(); })} /></StaffActions>
        </>
      ) : null}
      <SSection title={tx("fin.145", { length: n2(e.lines.length) })} />
      {(e.lines as Row[]).map((l) => <StaffRow key={l.id} icon={FileText} tone="muted" title={`${n2(l.ord)}. ${l.description}`} lines={[tx("fin.148", { net: sar(l.net), vat: sar(l.vat), n: e.tax_invoice && l.taxable ? tx("fin.146") : tx("fin.147") }), tx("fin.149", { total: sar(l.total) })]} />)}
      <Facts items={[[tx("fin.153", { n: e.tax_invoice ? tx("fin.152", { vat_rate: n2(e.vat_rate), n: e.vat_inclusive ? tx("fin.150") : tx("fin.151") }) : "" }), sar(e.total)], [tx("fin.154"), sar(e.net)], [tx("fin.155"), sar(e.vat)]]} />
      <Attachments entity="expense" id={e.id} files={e.files ?? []} editable={!!e.can.edit} onChange={refresh} label={tx("fin.156")} />
      {(e.corrections ?? []).length > 0 ? <><SSection title={tx("fin.157")} />{(e.corrections as Row[]).map((x) => <StaffRow key={x.id} icon={FileText} tone={statusTone(x.status)} title={`${x.ref} · ${sar(x.total)}`} chips={[{ label: E_STATUS[x.status] ?? x.status }]} onPress={() => open("expense", x.id)} />)}</> : null}
      {(e.refunds ?? []).length > 0 ? <SSection title={tx("fin.96")} /> : null}
      {(e.refunds as Row[] | undefined ?? []).map((r) => (
        <StaffRow key={r.id} icon={Wallet} tone={r.status === "collected" ? "mint" : r.status === "rejected" ? "danger" : "amber"} title={`${sar(r.amount)} · ${r.reason}`} lines={[`${r.by} · ${day(r.at)}`]}
          chips={[{ label: r.status === "collected" ? tx("fin.158") : r.status === "rejected" ? tx("fin.159") : tx("fin.160") }]}>
          {r.status === "pending" && (r.created_by === me.me || r.can_decide) ? <Attachments entity="refund" id={r.id} files={r.files ?? []} editable onChange={refresh} label={tx("fin.161")} /> : null}
          {r.can_decide ? <StaffActions>
            <Button title={tx("fin.119")} disabled={busy} onPress={() => void run(() => refundDecide(r.id, true, null), tx("fin.162"), refresh)} />
            <Button title={tx("fin.80")} variant="secondary" onPress={async () => { const why = await ask.askText({ title: tx("fin.163"), label: tx("fin.132"), required: true }); if (why) await run(() => refundDecide(r.id, false, why), tx("fin.131"), refresh); }} />
          </StaffActions> : null}
        </StaffRow>
      ))}
      {logLines(e.log).length ? <><SSection title={tx("fin.113")} />{logLines(e.log).map((l, i) => <AppText key={i} color={thm.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{l}</AppText>)}</> : null}
      <StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};

export const RequestDetail: React.FC<{ id: string } & Common> = ({ id, me, back, open, reload, edit, org }) => { const thm = useTheme();
  const q = useLoad(() => requestGet(id), [id]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [pay, setPay] = useState(false);
  const r = q.data as Row | null;
  if (q.loading || !r) return <AppText color={thm.x.subtitle}>{q.error ? tx("fin.63") : tx("fin.64")}</AppText>;
  const refresh = () => { q.reload(); reload(); };
  const act = async (action: string, msg: string, prompt?: string) => {
    let reason: string | null = null;
    if (prompt) { reason = await ask.askText({ title: prompt, label: prompt, required: true }); if (!reason) return; }
    else if (action === "approve" && !(await ask.confirm(tx("fin.164"), tx("fin.166", { kind: R_KIND[r.kind], ref: r.ref, n: r.amount != null ? tx("fin.165", { amount: sar(r.amount) }) : "" })))) return;
    await run(() => requestAction(r.id, action, r.rev, reason), msg, refresh);
  };
  return (
    <>
      {ask.node}{node}
      <StaffRow icon={Wallet} tone={statusTone(r.status)} title={`${r.ref} · ${R_KIND[r.kind]}`} lines={[r.purpose]} chips={[{ label: R_STATUS[r.status] ?? r.status, tone: statusTone(r.status) }]}>
        <StaffActions>
          {r.can.edit ? <><Button title={tx("fin.74")} variant="secondary" onPress={() => edit("request", r)} /><Button title={tx("fin.167")} disabled={busy} onPress={() => void act("submit", tx("fin.168"))} /></> : null}
          {r.can.decide ? <><Button title={tx("fin.77")} disabled={busy} onPress={() => void act("approve", r.kind === "adjust" ? tx("fin.169") : tx("fin.170"))} /><Button title={tx("fin.78")} variant="secondary" onPress={() => void act("return", tx("fin.129"), tx("fin.130"))} /><Button title={tx("fin.80")} variant="secondary" onPress={() => void act("reject", tx("fin.131"), tx("fin.132"))} /></> : null}
          {r.can.disburse && !pay ? <Button title={tx("fin.171")} onPress={() => setPay(true)} /> : null}
          {r.can.accept ? <>
            <Button title={tx("fin.172")} disabled={busy} onPress={async () => { if (await ask.confirm(tx("fin.172"), tx("fin.173", { custody_ref: r.custody_ref, book: sar(r.bal?.book) }))) await run(() => transferAccept(r.id), tx("fin.174"), refresh); }} />
            <Button title={tx("fin.175")} variant="secondary" onPress={() => void act("decline", tx("fin.176"), tx("fin.177"))} /></> : null}
          {r.can.cancel ? <Button title={tx("fin.39")} variant="ghost" onPress={() => void act("cancel", tx("fin.133"), tx("fin.134"))} /> : null}
        </StaffActions>
      </StaffRow>
      <Facts items={[
        ...(r.custody_id ? [[tx("fin.14"), `${r.custody_ref} (${r.holder})`] as [string, string]] : []), [tx("fin.13"), r.school], [tx("fin.87"), r.creator], [tx("fin.20"), day(r.created_at)],
        ...(r.amount != null ? [[tx("fin.26"), `${sar(r.amount)}${r.kind === "adjust" ? (Number(r.amount) < 0 ? tx("fin.178") : tx("fin.179")) : ""}`] as [string, string]] : []),
        ...(r.supplier ? [[tx("fin.180"), `${r.supplier}${r.category ? ` · ${r.category}` : ""}`] as [string, string]] : []),
        ...(r.to_holder_name ? [[tx("fin.181"), `${r.to_holder_name}${r.new_custody_ref ? ` · ${r.new_custody_ref}` : ""}`] as [string, string]] : []),
        ...(r.bal ? [[tx("fin.182"), tx("fin.183", { book: sar(r.bal.book), available: sar(r.bal.available) })] as [string, string]] : []),
        ...(r.decider ? [[tx("fin.90"), `${r.decider} — ${day(r.decided_at)}${r.decision_reason ? ` «${r.decision_reason}»` : ""}`] as [string, string]] : [])]} />
      {r.status === "submitted" && !r.can.decide && me.caps.approve ? <Callout>{tx("fin.48")}</Callout> : null}
      {r.kind === "transfer" && r.status === "approved" && !r.can.accept ? <Callout>{tx("fin.49")}{r.to_holder_name ?? tx("fin.181")}{tx("fin.50")}</Callout> : null}
      {r.kind === "purchase" && r.status === "approved" ? <Callout>{tx("fin.51")}</Callout> : null}
      {pay ? <PayForm entity="request" kind="topup" rec={r} title={tx("fin.184", { amount: sar(r.amount) })} amount={r.amount} done={() => { setPay(false); refresh(); }} /> : null}
      {r.custody_id ? <StaffActions><Button title={tx("fin.185")} variant="secondary" onPress={() => open("custody", r.custody_id)} /></StaffActions> : null}
      {r.kind === "settlement" && r.custody_id ? <SettlementSheet org={r.org_id ?? org} custodyId={r.custody_id} me={me} open={(eid) => open("expense", eid)} readOnly={r.status !== "submitted" && r.status !== "approved"} title={tx("fin.186", { custody_ref: r.custody_ref, school: r.school })} /> : null}
      <Attachments entity="request" id={r.id} files={r.files ?? []} editable={!!r.can.edit} onChange={refresh} label={tx("fin.112")} />
      {(r.expenses ?? []).length > 0 ? <><SSection title={tx("fin.187")} />{(r.expenses as Row[]).map((e) => <StaffRow key={e.id} icon={FileText} tone="muted" title={`${e.ref} · ${sar(e.total)}`} onPress={() => open("expense", e.id)} />)}</> : null}
      <StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};

export const NeedDetail: React.FC<{ id: string } & Common> = ({ id, me, back, open, reload, edit, newExpense }) => { const thm = useTheme();
  const q = useLoad(() => needGet(id), [id]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [to, setTo] = useState("");
  const r = q.data as Row | null;
  if (q.loading || !r) return <AppText color={thm.x.subtitle}>{q.error ? tx("fin.63") : tx("fin.64")}</AppText>;
  const can = r.can as Record<string, boolean>;
  const refresh = () => { q.reload(); reload(); };
  const act = async (action: string, prompt: string | null, required: boolean, user: string | null = null) => {
    let reason: string | null = null;
    if (prompt) { reason = await ask.askText({ title: prompt, label: prompt, required }); if (reason === null) return; }
    await run(() => needAction(id, action, r.rev, reason, user), tx("fin.188"), refresh);
  };
  const partial = (r.lines as Row[]).some((l) => Number(l.approved) < Number(l.qty));
  return (
    <>
      {ask.node}{node}
      <StaffRow icon={FileText} tone={statusTone(r.status)} title={`${r.ref} · ${r.purpose}`} chips={[{ label: N_STATUS[r.status] ?? r.status, tone: statusTone(r.status) }]}>
        <StaffActions>
          {can["edit"] ? <Button title={tx("fin.74")} variant="secondary" onPress={() => edit("need", r)} /> : null}
          {can["approve"] ? <Button title={tx("fin.189")} disabled={busy} onPress={() => void act("approve", tx("fin.190"), false)} /> : null}
          {can["claim"] ? <Button title={tx("fin.191")} disabled={busy} onPress={() => void act("assign", null, false, me.me)} /> : null}
          {can["invoice"] ? <Button title={tx("fin.192")} onPress={() => newExpense({ need: id })} /> : null}
          {can["close"] ? <Button title={tx("fin.193")} variant="secondary" onPress={() => void act("close", partial ? tx("fin.194") : tx("fin.195"), partial)} /> : null}
          {can["cancel"] ? <Button title={tx("fin.39")} variant="ghost" onPress={() => void act("cancel", tx("fin.134"), true)} /> : null}
        </StaffActions>
      </StaffRow>
      <Facts items={[[tx("fin.196"), r.school], [tx("fin.197"), r.creator], [tx("fin.198"), r.approver_name ?? "—"],
        [tx("fin.199"), r.assigned_name ?? (r.status === "awaiting_assignment" ? (r.officers_count ? tx("fin.200") : tx("fin.201")) : "—")], [tx("fin.202"), r.amount == null ? "—" : sar(r.amount)],
        ...(r.close_note ? [[tx("fin.203"), r.close_note] as [string, string]] : [])]} />
      {r.status === "awaiting_assignment" ? <Callout>{tx("fin.52")}{r.officers_count ? tx("fin.204") : ""}.</Callout> : null}
      {can["assign"] && (r.officers as Row[]).length > 0 ? (
        <>
          <SelectField label={tx("fin.205")} value={to || null} options={(r.officers as Row[]).map((o) => ({ value: o.id, label: o.name }))} onChange={setTo} placeholder={tx("fin.15")} />
          <StaffActions><Button title={tx("fin.206")} disabled={!to || busy} onPress={() => void act("assign", r.assigned_to ? tx("fin.207") : tx("fin.208"), !!r.assigned_to, to)} /></StaffActions>
        </>
      ) : null}
      <SSection title={tx("fin.209", { length: n2(r.lines.length) })} />
      {(r.lines as Row[]).map((l) => (
        <StaffRow key={l.id} icon={FileText} tone={Number(l.remaining) > 0 ? "mint" : "muted"} title={`${l.description}${l.category ? ` · ${l.category}` : ""}`}
          lines={[tx("fin.210", { qty: n2(l.qty), committed: n2(l.committed), approved: n2(l.approved), remaining: n2(l.remaining) }), tx("fin.212", { spent: sar(l.spent), n: l.unit_price != null ? tx("fin.211", { unit_price: sar(Number(l.qty) * Number(l.unit_price)) }) : "" })]} />
      ))}
      <SSection title={tx("fin.213", { length: n2(r.expenses.length) })} />
      {r.expenses.length === 0 ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.53")}</AppText> : null}
      {(r.expenses as Row[]).map((e) => <StaffRow key={e.id} icon={FileText} tone={statusTone(e.status)} title={`${e.ref} · ${e.supplier ?? ""}`} lines={[sar(e.total)]} chips={[{ label: E_STATUS[e.status] ?? e.status }]} onPress={me.caps.view ? () => open("expense", e.id) : undefined} />)}
      <StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={back} /></StaffActions>
    </>
  );
};
export { num };
