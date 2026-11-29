/**
 * رعاية الموهوبين.
 * مصدر الويب: src/routes/_authenticated/app/gifted-care.tsx + components/gifted/{hub,board,nominations,students,plans,programs,works,reports,model}.tsx
 * مفاتيح الصلاحية: gifted_care.view | record | manage | export (الدور الافتراضي: counselor = منسّق). التبويبات والقدرات تأتي من gt_me ({coord, viewer, nominate}).
 * الخادم هو الحكم على كل إجراء (gt_nom_act, gt_plan_act, gt_plan_copy, gt_prog_*, gt_work_* ...).
 */
import React, { useEffect, useState } from "react";
import { BackHandler } from "react-native";
import { Award, BarChart3, ClipboardList, Send, Sparkles, Users } from "../../../lib/icons";
import { SPillTabs, SSearch, SSubPage } from "../../../components/student/SKit";
import { Notice } from "../../../components/ui";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { careRpc as rpc, schoolDay } from "../../../api/staff-care";
import {
  ACT_TYPES, CARE_LABEL, GOAL_STATUS, GT_DOMAINS, GT_SOURCES, GT_STATUS, PART_LABELS, PLAN_STATUS, PROG_STATUS, REPORTS, VERIFY, WORK_KIND, WORK_LEVEL,
  boardStats, buildReport, nomActions, ownerOf, planActions, planProgress, workStats,
  type GtMe, type GtStudentRow, type Nomination, type Plan, type Program, type ReportId, type Work,
} from "./model/gifted";
import { FormBox, Kpi, KpiGrid, Note, Pick, Sub, VIEW_ONLY, fmtDay, ltr, openLink } from "./careKit";

type Tab = "board" | "nominations" | "students" | "plans" | "programs" | "works" | "reports";
const TAB_DEFS: { key: Tab; label: string; coordOnly: boolean }[] = [
  { key: "board", label: "لوحة العمل", coordOnly: true }, { key: "nominations", label: "الترشيحات", coordOnly: false }, { key: "students", label: "سجل الطلبة", coordOnly: true },
  { key: "plans", label: "خطط الرعاية", coordOnly: true }, { key: "programs", label: "البرامج والمشاركات", coordOnly: true }, { key: "works", label: "المشروعات والإنجازات", coordOnly: true }, { key: "reports", label: "التقارير", coordOnly: true },
];
const NOM_TONE: Record<string, StaffTone> = { draft: "muted", sent: "blue", review: "violet", needs_info: "amber", approved: "mint", rejected: "danger" };
const NOM_ACT: Record<string, { label: string; prompt?: string }> = {
  review: { label: "بدء المراجعة" },
  needs_info: { label: "طلب استكمال", prompt: "ما المطلوب استكماله من المرشِّح؟" },
  approve: { label: "إقرار للرعاية المدرسية", prompt: "سبب الإقرار ومستنده (يُحفظ مع اسمك وتاريخ القرار)" },
  reject: { label: "عدم الإقرار", prompt: "سبب عدم الإقرار (يظهر للمرشِّح)" },
};
const dom = (k: string) => GT_DOMAINS[k] ?? k;

