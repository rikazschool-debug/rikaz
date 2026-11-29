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
import { T } from "../../../../theme/teacher";
import { ltr, shareTable } from "../kit";
import { opts, Tog, useUid } from "./ui";
import { fromRiyadh, riyadhText, type SvMe } from "./model";
import * as M from "./pdmodel";
import type { Activity, DevPlan, Enrollment, Feedback, Goal, Need, Outcome, PdFilter, PdMeeting, PdTeacher, PdView, PlanData, Program } from "./pdmodel";

type Data = { teachers: PdTeacher[]; needs: Need[]; plans: DevPlan[]; programs: Program[]; meetings: PdMeeting[] };
const ptone = (s: string): StaffTone => (s === "approved" || s === "accepted" || s === "completed" || s === "open" ? "mint" : s === "needs_info" || s === "declined" || s === "cancelled" ? "danger" : s === "submitted" || s === "proposed" ? "blue" : "muted");

export function TeachersDevelopment({ org, me, initialView, openId }: { org: string; me: SvMe; initialView?: PdView; openId?: string }) {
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
    if (k === "dev") return shareTable("تقرير تطوير المعلمين", filters, M.DEV_HEAD, M.devReport(fd.teachers, fd.needs, fd.plans, fd.programs, {}));
    if (k === "needs") return shareTable("تقرير الاحتياجات المهنية", filters, M.NEED_HEAD, M.needRows(fd.needs));
    if (k === "programs") return shareTable("تقرير البرامج والحضور والساعات", filters, M.PROG_HEAD, M.programRows(fd.programs));
    return shareTable("تقرير الاجتماعات والإجراءات", filters, M.MEET_HEAD, M.meetingRows(fd.meetings));
  };
  if (view === "devplans" && openPlan) {
    const cur = d.plans.find((p) => p.id === openPlan);
    if (cur) return <PlanDetail key={cur.id + cur.rev} plan={cur} d={d} me={me} onBack={() => setOpenPlan(undefined)} onOpen={setOpenPlan} reload={reloadAll} />;
  }
  return (
    <>
      <SChips items={(Object.keys(M.PD_VIEWS) as PdView[]).map((k) => ({ key: k, label: M.PD_VIEWS[k] }))} value={view} onChange={(v) => { setView(v as PdView); setF((x) => ({ ...x, status: "" })); }} label="المعلمون والتطوير" />
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>الملف الإشرافي للتطوير وليس تقييمًا وظيفيًا: لا ترتيب ولا درجة كلية، وغياب الدليل لا يعني ضعف الأداء.</AppText>
      {ind.data ? <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>احتياجات بانتظار المراجعة: {ltr(ind.data.needs_open)} · معتمدة: {ltr(ind.data.needs_accepted)} · خطط بانتظار الاعتماد: {ltr(ind.data.plans_review)} · خطط معتمدة: {ltr(ind.data.plans_approved)} · برامج مفتوحة: {ltr(ind.data.programs_open)} · ساعات حضور موثقة: {ltr(ind.data.verified_hours)}</AppText> : null}
      <SelectField label="الفرع" value={f.school ?? ""} options={[{ value: "", label: "كل الفروع المتاحة" }, ...me.schools.map((s) => ({ value: s.id, label: s.name }))]} onChange={(v) => setF({ ...f, school: v, teacher: "" })} />
      <SelectField label="التخصص" value={f.specialty ?? ""} options={[{ value: "", label: "كل التخصصات" }, ...specs.map((s) => ({ value: s, label: s }))]} onChange={(v) => setF({ ...f, specialty: v })} />
      <SelectField label="المعلم" value={f.teacher ?? ""} options={[{ value: "", label: "كل المعلمين المتاحين" }, ...d.teachers.filter((t) => !f.school || t.school_id === f.school).map((t) => ({ value: t.id, label: t.name }))]} onChange={(v) => setF({ ...f, teacher: v })} />
      <SelectField label="الحالة" value={f.status ?? ""} options={opts(statusOpts, "كل الحالات")} onChange={(v) => setF({ ...f, status: v })} />
      <DateField label="من تاريخ" value={f.from ?? ""} onChange={(v) => setF({ ...f, from: v })} placeholder="اختياري" />
      <DateField label="إلى تاريخ" value={f.to ?? ""} onChange={(v) => setF({ ...f, to: v })} placeholder="اختياري" />
      <StaffActions><Button title="مسح الفلاتر" variant="ghost" onPress={() => setF({})} /></StaffActions>
      <SSection title="التقارير (مشاركة نصية)" />
      <StaffActions>{([["dev", "تطوير المعلمين"], ["needs", "الاحتياجات"], ["programs", "البرامج والحضور"], ["meetings", "الاجتماعات"]] as const).map(([k, l]) => <Button key={k} title={l} variant="secondary" onPress={() => void exportReport(k)} />)}</StaffActions>
      {err ? <Notice tone="error">تعذر تحميل البيانات ضمن نطاقك</Notice> : loading ? <Notice tone="info">جارٍ التحميل…</Notice> : view === "teachers" ? <PdTeachers me={me} d={d} fd={fd} reload={reloadAll} /> : view === "devplans" ? <PdPlans d={d} fd={fd} onOpen={setOpenPlan} reload={reloadAll} /> : <PdPrograms me={me} d={d} fd={fd} reload={reloadAll} />}
    </>
  );
}

type Profile = { id: string; name: string; school_id: string; school: string; specialization: string | null; department: string | null; internal_visible: boolean; courses: { id: string; name: string }[]; visits: { id: string; kind: string; starts_at: string; state: string; purpose: string }[]; recommendations: { id: string; no: number; action: string; due: string; state: string }[]; needs: Need[]; plans: { id: string; version: number; status: string; goals: number; activities: number }[]; programs: { id: string; title: string; status: string; hours: number }[]; evidence: number };

function PdTeachers({ me, d, fd, reload }: { me: SvMe; d: Data; fd: Data; reload: () => void }) {
  const [sel, setSel] = useState<string | null>(fd.teachers.length === 1 ? fd.teachers[0]!.id : null); const [q, setQ] = useState("");
  if (sel) return <TeacherProfile key={sel} id={sel} me={me} onBack={() => setSel(null)} reload={reload} />;
  if (!d.teachers.length) return <Notice tone="info">لا معلمين ضمن نطاقك الساري. يظهر المعلمون للمشرف ضمن إسناده الساري فقط، وللمعلم ملفه.</Notice>;
  return (
    <>
      <SSearch value={q} onChange={setQ} placeholder="بحث بالاسم" label="بحث المعلمين" />
      {fd.teachers.filter((t) => !q || t.name.includes(q)).map((t) => <StaffRow key={t.id} icon={UserRound} title={t.name} onPress={() => setSel(t.id)} lines={[`${t.school} · ${t.specialization ?? "التخصص غير مسجل"}`]} />)}
      <NeedsBoard needs={fd.needs} title="كل الاحتياجات في النطاق" reload={reload} />
    </>
  );
}

