/**
 * الخطط العلاجية (خطط الطلاب وخطط المعلمين).
 * مصدر الويب: src/routes/_authenticated/app/remedial-plans.tsx + components/education/{desk,plan-board,plan-detail,plan-wizard,teacher-plan,plan-evidence,model}.tsx
 * مفاتيح الصلاحية: remedial_plans.view | record | manage | export (الدور الافتراضي: عرض/إنشاء حسب edu_find: can_create، وكل صف can_edit).
 * الخادم هو الحكم: can_create / can_edit / can_ack / can_self_note / can_home_note تأتي من RPC.
 */
import React, { useEffect, useState } from "react";
import { BackHandler, View } from "react-native";
import { AlertTriangle, BarChart3, CheckCircle2, ClipboardList, Clock, GraduationCap, Plus } from "../../../lib/icons";
import { SPillTabs, SSearch, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";
import { careRpc as rpc, schoolDay, storedFileUrl } from "../../../api/staff-care";
import {
  DEFAULT_SHARE, EDU_AREAS, EDU_CATEGORIES, EDU_PRIORITY, EMPTY_GOAL, EMPTY_PLAN_FILTER, EMPTY_TGOAL, EVIDENCE_SOURCES, GOAL_TEMPLATES, OUTCOMES, PHASES, PLAN_STATUS, PLAN_TABS, SHARE_LABELS,
  TEACHER_SOURCES, baselineText, compareMeasures, emptyPlan, goalDone, goalMark, isOverdue, measureText, planIssues, pct, tPlanIssues,
  type EduKind, type EduRecord, type EduStats, type GoalDetail, type PlanData, type PlanFilter, type PlanTab, type Share, type TGoal,
} from "./model/edu";
import { EvidenceAdd } from "./EvidenceAdd";
import { DateField, Fld, FormBox, Kpi, KpiGrid, Note, Pick, PickList, Sheet, Sub, Toggle, VIEW_ONLY, fmtDateTime, ltr, openLink, useCareExport } from "./careKit";

type Kind = "student_plan" | "teacher_plan";
type Opt = { id: string; name: string; stage_id?: string; grade_id?: string; section_id?: string };
type PlanOpts = { stages: Opt[]; grades: Opt[]; sections: Opt[]; courses: Opt[]; teachers: Opt[] };
type PlanList = { rows: EduRecord[]; total: number; can_create: boolean; can_export: boolean };
type View_ = { t: "board" } | { t: "detail"; id: string } | { t: "wiz"; row?: EduRecord } | { t: "twiz"; row?: EduRecord };
const STATUS_TONE: Record<string, StaffTone> = { draft: "muted", ready: "blue", active: "mint", review: "amber", closed: "muted" };
const EVENT_LABEL: Record<string, string> = { create: "إنشاء الخطة", update: "تعديل الخطة / تغيير الحالة", session: "تسجيل جلسة متابعة", measure: "تسجيل قياس", evidence: "إضافة دليل", evidence_share: "مشاركة دليل مع ولي الأمر", evidence_unshare: "إلغاء مشاركة دليل", home_note: "ملاحظة منزلية من ولي الأمر", self_note: "ملاحظة من المعلم", mark: "تأكيد علامة", unmark: "تراجع موثّق عن علامة", follow: "ملاحظة متابعة", ack: "إقرار اطلاع" };
const KIND_TABS: [Kind, string][] = [["student_plan", "خطط الطلاب"], ["teacher_plan", "خطط المعلمين"]];
const goalName = (r: EduRecord, g: number | null) => (g === null || g === undefined ? "الخطة عامة" : `الهدف ${ltr(g + 1)}: ${r.goals[g] ?? ""}`);
const goalItems = (r: { goals: string[] }, general: boolean) => [...(general ? [{ id: "", name: "الخطة عامة" }] : []), ...r.goals.map((g, i) => ({ id: String(i), name: `${i + 1}. ${g.slice(0, 50)}` }))];

export const StaffRemedial: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const [view, setView] = useState<View_>({ t: "board" });
  const [kind, setKind] = useState<Kind>("student_plan");
  useEffect(() => {
    if (view.t === "board") return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setView({ t: "board" }); return true; });
    return () => sub.remove();
  }, [view.t]);
  const back = () => setView({ t: "board" });
  if (view.t === "detail") return <PlanDetail id={view.id} school={school} onBack={back} edit={(r) => setView(r.kind === "teacher_plan" ? { t: "twiz", row: r } : { t: "wiz", row: r })} />;
  if (view.t === "wiz") return <PlanWizard school={school} row={view.row} close={(id) => setView(id ? { t: "detail", id } : { t: "board" })} />;
  if (view.t === "twiz") return <TeacherPlanEditor school={school} row={view.row} close={(id) => setView(id ? { t: "detail", id } : { t: "board" })} />;
  return (
    <SSubPage title="الخطط العلاجية" subtitle="خطط الطلاب وخطط تحسين المعلمين" onBack={onBack}>
      {!school ? <Notice tone="info">اختر مدرسة أولاً</Notice> : (
        <>
          <SPillTabs label="نوع الخطة" value={kind} onChange={(k) => setKind(k)} items={KIND_TABS.map(([key, label]) => ({ key, label }))} />
          <PlanBoard key={kind} school={school} kind={kind} open={(id) => setView({ t: "detail", id })} create={() => setView(kind === "teacher_plan" ? { t: "twiz" } : { t: "wiz" })} />
        </>
      )}
    </SSubPage>
  );
};

