import { tr, flowArrow } from "./model/edu";
import { lz } from "./model/edu";
/**
 * رعاية الموهوبين: النماذج والإجراءات (معالج الترشيح، الشواهد، محرر الخطة والمتابعات، البرامج والمشاركون، الأعمال والمرفقات، ملف الطالب).
 * مصدر الويب: components/gifted/{nomination-wizard,nominations,plan-editor,plans,programs,works,students}.tsx
 * مفاتيح الصلاحية: gifted_care.record | manage (تأتي كـ coord من gt_me؛ الخادم هو الحكم في كل RPC).
 */
import React, { useEffect, useState } from "react";
import { BackHandler } from "react-native";
import { ClipboardList, GraduationCap } from "../../../lib/icons";
import { SSearch, SSubPage } from "../../../components/student/SKit";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { careRpc as rpc, schoolDay, uploadStored } from "../../../api/staff-care";
import { pickDocuments, pickImages } from "../../shared/ChatMedia";
import {
  ACT_TYPES, CARE_LABEL, GOAL_STATUS, GT_DOMAINS, GT_SOURCES, GT_STATUS, PART_LABELS, PLAN_STATUS, VERIFY, WORK_KIND, WORK_LEVEL, NOTE_STATUS, PROG_STATUS, canRegister, consentOpen, familyNoteIssues, nomIssues, planIssues, planProgress,
  type FamilyFile, type GtStudentRow, type Indicator, type Nomination, type Participant, type Plan, type PlanDraft, type Program, type Work,
} from "./model/gifted";
import { RotateButtons, pickEdited, rotatePage } from "./EvidenceAdd";
import { DateField, Fld, FormBox, Note, Pick, PickList, Sub, Toggle, ltr, openLink } from "./careKit";

const useBack = (fn: () => void, deps: unknown[]) => {
  useEffect(() => { const sub = BackHandler.addEventListener("hardwareBackPress", () => { fn(); return true; }); return () => sub.remove(); }, deps);
};
const domItems = (ds?: string[]) => (ds ?? Object.keys(GT_DOMAINS)).map((d) => ({ id: d, name: GT_DOMAINS[d] ?? d }));
const joinList = (a: (string | null | undefined | false)[]) => a.filter(Boolean).join(" · ");

/* ───────────── معالج الترشيح ───────────── */
type PoolRow = { id: string; name: string; csmart: string | null; section: string | null; grade: string | null; stage: string | null };
const NOM_STEPS = lz(["wp6.348", "wp6.347", "wp6.346", "wp6.345"]);
export const NominationWizard: React.FC<{ school: string; row?: Nomination | undefined; close: (id?: string) => void }> = ({ school, row, close }) => {
  const { busy, run, node } = useRunner();
  const [step, setStep] = useState(row ? 1 : 0); const [q, setQ] = useState("");
  const [student, setStudent] = useState<PoolRow | null>(row ? { id: row.student_id, name: row.student, csmart: row.csmart, section: row.section, grade: row.grade, stage: row.stage } : null);
  const [domains, setDomains] = useState<string[]>(row?.domains ?? []);
  const [ind, setInd] = useState<Indicator[]>(row?.indicators?.length ? row.indicators : [{ domain: "", note: "", date: schoolDay() }]);
  const [source, setSource] = useState(row?.source ?? "teacher");
  const pool = useLoad(() => (row ? Promise.resolve([] as PoolRow[]) : rpc<PoolRow[]>("edu_pool", { _school: school, _kind: "talent", _q: q })), [school, q, !!row]);
  useEffect(() => { if (step === 2) setInd((a) => a.map((x) => (x.domain && domains.includes(x.domain) ? x : { ...x, domain: domains[0] ?? "" }))); }, [step]);
  const issues = nomIssues(domains, ind, schoolDay());
  const canNext = step === 0 ? !!student : step === 1 ? domains.length > 0 : true;
  const setI = (i: number, p: Partial<Indicator>) => setInd((a) => a.map((x, j) => (j === i ? { ...x, ...p } : x)));
  useBack(() => (step > 0 && !(row && step === 1) ? setStep(step - 1) : close(row?.id)), [step]);
  const save = (status: "draft" | "sent") => {
    if (!student) return Promise.resolve();
    return run(async () => {
      const id = await rpc<string>("gt_nom_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: { status, student_id: student.id, domains, indicators: ind.map((x) => ({ domain: x.domain, note: x.note.trim(), date: x.date })), source } });
      close(id);
    }, status === "sent" ? tr("wp6.344") : tr("wp6.343"));
  };
  return (
    <SSubPage title={row ? tr("wp6.342") : tr("wp6.341")} subtitle={`${NOM_STEPS[step]} · ${ltr(`${step + 1}/4`)}`} onBack={() => close(row?.id)}>
      <Note>{tr("wp6.340")}</Note>
      {row?.request_note && row.status === "needs_info" ? <Note tone="amber">{tr("wp6.339", { request_note: row.request_note })}</Note> : null}
      {step === 0 ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder={tr("wp6.338")} label={tr("wp6.298")} />
          <StaffList loading={pool.loading} error={pool.error} rows={pool.data} emptyTitle={tr("wp6.337")} onRetry={pool.reload} render={(s) => (
            <StaffRow key={s.id} icon={GraduationCap} tone={student?.id === s.id ? "mint" : "muted"} title={s.name} lines={[joinList([s.stage, s.grade, s.section]) || tr("wp6.336"), s.csmart ? `C-Smart ${ltr(s.csmart)}` : null]} chips={student?.id === s.id ? [{ label: tr("wp6.335"), tone: "mint" }] : []} onPress={() => setStudent(s)} />
          )} />
        </>
      ) : null}
      {step === 1 ? (
        <>
          <Note>{`${student?.name ?? ""} — ${joinList([student?.grade, student?.section])}`}</Note>
          <Sub>{tr("wp6.334")}</Sub>
          {Object.entries(GT_DOMAINS).map(([k, v]) => <Toggle key={k} label={v} value={domains.includes(k)} onChange={(on) => setDomains((d) => (on ? [...d, k] : d.filter((x) => x !== k)))} />)}
          <Note>{tr("wp6.333")}</Note>
        </>
      ) : null}
      {step === 2 ? (
        <>
          {ind.map((x, i) => (
            <FormBox key={i} title={tr("wp6.332", { p1: i + 1 })}>
              <PickList label={tr("wp6.008")} value={x.domain} items={domItems(domains)} empty={tr("wp6.316")} onChange={(v) => setI(i, { domain: v })} />
              <DateField label={tr("wp6.033")} value={x.date} max={schoolDay()} onChange={(v) => setI(i, { date: v })} />
              <Fld label={tr("wp6.331")} value={x.note} onChange={(v) => setI(i, { note: v })} multi placeholder={tr("wp6.330")} />
              {ind.length > 1 ? <Button title={tr("wp6.329")} variant="secondary" onPress={() => setInd((a) => a.filter((_, j) => j !== i))} /> : null}
            </FormBox>
          ))}
          <Button title={tr("wp6.328")} variant="secondary" onPress={() => setInd((a) => [...a, { domain: domains[0] ?? "", note: "", date: schoolDay() }])} />
          <Pick label={tr("wp6.327")} value={source} options={GT_SOURCES} onChange={setSource} />
        </>
      ) : null}
      {step === 3 ? (
        <>
          <FormBox title={tr("wp6.326")}>
            <Note>{tr("wp6.325", { p1: student?.name ?? "" })}</Note><Note>{tr("wp6.115", { p1: domains.map((d) => GT_DOMAINS[d]).join(tr("wp6.019")) })}</Note><Note>{tr("wp6.324", { p1: GT_SOURCES[source] ?? source })}</Note>
            {ind.map((x, i) => <Note key={i}>{`${x.date} — ${GT_DOMAINS[x.domain] ?? tr("wp6.323")}: ${x.note}`}</Note>)}
          </FormBox>
          {issues.length ? <Note tone="danger">{tr("wp6.322", { p1: issues.map((s) => `• ${s}`).join("\n") })}</Note> : null}
        </>
      ) : null}
      <StaffActions>
        {step > 0 ? <Button title={tr("wp6.321")} variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < 3 ? <Button title={tr("wp6.320")} disabled={!canNext} onPress={() => setStep(step + 1)} /> : <Button title={tr("wp6.319")} disabled={busy || issues.length > 0} onPress={() => void save("sent")} />}
      </StaffActions>
      {student ? <Button title={tr("wp6.318")} variant="secondary" disabled={busy} onPress={() => void save("draft")} /> : null}
      {node}
    </SSubPage>
  );
};

