// المعلمون والتطوير المهني. مصدر الويب: src/components/supervision/{pd,pd-teachers,pd-plans,pd-programs,pd-model}.tsx
// الصلاحيات: sv4_* على الخادم (can_review, can_edit, can_work, can_approve, can_revise, can_verify, can_manage) + sv_me لإنشاء برنامج.
// الشواهد: sv-evidence (دالة الحافة) عبر Evidence.tsx. إفادة الحضور تُصدَّر عبر useExport (Excel/PDF/CSV).
import React, { useState } from "react";
import { Linking, View } from "react-native";
import { BookOpenCheck, GraduationCap, Award, UserRound } from "../../../../lib/icons";
import { SChips, SSearch, SSection } from "../../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../../components/ui";
import { DateField } from "../../../../components/DateField";
import { TimeField } from "../../../../components/TimeField";
import { SelectField } from "../../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../../components/staff/StaffKit";
import { openEvidence, pickAndUploadEvidence } from "./Evidence";
import { rpc } from "../../../../api/staff-eval";
import { useLoad } from "../../../../hooks/useLoad";
import { ltr, shareTable } from "../kit";
import { opts, Tog, useUid } from "./ui";
import { fromRiyadh, riyadhText, type SvMe } from "./model";
import * as M from "./pdmodel";
import type { Activity, DevPlan, Enrollment, Feedback, Goal, Need, Outcome, PdFilter, PdMeeting, PdTeacher, PdView, PlanData, Program } from "./pdmodel";
import { useT, t as tg } from "../../../../i18n";
import { useTheme, useThemedStyles, type Theme } from "../../../../theme/ThemeProvider";
import { lkList } from "../lazyT";

type Data = { teachers: PdTeacher[]; needs: Need[]; plans: DevPlan[]; programs: Program[]; meetings: PdMeeting[] };
const ptone = (s: string): StaffTone => (s === "approved" || s === "accepted" || s === "completed" || s === "open" ? "mint" : s === "needs_info" || s === "declined" || s === "cancelled" ? "danger" : s === "submitted" || s === "proposed" ? "blue" : "muted");