/* ───────────── اللوحة ───────────── */
const PlanBoard: React.FC<{ school: string; kind: Kind; open: (id: string) => void; create: () => void }> = ({ school, kind, open, create }) => {
  const [f, setF] = useState<PlanFilter>(EMPTY_PLAN_FILTER);
  const [page, setPage] = useState(0); const [filt, setFilt] = useState(false);
  const { active } = useAuth(); const { busy: exporting, run: runExp, node: expNode } = useRunner(); const ex = useCareExport();
  const opts = useLoad(() => rpc<PlanOpts>("edu_plan_filters", { _school: school, _kind: kind }), [school, kind]);
  const stats = useLoad(() => rpc<EduStats>("edu_stats", { _school: school, _kind: kind, _f: f }), [school, kind, JSON.stringify(f)]);
  const list = useLoad(() => rpc<PlanList>("edu_find", { _school: school, _kind: kind, _f: f, _offset: page * 25, _limit: 25 }), [school, kind, JSON.stringify(f), page]);
  const set = (p: Partial<PlanFilter>) => { setPage(0); setF((o) => ({ ...o, ...p })); };
  const o = opts.data; const s = stats.data; const total = list.data?.total ?? 0;
  const arr = (x: Opt[] | undefined) => (Array.isArray(x) ? x : []);
  const tabs: [string, string][] = [...(Object.entries(PLAN_TABS) as [PlanTab, string][]), ["", "الكل"]];
  const filtersOn = !!(f.stage || f.grade || f.section || f.course || f.teacher || f.status || f.priority || f.category || f.from || f.to || f.overdue);
  return (
    <>
      {s ? (
        <KpiGrid>
          <Kpi icon={ClipboardList} label="خططي" value={s.mine ?? 0} tone="blue" onPress={() => set({ tab: "mine" })} />
          <Kpi icon={CheckCircle2} label="الجارية" value={s.active ?? 0} tone="mint" onPress={() => set({ tab: "active" })} />
          <Kpi icon={AlertTriangle} label="تحتاج متابعة" value={s.attention ?? 0} tone="amber" onPress={() => set({ tab: "attention" })} />
          <Kpi icon={Clock} label="المغلقة" value={s.closed ?? 0} tone="muted" onPress={() => set({ tab: "closed" })} />
          <Kpi icon={BarChart3} label="تنفيذ الأنشطة" value={`${ltr(`${s.goals_done}/${s.goals_total}`)}`} tone="violet" hint={`${ltr(pct(s.goals_done, s.goals_total))}%`} />
          <Kpi icon={GraduationCap} label="تحقق الإتقان" value={`${ltr(`${s.goals_mastered ?? 0}/${s.goals_total}`)}`} tone="mint" hint={`${ltr(pct(s.goals_mastered ?? 0, s.goals_total))}%`} />
        </KpiGrid>
      ) : null}
      {s?.by_outcome && Object.keys(s.by_outcome).length ? <Note>{Object.entries(s.by_outcome).map(([k, n]) => `${OUTCOMES[k] ?? k}: ${ltr(n)}`).join(" · ")}</Note> : null}
      <SPillTabs label="تبويبات الخطط" value={f.tab} onChange={(k) => set({ tab: k as PlanTab })} items={tabs.map(([key, label]) => ({ key, label }))} />
      {list.data?.can_create ? <Button title={kind === "teacher_plan" ? "إنشاء خطة تحسين لمعلم" : "إنشاء خطة علاجية"} onPress={create} /> : list.data ? <Note>{VIEW_ONLY}</Note> : null}
      <SSearch value={f.q} onChange={(v) => set({ q: v })} placeholder={kind === "teacher_plan" ? "اسم المعلم أو عنوان الخطة" : "اسم الطالب أو المقرر أو عنوان الخطة"} label="بحث في الخطط" />
      <Button title={filtersOn ? "التصفية (مفعّلة)" : "التصفية"} variant="secondary" onPress={() => setFilt(true)} />
      <StaffList loading={list.loading} error={list.error} rows={list.data?.rows} emptyTitle={filtersOn || f.q ? "لا توجد خطط مطابقة" : "لا توجد خطط بعد"} onRetry={list.reload} render={(r) => {
        const od = isOverdue(r, schoolDay()) && r.status !== "draft";
        return (
          <StaffRow key={r.id} icon={ClipboardList} tone={STATUS_TONE[r.status] ?? "muted"} title={r.person} onPress={() => open(r.id)}
            lines={[r.title, [r.section_label, r.skill].filter(Boolean).join(" · "), `${r.responsible ?? r.owner_name ?? ""}${r.next_date ? ` · الموعد القادم ${ltr(r.next_date)}` : ""}`, `الأنشطة ${ltr(`${r.goals_done ?? 0}/${r.goals.length}`)} · الإتقان ${ltr(`${r.mastered ?? 0}/${r.goals.length}`)}${r.last_session ? ` · آخر جلسة ${ltr(r.last_session)}` : ""}`]}
            chips={[{ label: PLAN_STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] ?? "muted" }, ...(od || r.attention ? [{ label: od ? "متأخرة" : "تحتاج متابعة", tone: "amber" as StaffTone }] : [])]} />
        );
      }} />
      {!list.loading && !list.data?.rows?.length && !filtersOn && !f.q ? (
        <Note>{kind === "teacher_plan" ? "الخطوات: ١) اختر المعلم ٢) حدّد الاحتياج ٣) اكتب الأهداف وإجراءات الدعم ٤) تابع واحفظ." : "الخطوات: ١) اختر الطالب والمقرر ٢) حدّد الاحتياج والمهارات ٣) اكتب الأهداف والأنشطة ٤) تابع الجلسات والقياس."}</Note>
      ) : null}
      {total > 25 ? (
        <StaffActions><Button title="السابق" variant="secondary" disabled={!page} onPress={() => setPage(page - 1)} /><Button title={`التالي (${ltr(`${page + 1}/${Math.ceil(total / 25)}`)})`} variant="secondary" disabled={(page + 1) * 25 >= total} onPress={() => setPage(page + 1)} /></StaffActions>
      ) : null}
      {list.data?.can_export ? <Button title="مشاركة الجدول (نص CSV)" variant="secondary" disabled={exporting} onPress={() => void runExp(async () => {
        const all: EduRecord[] = []; let off = 0; let tot = 0;
        do { const rr = await rpc<PlanList>("edu_find", { _school: school, _kind: kind, _f: f, _offset: off, _limit: 500 }); tot = rr.total; all.push(...rr.rows); off += 500; if (!rr.rows.length) break; } while (off < tot);
        const student = kind !== "teacher_plan"; const prog = (r: EduRecord) => (r.goals.length ? `الأنشطة ${r.goals_done ?? 0}/${r.goals.length} · الإتقان ${r.mastered ?? 0}/${r.goals.length}` : "—");
        const labels = [f.tab ? PLAN_TABS[f.tab] : "كل الخطط", active?.schoolName ?? "", f.status && PLAN_STATUS[f.status], f.from && `من ${f.from}`, f.to && `إلى ${f.to}`].filter((x): x is string => !!x);
        await ex.shareTable(kind === "teacher_plan" ? "خطط تحسين المعلمين" : "الخطط العلاجية", labels, [student ? "الطالب" : "المعلم", "الخطة", "المقرر", student ? "المهارة" : "المجال", "المسؤول", "الحالة", "الموعد القادم", "التقدم", "آخر متابعة"], all.map((r) => [r.person, r.title, r.course ? `${r.course}${r.section_label ? ` (${r.section_label})` : ""}` : "", r.skill || (EDU_CATEGORIES[kind][r.category] ?? ""), r.responsible || r.owner_name || "", PLAN_STATUS[r.status] ?? r.status, r.next_date ?? "", prog(r), r.last_session ?? "لا جلسات"]), "تنفيذ النشاط لا يعني إتقان الهدف");
      }, "")} /> : null}
      {expNode}{ex.node}
      <Note>التصدير نص CSV عبر المشاركة (الويب يصدّر Excel وPDF وطباعة).</Note>
      <Sheet visible={filt} title="تصفية الخطط" onClose={() => setFilt(false)}>
        {kind === "student_plan" ? (
          <>
            <PickList label="المرحلة" value={f.stage} items={arr(o?.stages)} empty="كل المراحل" onChange={(v) => set({ stage: v, grade: "", section: "", course: "" })} />
            <PickList label="الصف" value={f.grade} items={arr(o?.grades).filter((x) => !f.stage || x.stage_id === f.stage)} empty="كل الصفوف" onChange={(v) => set({ grade: v, section: "", course: "" })} />
            <PickList label="الشعبة" value={f.section} items={arr(o?.sections).filter((x) => !f.grade || x.grade_id === f.grade)} empty="كل الشعب" onChange={(v) => set({ section: v, course: "" })} />
            <PickList label="المقرر" value={f.course} items={arr(o?.courses).filter((x) => !f.section || x.section_id === f.section)} empty="كل المقررات" onChange={(v) => set({ course: v })} />
          </>
        ) : null}
        <PickList label="المعلم" value={f.teacher} items={arr(o?.teachers)} empty="كل المعلمين" onChange={(v) => set({ teacher: v })} />
        <Pick label="الحالة" value={f.status} options={PLAN_STATUS} empty="كل الحالات" onChange={(v) => set({ status: v })} />
        <Pick label="الأولوية" value={f.priority} options={EDU_PRIORITY} empty="كل الأولويات" onChange={(v) => set({ priority: v })} />
        <Pick label="مجال التعثر" value={f.category} options={EDU_CATEGORIES[kind]} empty="كل المجالات" onChange={(v) => set({ category: v })} />
        <DateField label="من تاريخ" value={f.from} onChange={(v) => set({ from: v })} />
        <DateField label="إلى تاريخ" value={f.to} onChange={(v) => set({ to: v })} />
        <Toggle label="المتأخرة فقط" value={f.overdue} onChange={(v) => set({ overdue: v })} />
        <StaffActions><Button title="مسح التصفية" variant="secondary" onPress={() => { setPage(0); setF({ ...EMPTY_PLAN_FILTER, tab: f.tab }); }} /><Button title="تم" onPress={() => setFilt(false)} /></StaffActions>
      </Sheet>
    </>
  );
};