export const StaffGifted: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const me = useLoad(() => (school ? rpc<GtMe>("gt_me", { _school: school }) : Promise.resolve(null)), [school]);
  const [tab, setTab] = useState<Tab | null>(null);
  const [sel, setSel] = useState<{ tab: Tab; id: string } | null>(null);
  useEffect(() => {
    if (!sel) return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setSel(null); return true; });
    return () => sub.remove();
  }, [sel]);
  const m = me.data;
  const tabs = m ? TAB_DEFS.filter((t) => m.coord || m.viewer || !t.coordOnly) : [];
  const cur: Tab | null = tab && tabs.some((t) => t.key === tab) ? tab : tabs[0]?.key ?? null;
  const go = (t: Tab, id?: string) => { if (id) { setTab(t); setSel({ tab: t, id }); } else { setSel(null); setTab(t); } };
  return (
    <SSubPage title="رعاية الموهوبين" subtitle={m?.coord ? "اكتشاف المواهب وترشيحها ورعايتها وتوثيق تقدمها" : "ترشيح الطلاب ومتابعة قرارات الترشيح"} onBack={sel ? () => setSel(null) : onBack} refreshing={me.loading} onRefresh={me.reload}>
      {!school ? <Notice tone="info">اختر مدرسة أولاً</Notice> : me.error ? <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={me.reload} render={() => null} /> : !m ? null : !m.coord && !m.viewer && !m.nominate ? (
        <Notice tone="info">لا توجد صلاحية على رعاية الموهوبين. يرشّح المعلم طلابه، ويراجع المنسق المخوّل من مدير النظام.</Notice>
      ) : (
        <>
          <Note>الترشيح المدرسي منفصل عن نتائج المقاييس الرسمية والتأهيل للبرامج الخارجية.</Note>
          {!m.coord ? <Note>{m.viewer ? `${VIEW_ONLY}: الاطلاع دون قرارات أو تعديل.` : "يمكنك ترشيح طلابك ومتابعة قرارات الترشيح."}</Note> : null}
          {tabs.length > 1 && !sel ? <SPillTabs label="أقسام رعاية الموهوبين" value={cur ?? tabs[0]!.key} onChange={(k) => go(k)} items={tabs.map((t) => ({ key: t.key, label: t.label }))} /> : null}
          {cur === "board" ? <Board school={school} go={go} /> : null}
          {cur === "nominations" ? <Nominations school={school} me={m} openId={sel?.tab === "nominations" ? sel.id : undefined} onSel={(id) => (id ? go("nominations", id) : setSel(null))} /> : null}
          {cur === "students" ? <Students school={school} /> : null}
          {cur === "plans" ? <Plans school={school} me={m} openId={sel?.tab === "plans" ? sel.id : undefined} onSel={(id) => (id ? go("plans", id) : setSel(null))} /> : null}
          {cur === "programs" ? <Programs school={school} openId={sel?.tab === "programs" ? sel.id : undefined} onSel={(id) => (id ? go("programs", id) : setSel(null))} /> : null}
          {cur === "works" ? <Works school={school} openId={sel?.tab === "works" ? sel.id : undefined} onSel={(id) => (id ? go("works", id) : setSel(null))} /> : null}
          {cur === "reports" ? <Reports school={school} /> : null}
        </>
      )}
    </SSubPage>
  );
};

/* ───────────── لوحة العمل ───────────── */
const Board: React.FC<{ school: string; go: (t: Tab, id?: string) => void }> = ({ school, go }) => {
  const d = useLoad(async () => {
    const [noms, plans, progs, works] = await Promise.all([rpc<Nomination[]>("gt_nom_list", { _school: school }), rpc<Plan[]>("gt_plan_list", { _school: school }), rpc<Program[]>("gt_prog_list", { _school: school }), rpc<Work[]>("gt_work_list", { _school: school })]);
    return { noms, plans, progs, works };
  }, [school]);
  const x = d.data;
  const s = x ? boardStats(x.plans, x.progs, x.works, schoolDay()) : null;
  const waiting = x ? x.noms.filter((r) => ["sent", "review"].includes(r.status)) : [];
  return (
    <>
      {d.loading ? null : d.error ? <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} /> : x && s ? (
        <>
          <KpiGrid>
            <Kpi icon={Send} label="ترشيحات تنتظر المراجعة" value={waiting.length} tone="amber" onPress={() => go("nominations")} />
            <Kpi icon={ClipboardList} label="طلبة في خطط جارية" value={s.inPlan} tone="mint" onPress={() => go("plans")} />
            <Kpi icon={Sparkles} label="متابعات مستحقة (14 يومًا)" value={s.dueFollow} tone="danger" onPress={() => go("plans")} />
            <Kpi icon={BarChart3} label="فرص قريبة (14 يومًا)" value={s.near} tone="blue" onPress={() => go("programs")} />
            <Kpi icon={Users} label="مشاركات موثقة" value={s.participations} tone="violet" onPress={() => go("works")} />
            <Kpi icon={Award} label="إنجازات موثقة" value={s.achievements} tone="mint" onPress={() => go("works")} />
          </KpiGrid>
          {waiting.length ? <Sub>تنتظر المراجعة</Sub> : null}
          {waiting.slice(0, 6).map((r) => <StaffRow key={r.id} icon={Send} tone="amber" title={r.student} lines={[r.grade]} chips={[{ label: GT_STATUS[r.status] ?? r.status, tone: "amber" }]} onPress={() => go("nominations", r.id)} />)}
          {!x.noms.length && !x.plans.length && !x.progs.length && !x.works.length ? <Note>ابدأ من هنا: يرشّح المعلم طالبًا من «الترشيحات»، ثم يراجع المنسق الترشيح ويُقرّه، ثم تُنشأ خطة رعاية وتُسجّل البرامج والإنجازات.</Note> : null}
        </>
      ) : null}
    </>
  );
};

