// الإجازات (الموارد البشرية): طلبات، استئذان، أرصدة، أنواع وسياسات.
// مصدر الويب: routes/_authenticated/app/hr_.leave.tsx + components/hr/leave.tsx + p10.tsx.
// الصلاحيات (من hr_leave_caps على الخادم كما في الويب): hr_leave.view | approve | balances | settings | export.
//  - الطلبات والاستئذان: view. القرار والتعديل والإلغاء: من can لكل صف. الأرصدة: view أو balances، التسوية والمنح: balances.
//  - الأنواع والسياسات وأيام العمل: setup.can_edit (settings أو المالك). التصدير Excel/PDF غير مبني في الجوال.
import React, { useState } from "react";
import { CalendarCheck } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { SSearch } from "../../../components/student/SKit";
import { leaveBalances, leaveCancel, leaveChange, leaveDecide, leaveGet, leaveGrant, leaveAdjust, leaveList, leavePolicySave, leaveReturn, leaveSetup, leaveTypeSave, leaveUpdate, leaveWorkdaysSave, leaveCaps, latin, LTR, riyadhToday, type BalRow, type LeaveCaps, type LeavePolicy, type LeaveRow, type LeaveSetup, type LeaveType } from "../../../api/staff-hr-b";
import { LV_EVENT, LV_STATUS, WEEKDAYS, daysTxt, dtm, policyTxt } from "./labels";
import { Block, DateField, ExportBar, FormSheet, Hint, HrPage, Notice, Pick, ReadOnlyNote, Stats, Tabs, TextField, Toggle, toneOf, useLoad } from "./kit";
import { PermQueue } from "./Perm";
import { t as tr } from "../../../i18n";

