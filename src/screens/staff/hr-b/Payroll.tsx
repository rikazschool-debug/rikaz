// الرواتب والسلف: المسيرات، القرارات، السلف، البنود والإعدادات والسياسات المؤرخة.
// مصدر الويب: routes/_authenticated/app/hr_.payroll.tsx + components/hr/money.tsx + pay-policies.tsx.
// الصلاحيات (hr_money_caps على الخادم): money = hr_money.view|draft|approve|items|export ، pay = hr_payroll.view|prepare|finance_review|approve|post|pay|export.
//  - المسيرات: pay.view؛ الإنشاء pay.prepare؛ أزرار كل مرحلة من run.can (فصل المهام يقرره الخادم). القرارات والسلف: money.view؛ الإنشاء money.draft؛ الاعتماد/الإلغاء/الصرف من can لكل صف.
//  - البنود: setup.can_items. الربط المالي والإعدادات: setup.can_settings (المالك). السياسات: can_edit. استثناء الشهر الجزئي: المالك فقط.
//  - التصدير Excel/PDF غير مبني في الجوال.
import React, { useState } from "react";
import { Banknote } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { LTR, advAct, advList, advSave, dt16, decAct, decList, decSave, latin, moneyCaps, moneyPeople, nextMonth, payExceptionSet, payItemSave, payLineResolve, payPolicies, payPolicySave, payRunAct, payRunCreate, payRunGet, payRuns, paySettingsSave, paySetup, thisMonth, type Advance, type Dec, type MoneyCaps, type Run, type Topic } from "../../../api/staff-hr-b";
import { ADV_STATUS, CAT_L, DEC_STATUS, HOLD_L, KIND_L, PAY_STATUS, POST_STATUS, RUN_EV, RUN_STATUS, SRC_L, TOPIC_L, mon, policySummary, sar } from "./labels";
import { Block, ExportBar, DateField, FormSheet, Hint, HrPage, Notice, Pick, ReadOnlyNote, Tabs, TextField, Toggle, toneOf, useLoad } from "./kit";
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lz";

const States = (r: Run) => [tr("w11.911", { p0: RUN_STATUS[r.status] ?? r.status, p1: r.status === "finance_review" && r.reviewed_version ? tr("w11.912") : "" }), tr("w11.913", { p0: POST_STATUS[r.posting_status] ?? r.posting_status }), tr("w11.914", { p0: PAY_STATUS[r.payment_status] ?? r.payment_status })];
const XK: Record<string, string> = lz({ excluded: "§w11.915", partial: "§w11.916", no_contract: "§w11.917", no_basic: "§w11.918" });