/* ───────────── الترشيحات ───────────── */
const Nominations: React.FC<{ school: string; me: GtMe; openId: string | undefined; onSel: (id?: string) => void }> = ({ school, me, openId, onSel }) => {
  const list = useLoad(() => rpc<Nomination[]>("gt_nom_list", { _school: school }), [school]);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const [q, setQ] = useState(""); const [st, setSt] = useState("");
  const rows = (list.data ?? []).filter((r) => (!st || r.status === st) && (!q || r.student.includes(q) || (r.csmart ?? "").includes(q)));
  const r = openId ? (list.data ?? []).find((x) => x.id === openId) : undefined;
  const act = async (n: Nomination, a: string) => {
    const d = NOM_ACT[a]!; let reason: string | null = null;
    if (d.prompt) { reason = await ask.askText({ title: d.prompt, required: true }); if (!reason?.trim()) return; }
    await run(() => rpc("gt_nom_act", { _id: n.id, _rev: n.rev, _action: a, _reason: reason }), "حُفظ القرار", list.reload);
  };
  if (r) {
    return (
      <>
        <Button title="رجوع للقائمة" variant="secondary" onPress={() => onSel()} />
        <StaffRow icon={Send} tone={NOM_TONE[r.status] ?? "muted"} title={r.student} lines={[[r.stage, r.grade, r.section && `شعبة ${r.section}`].filter(Boolean).join(" · "), r.csmart ? `C-Smart ${ltr(r.csmart)}` : null, `رقم الترشيح ${ltr(r.no)}${r.year ? ` · ${r.year}` : ""}`]} chips={[{ label: GT_STATUS[r.status] ?? r.status, tone: NOM_TONE[r.status] ?? "muted" }]} />
        <FormBox title="بيانات الترشيح">
          <Note>{`المجالات: ${r.domains.map(dom).join("، ") || "—"}`}</Note>
          <Note>{`مصدر الترشيح: ${GT_SOURCES[r.source] ?? r.source}${r.nominator ? ` · المرشِّح ${r.nominator}` : ""}`}</Note>
          {r.request_note ? <Note>{`المطلوب استكماله: ${r.request_note}`}</Note> : null}
          {r.decision_reason ? <Note>{`سبب القرار: ${r.decision_reason}${r.decider ? ` · ${r.decider}` : ""}${r.decided_at ? ` · ${fmtDay(r.decided_at)}` : ""}`}</Note> : null}
        </FormBox>
        <Sub>الشواهد والمؤشرات</Sub>
        {r.indicators.length ? r.indicators.map((i, k) => <Note key={k}>{`${dom(i.domain)} · ${ltr(i.date)} — ${i.note}${i.added ? " (أضافه المنسق)" : ""}`}</Note>) : <Note>لا توجد مؤشرات.</Note>}
        {me.coord ? <StaffActions>{nomActions(r.status).map((a) => <Button key={a} title={NOM_ACT[a]!.label} variant={a === "approve" ? "primary" : "secondary"} disabled={busy} onPress={() => void act(r, a)} />)}</StaffActions> : null}
        <Note>إضافة شاهد وتعديل الترشيح متاحان في نسخة الويب.</Note>
        {node}{ask.node}
      </>
    );
  }
  return (
    <>
      <Pick label="الحالة" value={st} options={GT_STATUS} empty="كل الحالات" onChange={setSt} />
      <SSearch value={q} onChange={setQ} placeholder="اسم الطالب أو C-Smart" label="بحث في الترشيحات" />
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="لا توجد ترشيحات" onRetry={list.reload} render={(n) => (
        <StaffRow key={n.id} icon={Send} tone={NOM_TONE[n.status] ?? "muted"} title={n.student} onPress={() => onSel(n.id)} lines={[[n.grade, n.section && `شعبة ${n.section}`].filter(Boolean).join(" · "), n.domains.map(dom).join("، "), `${ltr(n.indicator_count)} مؤشر${n.mine ? " · ترشيحي" : ""}`]} chips={[{ label: GT_STATUS[n.status] ?? n.status, tone: NOM_TONE[n.status] ?? "muted" }]} />
      )} />
      <Note>ترشيح طالب جديد (المعالج) متاح في نسخة الويب.</Note>
    </>
  );
};