function TeacherProfile({ id, me, onBack, reload }: { id: string; me: SvMe; onBack: () => void; reload: () => void }) {
  const p = useLoad(() => rpc<Profile>("sv4_teacher_profile", { _teacher: id }), [id]);
  const [adding, setAdding] = useState(false);
  const back = <StaffActions><Button title="العودة إلى المعلمين" variant="ghost" onPress={onBack} /></StaffActions>;
  if (!p.data) return <View style={{ gap: 8 }}>{back}<Notice tone={p.error ? "error" : "info"}>{p.error ? "تعذر فتح الملف ضمن نطاقك" : "جارٍ التحميل…"}</Notice></View>;
  const t = p.data; const self = me.schools.some((s) => s.id === t.school_id && s.teacher) && !t.internal_visible;
  const Sec = ({ title, n, children }: { title: string; n: number; children: React.ReactNode }) => (
    <View style={{ gap: 4 }}><SSection title={`${title} (${ltr(n)})`} />{n ? children : <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا بيانات متاحة، وهذا لا يعني ضعفًا في الأداء.</AppText>}</View>
  );
  const L = ({ s }: { s: string }) => <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{s}</AppText>;
  return (
    <View style={{ gap: 10 }}>
      {back}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17 }}>{t.name}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{t.school} · {t.specialization ?? "التخصص غير مسجل"}{t.department ? ` · ${t.department}` : ""}{"\n"}المقررات الحالية: {t.courses.length ? t.courses.map((c) => c.name).join("، ") : "لا إسناد ساري"}{"\n"}{t.internal_visible ? "الملاحظات الداخلية تظهر للمشرف والإدارة فقط." : "تعرض ما يخصك وما شُورك معك."} شواهد خطط التطوير: {ltr(t.evidence)}</AppText>
      <Sec title="الزيارات" n={t.visits.length}>{t.visits.map((v) => <L key={v.id} s={`${riyadhText(v.starts_at)} · ${v.kind === "peer" ? "تبادلية" : "صفية"} · ${({ scheduled: "مجدولة", executed: "منفذة", cancelled: "ملغاة" } as Record<string, string>)[v.state] ?? v.state}`} />)}</Sec>
      <Sec title="التوصيات" n={t.recommendations.length}>{t.recommendations.map((r) => <L key={r.id} s={`${r.no}. ${r.action} — ${r.state}`} />)}</Sec>
      <Sec title="خطط التطوير" n={t.plans.length}>{t.plans.map((x) => <L key={x.id} s={`إصدار ${x.version} · ${M.PLAN_STATUS[x.status]} · ${x.goals} أهداف · ${x.activities} أنشطة`} />)}</Sec>
      <Sec title="البرامج والساعات الموثقة" n={t.programs.length}>{t.programs.map((g) => <L key={g.id} s={`${g.title} · ${M.ENROLL[g.status] ?? g.status} · ${g.hours} ساعة موثقة بالحضور`} />)}</Sec>
      <SSection title="الاحتياجات المهنية" />
      {adding ? <NeedForm teacher={t.id} school={t.school_id} self={self} visits={t.visits} recs={t.recommendations} onDone={() => { setAdding(false); p.reload(); reload(); }} /> : <StaffActions><Button title={self ? "تسجيل احتياج" : "اقتراح احتياج"} onPress={() => setAdding(true)} /></StaffActions>}
      <NeedsBoard needs={t.needs} reload={() => { p.reload(); reload(); }} />
    </View>
  );
}

function NeedForm({ teacher, school, self, visits, recs, onDone }: { teacher: string; school: string; self: boolean; visits: Profile["visits"]; recs: Profile["recommendations"]; onDone: () => void }) {
  const [v, setV] = useState({ domain: "", description: "", source: self ? "teacher_request" : "visit", source_ref: "", source_note: "", priority: "medium", priority_reason: "", expected_outcome: "", internal_note: "" });
  const { busy, run, node } = useRunner(); const set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const refs = v.source === "visit" ? visits.map((x) => ({ value: x.id, label: `${riyadhText(x.starts_at)} — ${x.purpose}` })) : v.source === "recommendation" ? recs.map((r) => ({ value: r.id, label: `${r.no}. ${r.action}` })) : [];
  return (
    <View style={{ gap: 8 }}>
      {node}
      <TextField label="المجال (مثل التقويم البنائي)" value={v.domain} onChangeText={set("domain")} />
      <SelectField label="المصدر" value={v.source} options={Object.entries(M.NEED_SOURCE).filter(([k]) => (self ? k === "teacher_request" : k !== "teacher_request")).map(([value, label]) => ({ value, label }))} onChange={self ? () => undefined : set("source")} />
      <TextField label="وصف الاحتياج" value={v.description} onChangeText={set("description")} multiline />
      {!self ? <>{refs.length ? <SelectField label="المرجع" value={v.source_ref} options={[{ value: "", label: "بدون مرجع محدد" }, ...refs]} onChange={set("source_ref")} /> : null}<TextField label="مرجع المصدر (مطلوب)" value={v.source_note} onChangeText={set("source_note")} /></> : null}
      <SelectField label="الأولوية" value={v.priority} options={opts(M.PRIORITY)} onChange={set("priority")} />
      <TextField label="سبب الأولوية" value={v.priority_reason} onChangeText={set("priority_reason")} />
      <TextField label="النتيجة المتوقعة" value={v.expected_outcome} onChangeText={set("expected_outcome")} />
      {!self ? <TextField label="ملاحظة داخلية (لا يراها المعلم)" value={v.internal_note} onChangeText={set("internal_note")} multiline /> : null}
      <StaffActions><Button title="حفظ الاحتياج" disabled={busy} onPress={() => run(() => rpc("sv4_need_save", { _id: null, _rev: null, _p: { ...v, school_id: school, teacher_id: teacher } }), "حُفظ الاحتياج بانتظار المراجعة", onDone)} /><Button title="إلغاء" variant="ghost" onPress={onDone} /></StaffActions>
    </View>
  );
}

function NeedsBoard({ needs, title, reload }: { needs: Need[]; title?: string; reload: () => void }) {
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const review = async (n: Need, decision: "accepted" | "declined") => {
    const note = decision === "declined" ? await ask.askText({ title: "سبب عدم اعتماد الاحتياج", label: "السبب", required: true, text: true }) : null; if (decision === "declined" && !note) return;
    await run(() => rpc("sv4_need_review", { _id: n.id, _rev: n.rev, _decision: decision, _note: note }), decision === "accepted" ? "اعتُمد الاحتياج" : "سُجل عدم الاعتماد", reload);
  };
  if (!needs.length) return title ? null : <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا احتياجات مسجلة.</AppText>;
  return (
    <View style={{ gap: 8 }}>
      {title ? <SSection title={title} /> : null}{node}
      {needs.map((n) => (
        <StaffRow key={n.id} icon={GraduationCap} tone={ptone(n.status)} title={`${n.domain} — ${n.teacher}`} chips={[{ label: M.NEED_STATUS[n.status] ?? n.status, tone: ptone(n.status) }]}
          lines={[n.description, `المصدر: ${M.NEED_SOURCE[n.source]}${n.source_note ? ` (${n.source_note})` : ""} · الأولوية ${M.PRIORITY[n.priority]}: ${n.priority_reason}`, `المتوقع: ${n.expected_outcome} · سجّله ${n.creator}${n.reviewer ? ` · راجعه ${n.reviewer}` : ""}`, n.review_note ? `ملاحظة المراجعة: ${n.review_note}` : null, n.internal_note ? `داخلي: ${n.internal_note}` : null, n.plans.length || n.programs.length ? `مرتبط بـ ${n.plans.length} خطة و${n.programs.length} برنامج` : null]}>
          {n.can_review ? <StaffActions><Button title="اعتماد الاحتياج" disabled={busy} onPress={() => review(n, "accepted")} /><Button title="عدم اعتماد" variant="secondary" disabled={busy} onPress={() => review(n, "declined")} /></StaffActions> : null}
        </StaffRow>
      ))}
      {ask.node}
    </View>
  );
}