/* ───────────── التفاصيل ───────────── */
type DTab = "summary" | "goals" | "sessions" | "evidence" | "measures" | "notes" | "log";
const NEXT: Record<string, [string, string] | undefined> = { ready: ["active", "بدء التنفيذ"], active: ["review", "إرسال للمراجعة"], review: ["active", "إعادة للتنفيذ"] };
const PlanDetail: React.FC<{ id: string; school: string; onBack: () => void; edit: (r: EduRecord) => void }> = ({ id, school, onBack, edit }) => {
  const d = useLoad(() => rpc<EduRecord>("edu_detail", { _id: id }), [id]);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const [tab, setTab] = useState<DTab>("summary");
  const [closing, setClosing] = useState(false); const [o, setO] = useState({ outcome: "", outcome_note: "", next_step: "" });
  const r = d.data;
  const act = (fn: () => Promise<unknown>, ok: string) => run(fn, ok, d.reload);
  return (
    <SSubPage title={r?.title ?? "الخطة"} subtitle={r ? `${r.person}${r.course ? ` · ${r.course}` : ""}` : ""} onBack={onBack} refreshing={d.loading} onRefresh={d.reload}>
      {d.error ? <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} /> : !r ? null : r.guardian_view ? <GuardianPlan r={r} act={act} busy={busy} /> : <PlanBody r={r} />}
      {node}{ask.node}
    </SSubPage>
  );

  function PlanBody({ r }: { r: EduRecord }) {
    const live = r.status === "active" || r.status === "review"; const editable = r.can_edit;
    const fu = r.followups ?? []; const ms = r.measures ?? []; const ss = r.sessions ?? []; const det = r.plan?.goal_details ?? [];
    const actDone = r.goals.filter((_, i) => goalDone(fu, i, "activity")).length; const mastered = r.goals.filter((_, i) => goalDone(fu, i, "mastery")).length;
    const tabs: [DTab, string][] = [["summary", "الملخص"], ["goals", "الأهداف"], ["sessions", "جلسات"], ["evidence", "الأدلة"], ["measures", "القياس"], ["notes", r.kind === "teacher_plan" ? "ملاحظات" : "الأسرة"], ["log", "السجل"]];
    const move = async (status: string, extra: Record<string, string> = {}) => {
      await act(() => rpc("edu_save", { _school: school, _id: r.id, _rev: r.rev, _p: { kind: r.kind, title: r.title, description: r.description, category: r.category, area: r.area, priority: r.priority, record_date: r.record_date, due_date: r.due_date, actions: r.actions, level: r.level, rating: r.rating, shared: r.shared, student_id: r.student_id, teacher_id: r.teacher_id, course_id: r.course_id, goals: r.goals, plan: { ...(r.plan ?? {}), ...extra }, status } }), `أصبحت الخطة: ${PLAN_STATUS[status]}`);
      setClosing(false);
    };
    const mark = async (i: number, kind: "activity" | "mastery", done: boolean) => {
      let note = "";
      if (!done) { const t = await ask.askText({ title: `سبب التراجع عن علامة «${kind === "activity" ? "تنفيذ الأنشطة" : "تحقق الإتقان"}» للهدف ${i + 1}`, required: true }); if (t === null) return; note = t; }
      await act(() => rpc("edu_mark", { _id: r.id, _goal: i, _mark: kind, _done: done, _note: note }), done ? "سُجلت العلامة" : "سُجل التراجع");
    };
    const n = NEXT[r.status];
    return (
      <>
        <StaffRow icon={ClipboardList} tone={STATUS_TONE[r.status] ?? "muted"} title={PLAN_STATUS[r.status] ?? r.status} lines={[r.due_date ? `موعد المراجعة ${ltr(r.due_date)}` : null, isOverdue(r, schoolDay()) && r.status !== "draft" ? "متأخرة عن موعد المراجعة" : null]} />
        {editable && r.status !== "closed" ? <Button title={r.status === "draft" ? "استكمال الخطة" : "تعديل"} variant="secondary" onPress={() => edit(r)} /> : null}
        {editable && r.status !== "draft" && r.status !== "closed" ? (
          <FormBox title="حالة الخطة">
            <StaffActions>
              {n ? <Button title={n[1]} variant="secondary" disabled={busy} onPress={() => void move(n[0])} /> : null}
              {r.status === "review" ? <Button title="إغلاق الخطة" disabled={busy} onPress={() => setClosing(!closing)} /> : null}
            </StaffActions>
            {closing ? (
              <>
                <Pick label="نتيجة الخطة" value={o.outcome} options={OUTCOMES} empty="اختر النتيجة" onChange={(v) => setO({ ...o, outcome: v })} />
                <Fld label="الدليل على النتيجة" value={o.outcome_note} onChange={(v) => setO({ ...o, outcome_note: v })} placeholder="مثال: القياس البعدي 4 من 5" multi />
                <Fld label="الخطوة التالية" value={o.next_step} onChange={(v) => setO({ ...o, next_step: v })} multi />
                <Button title="تأكيد الإغلاق" disabled={busy || !o.outcome || !o.outcome_note.trim()} onPress={() => void move("closed", o)} />
              </>
            ) : null}
          </FormBox>
        ) : null}
        <SPillTabs label="أقسام الخطة" value={tab} onChange={(k) => setTab(k)} items={tabs.map(([key, label]) => ({ key, label }))} />
        {tab === "summary" ? (
          <>
            <KpiGrid>
              <Kpi icon={CheckCircle2} label="تنفيذ الأنشطة" value={`${ltr(`${actDone}/${r.goals.length}`)}`} tone="mint" hint="أهداف أُكّد تنفيذ أنشطتها" />
              <Kpi icon={GraduationCap} label="تحقق الإتقان" value={`${ltr(`${mastered}/${r.goals.length}`)}`} tone="violet" hint="مؤكد بقياس، منفصل عن التنفيذ" />
              <Kpi icon={Clock} label="آخر متابعة" value={ss.length ? ltr(ss[ss.length - 1]!.session_date) : "—"} tone="blue" hint={`${ltr(ss.length)} جلسة · ${ltr(ms.length)} قياس`} />
            </KpiGrid>
            {r.kind === "teacher_plan" ? <TeacherFacts r={r} /> : <PlanFacts r={r} />}
            <Facts2 r={r} />
          </>
        ) : null}
        {tab === "goals" ? (
          <>
            {!live && editable ? <Note>علامات التنفيذ والإتقان متاحة عندما تكون الخطة جارية أو بانتظار المراجعة.</Note> : null}
            {r.goals.map((g, i) => {
              const dd = det[i]; const hasM = ms.some((m) => m.goal_index === i);
              return (
                <FormBox key={i} title={`الهدف ${i + 1}`}>
                  <AppText weight="bold" style={{ fontSize: 14, lineHeight: 22 }}>{g}</AppText>
                  {dd ? <Note>{[dd.skill && `المهارة: ${dd.skill}`, dd.baseline && `البداية: ${dd.baseline}`, dd.target && `المستهدف: ${dd.target}`, dd.mastery && `معيار الإتقان: ${dd.mastery}`, dd.activity && `النشاط: ${dd.activity}`, dd.strategy && `الاستراتيجية: ${dd.strategy}`, dd.resources && `الموارد: ${dd.resources}`, dd.owner && `المسؤول: ${dd.owner}`, dd.verify && `أداة التحقق: ${dd.verify}`, dd.start && `من ${ltr(dd.start)}`, dd.review && `مراجعة ${ltr(dd.review)}`, dd.end && `إلى ${ltr(dd.end)}`].filter(Boolean).join(" · ")}</Note> : null}
                  {(["activity", "mastery"] as const).map((k) => {
                    const m = goalMark(fu, i, k); const on = m?.completed === true;
                    return (
                      <View key={k} style={{ gap: 6 }}>
                        <AppText weight="bold" style={{ fontSize: 13 }}>{on ? "✓ " : ""}{k === "activity" ? "تنفيذ الأنشطة" : "تحقق الإتقان"}</AppText>
                        <Note>{m ? `${on ? "أكّده" : "تراجع"} ${m.actor_name} · ${fmtDateTime(m.created_at)}${!on ? ` — ${m.note}` : ""}` : k === "mastery" && !hasM ? "يتطلب قياسًا مسجلًا لهذا الهدف" : "لم يُسجل بعد"}</Note>
                        {editable && live ? (on ? <Button title="تراجع" variant="secondary" disabled={busy} onPress={() => void mark(i, k, false)} /> : <Button title="تأكيد" variant="secondary" disabled={busy || (k === "mastery" && !hasM)} onPress={() => void mark(i, k, true)} />) : null}
                      </View>
                    );
                  })}
                </FormBox>
              );
            })}
            <Note>إنهاء الأنشطة لا يعني تحسن الطالب تلقائيًا؛ الإتقان يُؤكد بقياس.</Note>
          </>
        ) : null}
        {tab === "sessions" ? (
          <>
            {editable && live ? <SessionForm r={r} busy={busy} submit={(p) => act(() => rpc("edu_session_add", { _id: r.id, _p: p }), "سُجلت الجلسة")} /> : null}
            {!ss.length ? <Note>لا توجد جلسات مسجلة بعد.</Note> : [...ss].reverse().map((x) => (
              <StaffRow key={x.id} icon={Clock} tone="blue" title={`${ltr(x.session_date)} · ${x.activity}`} lines={[goalName(r, x.goal_index), x.achieved ? `ما أُنجز: ${x.achieved}` : null, x.note, `${x.actor_name} · ${fmtDateTime(x.created_at)}`]} />
            ))}
          </>
        ) : null}
        {tab === "evidence" ? (
          <>
            <Note>{`مصادر الاستدلال في التشخيص: ${(r.plan?.evidence ?? []).map((e) => EVIDENCE_SOURCES[e] ?? e).join("، ") || "—"}`}</Note>
            {!(r.evidence ?? []).length ? <Note>لا توجد أدلة بعد.</Note> : [...(r.evidence ?? [])].reverse().map((e) => (
              <FormBox key={e.id} title={e.title}>
                <Note>{`${goalName(r, e.goal_index)} · ${e.actor_name} · ${fmtDateTime(e.created_at)}${e.shared ? " · مشترك مع ولي الأمر" : ""}`}</Note>
                {e.kind === "link" ? <Note>{`${e.link_type === "exam" ? "اختبار" : "واجب"}: ${e.link_title ?? "—"}`}</Note> : e.files.map((f, i) => <Button key={f.id} title={`فتح ${f.name || `صفحة ${i + 1}`}`} variant="secondary" onPress={() => void storedFileUrl(f.path, f.name).then((u) => { if (u) openLink(u); })} />)}
                {e.note ? <Note>{e.note}</Note> : null}
                {editable && r.kind === "student_plan" && r.shared ? <Toggle label="مشاركة هذا الدليل مع ولي الأمر" value={e.shared} disabled={busy} onChange={(v) => void act(() => rpc("edu_evidence_share", { _ev: e.id, _shared: v }), v ? "شُورك الدليل" : "أُلغيت المشاركة")} /> : null}
              </FormBox>
            ))}
            {editable && (live || r.status === "ready") ? <EvidenceAdd id={r.id} goals={r.goals} sessions={ss.map((x) => ({ id: x.id, label: ltr(x.session_date) }))} busy={busy} run={act} /> : null}
          </>
        ) : null}
        {tab === "measures" ? (
          <>
            {editable && (live || r.status === "ready") ? <MeasureForm r={r} busy={busy} preOnly={r.status === "ready"} submit={(p) => act(() => rpc("edu_measure_add", { _id: r.id, _p: p }), "سُجل القياس")} /> : null}
            {r.goals.map((g, i) => {
              const mine = ms.filter((m) => m.goal_index === i); const c = compareMeasures(mine);
              return (
                <StaffRow key={i} icon={BarChart3} tone="violet" title={`${i + 1}. ${g}`} lines={[`المستهدف: ${det[i]?.target || "—"}`, c.start ? `البداية: ${measureText(c.start)} · ${PHASES[c.start.phase]}` : "البداية: —", c.latest ? `آخر قياس: ${measureText(c.latest)} · ${ltr(c.latest.measured_on)}` : "آخر قياس: —", c.change ? `التغير: ${c.change}` : c.reason, `${ltr(mine.length)} قياس${c.latest?.sample ? ` · ${ltr(c.latest.sample)} بند` : ""}`]} />
              );
            })}
            {[...ms].reverse().map((m) => <Note key={m.id}>{`${PHASES[m.phase]} · ${measureText(m)} — ${m.tool} · ${goalName(r, m.goal_index)} · ${m.measured_on} · ${m.actor_name}${m.note ? ` — ${m.note}` : ""}`}</Note>)}
          </>
        ) : null}
        {tab === "notes" ? (r.kind === "teacher_plan" ? <SelfNotes r={r} busy={busy} act={act} /> : (
          <>
            <Note>{`${r.shared ? "الخطة مشتركة مع ولي الأمر الموثّق." : "الخطة غير مشتركة مع ولي الأمر."} الجلسات والقياسات والملاحظات الداخلية لا تظهر له.`}</Note>
            {r.can_ack ? <Button title={r.acks?.length ? "تم إقرار الاطلاع" : "أقر باطلاعي على الخطة"} variant="secondary" disabled={busy || !!r.acks?.length} onPress={() => void act(() => rpc("edu_ack", { _id: r.id, _rev: r.rev }), "سُجل إقرار الاطلاع")} /> : null}
            {r.shared ? <Note>{`يظهر له: ${(Object.keys(SHARE_LABELS) as (keyof Share)[]).filter((k) => (r.plan?.share ?? DEFAULT_SHARE)[k]).map((k) => SHARE_LABELS[k]).join("، ")} · الأدلة المشتركة: ${ltr((r.evidence ?? []).filter((e) => e.shared).length)}. يُعدّل ذلك من «تعديل».`}</Note> : null}
            {(r.home_notes ?? []).length ? <Sub>ملاحظات ولي الأمر المنزلية</Sub> : null}
            {(r.home_notes ?? []).map((h) => <Note key={h.id}>{`${h.note} — ${h.name} · ${fmtDateTime(h.created_at)}`}</Note>)}
            {editable && r.shared ? <Note>{r.acks?.length ? r.acks.map((a) => `أقر ${a.name} بالاطلاع — ${fmtDateTime(a.created_at)}`).join(" · ") : "لم يُقر ولي الأمر بالاطلاع على النسخة الحالية بعد"}</Note> : null}
          </>
        )) : null}
        {tab === "log" ? (!(r.events ?? []).length ? <Note>لا يوجد سجل.</Note> : (r.events ?? []).map((e, k) => (
          <Note key={k}>{`${EVENT_LABEL[e.action] ?? e.action}${typeof e.details?.["status"] === "string" ? ` — ${PLAN_STATUS[e.details["status"] as string] ?? String(e.details["status"])}` : ""}${typeof e.details?.["goal"] === "number" ? ` — الهدف ${Number(e.details["goal"]) + 1}` : ""} · ${e.actor_name} · ${fmtDateTime(e.created_at)}`}</Note>
        ))) : null}
      </>
    );
  }
};

