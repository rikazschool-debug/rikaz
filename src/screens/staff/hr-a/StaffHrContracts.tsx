/**
 * العقود (HR).
 * مصدر الويب: hr_.contracts.tsx + components/hr/contracts-shared.ts + version-card.tsx
 * مفاتيح الصلاحية: hr_contracts.view | draft | approve | comp_view | comp_edit | export (+ templates_admin) من hr_contract_caps.
 */
import React, { useEffect, useState } from "react";
import { FileText } from "../../../lib/icons";
import { SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { contractApprover, contractCaps, contractEnd, contractGet, contractIssue, contractList, contractPaperAck, contractSave, contractTemplateSave, contractTemplates, contractWithdraw, hrEmployees, hrSettings, hrSettingsAlerts, hrSettingsSave, type CCaps, type CDetail, type CompLine, type CRow, type CVersion } from "../../../api/staff-hr-a";
import { EventLog, FormCard, HrGate, Hint, Line, PickField, SaveCancel, Tiles, Toggle, ViewOnly, ltr, ridayh, stamp, ShareText } from "./kit";
import { t as tr } from "../../../i18n";

export const C_STATUS: Record<string, string> = { get draft() { return tr("wp9.186"); }, get pending() { return tr("wp9.187"); }, get active() { return tr("wp9.188"); }, get terminated() { return tr("wp9.189"); }, get cancelled() { return tr("wp9.190"); } };
const V_STATUS: Record<string, string> = { get draft() { return tr("wp9.186"); }, get issued() { return tr("wp9.191"); }, get accepted() { return tr("wp9.192"); }, get superseded() { return tr("wp9.193"); }, get rejected() { return tr("wp9.194"); }, get withdrawn() { return tr("wp9.195"); } };
const KIND: Record<string, string> = { get fixed() { return tr("wp9.196"); }, get open() { return tr("wp9.197"); }, get part_time() { return tr("wp9.198"); }, get temporary() { return tr("wp9.199"); } };
const COMP_KIND: Record<string, string> = { get basic() { return tr("wp9.200"); }, get allowance() { return tr("wp9.201"); }, get benefit() { return tr("wp9.202"); } };
const PERIOD: Record<string, string> = { get monthly() { return tr("wp9.203"); }, get annual() { return tr("wp9.204"); }, get one_time() { return tr("wp9.205"); } };
const EVENT: Record<string, string> = { get create() { return tr("wp9.206"); }, get renewal() { return tr("wp9.207"); }, get edit_draft() { return tr("wp9.208"); }, get redraft() { return tr("wp9.209"); }, get amend_draft() { return tr("wp9.210"); }, get issue() { return tr("wp9.211"); }, get withdraw() { return tr("wp9.212"); }, get "ack:accept"() { return tr("wp9.213"); }, get "ack:reject"() { return tr("wp9.214"); }, get "ack:accept:paper"() { return tr("wp9.215"); }, get "ack:reject:paper"() { return tr("wp9.216"); }, get cancel() { return tr("wp9.217"); }, get terminate() { return tr("wp9.218"); } };
const money = (l: { amount: string | number; currency: string }) => `${Number(l.amount).toLocaleString("ar-SA-u-nu-latn", { maximumFractionDigits: 2 })} ${l.currency}`;
const opts = (m: Record<string, string>, all?: string) => [...(all ? [{ value: "", label: all }] : []), ...Object.entries(m).map(([value, label]) => ({ value, label }))];

type Mode = { t: "list" } | { t: "tpl" } | { t: "new" } | { t: "renew"; id: string } | { t: "edit"; id: string } | { t: "one"; id: string };

export const StaffHrContracts: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const caps = useLoad(() => contractCaps(org), [org]);
  const [mode, setMode] = useState<Mode>({ t: "list" });
  const k = caps.data;
  const can = (a: keyof CCaps["caps"]) => hrCan(k?.caps[a], perms, "hr_contracts", a);
  const kk: CCaps | null = k ? { ...k, caps: Object.fromEntries(Object.keys(k.caps).map((a) => [a, can(a as keyof CCaps["caps"])])) as CCaps["caps"] } : null;
  const title = mode.t === "tpl" ? tr("wp9.219") : mode.t === "new" ? tr("wp9.220") : mode.t === "renew" ? tr("wp9.221") : mode.t === "edit" ? tr("wp9.222") : mode.t === "one" ? tr("wp9.223") : tr("wp9.224");
  const home = () => setMode({ t: "list" });
  return (
    <SSubPage title={title} subtitle={mode.t === "list" ? tr("wp9.225") : undefined} onBack={mode.t === "list" ? onBack : home} refreshing={caps.loading} onRefresh={caps.reload}>
      <HrGate loading={caps.loading && !k} missing={!caps.loading && !k} error={caps.error} onRetry={caps.reload} locked={!!k && !k.enabled} forbidden={!!kk && !!k?.enabled && !kk.caps.view}>
        {kk ? (
          mode.t === "tpl" ? <Templates org={org} admin={kk.templates_admin} /> :
          mode.t === "new" ? <ContractForm org={org} k={kk} onDone={(id) => setMode({ t: "one", id })} onClose={home} /> :
          mode.t === "renew" ? <ContractForm org={org} k={kk} renewOf={mode.id} onDone={(id) => setMode({ t: "one", id })} onClose={() => setMode({ t: "one", id: mode.id })} /> :
          mode.t === "edit" ? <EditLoader org={org} k={kk} id={mode.id} onClose={() => setMode({ t: "one", id: mode.id })} /> :
          mode.t === "one" ? <Detail id={mode.id} onEdit={() => setMode({ t: "edit", id: mode.id })} onRenew={() => setMode({ t: "renew", id: mode.id })} onOpen={(id) => setMode({ t: "one", id })} /> :
          <Workspace org={org} k={kk} onOpen={(id) => setMode({ t: "one", id })} onNew={() => setMode({ t: "new" })} onTpl={() => setMode({ t: "tpl" })} />
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function statusChips(r: CRow): { label: string; tone?: StaffTone }[] {
  const c: { label: string; tone?: StaffTone }[] = [{ label: r.expired ? (r.renewed ? tr("wp9.226") : tr("wp9.227")) : C_STATUS[r.status] ?? r.status, tone: r.status === "active" && !r.expired ? "mint" : r.status === "pending" || (r.expired && !r.renewed) ? "amber" : "muted" }];
  if (r.renewed && !r.expired) c.push({ label: tr("wp9.228"), tone: "mint" });
  if (r.renewal_gap != null) c.push({ label: tr("wp9.229", { p0: r.renewal_gap }), tone: "amber" });
  if (r.renewal_pending && !r.renewed) c.push({ label: tr("wp9.230"), tone: "blue" });
  if (r.status === "active" && !r.expired && r.days_left !== null && r.days_left <= 60) c.push({ label: tr("wp9.231", { p0: r.days_left }), tone: "amber" });
  if (r.in_force !== null && r.pending_version) c.push({ label: tr("wp9.232"), tone: "blue" });
  if (r.draft_version && r.in_force !== null) c.push({ label: tr("wp9.210"), tone: "blue" });
  return c;
}

function Workspace({ org, k, onOpen, onNew, onTpl }: { org: string; k: CCaps; onOpen: (id: string) => void; onNew: () => void; onTpl: () => void }) {
  const [f, setF] = useState({ q: "", school: "", status: "", kind: "", expiring: "" });
  const [qd, setQd] = useState("");
  useEffect(() => { const t = setTimeout(() => setQd(f.q.trim()), 350); return () => clearTimeout(t); }, [f.q]);
  const set = (key: keyof typeof f, v: string) => setF((x) => ({ ...x, [key]: v }));
  const all = useLoad(() => contractList(org, {}), [org]);
  const list = useLoad(() => contractList(org, { ...f, q: qd }), [org, qd, f.school, f.status, f.kind, f.expiring]);
  const rows = list.data ?? [];
  const a = all.data ?? [];
  const live = (r: CRow) => r.status === "active" && !r.expired;
  const kpi = [
    { key: "active", label: tr("wp9.233"), n: a.filter(live).length, pick: { status: "active", expiring: "" } },
    { key: "e30", label: tr("wp9.234"), n: a.filter((r) => live(r) && r.days_left !== null && r.days_left <= 30).length, pick: { status: "", expiring: "30" }, warn: true },
    { key: "e60", label: tr("wp9.235"), n: a.filter((r) => live(r) && r.days_left !== null && r.days_left <= 60).length, pick: { status: "", expiring: "60" } },
    { key: "exp", label: tr("wp9.236"), n: a.filter((r) => r.expired && !r.renewed).length, pick: { status: "active", expiring: "" }, warn: true },
    { key: "pending", label: tr("wp9.187"), n: a.filter((r) => r.status === "pending" || (r.in_force !== null && r.pending_version)).length, pick: { status: "pending", expiring: "" } },
    { key: "draft", label: tr("wp9.237"), n: a.filter((r) => r.status === "draft" || r.draft_version).length, pick: { status: "draft", expiring: "" } },
  ];
  const showPay = rows.some((r) => r.basic);
  return (
    <>
      {!k.caps.draft && !k.templates_admin ? <ViewOnly /> : null}
      <StaffActions>
        {(k.templates_admin || k.caps.draft) ? <Button title={tr("wp9.238")} variant="secondary" onPress={onTpl} /> : null}
        {k.caps.draft ? <Button title={tr("wp9.220")} onPress={onNew} /> : null}
      </StaffActions>
      {a.length ? (
        <>
          <AlertSettings org={org} />
          <Tiles items={kpi} onPick={(key) => setF((x) => ({ ...x, ...kpi.find((z) => z.key === key)!.pick }))} />
        </>
      ) : null}
      <SSearch value={f.q} onChange={(v) => set("q", v)} placeholder={tr("wp9.239")} label={tr("wp9.240")} />
      <PickField label={tr("wp9.141")} value={f.school} onChange={(v) => set("school", v)} options={[{ value: "", label: tr("wp9.241") }, ...k.schools.map((s) => ({ value: s.id, label: s.name }))]} />
      <SChips label={tr("wp9.242")} value={f.status} onChange={(v) => set("status", v)} items={[{ key: "", label: tr("wp9.243") }, ...Object.entries(C_STATUS).map(([key, label]) => ({ key, label }))]} />
      <SChips label={tr("wp9.244")} value={f.kind} onChange={(v) => set("kind", v)} items={[{ key: "", label: tr("wp9.245") }, ...Object.entries(KIND).map(([key, label]) => ({ key, label }))]} />
      <SChips label={tr("wp9.246")} value={f.expiring} onChange={(v) => set("expiring", v)} items={[{ key: "", label: tr("wp9.247") }, { key: "30", label: tr("wp9.248") }, { key: "60", label: tr("wp9.249") }, { key: "90", label: tr("wp9.250") }]} />
      {k.caps.export ? <ShareText title={tr("wp9.224")} header={[tr("wp9.251"), tr("wp9.252"), tr("wp9.141"), tr("wp9.242"), tr("wp9.253"), tr("wp9.254")]} rows={rows.map((r) => [r.contract_no, r.employee, r.school, C_STATUS[r.status] ?? r.status, r.start_date, r.end_date])} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={tr("wp9.255")} onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={FileText} tone={r.status === "active" && !r.expired ? "mint" : r.status === "pending" ? "amber" : "muted"} title={r.employee} onPress={() => onOpen(r.id)} chips={statusChips(r)}
          lines={[`${r.school} · ${KIND[r.kind] ?? r.kind} · ${ltr(r.contract_no)}`, tr("wp9.256", { p0: ltr(r.start_date), p1: r.end_date ? ltr(r.end_date) : tr("wp9.287") }), showPay && r.basic ? tr("wp9.257", { p0: money(r.basic), p1: PERIOD[r.basic.period] ?? "" }) : null]} />
      )} />
    </>
  );
}

function AlertSettings({ org }: { org: string }) {
  const q = useLoad(() => hrSettings(org), [org]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<{ days: string; emp: boolean } | null>(null);
  const [log, setLog] = useState(false);
  const s = q.data;
  if (!s) return null;
  const days = s.contract_alert_days.join(tr("wp9.144"));
  const decide = async () => {
    if (s.active) { const r = await ask.askText({ title: tr("wp9.258"), label: tr("wp9.259"), confirm: tr("wp9.260") }); if (r) await run(() => hrSettingsAlerts(org, false, r), tr("wp9.261"), q.reload); }
    else if (await ask.confirm(tr("wp9.262", { p0: days }))) await run(() => hrSettingsAlerts(org, true, null), tr("wp9.261"), q.reload);
  };
  const save = () => {
    if (!edit) return;
    const d = edit.days.split(/[,،\s]+/).filter(Boolean).map(Number);
    if (d.some((x) => !Number.isInteger(x))) return void run(() => Promise.reject(new Error(tr("wp9.263"))), "");
    void run(() => hrSettingsSave(org, d, edit.emp), tr("wp9.264"), () => { setEdit(null); q.reload(); });
  };
  return (
    <FormCard title={s.active ? tr("wp9.265") : tr("wp9.266")}>
      {node}{ask.node}
      {s.decided_at ? <Hint>{s.source === "migrated" ? tr("wp9.267") : tr("wp9.268")}{s.decided_by ?? "—"} · {ltr(stamp(s.decided_at))}{s.decision_reason ? ` · ${s.decision_reason}` : ""}</Hint> : null}
      {s.auto_runs?.length ? <Hint>{tr("wp9.1109")} {s.auto_runs.map((r) => tr("wp9.269", { p0: r.job.includes("doc") ? tr("wp9.1207") : tr("wp9.224"), p1: ridayh(r.at), p2: r.status === "succeeded" ? tr("wp9.1208") : tr("wp9.1209") })).join(" · ")}</Hint> : null}
      {edit ? (
        <>
          <TextField label={tr("wp9.270")} value={edit.days} onChangeText={(x) => setEdit({ ...edit, days: x })} ltr />
          <Toggle label={tr("wp9.271")} value={edit.emp} onChange={(v) => setEdit({ ...edit, emp: v })} />
          <StaffActions><SaveCancel onSave={save} onCancel={() => setEdit(null)} busy={busy} /></StaffActions>
        </>
      ) : (
        <>
          <Hint>{tr("wp9.1110", { p0: days })}{s.notify_employee ? tr("wp9.272") : tr("wp9.273")}{tr("wp9.1112")}</Hint>
          {!s.reviewed ? <Hint tone="warn">{tr("wp9.1113")}</Hint> : <Hint>{tr("wp9.1114", { p0: s.updated_by ?? "—" })} {ltr(stamp(s.updated_at))}</Hint>}
          <Hint>{tr("wp9.1115", { p0: ltr(s.job_time) })}</Hint>
          {log ? s.history.map((h, i) => <Hint key={i}>{ltr(stamp(h.at))} · {h.by ?? "—"} · {h.action === "contract_alerts_on" ? tr("wp9.274") : h.action === "contract_alerts_off" ? tr("wp9.260") : tr("wp9.275")}{h.reason ? ` — ${h.reason}` : ""}</Hint>) : null}
          <StaffActions>
            {s.can_edit ? <Button title={s.active ? tr("wp9.276") : tr("wp9.277")} variant={s.active ? "secondary" : "primary"} disabled={busy || (!s.active && !s.reviewed)} onPress={decide} /> : null}
            {s.can_edit ? <Button title={s.reviewed ? tr("wp9.278") : tr("wp9.279")} variant="secondary" onPress={() => setEdit({ days: s.contract_alert_days.join(", "), emp: s.notify_employee })} /> : null}
            {s.history.length ? <Button title={log ? tr("wp9.280") : tr("wp9.281")} variant="ghost" onPress={() => setLog(!log)} /> : null}
          </StaffActions>
        </>
      )}
    </FormCard>
  );
}

function VersionCard({ v, current }: { v: CVersion; current: boolean }) {
  const x = v.data;
  return (
    <FormCard title={tr("wp9.282", { p0: v.version, p1: current ? tr("wp9.1210") : "", p2: V_STATUS[v.status] ?? v.status })}>
      <Line k={tr("wp9.283")} v={ltr(v.effective_from)} />
      <Line k={tr("wp9.244")} v={KIND[x.kind]} />
      <Line k={tr("wp9.284")} v={x.job_title} />
      <Line k={tr("wp9.285")} v={ltr(x.start_date)} />
      <Line k={tr("wp9.286")} v={x.end_date ? ltr(x.end_date) : tr("wp9.287")} />
      <Line k={tr("wp9.288")} v={x.probation_days ? tr("wp9.289", { p0: x.probation_days }) : null} />
      <Line k={tr("wp9.290")} v={x.template_name ? tr("wp9.291", { p0: x.template_name ?? "", p1: x.template_version ?? "" }) : null} />
      {x.probation_terms ? <Line k={tr("wp9.292")} v={x.probation_terms} /> : null}
      {x.terms ? <Line k={tr("wp9.293")} v={x.terms} /> : null}
      {x.body ? <Line k={tr("wp9.294")} v={x.body} /> : null}
      {v.comp_hidden ? <Hint>{tr("wp9.1117")}</Hint> : !(x.comp ?? []).length ? <Hint>{tr("wp9.1118")}</Hint> : (x.comp ?? []).map((l, i) => <Line key={i} k={`${COMP_KIND[l.kind]} · ${PERIOD[l.period]}`} v={`${l.label}: ${ltr(money(l))}`} />)}
      <Hint>{[v.created_by && tr("wp9.295", { p0: v.created_by }), v.issued_by && tr("wp9.296", { p0: v.issued_by }), v.ack_at && tr("wp9.297", { p0: v.status === "rejected" ? tr("wp9.1211") : tr("wp9.1212"), p1: v.ack_source === "paper" ? tr("wp9.1213") + (v.ack_by ?? "") : tr("wp9.1214") }), v.reason && tr("wp9.298", { p0: v.reason }), v.ack_reason && tr("wp9.299", { p0: v.ack_reason })].filter(Boolean).join(" · ")}</Hint>
      <Hint>{tr("wp9.1119")}</Hint>
    </FormCard>
  );
}

function Detail({ id, onEdit, onRenew, onOpen }: { id: string; onEdit: () => void; onRenew: () => void; onOpen: (id: string) => void }) {
  const d = useLoad(() => contractGet(id), [id]);
  const ap = useLoad(() => contractApprover(id).catch(() => null), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [endDate, setEndDate] = useState<string | null>(null);
  if (d.loading && !d.data) return <DataState loading />;
  if (d.error || !d.data) return <DataState error onRetry={d.reload} />;
  const { contract: c, versions: vs } = d.data;
  const can = d.data.can ?? { draft: false, approve: false, comp_view: false, comp_edit: false };
  const draft = vs.find((v) => v.status === "draft");
  const issued = vs.find((v) => v.status === "issued");
  const go = (fn: () => Promise<unknown>) => run(fn, tr("wp9.300"), d.reload);
  const issue = async (v: CVersion) => {
    const pay = v.comp_hidden ? "" : tr("wp9.301", { p0: (v.data.comp ?? []).map((l) => `${l.label} ${money(l)} ${PERIOD[l.period]}`).join(tr("wp9.144")) || tr("wp9.1215") });
    const msg = tr("wp9.302", { p0: v.version, p1: c.contract_no ?? "", p2: c.employee ?? "", p3: KIND[v.data.kind] ?? "", p4: v.data.start_date, p5: v.data.end_date ?? tr("wp9.287"), p6: v.version > 1 ? tr("wp9.1216", { p0: v.effective_from }) : "", p7: pay });
    if (await ask.confirm(tr("wp9.211"), msg, tr("wp9.211"))) await go(() => contractIssue(id, v.version));
  };
  const withdraw = async (v: CVersion) => { const r = await ask.askText({ title: tr("wp9.303", { p0: v.version }), label: tr("wp9.259"), confirm: tr("wp9.304") }); if (r) await go(() => contractWithdraw(id, v.version, r)); };
  const paper = async (v: CVersion, decision: "accept" | "reject") => {
    const r = await ask.askText({ title: decision === "accept" ? tr("wp9.305") : tr("wp9.306"), label: tr("wp9.307"), confirm: tr("wp9.308") });
    if (r) await go(() => contractPaperAck(id, v.version, decision, r));
  };
  const end = async (action: "cancel" | "terminate", date: string | null) => {
    const r = await ask.askText({ title: action === "cancel" ? tr("wp9.309") : tr("wp9.310"), label: tr("wp9.259"), confirm: action === "cancel" ? tr("wp9.311") : tr("wp9.312") });
    if (r) { setEndDate(null); await go(() => contractEnd(id, action, date, r)); }
  };
  return (
    <>
      {node}{ask.node}
      <StaffRow icon={FileText} tone="mint" title={tr("wp9.313", { p0: ltr(c.contract_no), p1: c.employee ?? "" })} chips={[{ label: C_STATUS[c.status] ?? c.status }]}
        lines={[tr("wp9.314", { p0: ltr(c.employee_no), p1: c.school, p2: c.in_force ? tr("wp9.1217", { p0: c.in_force }) : "", p3: c.parent_no ? tr("wp9.1218", { p0: ltr(c.parent_no) }) : "", p4: c.has_login === false ? tr("wp9.1219") : "" }), c.ended_on ? tr("wp9.315", { p0: c.status === "cancelled" ? tr("wp9.646") : tr("wp9.1220"), p1: ltr(c.ended_on), p2: c.end_reason ?? "" }) : null]} />
      {endDate !== null ? (
        <FormCard title={tr("wp9.312")} actions={<SaveCancel onSave={() => end("terminate", endDate)} onCancel={() => setEndDate(null)} saveLabel={tr("wp9.316")} disabled={!endDate} />}>
          <DateField label={tr("wp9.317")} value={endDate} onChange={setEndDate} />
        </FormCard>
      ) : (
        <StaffActions>
          {can.draft && !["terminated", "cancelled"].includes(c.status) && !issued ? <Button title={draft ? tr("wp9.318") : c.in_force ? tr("wp9.319") : tr("wp9.320")} variant="secondary" disabled={busy} onPress={onEdit} /> : null}
          {can.approve && draft && !ap.data?.me_blocked ? <Button title={tr("wp9.321", { p0: draft.version })} disabled={busy} onPress={() => issue(draft)} /> : null}
          {can.approve && draft ? <Button title={tr("wp9.322")} variant="ghost" disabled={busy} onPress={() => withdraw(draft)} /> : null}
          {can.approve && issued ? <Button title={tr("wp9.323", { p0: issued.version })} variant="secondary" disabled={busy} onPress={() => withdraw(issued)} /> : null}
          {can.approve && issued && c.has_login === false ? <><Button title={tr("wp9.324")} disabled={busy} onPress={() => paper(issued, "accept")} /><Button title={tr("wp9.325")} variant="secondary" disabled={busy} onPress={() => paper(issued, "reject")} /></> : null}
          {can.draft && c.status === "active" ? <Button title={tr("wp9.326")} variant="secondary" disabled={busy} onPress={onRenew} /> : null}
          {can.approve && c.in_force === null && c.status !== "cancelled" ? <Button title={tr("wp9.311")} variant="ghost" disabled={busy} onPress={() => end("cancel", null)} /> : null}
          {can.approve && c.status === "active" ? <Button title={tr("wp9.312")} variant="ghost" disabled={busy} onPress={() => setEndDate("")} /> : null}
        </StaffActions>
      )}
      {draft && ap.data?.draft && ap.data.other_approver === false ? <Hint tone="warn">{tr("wp9.1120")}</Hint> : null}
      {draft && ap.data?.me_blocked && ap.data.other_approver ? <Hint>{tr("wp9.1121")}</Hint> : null}
      {issued && c.has_login ? <Hint tone="warn">{tr("wp9.1122", { p0: issued.version })}</Hint> : null}
      <SSection title={tr("wp9.327")} />
      {!can.comp_view ? <Hint>{tr("wp9.1124")}</Hint> : null}
      {vs.map((v) => <VersionCard key={v.id} v={v} current={v.version === c.in_force} />)}
      {d.data.renewals?.length ? <StaffActions>{d.data.renewals.map((r) => <Button key={r.id} title={tr("wp9.328", { p0: r.contract_no, p1: C_STATUS[r.status] })} variant="ghost" onPress={() => onOpen(r.id)} />)}</StaffActions> : null}
      <EventLog rows={(d.data.events ?? []).map((e) => ({ at: e.at, label: EVENT[e.action] ?? e.action, by: e.by, reason: e.reason }))} />
    </>
  );
}

type Form = { employee_id: string; school_id: string; kind: string; job_title: string; start_date: string; end_date: string; probation_days: string; probation_terms: string; terms: string; notes: string; template_id: string; effective_from: string; comp: CompLine[]; reason: string; updated_at?: string; parent_id?: string };
const BLANK: Form = { employee_id: "", school_id: "", kind: "fixed", job_title: "", start_date: "", end_date: "", probation_days: "", probation_terms: "", terms: "", notes: "", template_id: "", effective_from: "", comp: [], reason: "" };

function EditLoader({ org, k, id, onClose }: { org: string; k: CCaps; id: string; onClose: () => void }) {
  const d = useLoad(() => contractGet(id), [id]);
  if (d.loading && !d.data) return <DataState loading />;
  if (d.error || !d.data) return <DataState error onRetry={d.reload} />;
  const c = d.data.contract, vs = d.data.versions;
  const base = vs.find((v) => v.status === "draft") ?? vs.find((v) => v.version === c.in_force) ?? vs[0]!;
  const x = base.data;
  const init: Form = { ...BLANK, employee_id: c.employee_id!, school_id: c.school_id!, kind: x.kind, job_title: x.job_title ?? "", start_date: x.start_date, end_date: x.end_date ?? "", probation_days: x.probation_days?.toString() ?? "", probation_terms: x.probation_terms ?? "", terms: x.terms ?? "", notes: x.notes ?? "", template_id: x.template_id ?? "", comp: x.comp ?? [], effective_from: base.status === "draft" ? base.effective_from : "", ...(base.status === "draft" ? { updated_at: base.updated_at } : {}) };
  return <ContractForm org={org} k={k} editId={id} amend={c.in_force !== null} compHidden={base.comp_hidden} init={init} employeeLabel={`${c.employee} — ${c.school}`} onClose={onClose} onDone={onClose} />;
}

function ContractForm({ org, k, renewOf, editId, amend, compHidden, init, employeeLabel, onClose, onDone }: { org: string; k: CCaps; renewOf?: string; editId?: string; amend?: boolean; compHidden?: boolean; init?: Form; employeeLabel?: string; onClose: () => void; onDone: (id: string) => void }) {
  const renew = useLoad(() => (renewOf ? contractGet(renewOf) : Promise.resolve(null)), [renewOf]);
  const emps = useLoad(() => (editId ? Promise.resolve([]) : hrEmployees(org, null, null, "active")), [org, editId]);
  const tpls = useLoad(() => contractTemplates(org), [org]);
  const [f, setF] = useState<Form>(init ?? BLANK);
  const [seeded, setSeeded] = useState(false);
  const { busy, run, node } = useRunner();
  useEffect(() => {
    if (renewOf && renew.data && !seeded) {
      const c = renew.data.contract, cur = renew.data.versions.find((v) => v.version === c.in_force) ?? renew.data.versions[0]!;
      const next = c.end_date ? new Date(new Date(c.end_date).getTime() + 86400000).toISOString().slice(0, 10) : "";
      setF({ ...BLANK, employee_id: c.employee_id!, school_id: c.school_id!, kind: cur.data.kind, job_title: cur.data.job_title ?? "", start_date: next, terms: cur.data.terms ?? "", template_id: cur.data.template_id ?? "", comp: cur.data.comp ?? [], parent_id: c.id });
      setSeeded(true);
    }
  }, [renewOf, renew.data, seeded]);
  const set = <K extends keyof Form>(key: K, v: Form[K]) => setF((x) => ({ ...x, [key]: v }));
  const emp = emps.data?.find((e) => e.id === f.employee_id);
  const empSchools = (emp?.assignments ?? []).filter((a) => k.schools.some((s) => s.id === a.school_id && s.draft));
  const compEdit = k.caps.comp_edit && !compHidden;
  const fixed = f.kind === "fixed" || f.kind === "temporary";
  const line = (i: number, patch: Partial<CompLine>) => set("comp", f.comp.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const ready = !!f.employee_id && !!f.school_id && !!f.start_date && (!fixed || !!f.end_date) && (!amend || !!f.effective_from) && (!amend || !!f.updated_at || !!f.reason.trim());
  const save = async () => {
    const p: Record<string, unknown> = { ...f };
    delete p["reason"];
    if (!compEdit) delete p["comp"];
    let id = "";
    const ok = await run(async () => { id = await contractSave(org, editId ?? null, p, f.reason || null); }, editId ? tr("wp9.329") : tr("wp9.330"));
    if (ok) onDone(id || editId || "");
  };
  return (
    <>
      {node}
      {amend ? <Hint>{tr("wp9.1125")}</Hint> : null}
      <FormCard title={editId ? (amend ? tr("wp9.331") : tr("wp9.332")) : renewOf ? tr("wp9.221") : tr("wp9.220")} actions={<SaveCancel onSave={save} onCancel={onClose} busy={busy} saveLabel={busy ? tr("wp9.182") : tr("wp9.333")} disabled={!ready} />}>
        {editId || renewOf ? <Line k={tr("wp9.252")} v={employeeLabel ?? renew.data?.contract.employee} /> : (
          <>
            {emps.error ? <Hint tone="danger">{tr("wp9.1126")}</Hint> : (
              <PickField label={tr("wp9.252")} value={f.employee_id} placeholder={tr("wp9.334")} options={(emps.data ?? []).map((e) => ({ value: e.id, label: `${e.full_name} — ${e.employee_no}` }))} onChange={(v) => {
                const em = emps.data?.find((x) => x.id === v);
                const a = (em?.assignments ?? []).find((x) => k.schools.some((s) => s.id === x.school_id && s.draft));
                setF((x) => ({ ...x, employee_id: v, school_id: a?.school_id ?? "", job_title: x.job_title || a?.job_title || em?.job_title || "" }));
              }} />
            )}
            <PickField label={tr("wp9.335")} value={f.school_id} placeholder={tr("wp9.334")} options={empSchools.map((a) => ({ value: a.school_id, label: a.school }))} onChange={(v) => set("school_id", v)} />
            {emp && !empSchools.length ? <Hint tone="danger">{tr("wp9.1127")}</Hint> : null}
          </>
        )}
        <PickField label={tr("wp9.336")} value={f.kind} options={opts(KIND)} onChange={(v) => set("kind", v)} />
        <TextField label={tr("wp9.284")} value={f.job_title} onChangeText={(v) => set("job_title", v)} />
        <DateField label={tr("wp9.337")} value={f.start_date} onChange={(v) => set("start_date", v)} />
        <DateField label={tr("wp9.338", { p0: fixed ? "" : tr("wp9.1221") })} value={f.end_date} onChange={(v) => set("end_date", v)} />
        {amend ? <DateField label={tr("wp9.339")} value={f.effective_from} onChange={(v) => set("effective_from", v)} /> : null}
        <TextField label={tr("wp9.340")} value={f.probation_days} onChangeText={(v) => set("probation_days", v.replace(/\D/g, ""))} keyboardType="number-pad" ltr />
        <TextField label={tr("wp9.292")} value={f.probation_terms} onChangeText={(v) => set("probation_terms", v)} />
        <PickField label={tr("wp9.341")} value={f.template_id} onChange={(v) => set("template_id", v)} options={[{ value: "", label: tr("wp9.342") }, ...(tpls.data ?? []).filter((t) => t.is_active || t.id === f.template_id).map((t) => ({ value: t.id, label: tr("wp9.291", { p0: t.name, p1: t.version }) }))]} />
        <Hint>{tr("wp9.1128")}</Hint>
        <TextField label={tr("wp9.293")} value={f.terms} onChangeText={(v) => set("terms", v)} multiline inputStyle={{ minHeight: 90 }} />
        <TextField label={tr("wp9.343")} value={f.notes} onChangeText={(v) => set("notes", v)} />
        <Hint>{tr("wp9.1129")}</Hint>
        {!compEdit ? <Hint>{compHidden || !k.caps.comp_view ? tr("wp9.344") : tr("wp9.345")}</Hint> : (
          <>
            {!f.comp.length ? <Hint>{tr("wp9.1130")}</Hint> : null}
            {f.comp.map((l, i) => (
              <FormCard key={i} title={tr("wp9.346", { p0: i + 1 })} actions={<Button title={tr("wp9.347")} variant="ghost" onPress={() => set("comp", f.comp.filter((_, j) => j !== i))} />}>
                <PickField label={tr("wp9.348")} value={l.kind} options={opts(COMP_KIND)} onChange={(v) => line(i, { kind: v as CompLine["kind"] })} />
                <TextField label={tr("wp9.349")} value={l.label} onChangeText={(v) => line(i, { label: v })} />
                <TextField label={tr("wp9.350")} value={l.amount} onChangeText={(v) => line(i, { amount: v.replace(/[^\d.]/g, "") })} keyboardType="decimal-pad" ltr />
                <TextField label={tr("wp9.351")} value={l.currency} onChangeText={(v) => line(i, { currency: v.toUpperCase().replace(/[^A-Z]/g, "") })} maxLength={3} ltr autoCapitalize="characters" />
                <PickField label={tr("wp9.352")} value={l.period} options={opts(PERIOD)} onChange={(v) => line(i, { period: v as CompLine["period"] })} />
              </FormCard>
            ))}
            <StaffActions><Button title={tr("wp9.353")} variant="secondary" onPress={() => set("comp", [...f.comp, { kind: f.comp.some((x) => x.kind === "basic") ? "allowance" : "basic", label: "", amount: "", currency: f.comp[0]?.currency ?? "", period: "monthly" }])} /></StaffActions>
          </>
        )}
        <TextField label={amend ? tr("wp9.354") : tr("wp9.355")} value={f.reason} onChangeText={(v) => set("reason", v)} />
        <Hint>{tr("wp9.1131")}</Hint>
      </FormCard>
    </>
  );
}

function Templates({ org, admin }: { org: string; admin: boolean }) {
  const t = useLoad(() => contractTemplates(org), [org]);
  const [f, setF] = useState<{ id: string | null; name: string; body: string; active: boolean } | null>(null);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      <Hint>{tr("wp9.1132", { p0: tr("wp9.356") })} {admin ? "" : tr("wp9.357")}</Hint>
      {f ? (
        <FormCard title={f.id ? tr("wp9.358") : tr("wp9.359")} actions={<SaveCancel onSave={() => run(() => contractTemplateSave(org, f.id, f.name, f.body, f.active), tr("wp9.360"), () => { setF(null); t.reload(); })} onCancel={() => setF(null)} busy={busy} disabled={!f.name.trim() || !f.body.trim()} />}>
          <TextField label={tr("wp9.361")} value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
          <TextField label={tr("wp9.362")} value={f.body} onChangeText={(v) => setF({ ...f, body: v })} multiline inputStyle={{ minHeight: 140 }} />
          <Toggle label={tr("wp9.363")} value={f.active} onChange={(v) => setF({ ...f, active: v })} />
        </FormCard>
      ) : (
        <>
          {admin ? <StaffActions><Button title={tr("wp9.359")} onPress={() => setF({ id: null, name: "", body: "", active: true })} /></StaffActions> : null}
          <StaffList loading={t.loading} error={t.error} rows={t.data} emptyTitle={tr("wp9.364")} onRetry={t.reload} render={(x) => (
            <StaffRow key={x.id} icon={FileText} tone={x.is_active ? "mint" : "muted"} title={x.name} chips={[{ label: tr("wp9.365", { p0: x.version }) }, ...(x.is_active ? [] : [{ label: tr("wp9.366"), tone: "muted" as StaffTone }])]} lines={[x.body.slice(0, 120)]}>
              {admin ? <StaffActions><Button title={tr("wp9.278")} variant="secondary" onPress={() => setF({ id: x.id, name: x.name, body: x.body, active: x.is_active })} /></StaffActions> : null}
            </StaffRow>
          )} />
        </>
      )}
    </>
  );
}