function PdPlans({ d, fd, onOpen, reload }: { d: Data; fd: Data; onOpen: (id: string) => void; reload: () => void }) {
  const [teacher, setTeacher] = useState(""); const { busy, run, node } = useRunner();
  const workTeachers = d.teachers.filter((t) => !t.self);
  return (
    <>
      {node}
      {workTeachers.length ? <><SelectField label="معلم الخطة الجديدة" value={teacher} options={[{ value: "", label: "اختر المعلم" }, ...workTeachers.map((t) => ({ value: t.id, label: `${t.name} — ${t.school}` }))]} onChange={setTeacher} />
        <StaffActions><Button title="خطة تطوير فردية" disabled={!teacher || busy} onPress={() => { const t = d.teachers.find((x) => x.id === teacher); if (t) void run(async () => { const id = await rpc<string>("sv4_plan_save", { _id: null, _rev: null, _p: { school_id: t.school_id, teacher_id: t.id, data: { need_ids: [] } } }); reload(); onOpen(id); }, "أُنشئت مسودة الخطة"); }} /></StaffActions></> : null}
      {!fd.plans.length ? <Notice tone="info">لا خطط تطوير في هذا النطاق</Notice> : fd.plans.map((p) => (
        <StaffRow key={p.id} icon={BookOpenCheck} tone={ptone(p.status)} title={p.teacher} onPress={() => onOpen(p.id)} chips={[{ label: `${M.PLAN_STATUS[p.status]} · إصدار ${p.version}`, tone: ptone(p.status) }]}
          lines={[`${p.school} · ${p.data.goals?.length ?? 0} أهداف · ${p.data.activities?.length ?? 0} أنشطة`, `كتبها ${p.author}${p.handler ? ` · يتابعها ${p.handler}` : ""}`]} />
      ))}
    </>
  );
}

function PlanDetail({ plan, d, me, onBack, onOpen, reload }: { plan: DevPlan; d: Data; me: SvMe; onBack: () => void; onOpen: (id: string) => void; reload: () => void }) {
  const editable = plan.can_work && (plan.status === "draft" || plan.status === "needs_info");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const act = async (action: "submit" | "approve" | "return") => {
    const text = action === "return" ? await ask.askText({ title: "ما المطلوب استكماله؟", label: "المطلوب", required: true, text: true }) : null; if (action === "return" && !text) return;
    if (action === "approve" && !(await ask.confirm("اعتماد الخطة؟ بعد الاعتماد لا تُعدّل إلا بإصدار جديد.", undefined, "تأكيد الاعتماد"))) return;
    await run(() => rpc("sv4_plan_act", { _id: plan.id, _rev: plan.rev, _action: action, _text: text }), { submit: "أُرسلت الخطة للمراجعة", approve: "اعتُمدت الخطة", return: "أُعيدت الخطة للاستكمال" }[action], reload);
  };
  const revise = async () => { const r = await ask.askText({ title: "سبب الإصدار الجديد", label: "السبب", required: true, text: true }); if (r) await run(async () => { const id = await rpc<string>("sv4_plan_revise", { _id: plan.id, _rev: plan.rev, _reason: r }); reload(); onOpen(id); }, "أُنشئ إصدار جديد؛ الإصدار المعتمد باقٍ حتى اعتماد الجديد"); };
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title="العودة إلى الخطط" variant="ghost" onPress={onBack} /></StaffActions>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17 }}>خطة تطوير فردية — {plan.teacher}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{plan.school} · {M.PLAN_STATUS[plan.status]} · إصدار {ltr(plan.version)} · كتبها {plan.author}{plan.handler ? ` · يتابعها حاليًا ${plan.handler}` : ""}{plan.approver ? ` · اعتمدها ${plan.approver}` : ""}{plan.revision_reason ? `\nسبب الإصدار: ${plan.revision_reason}` : ""}{"\n"}اعتماد الخطة وتنفيذها والتحقق من أثرها ثلاث خطوات منفصلة.</AppText>
      {plan.needs_reason ? <Notice tone="info">مطلوب: {plan.needs_reason}</Notice> : null}
      {node}
      {editable ? <PlanWizard plan={plan} d={d} reload={reload} onSubmit={() => act("submit")} /> : <PlanView plan={plan} />}
      <StaffActions>
        {plan.can_approve ? <><Button title="اعتماد الخطة" disabled={busy} onPress={() => act("approve")} /><Button title="إعادة للاستكمال" variant="secondary" disabled={busy} onPress={() => act("return")} /></> : null}
        {plan.can_revise ? <Button title="إصدار جديد للتعديل" variant="secondary" disabled={busy} onPress={revise} /> : null}
      </StaffActions>
      {plan.status !== "superseded" && (me.owner || me.schools.some((s) => s.id === plan.school_id && s.principal)) ? <Handover plan={plan} reload={reload} /> : null}
      {plan.status === "approved" ? <><Activities plan={plan} reload={reload} /><Reviews plan={plan} reload={reload} /></> : null}
      {ask.node}
    </View>
  );
}

function Handover({ plan, reload }: { plan: DevPlan; reload: () => void }) {
  const [open, setOpen] = useState(false); const [to, setTo] = useState(""); const ask = useStaffAsk(); const { run, node } = useRunner();
  const pool = useLoad(() => (open ? rpc<{ id: string; name: string }[]>("sv4_handover_pool", { _plan: plan.id }) : Promise.resolve([])), [open]);
  if (!open) return <StaffActions><Button title="تسليم المتابعة" variant="ghost" onPress={() => setOpen(true)} /></StaffActions>;
  return (
    <View style={{ gap: 8 }}>{node}
      <SelectField label="مستلم الخطة" value={to} options={[{ value: "", label: "من له إسناد مطابق" }, ...(pool.data ?? []).map((u) => ({ value: u.id, label: u.name }))]} onChange={setTo} />
      <StaffActions><Button title="تسليم" disabled={!to} onPress={async () => { const reason = await ask.askText({ title: "سبب التسليم", label: "السبب", required: true, text: true }); if (reason) await run(() => rpc("sv4_plan_handover", { _id: plan.id, _to: to, _reason: reason }), "سُلّمت الخطة مع حفظ كاتبها الأصلي", () => { setOpen(false); reload(); }); }} /><Button title="إلغاء" variant="ghost" onPress={() => setOpen(false)} /></StaffActions>
      {ask.node}
    </View>
  );
}