export function TeachersDevelopment({ org, me, initialView, openId }: { org: string; me: SvMe; initialView?: PdView; openId?: string }) { const tr = useT(); const th = useTheme();
  const teachers = useLoad(() => rpc<PdTeacher[]>("sv4_teacher_list", { _org: org }), [org]);
  const needs = useLoad(() => rpc<Need[]>("sv4_need_list", { _org: org }), [org]);
  const plans = useLoad(() => rpc<DevPlan[]>("sv4_plan_list", { _org: org }), [org]);
  const programs = useLoad(() => rpc<Program[]>("sv4_program_list", { _org: org }), [org]);
  const meetings = useLoad(() => rpc<PdMeeting[]>("sv4_meeting_list", { _org: org }).catch(() => [] as PdMeeting[]), [org]);
  const ind = useLoad(() => rpc<{ needs_open: number; needs_accepted: number; plans_review: number; plans_approved: number; programs_open: number; verified_hours: number }>("sv4_indicators", { _org: org }), [org]);
  const [view, setView] = useState<PdView>(initialView ?? "teachers"); const [f, setF] = useState<PdFilter>({}); const [openPlan, setOpenPlan] = useState<string | undefined>(openId);
  const reloadAll = () => { teachers.reload(); needs.reload(); plans.reload(); programs.reload(); meetings.reload(); ind.reload(); };
  const loading = teachers.loading || needs.loading || plans.loading || programs.loading;
  const err = teachers.error || needs.error || plans.error || programs.error;
  const d: Data = { teachers: teachers.data ?? [], needs: needs.data ?? [], plans: plans.data ?? [], programs: programs.data ?? [], meetings: meetings.data ?? [] };
  const spec = Object.fromEntries(d.teachers.map((t) => [t.id, t.specialization])); const specs = [...new Set(d.teachers.map((t) => t.specialization).filter(Boolean))] as string[];
  const fd: Data = { ...d, needs: M.filterNeeds(d.needs, M.statusFor(view, "teachers", f), spec), plans: M.filterPlans(d.plans, M.statusFor(view, "devplans", f), spec), programs: M.filterPrograms(d.programs, M.statusFor(view, "programs", f)),
    teachers: d.teachers.filter((t) => (!f.school || t.school_id === f.school) && (!f.teacher || t.id === f.teacher) && (!f.specialty || t.specialization === f.specialty)),
    meetings: d.meetings.filter((m) => (!f.school || m.school_id === f.school) && (!f.from || M.riyadhDay(m.starts_at) >= f.from) && (!f.to || M.riyadhDay(m.starts_at) <= f.to)) };
  const names = { school: me.schools.find((x) => x.id === f.school)?.name, teacher: d.teachers.find((t) => t.id === f.teacher)?.name };
  const statusOpts = view === "teachers" ? M.NEED_STATUS : view === "devplans" ? M.PLAN_STATUS : M.PROG_STATUS;
  const exportReport = (k: M.PdReport) => {
    const filters = M.reportFilters(k, view, f, names);
    if (k === "dev") return shareTable(tr("wp4.pd.1"), filters, M.DEV_HEAD, M.devReport(fd.teachers, fd.needs, fd.plans, fd.programs, {}));
    if (k === "needs") return shareTable(tr("wp4.pd.2"), filters, M.NEED_HEAD, M.needRows(fd.needs));
    if (k === "programs") return shareTable(tr("wp4.pd.3"), filters, M.PROG_HEAD, M.programRows(fd.programs));
    return shareTable(tr("wp4.pd.4"), filters, M.MEET_HEAD, M.meetingRows(fd.meetings));
  };
  if (view === "devplans" && openPlan) {
    const cur = d.plans.find((p) => p.id === openPlan);
    if (cur) return <PlanDetail key={cur.id + cur.rev} plan={cur} d={d} me={me} onBack={() => setOpenPlan(undefined)} onOpen={setOpenPlan} reload={reloadAll} />;
  }
  return (
    <>
      <SChips items={(Object.keys(M.PD_VIEWS) as PdView[]).map((k) => ({ key: k, label: M.PD_VIEWS[k] }))} value={view} onChange={(v) => { setView(v as PdView); setF((x) => ({ ...x, status: "" })); }} label={tr("wp4.sup.7")} />
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.pd.220")}</AppText>
      {ind.data ? <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.pd.221", { n1: ltr(ind.data.needs_open), n2: ltr(ind.data.needs_accepted), n3: ltr(ind.data.plans_review), n4: ltr(ind.data.plans_approved), n5: ltr(ind.data.programs_open), n6: ltr(ind.data.verified_hours) })}</AppText> : null}
      <SelectField label={tr("wp4.evl.21")} value={f.school ?? ""} options={[{ value: "", label: tr("wp4.lo.4") }, ...me.schools.map((s) => ({ value: s.id, label: s.name }))]} onChange={(v) => setF({ ...f, school: v, teacher: "" })} />
      <SelectField label={tr("wp4.rpt.163")} value={f.specialty ?? ""} options={[{ value: "", label: tr("wp4.pd.5") }, ...specs.map((s) => ({ value: s, label: s }))]} onChange={(v) => setF({ ...f, specialty: v })} />
      <SelectField label={tr("wp4.evl.20")} value={f.teacher ?? ""} options={[{ value: "", label: tr("wp4.pd.6") }, ...d.teachers.filter((t) => !f.school || t.school_id === f.school).map((t) => ({ value: t.id, label: t.name }))]} onChange={(v) => setF({ ...f, teacher: v })} />
      <SelectField label={tr("wp4.evl.88")} value={f.status ?? ""} options={opts(statusOpts, tr("wp4.lo.177"))} onChange={(v) => setF({ ...f, status: v })} />
      <DateField label={tr("wp4.pd.7")} value={f.from ?? ""} onChange={(v) => setF({ ...f, from: v })} placeholder={tr("wp4.vis.30")} />
      <DateField label={tr("wp4.pd.8")} value={f.to ?? ""} onChange={(v) => setF({ ...f, to: v })} placeholder={tr("wp4.vis.30")} />
      <StaffActions><Button title={tr("wp4.pd.9")} variant="ghost" onPress={() => setF({})} /></StaffActions>
      <SSection title={tr("wp4.pd.10")} />
      <StaffActions>{([["dev", tr("wp4.pd.11")], ["needs", tr("wp4.pd.12")], ["programs", tr("wp4.pd.13")], ["meetings", tr("wp4.pd.14")]] as const).map(([k, l]) => <Button key={k} title={l} variant="secondary" onPress={() => void exportReport(k)} />)}</StaffActions>
      {err ? <Notice tone="error">{tr("wp4.pd.222")}</Notice> : loading ? <Notice tone="info">{tr("wp4.evl.122")}</Notice> : view === "teachers" ? <PdTeachers me={me} d={d} fd={fd} reload={reloadAll} /> : view === "devplans" ? <PdPlans d={d} fd={fd} onOpen={setOpenPlan} reload={reloadAll} /> : <PdPrograms me={me} d={d} fd={fd} reload={reloadAll} />}
    </>
  );
}

type Profile = { id: string; name: string; school_id: string; school: string; specialization: string | null; department: string | null; internal_visible: boolean; courses: { id: string; name: string }[]; visits: { id: string; kind: string; starts_at: string; state: string; purpose: string }[]; recommendations: { id: string; no: number; action: string; due: string; state: string }[]; needs: Need[]; plans: { id: string; version: number; status: string; goals: number; activities: number }[]; programs: { id: string; title: string; status: string; hours: number }[]; evidence: number };

function PdTeachers({ me, d, fd, reload }: { me: SvMe; d: Data; fd: Data; reload: () => void }) { const tr = useT();
  const [sel, setSel] = useState<string | null>(fd.teachers.length === 1 ? fd.teachers[0]!.id : null); const [q, setQ] = useState("");
  if (sel) return <TeacherProfile key={sel} id={sel} me={me} onBack={() => setSel(null)} reload={reload} />;
  if (!d.teachers.length) return <Notice tone="info">{tr("wp4.pd.223")}</Notice>;
  return (
    <>
      <SSearch value={q} onChange={setQ} placeholder={tr("wp4.pd.15")} label={tr("wp4.pd.16")} />
      {fd.teachers.filter((t) => !q || t.name.includes(q)).map((t) => <StaffRow key={t.id} icon={UserRound} title={t.name} onPress={() => setSel(t.id)} lines={[`${t.school} · ${t.specialization ?? tr("wp4.pd.17")}`]} />)}
      <NeedsBoard needs={fd.needs} title={tr("wp4.pd.18")} reload={reload} />
    </>
  );
}

function TeacherProfile({ id, me, onBack, reload }: { id: string; me: SvMe; onBack: () => void; reload: () => void }) { const tr = useT(); const th = useTheme();
  const p = useLoad(() => rpc<Profile>("sv4_teacher_profile", { _teacher: id }), [id]);
  const [adding, setAdding] = useState(false);
  const back = <StaffActions><Button title={tr("wp4.pd.19")} variant="ghost" onPress={onBack} /></StaffActions>;
  if (!p.data) return <View style={{ gap: 8 }}>{back}<Notice tone={p.error ? "error" : "info"}>{p.error ? tr("wp4.pd.20") : tr("wp4.evl.122")}</Notice></View>;
  const t = p.data; const self = me.schools.some((s) => s.id === t.school_id && s.teacher) && !t.internal_visible;
  const Sec = ({ title, n, children }: { title: string; n: number; children: React.ReactNode }) => (
    <View style={{ gap: 4 }}><SSection title={`${title} (${ltr(n)})`} />{n ? children : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.pd.224")}</AppText>}</View>
  );
  const L = ({ s }: { s: string }) => <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{s}</AppText>;
  return (
    <View style={{ gap: 10 }}>
      {back}
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{t.name}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.pd.225", { n1: t.school, n2: t.specialization ?? tr("wp4.pd.17"), n3: t.department ? ` · ${t.department}` : "" })} {t.courses.length ? t.courses.map((c) => c.name).join(tr("wp4.sup.41")) : tr("wp4.pd.21")}{tr("wp4.pd.226", { n1: t.internal_visible ? tr("wp4.pd.22") : tr("wp4.pd.23"), n2: ltr(t.evidence) })}</AppText>
      <Sec title={tr("wp4.vis.37")} n={t.visits.length}>{t.visits.map((v) => <L key={v.id} s={`${riyadhText(v.starts_at)} · ${v.kind === "peer" ? tr("wp4.vis.6") : tr("wp4.pd.24")} · ${({ scheduled: tr("wp4.vis.3"), executed: tr("wp4.pd.25"), cancelled: tr("wp4.rpt.82") } as Record<string, string>)[v.state] ?? v.state}`} />)}</Sec>
      <Sec title={tr("wp4.pd.26")} n={t.recommendations.length}>{t.recommendations.map((r) => <L key={r.id} s={`${r.no}. ${r.action} — ${r.state}`} />)}</Sec>
      <Sec title={tr("wp4.pd.27")} n={t.plans.length}>{t.plans.map((x) => <L key={x.id} s={tr("wp4.pd.28", { n1: x.version, n2: M.PLAN_STATUS[x.status], n3: x.goals, n4: x.activities })} />)}</Sec>
      <Sec title={tr("wp4.pd.29")} n={t.programs.length}>{t.programs.map((g) => <L key={g.id} s={tr("wp4.pd.30", { n1: g.title, n2: M.ENROLL[g.status] ?? g.status, n3: g.hours })} />)}</Sec>
      <SSection title={tr("wp4.pd.31")} />
      {adding ? <NeedForm teacher={t.id} school={t.school_id} self={self} visits={t.visits} recs={t.recommendations} onDone={() => { setAdding(false); p.reload(); reload(); }} /> : <StaffActions><Button title={self ? tr("wp4.pd.32") : tr("wp4.pd.33")} onPress={() => setAdding(true)} /></StaffActions>}
      <NeedsBoard needs={t.needs} reload={() => { p.reload(); reload(); }} />
    </View>
  );
}

function NeedForm({ teacher, school, self, visits, recs, onDone }: { teacher: string; school: string; self: boolean; visits: Profile["visits"]; recs: Profile["recommendations"]; onDone: () => void }) { const tr = useT();
  const [v, setV] = useState({ domain: "", description: "", source: self ? "teacher_request" : "visit", source_ref: "", source_note: "", priority: "medium", priority_reason: "", expected_outcome: "", internal_note: "" });
  const { busy, run, node } = useRunner(); const set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const refs = v.source === "visit" ? visits.map((x) => ({ value: x.id, label: `${riyadhText(x.starts_at)} — ${x.purpose}` })) : v.source === "recommendation" ? recs.map((r) => ({ value: r.id, label: `${r.no}. ${r.action}` })) : [];
  return (
    <View style={{ gap: 8 }}>
      {node}
      <TextField label={tr("wp4.pd.34")} value={v.domain} onChangeText={set("domain")} />
      <SelectField label={tr("wp4.pd.35")} value={v.source} options={Object.entries(M.NEED_SOURCE).filter(([k]) => (self ? k === "teacher_request" : k !== "teacher_request")).map(([value, label]) => ({ value, label }))} onChange={self ? () => undefined : set("source")} />
      <TextField label={tr("wp4.pd.36")} value={v.description} onChangeText={set("description")} multiline />
      {!self ? <>{refs.length ? <SelectField label={tr("wp4.rpt.91")} value={v.source_ref} options={[{ value: "", label: tr("wp4.pd.37") }, ...refs]} onChange={set("source_ref")} /> : null}<TextField label={tr("wp4.pd.38")} value={v.source_note} onChangeText={set("source_note")} /></> : null}
      <SelectField label={tr("wp4.rpt.95")} value={v.priority} options={opts(M.PRIORITY)} onChange={set("priority")} />
      <TextField label={tr("wp4.pd.39")} value={v.priority_reason} onChangeText={set("priority_reason")} />
      <TextField label={tr("wp4.pd.40")} value={v.expected_outcome} onChangeText={set("expected_outcome")} />
      {!self ? <TextField label={tr("wp4.pd.41")} value={v.internal_note} onChangeText={set("internal_note")} multiline /> : null}
      <StaffActions><Button title={tr("wp4.pd.42")} disabled={busy} onPress={() => run(() => rpc("sv4_need_save", { _id: null, _rev: null, _p: { ...v, school_id: school, teacher_id: teacher } }), tr("wp4.pd.43"), onDone)} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={onDone} /></StaffActions>
    </View>
  );
}

function NeedsBoard({ needs, title, reload }: { needs: Need[]; title?: string; reload: () => void }) { const tr = useT(); const th = useTheme();
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const review = async (n: Need, decision: "accepted" | "declined") => {
    const note = decision === "declined" ? await ask.askText({ title: tr("wp4.pd.44"), label: tr("wp4.sup.80"), required: true, text: true }) : null; if (decision === "declined" && !note) return;
    await run(() => rpc("sv4_need_review", { _id: n.id, _rev: n.rev, _decision: decision, _note: note }), decision === "accepted" ? tr("wp4.pd.45") : tr("wp4.pd.46"), reload);
  };
  if (!needs.length) return title ? null : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.pd.227")}</AppText>;
  return (
    <View style={{ gap: 8 }}>
      {title ? <SSection title={title} /> : null}{node}
      {needs.map((n) => (
        <StaffRow key={n.id} icon={GraduationCap} tone={ptone(n.status)} title={`${n.domain} — ${n.teacher}`} chips={[{ label: M.NEED_STATUS[n.status] ?? n.status, tone: ptone(n.status) }]}
          lines={[n.description, tr("wp4.pd.47", { n1: M.NEED_SOURCE[n.source], n2: n.source_note ? ` (${n.source_note})` : "", n3: M.PRIORITY[n.priority], n4: n.priority_reason }), tr("wp4.pd.49", { n1: n.expected_outcome, n2: n.creator, n3: n.reviewer ? tr("wp4.pd.48", { n1: n.reviewer }) : "" }), n.review_note ? tr("wp4.pd.50", { n1: n.review_note }) : null, n.internal_note ? tr("wp4.pd.51", { n1: n.internal_note }) : null, n.plans.length || n.programs.length ? tr("wp4.pd.52", { n1: n.plans.length, n2: n.programs.length }) : null]}>
          {n.can_review ? <StaffActions><Button title={tr("wp4.pd.53")} disabled={busy} onPress={() => review(n, "accepted")} /><Button title={tr("wp4.pd.54")} variant="secondary" disabled={busy} onPress={() => review(n, "declined")} /></StaffActions> : null}
        </StaffRow>
      ))}
      {ask.node}
    </View>
  );
}

function PdPlans({ d, fd, onOpen, reload }: { d: Data; fd: Data; onOpen: (id: string) => void; reload: () => void }) { const tr = useT();
  const [teacher, setTeacher] = useState(""); const { busy, run, node } = useRunner();
  const workTeachers = d.teachers.filter((t) => !t.self);
  return (
    <>
      {node}
      {workTeachers.length ? <><SelectField label={tr("wp4.pd.55")} value={teacher} options={[{ value: "", label: tr("wp4.vis.7") }, ...workTeachers.map((t) => ({ value: t.id, label: `${t.name} — ${t.school}` }))]} onChange={setTeacher} />
        <StaffActions><Button title={tr("wp4.pd.56")} disabled={!teacher || busy} onPress={() => { const t = d.teachers.find((x) => x.id === teacher); if (t) void run(async () => { const id = await rpc<string>("sv4_plan_save", { _id: null, _rev: null, _p: { school_id: t.school_id, teacher_id: t.id, data: { need_ids: [] } } }); reload(); onOpen(id); }, tr("wp4.pd.57")); }} /></StaffActions></> : null}
      {!fd.plans.length ? <Notice tone="info">{tr("wp4.pd.228")}</Notice> : fd.plans.map((p) => (
        <StaffRow key={p.id} icon={BookOpenCheck} tone={ptone(p.status)} title={p.teacher} onPress={() => onOpen(p.id)} chips={[{ label: tr("wp4.pd.58", { n1: M.PLAN_STATUS[p.status], n2: p.version }), tone: ptone(p.status) }]}
          lines={[tr("wp4.pd.59", { n1: p.school, n2: p.data.goals?.length ?? 0, n3: p.data.activities?.length ?? 0 }), tr("wp4.lo.64", { n1: p.author, n2: p.handler ? tr("wp4.pd.60", { n1: p.handler }) : "" })]} />
      ))}
    </>
  );
}

function PlanDetail({ plan, d, me, onBack, onOpen, reload }: { plan: DevPlan; d: Data; me: SvMe; onBack: () => void; onOpen: (id: string) => void; reload: () => void }) { const tr = useT(); const th = useTheme();
  const editable = plan.can_work && (plan.status === "draft" || plan.status === "needs_info");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const act = async (action: "submit" | "approve" | "return") => {
    const text = action === "return" ? await ask.askText({ title: tr("wp4.sup.74"), label: tr("wp4.sup.75"), required: true, text: true }) : null; if (action === "return" && !text) return;
    if (action === "approve" && !(await ask.confirm(tr("wp4.pd.61"), undefined, tr("wp4.pd.62")))) return;
    await run(() => rpc("sv4_plan_act", { _id: plan.id, _rev: plan.rev, _action: action, _text: text }), { submit: tr("wp4.pd.63"), approve: tr("wp4.pd.64"), return: tr("wp4.pd.65") }[action], reload);
  };
  const revise = async () => { const r = await ask.askText({ title: tr("wp4.pd.66"), label: tr("wp4.sup.80"), required: true, text: true }); if (r) await run(async () => { const id = await rpc<string>("sv4_plan_revise", { _id: plan.id, _rev: plan.rev, _reason: r }); reload(); onOpen(id); }, tr("wp4.pd.67")); };
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title={tr("wp4.pd.68")} variant="ghost" onPress={onBack} /></StaffActions>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{tr("wp4.pd.229", { n1: plan.teacher })}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.pd.230", { n1: plan.school, n2: M.PLAN_STATUS[plan.status], n3: ltr(plan.version), n4: plan.author, n5: plan.handler ? tr("wp4.pd.69", { n1: plan.handler }) : "", n6: plan.approver ? tr("wp4.pd.70", { n1: plan.approver }) : "", n7: plan.revision_reason ? tr("wp4.pd.71", { n1: plan.revision_reason }) : "" })}</AppText>
      {plan.needs_reason ? <Notice tone="info">{tr("wp4.pd.231", { n1: plan.needs_reason })}</Notice> : null}
      {node}
      {editable ? <PlanWizard plan={plan} d={d} reload={reload} onSubmit={() => act("submit")} /> : <PlanView plan={plan} />}
      <StaffActions>
        {plan.can_approve ? <><Button title={tr("wp4.pd.72")} disabled={busy} onPress={() => act("approve")} /><Button title={tr("wp4.lo.200")} variant="secondary" disabled={busy} onPress={() => act("return")} /></> : null}
        {plan.can_revise ? <Button title={tr("wp4.pd.73")} variant="secondary" disabled={busy} onPress={revise} /> : null}
      </StaffActions>
      {plan.status !== "superseded" && (me.owner || me.schools.some((s) => s.id === plan.school_id && s.principal)) ? <Handover plan={plan} reload={reload} /> : null}
      {plan.status === "approved" ? <><Activities plan={plan} reload={reload} /><Reviews plan={plan} reload={reload} /></> : null}
      {ask.node}
    </View>
  );
}

function Handover({ plan, reload }: { plan: DevPlan; reload: () => void }) { const tr = useT();
  const [open, setOpen] = useState(false); const [to, setTo] = useState(""); const ask = useStaffAsk(); const { run, node } = useRunner();
  const pool = useLoad(() => (open ? rpc<{ id: string; name: string }[]>("sv4_handover_pool", { _plan: plan.id }) : Promise.resolve([])), [open]);
  if (!open) return <StaffActions><Button title={tr("wp4.sup.87")} variant="ghost" onPress={() => setOpen(true)} /></StaffActions>;
  return (
    <View style={{ gap: 8 }}>{node}
      <SelectField label={tr("wp4.pd.74")} value={to} options={[{ value: "", label: tr("wp4.pd.75") }, ...(pool.data ?? []).map((u) => ({ value: u.id, label: u.name }))]} onChange={setTo} />
      <StaffActions><Button title={tr("wp4.pd.76")} disabled={!to} onPress={async () => { const reason = await ask.askText({ title: tr("wp4.sup.88"), label: tr("wp4.sup.80"), required: true, text: true }); if (reason) await run(() => rpc("sv4_plan_handover", { _id: plan.id, _to: to, _reason: reason }), tr("wp4.pd.77"), () => { setOpen(false); reload(); }); }} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => setOpen(false)} /></StaffActions>
      {ask.node}
    </View>
  );
}

