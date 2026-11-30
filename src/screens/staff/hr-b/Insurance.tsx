// التأمين الطبي: شركات، وثائق وفئات وتجديد، وتغطيات الموظفين والتابعين (متابعة فقط، بلا أثر مالي).
// مصدر الويب: routes/_authenticated/app/hr_.insurance.tsx + components/hr/extensions.tsx.
// الصلاحيات (hr_ext_list.insurance): view (العرض)، manage (إسناد/إنهاء تغطية)، sensitive (هوية التابع ورقم العضوية)، export (Excel غير مبني). الشركات والوثائق والتجديد: overview.can_org. تفعيل الامتداد: المالك فقط.
import React, { useState } from "react";
import { ShieldCheck } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner } from "../../../components/staff/StaffKit";
import { LTR, extList, extPeople, inCompanySave, inMemberAdd, inMemberEnd, inMembers, inOverview, inPolicyRenew, inPolicySave, latin, riyadhToday, type Ext, type InOv, type InPol } from "../../../api/staff-hr-b";
import { IN_REL, IN_ST, sar } from "./labels";
import { Block, ExportBar, DateField, FormSheet, Hint, HrPage, Locked, Notice, Pick, TextField, Toggle, toneOf, useLoad } from "./kit";
import { ExtSwitch } from "./Ext";
import { t as tr } from "../../../i18n";
import { getLang } from "../../../i18n/core";