/* ───────────── سجل الطلبة ───────────── */
const Students: React.FC<{ school: string }> = ({ school }) => {
  const d = useLoad(async () => ({ students: await rpc<GtStudentRow[]>("gt_students", { _school: school }), plans: await rpc<Plan[]>("gt_plan_list", { _school: school }) }), [school]);
  const [q, setQ] = useState(""); const [care, setCare] = useState("");
  const rows = (d.data?.students ?? []).filter((s) => (!care || s.care === care) && (!q || s.name.includes(q) || (s.csmart ?? "").includes(q)));
  return (
    <>
      <Pick label="حالة الرعاية" value={care} options={CARE_LABEL} empty="الكل" onChange={setCare} />
      <SSearch value={q} onChange={setQ} placeholder="اسم الطالب أو C-Smart" label="بحث في سجل الطلبة" />
      <StaffList loading={d.loading} error={d.error} rows={rows} emptyTitle="لا يوجد طلبة في الرعاية بعد" onRetry={d.reload} render={(s) => (
        <StaffRow key={s.id} icon={Users} tone="violet" title={s.name} lines={[[s.stage, s.grade, s.section && `شعبة ${s.section}`].filter(Boolean).join(" · "), s.domains.map(dom).join("، "), `المسؤول: ${ownerOf(d.data?.plans ?? [], s.id) ?? "—"}${s.last ? ` · آخر متابعة ${ltr(s.last)}` : ""}`]} chips={[{ label: CARE_LABEL[s.care] ?? s.care, tone: "mint" }]} />
      )} />
      <Note>ملف الطالب التفصيلي (gt_student_file) متاح في نسخة الويب.</Note>
    </>
  );
};