const STEPS = lkList(["wp4.pd.12", "wp4.lo.165", "wp4.pd.78", "wp4.pd.79"]);
function PlanWizard({ plan, d, reload, onSubmit }: { plan: DevPlan; d: Data; reload: () => void; onSubmit: () => void }) { const tr = useT(); const th = useTheme();
  const uid = useUid(); const [rev, setRev] = useState(plan.rev);
  const [data, setData] = useState<PlanData>(() => JSON.parse(JSON.stringify(plan.data)) as PlanData); const [step, setStep] = useState(0); const [dirty, setDirty] = useState(false);
  const { busy, run, node } = useRunner();
  const upd = (x: PlanData) => { setDirty(true); setData(x); };
  const owners = [{ value: plan.teacher_user ?? "", label: tr("wp4.pd.80", { n1: plan.teacher }) }, { value: uid, label: tr("wp4.pd.81") }].filter((o) => o.value);
  const needs = d.needs.filter((n) => n.teacher_id === plan.teacher_id && (n.status === "accepted" || n.status === "linked"));
  const goals = data.goals ?? []; const acts = data.activities ?? []; const missing = M.planMissing(data);
  const setGoal = (i: number, k: keyof Goal, v: string) => upd({ ...data, goals: goals.map((g, j) => (j === i ? { ...g, [k]: v } : g)) });
  const setAct = (i: number, k: keyof Activity, v: string) => upd({ ...data, activities: acts.map((a, j) => (j === i ? { ...a, [k]: v } : a)) });
  const save = () => run(async () => { await rpc("sv4_plan_save", { _id: plan.id, _rev: rev, _p: { data } }); setRev(rev + 1); setDirty(false); reload(); }, tr("wp4.evl.83"));
  return (
    <View style={{ gap: 10 }}>
      <SChips items={STEPS.map((s, i) => ({ key: String(i), label: `${ltr(i + 1)}. ${s}` }))} value={String(step)} onChange={(v) => setStep(Number(v))} label={tr("wp4.pd.82")} />
      {node}
      {step === 0 ? (needs.length ? needs.map((n) => <Tog key={n.id} label={`${n.domain}: ${n.description}`} on={data.need_ids?.includes(n.id) ?? false} yes={tr("wp4.pd.83")} no={tr("wp4.pd.84")} set={(on) => upd({ ...data, need_ids: on ? [...(data.need_ids ?? []), n.id] : (data.need_ids ?? []).filter((x) => x !== n.id) })} />) : <Notice tone="info">{tr("wp4.pd.232")}</Notice>) : null}
      {step === 1 ? <>
        {goals.map((g, i) => (
          <View key={i} style={{ gap: 8 }}><SSection title={tr("wp4.pd.85", { n1: ltr(i + 1) })} />
            <TextField label={tr("wp4.pd.86")} value={g.goal} onChangeText={(v) => setGoal(i, "goal", v)} /><TextField label={tr("wp4.pd.87")} value={g.indicator} onChangeText={(v) => setGoal(i, "indicator", v)} />
            <TextField label={tr("wp4.pd.88")} value={g.baseline ?? ""} onChangeText={(v) => setGoal(i, "baseline", v)} /><TextField label={tr("wp4.pd.89")} value={g.target} onChangeText={(v) => setGoal(i, "target", v)} />
            <DateField label={tr("wp4.lo.162")} value={g.due} onChange={(v) => setGoal(i, "due", v)} /><SelectField label={tr("wp4.rpt.139")} value={g.owner} options={owners} onChange={(v) => setGoal(i, "owner", v)} placeholder={tr("wp4.rpt.139")} />
            <StaffActions><Button title={tr("wp4.pd.90")} variant="ghost" onPress={() => upd({ ...data, goals: goals.filter((_, j) => j !== i) })} /></StaffActions></View>
        ))}
        <StaffActions><Button title={tr("wp4.pd.91")} variant="secondary" onPress={() => upd({ ...data, goals: [...goals, { goal: "", indicator: "", baseline: "", target: "", due: "", owner: plan.teacher_user ?? "" }] })} /></StaffActions></> : null}
      {step === 2 ? <>
        {acts.map((a, i) => (
          <View key={i} style={{ gap: 8 }}><SSection title={tr("wp4.pd.92", { n1: ltr(i + 1) })} />
            <SelectField label={tr("wp4.rpt.132")} value={a.type} options={opts(M.ACT_TYPE)} onChange={(v) => setAct(i, "type", v)} placeholder={tr("wp4.rpt.132")} /><TextField label={tr("wp4.rpt.92")} value={a.title} onChangeText={(v) => setAct(i, "title", v)} />
            <DateField label={tr("wp4.lo.162")} value={a.due} onChange={(v) => setAct(i, "due", v)} /><SelectField label={tr("wp4.rpt.139")} value={a.owner} options={owners} onChange={(v) => setAct(i, "owner", v)} placeholder={tr("wp4.rpt.139")} />
            <StaffActions><Button title={tr("wp4.pd.93")} variant="ghost" onPress={() => upd({ ...data, activities: acts.filter((_, j) => j !== i) })} /></StaffActions></View>
        ))}
        <StaffActions><Button title={tr("wp4.pd.94")} variant="secondary" onPress={() => upd({ ...data, activities: [...acts, { type: "", title: "", due: "", owner: plan.teacher_user ?? "" }] })} /></StaffActions></> : null}
      {step === 3 ? (missing.length ? <Notice tone="error">{missing.join("\n")}</Notice> : <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.pd.233")}</AppText>) : null}
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.pd.234")}</AppText>
      <StaffActions><Button title={tr("wp4.lo.58")} disabled={!dirty || busy} onPress={save} />{step > 0 ? <Button title={tr("wp4.pd.95")} variant="ghost" onPress={() => setStep(step - 1)} /> : null}{step < 3 ? <Button title={tr("wp4.pd.96")} variant="ghost" onPress={() => setStep(step + 1)} /> : null}<Button title={tr("wp4.sup.72")} variant="secondary" disabled={busy || dirty || !!missing.length} onPress={onSubmit} /></StaffActions>
    </View>
  );
}

function PlanView({ plan }: { plan: DevPlan }) { const tr = useT(); const th = useTheme();
  const L = ({ s }: { s: string }) => <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{s}</AppText>;
  return (
    <View style={{ gap: 6 }}>
      <SSection title={tr("wp4.pd.97")} />{plan.needs.map((n) => <L key={n.id} s={`• ${n.domain} — ${n.description}`} />)}
      <SSection title={tr("wp4.lo.165")} />{(plan.data.goals ?? []).map((g, i) => <L key={i} s={tr("wp4.pd.99", { n1: i + 1, n2: g.goal, n3: g.indicator, n4: g.baseline || tr("wp4.pd.98"), n5: g.target, n6: g.due })} />)}
      <SSection title={tr("wp4.pd.100")} />{(plan.data.activities ?? []).map((a, i) => <L key={i} s={`${i + 1}. ${M.ACT_TYPE[a.type] ?? a.type}: ${a.title} · ${a.due}`} />)}
    </View>
  );
}

function Activities({ plan, reload }: { plan: DevPlan; reload: () => void }) { const tr = useT(); const th = useTheme();
  const uid = useUid(); const [edit, setEdit] = useState<{ idx: number; state: string; note: string } | null>(null); const { busy, run, node } = useRunner();
  const files = useLoad(() => rpc<{ id: string; name: string; activity_idx: number; uploader: string }[]>("sv4_file_list", { _plan: plan.id }), [plan.id]);
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.pd.101")} />
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.pd.235")}</AppText>
      {node}
      {(plan.data.activities ?? []).map((a, i) => {
        const last = M.lastState(plan.progress, i); const mine = a.owner === uid || plan.is_teacher;
        const states = [...(mine || plan.can_work ? ["ongoing", "submitted", "blocked"] : []), ...(plan.can_verify && a.owner !== uid ? ["completed", "reopened"] : [])];
        return (
          <StaffRow key={i} icon={BookOpenCheck} tone={last ? ptone(last.state) : "muted"} title={`${ltr(i + 1)}. ${M.ACT_TYPE[a.type] ?? a.type}: ${a.title}`}
            lines={[a.due, last ? M.ACT_STATE[last.state] : tr("wp4.pd.102"), last?.note ? `${last.note} — ${last.actor}` : null, ...(files.data ?? []).filter((f) => f.activity_idx === i).map((f) => tr("wp4.pd.103", { n1: f.name, n2: f.uploader }))]}>
            {(files.data ?? []).filter((f) => f.activity_idx === i).map((f) => <StaffActions key={f.id}><Button title={tr("wp4.pd.104", { n1: f.name })} variant="ghost" disabled={busy} onPress={() => run(() => openEvidence(f.id), tr("wp4.pd.105"))} /></StaffActions>)}
            {edit?.idx === i ? (
              <View style={{ gap: 8 }}>
                <SelectField label={tr("wp4.evl.88")} value={edit.state} options={states.map((s) => ({ value: s, label: M.ACT_STATE[s]! }))} onChange={(v) => setEdit({ ...edit, state: v })} />
                <TextField label={tr("wp4.pd.106")} value={edit.note} onChangeText={(v) => setEdit({ ...edit, note: v })} multiline />
                <StaffActions><Button title={tr("wp4.lo.28")} disabled={busy} onPress={() => run(() => rpc("sv4_activity_update", { _plan: plan.id, _idx: i, _state: edit.state, _note: edit.note }), tr("wp4.pd.107"), () => { setEdit(null); reload(); })} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
              </View>
            ) : states.length ? <StaffActions><Button title={tr("wp4.pd.108")} variant="secondary" onPress={() => setEdit({ idx: i, state: states[0]!, note: "" })} />{mine || plan.can_work ? <Button title={tr("wp4.pd.109")} variant="secondary" disabled={busy} onPress={() => run(() => pickAndUploadEvidence((f) => rpc<{ id: string }>("sv4_file_create", { _p: { dev_plan_id: plan.id, activity_idx: i, name: f.name, mime: f.mime, size: f.size } })), tr("wp4.pd.110"), files.reload)} /> : null}</StaffActions> : null}
          </StaffRow>
        );
      })}
    </View>
  );
}

function Reviews({ plan, reload }: { plan: DevPlan; reload: () => void }) { const tr = useT(); const th = useTheme();
  const [v, setV] = useState({ held_on: "", notes: "", impact: "not_measured", evidence: "", teacher_visible: false }); const { busy, run, node } = useRunner();
  const blocked = M.impactNeedsEvidence(v.impact, v.evidence);
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.pd.111")} />{node}
      {plan.reviews.map((r) => <AppText key={r.id} color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{r.held_on} · {r.notes} · {M.impactLine(r.impact, r.evidence)} — {r.author}{r.teacher_visible ? tr("wp4.pd.112") : ""}</AppText>)}
      {plan.can_verify ? <>
        <DateField label={tr("wp4.pd.113")} value={v.held_on} onChange={(x) => setV({ ...v, held_on: x })} />
        <SelectField label={tr("wp4.pd.114")} value={v.impact} options={opts(M.IMPACT)} onChange={(x) => setV({ ...v, impact: x })} />
        <TextField label={tr("wp4.pd.115")} value={v.notes} onChangeText={(x) => setV({ ...v, notes: x })} multiline />
        <TextField label={tr("wp4.pd.116")} value={v.evidence} onChangeText={(x) => setV({ ...v, evidence: x })} />
        {blocked ? <Notice tone="error">{tr("wp4.pd.236")}</Notice> : null}
        <Tog label={tr("wp4.pd.117")} on={v.teacher_visible} set={(x) => setV({ ...v, teacher_visible: x })} yes={tr("wp4.pd.118")} no={tr("wp4.pd.119")} />
        <StaffActions><Button title={tr("wp4.pd.120")} disabled={blocked || busy || !v.held_on} onPress={() => run(() => rpc("sv4_plan_review_save", { _plan: plan.id, _p: v }), tr("wp4.pd.121"), () => { setV({ held_on: "", notes: "", impact: "not_measured", evidence: "", teacher_visible: false }); reload(); })} /></StaffActions></> : null}
    </View>
  );
}