const Members: React.FC<{ org: string; d: Ext; policy: InPol | null; policies: InPol[] }> = ({ org, d, policy, policies }) => {
  const [st, setSt] = useState("");
  const q = useLoad(() => inMembers(org, policy?.id ?? "", st), [org, policy?.id, st]);
  const [school, setSchool] = useState(d.insurance_schools[0]?.id ?? "");
  const people = useLoad(() => (policy ? extPeople(school, "insurance") : Promise.resolve([])), [policy?.id, school]);
  const [add, setAdd] = useState<null | { kind: "employee" | "dependent"; emp: string; cls: string; start: string; member_no: string; dep_name: string; dep_relation: string; dep_national_id: string }>(null);
  const [end, setEnd] = useState<{ id: string; kind: string; date: string; reason: string } | null>(null);
  const { busy, run, node } = useRunner();
  const rows = q.data ?? [];
  const covered = rows.filter((r) => r.kind === "employee" && r.status !== "ended");
  return (
    <Block title={policy ? tr("w11.669", { policy_no: policy.policy_no }) : tr("w11.670")} desc={tr("w11.671")}>
      {node}
      <Pick label={tr("w11.672")} value={st} onChange={setSt} options={[{ value: "", label: tr("w11.224") }, ...Object.entries(IN_ST).map(([k, l]) => ({ value: k, label: l }))]} />
      {!policy && policies.length ? <Hint>{tr("w11.673")}</Hint> : null}
      {policy && d.insurance.manage && policy.classes.length ? <StaffBtn title={tr("w11.674")} onPress={() => setAdd({ kind: "employee", emp: "", cls: policy.classes[0]!.id, start: policy.start_date > riyadhToday() ? policy.start_date : riyadhToday(), member_no: "", dep_name: "", dep_relation: "spouse", dep_national_id: "" })} /> : null}
      <ExportBar show={d.insurance.export} label={tr("w11.414")} title={tr("w11.675")} head={[tr("w11.419"), tr("w11.417"), tr("w11.676"), tr("w11.677"), tr("w11.678"), tr("w11.679"), tr("w11.680"), tr("w11.681"), tr("w11.484"), tr("w11.485"), tr("w11.223")]}
        rows={rows.map((r) => [r.employee, r.kind === "employee" ? tr("w11.682") : tr("w11.683"), r.dep_name ?? "", r.dep_relation ? IN_REL[r.dep_relation] ?? "" : "", r.dep_national_id ?? "", r.member_no ?? "", r.policy_no, r.class, r.start_date, r.end_date, IN_ST[r.status] ?? r.status])}
        notes={[policy ? tr("w11.684", { policy_no: policy.policy_no }) : tr("w11.685"), st ? IN_ST[st] ?? "" : tr("w11.224"), tr("w11.686", { length: rows.length })]} />
      <StaffList loading={q.loading} error={!!q.error} rows={rows} emptyTitle={tr("w11.687")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={ShieldCheck} tone="blue" title={r.kind === "employee" ? r.employee : `${r.dep_name} (${IN_REL[r.dep_relation ?? ""] ?? ""} — ${r.employee})`} chips={[{ label: IN_ST[r.status] ?? r.status, tone: toneOf(r.status) }]}
          lines={[`${r.class} · ${LTR(r.start_date)} ← ${LTR(r.end_date)}${r.member_no ? tr("w11.688", { p0: LTR(r.member_no) }) : ""}`]}>
          {d.insurance.manage && r.status !== "ended" && !r.end_reason ? <StaffActions><StaffBtn title={tr("w11.173")} variant="ghost" onPress={() => setEnd({ id: r.id, kind: r.kind, date: riyadhToday(), reason: "" })} /></StaffActions> : null}
        </StaffRow>
      )} />
      <FormSheet open={!!add} title={tr("w11.674")} onClose={() => setAdd(null)} busy={busy} canSubmit={!!add?.emp && (add.kind === "employee" || !!add.dep_name.trim())}
        onSubmit={async () => { if (add && (await run(() => inMemberAdd(add.cls, add.emp, { kind: add.kind, start_date: add.start, member_no: add.member_no, dep_name: add.dep_name, dep_relation: add.dep_relation, dep_national_id: latin(add.dep_national_id) }), tr("w11.689"), () => { q.reload(); }))) setAdd(null); }}>
        {add && policy ? <>
          <Pick label={tr("w11.417")} value={add.kind} onChange={(v) => setAdd({ ...add, kind: v as "employee", emp: "" })} options={[{ value: "employee", label: tr("w11.682") }, { value: "dependent", label: tr("w11.690") }]} />
          {add.kind === "employee" ? <>
            <Pick label={tr("w11.409")} value={school} onChange={setSchool} options={d.insurance_schools.map((s) => ({ value: s.id, label: s.name }))} />
            <Pick label={tr("w11.419")} value={add.emp} onChange={(v) => setAdd({ ...add, emp: v })} placeholder={tr("w11.691")} options={(people.data ?? []).map((p) => ({ value: p.id, label: `${p.name} — ${p.employee_no}` }))} />
          </> : <>
            <Pick label={tr("w11.692")} value={add.emp} onChange={(v) => setAdd({ ...add, emp: v })} placeholder={tr("w11.691")} options={covered.map((m) => ({ value: m.employee_id, label: `${m.employee}${m.employee_no ? ` — ${m.employee_no}` : ""}` }))} />
            <TextField label={tr("w11.693")} value={add.dep_name} onChangeText={(v) => setAdd({ ...add, dep_name: v })} />
            <Pick label={tr("w11.677")} value={add.dep_relation} onChange={(v) => setAdd({ ...add, dep_relation: v })} options={Object.entries(IN_REL).map(([k, l]) => ({ value: k, label: l }))} />
            {d.insurance.sensitive ? <TextField label={tr("w11.694")} value={add.dep_national_id} onChangeText={(v) => setAdd({ ...add, dep_national_id: v })} keyboardType="numeric" /> : null}
          </>}
          <Pick label={tr("w11.681")} value={add.cls} onChange={(v) => setAdd({ ...add, cls: v })} options={policy.classes.map((c) => ({ value: c.id, label: `${c.name}${c.annual_limit ? ` — ${sar(c.annual_limit)}` : ""}` }))} />
          <DateField label={tr("w11.695")} value={add.start} onChange={(v) => setAdd({ ...add, start: v })} />
          {d.insurance.sensitive ? <TextField label={tr("w11.696")} value={add.member_no} onChangeText={(v) => setAdd({ ...add, member_no: v })} /> : null}
        </> : null}
      </FormSheet>
      <FormSheet open={!!end} title={tr("w11.697")} onClose={() => setEnd(null)} busy={busy} canSubmit={!!end?.date}
        onSubmit={async () => { if (end && (await run(async () => { const n = await inMemberEnd(end.id, end.date, end.reason); return n; }, tr("w11.698"), q.reload))) setEnd(null); }}>
        {end ? <><DateField label={tr("w11.699")} value={end.date} onChange={(v) => setEnd({ ...end, date: v })} /><TextField label={tr("w11.397")} value={end.reason} onChangeText={(v) => setEnd({ ...end, reason: v })} />{end.kind === "employee" ? <Hint>{tr("w11.700")}</Hint> : null}</> : null}
      </FormSheet>
    </Block>
  );
};