const STEPS = ["الاحتياجات", "الأهداف", "الأنشطة والمواعيد", "المراجعة والإرسال"];
function PlanWizard({ plan, d, reload, onSubmit }: { plan: DevPlan; d: Data; reload: () => void; onSubmit: () => void }) {
  const uid = useUid(); const [rev, setRev] = useState(plan.rev);
  const [data, setData] = useState<PlanData>(() => JSON.parse(JSON.stringify(plan.data)) as PlanData); const [step, setStep] = useState(0); const [dirty, setDirty] = useState(false);
  const { busy, run, node } = useRunner();
  const upd = (x: PlanData) => { setDirty(true); setData(x); };
  const owners = [{ value: plan.teacher_user ?? "", label: `المعلم: ${plan.teacher}` }, { value: uid, label: "أنا" }].filter((o) => o.value);
  const needs = d.needs.filter((n) => n.teacher_id === plan.teacher_id && (n.status === "accepted" || n.status === "linked"));
  const goals = data.goals ?? []; const acts = data.activities ?? []; const missing = M.planMissing(data);
  const setGoal = (i: number, k: keyof Goal, v: string) => upd({ ...data, goals: goals.map((g, j) => (j === i ? { ...g, [k]: v } : g)) });
  const setAct = (i: number, k: keyof Activity, v: string) => upd({ ...data, activities: acts.map((a, j) => (j === i ? { ...a, [k]: v } : a)) });
  const save = () => run(async () => { await rpc("sv4_plan_save", { _id: plan.id, _rev: rev, _p: { data } }); setRev(rev + 1); setDirty(false); reload(); }, "حُفظت المسودة");
  return (
    <View style={{ gap: 10 }}>
      <SChips items={STEPS.map((s, i) => ({ key: String(i), label: `${ltr(i + 1)}. ${s}` }))} value={String(step)} onChange={(v) => setStep(Number(v))} label="خطوات الخطة" />
      {node}
      {step === 0 ? (needs.length ? needs.map((n) => <Tog key={n.id} label={`${n.domain}: ${n.description}`} on={data.need_ids?.includes(n.id) ?? false} yes="مرتبط" no="غير مرتبط" set={(on) => upd({ ...data, need_ids: on ? [...(data.need_ids ?? []), n.id] : (data.need_ids ?? []).filter((x) => x !== n.id) })} />) : <Notice tone="info">لا احتياجات معتمدة لهذا المعلم بعد. اعتمد احتياجًا من تبويب «المعلمون» أولًا.</Notice>) : null}
      {step === 1 ? <>
        {goals.map((g, i) => (
          <View key={i} style={{ gap: 8 }}><SSection title={`الهدف ${ltr(i + 1)}`} />
            <TextField label="الهدف" value={g.goal} onChangeText={(v) => setGoal(i, "goal", v)} /><TextField label="مؤشر التحقق" value={g.indicator} onChangeText={(v) => setGoal(i, "indicator", v)} />
            <TextField label="خط الأساس (إن توفر)" value={g.baseline ?? ""} onChangeText={(v) => setGoal(i, "baseline", v)} /><TextField label="المستهدف" value={g.target} onChangeText={(v) => setGoal(i, "target", v)} />
            <DateField label="الموعد" value={g.due} onChange={(v) => setGoal(i, "due", v)} /><SelectField label="المسؤول" value={g.owner} options={owners} onChange={(v) => setGoal(i, "owner", v)} placeholder="المسؤول" />
            <StaffActions><Button title="حذف الهدف" variant="ghost" onPress={() => upd({ ...data, goals: goals.filter((_, j) => j !== i) })} /></StaffActions></View>
        ))}
        <StaffActions><Button title="إضافة هدف" variant="secondary" onPress={() => upd({ ...data, goals: [...goals, { goal: "", indicator: "", baseline: "", target: "", due: "", owner: plan.teacher_user ?? "" }] })} /></StaffActions></> : null}
      {step === 2 ? <>
        {acts.map((a, i) => (
          <View key={i} style={{ gap: 8 }}><SSection title={`النشاط ${ltr(i + 1)}`} />
            <SelectField label="النوع" value={a.type} options={opts(M.ACT_TYPE)} onChange={(v) => setAct(i, "type", v)} placeholder="النوع" /><TextField label="العنوان" value={a.title} onChangeText={(v) => setAct(i, "title", v)} />
            <DateField label="الموعد" value={a.due} onChange={(v) => setAct(i, "due", v)} /><SelectField label="المسؤول" value={a.owner} options={owners} onChange={(v) => setAct(i, "owner", v)} placeholder="المسؤول" />
            <StaffActions><Button title="حذف النشاط" variant="ghost" onPress={() => upd({ ...data, activities: acts.filter((_, j) => j !== i) })} /></StaffActions></View>
        ))}
        <StaffActions><Button title="إضافة نشاط" variant="secondary" onPress={() => upd({ ...data, activities: [...acts, { type: "", title: "", due: "", owner: plan.teacher_user ?? "" }] })} /></StaffActions></> : null}
      {step === 3 ? (missing.length ? <Notice tone="error">{missing.join("\n")}</Notice> : <AppText color={T.ink} style={{ fontSize: 13 }}>الخطة مكتملة للإرسال. احفظ ثم أرسلها للمراجعة.</AppText>) : null}
      <AppText color={T.text2} style={{ fontSize: 12 }}>يمكن حفظ مسودة ناقصة؛ يُتحقق من الاكتمال عند الإرسال.</AppText>
      <StaffActions><Button title="حفظ المسودة" disabled={!dirty || busy} onPress={save} />{step > 0 ? <Button title="السابق" variant="ghost" onPress={() => setStep(step - 1)} /> : null}{step < 3 ? <Button title="التالي" variant="ghost" onPress={() => setStep(step + 1)} /> : null}<Button title="إرسال للمراجعة" variant="secondary" disabled={busy || dirty || !!missing.length} onPress={onSubmit} /></StaffActions>
    </View>
  );
}

function PlanView({ plan }: { plan: DevPlan }) {
  const L = ({ s }: { s: string }) => <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{s}</AppText>;
  return (
    <View style={{ gap: 6 }}>
      <SSection title="الاحتياجات المرتبطة" />{plan.needs.map((n) => <L key={n.id} s={`• ${n.domain} — ${n.description}`} />)}
      <SSection title="الأهداف" />{(plan.data.goals ?? []).map((g, i) => <L key={i} s={`${i + 1}. ${g.goal} · المؤشر: ${g.indicator} · الأساس: ${g.baseline || "غير متوفر"} · المستهدف: ${g.target} · ${g.due}`} />)}
      <SSection title="الأنشطة" />{(plan.data.activities ?? []).map((a, i) => <L key={i} s={`${i + 1}. ${M.ACT_TYPE[a.type] ?? a.type}: ${a.title} · ${a.due}`} />)}
    </View>
  );
}