/* ───────────── شاهد إضافي للترشيح ───────────── */
export const NomEvidenceForm: React.FC<{ nom: Nomination; busy: boolean; run: (fn: () => Promise<unknown>, ok: string, after?: () => void) => Promise<unknown>; after: () => void }> = ({ nom, busy, run, after }) => {
  const [ev, setEv] = useState({ note: "", date: schoolDay(), domain: "" });
  return (
    <FormBox title={tr("wp6.317")}>
      <PickList label={tr("wp6.008")} value={ev.domain} items={domItems(nom.domains)} empty={tr("wp6.316")} onChange={(v) => setEv({ ...ev, domain: v })} />
      <DateField label={tr("wp6.315")} value={ev.date} max={schoolDay()} onChange={(v) => setEv({ ...ev, date: v })} />
      <Fld label={tr("wp6.314")} value={ev.note} onChange={(v) => setEv({ ...ev, note: v })} multi />
      <Button title={tr("wp6.313")} variant="secondary" disabled={busy || ev.note.trim().length < 10} onPress={() => void run(async () => { await rpc("gt_nom_evidence", { _id: nom.id, _rev: nom.rev, _item: ev }); setEv({ note: "", date: schoolDay(), domain: "" }); }, tr("wp6.312"), after)} />
    </FormBox>
  );
};