function PdPrograms({ me, d, fd, reload }: { me: SvMe; d: Data; fd: Data; reload: () => void }) { const tr = useT();
  const [open, setOpen] = useState<string | null>(null); const [creating, setCreating] = useState(false);
  const canCreate = me.owner || me.schools.some((s) => s.principal) || me.live.length > 0;
  const cur = d.programs.find((p) => p.id === open);
  if (cur) return <ProgramDetail key={cur.id + cur.rev} p={cur} d={d} me={me} onBack={() => setOpen(null)} reload={reload} />;
  return (
    <>
      {canCreate && !creating ? <StaffActions><Button title={tr("wp4.pd.122")} onPress={() => setCreating(true)} /></StaffActions> : null}
      {creating ? <ProgramForm me={me} d={d} onDone={() => { setCreating(false); reload(); }} /> : null}
      {!fd.programs.length ? <Notice tone="info">{tr("wp4.pd.237")}</Notice> : fd.programs.map((p) => (
        <StaffRow key={p.id} icon={Award} tone={ptone(p.status)} title={p.title} onPress={() => setOpen(p.id)} chips={[{ label: M.PROG_STATUS[p.status], tone: ptone(p.status) }]} lines={[`${p.school} · ${M.MODE[p.mode]} · ${p.trainer_name}`, tr("wp4.pd.123", { n1: p.sessions.filter((s) => s.status === "scheduled").length })]} />
      ))}
      <Meetings d={d} fd={fd} reload={reload} />
    </>
  );
}