/* ───────────── خطط الرعاية ───────────── */
const PLAN_TONE: Record<string, StaffTone> = { draft: "muted", ready: "blue", running: "mint", review: "amber", closed: "muted" };
const Plans: React.FC<{ school: string; me: GtMe; openId: string | undefined; onSel: (id?: string) => void }> = ({ school, me, openId, onSel }) => {
  const list = useLoad(() => rpc<Plan[]>("gt_plan_list", { _school: school }), [school]);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const [st, setSt] = useState("");
  const rows = (list.data ?? []).filter((p) => !st || p.status === st); const p = (list.data ?? []).find((x) => x.id === openId);
  const act = async (pl: Plan, a: string) => {
    let note: string | null = null;
    if (a === "close") { note = await ask.askText({ title: "نتيجة الخطة (ما الذي تحقق وما لم يتحقق؟)", required: true }); if (!note?.trim()) return; }
    await run(() => rpc("gt_plan_act", { _id: pl.id, _rev: pl.rev, _action: a, _note: note }), "حُدّثت حالة الخطة", list.reload);
  };
  if (p) {
    return (
      <>
        <Button title="رجوع للقائمة" variant="secondary" onPress={() => onSel()} />
        <StaffRow icon={ClipboardList} tone={PLAN_TONE[p.status] ?? "muted"} title={p.title} lines={[`${p.kind === "group" ? "جماعية" : "فردية"} · ${dom(p.domain)}`, `المسؤول: ${p.owner_name ?? "—"}`, p.start_date ? `${ltr(p.start_date)} ← ${ltr(p.end_date ?? "—")}` : null]} chips={[{ label: PLAN_STATUS[p.status] ?? p.status, tone: PLAN_TONE[p.status] ?? "muted" }]} />
        <FormBox title="الاحتياج والموارد">{([["الاحتياج", p.need], ["نقاط القوة", p.strengths], ["الموارد", p.resources], ["المخرجات", p.outputs], ["نتيجة الإغلاق", p.close_result]] as [string, string | null][]).filter(([, x]) => x).map(([k, x]) => <Note key={k}>{`${k}: ${x}`}</Note>)}</FormBox>
        <Sub>الأهداف</Sub>
        {p.goals.map((g, i) => <Note key={i}>{`${i + 1}. ${g.text}${g.criteria ? ` — المعيار: ${g.criteria}` : ""}${g.owner ? ` · ${g.owner}` : ""}${g.due ? ` · ${ltr(g.due)}` : ""}`}</Note>)}
        <Sub>الأنشطة</Sub>
        {p.activities.map((a, i) => <Note key={i}>{`${ACT_TYPES[a.type] ?? a.type}: ${a.title}`}</Note>)}
        <Sub>الطلبة والتقدم</Sub>
        {p.students.map((s) => { const pr = planProgress(p, s); return <FormBox key={s.id} title={s.name}><Note>{`الأهداف المتحققة ${ltr(pr.goals)} · الأنشطة المنفذة ${ltr(pr.acts)}${s.last ? ` · آخر متابعة ${ltr(s.last)}` : ""}`}</Note>{p.goals.map((_, i) => { const gs = s.goal_status[String(i)]; return gs ? <Note key={i}>{`الهدف ${i + 1}: ${GOAL_STATUS[gs.status] ?? gs.status}${gs.evidence ? ` — ${gs.evidence}` : ""}`}</Note> : null; })}</FormBox>; })}
        <Sub>المتابعات</Sub>
        {p.followups.length ? [...p.followups].reverse().map((f) => <Note key={f.id}>{`${ltr(f.on_date)} · ${p.students.find((s) => s.id === f.student_id)?.name ?? ""} — ${f.feedback}${f.student_note ? ` (ملاحظة الطالب: ${f.student_note})` : ""}${f.by ? ` · ${f.by}` : ""}`}</Note>) : <Note>لا توجد متابعات بعد.</Note>}
        {me.coord ? (
          <StaffActions>
            {planActions(p.status).map((a) => <Button key={a.a} title={a.label} variant="secondary" disabled={busy} onPress={() => void act(p, a.a)} />)}
            <Button title="نسخ كمسودة" variant="secondary" disabled={busy} onPress={() => void run(async () => { const id = await rpc<string>("gt_plan_copy", { _id: p.id }); onSel(id); }, "نُسخت كمسودة دون طلبة أو متابعات", list.reload)} />
          </StaffActions>
        ) : null}
        <Note>إنشاء الخطة وتعديلها وتسجيل المتابعات متاحان في نسخة الويب.</Note>
        {node}{ask.node}
      </>
    );
  }
  return (
    <>
      <Pick label="حالة الخطة" value={st} options={PLAN_STATUS} empty="كل الحالات" onChange={setSt} />
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="لا توجد خطط رعاية" onRetry={list.reload} render={(x) => (
        <StaffRow key={x.id} icon={ClipboardList} tone={PLAN_TONE[x.status] ?? "muted"} title={x.title} onPress={() => onSel(x.id)} lines={[`${x.kind === "group" ? "جماعية" : "فردية"} · ${dom(x.domain)} · ${ltr(x.students.length)} طالب`, `المسؤول: ${x.owner_name ?? "—"}`]} chips={[{ label: PLAN_STATUS[x.status] ?? x.status, tone: PLAN_TONE[x.status] ?? "muted" }]} />
      )} />
    </>
  );
};