const Facts2: React.FC<{ r: EduRecord }> = ({ r }) => (
  <FormBox>
    {([["مجال التعثر", EDU_CATEGORIES[r.kind][r.category] ?? r.category], [EDU_AREAS[r.kind].label, EDU_AREAS[r.kind].options[r.area] ?? ""], ["الأولوية", EDU_PRIORITY[r.priority] ?? ""], ["تاريخ الخطة", r.record_date], ["موعد المراجعة", r.due_date ?? ""], ["ترتيبات المتابعة", r.actions]] as [string, string][]).filter(([, x]) => x).map(([k, x]) => <Note key={k}>{`${k}: ${x}`}</Note>)}
  </FormBox>
);
const PlanFacts: React.FC<{ r: EduRecord }> = ({ r }) => {
  const p = r.plan; if (!p) return null;
  const rows = [["المهارات غير المتقنة", (p.skills ?? []).join("، ")], ["الوحدة / الموضوع", p.unit], ["الاحتياج", r.description], ["نقاط القوة", p.strengths], ["مصدر الاستدلال", (p.evidence ?? []).map((e) => EVIDENCE_SOURCES[e] ?? e).join("، ")], ["مستوى البداية", baselineText(p.baseline)], ["ملاحظات تربوية", p.notes], ["نتيجة الإغلاق", p.outcome ? `${OUTCOMES[p.outcome] ?? ""} — ${p.outcome_note ?? ""}` : ""], ["الخطوة التالية", p.next_step ?? ""]] as [string, string | undefined][];
  return <FormBox title="تفاصيل الخطة">{rows.filter(([, x]) => x).map(([k, x]) => <Note key={k}>{`${k}: ${x}`}</Note>)}</FormBox>;
};
const TeacherFacts: React.FC<{ r: EduRecord }> = ({ r }) => {
  const p = (r.plan ?? {}) as PlanData;
  const rows = [["مصدر الاحتياج", TEACHER_SOURCES[p.source ?? ""] ?? ""], ["الزيارة المرتبطة", r.visit ? (r.visit.visible ? `${r.visit.record_date} · ${r.visit.title}` : "زيارة مرتبطة غير متاحة لك") : ""], ["نقاط القوة", p.strengths], ["فرصة التحسين", p.opportunity], ["الاحتياج", r.description], ["نتيجة الإغلاق", p.outcome ? `${OUTCOMES[p.outcome] ?? ""} — ${p.outcome_note ?? ""}` : ""]] as [string, string | undefined][];
  const det = (p.goal_details ?? []) as unknown as Partial<TGoal>[];
  return (
    <>
      <Note>خطة دعم مهني سرية؛ ليست جزاءً ولا تقييمًا وظيفيًا.</Note>
      <FormBox title="تفاصيل الخطة">{rows.filter(([, x]) => x).map(([k, x]) => <Note key={k}>{`${k}: ${x}`}</Note>)}</FormBox>
      {r.goals.map((g, i) => { const d = det[i]; return <Note key={i}>{`${i + 1}. ${g}${d ? ` — ${[d.indicator && `المؤشر: ${d.indicator}`, d.support && `الدعم: ${d.support}`, d.owner && `المسؤول: ${d.owner}`, d.evidence && `الشواهد: ${d.evidence}`, d.impact && `قياس الأثر: ${d.impact}`, d.feedback && `التغذية الراجعة: ${d.feedback}`].filter(Boolean).join(" · ")}` : ""}`}</Note>; })}
    </>
  );
};