/* ───────────── محرر خطة الرعاية ───────────── */
type Pool = { id: string; name: string; grade: string | null; section: string | null };
const blankGoal = () => ({ text: "", criteria: "", owner: "", due: "" });
export const PlanEditor: React.FC<{ school: string; row?: Plan | undefined; close: (id?: string) => void }> = ({ school, row, close }) => {
  const { busy, run, node } = useRunner();
  const [d, setD] = useState<PlanDraft>(() => ({ kind: row?.kind ?? "individual", title: row?.title ?? "", domain: row?.domain ?? "creative", need: row?.need ?? "", owner_name: row?.owner_name ?? "", start_date: row?.start_date ?? "", end_date: row?.end_date ?? "", strengths: row?.strengths ?? "", resources: row?.resources ?? "", outputs: row?.outputs ?? "", students: row?.students.map((s) => s.id) ?? [], goals: row?.goals?.length ? row.goals : [blankGoal()], activities: row?.activities?.length ? row.activities : [{ type: "applied", title: "" }] }));
  const [q, setQ] = useState("");
  const locked = !!row && row.status !== "draft"; const fixedGoals = locked ? row!.goals.length : 0; const fixedActs = locked ? row!.activities.length : 0;
  const pool = useLoad(() => rpc<Pool[]>("gt_students", { _school: school }), [school]);
  const extra = useLoad(() => (q.length > 1 ? rpc<Pool[]>("edu_pool", { _school: school, _kind: "talent", _q: q }) : Promise.resolve([] as Pool[])), [school, q]);
  const set = (p: Partial<PlanDraft>) => setD((x) => ({ ...x, ...p }));
  const names = new Map([...(pool.data ?? []), ...(extra.data ?? []), ...(row?.students ?? []).map((s) => ({ id: s.id, name: s.name, grade: null, section: null }))].map((s) => [s.id, s]));
  const choices = (q.length > 1 ? extra.data ?? [] : pool.data ?? []).filter((s) => !d.students.includes(s.id)).slice(0, 30);
  const issues = planIssues(d);
  useBack(() => close(row?.id), []);
  return (
    <SSubPage title={row ? tr("wp6.311") : tr("wp6.310")} subtitle={row ? PLAN_STATUS[row.status] : tr("wp6.309")} onBack={() => close(row?.id)}>
      <FormBox title={tr("wp6.308")}>
        <Fld label={tr("wp6.307")} value={d.title} onChange={(v) => set({ title: v })} />
        <Pick label={tr("wp6.161")} value={d.kind} options={{ individual: tr("wp6.306"), group: tr("wp6.305") }} onChange={(v) => !locked && set({ kind: v as PlanDraft["kind"] })} />
        <Pick label={tr("wp6.008")} value={d.domain} options={GT_DOMAINS} onChange={(v) => set({ domain: v })} />
        <Fld label={tr("wp6.007")} value={d.owner_name} onChange={(v) => set({ owner_name: v })} />
        <DateField label={tr("wp6.304")} value={d.start_date} onChange={(v) => set({ start_date: v })} />
        <DateField label={tr("wp6.303")} value={d.end_date} onChange={(v) => set({ end_date: v })} />
      </FormBox>
      <FormBox title={tr("wp6.302", { p1: ltr(d.students.length) })}>
        {d.students.map((id) => <StaffRow key={id} icon={GraduationCap} tone="mint" title={names.get(id)?.name ?? tr("wp6.301")} lines={locked ? [] : [tr("wp6.300")]} {...(locked ? {} : { onPress: () => set({ students: d.students.filter((x) => x !== id) }) })} />)}
        <SSearch value={q} onChange={setQ} placeholder={tr("wp6.299")} label={tr("wp6.298")} />
        {choices.map((s) => <StaffRow key={s.id} icon={GraduationCap} tone="muted" title={s.name} lines={[joinList([s.grade, s.section])]} onPress={() => set({ students: d.kind === "individual" ? [s.id] : [...d.students, s.id] })} />)}
      </FormBox>
      <FormBox>
        <Fld label={tr("wp6.297")} value={d.strengths} onChange={(v) => set({ strengths: v })} multi />
        <Fld label={tr("wp6.092")} value={d.need} onChange={(v) => set({ need: v })} multi placeholder={tr("wp6.296")} />
        <Fld label={tr("wp6.090")} value={d.resources} onChange={(v) => set({ resources: v })} multi />
        <Fld label={tr("wp6.295")} value={d.outputs} onChange={(v) => set({ outputs: v })} multi />
      </FormBox>
      <Sub>{tr("wp6.294")}</Sub>
      {d.goals.map((g, i) => {
        const up = (p: Partial<(typeof d.goals)[number]>) => set({ goals: d.goals.map((x, j) => (j === i ? { ...x, ...p } : x)) });
        return (
          <FormBox key={i} title={tr("wp6.293", { p1: i + 1 })}>
            <Fld label={tr("wp6.292")} value={g.text} onChange={(v) => up({ text: v })} placeholder={tr("wp6.291")} />
            <Fld label={tr("wp6.290")} value={g.criteria} onChange={(v) => up({ criteria: v })} />
            <Fld label={tr("wp6.007")} value={g.owner} onChange={(v) => up({ owner: v })} />
            <DateField label={tr("wp6.289")} value={g.due} onChange={(v) => up({ due: v })} />
            {i >= fixedGoals && d.goals.length > 1 ? <Button title={tr("wp6.288")} variant="secondary" onPress={() => set({ goals: d.goals.filter((_, j) => j !== i) })} /> : null}
          </FormBox>
        );
      })}
      <Button title={tr("wp6.287")} variant="secondary" onPress={() => set({ goals: [...d.goals, blankGoal()] })} />
      <Sub>{tr("wp6.286")}</Sub>
      {d.activities.map((a, i) => (
        <FormBox key={i} title={tr("wp6.285", { p1: i + 1 })}>
          <Pick label={tr("wp6.161")} value={a.type} options={ACT_TYPES} onChange={(v) => set({ activities: d.activities.map((x, j) => (j === i ? { ...x, type: v } : x)) })} />
          <Fld label={tr("wp6.231")} value={a.title} onChange={(v) => set({ activities: d.activities.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
          {i >= fixedActs && d.activities.length > 1 ? <Button title={tr("wp6.284")} variant="secondary" onPress={() => set({ activities: d.activities.filter((_, j) => j !== i) })} /> : null}
        </FormBox>
      ))}
      <Button title={tr("wp6.283")} variant="secondary" onPress={() => set({ activities: [...d.activities, { type: "workshop", title: "" }] })} />
      <Note>{tr("wp6.282")}</Note>
      {issues.length ? <Note tone="amber">{tr("wp6.281", { p1: issues.map((s) => `• ${s}`).join("\n") })}</Note> : null}
      <Button title={tr("wp6.190")} disabled={busy || d.title.trim().length < 3} onPress={() => void run(async () => { const id = await rpc<string>("gt_plan_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: d }); close(id); }, tr("wp6.280"))} />
      {node}
    </SSubPage>
  );
};

/* ───────────── توثيق متابعة طالب في خطة ───────────── */
export const FollowupForm: React.FC<{ plan: Plan; student: Plan["students"][number]; busy: boolean; run: (fn: () => Promise<unknown>, ok: string, after?: () => void) => Promise<unknown>; after: () => void }> = ({ plan, student, busy, run, after }) => {
  const [show, setShow] = useState(false);
  const fresh = { on_date: schoolDay(), feedback: "", student_note: "", changes: {} as Record<number, { status: string; evidence: string }>, acts: [] as number[] };
  const [f, setF] = useState(fresh);
  const pr = planProgress(plan, student);
  if (!show) return <Button title={tr("wp6.279")} variant="secondary" onPress={() => setShow(true)} />;
  const ch = (i: number, p: Partial<{ status: string; evidence: string }>) => setF({ ...f, changes: { ...f.changes, [i]: { status: f.changes[i]?.status ?? student.goal_status[String(i)]?.status ?? "open", evidence: f.changes[i]?.evidence ?? "", ...p } } });
  return (
    <FormBox title={tr("wp6.278", { name: student.name })}>
      <Note>{tr("wp6.277", { p1: ltr(pr.goals), p2: ltr(pr.acts) })}</Note>
      <DateField label={tr("wp6.033")} value={f.on_date} max={schoolDay()} onChange={(v) => setF({ ...f, on_date: v })} />
      <Fld label={tr("wp6.276")} value={f.feedback} onChange={(v) => setF({ ...f, feedback: v })} multi />
      <Fld label={tr("wp6.275")} value={f.student_note} onChange={(v) => setF({ ...f, student_note: v })} multi />
      {plan.goals.map((g, i) => (
        <FormBox key={i} title={tr("wp6.274", { p1: i + 1, p2: g.text.slice(0, 40) })}>
          <Pick label={tr("wp6.006")} value={f.changes[i]?.status ?? student.goal_status[String(i)]?.status ?? "open"} options={GOAL_STATUS} onChange={(v) => ch(i, { status: v })} />
          {(f.changes[i]?.status === "achieved") ? <Fld label={tr("wp6.273")} value={f.changes[i]?.evidence ?? ""} onChange={(v) => ch(i, { evidence: v })} multi /> : null}
        </FormBox>
      ))}
      <Sub>{tr("wp6.272")}</Sub>
      {plan.activities.map((a, i) => <Toggle key={i} label={`${ACT_TYPES[a.type] ?? ""}: ${a.title}`} value={f.acts.includes(i) || student.acts_done.includes(i)} disabled={student.acts_done.includes(i)} onChange={(on) => setF({ ...f, acts: on ? [...f.acts, i] : f.acts.filter((x) => x !== i) })} />)}
      <StaffActions>
        <Button title={tr("wp6.271")} disabled={busy || f.feedback.trim().length < 3} onPress={() => void run(async () => { await rpc("gt_plan_follow", { _plan: plan.id, _student: student.id, _p: { on_date: f.on_date, feedback: f.feedback, student_note: f.student_note, acts_done: f.acts, changes: Object.entries(f.changes).map(([g, v]) => ({ goal: +g, ...v })) } }); setShow(false); setF(fresh); }, tr("wp6.270"), after)} />
        <Button title={tr("wp6.188")} variant="secondary" onPress={() => setShow(false)} />
      </StaffActions>
    </FormBox>
  );
};

/* ───────────── البرنامج: نموذج وإجراءات المشاركين ───────────── */
export const ProgramForm: React.FC<{ school: string; row?: Program | undefined; close: (id?: string) => void }> = ({ school, row, close }) => {
  const { busy, run, node } = useRunner();
  const [d, setD] = useState({ kind: row?.kind ?? "school", title: row?.title ?? "", domain: row?.domain ?? "scientific", organizer: row?.organizer ?? "", audience: row?.audience ?? "", description: row?.description ?? "", owner_name: row?.owner_name ?? "", starts_on: row?.starts_on ?? "", ends_on: row?.ends_on ?? "", apply_by: row?.apply_by ?? "", seats: row?.seats ? String(row.seats) : "", needs_consent: row?.needs_consent ?? false, source_url: row?.source_url ?? "", verified_on: row?.verified_on ?? schoolDay() });
  const set = (p: Partial<typeof d>) => setD((x) => ({ ...x, ...p }));
  useBack(() => close(row?.id), []);
  const ext = d.kind === "external";
  return (
    <SSubPage title={row ? tr("wp6.269") : tr("wp6.268")} subtitle={ext ? tr("wp6.267") : tr("wp6.266")} onBack={() => close(row?.id)}>
      <Pick label={tr("wp6.161")} value={d.kind} options={{ school: tr("wp6.266"), external: tr("wp6.265") }} onChange={(v) => set({ kind: v as "school" | "external" })} />
      <Fld label={tr("wp6.231")} value={d.title} onChange={(v) => set({ title: v })} />
      <Pick label={tr("wp6.008")} value={d.domain} options={GT_DOMAINS} onChange={(v) => set({ domain: v })} />
      {ext ? <Fld label={tr("wp6.235")} value={d.organizer} onChange={(v) => set({ organizer: v })} /> : null}
      <Fld label={tr("wp6.064")} value={d.audience} onChange={(v) => set({ audience: v })} />
      <Fld label={tr("wp6.038")} value={d.description} onChange={(v) => set({ description: v })} multi />
      <Fld label={tr("wp6.007")} value={d.owner_name} onChange={(v) => set({ owner_name: v })} />
      <DateField label={tr("wp6.264")} value={d.starts_on} onChange={(v) => set({ starts_on: v })} />
      <DateField label={tr("wp6.263")} value={d.ends_on} onChange={(v) => set({ ends_on: v })} />
      <DateField label={tr("wp6.262")} value={d.apply_by} onChange={(v) => set({ apply_by: v })} />
      <Fld label={tr("wp6.261")} value={d.seats} onChange={(v) => set({ seats: v })} numeric ltr />
      <Toggle label={tr("wp6.260")} value={d.needs_consent} onChange={(v) => set({ needs_consent: v })} />
      {ext ? (<><Fld label={tr("wp6.259")} value={d.source_url} onChange={(v) => set({ source_url: v })} ltr /><DateField label={tr("wp6.258")} value={d.verified_on} max={schoolDay()} onChange={(v) => set({ verified_on: v })} /><Note>{tr("wp6.257")}</Note></>) : null}
      <Button title={tr("wp6.256")} disabled={busy || d.title.trim().length < 3} onPress={() => void run(async () => { const id = await rpc<string>("gt_prog_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: d }); close(id); }, tr("wp6.255"))} />
      {node}
    </SSubPage>
  );
};

export const Targeting: React.FC<{ school: string; onAdd: (t: { students: string[]; sections: string[]; grades: string[] }) => void }> = ({ school, onAdd }) => {
  const secs = useLoad(() => rpc<{ id: string; section: string; grade_id: string; grade: string }[]>("gt_targets", { _school: school }), [school]);
  const studs = useLoad(() => rpc<{ id: string; name: string }[]>("gt_students", { _school: school }), [school]);
  const [t, setT] = useState({ students: [] as string[], sections: [] as string[], grades: [] as string[] });
  const tog = (k: keyof typeof t, id: string) => setT((o) => ({ ...o, [k]: o[k].includes(id) ? o[k].filter((x) => x !== id) : [...o[k], id] }));
  const grades = [...new Map((secs.data ?? []).map((s) => [s.grade_id, s.grade])).entries()];
  return (
    <FormBox title={tr("wp6.254")}>
      <Sub>{tr("wp6.253")}</Sub>
      {(studs.data ?? []).map((s) => <Toggle key={s.id} label={s.name} value={t.students.includes(s.id)} onChange={() => tog("students", s.id)} />)}
      <Sub>{tr("wp6.252")}</Sub>
      {grades.map(([id, n]) => <Toggle key={id} label={n} value={t.grades.includes(id)} onChange={() => tog("grades", id)} />)}
      <Sub>{tr("wp6.251")}</Sub>
      {(secs.data ?? []).map((s) => <Toggle key={s.id} label={`${s.grade} / ${s.section}`} value={t.sections.includes(s.id)} onChange={() => tog("sections", s.id)} />)}
      <Button title={tr("wp6.250")} disabled={!t.students.length && !t.sections.length && !t.grades.length} onPress={() => onAdd(t)} />
      <Note>{tr("wp6.249")}</Note>
    </FormBox>
  );
};

export const ParticipantCard: React.FC<{ p: Program; s: Participant; busy: boolean; act: (s: Participant, field: string, value: string) => void }> = ({ p, s, busy, act }) => {
  const why = canRegister(s, p);
  const opt = (m: Record<string, string>, f: (k: string) => boolean = () => true) => Object.fromEntries(Object.entries(m).filter(([k]) => f(k)));
  return (
    <FormBox title={s.name}>
      <Note>{joinList([s.grade, s.section])}</Note>
      <Pick label={tr("wp6.248")} value={s.nom} options={PART_LABELS.nom} onChange={(v) => !busy && s.reg !== "registered" && act(s, "nom", v)} />
      <Note>{tr("wp6.247", { p1: PART_LABELS.consent[s.consent as keyof typeof PART_LABELS.consent] ?? s.consent, p2: s.ack_at ? tr("wp6.352") : "" })}</Note>
      <Pick label={tr("wp6.246")} value={s.reg} options={opt(PART_LABELS.reg, (k) => !(k === "registered" && !!why && s.reg !== "registered"))} onChange={(v) => !busy && act(s, "reg", v)} />
      {why && s.reg !== "registered" ? <Note>{why}</Note> : null}
      {s.reg === "registered" ? (
        <>
          <Pick label={tr("wp6.245")} value={s.att} options={PART_LABELS.att} onChange={(v) => !busy && act(s, "att", v)} />
          <Pick label={tr("wp6.244")} value={s.done} options={opt(PART_LABELS.done, (k) => !(k === "completed" && s.att !== "attending"))} onChange={(v) => !busy && act(s, "done", v)} />
        </>
      ) : null}
    </FormBox>
  );
};

/* ───────────── الأعمال: نموذج ومرفقات ───────────── */
export const WorkForm: React.FC<{ school: string; row?: Work | undefined; close: (id?: string) => void }> = ({ school, row, close }) => {
  const { busy, run, node } = useRunner();
  const [d, setD] = useState({ kind: row?.kind ?? "achievement", title: row?.title ?? "", domain: row?.domain ?? "scientific", description: row?.description ?? "", supervisor: row?.supervisor ?? "", stages: row?.stages ?? ([] as { title: string; done?: boolean }[]), outputs: row?.outputs ?? "", event_name: row?.event_name ?? "", organizer: row?.organizer ?? "", event_date: row?.event_date ?? "", level: row?.level ?? "school", result: row?.result ?? "", program_id: row?.program_id ?? "", links: row?.links ?? ([] as { title: string; url: string }[]), members: row?.members.map((m) => ({ student_id: m.student_id, role: m.role ?? "" })) ?? ([] as { student_id: string; role: string }[]) });
  const set = (p: Partial<typeof d>) => setD((x) => ({ ...x, ...p }));
  const studs = useLoad(() => rpc<{ id: string; name: string }[]>("gt_students", { _school: school }), [school]);
  const progs = useLoad(() => rpc<Program[]>("gt_prog_list", { _school: school }), [school]);
  useBack(() => close(row?.id), []);
  const proj = d.kind === "project"; const ev = d.kind !== "project";
  return (
    <SSubPage title={row ? tr("wp6.243") : tr("wp6.242")} subtitle={WORK_KIND[d.kind]} onBack={() => close(row?.id)}>
      <Pick label={tr("wp6.161")} value={d.kind} options={WORK_KIND} onChange={(v) => set({ kind: v })} />
      <Fld label={tr("wp6.231")} value={d.title} onChange={(v) => set({ title: v })} />
      <Pick label={tr("wp6.008")} value={d.domain} options={GT_DOMAINS} onChange={(v) => set({ domain: v })} />
      <Fld label={tr("wp6.038")} value={d.description} onChange={(v) => set({ description: v })} multi />
      <Fld label={tr("wp6.037")} value={d.supervisor} onChange={(v) => set({ supervisor: v })} />
      {proj ? (
        <>
          <Fld label={tr("wp6.036")} value={d.outputs} onChange={(v) => set({ outputs: v })} multi />
          <Sub>{tr("wp6.241")}</Sub>
          {d.stages.map((s, i) => (
            <FormBox key={i}>
              <Fld label={tr("wp6.240", { p1: i + 1 })} value={s.title} onChange={(v) => set({ stages: d.stages.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
              <Toggle label={tr("wp6.239")} value={!!s.done} onChange={(v) => set({ stages: d.stages.map((x, j) => (j === i ? { ...x, done: v } : x)) })} />
              <Button title={tr("wp6.238")} variant="secondary" onPress={() => set({ stages: d.stages.filter((_, j) => j !== i) })} />
            </FormBox>
          ))}
          <Button title={tr("wp6.237")} variant="secondary" onPress={() => set({ stages: [...d.stages, { title: "" }] })} />
        </>
      ) : null}
      {ev ? (
        <>
          <Fld label={tr("wp6.236")} value={d.event_name} onChange={(v) => set({ event_name: v })} />
          <Fld label={tr("wp6.235")} value={d.organizer} onChange={(v) => set({ organizer: v })} />
          <DateField label={tr("wp6.033")} value={d.event_date} max={schoolDay()} onChange={(v) => set({ event_date: v })} />
          <Pick label={tr("wp6.032")} value={d.level} options={WORK_LEVEL} onChange={(v) => set({ level: v })} />
          {d.kind === "achievement" ? <Fld label={tr("wp6.031")} value={d.result} onChange={(v) => set({ result: v })} /> : null}
          <PickList label={tr("wp6.234")} value={d.program_id} items={(progs.data ?? []).map((p) => ({ id: p.id, name: p.title }))} empty={tr("wp6.233")} onChange={(v) => set({ program_id: v })} />
        </>
      ) : null}
      <Sub>{tr("wp6.232")}</Sub>
      {d.links.map((l, i) => (
        <FormBox key={i}>
          <Fld label={tr("wp6.231")} value={l.title} onChange={(v) => set({ links: d.links.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
          <Fld label={tr("wp6.158")} value={l.url} onChange={(v) => set({ links: d.links.map((x, j) => (j === i ? { ...x, url: v } : x)) })} ltr />
          <Button title={tr("wp6.230")} variant="secondary" onPress={() => set({ links: d.links.filter((_, j) => j !== i) })} />
        </FormBox>
      ))}
      <Button title={tr("wp6.229")} variant="secondary" onPress={() => set({ links: [...d.links, { title: "", url: "" }] })} />
      <Sub>{tr("wp6.228")}</Sub>
      {(studs.data ?? []).map((s) => <Toggle key={s.id} label={s.name} value={d.members.some((m) => m.student_id === s.id)} onChange={(on) => set({ members: on ? [...d.members, { student_id: s.id, role: "" }] : d.members.filter((m) => m.student_id !== s.id) })} />)}
      {d.members.length > 1 ? d.members.map((m) => <Fld key={m.student_id} label={tr("wp6.227", { p1: (studs.data ?? []).find((s) => s.id === m.student_id)?.name ?? "" })} value={m.role} onChange={(v) => set({ members: d.members.map((x) => (x.student_id === m.student_id ? { ...x, role: v } : x)) })} />) : null}
      <Button title={tr("wp6.226")} disabled={busy || d.title.trim().length < 3 || !d.members.length} onPress={() => void run(async () => { const id = await rpc<string>("gt_work_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: d }); close(id); }, tr("wp6.225"))} />
      {node}
    </SSubPage>
  );
};

type Picked = { key: string; uri: string; name: string; mime: string; size: number };
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const WorkAttach: React.FC<{ w: Work; busy: boolean; run: (fn: () => Promise<unknown>, ok: string, after?: () => void) => Promise<unknown>; after: () => void }> = ({ w, busy, run, after }) => {
  const [files, setFiles] = useState<Picked[]>([]); const [titles, setTitles] = useState<Record<string, string>>({}); const [msg, setMsg] = useState("");
  const add = (r: Picked[] | "denied") => { if (r === "denied") { setMsg(tr("wp6.224")); return; } const ok = r.filter((f) => TYPES.includes(f.mime)); setMsg(ok.length < r.length ? tr("wp6.223") : ""); setFiles((x) => [...x, ...ok].slice(0, 20)); };
  return (
    <FormBox title={tr("wp6.222")}>
      {msg ? <Note tone="amber">{msg}</Note> : null}
      <StaffActions>
        <Button title={tr("wp6.221")} variant="secondary" onPress={() => void pickImages(true).then(add)} />
        <Button title={tr("wp6.220")} variant="secondary" onPress={() => void pickImages(false).then(add)} />
        <Button title={tr("wp6.219")} variant="secondary" onPress={() => void pickDocuments().then((r) => add(r as Picked[]))} />
        <Button title={tr("wp6.218")} variant="secondary" onPress={() => void pickEdited(true).then(add)} />
      </StaffActions>
      {files.map((f) => (
        <FormBox key={f.key}>
          <Note>{f.name}</Note>
          <Fld label={tr("wp6.217")} value={titles[f.key] ?? ""} onChange={(v) => setTitles({ ...titles, [f.key]: v })} />
          <StaffActions>
            <Button title={tr("wp6.216")} variant="secondary" disabled={files[0] === f} onPress={() => setFiles((x) => { const i = x.indexOf(f); if (i < 1) return x; const n = [...x]; [n[i - 1], n[i]] = [n[i]!, n[i - 1]!]; return n; })} />
            <Button title={tr("wp6.215")} variant="secondary" disabled={files[files.length - 1] === f} onPress={() => setFiles((x) => { const i = x.indexOf(f); if (i < 0 || i >= x.length - 1) return x; const n = [...x]; [n[i + 1], n[i]] = [n[i]!, n[i + 1]!]; return n; })} />
            <RotateButtons page={f} onRotated={async (d) => { try { const r = await rotatePage(f, d); setFiles((x) => x.map((y) => (y.key === f.key ? r : y))); } catch { /* تعذّر التدوير */ } }} />
            <Button title={tr("wp6.214")} variant="secondary" onPress={() => setFiles((x) => x.filter((y) => y.key !== f.key))} />
          </StaffActions>
        </FormBox>
      ))}
      {files.length ? <Button title={tr("wp6.213", { p1: ltr(files.length) })} disabled={busy} onPress={() => void run(async () => {
        const r = await rpc<{ files: { path: string }[] }>("gt_work_attach", { _id: w.id, _files: files.map((x) => ({ name: x.name, mime: x.mime, size: x.size, title: titles[x.key] ?? "" })) });
        let failed = 0;
        for (const [i, f] of r.files.entries()) { try { await uploadStored(f.path, files[i]!.uri, files[i]!.mime); } catch { failed += 1; } }
        if (failed) throw new Error(tr("wp6.212", { failed }));
        setFiles([]); setTitles({});
      }, tr("wp6.211"), after)} /> : null}
      <Note>{tr("wp6.210")}</Note>
    </FormBox>
  );
};

/* ───────────── ملف الطالب ───────────── */
type SFile = { student: GtStudentRow; coord: boolean; nominations: { id: string; no: number; domains: string[]; status: string; decision_reason: string | null; year: string | null; indicator_count: number }[]; measures: { id: string; name: string; issuer: string; taken_on: string; result: string; verified: boolean; note: string | null; by: string | null }[] | null; plans: { id: string; no: number; title: string; status: string; goals: number; activities: number; achieved: number; acts_done: number; last: string | null }[] };
export const StudentFile: React.FC<{ school: string; id: string; onBack: () => void; openPlan: (id: string) => void }> = ({ school, id, onBack, openPlan }) => {
  const f = useLoad(() => rpc<SFile>("gt_student_file", { _school: school, _student: id }), [school, id]);
  const { busy, run, node } = useRunner();
  const [add, setAdd] = useState(false); const [m, setM] = useState({ name: "", issuer: "", taken_on: schoolDay(), result: "", verified: false, note: "" });
  const d = f.data;
  useBack(onBack, []);
  return (
    <SSubPage title={d ? tr("wp6.209", { name: d.student.name }) : tr("wp6.208")} subtitle={d ? joinList([d.student.stage, d.student.grade, d.student.section]) : ""} onBack={onBack} refreshing={f.loading} onRefresh={f.reload}>
      {f.error ? <Note tone="danger">{tr("wp6.207")}</Note> : !d ? null : (
        <>
          <Note>{`${CARE_LABEL[d.student.care] ?? d.student.care}${d.student.domains.length ? ` · ${d.student.domains.map((x) => GT_DOMAINS[x]).join(tr("wp6.019"))}` : ""}`}</Note>
          <Sub>{tr("wp6.206")}</Sub>
          {d.nominations.length ? d.nominations.map((n) => <Note key={n.id}>{tr("wp6.205", { p1: ltr(`TAL-${String(n.no).padStart(4, "0")}`), p2: GT_STATUS[n.status] ?? n.status, p3: n.domains.map((x) => GT_DOMAINS[x]).join(tr("wp6.019")), p4: n.year ? ` · ${n.year}` : "", p5: ltr(n.indicator_count), p6: n.decision_reason ? ` — ${n.decision_reason}` : "" })}</Note>) : <Note>{tr("wp6.204")}</Note>}
          <Sub>{tr("wp6.179")}</Sub>
          {d.plans.length ? d.plans.map((p) => <StaffRow key={p.id} icon={ClipboardList} tone="mint" title={p.title} onPress={() => openPlan(p.id)} lines={[PLAN_STATUS[p.status] ?? p.status, tr("wp6.203", { p1: ltr(`${p.achieved}/${p.goals}`), p2: ltr(`${p.acts_done}/${p.activities}`) }), p.last ? tr("wp6.150", { p1: ltr(p.last) }) : null]} />) : <Note>{tr("wp6.202")}</Note>}
          <Sub>{tr("wp6.201")}</Sub>
          {d.measures === null ? <Note>{tr("wp6.200")}</Note> : (
            <>
              {d.measures.length ? d.measures.map((x) => <Note key={x.id}>{`${x.name} — ${x.result} · ${x.issuer} · ${ltr(x.taken_on)} · ${x.verified ? tr("wp6.199") : tr("wp6.024")}`}</Note>) : <Note>{tr("wp6.198")}</Note>}
              {d.coord ? (!add ? <Button title={tr("wp6.197")} variant="secondary" onPress={() => setAdd(true)} /> : (
                <FormBox title={tr("wp6.196")}>
                  <Fld label={tr("wp6.195")} value={m.name} onChange={(v) => setM({ ...m, name: v })} />
                  <Fld label={tr("wp6.194")} value={m.issuer} onChange={(v) => setM({ ...m, issuer: v })} />
                  <DateField label={tr("wp6.193")} value={m.taken_on} max={schoolDay()} onChange={(v) => setM({ ...m, taken_on: v })} />
                  <Fld label={tr("wp6.192")} value={m.result} onChange={(v) => setM({ ...m, result: v })} />
                  <Toggle label={tr("wp6.191")} value={m.verified} onChange={(v) => setM({ ...m, verified: v })} />
                  <StaffActions>
                    <Button title={tr("wp6.190")} disabled={busy || !m.name.trim() || !m.result.trim()} onPress={() => void run(async () => { await rpc("gt_measure_save", { _school: school, _student: id, _p: m }); setAdd(false); }, tr("wp6.189"), f.reload)} />
                    <Button title={tr("wp6.188")} variant="secondary" onPress={() => setAdd(false)} />
                  </StaffActions>
                </FormBox>
              )) : null}
            </>
          )}
        </>
      )}
      {node}
    </SSubPage>
  );
};

export { VERIFY };

/* ───────────── عرض الطالب/ولي الأمر (gt_family، gt_consent، gt_family_note) ───────────── */
const FL = (k: keyof typeof PART_LABELS, v: string) => (PART_LABELS[k] as Record<string, string>)[v] ?? v;
/** يُعرض في ملف الابن/الابنة (طالب أو ولي أمر موثّق)؛ الخادم يتحقق من الربط. غير مركّب في مسارات الموظفين. */
export const FamilyGifted: React.FC<{ studentId: string }> = ({ studentId }) => {
  const f = useLoad(() => rpc<FamilyFile>("gt_family", { _student: studentId }), [studentId]);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const [kind, setKind] = useState("note"); const [body, setBody] = useState(""); const [url, setUrl] = useState(""); const [tried, setTried] = useState(false);
  const d = f.data;
  if (f.error) return <Note tone="danger">{tr("wp6.187")}</Note>;
  if (!d) return null;
  const guardian = d.viewer === "guardian";
  const issues = familyNoteIssues(kind, body, url);
  const decide = async (pid: string, dec: "granted" | "refused" | "ack") => {
    if (dec !== "ack" && !(await ask.confirm(dec === "granted" ? tr("wp6.186") : tr("wp6.185")))) return;
    await run(() => rpc("gt_consent", { _program: pid, _student: studentId, _decision: dec }), dec === "ack" ? tr("wp6.184") : tr("wp6.183"), f.reload);
  };
  const empty = !d.domains.length && !d.plans.length && !d.programs.length && !d.works.length;
  return (
    <>
      <Note>{tr("wp6.182")}</Note>
      {empty && !d.notes.length ? <Note>{tr("wp6.181")}</Note> : null}
      {d.domains.length ? <Note>{tr("wp6.180", { p1: d.domains.map((x) => GT_DOMAINS[x] ?? x).join(tr("wp6.019")) })}</Note> : null}
      <Sub>{tr("wp6.179")}</Sub>
      {d.plans.length ? d.plans.map((p) => (
        <FormBox key={p.id} title={p.title}>
          <Note>{`${PLAN_STATUS[p.status] ?? p.status} · ${ltr(p.start_date ?? "—")} ${flowArrow()} ${ltr(p.end_date ?? "—")}`}</Note>
          {p.goals.map((g, i) => <Note key={i}>{`${i + 1}. ${g.text} · ${GOAL_STATUS[g.status] ?? g.status}${g.due ? ` · ${tr("wp6.178", { p1: ltr(g.due) })}` : ""}`}</Note>)}
          {p.activities.length ? <Note>{p.activities.map((a) => `${ACT_TYPES[a.type] ?? ""}: ${a.title}${a.done ? " ✓" : ""}`).join("\n")}</Note> : null}
          <Note>{tr("wp6.177")}</Note>
          {p.close_result ? <Note>{tr("wp6.176", { close_result: p.close_result })}</Note> : null}
        </FormBox>
      )) : <Note>{tr("wp6.175")}</Note>}
      <Sub>{tr("wp6.174")}</Sub>
      {d.programs.length ? d.programs.map((p) => (
        <FormBox key={p.id} title={`${p.title}${p.kind === "external" && p.organizer ? ` · ${p.organizer}` : ""}`}>
          <Note>{tr("wp6.173", { p1: PROG_STATUS[p.status] ?? p.status, p2: ltr(p.starts_on), p3: p.apply_by ? ` · ${tr("wp6.351", { p1: ltr(p.apply_by) })}` : "" })}</Note>
          <Note>{tr("wp6.172", { p1: FL("reg", p.reg), p2: FL("att", p.att), p3: FL("done", p.done), p4: p.needs_consent ? ` · ${tr("wp6.350", { p1: FL("consent", p.consent) })}` : "" })}</Note>
          {p.kind === "external" && p.source_url ? <><Button title={tr("wp6.171")} variant="secondary" onPress={() => openLink(p.source_url!)} /><Note>{tr("wp6.170", { p1: p.verified_on ? `${tr("wp6.349", { p1: ltr(p.verified_on) })} · ` : "" })}</Note></> : null}
          {guardian ? (
            <StaffActions>
              {consentOpen(p) ? <><Button title={tr("wp6.169")} disabled={busy} onPress={() => void decide(p.id, "granted")} /><Button title={tr("wp6.168")} variant="secondary" disabled={busy} onPress={() => void decide(p.id, "refused")} /></> : null}
              {p.status === "open" ? (p.ack_at ? <Note>{tr("wp6.167", { p1: ltr(p.ack_at.slice(0, 10)) })}</Note> : <Button title={tr("wp6.166")} variant="secondary" disabled={busy} onPress={() => void decide(p.id, "ack")} />) : null}
            </StaffActions>
          ) : null}
        </FormBox>
      )) : <Note>{tr("wp6.165")}</Note>}
      <Sub>{tr("wp6.164")}</Sub>
      {d.works.length ? d.works.map((w) => <Note key={w.id}>{`${w.title} · ${WORK_KIND[w.kind] ?? w.kind}${w.event_name ? ` · ${w.event_name}` : ""}${w.event_date ? ` · ${ltr(w.event_date)}` : ""}${w.level ? ` · ${WORK_LEVEL[w.level] ?? w.level}` : ""}${w.result ? ` · ${w.result}` : ""}`}</Note>) : <Note>{tr("wp6.163")}</Note>}
      {d.can_send ? (
        <FormBox title={tr("wp6.162")}>
          <Pick label={tr("wp6.161")} value={kind} options={{ note: tr("wp6.153"), evidence: tr("wp6.160") }} onChange={setKind} />
          <Fld label={tr("wp6.159")} value={body} onChange={setBody} multi />
          {kind === "evidence" || url ? <Fld label={tr("wp6.158")} value={url} onChange={setUrl} ltr /> : null}
          {tried && issues.length ? <Note tone="danger">{issues.join("\n")}</Note> : null}
          <Button title={tr("wp6.157")} disabled={busy} onPress={() => { setTried(true); if (issues.length) return; void run(() => rpc("gt_family_note", { _student: studentId, _kind: kind, _body: body, _url: url }), tr("wp6.156"), () => { setBody(""); setUrl(""); setTried(false); f.reload(); }); }} />
          <Note>{tr("wp6.155")}</Note>
        </FormBox>
      ) : null}
      {d.notes.map((n) => <Note key={n.id}>{`${n.kind === "evidence" ? tr("wp6.154") : tr("wp6.153")} · ${NOTE_STATUS[n.status] ?? n.status}: ${n.body}${n.review_note ? ` — ${n.review_note}` : ""}`}</Note>)}
      {node}{ask.node}
    </>
  );
};