/* ───────────── البرامج ───────────── */
const Programs: React.FC<{ school: string; openId: string | undefined; onSel: (id?: string) => void }> = ({ school, openId, onSel }) => {
  const list = useLoad(() => rpc<Program[]>("gt_prog_list", { _school: school }), [school]);
  const p = (list.data ?? []).find((x) => x.id === openId);
  if (p) {
    return (
      <>
        <Button title="رجوع للقائمة" variant="secondary" onPress={() => onSel()} />
        <StaffRow icon={Sparkles} tone="violet" title={p.title} lines={[`${p.kind === "school" ? "مدرسي" : "خارجي"} · ${dom(p.domain)}`, p.organizer, `${ltr(p.starts_on)}${p.ends_on ? ` ← ${ltr(p.ends_on)}` : ""}${p.apply_by ? ` · آخر موعد للتقديم ${ltr(p.apply_by)}` : ""}`]} chips={[{ label: PROG_STATUS[p.status] ?? p.status, tone: "violet" }]} />
        <FormBox title="التفاصيل">{([["الفئة المستهدفة", p.audience], ["الوصف", p.description], ["المسؤول", p.owner_name], ["المقاعد", p.seats === null ? "" : String(p.seats)], ["موافقة ولي الأمر", p.needs_consent ? "مطلوبة" : "غير مطلوبة"], ["تاريخ التحقق من المصدر", p.verified_on ?? ""]] as [string, string | null][]).filter(([, x]) => x).map(([k, x]) => <Note key={k}>{`${k}: ${x}`}</Note>)}</FormBox>
        {p.source_url ? <Button title="فتح مصدر البرنامج" variant="secondary" onPress={() => openLink(p.source_url!)} /> : null}
        <Note>{`مُقرّون ${ltr(p.counts.approved)} · مسجلون ${ltr(p.counts.registered)} · حاضرون ${ltr(p.counts.attending)} · أتمّوا ${ltr(p.counts.completed)} · موافقات معلقة ${ltr(p.counts.consent_pending)}`}</Note>
        {(p.participants ?? []).map((s) => <Note key={s.student_id}>{`${s.name} — ${PART_LABELS.nom[s.nom as keyof typeof PART_LABELS.nom] ?? s.nom} · ${PART_LABELS.reg[s.reg as keyof typeof PART_LABELS.reg] ?? s.reg} · ${PART_LABELS.att[s.att as keyof typeof PART_LABELS.att] ?? s.att} · ${PART_LABELS.done[s.done as keyof typeof PART_LABELS.done] ?? s.done} · الموافقة: ${PART_LABELS.consent[s.consent as keyof typeof PART_LABELS.consent] ?? s.consent}`}</Note>)}
        <Note>إنشاء البرنامج وتسجيل الطلبة والحضور والموافقات (gt_prog_save / gt_part_act) متاحة في نسخة الويب.</Note>
      </>
    );
  }
  return (
    <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد برامج بعد" onRetry={list.reload} render={(x) => (
      <StaffRow key={x.id} icon={Sparkles} tone="violet" title={x.title} onPress={() => onSel(x.id)} lines={[`${x.kind === "school" ? "مدرسي" : "خارجي"} · ${dom(x.domain)}`, `${ltr(x.starts_on)} · ${ltr(x.counts.total)} طالب`]} chips={[{ label: PROG_STATUS[x.status] ?? x.status, tone: "violet" }]} />
    )} />
  );
};