/** ورقة تفاصيل الطلب مع كل إجراءاتها (can من الخادم). */
export const LeaveSheet: React.FC<{ id: string; onClose: () => void; onDone: () => void }> = ({ id, onClose, onDone }) => {
  const q = useLoad(() => leaveGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [mode, setMode] = useState<"" | "edit" | "change" | "back">("");
  const [f, setF] = useState({ from: "", to: "", note: "", reason: "" });
  const r = q.data;
  const done = () => { setMode(""); q.reload(); onDone(); };
  if (!r) return <FormSheet open title={tr("w11.737")} onClose={onClose} onSubmit={onClose} submitLabel={tr("w11.3")}><Hint>{q.error ? tr("w11.337") : tr("w11.68")}</Hint></FormSheet>;
  const stage = r.can.manager ? "manager" : r.can.hr ? "hr" : null;
  const decide = async (d: "approve" | "return" | "reject") => {
    let why: string | undefined;
    if (d !== "approve") { const t = await ask.askText({ title: d === "return" ? tr("w11.738") : tr("w11.483"), label: tr("w11.397") }); if (!t) return; why = t; }
    await run(() => leaveDecide(r.id, r.rev, d, why), d === "approve" ? (stage === "manager" ? tr("w11.739") : tr("w11.740")) : d === "return" ? tr("w11.741") : tr("w11.742"), done);
  };
  const cancel = async () => { const t = await ask.askText({ title: r.status === "approved" ? tr("w11.743") : tr("w11.744"), label: tr("w11.397") }); if (t) await run(() => leaveCancel(r.id, r.rev, t), tr("w11.745"), done); };
  const submit = () => {
    if (mode === "edit") return run(() => leaveUpdate(r.id, r.rev, f.from, f.to, f.note), tr("w11.746"), done);
    if (mode === "change") return run(() => leaveChange(r.id, f.to, f.reason), tr("w11.747"), done);
    return run(() => leaveReturn(r.id, r.rev, f.from, f.reason), tr("w11.748"), done);
  };
  return (
    <>
      <FormSheet open title={`${r.type} — ${r.employee}`} desc={tr("w11.749", { p0: r.school ?? "", p1: dtm(r.requested_at) })} onClose={mode ? () => setMode("") : onClose} onSubmit={mode ? submit : onClose} submitLabel={mode ? tr("w11.17") : tr("w11.3")} busy={busy}
        canSubmit={mode === "edit" ? !!f.from && !!f.to : mode === "change" ? !!f.to && !!f.reason.trim() : mode === "back" ? !!f.from && !!f.reason.trim() : true}>
        {ask.node}{node}
        {!mode ? (
          <>
            <StaffRow icon={CalendarCheck} title={`${LTR(r.start_date)} ← ${LTR(r.end_date)} (${daysTxt(r.days)})`} chips={[{ label: LV_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
              lines={[r.actual_end && tr("w11.750", { p0: LTR(r.actual_end), p1: daysTxt(r.taken) }), r.parent && tr("w11.751", { p0: LTR(r.parent.start_date), p1: LTR(r.parent.end_date), p2: daysTxt(r.parent.days) }),
                tr("w11.752", { p0: r.manager ?? tr("w11.753") }), r.manager_by && tr("w11.754", { manager_by: r.manager_by, p1: r.manager_at ? dtm(r.manager_at) : "" }), r.hr_by && tr("w11.755", { hr_by: r.hr_by, p1: r.hr_at ? dtm(r.hr_at) : "" }),
                r.teacher_days > 0 && tr("w11.756", { teacher_days: r.teacher_days }), r.note && tr("w11.757", { note: r.note }), r.decision_reason && tr("w11.758", { decision_reason: r.decision_reason }), r.cancel_reason && tr("w11.759", { cancel_reason: r.cancel_reason })]} />
            {r.open_change ? <Notice tone="info">{tr("w11.760")}</Notice> : null}
            <StaffActions>
              {stage ? <><StaffBtn title={stage === "manager" ? tr("w11.761") : tr("w11.762")} disabled={busy} onPress={() => decide("approve")} /><StaffBtn title={tr("w11.763")} variant="secondary" disabled={busy} onPress={() => decide("return")} /><StaffBtn title={tr("w11.171")} variant="secondary" disabled={busy} onPress={() => decide("reject")} /></> : null}
              {r.can.edit ? <StaffBtn title={tr("w11.764")} variant="secondary" onPress={() => { setF({ from: r.start_date, to: r.end_date, note: r.note ?? "", reason: "" }); setMode("edit"); }} /> : null}
              {r.can.change ? <StaffBtn title={tr("w11.765")} variant="secondary" onPress={() => { setF({ from: "", to: r.end_date, note: "", reason: "" }); setMode("change"); }} /> : null}
              {r.can.early_return ? <StaffBtn title={tr("w11.766")} variant="secondary" onPress={() => { setF({ from: "", to: "", note: "", reason: "" }); setMode("back"); }} /> : null}
              {r.can.cancel ? <StaffBtn title={r.status === "approved" ? tr("w11.767") : tr("w11.768")} variant="ghost" disabled={busy} onPress={cancel} /> : null}
            </StaffActions>
            {r.events?.length ? <Block title={tr("w11.769")}>{r.events.map((e, i) => <Hint key={i}>{`${dtm(e.at)} · ${e.by} · ${LV_EVENT[e.action] ?? e.action}${e.reason ? ` — ${e.reason}` : ""}`}</Hint>)}</Block> : null}
          </>
        ) : mode === "edit" ? (
          <>
            {r.parent_id ? <Hint>{tr("w11.770")}</Hint> : <DateField label={tr("w11.484")} value={f.from} onChange={(v) => setF({ ...f, from: v, to: f.to && f.to < v ? v : f.to })} />}
            <DateField label={tr("w11.485")} value={f.to} min={f.from || undefined} onChange={(v) => setF({ ...f, to: v })} />
            <TextField label={tr("w11.407")} value={f.note} onChangeText={(v) => setF({ ...f, note: v })} />
          </>
        ) : mode === "change" ? (
          <>
            <DateField label={tr("w11.771")} value={f.to} min={r.start_date} onChange={(v) => setF({ ...f, to: v })} />
            <TextField label={tr("w11.397")} value={f.reason} onChangeText={(v) => setF({ ...f, reason: v })} />
            <Hint>{tr("w11.772")}</Hint>
          </>
        ) : (
          <>
            <DateField label={tr("w11.773")} value={f.from} min={r.start_date} max={r.end_date} onChange={(v) => setF({ ...f, from: v })} />
            <TextField label={tr("w11.397")} value={f.reason} onChangeText={(v) => setF({ ...f, reason: v })} />
          </>
        )}
      </FormSheet>
    </>
  );
};

export const leaveRowCard = (r: LeaveRow, onOpen: () => void, withEmp = true) => (
  <StaffRow key={r.id} icon={CalendarCheck} tone={r.status.startsWith("pending") ? "amber" : "mint"} title={withEmp ? `${r.employee} · ${r.type}` : r.type} onPress={onOpen}
    chips={[{ label: LV_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
    lines={[`${LTR(r.start_date)} ← ${LTR(r.end_date)} (${daysTxt(r.days)})`, r.school, r.parent && tr("w11.774")]} />
);

const Requests: React.FC<{ org: string; setup: LeaveSetup | null; canExport: boolean }> = ({ org, setup, canExport }) => {
  const [f, setF] = useState({ q: "", status: "", type: "", school: "", from: "", to: "" });
  const [open, setOpen] = useState<string | null>(null);
  const q = useLoad(() => leaveList(org, f), [org, f.q, f.status, f.type, f.school, f.from, f.to]);
  const rows = q.data ?? [];
  const c = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <Stats value={f.status} onPick={(k) => setF({ ...f, status: k })} items={[{ key: "pending_manager", label: tr("w11.775"), n: c("pending_manager") }, { key: "pending_hr", label: tr("w11.776"), n: c("pending_hr") }, { key: "approved", label: tr("w11.187"), n: c("approved") }, { key: "returned", label: tr("w11.777"), n: c("returned") }]} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder={tr("w11.778")} label={tr("w11.412")} />
      <Pick label={tr("w11.223")} value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[{ value: "", label: tr("w11.224") }, ...Object.entries(LV_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      <Pick label={tr("w11.417")} value={f.type} onChange={(v) => setF({ ...f, type: v })} options={[{ value: "", label: tr("w11.779") }, ...(setup?.types ?? []).map((t) => ({ value: t.id, label: t.name }))]} />
      {(setup?.schools.length ?? 0) > 1 ? <Pick label={tr("w11.451")} value={f.school} onChange={(v) => setF({ ...f, school: v })} options={[{ value: "", label: tr("w11.452") }, ...setup!.schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
      <DateField label={tr("w11.484")} value={f.from} onChange={(v) => setF({ ...f, from: v })} />
      <DateField label={tr("w11.485")} value={f.to} onChange={(v) => setF({ ...f, to: v })} />
      <ExportBar show={canExport} title={tr("w11.780")} head={[tr("w11.419"), tr("w11.488"), tr("w11.451"), tr("w11.417"), tr("w11.484"), tr("w11.485"), tr("w11.781"), tr("w11.782"), tr("w11.223"), tr("w11.783"), tr("w11.784")]}
        rows={rows.map((r) => [r.employee, r.employee_no, r.school ?? "", r.type, r.start_date, r.end_date, r.actual_end ?? "", Number(r.days), LV_STATUS[r.status] ?? r.status, r.manager_by ?? "", r.hr_by ?? ""])}
        notes={[f.status ? LV_STATUS[f.status] ?? "" : "", f.from ? tr("w11.495", { from: f.from }) : "", f.to ? tr("w11.496", { to: f.to }) : "", f.q ? tr("w11.785", { q: f.q }) : ""].filter(Boolean)} />
      <StaffList loading={q.loading} error={!!q.error} rows={rows} emptyTitle={tr("w11.786")} onRetry={q.reload} render={(r) => leaveRowCard(r, () => setOpen(r.id))} />
      {open ? <LeaveSheet id={open} onClose={() => setOpen(null)} onDone={q.reload} /> : null}
    </>
  );
};

const Balances: React.FC<{ org: string; k: LeaveCaps; setup: LeaveSetup | null }> = ({ org, k, setup }) => {
  const year = new Date().getFullYear();
  const [f, setF] = useState({ year: String(year), type: "", school: "", q: "" });
  const [g, setG] = useState({ type: "", school: "" });
  const [adj, setAdj] = useState<BalRow | null>(null);
  const [a, setA] = useState({ days: "", reason: "" });
  const q = useLoad(() => (k.caps.view ? leaveBalances(org, f) : Promise.resolve([] as BalRow[])), [org, f.year, f.type, f.school, f.q]);
  const { busy, run, node } = useRunner();
  const types = (setup?.types ?? []).filter((t) => t.is_active);
  const schools = setup?.schools ?? [];
  const days = Number(latin(a.days));
  return (
    <>
      {node}
      {k.caps.balances ? (
        <Block title={tr("w11.787")} desc={tr("w11.788")}>
          <Pick label={tr("w11.417")} value={g.type} onChange={(v) => setG({ ...g, type: v })} options={types.map((t) => ({ value: t.id, label: t.name }))} placeholder={tr("w11.528")} />
          {schools.length > 1 ? <Pick label={tr("w11.451")} value={g.school} onChange={(v) => setG({ ...g, school: v })} options={[{ value: "", label: tr("w11.789") }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
          <Hint>{tr("w11.790", { p0: LTR(f.year) })}</Hint>
          <StaffBtn title={tr("w11.791")} disabled={busy || !g.type} onPress={() => run(async () => { const r = await leaveGrant(org, g.type, Number(f.year), g.school || null); return r; }, tr("w11.792"), q.reload)} />
        </Block>
      ) : null}
      {k.caps.view ? (
        <>
          <Pick label={tr("w11.110")} value={f.year} onChange={(v) => setF({ ...f, year: v })} options={[year - 1, year, year + 1].map((y) => ({ value: String(y), label: String(y) }))} />
          <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder={tr("w11.450")} label={tr("w11.412")} />
          <Pick label={tr("w11.417")} value={f.type} onChange={(v) => setF({ ...f, type: v })} options={[{ value: "", label: tr("w11.779") }, ...types.map((t) => ({ value: t.id, label: t.name }))]} />
          <ExportBar show={k.caps.export} title={tr("w11.793", { year: f.year })} head={[tr("w11.419"), tr("w11.488"), tr("w11.451"), tr("w11.417"), tr("w11.110"), tr("w11.794"), tr("w11.795"), tr("w11.796"), tr("w11.797"), tr("w11.798"), tr("w11.799")]}
            rows={(q.data ?? []).map((r) => [r.employee, r.employee_no, r.school ?? "", r.type, r.year, Number(r.opening ?? 0), Number(r.granted), Number(r.adjusted), Number(r.taken), Number(r.pending), Number(r.balance)])}
            notes={f.q ? [tr("w11.785", { q: f.q })] : []} />
          <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.800")} onRetry={q.reload} render={(r) => (
            <StaffRow key={r.employee_id + r.type_id} icon={CalendarCheck} title={tr("w11.801", { employee: r.employee, p1: LTR(Number(r.balance)) })}
              lines={[`${r.type} · ${r.school ?? ""}`, tr("w11.802", { p0: Number(r.opening ?? 0) ? tr("w11.803", { p0: LTR(Number(r.opening)) }) : "", p1: LTR(Number(r.granted)), p2: LTR(Number(r.adjusted)), p3: LTR(Number(r.taken)), p4: Number(r.pending) ? tr("w11.804", { p0: daysTxt(r.pending) }) : "" })]}>
              {k.caps.balances ? <StaffActions><StaffBtn title={tr("w11.805")} variant="secondary" onPress={() => { setA({ days: "", reason: "" }); setAdj(r); }} /></StaffActions> : null}
            </StaffRow>
          )} />
        </>
      ) : null}
      <FormSheet open={!!adj} title={adj ? tr("w11.806", { employee: adj.employee, type: adj.type }) : ""} desc={tr("w11.807")} onClose={() => setAdj(null)} busy={busy} canSubmit={Number.isFinite(days) && days !== 0 && !!a.reason.trim()}
        onSubmit={async () => { if (adj && (await run(() => leaveAdjust(adj.employee_id, adj.type_id, Number(f.year), days, a.reason), tr("w11.808"), q.reload))) setAdj(null); }}>
        <TextField label={tr("w11.809")} value={a.days} onChangeText={(v) => setA({ ...a, days: v })} keyboardType="numbers-and-punctuation" />
        <TextField label={tr("w11.810")} value={a.reason} onChangeText={(v) => setA({ ...a, reason: v })} />
      </FormSheet>
    </>
  );
};

const PolicySheet: React.FC<{ open: boolean; schools: { id: string; name: string }[]; busy: boolean; onClose: () => void; onSave: (p: Record<string, unknown>) => void }> = ({ open, schools, busy, onClose, onSave }) => {
  const [p, setP] = useState({ school_id: "", effective_from: "", uses_balance: "", annual_days: "", count_mode: "", max_days: "", allow_negative: false });
  return (
    <FormSheet open={open} title={tr("w11.811")} desc={tr("w11.812")} onClose={onClose} busy={busy}
      onSubmit={() => onSave({ ...p, uses_balance: p.uses_balance === "" ? null : p.uses_balance === "yes" })}>
      <Pick label={tr("w11.813")} value={p.school_id} onChange={(v) => setP({ ...p, school_id: v })} options={[{ value: "", label: tr("w11.550") }, ...schools.map((s) => ({ value: s.id, label: tr("w11.814", { name: s.name }) }))]} />
      <DateField label={tr("w11.647")} value={p.effective_from} onChange={(v) => setP({ ...p, effective_from: v })} />
      <Pick label={tr("w11.815")} value={p.uses_balance} onChange={(v) => setP({ ...p, uses_balance: v })} placeholder={tr("w11.528")} options={[{ value: "yes", label: tr("w11.816") }, { value: "no", label: tr("w11.817") }]} />
      {p.uses_balance === "yes" ? <TextField label={tr("w11.818")} value={p.annual_days} onChangeText={(v) => setP({ ...p, annual_days: v })} keyboardType="decimal-pad" /> : null}
      <Pick label={tr("w11.819")} value={p.count_mode} onChange={(v) => setP({ ...p, count_mode: v })} placeholder={tr("w11.528")} options={[{ value: "work", label: tr("w11.820") }, { value: "calendar", label: tr("w11.821") }]} />
      <TextField label={tr("w11.822")} value={p.max_days} onChangeText={(v) => setP({ ...p, max_days: v })} keyboardType="decimal-pad" />
      {p.uses_balance === "yes" ? <Toggle label={tr("w11.823")} value={p.allow_negative} onChange={(v) => setP({ ...p, allow_negative: v })} /> : null}
    </FormSheet>
  );
};

const Settings: React.FC<{ org: string; setup: LeaveSetup; reload: () => void }> = ({ org, setup: d, reload }) => {
  const [wd, setWd] = useState<number[] | null>(null);
  const [newType, setNewType] = useState("");
  const [polFor, setPolFor] = useState<LeaveType | null>(null);
  const { busy, run, node } = useRunner();
  const cur = wd ?? d.work_days ?? [];
  const today = riyadhToday();
  const isLive = (p: LeavePolicy) => p.effective_from <= today && (!p.effective_to || p.effective_to >= today);
  return (
    <>
      {node}
      {!d.can_edit ? <ReadOnlyNote>{tr("w11.824")}</ReadOnlyNote> : null}
      <Block title={tr("w11.513")} desc={tr("w11.825")}>
        {d.work_days == null && !wd ? <Hint tone="warn">{tr("w11.826")}</Hint> : null}
        {WEEKDAYS.map((n, i) => <Toggle key={i} label={n} value={cur.includes(i)} disabled={!d.can_edit} onChange={(on) => setWd(on ? [...cur, i].sort() : cur.filter((x) => x !== i))} />)}
        {d.can_edit && wd ? <StaffBtn title={tr("w11.827")} disabled={busy} onPress={() => run(() => leaveWorkdaysSave(org, wd), tr("w11.828"), () => { setWd(null); reload(); })} /> : null}
      </Block>
      <Block title={tr("w11.829")} desc={tr("w11.830")}>
        {d.can_edit ? (
          <>
            <TextField label={tr("w11.831")} placeholder={tr("w11.832")} value={newType} onChangeText={setNewType} />
            <StaffBtn title={tr("w11.833")} disabled={busy || !newType.trim()} onPress={() => run(() => leaveTypeSave(org, null, newType, true), tr("w11.834"), () => { setNewType(""); reload(); })} />
          </>
        ) : null}
        {d.types.length === 0 ? <Hint>{tr("w11.835")}</Hint> : d.types.map((t) => (
          <StaffRow key={t.id} icon={CalendarCheck} title={t.name} chips={t.is_active ? [] : [{ label: tr("w11.567") }]}
            lines={[!t.policies.some(isLive) && tr("w11.836"), ...t.policies.map((p) => tr("w11.837", { p0: p.school ?? tr("w11.550"), version: p.version, p2: LTR(p.effective_from), p3: p.effective_to ? tr("w11.168", { p0: LTR(p.effective_to) }) : tr("w11.838"), p4: policyTxt(p), p5: p.created_by ? ` · ${p.created_by}` : "" }))]}>
            {d.can_edit ? <StaffActions><StaffBtn title={tr("w11.811")} variant="secondary" onPress={() => setPolFor(t)} /><StaffBtn title={t.is_active ? tr("w11.522") : tr("w11.523")} variant="ghost" disabled={busy} onPress={() => run(() => leaveTypeSave(org, t.id, t.name, !t.is_active), tr("w11.834"), reload)} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      <PolicySheet open={!!polFor} schools={d.schools} busy={busy} onClose={() => setPolFor(null)} onSave={async (p) => { if (polFor && (await run(() => leavePolicySave(org, polFor.id, p), tr("w11.839"), reload))) setPolFor(null); }} />
    </>
  );
};

const Workspace: React.FC<{ org: string; k: LeaveCaps }> = ({ org, k }) => {
  const [tab, setTab] = useState<"requests" | "permissions" | "balances" | "settings">(k.caps.view ? "requests" : k.caps.balances ? "balances" : "settings");
  const setup = useLoad(() => leaveSetup(org), [org]);
  const tabs = ([["requests", tr("w11.840"), k.caps.view], ["permissions", tr("w11.841"), k.caps.view], ["balances", tr("w11.842"), k.caps.view || k.caps.balances], ["settings", tr("w11.843"), true]] as const).filter((t) => t[2]).map((t) => ({ key: t[0], label: t[1] }));
  return (
    <>
      <Tabs items={tabs} value={tab} onChange={setTab} label={tr("w11.844")} />
      {tab === "requests" && k.caps.view ? <Requests org={org} setup={setup.data} canExport={k.caps.export} /> : null}
      {tab === "permissions" && k.caps.view ? <PermQueue org={org} /> : null}
      {tab === "balances" ? <Balances org={org} k={k} setup={setup.data} /> : null}
      {tab === "settings" ? (setup.data ? <Settings org={org} setup={setup.data} reload={setup.reload} /> : <Hint>{setup.error ? tr("w11.337") : tr("w11.68")}</Hint>) : null}
    </>
  );
};

export const HrLeave: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<LeaveCaps> title={tr("w11.845")} subtitle={tr("w11.846")} onBack={onBack} load={leaveCaps} locked={(c) => !c.enabled} allowed={(c) => Object.values(c.caps).some(Boolean)}>
    {(k, _r, org) => <Workspace org={org} k={k} />}
  </HrPage>
);