function ProgramForm({ me, d, p, onDone }: { me: SvMe; d: Data; p?: Program | undefined; onDone: () => void }) { const tr = useT();
  const [v, setV] = useState({ school_id: p?.school_id ?? (me.schools.length === 1 ? me.schools[0]!.id : ""), title: p?.title ?? "", objectives: p?.objectives ?? "", audience: p?.audience ?? "", trainer_name: p?.trainer_name ?? "", mode: p?.mode ?? "in_person", location: p?.location ?? "", meeting_url: p?.meeting_url ?? "", need_ids: p?.need_ids ?? ([] as string[]) });
  const { busy, run, node } = useRunner(); const set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const urlBad = v.mode !== "in_person" && v.meeting_url !== "" && !M.validMeetingUrl(v.meeting_url);
  const needs = d.needs.filter((n) => n.school_id === v.school_id && (n.status === "accepted" || n.status === "linked"));
  return (
    <View style={{ gap: 8 }}>
      {node}
      {!p ? <SelectField label={tr("wp4.evl.21")} value={v.school_id} options={me.schools.map((s) => ({ value: s.id, label: s.name }))} onChange={set("school_id")} placeholder={tr("wp4.evl.21")} /> : null}
      <TextField label={tr("wp4.pd.124")} value={v.title} onChangeText={set("title")} /><TextField label={tr("wp4.lo.165")} value={v.objectives} onChangeText={set("objectives")} multiline />
      <TextField label={tr("wp4.lo.161")} value={v.audience} onChangeText={set("audience")} /><TextField label={tr("wp4.pd.125")} value={v.trainer_name} onChangeText={set("trainer_name")} />
      <SelectField label={tr("wp4.pd.126")} value={v.mode} options={opts(M.MODE)} onChange={set("mode")} />
      {v.mode !== "virtual" ? <TextField label={tr("wp4.rpt.94")} value={v.location} onChangeText={set("location")} /> : null}
      {v.mode !== "in_person" ? <><TextField label={tr("wp4.pd.127")} value={v.meeting_url} onChangeText={set("meeting_url")} />{urlBad ? <Notice tone="error">{tr("wp4.pd.238")}//</Notice> : null}</> : null}
      {needs.map((n) => <Tog key={n.id} label={`${n.teacher}: ${n.domain}`} on={v.need_ids.includes(n.id)} yes={tr("wp4.pd.83")} no={tr("wp4.pd.84")} set={(on) => setV({ ...v, need_ids: on ? [...v.need_ids, n.id] : v.need_ids.filter((x) => x !== n.id) })} />)}
      <StaffActions><Button title={tr("wp4.lo.28")} disabled={busy || urlBad || v.title.trim().length < 3} onPress={() => run(() => rpc("sv4_program_save", { _id: p?.id ?? null, _rev: p?.rev ?? null, _p: v }), tr("wp4.pd.128"), onDone)} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={onDone} /></StaffActions>
    </View>
  );
}

function ProgramDetail({ p, d, me, onBack, reload }: { p: Program; d: Data; me: SvMe; onBack: () => void; reload: () => void }) { const tr = useT(); const th = useTheme();
  const uid = useUid(); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState(false); const [sd, setSd] = useState(""); const [ss, setSs] = useState(""); const [se, setSe] = useState(""); const [nom, setNom] = useState("");
  const call = (fn: string, args: Record<string, unknown>, msg: string) => run(() => rpc(fn, args), msg, reload);
  const act = async (action: "open" | "close" | "cancel") => { const text = action === "cancel" ? await ask.askText({ title: tr("wp4.pd.129"), label: tr("wp4.sup.80"), required: true, text: true }) : null; if (action === "cancel" && !text) return; await call("sv4_program_act", { _id: p.id, _rev: p.rev, _action: action, _text: text }, tr("wp4.pd.130")); };
  const enroll = async (action: string, u: string | null, need = false) => { const reason = need ? await ask.askText({ title: action === "excuse" ? tr("wp4.pd.131") : tr("wp4.lo.211"), label: tr("wp4.sup.80"), required: true, text: true }) : null; if (need && !reason) return; await call("sv4_enroll", { _program: p.id, _user: u, _action: action, _reason: reason }, tr("wp4.pd.132")); };
  const mine = p.enrollments.find((e) => e.user_id === uid); const myHours = M.verifiedHours(p, uid);
  const teachers = d.teachers.filter((t) => t.school_id === p.school_id && t.user_id && !p.enrollments.some((e) => e.user_id === t.user_id && (e.status === "registered" || e.status === "nominated")));
  const live = p.sessions.filter((s) => s.status === "scheduled");
  const certificate = () => {
    const rows = live.filter((x) => mine?.attendance.some((a) => a.session_id === x.id && a.status === "present")).map((x) => [`${riyadhText(x.starts_at).replace(tr("wp4.pd.133"), "")} — ${(riyadhText(x.ends_at).split(tr("wp4.sup.41")).pop() ?? "").replace(tr("wp4.pd.133"), "")}`, Number(x.hours)] as [string, number]);
    void shareTable(tg(M.INTERNAL_CERT), [tr("wp4.pd.134", { n1: mine?.name ?? "" }), tr("wp4.pd.135", { n1: p.title }), tr("wp4.pd.136", { n1: p.trainer_name }), tr("wp4.pd.137", { n1: M.MODE[p.mode] }), tr("wp4.pd.138", { n1: rows.length }), tr("wp4.pd.139")], [tr("wp4.pd.140"), tr("wp4.pd.141")], [...rows, [tr("wp4.pd.142"), myHours]]);
  };
  const closed = p.status === "closed" || p.status === "cancelled";
  if (edit) return <View style={{ gap: 8 }}><ProgramForm me={me} d={d} p={p} onDone={() => { setEdit(false); reload(); }} /></View>;
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title={tr("wp4.pd.143")} variant="ghost" onPress={onBack} /></StaffActions>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{p.title}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.pd.239", { n1: p.school, n2: M.PROG_STATUS[p.status], n3: M.MODE[p.mode], n4: p.trainer_name, n5: p.location ? ` · ${p.location}` : "", n6: p.objectives, n7: p.audience ? tr("wp4.pd.144", { n1: p.audience }) : "", n8: p.cancel_reason ? tr("wp4.pd.145", { n1: p.cancel_reason }) : "" })}</AppText>
      {p.meeting_url ? <StaffActions><Button title={tr("wp4.pd.146")} variant="secondary" onPress={() => void Linking.openURL(p.meeting_url!)} /></StaffActions> : null}
      {node}
      {p.can_manage && !closed ? <StaffActions>{p.status === "draft" ? <Button title={tr("wp4.pd.147")} disabled={busy} onPress={() => act("open")} /> : null}{p.status === "open" ? <Button title={tr("wp4.pd.148")} variant="secondary" disabled={busy} onPress={() => act("close")} /> : null}<Button title={tr("wp4.lo.71")} variant="secondary" onPress={() => setEdit(true)} /><Button title={tr("wp4.pd.149")} variant="ghost" disabled={busy} onPress={() => act("cancel")} /></StaffActions> : null}
      {!p.can_manage ? (
        <View style={{ gap: 6 }}>
          <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.pd.240", { n1: mine ? M.ENROLL[mine.status] : tr("wp4.pd.150"), n2: ltr(myHours) })}</AppText>
          <StaffActions>{p.status === "open" && mine?.status !== "registered" ? <Button title={tr("wp4.pd.151")} disabled={busy} onPress={() => enroll("register", null)} /> : null}{mine && (mine.status === "registered" || mine.status === "nominated") ? <Button title={tr("wp4.pd.152")} variant="secondary" disabled={busy} onPress={() => enroll("excuse", null, true)} /> : null}</StaffActions>
          {myHours > 0 ? <StaffActions><Button title={tr("wp4.pd.153")} variant="secondary" onPress={certificate} /></StaffActions> : null}
          <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.pd.241", { n1: myHours > 0 ? tr("wp4.pd.154", { n1: tr(M.INTERNAL_CERT), n2: ltr(myHours) }) : "" })}</AppText>
        </View>
      ) : null}
      <SSection title={tr("wp4.pd.155")} />
      {p.sessions.map((s) => (
        <StaffRow key={s.id} icon={Award} tone={s.status === "cancelled" ? "danger" : "muted"} title={`${riyadhText(s.starts_at)} — ${riyadhText(s.ends_at)}`} lines={[tr("wp4.pd.157", { n1: s.hours, n2: s.status === "cancelled" ? tr("wp4.pd.156", { n1: s.cancel_reason ?? "" }) : tr("wp4.vis.3") })]}>
          {p.can_manage && s.status === "scheduled" ? <StaffActions><Button title={tr("wp4.pd.158")} variant="ghost" onPress={async () => { const r = await ask.askText({ title: tr("wp4.pd.159"), label: tr("wp4.sup.80"), required: true, text: true }); if (r) await call("sv4_session_cancel", { _id: s.id, _reason: r }, tr("wp4.pd.160")); }} /></StaffActions> : null}
        </StaffRow>
      ))}
      {p.can_manage && !closed ? (
        <View style={{ gap: 8 }}>
          <DateField label={tr("wp4.pd.161")} value={sd} onChange={setSd} /><TimeField showLabel label={tr("wp4.pd.162")} value={ss} onChange={setSs} /><TimeField showLabel label={tr("wp4.pd.163")} value={se} onChange={setSe} />
          <StaffActions><Button title={tr("wp4.pd.164")} disabled={!sd || !ss || !se || busy} onPress={() => call("sv4_session_save", { _program: p.id, _id: null, _p: { starts_at: fromRiyadh(sd, ss), ends_at: fromRiyadh(sd, se) } }, tr("wp4.pd.165")).then(() => { setSd(""); setSs(""); setSe(""); })} /></StaffActions>
        </View>
      ) : null}
      {p.can_manage ? (
        <View style={{ gap: 8 }}>
          <SSection title={tr("wp4.pd.166")} />
          {!closed ? <><SelectField label={tr("wp4.pd.167")} value={nom} options={[{ value: "", label: tr("wp4.pd.167") }, ...teachers.map((t) => ({ value: t.user_id!, label: t.name }))]} onChange={setNom} /><StaffActions><Button title={tr("wp4.pd.168")} disabled={!nom || busy} onPress={async () => { await enroll("nominate", nom); setNom(""); }} /></StaffActions></> : null}
          {p.enrollments.map((e) => <EnrollRow key={e.user_id} e={e} p={p} live={live} call={call} enroll={enroll} />)}
        </View>
      ) : null}
      {mine && myHours > 0 && !p.can_manage ? <FeedbackForms p={p} reload={reload} /> : null}
      {p.can_manage ? <FeedbackSummary p={p} /> : null}
      <Outcomes p={p} uid={uid} reload={reload} />
      {ask.node}
    </View>
  );
}

function EnrollRow({ e, p, live, call, enroll }: { e: Enrollment; p: Program; live: Program["sessions"]; call: (fn: string, a: Record<string, unknown>, m: string) => Promise<unknown>; enroll: (a: string, u: string | null, n?: boolean) => Promise<void> }) { const tr = useT(); const th = useTheme();
  return (
    <StaffRow icon={UserRound} tone={ptone(e.status)} title={e.name} chips={[{ label: M.ENROLL[e.status] ?? e.status, tone: ptone(e.status) }]} lines={[tr("wp4.pd.169", { n1: M.verifiedHours(p, e.user_id) })]}>
      {(e.status === "registered" || e.status === "excused") ? live.map((s, i) => {
        const a = e.attendance.find((x) => x.session_id === s.id); const started = new Date(s.starts_at) <= new Date();
        return started ? <SelectField key={s.id} label={tr("wp4.pd.170", { n1: ltr(i + 1) })} value={a?.status ?? ""} options={opts(M.ATTEND)} placeholder="—" onChange={(v) => void call("sv4_attend", { _session: s.id, _user: e.user_id, _status: v }, tr("wp4.pd.171"))} /> : <AppText key={s.id} color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.pd.242", { n1: ltr(i + 1) })}</AppText>;
      }) : null}
      {e.status !== "cancelled" ? <StaffActions><Button title={tr("wp4.pd.172")} variant="ghost" onPress={() => enroll("cancel", e.user_id, true)} /></StaffActions> : null}
    </StaffRow>
  );
}

type FForm = { id: string; title: string; version: number; source: { type: string }; spec: { sections: { title: string; fields: { key: string; label: string; type: string; options?: string[] }[] }[] } } | null;
function FeedbackForms({ p, reload }: { p: Program; reload: () => void }) { const tr = useT(); const th = useTheme();
  return <View style={{ gap: 8 }}><SSection title={tr("wp4.pd.173")} /><AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr(M.ANON_NOTE)}</AppText>{(["program_eval", "trainer_eval"] as const).map((k) => <FeedbackOne key={k} p={p} kind={k} reload={reload} />)}</View>;
}
function FeedbackOne({ p, kind, reload }: { p: Program; kind: "program_eval" | "trainer_eval"; reload: () => void }) { const tr = useT(); const th = useTheme();
  const done = p.my_feedback.includes(kind); const [a, setA] = useState<Record<string, string>>({}); const [named, setNamed] = useState<"" | "yes" | "no">(""); const { busy, run, node } = useRunner();
  const f = useLoad(() => (done ? Promise.resolve(null) : rpc<FForm>("sv4_feedback_form", { _program: p.id, _kind: kind })), [p.id, kind, done]);
  const label = kind === "program_eval" ? tr("wp4.pd.174") : tr("wp4.pd.175");
  if (done) return <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.pd.243", { n1: label })}</AppText>;
  if (f.error) return <Notice tone="error">{tr("wp4.pd.244")}</Notice>;
  if (!f.data) return <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{label}: {f.loading ? "…" : tr("wp4.pd.176")}</AppText>;
  const fields = f.data.spec.sections.flatMap((s) => s.fields).filter((x) => x.key !== "program_ref" && x.key !== "trainer");
  return (
    <View style={{ gap: 8 }}>
      <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.pd.245", { n1: label, n2: f.data.title, n3: ltr(f.data.version), n4: f.data.source?.type === "internal" ? tr("wp4.pd.177") : "" })}</AppText>{node}
      {fields.map((x) => x.type === "select" ? <SelectField key={x.key} label={x.label} value={a[x.key] ?? ""} options={(x.options ?? []).map((o) => ({ value: o, label: o }))} placeholder={tr("wp4.sup.35")} onChange={(v) => setA({ ...a, [x.key]: v })} /> : <TextField key={x.key} label={x.label} value={a[x.key] ?? ""} onChangeText={(v) => setA({ ...a, [x.key]: v })} multiline />)}
      <SChips items={[{ key: "yes", label: tr("wp4.pd.178") }, { key: "no", label: tr("wp4.pd.179") }]} value={named} onChange={(v) => setNamed(v as "yes" | "no")} label={tr("wp4.pd.180")} />
      <StaffActions><Button title={tr("wp4.pd.181")} disabled={!named || busy} onPress={() => run(() => rpc("sv4_feedback_save", { _program: p.id, _kind: kind, _named: named === "yes", _answers: a }), tr("wp4.pd.182"), reload)} /></StaffActions>
    </View>
  );
}
function FeedbackSummary({ p }: { p: Program }) { const tr = useT(); const th = useTheme();
  const q = useLoad(() => rpc<Feedback[]>("sv4_feedback_summary", { _program: p.id }), [p.id]);
  return (
    <View style={{ gap: 6 }}>
      <SSection title={tr("wp4.pd.183")} />
      {q.error ? <Notice tone="error">{tr("wp4.pd.246")}</Notice> : null}
      {(q.data ?? []).map((s) => (
        <View key={s.kind} style={{ gap: 3 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.pd.247", { n1: s.kind === "program_eval" ? tr("wp4.pd.174") : tr("wp4.pd.175"), n2: s.adopted ? "" : tr("wp4.pd.184"), n3: ltr(s.responses), n4: ltr(s.attendees), n5: ltr(s.no_response) })}</AppText>
          {s.named.length ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.pd.248", { n1: s.named.join(tr("wp4.sup.41")) })}</AppText> : null}
          {s.questions === null ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{s.hidden === "open" ? tr("wp4.pd.185") : tr("wp4.pd.186")}</AppText> : s.questions.map((x) => <AppText key={x.key} color={th.s.text2} style={{ fontSize: 12 }}>{x.label}: {Object.entries(x.counts).map(([o, n]) => `${o} ${n}`).join(" · ")} {tr("wp4.pd.249", { n1: x.unanswered })}</AppText>)}
        </View>
      ))}
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.pd.250")}</AppText>
    </View>
  );
}

function Outcomes({ p, uid, reload }: { p: Program; uid: string; reload: () => void }) { const tr = useT(); const th = useTheme();
  const [v, setV] = useState({ user: "", kind: "application", due: "", tool: "" }); const { busy, run, node } = useRunner();
  const call = (fn: string, args: Record<string, unknown>, msg: string) => run(() => rpc(fn, args), msg, reload);
  const attendees = p.enrollments.filter((e) => M.verifiedHours(p, e.user_id) > 0);
  if (!p.outcomes.length && !p.can_manage) return null;
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.pd.187")} />
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.pd.251")}</AppText>
      {node}
      {p.outcomes.map((o) => <OutcomeRow key={o.id} o={o} p={p} me={uid} call={call} />)}
      {p.can_manage && attendees.length ? (
        <View style={{ gap: 8 }}>
          <SelectField label={tr("wp4.pd.188")} value={v.user} options={attendees.map((e) => ({ value: e.user_id, label: e.name }))} onChange={(x) => setV({ ...v, user: x })} placeholder={tr("wp4.pd.189")} />
          <SelectField label={tr("wp4.pd.190")} value={v.kind} options={opts(M.OUTCOME_KIND)} onChange={(x) => setV({ ...v, kind: x })} />
          <DateField label={tr("wp4.vis.29")} value={v.due} onChange={(x) => setV({ ...v, due: x })} />
          {v.kind === "learning" ? <TextField label={tr("wp4.pd.191")} value={v.tool} onChangeText={(x) => setV({ ...v, tool: x })} /> : null}
          <StaffActions><Button title={tr("wp4.pd.192")} disabled={!v.user || !v.due || busy} onPress={() => call("sv4_outcome_plan", { _program: p.id, _user: v.user, _kind: v.kind, _due: v.due, _tool: v.tool || null }, tr("wp4.pd.193"))} /></StaffActions>
        </View>
      ) : null}
    </View>
  );
}
function OutcomeRow({ o, p, me, call }: { o: Outcome; p: Program; me: string; call: (fn: string, a: Record<string, unknown>, m: string) => Promise<unknown> }) { const tr = useT();
  const [v, setV] = useState({ evidence: "", pre: "", post: "", impact: "not_measured", note: "" });
  const canSubmit = o.state !== "verified" && ((o.kind === "application" && o.user_id === me) || (o.kind !== "application" && p.can_manage && o.user_id !== me));
  const blocked = o.kind === "impact" ? M.impactNeedsEvidence(v.impact, v.evidence) : o.kind === "application" ? v.evidence.trim().length < 3 : !v.post.trim();
  return (
    <StaffRow icon={Award} tone={o.state === "verified" ? "mint" : "muted"} title={`${M.OUTCOME_KIND[o.kind]} · ${o.name}`} lines={[tr("wp4.pd.195", { n1: o.due, n2: M.OUTCOME_STATE[o.state], n3: o.verifier ? tr("wp4.pd.194", { n1: o.verifier }) : "" }), `${M.outcomeLine(o)}${o.tool ? tr("wp4.pd.196", { n1: o.tool }) : ""}`]}>
      {canSubmit ? (
        <View style={{ gap: 8 }}>
          {o.kind === "learning" ? <><TextField label={tr("wp4.pd.197")} value={v.pre} onChangeText={(x) => setV({ ...v, pre: x })} /><TextField label={tr("wp4.pd.198")} value={v.post} onChangeText={(x) => setV({ ...v, post: x })} /></> : null}
          {o.kind === "impact" ? <SelectField label={tr("wp4.pd.114")} value={v.impact} options={opts(M.IMPACT)} onChange={(x) => setV({ ...v, impact: x })} /> : null}
          {o.kind !== "learning" ? <TextField label={o.kind === "application" ? tr("wp4.pd.199") : tr("wp4.lo.223")} value={v.evidence} onChangeText={(x) => setV({ ...v, evidence: x })} /> : null}
          <StaffActions><Button title={tr("wp4.pd.200")} disabled={blocked} onPress={() => call("sv4_outcome_submit", { _id: o.id, _rev: o.rev, _p: v }, tr("wp4.lo.206"))} /></StaffActions>
        </View>
      ) : null}
      {p.can_manage && o.state === "submitted" && o.user_id !== me ? <StaffActions><Button title={tr("wp4.pd.201")} variant="secondary" onPress={() => call("sv4_outcome_verify", { _id: o.id, _rev: o.rev, _note: null }, tr("wp4.pd.202"))} /></StaffActions> : null}
    </StaffRow>
  );
}

function Meetings({ d, fd, reload }: { d: Data; fd: Data; reload: () => void }) { const tr = useT(); const th = useTheme();
  const [link, setLink] = useState({ m: "", kind: "plan", ref: "" }); const { busy, run, node } = useRunner();
  const all = [...d.plans.map((p) => ({ kind: "plan", id: p.id, school: p.school_id, name: tr("wp4.pd.203", { n1: p.teacher, n2: p.version, n3: M.PLAN_STATUS[p.status] ?? p.status }) })), ...d.needs.map((n) => ({ kind: "need", id: n.id, school: n.school_id, name: tr("wp4.pd.204", { n1: n.teacher, n2: n.domain, n3: M.NEED_STATUS[n.status] ?? n.status }) })), ...d.programs.map((g) => ({ kind: "program", id: g.id, school: g.school_id, name: tr("wp4.pd.205", { n1: g.title }) }))];
  const mSchool = fd.meetings.find((m) => m.id === link.m)?.school_id; const refs = all.filter((r) => r.kind === link.kind && (!mSchool || r.school === mSchool));
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.pd.206")} />
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr("wp4.pd.252")}</AppText>
      {node}
      {!fd.meetings.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.pd.253")}</AppText> : fd.meetings.map((m) => (
        <StaffRow key={m.id} icon={GraduationCap} title={m.title} lines={[tr("wp4.pd.209", { n1: riyadhText(m.starts_at), n2: m.minutes ? (m.minutes.status === "confirmed" ? tr("wp4.pd.207", { n1: m.minutes.version }) : tr("wp4.evl.72")) : tr("wp4.pd.208") }), ...m.tasks.map((t) => tr("wp4.pd.210", { n1: t.title, n2: t.assignee, n3: t.due ?? "—", n4: t.status === "done" ? tr("wp4.rpt.3") : tr("wp4.rpt.174") })), tr("wp4.pd.211", { n1: M.linkSummary(m.links) })]} />
      ))}
      {fd.meetings.length ? <>
        <SelectField label={tr("wp4.pd.212")} value={link.m} options={fd.meetings.map((m) => ({ value: m.id, label: m.title }))} onChange={(x) => setLink({ ...link, m: x })} placeholder={tr("wp4.pd.212")} />
        <SelectField label={tr("wp4.pd.213")} value={link.kind} options={[{ value: "plan", label: tr("wp4.pd.214") }, { value: "need", label: tr("wp4.pd.215") }, { value: "program", label: tr("wp4.pd.216") }]} onChange={(x) => setLink({ ...link, kind: x, ref: "" })} />
        <SelectField label={tr("wp4.pd.217")} value={link.ref} options={refs.map((r) => ({ value: r.id, label: r.name }))} onChange={(x) => setLink({ ...link, ref: x })} placeholder={tr("wp4.lo.14")} />
        <StaffActions><Button title={tr("wp4.pd.218")} disabled={!link.m || !link.ref || busy} onPress={() => run(() => rpc("sv4_meeting_link", { _meeting: link.m, _kind: link.kind, _ref: link.ref }), tr("wp4.pd.219"), () => { setLink({ ...link, ref: "" }); reload(); })} /></StaffActions></> : null}
    </View>
  );
}