const Workspace: React.FC<{ org: string; d: Ext }> = ({ org, d }) => {
  const ov = useLoad(() => inOverview(org), [org]);
  const [pol, setPol] = useState("");
  const [nc, setNc] = useState<{ name: string; contact: string } | null>(null);
  const [np, setNp] = useState<{ company_id: string; policy_no: string; start_date: string; end_date: string; alert_days: string; classes: { name: string; coverage: string; annual_limit: string }[] } | null>(null);
  const [rn, setRn] = useState<{ policy: string; policy_no: string; start_date: string; end_date: string; carry: boolean } | null>(null);
  const { busy, run, node } = useRunner();
  const o: InOv | null = ov.data;
  if (!o) return <Hint>{ov.error ? tr("w11.337") : tr("w11.68")}</Hint>;
  const cur = o.policies.find((p) => p.id === pol) ?? null;
  return (
    <>
      {node}
      <Notice tone="info">{tr("w11.701")}</Notice>
      <Block title={tr("w11.702")} desc={tr("w11.703")}>
        {o.can_org ? <StaffActions><StaffBtn title={tr("w11.704")} variant="secondary" onPress={() => setNc({ name: "", contact: "" })} />{o.companies.length ? <StaffBtn title={tr("w11.705")} onPress={() => setNp({ company_id: o.companies[0]!.id, policy_no: "", start_date: "", end_date: "", alert_days: "", classes: [{ name: "", coverage: "", annual_limit: "" }] })} /> : null}</StaffActions> : null}
        {o.policies.length === 0 ? <Hint>{o.can_org ? tr("w11.706") : tr("w11.707")}</Hint> : o.policies.map((p) => (
          <StaffRow key={p.id} icon={ShieldCheck} tone={pol === p.id ? "mint" : "blue"} title={`${p.company} — ${LTR(p.policy_no)}`} onPress={() => setPol(pol === p.id ? "" : p.id)} chips={[{ label: IN_ST[p.state] ?? p.state, tone: toneOf(p.state) }]}
            lines={[tr("w11.708", { p0: LTR(p.start_date), p1: LTR(p.end_date), members: p.members, p3: p.classes.map((c) => c.name).join(getLang() === "ar" ? "، " : ", "), p4: p.renewal_of ? tr("w11.709", { renewal_of: p.renewal_of }) : "", p5: p.renewed ? tr("w11.710") : "" })]}>
            {o.can_org && !p.renewed && p.state !== "pending" ? <StaffActions><StaffBtn title={tr("w11.711")} variant="secondary" onPress={() => setRn({ policy: p.id, policy_no: "", start_date: p.end_date, end_date: "", carry: true })} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      <Members org={org} d={d} policy={cur} policies={o.policies} />
      <FormSheet open={!!nc} title={tr("w11.712")} onClose={() => setNc(null)} busy={busy} canSubmit={!!nc?.name.trim()} onSubmit={async () => { if (nc && (await run(() => inCompanySave(org, nc), tr("w11.713"), ov.reload))) setNc(null); }}>
        {nc ? <><TextField label={tr("w11.714")} value={nc.name} onChangeText={(v) => setNc({ ...nc, name: v })} /><TextField label={tr("w11.715")} value={nc.contact} onChangeText={(v) => setNc({ ...nc, contact: v })} /></> : null}
      </FormSheet>
      <FormSheet open={!!np} title={tr("w11.716")} onClose={() => setNp(null)} busy={busy} submitLabel={tr("w11.717")} canSubmit={!!np?.policy_no.trim() && !!np?.start_date && !!np?.end_date}
        onSubmit={async () => { if (np && (await run(async () => { const id = await inPolicySave(org, { ...np, alert_days: latin(np.alert_days), classes: np.classes.map((c) => ({ ...c, annual_limit: latin(c.annual_limit) })) }); setPol(id); }, tr("w11.718"), ov.reload))) setNp(null); }}>
        {np ? <>
          <Pick label={tr("w11.719")} value={np.company_id} onChange={(v) => setNp({ ...np, company_id: v })} options={o.companies.map((c) => ({ value: c.id, label: c.name }))} />
          <TextField label={tr("w11.720")} value={np.policy_no} onChangeText={(v) => setNp({ ...np, policy_no: v })} />
          <DateField label={tr("w11.695")} value={np.start_date} onChange={(v) => setNp({ ...np, start_date: v })} />
          <DateField label={tr("w11.721")} value={np.end_date} min={np.start_date || undefined} onChange={(v) => setNp({ ...np, end_date: v })} />
          <TextField label={tr("w11.722")} value={np.alert_days} onChangeText={(v) => setNp({ ...np, alert_days: v })} keyboardType="numeric" />
          <Hint>{tr("w11.723")}</Hint>
          {np.classes.map((c, i) => (
            <React.Fragment key={i}>
              <TextField label={tr("w11.724", { p0: i + 1 })} value={c.name} onChangeText={(v) => setNp({ ...np, classes: np.classes.map((x, j) => (j === i ? { ...x, name: v } : x)) })} />
              <TextField label={tr("w11.725", { p0: i + 1 })} value={c.coverage} onChangeText={(v) => setNp({ ...np, classes: np.classes.map((x, j) => (j === i ? { ...x, coverage: v } : x)) })} />
              <TextField label={tr("w11.726", { p0: i + 1 })} value={c.annual_limit} onChangeText={(v) => setNp({ ...np, classes: np.classes.map((x, j) => (j === i ? { ...x, annual_limit: v } : x)) })} keyboardType="decimal-pad" />
            </React.Fragment>
          ))}
          <StaffBtn title={tr("w11.727")} variant="ghost" onPress={() => setNp({ ...np, classes: [...np.classes, { name: "", coverage: "", annual_limit: "" }] })} />
        </> : null}
      </FormSheet>
      <FormSheet open={!!rn} title={tr("w11.728")} submitLabel={tr("w11.711")} onClose={() => setRn(null)} busy={busy} canSubmit={!!rn?.policy_no.trim() && !!rn?.end_date}
        onSubmit={async () => { if (rn && (await run(async () => { const id = await inPolicyRenew(rn.policy, { policy_no: rn.policy_no, start_date: rn.start_date, end_date: rn.end_date }, rn.carry); setPol(id); }, tr("w11.729"), ov.reload))) setRn(null); }}>
        {rn ? <>
          <TextField label={tr("w11.730")} value={rn.policy_no} onChangeText={(v) => setRn({ ...rn, policy_no: v })} />
          <DateField label={tr("w11.731")} value={rn.start_date} onChange={(v) => setRn({ ...rn, start_date: v })} />
          <DateField label={tr("w11.732")} value={rn.end_date} min={rn.start_date} onChange={(v) => setRn({ ...rn, end_date: v })} />
          <Toggle label={tr("w11.733")} value={rn.carry} onChange={(v) => setRn({ ...rn, carry: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

const Body: React.FC<{ org: string; d: Ext; reload: () => void }> = ({ org, d, reload }) => {
  const on = d.items.find((i) => i.ext === "insurance")?.enabled;
  return (
    <>
      <ExtSwitch org={org} d={d} only="insurance" reload={reload} />
      {!on ? <Locked title={tr("w11.734")} text={d.owner ? tr("w11.661") : tr("w11.662")} />
        : !d.insurance.view ? <Locked title={tr("w11.663")} text={tr("w11.664")} />
        : <Workspace org={org} d={d} />}
    </>
  );
};

export const HrInsurance: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<Ext> title={tr("w11.735")} subtitle={tr("w11.736")} onBack={onBack} load={extList} locked={(c) => !c.hr} allowed={() => true}>
    {(d, reload, org) => <Body org={org} d={d} reload={reload} />}
  </HrPage>
);
