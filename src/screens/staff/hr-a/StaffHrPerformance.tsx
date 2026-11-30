/**
 * الأداء الوظيفي (HR). مصدر الويب: hr_.performance.tsx
 * مفاتيح الصلاحية: hr_performance.view | assign | review | publish | evidence | export (+ evaluator) من hr_ext_list/hr_pf_setup،
 * وعلم تفعيل الامتداد بقرار المالك. التصدير إلى Excel غير مبني.
 */
import React, { useState } from "react";
import { Users } from "../../../lib/icons";
import { SChips, SSection, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { extList, pfAssign, pfCycleSave, pfEvaluators, pfFormSave, pfGet, pfList, pfPeople, pfPublish, pfResolve, pfReview, pfSave, pfSetup, type Ext, type PfRev, type PfSetup } from "../../../api/staff-hr-a";
import { Extensions } from "./ext";
import { EventLog, FormCard, HrGate, Hint, Line, PickField, SaveCancel, ShareText, Toggle, ViewOnly, ltr, ridayh } from "./kit";
import { t as tr } from "../../../i18n";

const PF_ST: Record<string, string> = { get assigned() { return tr("wp9.657"); }, get submitted() { return tr("wp9.587"); }, get returned() { return tr("wp9.658"); }, get reviewed() { return tr("wp9.659"); }, get published() { return tr("wp9.660"); }, get acknowledged() { return tr("wp9.661"); }, get objected() { return tr("wp9.662"); }, get resolved() { return tr("wp9.663"); } };
const CAT: Record<string, string> = { get teacher() { return tr("wp9.664"); }, get admin() { return tr("wp9.665"); }, get support() { return tr("wp9.666"); }, get staff() { return tr("wp9.667"); } };
const ACT: Record<string, string> = { get assign() { return tr("wp9.668"); }, get save() { return tr("wp9.669"); }, get submit() { return tr("wp9.670"); }, get return() { return tr("wp9.671"); }, get review_ok() { return tr("wp9.672"); }, get publish() { return tr("wp9.673"); }, get ack() { return tr("wp9.674"); }, get object() { return tr("wp9.675"); }, get amend() { return tr("wp9.676"); }, get uphold() { return tr("wp9.677"); } };

export const StaffHrPerformance: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const q = useLoad(() => extList(org), [org]);
  const d = q.data;
  const on = d?.items.find((i) => i.ext === "performance")?.enabled;
  const p = d?.performance;
  const can = !!p && (hrCan(p.view, perms, "hr_performance", "view") || hrCan(p.assign, perms, "hr_performance", "assign") || hrCan(p.review, perms, "hr_performance", "review") || hrCan(p.publish, perms, "hr_performance", "publish") || p.evaluator);
  return (
    <SSubPage title={tr("wp9.678")} subtitle={tr("wp9.679")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <HrGate loading={q.loading && !d} missing={!q.loading && !d} error={q.error} onRetry={q.reload} locked={!!d && !d.hr}>
        {d ? (
          <>
            {d.owner ? <Extensions org={org} d={d} only="performance" onDone={q.reload} /> : null}
            {!on ? <DataState empty emptyTitle={tr("wp9.680")} emptyHint={d.owner ? tr("wp9.681") : tr("wp9.682")} />
              : !can ? <DataState empty emptyTitle={tr("wp9.683")} emptyHint={tr("wp9.684")} />
              : <Workspace org={org} d={d} />}
          </>
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function Workspace({ org, d }: { org: string; d: Ext }) {
  const sq = useLoad(() => pfSetup(org), [org]);
  const [tab, setTab] = useState<"reviews" | "setup">("reviews");
  if (sq.loading && !sq.data) return <DataState loading />;
  if (sq.error || !sq.data) return <DataState error onRetry={sq.reload} />;
  const s = sq.data;
  return (
    <>
      {s.caps.assign ? <SChips label={tr("wp9.685")} value={tab} onChange={setTab} items={[{ key: "reviews", label: tr("wp9.686") }, { key: "setup", label: tr("wp9.687") }]} /> : <ViewOnlyIf d={d} s={s} />}
      {tab === "setup" && s.caps.assign ? <SetupPanel org={org} s={s} reload={sq.reload} /> : <Reviews org={org} s={s} d={d} />}
    </>
  );
}
function ViewOnlyIf({ d, s }: { d: Ext; s: PfSetup }) {
  return !s.caps.review && !s.caps.publish && !d.performance.evaluator ? <ViewOnly /> : null;
}

function SetupPanel({ org, s, reload }: { org: string; s: PfSetup; reload: () => void }) {
  const blank = () => ({ id: "", name: "", category: "teacher", criteria: [{ key: "c1", label: "", weight: "50", max: "5" }, { key: "c2", label: "", weight: "50", max: "5" }] });
  const [f, setF] = useState<{ id: string; name: string; category: string; criteria: { key: string; label: string; weight: string; max: string }[] } | null>(null);
  const [c, setC] = useState<{ name: string; period_start: string; period_end: string } | null>(null);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      <SSection title={tr("wp9.688")} />
      <Hint>{tr("wp9.1176")}</Hint>
      {!f ? <StaffActions><Button title={tr("wp9.689")} onPress={() => setF(blank())} /></StaffActions> : (
        <FormCard title={tr("wp9.690")} hint={tr("wp9.691")}
          actions={<SaveCancel busy={busy} disabled={!f.name.trim() || f.criteria.some((x) => !x.label.trim())} onCancel={() => setF(null)} onSave={() => run(() => pfFormSave(org, f.id || null, { name: f.name, category: f.category, criteria: f.criteria.map((x) => ({ key: x.key, label: x.label, weight: Number(x.weight), max: Number(x.max) })) }), tr("wp9.692"), () => { setF(null); reload(); })} />}>
          <TextField label={tr("wp9.693")} value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
          <PickField label={tr("wp9.694")} value={f.category} onChange={(v) => setF({ ...f, category: v })} options={Object.entries(CAT).map(([value, label]) => ({ value, label }))} />
          {f.criteria.map((x, i) => (
            <React.Fragment key={x.key}>
              <TextField label={tr("wp9.695", { p0: i + 1 })} value={x.label} onChangeText={(v) => setF({ ...f, criteria: f.criteria.map((y, j) => (j === i ? { ...y, label: v } : y)) })} />
              <TextField label={tr("wp9.696", { p0: i + 1 })} value={x.weight} keyboardType="decimal-pad" ltr onChangeText={(v) => setF({ ...f, criteria: f.criteria.map((y, j) => (j === i ? { ...y, weight: v } : y)) })} />
              <TextField label={tr("wp9.697", { p0: i + 1 })} value={x.max} keyboardType="number-pad" ltr onChangeText={(v) => setF({ ...f, criteria: f.criteria.map((y, j) => (j === i ? { ...y, max: v } : y)) })} />
              {f.criteria.length > 1 ? <StaffActions><Button title={tr("wp9.698")} variant="ghost" onPress={() => setF({ ...f, criteria: f.criteria.filter((_, j) => j !== i) })} /></StaffActions> : null}
            </React.Fragment>
          ))}
          <StaffActions><Button title={tr("wp9.699")} variant="ghost" onPress={() => setF({ ...f, criteria: [...f.criteria, { key: `c${Date.now()}`, label: "", weight: "10", max: "5" }] })} /></StaffActions>
        </FormCard>
      )}
      {s.forms.length === 0 ? <DataState empty emptyTitle={tr("wp9.700")} /> : s.forms.map((x) => (
        <StaffRow key={x.id} icon={Users} tone="blue" title={x.name} chips={[{ label: tr("wp9.649", { p0: x.version }), tone: "muted" }]} lines={[tr("wp9.168", { p0: CAT[x.category] ?? x.category, p1: x.criteria.map((k) => `${k.label} (${k.weight})`).join(tr("wp9.144")) })]}>
          {!f ? <StaffActions><Button title={tr("wp9.278")} variant="secondary" onPress={() => setF({ id: x.id, name: x.name, category: x.category, criteria: x.criteria.map((k) => ({ key: k.key, label: k.label, weight: String(k.weight), max: String(k.max) })) })} /></StaffActions> : null}
        </StaffRow>
      ))}
      <SSection title={tr("wp9.701")} />
      {!c ? <StaffActions><Button title={tr("wp9.702")} variant="secondary" onPress={() => setC({ name: "", period_start: "", period_end: "" })} /></StaffActions> : (
        <FormCard title={tr("wp9.703")} actions={<SaveCancel busy={busy} disabled={!c.name.trim() || !c.period_start || !c.period_end} onCancel={() => setC(null)} onSave={() => run(() => pfCycleSave(org, c), tr("wp9.704"), () => { setC(null); reload(); })} />}>
          <TextField label={tr("wp9.139")} value={c.name} onChangeText={(v) => setC({ ...c, name: v })} />
          <DateField label={tr("wp9.253")} value={c.period_start} onChange={(v) => setC({ ...c, period_start: v })} />
          <DateField label={tr("wp9.254")} value={c.period_end} onChange={(v) => setC({ ...c, period_end: v })} />
        </FormCard>
      )}
      {s.cycles.length === 0 ? <DataState empty emptyTitle={tr("wp9.705")} /> : s.cycles.map((x) => (
        <StaffRow key={x.id} icon={Users} tone={x.status === "open" ? "mint" : "muted"} title={x.name} chips={[{ label: x.status === "open" ? tr("wp9.706") : tr("wp9.707"), tone: x.status === "open" ? "mint" : "muted" }]} lines={[`${ltr(x.period_start)} ← ${ltr(x.period_end)}`]} />
      ))}
    </>
  );
}

function Reviews({ org, s, d }: { org: string; s: PfSetup; d: Ext }) {
  const [f, setF] = useState({ cycle: "", status: "", mine: false });
  const q = useLoad(() => pfList(org, f), [org, f.cycle, f.status, f.mine]);
  const [open, setOpen] = useState<string | null>(null);
  const [asg, setAsg] = useState<{ school: string; cycle: string; emp: string; form: string; evaluator: string } | null>(null);
  const people = useLoad(() => (asg?.school ? pfPeople(asg.school) : Promise.resolve([])), [asg?.school]);
  const evs = useLoad(() => (asg?.school ? pfEvaluators(asg.school) : Promise.resolve([])), [asg?.school]);
  const { busy, run, node } = useRunner();
  const openCycles = s.cycles.filter((c) => c.status === "open");
  const forms = s.forms.filter((x) => x.active);
  return (
    <>
      {node}
      <PickField label={tr("wp9.708")} value={f.cycle} onChange={(v) => setF({ ...f, cycle: v })} options={[{ value: "", label: tr("wp9.709") }, ...s.cycles.map((c) => ({ value: c.id, label: c.name }))]} />
      <PickField label={tr("wp9.242")} value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[{ value: "", label: tr("wp9.243") }, ...Object.entries(PF_ST).map(([value, label]) => ({ value, label }))]} />
      {d.performance.evaluator ? <Toggle label={tr("wp9.710")} value={f.mine} onChange={(v) => setF({ ...f, mine: v })} /> : null}
      {s.caps.assign && s.schools.length > 0 && openCycles.length > 0 && forms.length > 0 && !asg ? <StaffActions><Button title={tr("wp9.711")} onPress={() => setAsg({ school: s.schools[0]!.id, cycle: openCycles[0]!.id, emp: "", form: forms[0]!.id, evaluator: "" })} /></StaffActions> : null}
      {asg ? (
        <FormCard title={tr("wp9.711")} hint={tr("wp9.712")}
          actions={<SaveCancel busy={busy} saveLabel={tr("wp9.713")} disabled={!asg.emp || !asg.evaluator} onCancel={() => setAsg(null)} onSave={() => run(() => pfAssign(asg.cycle, asg.emp, asg.form, asg.evaluator), tr("wp9.714"), () => { setAsg(null); q.reload(); })} />}>
          <PickField label={tr("wp9.141")} value={asg.school} onChange={(v) => setAsg({ ...asg, school: v, emp: "", evaluator: "" })} options={s.schools.map((x) => ({ value: x.id, label: x.name }))} />
          <PickField label={tr("wp9.708")} value={asg.cycle} onChange={(v) => setAsg({ ...asg, cycle: v })} options={openCycles.map((x) => ({ value: x.id, label: x.name }))} />
          <PickField label={tr("wp9.252")} value={asg.emp} placeholder={tr("wp9.334")} onChange={(v) => setAsg({ ...asg, emp: v })} options={(people.data ?? []).map((x) => ({ value: x.id, label: x.name }))} />
          <PickField label={tr("wp9.715")} value={asg.form} onChange={(v) => setAsg({ ...asg, form: v })} options={forms.map((x) => ({ value: x.id, label: tr("wp9.716", { p0: x.name, p1: x.version }) }))} />
          <PickField label={tr("wp9.717")} value={asg.evaluator} placeholder={tr("wp9.334")} onChange={(v) => setAsg({ ...asg, evaluator: v })} options={(evs.data ?? []).map((x) => ({ value: x.user_id, label: x.name }))} />
        </FormCard>
      ) : null}
      {s.caps.export ? <ShareText title={tr("wp9.718")} header={[tr("wp9.252"), tr("wp9.389"), tr("wp9.141"), tr("wp9.708"), tr("wp9.717"), tr("wp9.242"), tr("wp9.142")]} rows={(q.data ?? []).map((r) => [r.employee, r.employee_no, r.school, r.cycle, r.evaluator, PF_ST[r.status] ?? r.status, r.total])} /> : null}
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("wp9.719")} onRetry={q.reload} render={(r) => (
        <React.Fragment key={r.id}>
          <StaffRow icon={Users} tone={["published", "acknowledged", "resolved"].includes(r.status) ? "mint" : r.status === "objected" ? "danger" : "amber"} title={r.employee} onPress={() => setOpen(open === r.id ? null : r.id)}
            chips={[{ label: PF_ST[r.status] ?? r.status }]} lines={[tr("wp9.720", { p0: r.cycle, p1: r.school, p2: r.evaluator, p3: r.total != null ? ` · ${r.total}/100` : "" })]} />
          {open === r.id ? <Detail id={r.id} onDone={q.reload} /> : null}
        </React.Fragment>
      )} />
    </>
  );
}

function Detail({ id, onDone }: { id: string; onDone: () => void }) {
  const q = useLoad(() => pfGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [form, setForm] = useState<{ scores: Record<string, string>; comments: string; evidence: string[] } | null>(null);
  const [res, setRes] = useState<{ amend: boolean; note: string; total: string } | null>(null);
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const r: PfRev = q.data;
  const after = () => { setForm(null); setRes(null); q.reload(); onDone(); };
  const start = () => setForm({ scores: Object.fromEntries(r.criteria.map((c) => [c.key, r.scores[c.key] != null ? String(r.scores[c.key]) : ""])), comments: r.comments ?? "", evidence: (r.evidence ?? []).map((x) => x.ref) });
  const save = (submit: boolean) => run(() => pfSave(id, { scores: Object.fromEntries(Object.entries(form!.scores).filter(([, v]) => v !== "")), comments: form!.comments, evidence: form!.evidence }, submit), submit ? tr("wp9.721") : tr("wp9.329"), after);
  const back = async () => { const n = await ask.askText({ title: tr("wp9.722"), label: tr("wp9.259") }); if (n) await run(() => pfReview(id, false, n), tr("wp9.658"), after); };
  return (
    <>
      {node}{ask.node}
      <FormCard title={r.employee}>
        <Hint>{r.form} · {r.cycle} {tr("wp9.1177", { p0: r.evaluator })} {PF_ST[r.status]}</Hint>
        {form ? (
          <>
            {r.criteria.map((c) => <TextField key={c.key} label={tr("wp9.723", { p0: c.label, p1: c.weight, p2: c.max })} value={form.scores[c.key] ?? ""} keyboardType="decimal-pad" ltr onChangeText={(v) => setForm({ ...form, scores: { ...form.scores, [c.key]: v } })} />)}
            <TextField label={tr("wp9.724")} value={form.comments} multiline onChangeText={(v) => setForm({ ...form, comments: v })} />
            {(r.sources ?? []).length > 0 ? <Hint>{tr("wp9.1178")}</Hint> : null}
            {(r.sources ?? []).map((x) => <Toggle key={x.ref} label={`${x.date} — ${x.label}${x.summary ? ` · ${x.summary}` : ""}`} value={form.evidence.includes(x.ref)} onChange={(v) => setForm({ ...form, evidence: v ? [...form.evidence, x.ref] : form.evidence.filter((y) => y !== x.ref) })} />)}
            <StaffActions><Button title={tr("wp9.669")} variant="secondary" disabled={busy} onPress={() => save(false)} /><Button title={tr("wp9.670")} disabled={busy} onPress={() => save(true)} /><Button title={tr("wp9.217")} variant="ghost" onPress={() => setForm(null)} /></StaffActions>
          </>
        ) : (
          <>
            {r.criteria.map((c) => <Line key={c.key} k={tr("wp9.725", { p0: c.label, p1: c.weight })} v={r.scores[c.key] != null ? `${r.scores[c.key]} / ${c.max}` : "—"} />)}
            <Line k={tr("wp9.142")} v={tr("wp9.726", { p0: r.total ?? "—", p1: r.published_total != null ? tr("wp9.1239", { p0: r.published_total }) : "", p2: r.final_total != null && r.final_total !== r.published_total ? tr("wp9.1240", { p0: r.final_total }) : "" })} />
            {r.comments ? <Hint>{r.comments}</Hint> : null}
            {r.evidence ? r.evidence.map((x) => <Hint key={x.ref}>{tr("wp9.1179", { p0: x.date })} {x.label}</Hint>) : r.evidence_hidden ? <Hint>{tr("wp9.1180")}</Hint> : null}
            {r.review_note ? <Hint>{tr("wp9.1181", { p0: r.reviewer ?? "" })} {r.review_note}</Hint> : null}
            {r.objection ? <Hint tone="warn">{tr("wp9.1182", { p0: r.objection })}</Hint> : null}
            {r.resolution ? <Hint>{tr("wp9.1183")} {r.resolution === "amended" ? tr("wp9.727") : tr("wp9.728")} — {r.resolution_note} ({r.resolved_by})</Hint> : null}
            <StaffActions>
              {r.can.evaluate ? <Button title={r.status === "returned" ? tr("wp9.729") : tr("wp9.730")} onPress={start} /> : null}
              {r.can.review ? <><Button title={tr("wp9.672")} disabled={busy} onPress={() => run(() => pfReview(id, true, null), tr("wp9.731"), after)} /><Button title={tr("wp9.732")} variant="secondary" onPress={back} /></> : null}
              {r.can.publish ? <Button title={tr("wp9.733")} disabled={busy} onPress={() => run(() => pfPublish(id), tr("wp9.734"), after)} /> : null}
              {r.can.resolve && !res ? <Button title={tr("wp9.735")} variant="secondary" onPress={() => setRes({ amend: false, note: "", total: String(r.published_total ?? "") })} /> : null}
            </StaffActions>
          </>
        )}
      </FormCard>
      {res ? (
        <FormCard title={tr("wp9.735")} actions={<SaveCancel busy={busy} disabled={!res.note.trim() || (res.amend && !res.total)} onCancel={() => setRes(null)} onSave={() => run(() => pfResolve(id, res.amend, res.note, res.amend ? Number(res.total) : null), tr("wp9.736"), after)} />}>
          <PickField label={tr("wp9.737")} value={res.amend ? "1" : "0"} onChange={(v) => setRes({ ...res, amend: v === "1" })} options={[{ value: "0", label: tr("wp9.677") }, { value: "1", label: tr("wp9.738") }]} />
          {res.amend ? <TextField label={tr("wp9.739")} value={res.total} keyboardType="decimal-pad" ltr onChangeText={(v) => setRes({ ...res, total: v })} /> : null}
          <TextField label={tr("wp9.740")} value={res.note} onChangeText={(v) => setRes({ ...res, note: v })} />
        </FormCard>
      ) : null}
      {(r.events ?? []).length > 0 ? <EventLog rows={r.events!.map((e) => ({ at: ltr(ridayh(e.at)), label: ACT[e.action] ?? e.action, by: e.by, reason: e.reason }))} /> : null}
    </>
  );
}