function Activities({ plan, reload }: { plan: DevPlan; reload: () => void }) {
  const uid = useUid(); const [edit, setEdit] = useState<{ idx: number; state: string; note: string } | null>(null); const { busy, run, node } = useRunner();
  const files = useLoad(() => rpc<{ id: string; name: string; activity_idx: number; uploader: string }[]>("sv4_file_list", { _plan: plan.id }), [plan.id]);
  return (
    <View style={{ gap: 8 }}>
      <SSection title="تنفيذ الأنشطة والشواهد" />
      <AppText color={T.text2} style={{ fontSize: 12 }}>يحدّث المعلم أو مسؤول النشاط التقدم؛ يتحقق المخوّل، ولا يتحقق مسؤول النشاط من نشاطه.</AppText>
      {node}
      {(plan.data.activities ?? []).map((a, i) => {
        const last = M.lastState(plan.progress, i); const mine = a.owner === uid || plan.is_teacher;
        const states = [...(mine || plan.can_work ? ["ongoing", "submitted", "blocked"] : []), ...(plan.can_verify && a.owner !== uid ? ["completed", "reopened"] : [])];
        return (
          <StaffRow key={i} icon={BookOpenCheck} tone={last ? ptone(last.state) : "muted"} title={`${ltr(i + 1)}. ${M.ACT_TYPE[a.type] ?? a.type}: ${a.title}`}
            lines={[a.due, last ? M.ACT_STATE[last.state] : "لا تحديث بعد", last?.note ? `${last.note} — ${last.actor}` : null, ...(files.data ?? []).filter((f) => f.activity_idx === i).map((f) => `ملف: ${f.name} — ${f.uploader}`)]}>
            {(files.data ?? []).filter((f) => f.activity_idx === i).map((f) => <StaffActions key={f.id}><Button title={`تنزيل ${f.name}`} variant="ghost" disabled={busy} onPress={() => run(() => openEvidence(f.id), "فُتح الملف")} /></StaffActions>)}
            {edit?.idx === i ? (
              <View style={{ gap: 8 }}>
                <SelectField label="الحالة" value={edit.state} options={states.map((s) => ({ value: s, label: M.ACT_STATE[s]! }))} onChange={(v) => setEdit({ ...edit, state: v })} />
                <TextField label="شاهد أو سبب" value={edit.note} onChangeText={(v) => setEdit({ ...edit, note: v })} multiline />
                <StaffActions><Button title="حفظ" disabled={busy} onPress={() => run(() => rpc("sv4_activity_update", { _plan: plan.id, _idx: i, _state: edit.state, _note: edit.note }), "سُجل التحديث دون تغيير الخطة المعتمدة", () => { setEdit(null); reload(); })} /><Button title="إلغاء" variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
              </View>
            ) : states.length ? <StaffActions><Button title="تحديث النشاط" variant="secondary" onPress={() => setEdit({ idx: i, state: states[0]!, note: "" })} />{mine || plan.can_work ? <Button title="رفع شاهد" variant="secondary" disabled={busy} onPress={() => run(() => pickAndUploadEvidence((f) => rpc<{ id: string }>("sv4_file_create", { _p: { dev_plan_id: plan.id, activity_idx: i, name: f.name, mime: f.mime, size: f.size } })), "حُفظ الشاهد", files.reload)} /> : null}</StaffActions> : null}
          </StaffRow>
        );
      })}
    </View>
  );
}

function Reviews({ plan, reload }: { plan: DevPlan; reload: () => void }) {
  const [v, setV] = useState({ held_on: "", notes: "", impact: "not_measured", evidence: "", teacher_visible: false }); const { busy, run, node } = useRunner();
  const blocked = M.impactNeedsEvidence(v.impact, v.evidence);
  return (
    <View style={{ gap: 8 }}>
      <SSection title="جلسات المراجعة ومتابعة الأثر" />{node}
      {plan.reviews.map((r) => <AppText key={r.id} color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{r.held_on} · {r.notes} · {M.impactLine(r.impact, r.evidence)} — {r.author}{r.teacher_visible ? " · مشتركة مع المعلم" : ""}</AppText>)}
      {plan.can_verify ? <>
        <DateField label="موعد الجلسة" value={v.held_on} onChange={(x) => setV({ ...v, held_on: x })} />
        <SelectField label="حالة الأثر" value={v.impact} options={opts(M.IMPACT)} onChange={(x) => setV({ ...v, impact: x })} />
        <TextField label="ملاحظات الجلسة" value={v.notes} onChangeText={(x) => setV({ ...v, notes: x })} multiline />
        <TextField label="الدليل الموثق (مطلوب عند إثبات أثر)" value={v.evidence} onChangeText={(x) => setV({ ...v, evidence: x })} />
        {blocked ? <Notice tone="error">اختيار حالة أثر يحتاج دليلًا موثقًا؛ لا يُستنتج التحسن أو عدمه دون دليل.</Notice> : null}
        <Tog label="مشاركة مع المعلم" on={v.teacher_visible} set={(x) => setV({ ...v, teacher_visible: x })} yes="مشاركة" no="غير مشاركة" />
        <StaffActions><Button title="حفظ الجلسة" disabled={blocked || busy || !v.held_on} onPress={() => run(() => rpc("sv4_plan_review_save", { _plan: plan.id, _p: v }), "حُفظت جلسة المراجعة", () => { setV({ held_on: "", notes: "", impact: "not_measured", evidence: "", teacher_visible: false }); reload(); })} /></StaffActions></> : null}
    </View>
  );
}

function PdPrograms({ me, d, fd, reload }: { me: SvMe; d: Data; fd: Data; reload: () => void }) {
  const [open, setOpen] = useState<string | null>(null); const [creating, setCreating] = useState(false);
  const canCreate = me.owner || me.schools.some((s) => s.principal) || me.live.length > 0;
  const cur = d.programs.find((p) => p.id === open);
  if (cur) return <ProgramDetail key={cur.id + cur.rev} p={cur} d={d} me={me} onBack={() => setOpen(null)} reload={reload} />;
  return (
    <>
      {canCreate && !creating ? <StaffActions><Button title="برنامج تطوير" onPress={() => setCreating(true)} /></StaffActions> : null}
      {creating ? <ProgramForm me={me} d={d} onDone={() => { setCreating(false); reload(); }} /> : null}
      {!fd.programs.length ? <Notice tone="info">لا برامج في هذا النطاق</Notice> : fd.programs.map((p) => (
        <StaffRow key={p.id} icon={Award} tone={ptone(p.status)} title={p.title} onPress={() => setOpen(p.id)} chips={[{ label: M.PROG_STATUS[p.status], tone: ptone(p.status) }]} lines={[`${p.school} · ${M.MODE[p.mode]} · ${p.trainer_name}`, `${p.sessions.filter((s) => s.status === "scheduled").length} جلسات`]} />
      ))}
      <Meetings d={d} fd={fd} reload={reload} />
    </>
  );
}