const RunSheet: React.FC<{ id: string; onClose: () => void; onDone: () => void; canExport: boolean }> = ({ id, onClose, onDone, canExport }) => {
  const q = useLoad(() => payRunGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [openLine, setOpenLine] = useState<string | null>(null);
  const r = q.data;
  if (!r) return <FormSheet open title={tr("w11.919")} onClose={onClose} onSubmit={onClose} submitLabel={tr("w11.3")}><Hint>{q.error ? tr("w11.337") : tr("w11.68")}</Hint></FormSheet>;
  const after = () => { q.reload(); onDone(); };
  const act = (action: string, msg: string, reason: string | null = null, ref: string | null = null) => run(() => payRunAct(r.id, r.rev, action, reason, ref), msg, after);
  const withText = async (title: string, action: string, msg: string, field: "reason" | "ref") => { const t = await ask.askText({ title, label: title }); if (t) await act(action, msg, field === "reason" ? t : null, field === "ref" ? t : null); };
  const resolve = async (emp: string, mode: string) => {
    let t: string | null = null;
    if (mode !== "clear") { t = await ask.askText({ title: mode === "exclude" ? tr("w11.920") : tr("w11.921"), label: tr("w11.397") }); if (!t) return; }
    await run(() => payLineResolve(r.id, r.rev, emp, mode, t), tr("w11.922"), after);
  };
  const inc = r.lines.filter((l) => l.status === "included");
  const xs = r.lines.filter((l) => l.exception);
  return (
    <>
      <FormSheet open title={tr("w11.923", { p0: mon(r.month), version: r.version })} desc={States(r).join(" · ")} onClose={onClose} onSubmit={onClose} submitLabel={tr("w11.3")}>
        {ask.node}{node}
        <StaffRow icon={Banknote} title={tr("w11.924")} lines={[tr("w11.925", { p0: r.totals.employees ?? 0, p1: sar(r.totals.gross) }), tr("w11.926", { p0: sar(r.totals.deductions), p1: sar(r.totals.net) }), Number(r.totals.employer_gosi ?? 0) > 0 && tr("w11.927", { p0: sar(r.totals.employer_gosi) })]} />
        <ExportBar show={canExport} label={tr("w11.928")} title={tr("w11.929", { p0: mon(r.month) })} head={[tr("w11.419"), tr("w11.488"), tr("w11.451"), tr("w11.930"), tr("w11.931"), tr("w11.932"), tr("w11.933")]}
          rows={r.lines.filter((l) => l.status === "included").map((l) => [l.employee, l.employee_no, l.school ?? "", Number(l.gross), Number(l.deductions), Number(l.net), l.blockers.map((b) => b.msg).join("؛ ")])}
          notes={[tr("w11.934", { p0: RUN_STATUS[r.status] ?? r.status }), tr("w11.913", { p0: POST_STATUS[r.posting_status] ?? r.posting_status }), tr("w11.914", { p0: PAY_STATUS[r.payment_status] ?? r.payment_status }), tr("w11.935", { version: r.version })]} />
        <ExportBar show={canExport} label={tr("w11.936")} title={tr("w11.937", { p0: mon(r.month) })} head={[tr("w11.419"), tr("w11.488"), tr("w11.417"), tr("w11.397"), tr("w11.938"), tr("w11.939"), tr("w11.940")]}
          rows={xs.map((l) => [l.employee, l.employee_no, XK[l.exception!.kind] ?? l.exception!.kind, l.exception!.reason, l.exception!.effect, Number(l.net), l.exception!.by ?? ""])}
          notes={[tr("w11.934", { p0: RUN_STATUS[r.status] ?? r.status }), tr("w11.941", { version: r.version, length: xs.length })]} />
        <Hint>{(Object.keys(TOPIC_L) as Topic[]).map((t) => `${TOPIC_L[t]}: ${r.policies?.[t] ? tr("w11.942", { version: r.policies[t]!.version }) : tr("w11.943")}`).join(" · ")}</Hint>
        {r.return_reason && r.status === "draft" ? <Notice tone="error">{tr("w11.944")} {r.return_reason}</Notice> : null}
        {[r.submitted_by && tr("w11.945", { submitted_by: r.submitted_by }), r.reviewed_by && tr("w11.946", { reviewed_by: r.reviewed_by, reviewed_version: (r.reviewed_version) ?? "" }), r.approved_by && tr("w11.947", { approved_by: r.approved_by, approved_version: (r.approved_version) ?? "" }), r.published_at && tr("w11.948", { p0: LTR(dt16(r.published_at)) }), r.posting_ref && tr("w11.949", { p0: LTR(r.posting_ref) }), r.payment_ref && tr("w11.950", { p0: LTR(r.payment_ref) })].filter(Boolean).map((t, i) => <Hint key={i}>{String(t)}</Hint>)}
        <StaffActions>
          {r.can.prepare ? <StaffBtn title={tr("w11.951")} variant="secondary" disabled={busy} onPress={() => act("prepare", tr("w11.952"))} /> : null}
          {r.can.submit ? <StaffBtn title={tr("w11.953")} disabled={busy} onPress={() => act("submit", tr("w11.954"))} /> : null}
          {r.can.review ? <StaffBtn title={tr("w11.955", { version: r.version })} disabled={busy} onPress={() => act("review", tr("w11.956"))} /> : null}
          {r.can.approve ? <StaffBtn title={tr("w11.957", { version: r.version })} disabled={busy} onPress={() => act("approve", tr("w11.958"))} /> : null}
          {r.can.return ? <StaffBtn title={tr("w11.763")} variant="secondary" disabled={busy} onPress={() => withText(tr("w11.959"), "return", tr("w11.960"), "reason")} /> : null}
          {r.can.publish ? <StaffBtn title={tr("w11.961")} disabled={busy} onPress={() => act("publish", tr("w11.962"))} /> : null}
          {r.can.post ? (r.link ? <StaffBtn title={tr("w11.963")} variant="secondary" disabled={busy} onPress={() => withText(tr("w11.964"), "post", tr("w11.965"), "ref")} /> : <Hint>{tr("w11.966")}</Hint>) : null}
          {r.can.pay ? (r.link ? <StaffBtn title={tr("w11.967")} variant="secondary" disabled={busy} onPress={() => withText(tr("w11.968"), "pay", tr("w11.969"), "ref")} /> : <Hint>{tr("w11.970")}</Hint>) : null}
        </StaffActions>
        {inc.map((l) => (
          <StaffRow key={l.id} icon={Banknote} tone={l.blockers.length ? "danger" : "mint"} title={`${l.employee} · ${l.employee_no}`} onPress={() => setOpenLine(openLine === l.id ? null : l.id)}
            chips={[...(l.blockers.length ? [{ label: tr("w11.192"), tone: "danger" as const }] : []), ...(l.exception ? [{ label: tr("w11.971"), tone: "amber" as const }] : [])]}
            lines={[tr("w11.972", { p0: sar(l.net, l.currency ?? "SAR") }), ...l.blockers.map((b) => b.msg), ...(openLine === l.id ? [...l.items.map((i) => `${i.label} (${SRC_L[i.source] ?? i.source}): ${i.kind === "deduction" ? "−" : ""}${sar(i.amount)}`), ...l.notes.map((n) => `• ${n}`)] : [])]}>
            {r.can.prepare && (l.blockers.length > 0 || l.resolution) ? (
              <StaffActions>
                {l.blockers.some((b) => b.code === "partial") && r.allow_partial_exception ? <StaffBtn title={tr("w11.973")} variant="secondary" onPress={() => resolve(l.employee_id, "confirm")} /> : null}
                <StaffBtn title={tr("w11.974")} variant="secondary" onPress={() => resolve(l.employee_id, "exclude")} />
                {l.resolution ? <StaffBtn title={tr("w11.975")} variant="ghost" onPress={() => resolve(l.employee_id, "clear")} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        ))}
        {xs.length ? <Block title={tr("w11.976", { length: xs.length })} desc={tr("w11.977")}>
          {xs.map((l) => <Hint key={l.id}>{tr("w11.978", { employee: l.employee, employee_no: l.employee_no, p2: XK[l.exception!.kind] ?? l.exception!.kind, reason: l.exception!.reason, effect: l.exception!.effect })}</Hint>)}
        </Block> : null}
        {r.notes.map((n, i) => <Hint key={i}>{`• ${n}`}</Hint>)}
        {r.events.length ? <Block title={tr("w11.979", { length: r.events.length })}>{r.events.map((e, i) => <Hint key={i}>{`${LTR(dt16(e.at))} — ${RUN_EV[e.action] ?? e.action} — ${e.by}${e.reason ? ` — ${e.reason}` : ""}`}</Hint>)}</Block> : null}
      </FormSheet>
    </>
  );
};

const Runs: React.FC<{ org: string; k: MoneyCaps }> = ({ org, k }) => {
  const [month, setMonth] = useState(thisMonth());
  const [open, setOpen] = useState<string | null>(null);
  const q = useLoad(() => payRuns(org), [org]);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      {k.pay.prepare ? (
        <Block title={tr("w11.980")}>
          <DateField mode="month" label={tr("w11.981")} value={month} onChange={setMonth} />
          <StaffBtn title={tr("w11.980")} disabled={busy || !month} onPress={async () => { let id: string | null = null; if (await run(async () => { id = await payRunCreate(org, month); }, tr("w11.982"), q.reload)) setOpen(id); }} />
        </Block>
      ) : null}
      <ExportBar show={k.pay.export} title={tr("w11.983")} head={[tr("w11.984"), tr("w11.985"), tr("w11.986"), tr("w11.987"), tr("w11.988"), tr("w11.989"), tr("w11.990"), tr("w11.930"), tr("w11.931"), tr("w11.932")]}
        rows={(q.data ?? []).map((r) => [mon(r.month), RUN_STATUS[r.status] ?? r.status, POST_STATUS[r.posting_status] ?? r.posting_status, r.posting_ref ?? "", PAY_STATUS[r.payment_status] ?? r.payment_status, r.payment_ref ?? "", Number(r.totals.employees ?? 0), Number(r.totals.gross ?? 0), Number(r.totals.deductions ?? 0), Number(r.totals.net ?? 0)])} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.991")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={Banknote} title={tr("w11.992", { p0: mon(r.month), p1: r.version ? tr("w11.993", { version: r.version }) : "" })} onPress={() => setOpen(r.id)} lines={[...States(r), tr("w11.994", { p0: r.totals.employees ?? 0, p1: sar(r.totals.net), p2: r.totals.blocked ? tr("w11.995", { blocked: r.totals.blocked }) : "" })]} />
      )} />
      {open ? <RunSheet id={open} onClose={() => setOpen(null)} onDone={q.reload} canExport={k.pay.export} /> : null}
    </>
  );
};

const Decisions: React.FC<{ org: string; k: MoneyCaps }> = ({ org, k }) => {
  const [st, setSt] = useState("");
  const q = useLoad(() => decList(org, st), [org, st]);
  const setup = useLoad(() => paySetup(org), [org]);
  const emps = useLoad(() => moneyPeople(org), [org]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const items = (setup.data?.items ?? []).filter((i) => i.is_active);
  const special = f ? ["overtime", "settlement"].includes(f.category!) : false;
  const act = async (d: Dec, action: string) => {
    let r: string | null = null;
    if (action === "cancel") { r = await ask.askText({ title: tr("w11.996"), label: tr("w11.397") }); if (!r) return; }
    await run(() => decAct(d.id, d.rev, action, r), action === "approve" ? tr("w11.997") : tr("w11.998"), q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <Pick label={tr("w11.999")} value={st} onChange={setSt} options={[{ value: "", label: tr("w11.224") }, ...Object.entries(DEC_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      {k.money.draft ? <StaffBtn title={tr("w11.1000")} onPress={() => setF({ employee_id: "", item_id: "", category: "general", amount: "", hours: "", mode: "once", from_month: nextMonth(), to_month: "", reason: "" })} /> : null}
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.1001")} onRetry={q.reload} render={(d) => (
        <StaffRow key={d.id} icon={Banknote} tone={d.kind === "deduction" ? "danger" : "mint"} title={`${d.employee} — ${d.item}`} chips={[{ label: DEC_STATUS[d.status] ?? d.status, tone: toneOf(d.status) }]}
          lines={[`${CAT_L[d.category] && d.category !== "general" ? `${CAT_L[d.category]} · ` : ""}${KIND_L[d.kind]} ${d.category === "overtime" ? tr("w11.1002", { hours: (d.hours) ?? "" }) : sar(d.amount)} · ${d.mode === "once" ? tr("w11.1003", { p0: mon(d.from_month) }) : tr("w11.1004", { p0: mon(d.from_month), p1: d.to_month ? tr("w11.168", { p0: mon(d.to_month) }) : "" })}`, tr("w11.1005", { reason: d.reason, created_by: d.created_by, p2: d.approved_by ? tr("w11.1006", { approved_by: d.approved_by }) : "" }), d.cancel_reason && tr("w11.1007", { cancel_reason: d.cancel_reason })]}>
          {d.can.approve || d.can.cancel ? <StaffActions>{d.can.approve ? <StaffBtn title={tr("w11.169")} disabled={busy} onPress={() => act(d, "approve")} /> : null}{d.can.cancel ? <StaffBtn title={tr("w11.18")} variant="ghost" disabled={busy} onPress={() => act(d, "cancel")} /> : null}</StaffActions> : null}
        </StaffRow>
      )} />
      <FormSheet open={!!f} title={tr("w11.1000")} onClose={() => setF(null)} busy={busy} submitLabel={tr("w11.1008")} canSubmit={!!f?.employee_id && !!f?.item_id && !!f?.reason.trim()}
        onSubmit={async () => { if (f && (await run(() => decSave(org, { ...f, amount: latin(f.amount!), hours: latin(f.hours!) }), tr("w11.1009"), q.reload))) setF(null); }}>
        {f ? <>
          {items.length === 0 ? <Hint tone="warn">{tr("w11.1010")}</Hint> : null}
          <Pick label={tr("w11.419")} value={f.employee_id!} onChange={(v) => setF({ ...f, employee_id: v })} placeholder={tr("w11.1")} options={(emps.data ?? []).map((x) => ({ value: x.id, label: `${x.full_name} — ${x.employee_no}` }))} />
          <Pick label={tr("w11.1011")} value={f.item_id!} onChange={(v) => setF({ ...f, item_id: v })} placeholder={tr("w11.1")} options={items.map((i) => ({ value: i.id, label: `${i.name} (${KIND_L[i.kind]})` }))} />
          <Pick label={tr("w11.1012")} value={f.category!} onChange={(v) => setF({ ...f, category: v, ...(["overtime", "settlement"].includes(v) ? { mode: "once" } : {}) })} options={Object.entries(CAT_L).map(([v, l]) => ({ value: v, label: l }))} />
          {f.category === "overtime" ? <><TextField label={tr("w11.1013")} value={f.hours!} onChangeText={(v) => setF({ ...f, hours: v })} keyboardType="decimal-pad" /><Hint>{tr("w11.1014")}</Hint></> : <TextField label={tr("w11.1015")} value={f.amount!} onChangeText={(v) => setF({ ...f, amount: v })} keyboardType="decimal-pad" />}
          {f.category === "promotion" || f.category === "comp_change" ? <Hint>{tr("w11.1016")}</Hint> : null}
          <Pick label={tr("w11.1017")} value={f.mode!} onChange={(v) => setF({ ...f, mode: v })} options={[{ value: "once", label: tr("w11.1018") }, ...(special ? [] : [{ value: "monthly", label: tr("w11.1019") }])]} />
          <DateField mode="month" label={f.mode === "once" ? tr("w11.984") : tr("w11.1020")} value={f.from_month!} onChange={(v) => setF({ ...f, from_month: v })} />
          {f.mode === "monthly" ? <DateField mode="month" label={tr("w11.1021")} value={f.to_month!} onChange={(v) => setF({ ...f, to_month: v })} /> : null}
          <TextField label={tr("w11.1022")} value={f.reason!} onChangeText={(v) => setF({ ...f, reason: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

const Advances: React.FC<{ org: string; k: MoneyCaps }> = ({ org, k }) => {
  const [st, setSt] = useState("");
  const q = useLoad(() => advList(org, st), [org, st]);
  const emps = useLoad(() => moneyPeople(org), [org]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const act = async (a: Advance, action: string) => {
    let r: string | null = null, ref: string | null = null;
    if (action === "reject" || action === "cancel") { r = await ask.askText({ title: action === "reject" ? tr("w11.483") : tr("w11.996"), label: tr("w11.397") }); if (!r) return; }
    if (action === "pay") { ref = await ask.askText({ title: tr("w11.968"), label: tr("w11.1023") }); if (!ref) return; }
    await run(() => advAct(a.id, a.rev, action, r, ref), ({ approve: tr("w11.1024"), reject: tr("w11.1025"), cancel: tr("w11.1026"), pay: tr("w11.969") } as Record<string, string>)[action] ?? tr("w11.60"), q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <Pick label={tr("w11.1027")} value={st} onChange={setSt} options={[{ value: "", label: tr("w11.224") }, ...Object.entries(ADV_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      {k.money.draft ? <StaffBtn title={tr("w11.1028")} onPress={() => setF({ employee_id: "", amount: "", installments: "1", start_month: nextMonth(), reason: "" })} /> : null}
      <ExportBar show={k.money.export} title={tr("w11.1029")} head={[tr("w11.419"), tr("w11.488"), tr("w11.1015"), tr("w11.1030"), tr("w11.1031"), tr("w11.1032"), tr("w11.223"), tr("w11.1033"), tr("w11.1034"), tr("w11.850")]}
        rows={(q.data ?? []).map((a) => [a.employee ?? "", a.employee_no ?? "", Number(a.amount), a.installments, Number(a.installment_amount), mon(a.start_month), ADV_STATUS[a.status] ?? a.status, PAY_STATUS[a.payment_status] ?? a.payment_status, Number(a.repaid), Number(a.outstanding)])}
        notes={st ? [ADV_STATUS[st] ?? st] : []} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.1035")} onRetry={q.reload} render={(a) => (
        <StaffRow key={a.id} icon={Banknote} title={tr("w11.1036", { p0: a.employee ? `${a.employee} — ` : "", p1: sar(a.amount) })} chips={[{ label: ADV_STATUS[a.status] ?? a.status, tone: toneOf(a.status) }, ...(a.status === "approved" ? [{ label: tr("w11.1037", { p0: PAY_STATUS[a.payment_status] ?? a.payment_status }), tone: toneOf(a.payment_status) }] : [])]}
          lines={[tr("w11.1038", { installments: a.installments, p1: sar(a.installment_amount), p2: mon(a.start_month), reason: a.reason }), (a.status === "approved" || a.status === "closed") && tr("w11.1039", { p0: sar(a.repaid), p1: sar(a.outstanding), p2: a.payment_ref ? tr("w11.1040", { p0: LTR(a.payment_ref) }) : "" }),
            a.status === "approved" && a.payment_status !== "paid" && tr("w11.1041"), a.decision_reason && tr("w11.1042", { decision_reason: a.decision_reason }), ...a.moves.filter((m) => m.kind === "installment").map((m) => tr("w11.1043", { p0: mon(m.month), p1: sar(-m.amount) }))]}>
          {a.can.approve || a.can.pay || a.can.cancel ? (
            <StaffActions>
              {a.can.approve ? <><StaffBtn title={tr("w11.169")} disabled={busy} onPress={() => act(a, "approve")} /><StaffBtn title={tr("w11.171")} variant="secondary" disabled={busy} onPress={() => act(a, "reject")} /></> : null}
              {a.can.pay ? <StaffBtn title={tr("w11.967")} variant="secondary" disabled={busy} onPress={() => act(a, "pay")} /> : null}
              {a.can.cancel ? <StaffBtn title={tr("w11.18")} variant="ghost" disabled={busy} onPress={() => act(a, "cancel")} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      <FormSheet open={!!f} title={tr("w11.1028")} onClose={() => setF(null)} busy={busy} canSubmit={!!f?.employee_id && !!f?.amount && !!f?.reason.trim()}
        onSubmit={async () => { if (f && (await run(() => advSave(org, { ...f, amount: latin(f.amount!), installments: latin(f.installments!) }), tr("w11.1044"), q.reload))) setF(null); }}>
        {f ? <>
          <Pick label={tr("w11.419")} value={f.employee_id!} onChange={(v) => setF({ ...f, employee_id: v })} placeholder={tr("w11.1")} options={(emps.data ?? []).map((x) => ({ value: x.id, label: `${x.full_name} — ${x.employee_no}` }))} />
          <TextField label={tr("w11.1015")} value={f.amount!} onChangeText={(v) => setF({ ...f, amount: v })} keyboardType="decimal-pad" />
          <TextField label={tr("w11.1045")} value={f.installments!} onChangeText={(v) => setF({ ...f, installments: v })} keyboardType="numeric" />
          <DateField mode="month" label={tr("w11.1032")} value={f.start_month!} onChange={(v) => setF({ ...f, start_month: v })} />
          <TextField label={tr("w11.397")} value={f.reason!} onChangeText={(v) => setF({ ...f, reason: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

const PayPolicies: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => payPolicies(org), [org]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<{ topic: Topic; status: "set" | "not_applicable"; effective_from: string; reason: string; params: Record<string, any> } | null>(null);
  const d = q.data;
  if (!d) return <Hint>{q.error ? tr("w11.337") : tr("w11.68")}</Hint>;
  const P = (k: string) => String(edit?.params[k] ?? "");
  const setP = (k: string, v: unknown) => setEdit((e) => (e ? { ...e, params: { ...e.params, [k]: v } } : e));
  const numF = (label: string, k: string, kb: "decimal-pad" | "numeric" = "decimal-pad") => <TextField label={label} value={P(k)} onChangeText={(v) => setP(k, latin(v))} keyboardType={kb} />;
  const toggleExc = async () => {
    const on = !d.allow_partial_exception;
    if (on && !(await ask.confirm(tr("w11.1046"), tr("w11.1047")))) return;
    const r = await ask.askText({ title: on ? tr("w11.1048") : tr("w11.617"), label: tr("w11.397") });
    if (r) await run(() => payExceptionSet(org, on, r), tr("w11.1049"), q.reload);
  };
  return (
    <Block title={tr("w11.1050")} desc={tr("w11.1051")}>
      {ask.node}{node}
      {(Object.keys(TOPIC_L) as Topic[]).map((t) => {
        const p = d.current[t];
        return (
          <StaffRow key={t} icon={Banknote} tone={p ? "mint" : "amber"} title={TOPIC_L[t]} chips={[{ label: p ? tr("w11.942", { version: p.version }) : tr("w11.943"), tone: p ? "mint" : "amber" }]}
            lines={[policySummary(t, p, d.leave_types), p ? tr("w11.1052", { p0: mon(p.effective_from), by: p.by, reason: p.reason }) : tr("w11.1053", { p0: HOLD_L[t] })]}>
            {d.can_edit ? <StaffActions><StaffBtn title={tr("w11.1054")} variant="secondary" onPress={() => setEdit({ topic: t, status: "set", effective_from: nextMonth(), reason: "", params: {} })} /></StaffActions> : null}
          </StaffRow>
        );
      })}
      <StaffRow icon={Banknote} title={tr("w11.1055")} chips={[{ label: d.allow_partial_exception ? tr("w11.1056") : tr("w11.246"), tone: d.allow_partial_exception ? "mint" : "muted" }]}
        lines={[tr("w11.1057", { p0: d.exc_at ? tr("w11.1058", { exc_by: (d.exc_by) ?? "", exc_reason: (d.exc_reason) ?? "" }) : "" })]}>
        {d.is_owner ? <StaffActions><StaffBtn title={d.allow_partial_exception ? tr("w11.522") : tr("w11.1059")} variant="secondary" disabled={busy} onPress={toggleExc} /></StaffActions> : null}
      </StaffRow>
      {d.history.length ? <Block title={tr("w11.1060", { length: d.history.length })}>{d.history.map((h, i) => <Hint key={i}>{tr("w11.1061", { p0: TOPIC_L[h.topic], version: h.version, p2: policySummary(h.topic, h, d.leave_types), p3: mon(h.effective_from), by: h.by, reason: h.reason })}</Hint>)}</Block> : null}
      <FormSheet open={!!edit} title={edit ? tr("w11.1062", { p0: TOPIC_L[edit.topic] }) : ""} onClose={() => setEdit(null)} busy={busy} submitLabel={tr("w11.1063")} canSubmit={!!edit && edit.reason.trim().length >= 3}
        onSubmit={async () => { if (edit && (await run(() => payPolicySave(org, edit.topic, { status: edit.status, effective_from: edit.effective_from, reason: edit.reason, params: edit.params }), tr("w11.1064"), q.reload))) setEdit(null); }}>
        {edit ? <>
          <Pick label={tr("w11.223")} value={edit.status} onChange={(v) => setEdit({ ...edit, status: v as "set" })} options={[{ value: "set", label: tr("w11.1065") }, { value: "not_applicable", label: tr("w11.1066") }]} />
          <DateField mode="month" label={tr("w11.1067")} value={edit.effective_from} onChange={(v) => setEdit({ ...edit, effective_from: v })} />
          <TextField label={tr("w11.1068")} value={edit.reason} onChangeText={(v) => setEdit({ ...edit, reason: v })} />
          {edit.status === "set" ? <>
            {edit.topic === "proration" ? <><Pick label={tr("w11.1069")} value={P("method")} onChange={(v) => setP("method", v)} placeholder={tr("w11.1")} options={[{ value: "calendar", label: tr("w11.1070") }, { value: "fixed", label: tr("w11.1071") }]} />{P("method") === "fixed" ? numF(tr("w11.1072"), "divisor", "numeric") : null}</> : null}
            {edit.topic === "gosi" || edit.topic === "overtime" ? <Pick label={edit.topic === "gosi" ? tr("w11.1073") : tr("w11.1074")} value={P("base")} onChange={(v) => setP("base", v)} placeholder={tr("w11.1")} options={[{ value: "basic", label: tr("w11.1075") }, { value: "all_monthly", label: tr("w11.1076") }]} /> : null}
            {edit.topic === "gosi" ? <>{numF(tr("w11.1077"), "employee_rate")}{numF(tr("w11.1078"), "employer_rate")}{numF(tr("w11.1079"), "cap")}
              <TextField label={tr("w11.1080")} value={Array.isArray(edit.params.nationalities) ? edit.params.nationalities.join("، ") : P("nationalities")} onChangeText={(v) => setP("nationalities", v.split(/[،,]/).map((x) => x.trim()).filter(Boolean))} /></> : null}
            {edit.topic === "overtime" ? <>{numF(tr("w11.1081"), "month_days", "numeric")}{numF(tr("w11.1082"), "day_hours")}{numF(tr("w11.1083"), "multiplier")}</> : null}
            {edit.topic === "eos" ? <TextField label={tr("w11.1084")} value={P("basis")} onChangeText={(v) => setP("basis", v)} /> : null}
            {edit.topic === "unpaid_leave" ? <>
              <Hint>{tr("w11.1085")}</Hint>
              {d.leave_types.length === 0 ? <Hint>{tr("w11.1086")}</Hint> : d.leave_types.map((t) => { const cur: string[] = edit.params.types ?? []; return <Toggle key={t.id} label={t.name} value={cur.includes(t.id)} onChange={(on) => setP("types", on ? [...cur, t.id] : cur.filter((x) => x !== t.id))} />; })}
              {numF(tr("w11.1087"), "divisor", "numeric")}
            </> : null}
          </> : null}
        </> : null}
      </FormSheet>
    </Block>
  );
};

const Settings: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => paySetup(org), [org]);
  const [name, setName] = useState("");
  const [kind, setKind] = useState("earning");
  const [s, setS] = useState<{ unpaid: string[]; divisor: string; link: string } | null>(null);
  const { busy, run, node } = useRunner();
  const d = q.data;
  if (!d) return <Hint>{q.error ? tr("w11.337") : tr("w11.68")}</Hint>;
  const cur = s ?? { unpaid: d.unpaid_leave_types, divisor: d.day_divisor ? String(d.day_divisor) : "", link: d.finance_link ?? "" };
  return (
    <>
      {node}
      <Block title={tr("w11.1088")} desc={tr("w11.1089")}>
        {d.can_items ? <>
          <TextField label={tr("w11.1090")} value={name} onChangeText={setName} />
          <Pick label={tr("w11.1091")} value={kind} onChange={setKind} options={[{ value: "earning", label: tr("w11.1092") }, { value: "deduction", label: tr("w11.1093") }]} />
          <StaffBtn title={tr("w11.10")} disabled={busy || name.trim().length < 2} onPress={() => run(() => payItemSave(org, null, name.trim(), kind, true), tr("w11.1094"), () => { setName(""); q.reload(); })} />
        </> : null}
        {d.items.length === 0 ? <Hint>{tr("w11.1095")}</Hint> : d.items.map((i) => (
          <StaffRow key={i.id} icon={Banknote} title={i.name} chips={[{ label: KIND_L[i.kind] ?? i.kind, tone: i.kind === "earning" ? "mint" : "danger" }, ...(i.is_active ? [] : [{ label: tr("w11.567") }])]}>
            {d.can_items ? <StaffActions><StaffBtn title={i.is_active ? tr("w11.522") : tr("w11.523")} variant="ghost" disabled={busy} onPress={() => run(() => payItemSave(org, i.id, i.name, i.kind, !i.is_active), tr("w11.1094"), q.reload)} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      <PayPolicies org={org} />
      <Block title={tr("w11.1096")} desc={tr("w11.1097")}>
        <Hint>{tr("w11.1098")}</Hint>
        {d.leave_types.length === 0 ? <Hint>{tr("w11.1099")}</Hint> : d.leave_types.map((t) => <Toggle key={t.id} label={t.name} disabled={!d.can_settings} value={cur.unpaid.includes(t.id)} onChange={(on) => setS({ ...cur, unpaid: on ? [...cur.unpaid, t.id] : cur.unpaid.filter((x) => x !== t.id) })} />)}
        <TextField label={tr("w11.1100")} value={cur.divisor} editable={d.can_settings} onChangeText={(v) => setS({ ...cur, divisor: latin(v) })} keyboardType="numeric" />
        <Hint>{tr("w11.1101")}</Hint>
        <TextField label={tr("w11.1102")} value={cur.link} editable={d.can_settings} placeholder={tr("w11.1103")} onChangeText={(v) => setS({ ...cur, link: v })} />
        <Hint>{d.finance_link ? tr("w11.1104", { link_by: d.link_by }) : tr("w11.1105")}</Hint>
        {d.can_settings ? <StaffBtn title={tr("w11.17")} disabled={!s || busy} onPress={() => run(() => paySettingsSave(org, { unpaid_leave_types: s!.unpaid, day_divisor: s!.divisor || null, finance_link: s!.link }), tr("w11.1106"), () => { setS(null); q.reload(); })} /> : <ReadOnlyNote>{tr("w11.1107")}</ReadOnlyNote>}
      </Block>
    </>
  );
};

const Workspace: React.FC<{ org: string; k: MoneyCaps }> = ({ org, k }) => {
  const tabs = ([["runs", tr("w11.1108"), k.pay.view], ["decisions", tr("w11.1109"), k.money.view], ["advances", tr("w11.1110"), k.money.view], ["settings", tr("w11.1111"), true]] as const).filter((t) => t[2]).map((t) => ({ key: t[0], label: t[1] }));
  const [tab, setTab] = useState<string>(tabs[0]?.key ?? "settings");
  return (
    <>
      <Tabs items={tabs} value={tab} onChange={setTab} label={tr("w11.1112")} />
      {tab === "runs" ? <Runs org={org} k={k} /> : tab === "decisions" ? <Decisions org={org} k={k} /> : tab === "advances" ? <Advances org={org} k={k} /> : <Settings org={org} />}
    </>
  );
};

export const HrPayroll: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<MoneyCaps> title={tr("w11.1113")} subtitle={tr("w11.1114")} onBack={onBack} load={moneyCaps} locked={(c) => !c.enabled} allowed={(c) => Object.values(c.money).some(Boolean) || Object.values(c.pay).some(Boolean) || c.owner}>
    {(k, _r, org) => <Workspace org={org} k={k} />}
  </HrPage>
);