const GuardianPlan: React.FC<{ r: EduRecord; act: (fn: () => Promise<unknown>, ok: string) => Promise<unknown> | void; busy: boolean }> = ({ r, act, busy }) => {
  const [note, setNote] = useState(""); const det = r.plan?.goal_details ?? []; const pr = r.progress ?? [];
  return (
    <>
      <Note>{`${PLAN_STATUS[r.status] ?? r.status}${r.due_date ? ` · موعد المراجعة ${ltr(r.due_date)}` : ""}`}</Note>
      {r.description ? <FormBox title="الاحتياج"><Note>{r.description}</Note>{(r.plan?.skills ?? []).length ? <Note>{`المهارات: ${(r.plan?.skills ?? []).join("، ")}`}</Note> : null}</FormBox> : null}
      {r.goals.map((g, i) => <FormBox key={i} title={`الهدف ${i + 1}`}><AppText style={{ fontSize: 14, lineHeight: 22 }}>{g}</AppText><Note>{[det[i]?.target && `المستهدف: ${det[i]!.target}`, det[i]?.start && `من ${ltr(det[i]!.start)}`, det[i]?.review && `مراجعة ${ltr(det[i]!.review)}`, det[i]?.end && `إلى ${ltr(det[i]!.end)}`, pr[i] ? `التنفيذ: ${pr[i]!.activity ? "نعم" : "لا"} · الإتقان: ${pr[i]!.mastery ? "نعم" : "لا"}` : null].filter(Boolean).join(" · ")}</Note></FormBox>)}
      {r.plan?.home_activities ? <FormBox title="الأنشطة المنزلية"><Note>{r.plan.home_activities}</Note></FormBox> : null}
      {(r.evidence ?? []).length ? <Sub>مرفقات مشتركة</Sub> : null}
      {(r.evidence ?? []).map((e) => <FormBox key={e.id} title={e.title}>{e.files.map((f, i) => <Button key={f.id} title={`صفحة ${i + 1}`} variant="secondary" onPress={() => void storedFileUrl(f.path, f.name).then((u) => { if (u) openLink(u); })} />)}</FormBox>)}
      {r.can_ack ? <Button title={r.acks?.length ? "تم إقرار الاطلاع" : "أقر باطلاعي على الخطة"} variant="secondary" disabled={busy || !!r.acks?.length} onPress={() => void act(() => rpc("edu_ack", { _id: r.id, _rev: r.rev }), "سُجل إقرار الاطلاع")} /> : null}
      {r.can_ack ? <Note>الإقرار يعني الاطلاع فقط، وليس موافقة علاجية أو إثباتًا للإنجاز.</Note> : null}
      {(r.home_notes ?? []).map((h) => <Note key={h.id}>{`${h.note} · ${fmtDateTime(h.created_at)}`}</Note>)}
      {r.can_home_note ? (
        <FormBox title="ملاحظة المتابعة المنزلية">
          <Fld label="الملاحظة" value={note} onChange={setNote} multi max={2000} placeholder="مثال: حل المسائل المنزلية ثلاثة أيام هذا الأسبوع" />
          <Button title="إرسال الملاحظة" disabled={busy || note.trim().length < 2} onPress={() => void act(async () => { await rpc("edu_home_note", { _id: r.id, _note: note }); setNote(""); }, "أُرسلت الملاحظة")} />
        </FormBox>
      ) : null}
    </>
  );
};

const SelfNotes: React.FC<{ r: EduRecord; busy: boolean; act: (fn: () => Promise<unknown>, ok: string) => Promise<unknown> | void }> = ({ r, busy, act }) => {
  const [note, setNote] = useState(""); const [goal, setGoal] = useState("");
  return (
    <>
      {!(r.self_notes ?? []).length ? <Note>لا توجد ملاحظات من المعلم بعد.</Note> : (r.self_notes ?? []).map((n) => <Note key={n.id}>{`${n.goal_index !== null ? `الهدف ${n.goal_index + 1}: ` : ""}${n.note} — ${n.name} · ${fmtDateTime(n.created_at)}`}</Note>)}
      {r.can_self_note ? (
        <FormBox title="ملاحظة المعلم">
          <PickList label="الهدف" value={goal} items={goalItems(r, true)} onChange={setGoal} />
          <Fld label="الملاحظة" value={note} onChange={setNote} multi max={3000} placeholder="ما نفّذته، وما تحتاجه من دعم" />
          <Button title="إضافة الملاحظة" disabled={busy || note.trim().length < 2} onPress={() => void act(async () => { await rpc("edu_self_note", { _id: r.id, _goal: goal === "" ? null : Number(goal), _note: note }); setNote(""); }, "سُجلت الملاحظة")} />
        </FormBox>
      ) : null}
    </>
  );
};

const SessionForm: React.FC<{ r: EduRecord; busy: boolean; submit: (p: Record<string, unknown>) => Promise<unknown> | void }> = ({ r, busy, submit }) => {
  const empty = { session_date: schoolDay(), goal_index: "", activity: "", achieved: "", note: "" }; const [v, setV] = useState(empty);
  return (
    <FormBox title="تسجيل جلسة متابعة">
      <DateField label="التاريخ" value={v.session_date} max={schoolDay()} onChange={(x) => setV({ ...v, session_date: x })} />
      <PickList label="الهدف" value={v.goal_index} items={goalItems(r, true)} onChange={(x) => setV({ ...v, goal_index: x })} />
      <Fld label="النشاط المنفّذ" value={v.activity} onChange={(x) => setV({ ...v, activity: x })} max={1000} placeholder="مثال: تدريب موجه على 5 مسائل" />
      <Fld label="ما أُنجز" value={v.achieved} onChange={(x) => setV({ ...v, achieved: x })} max={2000} placeholder="مثال: حل 3 مسائل بمساعدة" />
      <Fld label="ملاحظات" value={v.note} onChange={(x) => setV({ ...v, note: x })} multi max={4000} />
      <Button title="تسجيل الجلسة" disabled={busy || v.activity.trim().length < 2} onPress={async () => { await submit({ ...v, goal_index: v.goal_index === "" ? null : Number(v.goal_index) }); setV(empty); }} />
    </FormBox>
  );
};

const MeasureForm: React.FC<{ r: EduRecord; busy: boolean; preOnly: boolean; submit: (p: Record<string, unknown>) => Promise<unknown> | void }> = ({ r, busy, preOnly, submit }) => {
  const empty = { phase: preOnly ? "pre" : "formative", goal_index: r.goals.length ? "0" : "", scale: "count", score: "", total: "", level: "", scale_label: "", tool: "", sample: "", measured_on: schoolDay(), note: "" };
  const [v, setV] = useState(empty); const s = (k: keyof typeof v) => (x: string) => setV({ ...v, [k]: x });
  const ok = v.tool.trim().length >= 2 && (v.scale === "count" ? v.score !== "" && v.total !== "" && Number(v.total) > 0 && Number(v.score) <= Number(v.total) && Number(v.score) >= 0 : !!v.level.trim());
  return (
    <FormBox title="تسجيل قياس">
      <Pick label="نوع القياس" value={v.phase} options={Object.fromEntries(Object.entries(PHASES).filter(([k]) => !preOnly || k === "pre"))} onChange={s("phase")} />
      <PickList label="الهدف" value={v.goal_index} items={goalItems(r, false)} onChange={s("goal_index")} />
      <DateField label="التاريخ" value={v.measured_on} max={schoolDay()} onChange={s("measured_on")} />
      <Fld label="أداة القياس" value={v.tool} onChange={s("tool")} max={300} placeholder="مثال: اختبار قصير من 5 مسائل" />
      <Pick label="المقياس" value={v.scale} options={{ count: "صحيح من إجمالي", scale: "سلم تقدير" }} onChange={s("scale")} />
      {v.scale === "count" ? (<><Fld label="الصحيح" value={v.score} onChange={s("score")} numeric ltr /><Fld label="الإجمالي" value={v.total} onChange={s("total")} numeric ltr /></>) : (<><Fld label="المستوى" value={v.level} onChange={s("level")} /><Fld label="السلم" value={v.scale_label} onChange={s("scale_label")} placeholder="1–4" /></>)}
      <Fld label="حجم العينة (عدد البنود)" value={v.sample} onChange={s("sample")} numeric ltr />
      <Fld label="ملاحظة" value={v.note} onChange={s("note")} max={1000} />
      <Button title="تسجيل القياس" disabled={busy || !ok} onPress={async () => { await submit({ ...v, goal_index: v.goal_index === "" ? null : Number(v.goal_index), sample: v.sample || null }); setV({ ...empty, phase: v.phase, goal_index: v.goal_index, tool: v.tool, total: v.total }); }} />
      <Note>ربط اختبار أو واجب قائم لا يغيّر درجته. يُحسب التغير فقط عند تطابق المقياس والإجمالي والأداة.</Note>
    </FormBox>
  );
};