function ProgramForm({ me, d, p, onDone }: { me: SvMe; d: Data; p?: Program | undefined; onDone: () => void }) {
  const [v, setV] = useState({ school_id: p?.school_id ?? (me.schools.length === 1 ? me.schools[0]!.id : ""), title: p?.title ?? "", objectives: p?.objectives ?? "", audience: p?.audience ?? "", trainer_name: p?.trainer_name ?? "", mode: p?.mode ?? "in_person", location: p?.location ?? "", meeting_url: p?.meeting_url ?? "", need_ids: p?.need_ids ?? ([] as string[]) });
  const { busy, run, node } = useRunner(); const set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const urlBad = v.mode !== "in_person" && v.meeting_url !== "" && !M.validMeetingUrl(v.meeting_url);
  const needs = d.needs.filter((n) => n.school_id === v.school_id && (n.status === "accepted" || n.status === "linked"));
  return (
    <View style={{ gap: 8 }}>
      {node}
      {!p ? <SelectField label="الفرع" value={v.school_id} options={me.schools.map((s) => ({ value: s.id, label: s.name }))} onChange={set("school_id")} placeholder="الفرع" /> : null}
      <TextField label="عنوان البرنامج" value={v.title} onChangeText={set("title")} /><TextField label="الأهداف" value={v.objectives} onChangeText={set("objectives")} multiline />
      <TextField label="الفئة المستهدفة" value={v.audience} onChangeText={set("audience")} /><TextField label="المدرب" value={v.trainer_name} onChangeText={set("trainer_name")} />
      <SelectField label="وسيلة الانعقاد" value={v.mode} options={opts(M.MODE)} onChange={set("mode")} />
      {v.mode !== "virtual" ? <TextField label="المكان" value={v.location} onChangeText={set("location")} /> : null}
      {v.mode !== "in_person" ? <><TextField label="رابط الاجتماع (https)" value={v.meeting_url} onChangeText={set("meeting_url")} />{urlBad ? <Notice tone="error">الرابط يجب أن يبدأ بـ https://</Notice> : null}</> : null}
      {needs.map((n) => <Tog key={n.id} label={`${n.teacher}: ${n.domain}`} on={v.need_ids.includes(n.id)} yes="مرتبط" no="غير مرتبط" set={(on) => setV({ ...v, need_ids: on ? [...v.need_ids, n.id] : v.need_ids.filter((x) => x !== n.id) })} />)}
      <StaffActions><Button title="حفظ" disabled={busy || urlBad || v.title.trim().length < 3} onPress={() => run(() => rpc("sv4_program_save", { _id: p?.id ?? null, _rev: p?.rev ?? null, _p: v }), "حُفظ البرنامج", onDone)} /><Button title="إلغاء" variant="ghost" onPress={onDone} /></StaffActions>
    </View>
  );
}

function ProgramDetail({ p, d, me, onBack, reload }: { p: Program; d: Data; me: SvMe; onBack: () => void; reload: () => void }) {
  const uid = useUid(); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState(false); const [sd, setSd] = useState(""); const [ss, setSs] = useState(""); const [se, setSe] = useState(""); const [nom, setNom] = useState("");
  const call = (fn: string, args: Record<string, unknown>, msg: string) => run(() => rpc(fn, args), msg, reload);
  const act = async (action: "open" | "close" | "cancel") => { const text = action === "cancel" ? await ask.askText({ title: "سبب إلغاء البرنامج", label: "السبب", required: true, text: true }) : null; if (action === "cancel" && !text) return; await call("sv4_program_act", { _id: p.id, _rev: p.rev, _action: action, _text: text }, "حُدّثت حالة البرنامج"); };
  const enroll = async (action: string, u: string | null, need = false) => { const reason = need ? await ask.askText({ title: action === "excuse" ? "سبب الاعتذار" : "سبب الإلغاء", label: "السبب", required: true, text: true }) : null; if (need && !reason) return; await call("sv4_enroll", { _program: p.id, _user: u, _action: action, _reason: reason }, "حُدّث التسجيل"); };
  const mine = p.enrollments.find((e) => e.user_id === uid); const myHours = M.verifiedHours(p, uid);
  const teachers = d.teachers.filter((t) => t.school_id === p.school_id && t.user_id && !p.enrollments.some((e) => e.user_id === t.user_id && (e.status === "registered" || e.status === "nominated")));
  const live = p.sessions.filter((s) => s.status === "scheduled");
  const certificate = () => {
    const rows = live.filter((x) => mine?.attendance.some((a) => a.session_id === x.id && a.status === "present")).map((x) => [`${riyadhText(x.starts_at).replace(" (الرياض)", "")} — ${(riyadhText(x.ends_at).split("، ").pop() ?? "").replace(" (الرياض)", "")}`, Number(x.hours)] as [string, number]);
    void shareTable(M.INTERNAL_CERT, [`المشارك: ${mine?.name ?? ""}`, `البرنامج: ${p.title}`, `المدرب: ${p.trainer_name}`, `نمط التنفيذ: ${M.MODE[p.mode]}`, `عدد الجلسات الموثقة: ${rows.length}`, "تُحسب الساعات من الجلسات المجدولة التي سُجل حضورك فيها فقط، وكل جلسة مرة واحدة. هذه إفادة داخلية صادرة من النظام وليست شهادة معتمدة رسميًا ولا تحمل توقيعًا أو ختمًا."], ["الجلسة (بتوقيت الرياض)", "الساعات"], [...rows, ["مجموع الساعات الموثقة", myHours]]);
  };
  const closed = p.status === "closed" || p.status === "cancelled";
  if (edit) return <View style={{ gap: 8 }}><ProgramForm me={me} d={d} p={p} onDone={() => { setEdit(false); reload(); }} /></View>;
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title="العودة إلى البرامج" variant="ghost" onPress={onBack} /></StaffActions>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17 }}>{p.title}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{p.school} · {M.PROG_STATUS[p.status]} · {M.MODE[p.mode]} · المدرب: {p.trainer_name}{p.location ? ` · ${p.location}` : ""}{"\n"}{p.objectives}{p.audience ? `\nالفئة: ${p.audience}` : ""}{p.cancel_reason ? `\nسبب الإلغاء: ${p.cancel_reason}` : ""}</AppText>
      {p.meeting_url ? <StaffActions><Button title="رابط الاجتماع" variant="secondary" onPress={() => void Linking.openURL(p.meeting_url!)} /></StaffActions> : null}
      {node}
      {p.can_manage && !closed ? <StaffActions>{p.status === "draft" ? <Button title="فتح التسجيل" disabled={busy} onPress={() => act("open")} /> : null}{p.status === "open" ? <Button title="إغلاق البرنامج" variant="secondary" disabled={busy} onPress={() => act("close")} /> : null}<Button title="تعديل البيانات" variant="secondary" onPress={() => setEdit(true)} /><Button title="إلغاء البرنامج" variant="ghost" disabled={busy} onPress={() => act("cancel")} /></StaffActions> : null}
      {!p.can_manage ? (
        <View style={{ gap: 6 }}>
          <AppText color={T.ink} style={{ fontSize: 13 }}>حالتك: {mine ? M.ENROLL[mine.status] : "غير مسجل"} · الساعات الموثقة بالحضور: {ltr(myHours)}</AppText>
          <StaffActions>{p.status === "open" && mine?.status !== "registered" ? <Button title="التسجيل في البرنامج" disabled={busy} onPress={() => enroll("register", null)} /> : null}{mine && (mine.status === "registered" || mine.status === "nominated") ? <Button title="اعتذار" variant="secondary" disabled={busy} onPress={() => enroll("excuse", null, true)} /> : null}</StaffActions>
          {myHours > 0 ? <StaffActions><Button title="إفادة الحضور (تصدير)" variant="secondary" onPress={certificate} /></StaffActions> : null}
          <AppText color={T.text2} style={{ fontSize: 12 }}>التسجيل وحده لا يعني الحضور؛ يُوثّق الحضور لكل جلسة. {myHours > 0 ? `${M.INTERNAL_CERT}: ${ltr(myHours)} ساعة موثقة.` : ""}</AppText>
        </View>
      ) : null}
      <SSection title="الجلسات" />
      {p.sessions.map((s) => (
        <StaffRow key={s.id} icon={Award} tone={s.status === "cancelled" ? "danger" : "muted"} title={`${riyadhText(s.starts_at)} — ${riyadhText(s.ends_at)}`} lines={[`${s.hours} ساعة · ${s.status === "cancelled" ? `ملغاة: ${s.cancel_reason}` : "مجدولة"}`]}>
          {p.can_manage && s.status === "scheduled" ? <StaffActions><Button title="إلغاء الجلسة" variant="ghost" onPress={async () => { const r = await ask.askText({ title: "سبب إلغاء الجلسة", label: "السبب", required: true, text: true }); if (r) await call("sv4_session_cancel", { _id: s.id, _reason: r }, "أُلغيت الجلسة"); }} /></StaffActions> : null}
        </StaffRow>
      ))}
      {p.can_manage && !closed ? (
        <View style={{ gap: 8 }}>
          <DateField label="تاريخ الجلسة" value={sd} onChange={setSd} /><TimeField showLabel label="البداية (الرياض)" value={ss} onChange={setSs} /><TimeField showLabel label="النهاية (الرياض)" value={se} onChange={setSe} />
          <StaffActions><Button title="إضافة جلسة" disabled={!sd || !ss || !se || busy} onPress={() => call("sv4_session_save", { _program: p.id, _id: null, _p: { starts_at: fromRiyadh(sd, ss), ends_at: fromRiyadh(sd, se) } }, "أُضيفت الجلسة").then(() => { setSd(""); setSs(""); setSe(""); })} /></StaffActions>
        </View>
      ) : null}
      {p.can_manage ? (
        <View style={{ gap: 8 }}>
          <SSection title="المشاركون والحضور" />
          {!closed ? <><SelectField label="ترشيح معلم" value={nom} options={[{ value: "", label: "ترشيح معلم" }, ...teachers.map((t) => ({ value: t.user_id!, label: t.name }))]} onChange={setNom} /><StaffActions><Button title="ترشيح" disabled={!nom || busy} onPress={async () => { await enroll("nominate", nom); setNom(""); }} /></StaffActions></> : null}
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

function EnrollRow({ e, p, live, call, enroll }: { e: Enrollment; p: Program; live: Program["sessions"]; call: (fn: string, a: Record<string, unknown>, m: string) => Promise<unknown>; enroll: (a: string, u: string | null, n?: boolean) => Promise<void> }) {
  return (
    <StaffRow icon={UserRound} tone={ptone(e.status)} title={e.name} chips={[{ label: M.ENROLL[e.status] ?? e.status, tone: ptone(e.status) }]} lines={[`الساعات الموثقة: ${M.verifiedHours(p, e.user_id)}`]}>
      {(e.status === "registered" || e.status === "excused") ? live.map((s, i) => {
        const a = e.attendance.find((x) => x.session_id === s.id); const started = new Date(s.starts_at) <= new Date();
        return started ? <SelectField key={s.id} label={`حضور الجلسة ${ltr(i + 1)}`} value={a?.status ?? ""} options={opts(M.ATTEND)} placeholder="—" onChange={(v) => void call("sv4_attend", { _session: s.id, _user: e.user_id, _status: v }, "سُجل الحضور")} /> : <AppText key={s.id} color={T.text2} style={{ fontSize: 12 }}>الجلسة {ltr(i + 1)}: لم تبدأ</AppText>;
      }) : null}
      {e.status !== "cancelled" ? <StaffActions><Button title="إلغاء التسجيل" variant="ghost" onPress={() => enroll("cancel", e.user_id, true)} /></StaffActions> : null}
    </StaffRow>
  );
}

type FForm = { id: string; title: string; version: number; source: { type: string }; spec: { sections: { title: string; fields: { key: string; label: string; type: string; options?: string[] }[] }[] } } | null;
function FeedbackForms({ p, reload }: { p: Program; reload: () => void }) {
  return <View style={{ gap: 8 }}><SSection title="تقييم البرنامج والمدرب" /><AppText color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>{M.ANON_NOTE}</AppText>{(["program_eval", "trainer_eval"] as const).map((k) => <FeedbackOne key={k} p={p} kind={k} reload={reload} />)}</View>;
}
function FeedbackOne({ p, kind, reload }: { p: Program; kind: "program_eval" | "trainer_eval"; reload: () => void }) {
  const done = p.my_feedback.includes(kind); const [a, setA] = useState<Record<string, string>>({}); const [named, setNamed] = useState<"" | "yes" | "no">(""); const { busy, run, node } = useRunner();
  const f = useLoad(() => (done ? Promise.resolve(null) : rpc<FForm>("sv4_feedback_form", { _program: p.id, _kind: kind })), [p.id, kind, done]);
  const label = kind === "program_eval" ? "تقييم البرنامج" : "تقييم المدرب";
  if (done) return <AppText color={T.ink} style={{ fontSize: 13 }}>{label}: سجّلت تقييمك.</AppText>;
  if (f.error) return <Notice tone="error">تعذر تحميل نموذج التقييم</Notice>;
  if (!f.data) return <AppText color={T.text2} style={{ fontSize: 12.5 }}>{label}: {f.loading ? "…" : "لم يعتمد المالك أو مفوضه نموذج التقييم بعد؛ لا يمكن التقييم الآن."}</AppText>;
  const fields = f.data.spec.sections.flatMap((s) => s.fields).filter((x) => x.key !== "program_ref" && x.key !== "trainer");
  return (
    <View style={{ gap: 8 }}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{label} — {f.data.title} (إصدار {ltr(f.data.version)}){f.data.source?.type === "internal" ? " · نموذج داخلي" : ""}</AppText>{node}
      {fields.map((x) => x.type === "select" ? <SelectField key={x.key} label={x.label} value={a[x.key] ?? ""} options={(x.options ?? []).map((o) => ({ value: o, label: o }))} placeholder="— اختر —" onChange={(v) => setA({ ...a, [x.key]: v })} /> : <TextField key={x.key} label={x.label} value={a[x.key] ?? ""} onChangeText={(v) => setA({ ...a, [x.key]: v })} multiline />)}
      <SChips items={[{ key: "yes", label: "مسماة (يظهر اسمي)" }, { key: "no", label: "غير مسماة في الملخصات" }]} value={named} onChange={(v) => setNamed(v as "yes" | "no")} label="هوية الاستجابة" />
      <StaffActions><Button title="إرسال التقييم" disabled={!named || busy} onPress={() => run(() => rpc("sv4_feedback_save", { _program: p.id, _kind: kind, _named: named === "yes", _answers: a }), "سُجل تقييمك", reload)} /></StaffActions>
    </View>
  );
}
function FeedbackSummary({ p }: { p: Program }) {
  const q = useLoad(() => rpc<Feedback[]>("sv4_feedback_summary", { _program: p.id }), [p.id]);
  return (
    <View style={{ gap: 6 }}>
      <SSection title="ملخص الرضا (منفصل عن الحضور والتعلم والتطبيق والأثر)" />
      {q.error ? <Notice tone="error">تعذر تحميل الملخص</Notice> : null}
      {(q.data ?? []).map((s) => (
        <View key={s.kind} style={{ gap: 3 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{s.kind === "program_eval" ? "تقييم البرنامج" : "تقييم المدرب"}: {s.adopted ? "" : "النموذج غير معتمد بعد · "}{ltr(s.responses)} استجابة من {ltr(s.attendees)} حاضر · لم يستجب {ltr(s.no_response)}</AppText>
          {s.named.length ? <AppText color={T.text2} style={{ fontSize: 12 }}>من اختار الاستجابة المسماة (ترتيب أبجدي، دون ربط بإجاباتهم): {s.named.join("، ")}</AppText> : null}
          {s.questions === null ? <AppText color={T.text2} style={{ fontSize: 12 }}>{s.hidden === "open" ? "تُعرض أعداد الإجابات بعد إغلاق البرنامج فقط." : "أقل من 3 استجابات؛ لا تُعرض التفاصيل حتى لا يُستنتج صاحب الإجابة."}</AppText> : s.questions.map((x) => <AppText key={x.key} color={T.text2} style={{ fontSize: 12 }}>{x.label}: {Object.entries(x.counts).map(([o, n]) => `${o} ${n}`).join(" · ")} · بلا إجابة {x.unanswered}</AppText>)}
        </View>
      ))}
      <AppText color={T.text2} style={{ fontSize: 12 }}>أعداد فقط: لا متوسطات ولا نسب، والإجابة الغائبة ليست صفرًا.</AppText>
    </View>
  );
}

function Outcomes({ p, uid, reload }: { p: Program; uid: string; reload: () => void }) {
  const [v, setV] = useState({ user: "", kind: "application", due: "", tool: "" }); const { busy, run, node } = useRunner();
  const call = (fn: string, args: Record<string, unknown>, msg: string) => run(() => rpc(fn, args), msg, reload);
  const attendees = p.enrollments.filter((e) => M.verifiedHours(p, e.user_id) > 0);
  if (!p.outcomes.length && !p.can_manage) return null;
  return (
    <View style={{ gap: 8 }}>
      <SSection title="متابعة التعلم والتطبيق والأثر" />
      <AppText color={T.text2} style={{ fontSize: 12 }}>كل نوع منفصل؛ لا يُستنتج التعلم من الرضا ولا الأثر من الحضور، ولا نسبة تحسن دون قياسين متماثلين.</AppText>
      {node}
      {p.outcomes.map((o) => <OutcomeRow key={o.id} o={o} p={p} me={uid} call={call} />)}
      {p.can_manage && attendees.length ? (
        <View style={{ gap: 8 }}>
          <SelectField label="مشارك المتابعة" value={v.user} options={attendees.map((e) => ({ value: e.user_id, label: e.name }))} onChange={(x) => setV({ ...v, user: x })} placeholder="المشارك" />
          <SelectField label="نوع المتابعة" value={v.kind} options={opts(M.OUTCOME_KIND)} onChange={(x) => setV({ ...v, kind: x })} />
          <DateField label="موعد المتابعة" value={v.due} onChange={(x) => setV({ ...v, due: x })} />
          {v.kind === "learning" ? <TextField label="أداة القياس" value={v.tool} onChangeText={(x) => setV({ ...v, tool: x })} /> : null}
          <StaffActions><Button title="تحديد متابعة" disabled={!v.user || !v.due || busy} onPress={() => call("sv4_outcome_plan", { _program: p.id, _user: v.user, _kind: v.kind, _due: v.due, _tool: v.tool || null }, "حُددت المتابعة")} /></StaffActions>
        </View>
      ) : null}
    </View>
  );
}
function OutcomeRow({ o, p, me, call }: { o: Outcome; p: Program; me: string; call: (fn: string, a: Record<string, unknown>, m: string) => Promise<unknown> }) {
  const [v, setV] = useState({ evidence: "", pre: "", post: "", impact: "not_measured", note: "" });
  const canSubmit = o.state !== "verified" && ((o.kind === "application" && o.user_id === me) || (o.kind !== "application" && p.can_manage && o.user_id !== me));
  const blocked = o.kind === "impact" ? M.impactNeedsEvidence(v.impact, v.evidence) : o.kind === "application" ? v.evidence.trim().length < 3 : !v.post.trim();
  return (
    <StaffRow icon={Award} tone={o.state === "verified" ? "mint" : "muted"} title={`${M.OUTCOME_KIND[o.kind]} · ${o.name}`} lines={[`موعد ${o.due} · ${M.OUTCOME_STATE[o.state]}${o.verifier ? ` (تحقق ${o.verifier})` : ""}`, `${M.outcomeLine(o)}${o.tool ? ` · الأداة: ${o.tool}` : ""}`]}>
      {canSubmit ? (
        <View style={{ gap: 8 }}>
          {o.kind === "learning" ? <><TextField label="قبلي (اختياري)" value={v.pre} onChangeText={(x) => setV({ ...v, pre: x })} /><TextField label="بعدي" value={v.post} onChangeText={(x) => setV({ ...v, post: x })} /></> : null}
          {o.kind === "impact" ? <SelectField label="حالة الأثر" value={v.impact} options={opts(M.IMPACT)} onChange={(x) => setV({ ...v, impact: x })} /> : null}
          {o.kind !== "learning" ? <TextField label={o.kind === "application" ? "شاهد التطبيق في العمل" : "دليل الأثر"} value={v.evidence} onChangeText={(x) => setV({ ...v, evidence: x })} /> : null}
          <StaffActions><Button title="تقديم" disabled={blocked} onPress={() => call("sv4_outcome_submit", { _id: o.id, _rev: o.rev, _p: v }, "سُجلت المتابعة")} /></StaffActions>
        </View>
      ) : null}
      {p.can_manage && o.state === "submitted" && o.user_id !== me ? <StaffActions><Button title="تحقق" variant="secondary" onPress={() => call("sv4_outcome_verify", { _id: o.id, _rev: o.rev, _note: null }, "تم التحقق")} /></StaffActions> : null}
    </StaffRow>
  );
}

function Meetings({ d, fd, reload }: { d: Data; fd: Data; reload: () => void }) {
  const [link, setLink] = useState({ m: "", kind: "plan", ref: "" }); const { busy, run, node } = useRunner();
  const all = [...d.plans.map((p) => ({ kind: "plan", id: p.id, school: p.school_id, name: `خطة ${p.teacher} — إصدار ${p.version} (${M.PLAN_STATUS[p.status] ?? p.status})` })), ...d.needs.map((n) => ({ kind: "need", id: n.id, school: n.school_id, name: `احتياج ${n.teacher}: ${n.domain} (${M.NEED_STATUS[n.status] ?? n.status})` })), ...d.programs.map((g) => ({ kind: "program", id: g.id, school: g.school_id, name: `برنامج ${g.title}` }))];
  const mSchool = fd.meetings.find((m) => m.id === link.m)?.school_id; const refs = all.filter((r) => r.kind === link.kind && (!mSchool || r.school === mSchool));
  return (
    <View style={{ gap: 8 }}>
      <SSection title="الاجتماعات ومجتمعات التعلم المهني" />
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>الاجتماعات والمحاضر تُدار في قسم الاجتماعات. هنا تُربط بالخطة أو الاحتياج أو البرنامج وتُتابع إجراءاتها.</AppText>
      {node}
      {!fd.meetings.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا اجتماعات متاحة لك في النطاق.</AppText> : fd.meetings.map((m) => (
        <StaffRow key={m.id} icon={GraduationCap} title={m.title} lines={[`${riyadhText(m.starts_at)} · المحضر: ${m.minutes ? (m.minutes.status === "confirmed" ? `معتمد (إصدار ${m.minutes.version})` : "مسودة") : "لا محضر"}`, ...m.tasks.map((t) => `إجراء: ${t.title} · ${t.assignee} · ${t.due ?? "—"} · ${t.status === "done" ? "مغلق" : "مفتوح"}`), `الروابط: ${M.linkSummary(m.links)}`]} />
      ))}
      {fd.meetings.length ? <>
        <SelectField label="الاجتماع" value={link.m} options={fd.meetings.map((m) => ({ value: m.id, label: m.title }))} onChange={(x) => setLink({ ...link, m: x })} placeholder="الاجتماع" />
        <SelectField label="نوع الربط" value={link.kind} options={[{ value: "plan", label: "خطة" }, { value: "need", label: "احتياج" }, { value: "program", label: "برنامج" }]} onChange={(x) => setLink({ ...link, kind: x, ref: "" })} />
        <SelectField label="العنصر المرتبط" value={link.ref} options={refs.map((r) => ({ value: r.id, label: r.name }))} onChange={(x) => setLink({ ...link, ref: x })} placeholder="اختر" />
        <StaffActions><Button title="ربط" disabled={!link.m || !link.ref || busy} onPress={() => run(() => rpc("sv4_meeting_link", { _meeting: link.m, _kind: link.kind, _ref: link.ref }), "رُبط الاجتماع", () => { setLink({ ...link, ref: "" }); reload(); })} /></StaffActions></> : null}
    </View>
  );
}