/* ───────────── المشروعات والإنجازات ───────────── */
const Works: React.FC<{ school: string; openId: string | undefined; onSel: (id?: string) => void }> = ({ school, openId, onSel }) => {
  const list = useLoad(() => rpc<Work[]>("gt_work_list", { _school: school }), [school]);
  const w = (list.data ?? []).find((x) => x.id === openId);
  const stats = workStats(list.data ?? []) as unknown as Record<string, number>;
  if (w) {
    return (
      <>
        <Button title="رجوع للقائمة" variant="secondary" onPress={() => onSel()} />
        <StaffRow icon={Award} tone={w.verify === "verified" ? "mint" : w.verify === "rejected" ? "danger" : "amber"} title={w.title} lines={[`${WORK_KIND[w.kind] ?? w.kind} · ${dom(w.domain)}`, w.members.map((m) => m.name).join("، ")]} chips={[{ label: VERIFY[w.verify] ?? w.verify, tone: w.verify === "verified" ? "mint" : "amber" }]} />
        <FormBox title="التفاصيل">{([["الوصف", w.description], ["المشرف", w.supervisor], ["المخرجات", w.outputs], ["الفعالية", w.event_name], ["الجهة", w.organizer], ["التاريخ", w.event_date], ["المستوى", w.level ? WORK_LEVEL[w.level] ?? w.level : ""], ["النتيجة", w.result], ["البرنامج", w.program], ["ملاحظة التحقق", w.verify_note], ["المتحقق", w.verifier]] as [string, string | null][]).filter(([, x]) => x).map(([k, x]) => <Note key={k}>{`${k}: ${x}`}</Note>)}</FormBox>
        {w.stages.map((s, i) => <Note key={i}>{`${s.done ? "✓" : "○"} ${s.title}`}</Note>)}
        {w.links.map((l, i) => <Button key={i} title={l.title || l.url} variant="secondary" onPress={() => openLink(l.url)} />)}
        <Note>رفع الملفات والتحقق وإضافة الأعمال متاحة في نسخة الويب.</Note>
      </>
    );
  }
  return (
    <>
      <Note>{`إنجازات ${ltr(stats["achievements"])} (متحقق منها ${ltr(stats["verified"])}) · مشاركات ${ltr(stats["participations"])} · مشروعات ${ltr(stats["projects"])} · طلبة أصحاب إنجاز ${ltr(stats["students"])}`}</Note>
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد مشروعات أو إنجازات بعد" onRetry={list.reload} render={(x) => (
        <StaffRow key={x.id} icon={Award} tone={x.verify === "verified" ? "mint" : "amber"} title={x.title} onPress={() => onSel(x.id)} lines={[`${WORK_KIND[x.kind] ?? x.kind} · ${dom(x.domain)}`, x.members.map((m) => m.name).join("، ")]} chips={[{ label: VERIFY[x.verify] ?? x.verify, tone: x.verify === "verified" ? "mint" : "amber" }]} />
      )} />
    </>
  );
};

/* ───────────── التقارير ───────────── */
const Reports: React.FC<{ school: string }> = ({ school }) => {
  const d = useLoad(async () => {
    const [students, plans, progs, works] = await Promise.all([rpc<GtStudentRow[]>("gt_students", { _school: school }), rpc<Plan[]>("gt_plan_list", { _school: school }), rpc<Program[]>("gt_prog_list", { _school: school }), rpc<Work[]>("gt_work_list", { _school: school })]);
    return { students, plans, progs, works };
  }, [school]);
  const [id, setId] = useState<ReportId>("inventory");
  const rep = d.data ? buildReport(id, d.data) : null;
  return (
    <>
      <Pick label="التقرير" value={id} options={Object.fromEntries(Object.entries(REPORTS).map(([k, v]) => [k, v.title]))} onChange={(v) => setId(v as ReportId)} />
      <Note>{REPORTS[id].def}</Note>
      {d.loading ? null : d.error ? <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} /> : rep ? (
        <>
          <Note>{rep.summary}</Note>
          {rep.rows.slice(0, 60).map((r, i) => <FormBox key={i}>{r.map((c, k) => (c === "" ? null : <Note key={k}>{`${rep.headers[k]}: ${c}`}</Note>))}</FormBox>)}
          {rep.rows.length > 60 ? <Note>{`يُعرض أول 60 سطرًا من ${rep.rows.length}. التقرير الكامل والتصدير (Excel/PDF/طباعة) في نسخة الويب.`}</Note> : <Note>التصدير (Excel/PDF/طباعة) متاح في نسخة الويب.</Note>}
        </>
      ) : null}
    </>
  );
};

export default StaffGifted;