/* ───────────── معالج خطة الطالب ───────────── */
type Student = { id: string; name: string; csmart: string | null; section_id: string | null; section: string | null; grade_id: string | null; grade: string | null; stage_id: string | null; stage: string | null };
const STEPS = ["الطالب والمقرر", "تحديد الاحتياج", "الأهداف والأنشطة", "المتابعة والمشاركة", "المراجعة والحفظ"];
const PlanWizard: React.FC<{ school: string; row?: EduRecord | undefined; close: (id?: string) => void }> = ({ school, row, close }) => {
  const { busy, run, node } = useRunner();
  const [step, setStep] = useState(0); const [q, setQ] = useState("");
  const [student, setStudent] = useState(row?.student_id ?? ""); const [course, setCourse] = useState(row?.course_id ?? "");
  const [v, setV] = useState({ title: row?.title ?? "", description: row?.description ?? "", category: row?.category ?? "skills", area: row?.area ?? "", priority: row?.priority ?? "normal", record_date: row?.record_date ?? schoolDay(), due_date: row?.due_date ?? "", actions: row?.actions ?? "", shared: !!(row?.shared || row?.plan?.share_intent) });
  const [goals, setGoals] = useState<string[]>(row?.goals ?? []);
  const [plan, setPlan] = useState<PlanData>({ ...emptyPlan(), ...(row?.plan ?? {}) });
  const [skill, setSkill] = useState(""); const [saved, setSaved] = useState<{ id: string; rev: number } | null>(row ? { id: row.id, rev: row.rev } : null);
  const status = row?.status ?? "draft"; const locked = !!row?.followups?.some((x) => x.goal_index !== null);
  const pool = useLoad(() => (row ? Promise.resolve([] as Student[]) : rpc<Student[]>("edu_pool", { _school: school, _kind: "student_plan", _q: q })), [school, q, !!row]);
  const courses = useLoad(() => (student && !row ? rpc<{ id: string; name: string }[]>("edu_courses", { _student: student }) : Promise.resolve([] as { id: string; name: string }[])), [student, !!row]);
  const picked = (pool.data ?? []).find((s) => s.id === student);
  const courseName = row?.course ?? (courses.data ?? []).find((c) => c.id === course)?.name ?? "";
  const studentName = row?.person ?? picked?.name ?? "";
  const updPlan = (p: Partial<PlanData>) => setPlan((o) => ({ ...o, ...p }));
  const setGoal = (i: number, p: Partial<GoalDetail> & { goal?: string }) => { const { goal, ...d } = p; if (goal !== undefined) setGoals(goals.map((g, j) => (j === i ? goal : g))); setPlan((o) => ({ ...o, goal_details: o.goal_details.map((g, j) => (j === i ? { ...g, ...d } : g)) })); };
  const addGoal = (t?: { goal: string; activity: string; verify: string }) => { setGoals([...goals, t?.goal ?? ""]); setPlan((o) => ({ ...o, goal_details: [...o.goal_details, { ...EMPTY_GOAL, skill: o.skills[0] ?? "", baseline: baselineText(o.baseline), activity: t?.activity ?? "", verify: t?.verify ?? "", start: v.record_date }] })); };
  const delGoal = (i: number) => { setGoals(goals.filter((_, j) => j !== i)); setPlan((o) => ({ ...o, goal_details: o.goal_details.filter((_, j) => j !== i) })); };
  const payload = (st: string) => ({ kind: "student_plan", ...v, status: st, due_date: v.due_date || null, title: v.title.trim() || (courseName ? `خطة علاجية — ${courseName.split(" — ")[0]}` : ""), shared: st !== "draft" && v.shared, student_id: student, teacher_id: null, course_id: course, goals: goals.map((g) => g.trim()), plan: { ...plan, share: plan.share ?? DEFAULT_SHARE, share_intent: v.shared } });
  const issues = planIssues({ description: v.description, goals: goals.map((g) => g.trim()).filter(Boolean), plan }, status === "draft" ? "ready" : status);
  const save = async (st: string) => {
    if (!student || !course) { setStep(0); return; }
    if (goals.some((g) => !g.trim())) { setStep(2); return; }
    await run(async () => {
      const id = await rpc<string>("edu_save", { _school: school, _id: saved?.id ?? null, _rev: saved?.rev ?? null, _p: payload(st) });
      const fresh = await rpc<EduRecord>("edu_detail", { _id: id }); setSaved({ id, rev: fresh.rev });
      if (st !== "draft" || row) close(id);
    }, st === "draft" ? "حُفظت المسودة، يمكنك استكمالها لاحقًا" : "حُفظت الخطة");
  };
  useEffect(() => { const sub = BackHandler.addEventListener("hardwareBackPress", () => { if (step > 0) setStep(step - 1); else close(saved?.id); return true; }); return () => sub.remove(); }, [step, saved?.id]);
  const canNext = step !== 0 || (!!student && !!course);
  const g = (i: number, k: keyof GoalDetail, label: string, ph?: string) => <Fld key={k} label={label} value={(plan.goal_details[i] ?? EMPTY_GOAL)[k]} onChange={(x) => setGoal(i, { [k]: x })} max={1000} {...(ph ? { placeholder: ph } : {})} />;
  const gd = (i: number, k: keyof GoalDetail, label: string) => <DateField key={k} label={label} value={(plan.goal_details[i] ?? EMPTY_GOAL)[k]} onChange={(x) => setGoal(i, { [k]: x })} />;
  return (
    <SSubPage title={row ? "استكمال الخطة العلاجية" : "إنشاء خطة علاجية لطالب"} subtitle={studentName ? `${studentName}${courseName ? ` · ${courseName}` : ""} · ${PLAN_STATUS[status]}` : "معالجة تعثر أكاديمي في مقرر ومهارات محددة"} onBack={() => close(saved?.id)}>
      <SPillTabs label="خطوات الخطة" value={String(step)} onChange={(k) => { const n = Number(k); if (n === 0 || (student && course)) setStep(n); }} items={STEPS.map((l, i) => ({ key: String(i), label: `${i + 1}. ${l}` }))} />
      {step === 0 ? (row ? <Note>{`الطالب: ${row.person} · المقرر: ${row.course ?? ""}. لا يمكن تغيير الطالب أو المقرر بعد الحفظ؛ أنشئ خطة جديدة عند الحاجة.`}</Note> : (
        <>
          <SSearch value={q} onChange={setQ} placeholder="الاسم أو رقم C-Smart أو الهوية" label="بحث عن طالب" />
          <Note>تظهر فقط الطالبات والطلاب الذين تدرّسهم ضمن الفرع الحالي.</Note>
          <StaffList loading={pool.loading} error={pool.error} rows={pool.data} emptyTitle="لا يوجد طلاب ضمن صلاحيتك؛ تظهر القائمة لمعلم المقرر المُسند إلى شعبة الطالب." onRetry={pool.reload} render={(s) => (
            <StaffRow key={s.id} icon={GraduationCap} tone={s.id === student ? "mint" : "muted"} title={s.name} lines={[[s.stage, s.grade, s.section && `شعبة ${s.section}`].filter(Boolean).join(" · "), s.csmart ? `C-Smart ${ltr(s.csmart)}` : null]} chips={s.id === student ? [{ label: "مختار", tone: "mint" }] : []} onPress={() => { setStudent(s.id); setCourse(""); }} />
          )} />
          {student ? (courses.loading ? null : !(courses.data ?? []).length ? <Note tone="danger">لا يوجد مقرر مُسند لك في شعبة هذا الطالب.</Note> : <PickList label="المقرر الذي يحتاج فيه الطالب إلى دعم" value={course} items={courses.data ?? []} empty="اختر المقرر" onChange={setCourse} />) : null}
        </>
      )) : null}
      {step === 1 ? (
        <>
          <Note>الخطة العلاجية للتعثر الأكاديمي فقط. الحالات النفسية أو الاجتماعية أو الصحية تُحال إلى التوجيه الطلابي، ولا تُكتب تفاصيلها هنا.</Note>
          <Pick label="مجال التعثر" value={v.category} options={EDU_CATEGORIES.student_plan} onChange={(x) => setV({ ...v, category: x })} />
          <Fld label="الوحدة أو الموضوع (اختياري)" value={plan.unit} onChange={(x) => updPlan({ unit: x })} max={200} placeholder="مثال: الوحدة الثانية — الكسور" />
          <Fld label="المهارات غير المتقنة" value={skill} onChange={setSkill} max={200} placeholder="مثال: جمع الكسور مختلفة المقامات" />
          <Button title="إضافة المهارة" variant="secondary" disabled={!skill.trim()} onPress={() => { updPlan({ skills: [...plan.skills, skill.trim()] }); setSkill(""); }} />
          {plan.skills.map((s, i) => <StaffRow key={i} icon={ClipboardList} tone="blue" title={s} onPress={() => updPlan({ skills: plan.skills.filter((_, j) => j !== i) })} lines={["اضغط للحذف"]} />)}
          <Fld label="وصف الاحتياج" value={v.description} onChange={(x) => setV({ ...v, description: x })} multi max={4000} placeholder="مثال: يخطئ في توحيد المقامات قبل الجمع في 4 من 5 مسائل" />
          <Fld label="نقاط القوة التي يُبنى عليها" value={plan.strengths} onChange={(x) => updPlan({ strengths: x })} multi max={2000} />
          <Sub>مصدر الاستدلال</Sub>
          {Object.entries(EVIDENCE_SOURCES).map(([k, l]) => <Toggle key={k} label={l} value={plan.evidence.includes(k)} onChange={(on) => updPlan({ evidence: on ? [...plan.evidence, k] : plan.evidence.filter((x) => x !== k) })} />)}
          <Note>الأدلة (رفع الصور أو ربط اختبار أو واجب) تُضاف من تبويب «الأدلة» بعد إنشاء الخطة.</Note>
          <Pick label="مستوى البداية" value={plan.baseline.type} options={{ count: "عدد الإجابات الصحيحة من إجمالي", scale: "سلم تقدير" }} empty="اختر" onChange={(x) => updPlan({ baseline: { type: x as "count" | "scale" } })} />
          {plan.baseline.type === "count" ? (<><Fld label="الإجابات الصحيحة" value={plan.baseline.score ?? ""} onChange={(x) => updPlan({ baseline: { ...plan.baseline, score: x } })} numeric ltr /><Fld label="إجمالي الأسئلة" value={plan.baseline.total ?? ""} onChange={(x) => updPlan({ baseline: { ...plan.baseline, total: x } })} numeric ltr /></>) : null}
          {plan.baseline.type === "scale" ? (<><Fld label="المستوى الحالي" value={plan.baseline.level ?? ""} onChange={(x) => updPlan({ baseline: { ...plan.baseline, level: x } })} placeholder="مثال: 2 — يحتاج دعمًا" /><Fld label="وصف السلم" value={plan.baseline.scale ?? ""} onChange={(x) => updPlan({ baseline: { ...plan.baseline, scale: x } })} placeholder="مثال: من 1 إلى 4" /></>) : null}
          <Fld label="ملاحظات تربوية (أسباب محتملة)" value={plan.notes} onChange={(x) => updPlan({ notes: x })} multi max={3000} hint="ملاحظات للمعلم فقط، وليست تشخيصًا طبيًا أو حكمًا مؤكدًا على الطالب" />
        </>
      ) : null}
      {step === 2 ? (
        <>
          {locked ? <Note>بدأت متابعة الأهداف؛ لا يمكن تغييرها في هذه الخطة.</Note> : null}
          {goals.map((gt, i) => (
            <FormBox key={i} title={`الهدف ${i + 1}`}>
              <Fld label="نص الهدف" value={gt} onChange={(x) => setGoal(i, { goal: x })} max={1000} placeholder="مثال: يجمع الطالب كسرين مختلفي المقام" />
              <PickList label="المهارة" value={(plan.goal_details[i] ?? EMPTY_GOAL).skill} items={plan.skills.map((s) => ({ id: s, name: s }))} empty="—" onChange={(x) => setGoal(i, { skill: x })} />
              {g(i, "baseline", "مستوى البداية", "مثال: 1 من 5")}{g(i, "target", "المستهدف", "مثال: 4 من 5")}{g(i, "mastery", "معيار الإتقان", "مثال: 4 من 5 في جلستين متتاليتين")}
              {g(i, "activity", "النشاط أو الإجراء العلاجي")}{g(i, "strategy", "الاستراتيجية")}{g(i, "resources", "الموارد")}{g(i, "owner", "المسؤول عن التنفيذ")}{g(i, "verify", "أداة التحقق")}{g(i, "evidence", "الدليل المطلوب")}
              {gd(i, "start", "تاريخ البداية")}{gd(i, "review", "تاريخ المراجعة")}{gd(i, "end", "تاريخ النهاية")}
              {!locked ? <Button title="حذف الهدف" variant="secondary" onPress={() => delGoal(i)} /> : null}
            </FormBox>
          ))}
          {!goals.length ? <Note>لم تُضف أهداف بعد. ابدأ بهدف فارغ أو بقالب تعدّله.</Note> : null}
          {!locked ? <Button title="إضافة هدف" variant="secondary" onPress={() => addGoal()} /> : null}
          {!locked ? (GOAL_TEMPLATES[v.category] ?? []).map((t) => <Button key={t.goal} title={`قالب: ${t.goal.slice(0, 40)}…`} variant="secondary" onPress={() => addGoal(t)} />) : null}
          <Note>القوالب نقطة بداية للتعديل؛ المستهدف ومعيار الإتقان يحددهما المعلم دائمًا.</Note>
        </>
      ) : null}
      {step === 3 ? (
        <>
          <Pick label={EDU_AREAS.student_plan.label} value={v.area} options={EDU_AREAS.student_plan.options} empty="—" onChange={(x) => setV({ ...v, area: x })} />
          <Pick label="الأولوية" value={v.priority} options={EDU_PRIORITY} onChange={(x) => setV({ ...v, priority: x })} />
          <DateField label="تاريخ الخطة" value={v.record_date} onChange={(x) => setV({ ...v, record_date: x })} />
          <DateField label="موعد مراجعة الخطة" value={v.due_date} onChange={(x) => setV({ ...v, due_date: x })} />
          <Fld label="ترتيبات المتابعة" value={v.actions} onChange={(x) => setV({ ...v, actions: x })} multi max={8000} placeholder="مثال: جلسة أسبوعية يوم الأحد، وقياس تكويني كل أسبوعين" />
          <Toggle label="مشاركة الخطة مع ولي الأمر الموثّق وطلب إقرار الاطلاع" value={v.shared} onChange={(x) => setV({ ...v, shared: x })} />
          {v.shared ? (
            <FormBox title="ما يظهر لولي الأمر">
              {(Object.keys(SHARE_LABELS) as (keyof Share)[]).map((k) => <Toggle key={k} label={SHARE_LABELS[k]} value={(plan.share ?? DEFAULT_SHARE)[k]} onChange={(x) => updPlan({ share: { ...(plan.share ?? DEFAULT_SHARE), [k]: x } })} />)}
              {(plan.share ?? DEFAULT_SHARE).home ? <Fld label="الأنشطة المنزلية المقترحة" value={plan.home_activities ?? ""} onChange={(x) => updPlan({ home_activities: x })} multi max={3000} /> : null}
              <Note>لا يرى ولي الأمر أبدًا: الملاحظات التربوية والداخلية، الجلسات، تفاصيل القياسات، سجل الإجراءات، أو الأدلة غير المشتركة.</Note>
            </FormBox>
          ) : null}
          <Note>إقرار الاطلاع لا يعني موافقة علاجية ولا إثبات إنجاز.</Note>
        </>
      ) : null}
      {step === 4 ? (
        <>
          <Fld label="عنوان الخطة" value={v.title} onChange={(x) => setV({ ...v, title: x })} max={200} placeholder={courseName ? `خطة علاجية — ${courseName.split(" — ")[0]}` : "عنوان الخطة"} />
          <FormBox title="ملخص">
            {([["الطالب", studentName], ["رقم C-Smart", picked?.csmart ?? ""], ["المقرر", courseName], ["المهارات", plan.skills.join("، ")], ["مستوى البداية", baselineText(plan.baseline)], ["مصدر الاستدلال", plan.evidence.map((e) => EVIDENCE_SOURCES[e]).join("، ")], ["عدد الأهداف", String(goals.length)], ["موعد المراجعة", v.due_date], ["المشاركة مع ولي الأمر", v.shared ? "نعم" : "لا"]] as [string, string][]).map(([k, x]) => <Note key={k}>{`${k}: ${x || "—"}`}</Note>)}
          </FormBox>
          {issues.length ? <Note tone="amber">{`يمكن حفظها مسودة الآن. لتصبح جاهزة للتنفيذ أكمل:\n${issues.map((x) => `• ${x}`).join("\n")}`}</Note> : <Note>الخطة مكتملة وجاهزة للتنفيذ.</Note>}
        </>
      ) : null}
      <StaffActions>
        {step > 0 ? <Button title="السابق" variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < 4 ? <Button title="التالي" disabled={!canNext} onPress={() => setStep(step + 1)} /> : <Button title={status === "draft" ? "حفظ وجعلها جاهزة للتنفيذ" : "حفظ التعديلات"} disabled={busy || issues.length > 0} onPress={() => void save(status === "draft" ? "ready" : status)} />}
      </StaffActions>
      {status === "draft" ? <Button title="حفظ كمسودة" variant="secondary" disabled={busy || !student || !course} onPress={() => void save("draft")} /> : null}
      {node}
    </SSubPage>
  );
};

