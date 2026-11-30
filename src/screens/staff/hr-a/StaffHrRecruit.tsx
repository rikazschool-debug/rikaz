/**
 * التوظيف (HR).
 * مصدر الويب: hr_.recruit.tsx + components/hr/extensions.tsx
 * مفاتيح الصلاحية: hr_recruit.view | manage | approve | convert | export من hr_ext_list (+ علم تفعيل الامتداد بقرار المالك).
 */
import React, { useState } from "react";
import { Users } from "../../../lib/icons";
import { SChips, SSection, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { extList, rcCandidate, rcCandidates, rcCandidateSave, rcConvert, rcInterview, rcOfferAct, rcOfferSave, rcStage, rcVacancies, rcVacancyAct, rcVacancySave, type Ext, type Offer, type Vac } from "../../../api/staff-hr-a";
import { Extensions, sar } from "./ext";
import { FormCard, HrGate, Hint, Line, PickField, SaveCancel, ShareText, ViewOnly, ltr } from "./kit";
import { t as tr } from "../../../i18n";

const VS: Record<string, string> = { get requested() { return tr("wp9.741"); }, get open() { return tr("wp9.742"); }, get rejected() { return tr("wp9.194"); }, get filled() { return tr("wp9.743"); }, get closed() { return tr("wp9.744"); } };
const CS: Record<string, string> = { get applied() { return tr("wp9.745"); }, get screening() { return tr("wp9.746"); }, get shortlisted() { return tr("wp9.747"); }, get interview() { return tr("wp9.748"); }, get offer() { return tr("wp9.749"); }, get accepted() { return tr("wp9.750"); }, get rejected() { return tr("wp9.751"); }, get withdrawn() { return tr("wp9.752"); }, get converted() { return tr("wp9.753"); } };
const OS: Record<string, string> = { get draft() { return tr("wp9.754"); }, get approved() { return tr("wp9.755"); }, get accepted() { return tr("wp9.370"); }, get declined() { return tr("wp9.756"); }, get superseded() { return tr("wp9.757"); }, get withdrawn() { return tr("wp9.195"); } };
const RES: Record<string, string> = { get pass() { return tr("wp9.758"); }, get hold() { return tr("wp9.759"); }, get fail() { return tr("wp9.760"); } };

export const StaffHrRecruit: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const q = useLoad(() => extList(org), [org]);
  const d = q.data;
  const on = d?.items.find((i) => i.ext === "recruit")?.enabled;
  const view = hrCan(d?.recruit.view, perms, "hr_recruit", "view");
  return (
    <SSubPage title={tr("wp9.761")} subtitle={tr("wp9.762")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <HrGate loading={q.loading && !d} missing={!q.loading && !d} error={q.error} onRetry={q.reload} locked={!!d && !d.hr}>
        {d ? (
          <>
            {d.owner ? <Extensions org={org} d={d} only="recruit" onDone={q.reload} /> : null}
            {!on ? <DataState empty emptyTitle={tr("wp9.763")} emptyHint={d.owner ? tr("wp9.681") : tr("wp9.682")} />
              : !view ? <DataState empty emptyTitle={tr("wp9.683")} emptyHint={tr("wp9.684")} />
              : <Workspace org={org} d={d} manage={hrCan(d.recruit.manage, perms, "hr_recruit", "manage")} />}
          </>
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function Workspace({ org, d, manage }: { org: string; d: Ext; manage: boolean }) {
  const [st, setSt] = useState("");
  const vq = useLoad(() => rcVacancies(org, st), [org, st]);
  const [vac, setVac] = useState<string | null>(null);
  const [nv, setNv] = useState<{ school_id: string; job_title: string; subject: string; stage: string; seats: string; reason: string } | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const vact = async (v: Vac, action: string) => {
    let r: string | null = null;
    if (action !== "approve") { r = await ask.askText({ title: action === "reject" ? tr("wp9.635") : tr("wp9.764"), label: tr("wp9.259") }); if (!r) return; }
    await run(() => rcVacancyAct(v.id, v.rev, action, r), tr("wp9.765"), vq.reload);
  };
  return (
    <>
      {node}{ask.node}
      {!manage && !(vq.data ?? []).some((v) => v.can.decide || v.can.add || v.can.close) ? <ViewOnly /> : null}
      <SChips label={tr("wp9.766")} value={st} onChange={setSt} items={[{ key: "", label: tr("wp9.243") }, ...Object.entries(VS).map(([key, label]) => ({ key, label }))]} />
      {manage && d.recruit_schools.length > 0 && !nv ? <StaffActions><Button title={tr("wp9.767")} onPress={() => setNv({ school_id: d.recruit_schools[0]!.id, job_title: "", subject: "", stage: "", seats: "1", reason: "" })} /></StaffActions> : null}
      {nv ? (
        <FormCard title={tr("wp9.767")} actions={<SaveCancel saveLabel={tr("wp9.768")} busy={busy} disabled={!nv.job_title.trim() || !nv.reason.trim()} onCancel={() => setNv(null)} onSave={() => run(() => rcVacancySave(org, nv), tr("wp9.769"), () => { setNv(null); vq.reload(); })} />}>
          <PickField label={tr("wp9.141")} value={nv.school_id} onChange={(v) => setNv({ ...nv, school_id: v })} options={d.recruit_schools.map((s) => ({ value: s.id, label: s.name }))} />
          <TextField label={tr("wp9.471")} value={nv.job_title} onChangeText={(v) => setNv({ ...nv, job_title: v })} />
          <TextField label={tr("wp9.770")} value={nv.seats} onChangeText={(v) => setNv({ ...nv, seats: v })} keyboardType="number-pad" ltr />
          <TextField label={tr("wp9.771")} value={nv.subject} onChangeText={(v) => setNv({ ...nv, subject: v })} />
          <TextField label={tr("wp9.772")} value={nv.stage} onChangeText={(v) => setNv({ ...nv, stage: v })} />
          <TextField label={tr("wp9.773")} value={nv.reason} onChangeText={(v) => setNv({ ...nv, reason: v })} />
        </FormCard>
      ) : null}
      {d.recruit.export ? <ShareText title={tr("wp9.774")} header={[tr("wp9.307"), tr("wp9.141"), tr("wp9.284"), tr("wp9.242"), tr("wp9.775"), tr("wp9.776")]} rows={(vq.data ?? []).map((v) => [v.ref, v.school, v.job_title, VS[v.status] ?? v.status, v.seats, v.candidates])} /> : null}
      <StaffList loading={vq.loading} error={vq.error} rows={vq.data} emptyTitle={tr("wp9.777")} onRetry={vq.reload} render={(v) => (
        <StaffRow key={v.id} icon={Users} tone={v.status === "open" ? "mint" : v.status === "requested" ? "amber" : "muted"} title={`${v.job_title} — ${v.school}`} onPress={() => setVac(vac === v.id ? null : v.id)}
          chips={[{ label: VS[v.status] ?? v.status, tone: v.status === "open" ? "mint" : v.status === "requested" ? "amber" : "muted" }]}
          lines={[tr("wp9.778", { p0: ltr(v.ref), p1: v.seats, p2: v.candidates, p3: v.hired, p4: v.subject ? ` · ${v.subject}` : "" }), tr("wp9.146", { p0: v.reason, p1: v.decided_by ? tr("wp9.1241", { p0: v.decided_by }) : "", p2: v.decision_reason ? ` — ${v.decision_reason}` : "" })]}>
          {v.can.decide || v.can.close ? (
            <StaffActions>
              {v.can.decide ? <><Button title={tr("wp9.779")} disabled={busy} onPress={() => vact(v, "approve")} /><Button title={tr("wp9.378")} variant="secondary" onPress={() => vact(v, "reject")} /></> : null}
              {v.can.close ? <Button title={tr("wp9.33")} variant="ghost" onPress={() => vact(v, "close")} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {vac ? <Candidates org={org} vac={(vq.data ?? []).find((v) => v.id === vac)} onChange={vq.reload} /> : null}
    </>
  );
}

function Candidates({ org, vac, onChange }: { org: string; vac: Vac | undefined; onChange: () => void }) {
  const lq = useLoad(() => (vac ? rcCandidates(org, vac.id) : Promise.resolve([])), [org, vac?.id]);
  const [open, setOpen] = useState<string | null>(null);
  const [nc, setNc] = useState<Record<"full_name" | "national_id" | "email" | "phone" | "education" | "experience" | "languages", string> | null>(null);
  const { busy, run, node } = useRunner();
  if (!vac) return null;
  const fields = [["full_name", tr("wp9.139")], ["education", tr("wp9.780")], ["experience", tr("wp9.781")], ["languages", tr("wp9.782")], ["national_id", tr("wp9.783")], ["email", tr("wp9.784")], ["phone", tr("wp9.785")]] as const;
  return (
    <>
      {node}
      <SSection title={tr("wp9.786", { p0: vac.job_title })} />
      <Hint>{tr("wp9.1184")}</Hint>
      {vac.can.add && !nc ? <StaffActions><Button title={tr("wp9.787")} onPress={() => setNc({ full_name: "", national_id: "", email: "", phone: "", education: "", experience: "", languages: "" })} /></StaffActions> : null}
      {nc ? (
        <FormCard title={tr("wp9.787")} actions={<SaveCancel busy={busy} disabled={!nc.full_name.trim()} onCancel={() => setNc(null)} onSave={() => run(() => rcCandidateSave(vac.id, nc), tr("wp9.788"), () => { setNc(null); lq.reload(); onChange(); })} />}>
          {fields.map(([k, l]) => <TextField key={k} label={l} value={nc[k]} onChangeText={(v) => setNc({ ...nc, [k]: v })} ltr={["national_id", "email", "phone"].includes(k)} />)}
        </FormCard>
      ) : null}
      <StaffList loading={lq.loading} error={lq.error} rows={lq.data} emptyTitle={tr("wp9.789")} onRetry={lq.reload} render={(c) => (
        <React.Fragment key={c.id}>
          <StaffRow icon={Users} tone={c.stage === "converted" || c.stage === "accepted" ? "mint" : c.stage === "rejected" || c.stage === "withdrawn" ? "danger" : "amber"} title={c.full_name} onPress={() => setOpen(open === c.id ? null : c.id)} chips={[{ label: CS[c.stage] ?? c.stage }]} />
          {open === c.id ? <CandPanel id={c.id} onDone={() => { lq.reload(); onChange(); }} /> : null}
        </React.Fragment>
      )} />
    </>
  );
}

function CandPanel({ id, onDone }: { id: string; onDone: () => void }) {
  const q = useLoad(() => rcCandidate(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [iv, setIv] = useState<{ panel: string; held_on: string; result: string; notes: string; criteria: { name: string; score: string }[] } | null>(null);
  const [of, setOf] = useState<{ job_title: string; start_date: string; basic: string; allowances: string; notes: string } | null>(null);
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const c = q.data;
  const after = () => { setIv(null); setOf(null); q.reload(); onDone(); };
  const stage = async (s: string) => {
    let r: string | null = null;
    if (["rejected", "withdrawn"].includes(s)) { r = await ask.askText({ title: tr("wp9.259"), label: tr("wp9.259") }); if (!r) return; }
    await run(() => rcStage(c.id, c.rev, s, r), tr("wp9.790"), after);
  };
  const respond = async (o: Offer, action: "accept" | "decline") => {
    const ref = await ask.askText({ title: tr("wp9.791"), label: tr("wp9.307") });
    if (!ref) return;
    let r: string | null = null;
    if (action === "decline") { r = await ask.askText({ title: tr("wp9.792"), label: tr("wp9.259") }); if (!r) return; }
    await run(() => rcOfferAct(o.id, action, ref, r), action === "accept" ? tr("wp9.793") : tr("wp9.794"), after);
  };
  const convert = async () => {
    if (!(await ask.confirm(tr("wp9.795"), tr("wp9.796"), tr("wp9.797")))) return;
    try { await rcConvert(c.id, c.rev, false); after(); }
    catch (e) {
      const m = String((e as { message?: string })?.message ?? "");
      if (m.includes("EXISTS:") && (await ask.confirm(m.replace("EXISTS:", "") + tr("wp9.798"), undefined, tr("wp9.799")))) await run(() => rcConvert(c.id, c.rev, true), tr("wp9.800"), after);
      else await run(() => Promise.reject(e), "");
    }
  };
  return (
    <>
      {node}{ask.node}
      <FormCard title={c.full_name}>
        <Line k={tr("wp9.801")} v={`${c.vacancy} · ${ltr(c.vacancy_ref)} · ${CS[c.stage]}${c.stage_reason ? ` — ${c.stage_reason}` : ""}`} />
        <Line k={tr("wp9.802")} v={ltr(c.national_id)} />
        <Line k={tr("wp9.803")} v={c.sensitive ? ltr([c.email, c.phone].filter(Boolean).join(" · ") || null) : tr("wp9.804")} />
        <Line k={tr("wp9.780")} v={c.education} /><Line k={tr("wp9.781")} v={c.experience} /><Line k={tr("wp9.782")} v={c.languages} />
        {c.employee_id ? <Hint>{tr("wp9.1185", { p0: c.converted_by ?? "" })}</Hint> : null}
        {c.can.manage ? (
          <StaffActions>
            {c.stage === "applied" ? <Button title={tr("wp9.805")} variant="secondary" onPress={() => stage("screening")} /> : null}
            {c.stage === "screening" ? <Button title={tr("wp9.806")} variant="secondary" onPress={() => stage("shortlisted")} /> : null}
            {["screening", "shortlisted", "interview"].includes(c.stage) && !iv ? <Button title={tr("wp9.807")} variant="secondary" onPress={() => setIv({ panel: "", held_on: "", result: "pass", notes: "", criteria: [{ name: "", score: "3" }] })} /> : null}
            {["interview", "offer"].includes(c.stage) && c.interviews.some((i) => i.result === "pass") && !of ? <Button title={c.offers.length ? tr("wp9.808") : tr("wp9.809")} onPress={() => setOf({ job_title: c.vacancy, start_date: "", basic: "", allowances: "", notes: "" })} /> : null}
            <Button title={tr("wp9.810")} variant="ghost" onPress={() => stage("rejected")} /><Button title={tr("wp9.811")} variant="ghost" onPress={() => stage("withdrawn")} />
          </StaffActions>
        ) : null}
      </FormCard>
      {iv ? (
        <FormCard title={tr("wp9.748")} actions={<SaveCancel busy={busy} disabled={!iv.panel.trim()} onCancel={() => setIv(null)} saveLabel={tr("wp9.812")} onSave={() => run(() => rcInterview(c.id, { panel: iv.panel, result: iv.result, notes: iv.notes, ...(iv.held_on ? { held_on: iv.held_on } : {}), criteria: iv.criteria.map((x) => ({ name: x.name, score: Number(x.score) })) }), tr("wp9.813"), after)} />}>
          <TextField label={tr("wp9.814")} value={iv.panel} onChangeText={(v) => setIv({ ...iv, panel: v })} />
          <DateField label={tr("wp9.815")} value={iv.held_on} onChange={(v) => setIv({ ...iv, held_on: v })} />
          <PickField label={tr("wp9.142")} value={iv.result} onChange={(v) => setIv({ ...iv, result: v })} options={Object.entries(RES).map(([value, label]) => ({ value, label }))} />
          <TextField label={tr("wp9.343")} value={iv.notes} onChangeText={(v) => setIv({ ...iv, notes: v })} />
          {iv.criteria.map((x, i) => (
            <React.Fragment key={i}>
              <TextField label={tr("wp9.695", { p0: i + 1 })} value={x.name} onChangeText={(v) => setIv({ ...iv, criteria: iv.criteria.map((y, j) => (j === i ? { ...y, name: v } : y)) })} />
              <PickField label={tr("wp9.816", { p0: i + 1 })} value={x.score} onChange={(v) => setIv({ ...iv, criteria: iv.criteria.map((y, j) => (j === i ? { ...y, score: v } : y)) })} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))} />
            </React.Fragment>
          ))}
          <StaffActions><Button title={tr("wp9.699")} variant="ghost" onPress={() => setIv({ ...iv, criteria: [...iv.criteria, { name: "", score: "3" }] })} /></StaffActions>
        </FormCard>
      ) : null}
      {of ? (
        <FormCard title={tr("wp9.817")} actions={<SaveCancel busy={busy} disabled={!of.job_title.trim() || !of.start_date || !of.basic} onCancel={() => setOf(null)} saveLabel={tr("wp9.818")} onSave={() => run(() => rcOfferSave(c.id, c.rev, of), tr("wp9.819"), after)} />}>
          <TextField label={tr("wp9.820")} value={of.job_title} onChangeText={(v) => setOf({ ...of, job_title: v })} />
          <DateField label={tr("wp9.525")} value={of.start_date} onChange={(v) => setOf({ ...of, start_date: v })} />
          <TextField label={tr("wp9.821")} value={of.basic} onChangeText={(v) => setOf({ ...of, basic: v.replace(/[^\d.]/g, "") })} keyboardType="decimal-pad" ltr />
          <TextField label={tr("wp9.822")} value={of.allowances} onChangeText={(v) => setOf({ ...of, allowances: v })} />
          <TextField label={tr("wp9.343")} value={of.notes} onChangeText={(v) => setOf({ ...of, notes: v })} />
        </FormCard>
      ) : null}
      {c.interviews.length ? (
        <FormCard title={tr("wp9.823")}>
          {c.interviews.map((i) => <Hint key={i.id}>• {ltr(i.held_on)} — {i.panel} — {RES[i.result]}{i.criteria.length ? tr("wp9.824", { p0: i.criteria.map((x) => `${x.name}: ${x.score}/5`).join(tr("wp9.144")) }) : ""}{i.notes ? ` — ${i.notes}` : ""}</Hint>)}
        </FormCard>
      ) : null}
      {c.offers.map((o) => (
        <StaffRow key={o.id} icon={Users} tone={o.status === "accepted" ? "mint" : o.status === "approved" || o.status === "draft" ? "amber" : "muted"} title={tr("wp9.825", { p0: o.version, p1: o.terms.job_title, p2: sar(o.terms.basic) })} chips={[{ label: OS[o.status] ?? o.status, tone: (o.status === "accepted" ? "mint" : "amber") as StaffTone }]}
          lines={[tr("wp9.826", { p0: ltr(o.terms.start_date), p1: o.terms.allowances ? ` · ${o.terms.allowances}` : "", p2: o.created_by, p3: o.approved_by ? tr("wp9.1242", { p0: o.approved_by }) : "", p4: o.response_ref ? tr("wp9.1243", { p0: o.response_ref }) : "" })]}>
          <StaffActions>
            {o.can_approve ? <Button title={tr("wp9.827")} disabled={busy} onPress={() => run(() => rcOfferAct(o.id, "approve", null, null), tr("wp9.828"), after)} /> : null}
            {o.status === "approved" && c.can.manage ? <><Button title={tr("wp9.829")} variant="secondary" onPress={() => respond(o, "accept")} /><Button title={tr("wp9.830")} variant="ghost" onPress={() => respond(o, "decline")} /></> : null}
          </StaffActions>
        </StaffRow>
      ))}
      {c.can.convert ? <StaffActions><Button title={tr("wp9.831")} onPress={convert} /></StaffActions> : null}
    </>
  );
}