/* ───────────── خطة المعلم ───────────── */
const TeacherPlanEditor: React.FC<{ school: string; row?: EduRecord | undefined; close: (id?: string) => void }> = ({ school, row, close }) => {
  const { busy, run, node } = useRunner();
  const status = row?.status ?? "draft"; const [savedId, setSavedId] = useState(row?.id); const [rev, setRev] = useState(row?.rev);
  const [teacher, setTeacher] = useState(row?.teacher_id ?? ""); const [q, setQ] = useState("");
  const [v, setV] = useState({ title: row?.title ?? "", description: row?.description ?? "", category: row?.category ?? "strategies", area: row?.area ?? "", priority: row?.priority ?? "normal", record_date: row?.record_date ?? schoolDay(), due_date: row?.due_date ?? "", actions: row?.actions ?? "" });
  const p0 = (row?.plan ?? {}) as Record<string, unknown>;
  const [pl, setPl] = useState({ source: (p0["source"] as string) ?? "", visit_id: (p0["visit_id"] as string) ?? "", strengths: (p0["strengths"] as string) ?? "", opportunity: (p0["opportunity"] as string) ?? "" });
  const [goals, setGoals] = useState<string[]>(row?.goals ?? []); const [det, setDet] = useState<TGoal[]>(((p0["goal_details"] as TGoal[]) ?? []).map((d) => ({ ...EMPTY_TGOAL, ...d })));
  const locked = !!row?.followups?.some((x) => x.goal_index !== null);
  const pool = useLoad(() => (row ? Promise.resolve([] as { id: string; name: string }[]) : rpc<{ id: string; name: string }[]>("edu_pool", { _school: school, _kind: "teacher_plan", _q: q })), [school, q, !!row]);
  const visits = useLoad(() => (teacher && pl.source === "visit" ? rpc<{ id: string; title: string; record_date: string }[]>("edu_visits", { _school: school, _teacher: teacher }) : Promise.resolve([] as { id: string; title: string; record_date: string }[])), [school, teacher, pl.source]);
  const setGoal = (i: number, x: Partial<TGoal> & { goal?: string }) => { const { goal, ...d } = x; if (goal !== undefined) setGoals(goals.map((g, j) => (j === i ? goal : g))); setDet(det.map((g, j) => (j === i ? { ...g, ...d } : g))); };
  const plan = { ...(row?.plan ?? {}), ...pl, visit_id: pl.source === "visit" ? pl.visit_id : "", goal_details: det };
  const issues = tPlanIssues({ description: v.description, goals: goals.map((g) => g.trim()).filter(Boolean), plan }, status === "draft" ? "ready" : status);
  const save = async (st: string) => {
    if (!teacher || goals.some((g) => !g.trim())) return;
    await run(async () => {
      const id = await rpc<string>("edu_save", { _school: school, _id: savedId ?? null, _rev: rev ?? null, _p: { kind: "teacher_plan", ...v, title: v.title.trim() || "خطة تحسين الأداء المهني", due_date: v.due_date || null, status: st, shared: false, teacher_id: teacher, student_id: null, course_id: null, goals: goals.map((g) => g.trim()), plan } });
      const fresh = await rpc<EduRecord>("edu_detail", { _id: id }); setSavedId(id); setRev(fresh.rev);
      if (st !== "draft") close(id);
    }, st === "draft" ? "حُفظت المسودة" : "حُفظت الخطة");
  };
  useEffect(() => { const sub = BackHandler.addEventListener("hardwareBackPress", () => { close(savedId); return true; }); return () => sub.remove(); }, [savedId]);
  const f = (i: number, k: keyof TGoal, label: string, ph?: string) => <Fld key={k} label={label} value={det[i]?.[k] ?? ""} onChange={(x) => setGoal(i, { [k]: x })} max={1000} {...(ph ? { placeholder: ph } : {})} />;
  const fd = (i: number, k: keyof TGoal, label: string) => <DateField key={k} label={label} value={det[i]?.[k] ?? ""} onChange={(x) => setGoal(i, { [k]: x })} />;
  return (
    <SSubPage title={row ? "خطة تحسين الأداء المهني" : "إنشاء خطة تحسين لمعلم"} subtitle={`${row?.person ?? pool.data?.find((t) => t.id === teacher)?.name ?? "يُعدّها المشرف التربوي للمعلم المسند إليه"} · ${PLAN_STATUS[status]}`} onBack={() => close(savedId)}>
      <Note>خطة دعم مهني سرية بين المشرف والمعلم ومن له الصلاحية. ليست جزاءً ولا تقييمًا وظيفيًا، ولا تُشارك مع أولياء الأمور.</Note>
      <FormBox title="المعلم والاحتياج">
        {row ? <Note>{row.person}</Note> : (
          <>
            <SSearch value={q} onChange={setQ} placeholder="بحث بالاسم" label="بحث عن معلم" />
            <PickList label="المعلم" value={teacher} items={pool.data ?? []} empty={pool.data?.length === 0 ? "لا يوجد معلمون مسندون إليك" : "اختر"} onChange={setTeacher} />
          </>
        )}
        <Pick label="مجال الممارسة المهنية" value={v.category} options={EDU_CATEGORIES.teacher_plan} onChange={(x) => setV({ ...v, category: x })} />
        <Pick label="مصدر الاحتياج" value={pl.source} options={TEACHER_SOURCES} empty="اختر" onChange={(x) => setPl({ ...pl, source: x })} />
        {pl.source === "visit" ? <PickList label="الزيارة المرتبطة (اختياري)" value={pl.visit_id} items={(visits.data ?? []).map((x) => ({ id: x.id, name: `${x.record_date} · ${x.title}` }))} empty={visits.data?.length === 0 ? "لا توجد زيارات ضمن صلاحيتك لهذا المعلم" : "بدون ربط"} onChange={(x) => setPl({ ...pl, visit_id: x })} /> : null}
        <Fld label="نقاط القوة" value={pl.strengths} onChange={(x) => setPl({ ...pl, strengths: x })} multi max={3000} />
        <Fld label="فرصة التحسين" value={pl.opportunity} onChange={(x) => setPl({ ...pl, opportunity: x })} multi max={3000} />
        <Fld label="وصف الاحتياج" value={v.description} onChange={(x) => setV({ ...v, description: x })} multi max={4000} />
      </FormBox>
      {locked ? <Note>بدأت متابعة الأهداف؛ لا يمكن تغييرها في هذه الخطة.</Note> : null}
      {goals.map((gt, i) => (
        <FormBox key={i} title={`الهدف ${i + 1}`}>
          <Fld label="نص الهدف" value={gt} onChange={(x) => setGoal(i, { goal: x })} max={1000} placeholder="مثال: يوظّف ثلاث أدوات تقويم تكويني في الحصة" />
          {f(i, "indicator", "مؤشر التحقق")}{f(i, "support", "إجراءات الدعم")}{f(i, "owner", "المسؤول")}{f(i, "evidence", "الشواهد المطلوبة")}{f(i, "impact", "قياس الأثر")}{f(i, "feedback", "التغذية الراجعة")}
          {fd(i, "start", "البداية")}{fd(i, "review", "المراجعة")}{fd(i, "end", "النهاية")}
          {!locked ? <Button title="حذف الهدف" variant="secondary" onPress={() => { setGoals(goals.filter((_, j) => j !== i)); setDet(det.filter((_, j) => j !== i)); }} /> : null}
        </FormBox>
      ))}
      {!locked ? <Button title="إضافة هدف" variant="secondary" onPress={() => { setGoals([...goals, ""]); setDet([...det, { ...EMPTY_TGOAL, start: v.record_date }]); }} /> : null}
      <FormBox title="المتابعة">
        <Pick label={EDU_AREAS.teacher_plan.label} value={v.area} options={EDU_AREAS.teacher_plan.options} empty="—" onChange={(x) => setV({ ...v, area: x })} />
        <Pick label="الأولوية" value={v.priority} options={EDU_PRIORITY} onChange={(x) => setV({ ...v, priority: x })} />
        <DateField label="موعد مراجعة الخطة" value={v.due_date} onChange={(x) => setV({ ...v, due_date: x })} />
        <Fld label="عنوان الخطة" value={v.title} onChange={(x) => setV({ ...v, title: x })} max={200} placeholder="خطة تحسين الأداء المهني" />
      </FormBox>
      {issues.length ? <Note tone="amber">{`لتصبح جاهزة للتنفيذ أكمل:\n${issues.map((x) => `• ${x}`).join("\n")}`}</Note> : null}
      <Button title={status === "draft" ? "حفظ وجعلها جاهزة للتنفيذ" : "حفظ التعديلات"} disabled={busy || !teacher || issues.length > 0} onPress={() => void save(status === "draft" ? "ready" : status)} />
      {status === "draft" ? <Button title="حفظ كمسودة" variant="secondary" disabled={busy || !teacher} onPress={() => void save("draft")} /> : null}
      {node}
    </SSubPage>
  );
};

export default StaffRemedial;
