/**
 * التوجيه الطلابي.
 * مصدر الويب: src/routes/_authenticated/app/student-guidance.tsx + components/guidance/{hub,board,referrals,referral-wizard,cases,case-run,agenda,plans,programs,reports,model,case-model}.tsx
 * مفاتيح الصلاحية: student_guidance.view | record | manage (الدور الافتراضي: counselor = منسّق). الأقسام والقدرات الفعلية تأتي من edu_guidance_me
 * (counselor, can_refer, can_export, stats, stats_export) والخادم هو الحكم على كل إجراء.
 */
import React, { useEffect, useState } from "react";
import { BackHandler, View } from "react-native";
import { AlertTriangle, BarChart3, CalendarCheck, CalendarClock, ClipboardList, FileText, Inbox, Lock, Send, Users } from "../../../lib/icons";
import { SPillTabs, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";
import { addDaysIso, careRpc as rpc, schoolDay, storedFileUrl } from "../../../api/staff-care";
import { EDU_CATEGORIES, EDU_PRIORITY, type EduRecord } from "./model/edu";
import { REF_CONTEXT, REF_EVENT, REF_FREQUENCY, REF_STATUS, refActions, refIssues, type RefPlan } from "./model/guidance";
import { CaseAttach } from "./EvidenceAdd";
import { CASE_OUTCOME, CASE_SOURCE, CASE_STATUS, CASE_TRACK, DOC_TYPE, PROGRAM_DOMAIN, PROGRAM_KIND, PROGRAM_STATUS, PROGRESS, SESSION_MODE, SESSION_STATUS, caseIssues, countLabel, followIssues, programIssues, schoolYear, sessionIssues, type CaseGoal, type CasePlan, type Program } from "./model/guidanceCase";
import { DateField, Fld, FormBox, Kpi, KpiGrid, Note, Pick, Sheet, Sub, Toggle, viewOnly, fmtDateTime, ltr, openLink, useCareExport } from "./careKit";

type Me = { counselor: boolean; can_refer: boolean; can_export: boolean; stats: boolean; stats_export: boolean };
type Tab = "board" | "referrals" | "cases" | "sessions" | "plans" | "programs" | "reports";
const TAB_DEFS: { key: Tab; label: string; who: "counselor" | "refer" | "stats" }[] = [
  { key: "board", label: "لوحة", who: "counselor" }, { key: "referrals", label: "الإحالات", who: "refer" }, { key: "cases", label: "الحالات", who: "counselor" },
  { key: "sessions", label: "جلسات", who: "counselor" }, { key: "plans", label: "الخطط", who: "counselor" }, { key: "programs", label: "البرامج", who: "stats" }, { key: "reports", label: "التقارير", who: "stats" },
];
type CaseRow = EduRecord & { ref_no?: string; school_id: string; shares?: CaseShare[]; limited?: boolean };
type CaseShare = { id: string; summary: string; recommendations: string; status: string; withdraw_reason: string; created_at: string; by: string; reads: { name: string; read_at: string }[] };
type CaseSession = { id: string; activity: string; session_date: string; status: string; mode: string; group_id: string | null; topic: string; start_time: string | null; place: string; next_step: string; reason: string; achieved?: string; note?: string; goal_index: number | null; actor_name: string };
type View_ = { t: "tab" } | { t: "ref"; id: string } | { t: "refnew"; row?: CaseRow } | { t: "case"; id: string } | { t: "casewiz"; row?: CaseRow } | { t: "prog"; row?: Program };

const when = fmtDateTime;
const CASE_TONE: Record<string, StaffTone> = { draft: "muted", open: "blue", following: "mint", closed: "muted" };
const REF_TONE_: Record<string, StaffTone> = { draft: "muted", sent: "blue", triage: "violet", accepted: "mint", needs_info: "amber", closed: "muted" };

export const StaffGuidance: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const [view, setView] = useState<View_>({ t: "tab" });
  const [tab, setTab] = useState<Tab | null>(null);
  const [refStatus, setRefStatus] = useState<string | undefined>(undefined);
  const me = useLoad(() => (school ? rpc<Me>("edu_guidance_me", { _school: school }) : Promise.resolve(null)), [school]);
  useEffect(() => {
    if (view.t === "tab") return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setView({ t: "tab" }); return true; });
    return () => sub.remove();
  }, [view.t]);
  const m = me.data;
  const tabs = m ? TAB_DEFS.filter((t) => m.counselor || (t.who === "refer" ? m.can_refer : t.who === "stats" ? m.stats : false)) : [];
  const cur: Tab | null = tab && tabs.some((t) => t.key === tab) ? tab : tabs[0]?.key ?? null;
  const back = () => setView({ t: "tab" });
  if (view.t === "ref" && m) return <ReferralView id={view.id} counselor={m.counselor} onBack={back} edit={(r) => setView({ t: "refnew", row: r })} openCase={(id) => setView({ t: "case", id })} />;
  if (view.t === "refnew" && m) return <ReferralWizard school={school} row={view.row} close={(id) => setView(id ? { t: "ref", id } : { t: "tab" })} />;
  if (view.t === "case") return <CasePage id={view.id} onBack={back} edit={(r) => setView({ t: "casewiz", row: r })} />;
  if (view.t === "casewiz") return <CaseWizard school={school} row={view.row} close={(id) => setView(id ? { t: "case", id } : { t: "tab" })} />;
  if (view.t === "prog") return <ProgramForm school={school} row={view.row} close={() => setView({ t: "tab" })} />;
  return (
    <SSubPage title="التوجيه الطلابي" subtitle="الإحالات والحالات والجلسات والبرامج" onBack={onBack} refreshing={me.loading} onRefresh={me.reload}>
      {!school ? <Notice tone="info">اختر مدرسة أولاً</Notice> : me.error ? <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={me.reload} render={() => null} /> : !m ? null : !tabs.length ? (
        <Notice tone="info">لا توجد صلاحية على التوجيه الطلابي. يحتاج الاطلاع إلى دور الموجّه الطلابي أو تفويض صريح من مدير النظام.</Notice>
      ) : (
        <>
          <Note>السجلات سرية؛ يظهر لكل مستخدم ما تسمح به صلاحيته فقط، ويُتحقق من ذلك في الخادم.</Note>
          {!m.counselor && !m.can_refer ? <Note>{viewOnly()}: الخطة السنوية والتقرير الإحصائي دون أسماء أو حالات.</Note> : null}
          {tabs.length > 1 ? <SPillTabs label="أقسام التوجيه" value={cur ?? tabs[0]!.key} onChange={(k) => { setRefStatus(undefined); setTab(k); }} items={tabs.map((t) => ({ key: t.key, label: t.label }))} /> : null}
          {cur === "board" ? <Board school={school} go={(t, o) => { setRefStatus(o?.status); if (o?.id) setView(t === "cases" ? { t: "case", id: o.id } : { t: "ref", id: o.id }); else setTab(t); }} /> : null}
          {cur === "referrals" ? <Referrals key={refStatus ?? ""} school={school} counselor={m.counselor} canRefer={m.can_refer} initial={refStatus} open={(id) => setView({ t: "ref", id })} create={() => setView({ t: "refnew" })} /> : null}
          {cur === "cases" ? <Cases school={school} open={(id) => setView({ t: "case", id })} create={() => setView({ t: "casewiz" })} /> : null}
          {cur === "sessions" ? <Agenda school={school} openCase={(id) => setView({ t: "case", id })} /> : null}
          {cur === "plans" ? <InterventionPlans school={school} openCase={(id) => setView({ t: "case", id })} /> : null}
          {cur === "programs" ? <Programs canExport={m.stats_export} school={school} edit={(r) => setView({ t: "prog", ...(r ? { row: r } : {}) })} /> : null}
          {cur === "reports" ? <Reports school={school} counselor={m.counselor} canExport={m.can_export} statsExport={m.stats_export} /> : null}
        </>
      )}
    </SSubPage>
  );
};

/* ───────────── لوحة العمل ───────────── */
type BoardItem = { id: string; kind: "case" | "referral"; ref_no: string; status: string; due_date: string | null; priority: string; person: string; reason: string };
type BoardData = { new_referrals: number; in_triage: number; needs_info: number; accepted: number; open_cases: number; due_today: number; overdue: number; urgent: number; items: BoardItem[] };
const REASON: Record<string, string> = { new: "إحالة جديدة", triage: "بانتظار قرار الفرز", overdue: "موعد متأخر", today: "موعد اليوم", urgent: "أولوية مرتفعة" };
const Board: React.FC<{ school: string; go: (t: "referrals" | "cases", o?: { status?: string; id?: string }) => void }> = ({ school, go }) => {
  const b = useLoad(() => rpc<BoardData>("edu_guidance_board", { _school: school }), [school]);
  const s = b.data;
  if (b.error || b.loading || !s) return <StaffList loading={b.loading} error={b.error} rows={[]} emptyTitle="" onRetry={b.reload} render={() => null} />;
  return (
    <>
      <KpiGrid>
        <Kpi icon={Inbox} label="إحالات جديدة" value={s.new_referrals} tone="blue" onPress={() => go("referrals", { status: "sent" })} />
        <Kpi icon={Send} label="قيد الفرز" value={s.in_triage} tone="violet" onPress={() => go("referrals", { status: "triage" })} />
        <Kpi icon={AlertTriangle} label="تنتظر استكمال المعلم" value={s.needs_info} tone="amber" onPress={() => go("referrals", { status: "needs_info" })} />
        <Kpi icon={ClipboardList} label="حالات مفتوحة" value={s.open_cases} tone="mint" onPress={() => go("cases")} />
        <Kpi icon={CalendarClock} label="مواعيد اليوم" value={s.due_today} tone="blue" onPress={() => go("cases")} />
        <Kpi icon={CalendarClock} label="مواعيد متأخرة" value={s.overdue} tone="danger" onPress={() => go("cases")} />
      </KpiGrid>
      <SSection title="تحتاج إجراءً" />
      <Note>إحالات جديدة أو قيد الفرز، وحالات موعدها اليوم أو متأخر أو أولويتها مرتفعة. لا تُعرض التصنيفات هنا.</Note>
      <StaffList loading={false} error={false} rows={s.items} emptyTitle="لا يوجد ما يحتاج إجراءً الآن" onRetry={b.reload} render={(i) => (
        <StaffRow key={i.id} icon={i.kind === "case" ? ClipboardList : Send} tone={i.reason === "overdue" || i.reason === "urgent" ? "danger" : "amber"} title={i.person} onPress={() => go(i.kind === "case" ? "cases" : "referrals", { id: i.id })}
          lines={[`${ltr(i.ref_no)} · ${i.kind === "case" ? (CASE_STATUS[i.status] ?? i.status) : REF_STATUS[i.status]}${i.due_date ? ` · الموعد ${ltr(i.due_date)}` : ""}${i.priority !== "normal" ? ` · ${EDU_PRIORITY[i.priority]}` : ""}`]} chips={[{ label: REASON[i.reason] ?? i.reason, tone: "amber" }]} />
      )} />
      <Note>الأعداد من سجلات التوجيه ضمن صلاحيتك فقط.</Note>
    </>
  );
};

/* ───────────── الإحالات ───────────── */
type RefRow = EduRecord & { ref_no?: string };
type RefList = { rows: RefRow[]; total: number; can_create: boolean };
const Referrals: React.FC<{ school: string; counselor: boolean; canRefer: boolean; initial?: string | undefined; open: (id: string) => void; create: () => void }> = ({ school, counselor, canRefer, initial, open, create }) => {
  const [status, setStatus] = useState(initial ?? (counselor ? "sent" : ""));
  const [q, setQ] = useState(""); const [page, setPage] = useState(0);
  const list = useLoad(() => rpc<RefList>("edu_find", { _school: school, _kind: "referral", _f: { q, status }, _offset: page * 25, _limit: 25 }), [school, status, q, page]);
  const tabs: [string, string][] = counselor ? [["sent", "الجديدة"], ["triage", "قيد الفرز"], ["needs_info", "تحتاج استكمالًا"], ["accepted", "قيد المتابعة"], ["closed", "المغلقة"], ["", "الكل"]] : [["", "كل إحالاتي"], ["draft", "المسودات"], ["needs_info", "تحتاج استكمالًا"], ["closed", "المغلقة"]];
  const total = list.data?.total ?? 0;
  return (
    <>
      <SPillTabs label="حالة الإحالات" value={status} onChange={(k) => { setStatus(k); setPage(0); }} items={tabs.map(([key, label]) => ({ key, label }))} />
      {canRefer ? <Button title="إحالة جديدة" onPress={create} /> : null}
      <SSearch value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder="رقم الإحالة أو اسم الطالب أو C-Smart" label="بحث في الإحالات" />
      <StaffList loading={list.loading} error={list.error} rows={list.data?.rows} emptyTitle={q || status ? "لا توجد إحالات في هذا التبويب" : counselor ? "لا توجد إحالات بعد" : "لم ترسل أي إحالة بعد"} onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={Send} tone={REF_TONE_[r.status] ?? "muted"} title={r.person} onPress={() => open(r.id)}
          lines={[`${ltr(r.ref_no)} · ${ltr(r.record_date)}`, `${EDU_CATEGORIES.referral[r.category] ?? r.category}${counselor && r.priority !== "normal" ? ` · الأولوية ${EDU_PRIORITY[r.priority]}` : ""}${counselor && r.owner_name ? ` · من ${r.owner_name}` : ""}`]}
          chips={[{ label: REF_STATUS[r.status] ?? r.status, tone: REF_TONE_[r.status] ?? "muted" }]} />
      )} />
      {total > 25 ? (
        <StaffActions><Button title="السابق" variant="secondary" disabled={!page} onPress={() => setPage(page - 1)} /><Button title={`التالي (${ltr(`${page + 1}/${Math.ceil(total / 25)}`)})`} variant="secondary" disabled={(page + 1) * 25 >= total} onPress={() => setPage(page + 1)} /></StaffActions>
      ) : null}
    </>
  );
};

type RefDetail = RefRow & { events?: { action: string; created_at: string; actor_name: string; details: Record<string, unknown> }[] };
const ACTION_LABEL: Record<string, string> = { triage: "بدء الفرز", accept: "قبول للمتابعة", needs_info: "طلب استكمال", open_case: "فتح حالة", tips: "توصيات صفية للمعلم", close: "إغلاق الإحالة", reopen: "إعادة فتح" };
const ReferralView: React.FC<{ id: string; counselor: boolean; onBack: () => void; edit: (r: CaseRow) => void; openCase: (id: string) => void }> = ({ id, counselor, onBack, edit, openCase }) => {
  const d = useLoad(() => rpc<RefDetail>("edu_detail", { _id: id }), [id]);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const [caseCat, setCaseCat] = useState("");
  const r = d.data; const p = (r?.plan ?? {}) as RefPlan;
  async function act(action: string) {
    if (!r) return;
    let payload: Record<string, unknown> = {};
    if (action === "needs_info") { const t = await ask.askText({ title: "ما الذي يحتاج المعلم استكماله؟", required: true }); if (!t) return; payload = { note: t }; }
    if (action === "close") { const t = await ask.askText({ title: "سبب إغلاق الإحالة (يظهر للمعلم المحيل)", required: true }); if (!t) return; payload = { note: t }; }
    if (action === "reopen") { const t = await ask.askText({ title: "سبب إعادة الفتح", required: true }); if (!t) return; payload = { note: t }; }
    if (action === "tips" || action === "accept") { const t = await ask.askText({ title: action === "accept" ? "توصيات صفية للمعلم (اختياري). لا تكتب تفاصيل سرية" : "توصيات صفية للمعلم. لا تكتب تفاصيل سرية", required: action === "tips" }); if (t === null) return; payload = { class_tips: t }; }
    if (action === "open_case") { if (!caseCat) { await run(() => Promise.reject(new Error("اختر تصنيف الحالة أولًا")), ""); return; } if (!(await ask.confirm("فتح حالة سرية مرتبطة بهذه الإحالة؟ لن يرى المعلم محتواها."))) return; payload = { category: caseCat }; }
    let newCase: string | undefined;
    const ok = await run(async () => { const res = await rpc<{ case_id?: string }>("edu_ref_act", { _id: r.id, _rev: r.rev, _action: action, _p: payload }); newCase = res?.case_id; }, "تم الحفظ", d.reload);
    if (ok && action === "open_case" && newCase) openCase(newCase);
  }
  const actions = r && counselor ? refActions(r.status, !!p.case_id) : [];
  return (
    <SSubPage title={r?.person ?? "الإحالة"} subtitle={r ? `${r.ref_no ?? ""} · ${REF_STATUS[r.status] ?? r.status}` : ""} onBack={onBack} refreshing={d.loading} onRefresh={d.reload}>
      {ask.node}{node}
      {d.error || !r ? <StaffList loading={d.loading} error={d.error} rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} /> : r.kind !== "referral" ? <Notice tone="info">لا يمكن فتح هذه الإحالة: لا تملك صلاحية الاطلاع عليها.</Notice> : (
        <>
          {!counselor ? <Note>تظهر لك مرحلة الإحالة والتوصيات الصفية فقط؛ ملف التوجيه سري.</Note> : null}
          {p.request_note && r.status === "needs_info" ? <Note tone="amber">طلب الموجّه: {p.request_note}</Note> : null}
          {p.class_tips ? <Note>توصيات صفية: {p.class_tips}</Note> : null}
          {p.close_reason && r.status === "closed" ? <Note>سبب الإغلاق: {p.close_reason}</Note> : null}
          <FormBox title="بيانات الإحالة">
            <Row2 k="السبب" v={EDU_CATEGORIES.referral[r.category] ?? r.category} />
            <Row2 k="تاريخ الملاحظة" v={ltr(p.observed_on)} /><Row2 k="السياق" v={REF_CONTEXT[p.context ?? ""] ?? "—"} /><Row2 k="التكرار" v={REF_FREQUENCY[p.frequency ?? ""] ?? "—"} />
            <Row2 k="الملاحظات الواقعية" v={r.description || "—"} /><Row2 k="الدعم السابق" v={p.prior_support || "—"} />
          </FormBox>
          <SSection title="مرفقات الإحالة" />
          <Files evidence={(r as { evidence?: Ev[] }).evidence} />
          {!counselor && ["draft", "sent", "needs_info"].includes(r.status) ? <><Note>أرفق عينة عمل أو ملاحظة موثقة تدعم الإحالة (صور أو PDF). تُغلق الإضافة بعد قرار الفرز.</Note><CaseAttach id={r.id} docTypes={DOC_TYPE} busy={busy} sessions={[]} run={(fn, ok) => run(fn, ok, d.reload)} /></> : null}
          {r.can_edit ? <Button title={r.status === "needs_info" ? "استكمال وإعادة الإرسال" : "متابعة المسودة"} onPress={() => edit(r as CaseRow)} /> : null}
          {counselor ? (
            <FormBox title="قرار الموجّه">
              <Note>لا تتحول الإحالة إلى دراسة حالة تلقائيًا؛ اختر الإجراء المناسب.</Note>
              {p.case_id ? <Button title="فتح الحالة المرتبطة" variant="secondary" onPress={() => openCase(p.case_id!)} /> : null}
              {actions.includes("open_case") ? <><Pick label="تصنيف الحالة" value={caseCat} options={EDU_CATEGORIES.case} onChange={setCaseCat} empty="اختر التصنيف" /><Button title="فتح حالة" variant="secondary" disabled={busy} onPress={() => void act("open_case")} /></> : null}
              <StaffActions>{actions.filter((a) => a !== "open_case").map((a) => <Button key={a} title={ACTION_LABEL[a] ?? a} variant={a === "accept" ? "primary" : "secondary"} disabled={busy} onPress={() => void act(a)} />)}</StaffActions>
            </FormBox>
          ) : null}
          <SSection title="سجل الإجراءات" />
          {(r.events ?? []).map((e, i) => <Note key={i}>{REF_EVENT[e.action] ?? e.action}{typeof e.details?.["status"] === "string" ? ` ← ${REF_STATUS[e.details["status"] as string] ?? ""}` : ""} · {e.actor_name} · {when(e.created_at)}</Note>)}
        </>
      )}
    </SSubPage>
  );
};
const Row2: React.FC<{ k: string; v: string }> = ({ k, v }) => (
  <View style={{ gap: 2 }}><AppText color={T.muted} style={{ fontSize: 12 }}>{k}</AppText><AppText color={T.ink} style={{ fontSize: 14, lineHeight: 22 }}>{v}</AppText></View>
);

/* ───────────── المرفقات (عرض وفتح برابط مؤقت) ───────────── */
type Ev = { id: string; title: string; note?: string; doc_type?: string; actor_name: string; created_at: string; files: { id: string; path: string; name: string }[] };
const Files: React.FC<{ evidence?: Ev[] | undefined }> = ({ evidence }) => {
  const { run, node } = useRunner();
  const open = (path: string, name: string) => void run(async () => { const url = await storedFileUrl(path, name); if (!url) throw new Error("لا تملك صلاحية فتح هذا الملف أو لم يعد متاحًا"); openLink(url); }, "");
  const ev = [...(evidence ?? [])].reverse();
  if (!ev.length) return <Note>لا توجد مرفقات.</Note>;
  return (
    <>
      {node}
      {ev.map((e) => (
        <StaffRow key={e.id} icon={FileText} tone="blue" title={e.title} lines={[`${e.doc_type ? `${DOC_TYPE[e.doc_type] ?? ""} · ` : ""}${e.actor_name} · ${when(e.created_at)}`, e.note]}>
          <StaffActions>{e.files.map((f, i) => <Button key={f.id} title={e.files.length > 1 ? `صفحة ${ltr(i + 1)}` : "فتح الملف"} variant="secondary" onPress={() => open(f.path, f.name)} />)}</StaffActions>
        </StaffRow>
      ))}
      <Note>تُفتح الملفات برابط مؤقت لمن يملك الصلاحية. </Note>
    </>
  );
};

/* ───────────── معالج الإحالة ───────────── */
type PoolRow = { id: string; name: string; csmart: string | null; section: string | null; grade: string | null; stage: string | null };
const ReferralWizard: React.FC<{ school: string; row?: CaseRow | undefined; close: (id?: string) => void }> = ({ school, row, close }) => {
  const [step, setStep] = useState(row ? 1 : 0);
  const [q, setQ] = useState("");
  const [student, setStudent] = useState<PoolRow | null>(row?.student_id ? { id: row.student_id, name: row.person, csmart: null, section: null, grade: null, stage: null } : null);
  const [category, setCategory] = useState(row?.category ?? ""); const [description, setDescription] = useState(row?.description ?? "");
  const p0 = (row?.plan ?? {}) as RefPlan;
  const [plan, setPlan] = useState<RefPlan>({ observed_on: p0.observed_on ?? schoolDay(), context: p0.context ?? "class", frequency: p0.frequency ?? "once", prior_support: p0.prior_support ?? "" });
  const pool = useLoad(() => (row ? Promise.resolve([] as PoolRow[]) : rpc<PoolRow[]>("edu_pool", { _school: school, _kind: "referral", _q: q })), [school, q]);
  const { busy, run, node } = useRunner();
  const issues = refIssues({ description, plan }, schoolDay());
  useEffect(() => { const sub = BackHandler.addEventListener("hardwareBackPress", () => { if (step > (row ? 1 : 0)) { setStep(step - 1); return true; } close(); return true; }); return () => sub.remove(); }, [step, row, close]);
  async function save(status: "draft" | "sent") {
    if (!student) return;
    let id: string | undefined;
    const ok = await run(async () => { id = await rpc<string>("edu_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: { kind: "referral", status, student_id: student.id, teacher_id: null, course_id: null, category, area: row?.area || "teacher", title: `إحالة — ${EDU_CATEGORIES.referral[category] ?? "طالب"}`, description, record_date: row?.record_date ?? schoolDay(), goals: [], plan } }); }, status === "sent" ? "أُرسلت الإحالة إلى الموجّه الطلابي" : "حُفظت المسودة");
    if (ok) close(id);
  }
  const STEPS = ["الطالب", "سبب الإحالة والملاحظات", "الدعم السابق", "مراجعة وإرسال"];
  return (
    <SSubPage title={row ? "استكمال الإحالة" : "إحالة طالب إلى الموجّه"} subtitle={`${STEPS[step]} · ${ltr(`${step + 1}/${4}`)}`} onBack={() => close()}>
      {node}
      {(row?.plan as RefPlan | undefined)?.request_note ? <Note tone="amber">طلب الموجّه: {(row!.plan as RefPlan).request_note}</Note> : null}
      {step === 0 ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder="اسم الطالب أو رقم C-Smart أو الهوية" label="بحث عن طالب" />
          <Note>يظهر الطلاب المسندون إليك فقط.</Note>
          <StaffList loading={pool.loading} error={pool.error} rows={pool.data} emptyTitle={q ? "لا يوجد طالب مطابق ضمن طلابك" : "لا يوجد طلاب مسندون إليك في هذا الفرع"} onRetry={pool.reload} render={(s) => (
            <StaffRow key={s.id} icon={Users} tone={student?.id === s.id ? "mint" : "muted"} title={s.name} onPress={() => setStudent(s)} lines={[[s.stage, s.grade, s.section && `شعبة ${s.section}`].filter(Boolean).join(" · ") || "غير مسكّن", s.csmart ? `C-Smart ${ltr(s.csmart)}` : null]} chips={student?.id === s.id ? [{ label: "مختار", tone: "mint" }] : []} />
          )} />
        </>
      ) : null}
      {step === 1 ? (
        <FormBox>
          <Note tone="danger">في الحالات العاجلة أو إذا كان الطالب في خطر، اتبع آلية المدرسة وأبلغ الإدارة والجهات المختصة فورًا؛ لا تكتفِ بهذه الإحالة.</Note>
          <Pick label="سبب الإحالة" value={category} options={EDU_CATEGORIES.referral} onChange={setCategory} />
          <DateField label="تاريخ الملاحظة" value={plan.observed_on ?? ""} max={schoolDay()} onChange={(v) => setPlan({ ...plan, observed_on: v })} />
          <Pick label="السياق" value={plan.context ?? ""} options={REF_CONTEXT} onChange={(v) => setPlan({ ...plan, context: v })} />
          <Pick label="التكرار" value={plan.frequency ?? ""} options={REF_FREQUENCY} onChange={(v) => setPlan({ ...plan, frequency: v })} />
          <Fld label="الملاحظات الواقعية" multi max={4000} value={description} onChange={setDescription} placeholder="صف ما شاهدته أو سمعته فعلًا: متى وأين وكيف تكرر." hint="لا يُطلب منك تشخيص نفسي أو تفاصيل أسرية؛ اكتب الوقائع فقط." />
        </FormBox>
      ) : null}
      {step === 2 ? <FormBox><Fld label="ما اتُّخذ من دعم سابق (اختياري)" multi max={3000} value={plan.prior_support ?? ""} onChange={(v) => setPlan({ ...plan, prior_support: v })} placeholder="مثل: حديث فردي مع الطالب، تغيير مكان جلوسه، تواصل سابق مع ولي الأمر عبر الإدارة…" hint="إرفاق المستندات متاح من منصة ركاز على الويب." /></FormBox> : null}
      {step === 3 ? (
        <FormBox title="مراجعة">
          <Row2 k="الطالب" v={`${student?.name ?? "—"}${student?.csmart ? ` · C-Smart ${ltr(student.csmart)}` : ""}`} /><Row2 k="السبب" v={EDU_CATEGORIES.referral[category] ?? "—"} />
          <Row2 k="تاريخ الملاحظة والسياق" v={`${ltr(plan.observed_on)} · ${REF_CONTEXT[plan.context ?? ""]} · ${REF_FREQUENCY[plan.frequency ?? ""]}`} />
          <Row2 k="الملاحظات" v={description || "—"} /><Row2 k="الدعم السابق" v={plan.prior_support || "—"} />
          {issues.length ? <Note tone="danger">قبل الإرسال: {issues.join("، ")}</Note> : null}
          <Note>بعد الإرسال لا تعدّل الإحالة إلا إذا طلب الموجّه استكمالها.</Note>
        </FormBox>
      ) : null}
      <StaffActions>
        {step > (row ? 1 : 0) ? <Button title="السابق" variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < 3 ? <Button title="التالي" disabled={step === 0 ? !student : step === 1 ? !category : false} onPress={() => setStep(step + 1)} /> : <Button title="إرسال الإحالة" disabled={busy || issues.length > 0 || !category} onPress={() => void save("sent")} />}
        {student && category && (!row || row.status === "draft") ? <Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => void save("draft")} /> : null}
      </StaffActions>
    </SSubPage>
  );
};

/* ───────────── الحالات ───────────── */
const Cases: React.FC<{ school: string; open: (id: string) => void; create: () => void }> = ({ school, open, create }) => {
  const [status, setStatus] = useState(""); const [q, setQ] = useState("");
  const list = useLoad(() => rpc<{ rows: CaseRow[]; total: number; can_create: boolean }>("edu_find", { _school: school, _kind: "case", _f: { q, status }, _offset: 0, _limit: 100 }), [school, status, q]);
  return (
    <>
      <SPillTabs label="حالة الملف" value={status} onChange={setStatus} items={[["", "الكل"], ["draft", "المسودات"], ["open", "مفتوحة"], ["following", "قيد المتابعة"], ["closed", "مغلقة"]].map(([key, label]) => ({ key: key!, label: label! }))} />
      {list.data?.can_create ? <Button title="فتح حالة" onPress={create} /> : null}
      <SSearch value={q} onChange={setQ} placeholder="رقم الحالة أو اسم الطالب" label="بحث في الحالات" />
      <StaffList loading={list.loading} error={list.error} rows={list.data?.rows} emptyTitle="لا توجد حالات" onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={Lock} tone={CASE_TONE[r.status] ?? "muted"} title={r.person} onPress={() => open(r.id)} lines={[`${ltr(r.ref_no)} · ${ltr(r.record_date)}${r.due_date ? ` · المراجعة ${ltr(r.due_date)}` : ""}`]} chips={[{ label: CASE_STATUS[r.status] ?? r.status, tone: CASE_TONE[r.status] ?? "muted" }]} />
      )} />
    </>
  );
};

const blankGoal = (): CaseGoal => ({ actions: "", owner: "", due: "", indicator: "" });
const CaseWizard: React.FC<{ school: string; row?: CaseRow | undefined; close: (id?: string) => void }> = ({ school, row, close }) => {
  const [step, setStep] = useState(row ? 1 : 0); const [q, setQ] = useState("");
  const [student, setStudent] = useState<{ id: string; name: string } | null>(row?.student_id ? { id: row.student_id, name: row.person } : null);
  const [v, setV] = useState({ category: row?.category ?? "", description: row?.description ?? "", priority: row?.priority ?? "normal", due_date: row?.due_date ?? "" });
  const [plan, setPlan] = useState<CasePlan>({ source: "observation", track: "school", reports: [], ...((row?.plan ?? {}) as unknown as CasePlan) });
  const [goals, setGoals] = useState<string[]>(row?.goals?.length ? row.goals : [""]); const det = plan.goal_details ?? [];
  const locked = !!row?.followups?.some((f) => f.goal_index !== null);
  const pool = useLoad(() => (row ? Promise.resolve([] as { id: string; name: string; csmart: string | null; grade: string | null; section: string | null }[]) : rpc<{ id: string; name: string; csmart: string | null; grade: string | null; section: string | null }[]>("edu_pool", { _school: school, _kind: "case", _q: q })), [school, q]);
  const { busy, run, node } = useRunner();
  const P = (patch: Partial<CasePlan>) => setPlan({ ...plan, ...patch });
  const cleanGoals = goals.map((g) => g.trim()).filter(Boolean);
  const payload = (status: string) => ({ kind: "case", status, student_id: student?.id, teacher_id: null, course_id: null, category: v.category, title: row?.title ?? "دراسة حالة", description: v.description, priority: v.priority, due_date: v.due_date || null, record_date: row?.record_date ?? schoolDay(), goals: cleanGoals, area: row?.area ?? "individual", plan: { ...plan, goal_details: goals.map((g, i) => ({ g, d: det[i] ?? blankGoal() })).filter((x) => x.g.trim()).map((x) => x.d) } });
  const target = row && row.status !== "draft" ? row.status : "open";
  const issues = caseIssues({ description: v.description, goals: cleanGoals, plan: payload(target).plan }, target, row?.status);
  useEffect(() => { const sub = BackHandler.addEventListener("hardwareBackPress", () => { if (step > (row ? 1 : 0)) { setStep(step - 1); return true; } close(); return true; }); return () => sub.remove(); }, [step, row, close]);
  async function save(status: string) { let id: string | undefined; const ok = await run(async () => { id = await rpc<string>("edu_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: payload(status) }); }, status === "draft" ? "حُفظت المسودة" : "حُفظت الحالة"); if (ok) close(id); }
  const STEPS = ["الطالب ومصدر الحالة", "وصف الاحتياج", "المعلومات والأدلة", "التقدير المهني", "خطة التدخل والمراجعة"];
  const area = (k: "facts" | "statements" | "assessment" | "strengths" | "supports", label: string, hint: string) => <Fld label={label} multi max={4000} placeholder={hint} value={(plan[k] as string) ?? ""} onChange={(t) => P({ [k]: t })} />;
  return (
    <SSubPage title={row ? `تعديل ${row.ref_no ?? "الحالة"}` : "فتح حالة ودراستها"} subtitle={`${STEPS[step]} · ${ltr(`${step + 1}/${5}`)}`} onBack={() => close()}>
      {node}
      <Note>احفظ مسودة في أي خطوة؛ الاعتماد يحتاج الاحتياج والتقدير وخطة بأهداف قابلة للمتابعة.</Note>
      {step === 0 ? (
        <>
          {row ? <Note>{row.person}</Note> : (
            <>
              <SSearch value={q} onChange={setQ} placeholder="اسم الطالب أو C-Smart" label="بحث عن طالب" />
              <StaffList loading={pool.loading} error={pool.error} rows={pool.data} emptyTitle="لا يوجد طلاب" onRetry={pool.reload} render={(s) => (
                <StaffRow key={s.id} icon={Users} tone={student?.id === s.id ? "mint" : "muted"} title={s.name} onPress={() => setStudent(s)} lines={[[s.grade, s.section && `شعبة ${s.section}`, s.csmart && `C-Smart ${ltr(s.csmart)}`].filter(Boolean).join(" · ")]} chips={student?.id === s.id ? [{ label: "مختار", tone: "mint" }] : []} />
              )} />
            </>
          )}
          <FormBox>
            <Pick label="مصدر الحالة" value={plan.source ?? ""} options={CASE_SOURCE} onChange={(x) => { if (!(plan.source === "referral" && plan.referral_id)) P({ source: x }); }} />
            <Pick label="الأولوية" value={v.priority} options={EDU_PRIORITY} onChange={(x) => setV({ ...v, priority: x })} />
            <DateField label="موعد المراجعة" value={v.due_date} onChange={(x) => setV({ ...v, due_date: x })} />
          </FormBox>
        </>
      ) : null}
      {step === 1 ? (
        <FormBox>
          <Pick label="مجال الاحتياج" value={v.category} options={EDU_CATEGORIES.case} onChange={(x) => setV({ ...v, category: x })} />
          <Note>المجال تصنيف عمل تربوي، وليس تشخيصًا طبيًا أو نفسيًا.</Note>
          <Fld label="وصف الاحتياج" multi max={6000} value={v.description} onChange={(x) => setV({ ...v, description: x })} placeholder="ما الذي يحتاجه الطالب من دعم؟ اكتفِ بالحد الأدنى اللازم من المعلومات." />
        </FormBox>
      ) : null}
      {step === 2 ? (
        <FormBox>
          {area("facts", "الوقائع المشاهدة", "ما شوهد أو وُثّق فعلًا: التاريخ والمكان والتكرار.")}
          {area("statements", "إفادات الأطراف", "ما قاله الطالب أو ولي الأمر أو المعلم، منسوبًا لصاحبه.")}
          <Sub>تقارير تخصصية (من جهة مختصة فقط)</Sub>
          {(plan.reports ?? []).map((r, i) => {
            const set = (patch: Partial<typeof r>) => P({ reports: (plan.reports ?? []).map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <FormBox key={i}>
                <Fld label="الجهة المختصة" value={r.source} onChange={(x) => set({ source: x })} /><DateField label="تاريخ التقرير" value={r.date} onChange={(x) => set({ date: x })} /><Fld label="التوصيات كما وردت" multi value={r.recommendations} onChange={(x) => set({ recommendations: x })} />
                <Button title="حذف التقرير" variant="ghost" onPress={() => P({ reports: (plan.reports ?? []).filter((_, j) => j !== i) })} />
              </FormBox>
            );
          })}
          <Button title="إضافة تقرير" variant="secondary" onPress={() => P({ reports: [...(plan.reports ?? []), { source: "", date: "", recommendations: "" }] })} />
          <Note>لا يصنّف النظام الطالب تلقائيًا، ولا يستنتج تشخيصًا من الدرجات.</Note>
        </FormBox>
      ) : null}
      {step === 3 ? (
        <FormBox>
          {area("assessment", "التقدير المهني للموجّه", "تقديرك المهني منفصلًا عن الوقائع والإفادات.")}
          {area("strengths", "نقاط القوة", "ما يتقنه الطالب ويمكن البناء عليه.")}
          {area("supports", "العوامل الداعمة", "أشخاص أو ظروف تساعد على التحسن.")}
          <Pick label="نوع المتابعة" value={plan.track ?? "school"} options={CASE_TRACK} onChange={(x) => P({ track: x })} />
        </FormBox>
      ) : null}
      {step === 4 ? (
        <>
          {goals.map((g, i) => {
            const d = det[i] ?? blankGoal();
            const setD = (patch: Partial<CaseGoal>) => { const n = [...det]; while (n.length <= i) n.push(blankGoal()); n[i] = { ...d, ...patch }; P({ goal_details: n }); };
            return (
              <FormBox key={i} title={`الهدف ${ltr(i + 1)}`}>
                <Fld label="الهدف" value={g} onChange={(x) => !locked && setGoals(goals.map((y, j) => (j === i ? x : y)))} placeholder="هدف واضح قابل للمتابعة" />
                <Fld label="الإجراء" value={d.actions} onChange={(x) => !locked && setD({ actions: x })} /><Fld label="المسؤول" value={d.owner} onChange={(x) => !locked && setD({ owner: x })} />
                <DateField label="الموعد" value={d.due} onChange={(x) => !locked && setD({ due: x })} /><Fld label="مؤشر التحقق" value={d.indicator} onChange={(x) => !locked && setD({ indicator: x })} />
                {!locked && goals.length > 1 ? <Button title="حذف الهدف" variant="ghost" onPress={() => { setGoals(goals.filter((_, j) => j !== i)); P({ goal_details: det.filter((_, j) => j !== i) }); }} /> : null}
              </FormBox>
            );
          })}
          {locked ? <Note>الأهداف المتابَعة محفوظة ولا تُغيَّر.</Note> : <Button title="إضافة هدف" variant="secondary" onPress={() => setGoals([...goals, ""])} />}
          {issues.length ? <Note tone="danger">قبل الاعتماد: {issues.join("، ")}</Note> : null}
        </>
      ) : null}
      <StaffActions>
        {step > (row ? 1 : 0) ? <Button title="السابق" variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < 4 ? <Button title="التالي" disabled={!student} onPress={() => setStep(step + 1)} /> : <Button title={row && row.status !== "draft" ? "حفظ التعديل" : "اعتماد الحالة"} disabled={busy || issues.length > 0 || !v.category} onPress={() => void save(target)} />}
        {student && v.category && (!row || row.status === "draft") ? <Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => void save("draft")} /> : null}
      </StaffActions>
    </SSubPage>
  );
};

const CASE_TAB_SHORT: Record<string, string> = { "ملخص مقيد": "ملخص", "دراسة الحالة": "دراسة", "خطة التدخل": "خطة", "الجلسات": "جلسة", "المتابعات": "متابعة", "التواصل": "تواصل", "المرفقات": "ملفات", "السجل": "سجل" };
const CASE_TABS = ["ملخص مقيد", "دراسة الحالة", "خطة التدخل", "الجلسات", "المتابعات", "التواصل", "المرفقات", "السجل"] as const;
const EV: Record<string, string> = { create: "إنشاء", update: "تعديل", status: "تغيير الحالة", session_planned: "حجز موعد جلسة", session_done: "تسجيل جلسة منفذة", session_missed: "عدم حضور جلسة", session_cancelled: "إلغاء موعد", case_follow: "متابعة هدف", attach: "إضافة مرفق", share_summary: "مشاركة ملخص مع ولي الأمر", share_withdraw: "سحب ملخص من ولي الأمر" };
const CasePage: React.FC<{ id: string; onBack: () => void; edit: (r: CaseRow) => void }> = ({ id, onBack, edit }) => {
  const d = useLoad(() => rpc<CaseRow & { evidence?: Ev[] }>("edu_detail", { _id: id }), [id]);
  const [tab, setTab] = useState<(typeof CASE_TABS)[number]>("ملخص مقيد");
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const r = d.data; const p = (r?.plan ?? {}) as unknown as CasePlan;
  async function setStatus(status: string) {
    if (!r) return;
    let plan: CasePlan = { ...p };
    if (status === "closed") {
      const oc = await ask.askText({ title: `نتيجة الحالة: اكتب رقمًا. ${Object.values(CASE_OUTCOME).map((l, i) => `${i + 1}) ${l}`).join("، ")}`, required: true, numeric: true }); if (!oc) return;
      const key = Object.keys(CASE_OUTCOME)[Number(oc.trim()) - 1]; if (!key) { await run(() => Promise.reject(new Error("اختر رقم النتيجة من القائمة")), ""); return; }
      const why = await ask.askText({ title: "سبب الإغلاق", required: true }); if (!why) return; plan = { ...plan, outcome: key, close_reason: why };
    }
    if (r.status === "closed") { const why = await ask.askText({ title: "سبب إعادة فتح الحالة", required: true }); if (!why) return; plan = { ...plan, reopen_reason: why }; }
    await run(() => rpc("edu_save", { _school: r.school_id, _id: r.id, _rev: r.rev, _p: { kind: "case", status, student_id: r.student_id, teacher_id: null, course_id: null, category: r.category, title: r.title, description: r.description, priority: r.priority, due_date: r.due_date, record_date: r.record_date, goals: r.goals, area: r.area, actions: r.actions, plan } }), "تم الحفظ", d.reload);
  }
  const F = (l: string, v?: string | undefined) => <Row2 key={l} k={l} v={v || "—"} />;
  return (
    <SSubPage title={r?.person ?? "الحالة"} subtitle={r ? `${r.ref_no ?? ""} · ${CASE_STATUS[r.status] ?? r.status}` : ""} onBack={onBack} refreshing={d.loading} onRefresh={d.reload}>
      {ask.node}{node}
      {d.error || !r ? <StaffList loading={d.loading} error={d.error} rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} /> : r.kind !== "case" ? <Notice tone="info">لا يمكن فتح هذه الحالة: لا تملك صلاحية الاطلاع عليها. لا تظهر الحالات إلا للموجّه المسؤول ومن فُوّض صراحة.</Notice> : (
        <>
          <Note>{`فُتحت ${r.record_date} · المسؤول ${r.owner_name ?? "—"} · ${CASE_SOURCE[p.source ?? ""] ?? ""}${r.priority !== "normal" ? ` · الأولوية ${EDU_PRIORITY[r.priority]}` : ""}${r.due_date ? ` · المراجعة ${r.due_date}` : ""}`}</Note>
          <Note>ملف سري: لا يظهر في بطاقة الطالب العامة ولا لولي الأمر.</Note>
          {r.can_edit ? (
            <StaffActions>
              <Button title={r.status === "draft" ? "متابعة المسودة" : "تعديل"} onPress={() => edit(r)} />
              {r.status === "open" ? <Button title="بدء المتابعة" variant="secondary" disabled={busy} onPress={() => void setStatus("following")} /> : null}
              {["open", "following"].includes(r.status) ? <Button title="إغلاق الحالة" variant="secondary" disabled={busy} onPress={() => void setStatus("closed")} /> : null}
              {r.status === "closed" ? <Button title="إعادة فتح" variant="secondary" disabled={busy} onPress={() => void setStatus("following")} /> : null}
            </StaffActions>
          ) : null}
          <SPillTabs label="أقسام الحالة" value={tab} onChange={setTab} items={CASE_TABS.map((t) => ({ key: t, label: CASE_TAB_SHORT[t] }))} />
          {tab === "ملخص مقيد" ? <FormBox>{F("المجال", EDU_CATEGORIES.case[r.category])}{F("نوع المتابعة", CASE_TRACK[p.track ?? ""])}{F("الأهداف", `${r.goals.length} هدف`)}{F("آخر نتيجة", CASE_OUTCOME[p.outcome ?? ""])}{r.status === "closed" ? F("سبب الإغلاق", p.close_reason) : null}</FormBox> : null}
          {tab === "دراسة الحالة" ? (
            <FormBox>{F("وصف الاحتياج", r.description)}{F("الوقائع المشاهدة", p.facts)}{F("إفادات الأطراف", p.statements)}{F("التقدير المهني", p.assessment)}{F("نقاط القوة", p.strengths)}{F("العوامل الداعمة", p.supports)}
              <Sub>التقارير التخصصية</Sub>{(p.reports ?? []).length ? (p.reports ?? []).map((x, i) => <Note key={i}>{x.source} · {ltr(x.date)}{x.recommendations ? ` — ${x.recommendations}` : ""}</Note>) : <Note>—</Note>}</FormBox>
          ) : null}
          {tab === "خطة التدخل" ? (r.goals.length ? r.goals.map((g, i) => { const x = p.goal_details?.[i]; return <FormBox key={i} title={`${i + 1}. ${g}`}><Note>الإجراء: {x?.actions || "—"} · المسؤول: {x?.owner || "—"} · الموعد: {ltr(x?.due)} · مؤشر التحقق: {x?.indicator || "—"}</Note></FormBox>; }) : <Note>لم تُضف أهداف بعد.</Note>) : null}
          {tab === "الجلسات" ? <CaseSessions r={r} refresh={d.reload} /> : null}
          {tab === "المتابعات" ? <CaseFollow r={r} refresh={d.reload} /> : null}
          {tab === "المرفقات" ? <><Files evidence={r.evidence} />{r.can_edit && r.status !== "closed" ? <CaseAttach id={r.id} docTypes={DOC_TYPE} busy={false} sessions={((r.sessions ?? []) as unknown as CaseSession[]).filter((x) => x.status === "done").map((x) => ({ id: x.id, label: x.session_date }))} run={(fn, ok) => run(fn, ok, d.reload)} /> : null}</> : null}
          {tab === "التواصل" ? <><LinkedReferral id={p.referral_id} /><CaseShares r={r} refresh={d.reload} /></> : null}
          {tab === "السجل" ? <>{(r.events ?? []).map((e, i) => <Note key={i}>{EV[e.action] ?? e.action}{typeof (e as { details?: Record<string, unknown> }).details?.["status"] === "string" ? ` ← ${CASE_STATUS[(e as { details: Record<string, string> }).details["status"]!] ?? ""}` : ""} · {e.actor_name} · {when(e.created_at)}</Note>)}<AccessLog school={r.school_id} id={r.id} /></> : null}
        </>
      )}
    </SSubPage>
  );
};
const LinkedReferral: React.FC<{ id?: string | undefined }> = ({ id }) => {
  const q = useLoad(() => (id ? rpc<RefRow & { evidence?: Ev[] }>("edu_detail", { _id: id }) : Promise.resolve(null)), [id]);
  return (
    <FormBox title="الإحالة المرتبطة">
      {!id ? <Note>لا توجد إحالة مرتبطة.</Note> : q.loading ? <Note>جارٍ التحميل…</Note> : q.error || !q.data ? <Note>تعذر فتح الإحالة المرتبطة.</Note> : <><Note>{q.data.ref_no} · أرسلها {q.data.owner_name ?? "المعلم"} · {q.data.record_date}</Note><Files evidence={q.data.evidence} /></>}
    </FormBox>
  );
};
const AccessLog: React.FC<{ school: string; id: string }> = ({ school, id }) => {
  const q = useLoad(() => rpc<{ created_at: string; name: string }[]>("edu_access_view", { _school: school, _record: id }), [school, id]);
  return <FormBox title="سجل الاطلاع على الملف"><Note>من فتح هذه الحالة ومتى (مرة كل 10 دقائق لكل شخص).</Note>{q.error ? <Note>تعذر التحميل.</Note> : !(q.data ?? []).length ? <Note>لا يوجد.</Note> : q.data!.map((l, i) => <Note key={i}>{l.name} · {when(l.created_at)}</Note>)}</FormBox>;
};

/* ───────────── جلسات الحالة والمتابعات والتواصل ───────────── */
const SessionChip = (s: string): { label: string; tone: StaffTone } => ({ label: SESSION_STATUS[s] ?? s, tone: s === "planned" ? "blue" : s === "done" ? "mint" : "muted" });
const RecordSession: React.FC<{ s: { id: string; activity: string; session_date: string; group_id: string | null }; done: () => void }> = ({ s, done }) => {
  const [open, setOpen] = useState(false);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const today = schoolDay(); const future = s.session_date > today;
  const [v, setV] = useState({ activity: s.activity, achieved: "", note: "", next_step: "", session_date: future ? today : s.session_date });
  const send = (p: Record<string, unknown>, ok: string) => run(() => rpc("edu_case_session_record", { _sid: s.id, _p: p }), ok, () => { setOpen(false); done(); });
  async function other(status: "missed" | "cancelled") { const reason = await ask.askText({ title: status === "missed" ? "سبب عدم الحضور" : "سبب إلغاء الموعد", required: true }); if (!reason) return; await send({ status, reason, whole_group: status === "cancelled" && !!s.group_id }, "سُجلت نتيجة الموعد"); }
  return (
    <View style={{ gap: 10 }}>
      {ask.node}{node}
      <StaffActions>
        <Button title="تسجيل التنفيذ" disabled={busy || future} onPress={() => setOpen(true)} />
        <Button title="لم يحضر" variant="secondary" disabled={busy || future} onPress={() => void other("missed")} />
        <Button title={s.group_id ? "إلغاء الجلسة الجماعية" : "إلغاء الموعد"} variant="ghost" disabled={busy} onPress={() => void other("cancelled")} />
      </StaffActions>
      {future ? <Note>يُسجل التنفيذ في يوم الموعد أو بعده.</Note> : null}
      <Sheet visible={open} title="تسجيل تنفيذ الجلسة" onClose={() => setOpen(false)}>
        <DateField label="تاريخ التنفيذ" value={v.session_date} max={today} onChange={(x) => setV({ ...v, session_date: x })} />
        <Fld label="ما نُفّذ في الجلسة" max={1000} value={v.activity} onChange={(x) => setV({ ...v, activity: x })} />
        <Fld label="استجابة الطالب (وقائع)" multi max={2000} value={v.achieved} onChange={(x) => setV({ ...v, achieved: x })} />
        <Fld label="ملاحظات الموجّه (سرية)" multi max={4000} value={v.note} onChange={(x) => setV({ ...v, note: x })} />
        <Fld label="الخطوة التالية" max={1000} value={v.next_step} onChange={(x) => setV({ ...v, next_step: x })} />
        <Note>تنفيذ الجلسة لا يعني تحسّن الطالب؛ سجّل التقدم من «المتابعات» بدليل على مؤشر التحقق.</Note>
        <Button title="حفظ التنفيذ" disabled={busy || v.activity.trim().length < 2} onPress={() => void send({ status: "done", ...v }, "سُجلت نتيجة الموعد")} />
      </Sheet>
    </View>
  );
};
const timeOk = (t: string) => t === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const CaseSessions: React.FC<{ r: CaseRow; refresh: () => void }> = ({ r, refresh }) => {
  const ss = (r.sessions ?? []) as unknown as CaseSession[]; const active = ["open", "following"].includes(r.status) && r.can_edit;
  const [v, setV] = useState({ status: "planned", session_date: "", start_time: "", place: "", activity: "", goal_index: "", achieved: "", note: "", next_step: "" });
  const { busy, run, node } = useRunner();
  const issues = sessionIssues({ mode: "individual", caseCount: 1, status: v.status, date: v.session_date, topic: "", activity: v.activity }, schoolDay());
  const goalOpts: Record<string, string> = Object.fromEntries(r.goals.map((g, i) => [String(i), `${i + 1}. ${g.slice(0, 40)}`]));
  const save = () => run(() => rpc("edu_case_session_save", { _p: { ...v, mode: "individual", case_ids: [r.id] } }), v.status === "planned" ? "حُجز الموعد" : "سُجلت الجلسة", () => { setV({ ...v, session_date: "", start_time: "", activity: "", achieved: "", note: "", next_step: "" }); refresh(); });
  return (
    <>
      {node}
      {active ? (
        <FormBox title="إضافة جلسة">
          <Pick label="نوع الإضافة" value={v.status} options={{ planned: "حجز موعد جلسة", done: "تسجيل جلسة منفذة" }} onChange={(x) => setV({ ...v, status: x })} />
          <DateField label="التاريخ" value={v.session_date} {...(v.status === "planned" ? { min: schoolDay() } : { max: schoolDay() })} onChange={(x) => setV({ ...v, session_date: x })} />
          <Fld label="الوقت (اختياري، مثل 09:30)" ltr value={v.start_time} onChange={(x) => setV({ ...v, start_time: x })} max={5} />
          <Fld label="المكان" max={200} value={v.place} onChange={(x) => setV({ ...v, place: x })} placeholder="مكتب التوجيه" />
          <Pick label="الهدف" value={v.goal_index} options={goalOpts} onChange={(x) => setV({ ...v, goal_index: x })} empty="الحالة عامة" />
          <Fld label={v.status === "planned" ? "هدف الجلسة" : "ما نُفّذ في الجلسة"} max={1000} value={v.activity} onChange={(x) => setV({ ...v, activity: x })} />
          {v.status === "done" ? <><Fld label="استجابة الطالب (وقائع)" multi max={2000} value={v.achieved} onChange={(x) => setV({ ...v, achieved: x })} /><Fld label="ملاحظات الموجّه (سرية)" multi max={4000} value={v.note} onChange={(x) => setV({ ...v, note: x })} /><Fld label="الخطوة التالية" multi max={1000} value={v.next_step} onChange={(x) => setV({ ...v, next_step: x })} /></> : null}
          {v.session_date && issues.length ? <Note tone="danger">{issues.join("، ")}</Note> : null}
          {!timeOk(v.start_time) ? <Note tone="danger">اكتب الوقت بصيغة 09:30</Note> : null}
          <Button title={v.status === "planned" ? "حجز الموعد" : "حفظ الجلسة"} disabled={busy || issues.length > 0 || !timeOk(v.start_time)} onPress={() => void save()} />
          <Note>الجلسات الجماعية تُنشأ من تبويب «الجلسات» لأنها تجمع أكثر من حالة.</Note>
        </FormBox>
      ) : <Note>{r.status === "draft" ? "اعتمد الحالة أولًا لتسجيل الجلسات." : r.status === "closed" ? "الحالة مغلقة؛ أعد فتحها لإضافة جلسة." : viewOnly()}</Note>}
      {!ss.length ? <Note>لا توجد جلسات أو مواعيد بعد.</Note> : [...ss].reverse().map((s) => (
        <StaffRow key={s.id} icon={CalendarCheck} tone={s.status === "done" ? "mint" : s.status === "planned" ? "blue" : "muted"} title={s.mode === "group" ? `جلسة جماعية: ${s.topic}` : s.activity}
          lines={[`${SESSION_MODE[s.mode]} · ${ltr(s.session_date)}${s.start_time ? ` · ${ltr(s.start_time.slice(0, 5))}` : ""}${s.place ? ` · ${s.place}` : ""}${s.goal_index !== null ? ` · الهدف ${ltr(s.goal_index + 1)}` : ""} · ${s.actor_name}`, s.mode === "group" ? `النشاط: ${s.activity}` : null, s.status === "done" && s.achieved ? `استجابة الطالب: ${s.achieved}` : null, s.status === "done" && s.note ? `ملاحظات سرية: ${s.note}` : null, s.status === "done" && s.next_step ? `الخطوة التالية: ${s.next_step}` : null, s.reason ? `السبب: ${s.reason}` : null]} chips={[SessionChip(s.status)]}>
          {s.status === "planned" && active ? <RecordSession s={s} done={refresh} /> : null}
        </StaffRow>
      ))}
    </>
  );
};
type Fol = { id: string; goal_index: number | null; progress?: string | null; note: string; actor_name: string; created_at: string };
const CaseFollow: React.FC<{ r: CaseRow; refresh: () => void }> = ({ r, refresh }) => {
  const fs = (r.followups ?? []) as unknown as Fol[]; const active = ["open", "following"].includes(r.status) && r.can_edit;
  const [v, setV] = useState({ goal: r.goals.length ? "0" : "", progress: "in_progress", note: "" });
  const { busy, run, node } = useRunner();
  const issues = followIssues(v); const upcoming = ((r.sessions ?? []) as unknown as CaseSession[]).filter((s) => s.status === "planned");
  const goalOpts: Record<string, string> = Object.fromEntries(r.goals.map((g, i) => [String(i), `${i + 1}. ${g.slice(0, 50)}`]));
  const save = () => run(() => rpc("edu_case_follow", { _id: r.id, _rev: r.rev, _p: { goal_index: v.goal === "" ? null : Number(v.goal), progress: v.goal === "" ? null : v.progress, note: v.note } }), "سُجلت المتابعة", () => { setV({ ...v, note: "" }); refresh(); });
  const indicator = (r.plan as { goal_details?: { indicator?: string }[] } | undefined)?.goal_details?.[Number(v.goal)]?.indicator ?? "—";
  return (
    <>
      {node}
      <FormBox title="تقدّم الأهداف">
        {!r.goals.length ? <Note>لا توجد أهداف.</Note> : r.goals.map((g, i) => { const last = fs.filter((f) => f.goal_index === i).at(-1); return <Row2 key={i} k={`${i + 1}. ${g}`} v={last?.progress ? PROGRESS[last.progress] ?? "" : "لم تُسجل متابعة"} />; })}
        <Note>يُحسب التقدم من آخر متابعة مسجلة لكل هدف، لا من عدد الجلسات.</Note>
      </FormBox>
      <FormBox title="المواعيد القادمة">{!upcoming.length && !r.due_date ? <Note>لا توجد مواعيد.</Note> : <>{r.due_date ? <Note>مراجعة الحالة · {ltr(r.due_date)}</Note> : null}{upcoming.map((s) => <Note key={s.id}>{s.mode === "group" ? `جلسة جماعية: ${s.topic}` : s.activity} · {ltr(s.session_date)}{s.start_time ? ` ${ltr(s.start_time.slice(0, 5))}` : ""}</Note>)}</>}</FormBox>
      {active ? (
        <FormBox title="متابعة جديدة">
          <Pick label="الهدف" value={v.goal} options={goalOpts} onChange={(x) => setV({ ...v, goal: x })} empty="ملاحظة عامة على الحالة" />
          {v.goal !== "" ? <Pick label="مستوى التقدم" value={v.progress} options={PROGRESS} onChange={(x) => setV({ ...v, progress: x })} /> : null}
          <Fld label={v.goal !== "" && v.progress === "achieved" ? "دليل تحقق المؤشر" : "ملاحظة المتابعة"} multi max={4000} value={v.note} onChange={(x) => setV({ ...v, note: x })} placeholder={v.goal !== "" ? `مؤشر التحقق: ${indicator}` : ""} />
          {v.note && issues.length ? <Note tone="danger">{issues.join("، ")}</Note> : null}
          <Button title="حفظ المتابعة" disabled={busy || issues.length > 0} onPress={() => void save()} />
        </FormBox>
      ) : null}
      {!fs.length ? <Note>لا توجد متابعات بعد.</Note> : [...fs].reverse().map((f) => <Note key={f.id}>{f.goal_index !== null ? `الهدف ${f.goal_index + 1}` : "عام"}{f.progress ? ` · ${PROGRESS[f.progress]}` : ""} — {f.note} · {f.actor_name} · {when(f.created_at)}</Note>)}
    </>
  );
};
const CaseShares: React.FC<{ r: CaseRow; refresh: () => void }> = ({ r, refresh }) => {
  const sh = r.shares ?? []; const can = r.can_edit && r.status !== "draft";
  const [v, setV] = useState({ summary: "", recommendations: "", confirm: false });
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const share = () => run(() => rpc("edu_case_share", { _id: r.id, _p: v }), "شوركت الرسالة مع ولي الأمر", () => { setV({ summary: "", recommendations: "", confirm: false }); refresh(); });
  async function withdraw(id: string) { const why = await ask.askText({ title: "سبب سحب الرسالة من ولي الأمر", required: true }); if (!why) return; await run(() => rpc("edu_case_share_withdraw", { _share: id, _reason: why }), "سُحبت الرسالة", refresh); }
  return (
    <>
      {ask.node}{node}
      <SSection title="التواصل مع ولي الأمر" />
      {can ? (
        <FormBox>
          <Note>يرى ولي الأمر هذا النص فقط، ولا يرى الحالة أو التصنيف أو الملاحظات أو المرفقات. اكتب بلغة داعمة غير وصمية.</Note>
          <Fld label="الملخص المشترك" multi max={1500} value={v.summary} onChange={(x) => setV({ ...v, summary: x })} />
          <Fld label="توصيات للأسرة (اختياري)" multi max={1500} value={v.recommendations} onChange={(x) => setV({ ...v, recommendations: x })} />
          <Toggle label="أؤكد أن النص لا يتضمن ملاحظات سرية أو تقارير تخصصية أو معلومات عن طلاب آخرين." value={v.confirm} onChange={(x) => setV({ ...v, confirm: x })} />
          {v.summary && v.summary.trim().length < 20 ? <Note tone="danger">الملخص 20 حرفًا على الأقل.</Note> : null}
          <Button title="مشاركة مع ولي الأمر" disabled={busy || v.summary.trim().length < 20 || !v.confirm} onPress={() => void share()} />
        </FormBox>
      ) : r.status === "draft" ? <Note>اعتمد الحالة قبل التواصل مع ولي الأمر.</Note> : null}
      {!sh.length ? <Note>لم يُشارك شيء مع ولي الأمر.</Note> : sh.map((s) => (
        <StaffRow key={s.id} icon={Send} tone={s.status === "shared" ? "mint" : "muted"} title={s.summary} lines={[s.recommendations ? `التوصيات: ${s.recommendations}` : null, `${s.by} · ${when(s.created_at)} · ${s.reads.length ? `اطّلع: ${s.reads.map((x) => x.name).join("، ")}` : "لم يُطّلع عليه بعد"}`, s.status === "withdrawn" ? `سُحب: ${s.withdraw_reason}` : null]} chips={[{ label: s.status === "shared" ? "مشترك" : "مسحوب", tone: s.status === "shared" ? "mint" : "muted" }]}>
          {s.status === "shared" && r.can_edit ? <Button title="سحب الرسالة" variant="ghost" onPress={() => void withdraw(s.id)} /> : null}
        </StaffRow>
      ))}
    </>
  );
};

/* ───────────── الجلسات (الأجندة الأسبوعية) ───────────── */
type A = { id: string; record_id: string; ref_no: string; person: string; session_date: string; start_time: string | null; place: string; status: string; mode: string; group_id: string | null; topic: string; activity: string };
type AgendaData = { today: string; rows: A[]; unrecorded: A[]; cases: { id: string; ref_no: string; person: string; goals: string[] }[] };
const DAY = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { weekday: "long", day: "numeric", month: "long" });
function groupRows(rows: A[]) { const out: A[][] = []; const seen = new Map<string, A[]>(); for (const r of rows) { if (!r.group_id) { out.push([r]); continue; } const g = seen.get(r.group_id); if (g) g.push(r); else { const n = [r]; seen.set(r.group_id, n); out.push(n); } } return out; }
const Agenda: React.FC<{ school: string; openCase: (id: string) => void }> = ({ school, openCase }) => {
  const [from, setFrom] = useState(schoolDay()); const to = addDaysIso(from, 6);
  const q = useLoad(() => rpc<AgendaData>("edu_guidance_agenda", { _school: school, _from: from, _to: to }), [school, from]);
  const [form, setForm] = useState(false);
  const a = q.data;
  if (q.error || !a) return <StaffList loading={q.loading} error={q.error} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />;
  const refresh = () => q.reload();
  const days = Array.from({ length: 7 }, (_, i) => addDaysIso(from, i));
  const Card = (g: A[]) => {
    const s = g[0]!;
    return (
      <StaffRow key={s.id} icon={s.mode === "group" ? Users : CalendarCheck} tone={s.status === "planned" ? "blue" : s.status === "done" ? "mint" : "muted"} title={s.mode === "group" ? s.topic : s.person} {...(s.mode === "individual" ? { onPress: () => openCase(s.record_id) } : {})}
        lines={[`${SESSION_MODE[s.mode]}${s.start_time ? ` · ${ltr(s.start_time.slice(0, 5))}` : ""}${s.place ? ` · ${s.place}` : ""}${s.mode === "individual" ? ` · ${ltr(s.ref_no)}` : ""} · ${s.activity}`]} chips={s.mode === "individual" ? [SessionChip(s.status)] : []}>
        {s.mode === "group" ? g.map((x) => (
          <View key={x.id} style={{ gap: 8 }}>
            <Note>{x.person} · {ltr(x.ref_no)} · {SESSION_STATUS[x.status] ?? x.status}</Note>
            {x.status === "planned" ? <RecordSession s={x} done={refresh} /> : null}
          </View>
        )) : s.status === "planned" ? <RecordSession s={s} done={refresh} /> : null}
      </StaffRow>
    );
  };
  return (
    <>
      <StaffActions><Button title="الأسبوع السابق" variant="secondary" onPress={() => setFrom(addDaysIso(from, -7))} /><Button title="هذا الأسبوع" variant="secondary" onPress={() => setFrom(schoolDay())} /><Button title="الأسبوع التالي" variant="secondary" onPress={() => setFrom(addDaysIso(from, 7))} /></StaffActions>
      <Note>{ltr(from)} ← {ltr(to)}</Note>
      <Button title="جلسة أو موعد جديد" disabled={!a.cases.length} onPress={() => setForm(true)} />
      {!a.cases.length ? <Note>لا توجد حالات معتمدة مفتوحة؛ الجلسات تُسجل لحالات مفتوحة أو قيد المتابعة.</Note> : null}
      {form ? <NewSession cases={a.cases} done={() => { setForm(false); refresh(); }} cancel={() => setForm(false)} /> : null}
      {a.unrecorded.length ? <><SSection title={`مواعيد مضت دون تسجيل نتيجة (${ltr(a.unrecorded.length)})`} />{groupRows(a.unrecorded).map(Card)}</> : null}
      {!a.rows.length ? <Note>لا توجد جلسات في هذا الأسبوع. احجز موعدًا من «جلسة أو موعد جديد» أو من تبويب «الجلسات» داخل الحالة.</Note> : days.map((d) => { const rows = a.rows.filter((r) => r.session_date === d); if (!rows.length) return null; return <View key={d} style={{ gap: 10 }}><SSection title={`${DAY(d)}${d === a.today ? " · اليوم" : ""}`} />{groupRows(rows).map(Card)}</View>; })}
    </>
  );
};
const NewSession: React.FC<{ cases: AgendaData["cases"]; done: () => void; cancel: () => void }> = ({ cases, done, cancel }) => {
  const [mode, setMode] = useState<"individual" | "group">("individual"); const [ids, setIds] = useState<string[]>([]); const [absent, setAbsent] = useState<string[]>([]); const [q, setQ] = useState("");
  const [v, setV] = useState({ status: "planned", session_date: "", start_time: "", place: "", topic: "", activity: "" });
  const { busy, run, node } = useRunner();
  const issues = sessionIssues({ mode, caseCount: ids.length, status: v.status, date: v.session_date, topic: v.topic, activity: v.activity }, schoolDay());
  const toggle = (id: string) => setIds(mode === "individual" ? [id] : ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const save = () => run(() => rpc("edu_case_session_save", { _p: { ...v, mode, case_ids: ids, per: Object.fromEntries(absent.filter((x) => ids.includes(x)).map((x) => [x, { attended: false }])) } }), v.status === "planned" ? "حُجز الموعد" : "سُجلت الجلسة", done);
  const shown = cases.filter((c) => !q || c.person.includes(q) || c.ref_no.includes(q));
  return (
    <FormBox title="جلسة أو موعد جديد">
      {node}
      <Pick label="نوع الجلسة" value={mode} options={{ individual: "جلسة فردية", group: "جلسة جماعية" }} onChange={(x) => { setMode(x as "individual" | "group"); setIds([]); }} />
      <Pick label="الحالة الزمنية" value={v.status} options={{ planned: "موعد قادم", done: "جلسة منفذة" }} onChange={(x) => setV({ ...v, status: x })} />
      <SSearch value={q} onChange={setQ} placeholder="اسم الطالب أو رقم الحالة" label={mode === "group" ? `المشاركون (${ids.length})` : "الحالة"} />
      {shown.slice(0, 40).map((c) => (
        <StaffRow key={c.id} icon={Users} tone={ids.includes(c.id) ? "mint" : "muted"} title={c.person} lines={[ltr(c.ref_no)]} onPress={() => toggle(c.id)} chips={ids.includes(c.id) ? [{ label: "مختار", tone: "mint" }] : []}>
          {mode === "group" && v.status === "done" && ids.includes(c.id) ? <Toggle label="غائب" value={absent.includes(c.id)} onChange={(x) => setAbsent(x ? [...absent, c.id] : absent.filter((y) => y !== c.id))} /> : null}
        </StaffRow>
      ))}
      {mode === "group" ? <Fld label="موضوع الجلسة الجماعية (يظهر دون تصنيفات)" max={200} value={v.topic} onChange={(x) => setV({ ...v, topic: x })} placeholder="مثال: مهارات تنظيم الوقت" /> : null}
      <DateField label="التاريخ" value={v.session_date} onChange={(x) => setV({ ...v, session_date: x })} />
      <Fld label="الوقت (اختياري، مثل 09:30)" ltr max={5} value={v.start_time} onChange={(x) => setV({ ...v, start_time: x })} />
      <Fld label="المكان" max={200} value={v.place} onChange={(x) => setV({ ...v, place: x })} />
      <Fld label={v.status === "planned" ? "هدف الجلسة" : "ما نُفّذ في الجلسة"} max={1000} value={v.activity} onChange={(x) => setV({ ...v, activity: x })} />
      {(ids.length > 0 || v.session_date) && issues.length ? <Note tone="danger">{issues.join("، ")}</Note> : null}
      {!timeOk(v.start_time) ? <Note tone="danger">اكتب الوقت بصيغة 09:30</Note> : null}
      <StaffActions><Button title={v.status === "planned" ? "حجز الموعد" : "حفظ الجلسة"} disabled={busy || issues.length > 0 || !timeOk(v.start_time)} onPress={() => void save()} /><Button title="إلغاء" variant="secondary" onPress={cancel} /></StaffActions>
      {mode === "group" ? <Note>تُحفظ الجلسة الجماعية سطرًا مستقلًا داخل كل حالة؛ ملاحظات كل طالب تبقى في حالته فقط.</Note> : null}
    </FormBox>
  );
};

/* ───────────── خطط التدخل (من التقرير التشغيلي) ───────────── */
type OpCase = { id: string; ref_no: string; person: string; status: string; category: string; record_date: string; due_date: string | null; overdue: boolean; outcome: string | null; sessions_done: number; sessions_missed: number; last_session: string | null; next_session: string | null; goals_total: number; goals_achieved: number; goals: { goal: string; due: string | null; progress: string | null }[] };
type OpReport = { today: string; cases: OpCase[]; referrals: { id: string; ref_no: string; person: string; status: string; record_date: string; waiting: number }[] };
const InterventionPlans: React.FC<{ school: string; openCase: (id: string) => void }> = ({ school, openCase }) => {
  const t = schoolDay(); const from = schoolYear(t).from;
  const q = useLoad(() => rpc<OpReport>("edu_guidance_report", { _school: school, _from: from, _to: t }), [school]);
  const rows = (q.data?.cases ?? []).filter((c) => c.status !== "closed" && c.status !== "draft" && c.goals_total > 0);
  return (
    <StaffList loading={q.loading} error={q.error} rows={q.data ? rows : null} emptyTitle="لا توجد خطط تدخل جارية. تُعد الخطة داخل الحالة عند اعتمادها وتظهر هنا ما دامت الحالة مفتوحة." onRetry={q.reload} render={(c) => (
      <StaffRow key={c.id} icon={ClipboardList} tone={c.overdue ? "danger" : "mint"} title={c.person} onPress={() => openCase(c.id)}
        lines={[`${ltr(c.ref_no)} · ${CASE_STATUS[c.status]}${c.due_date ? ` · المراجعة ${ltr(c.due_date)}` : ""}${c.next_session ? ` · الجلسة القادمة ${ltr(c.next_session)}` : ""}`, `تحقق ${ltr(c.goals_achieved)} من ${ltr(c.goals_total)} أهداف`, ...c.goals.map((g, i) => `${i + 1}. ${g.goal} · ${g.progress ? PROGRESS[g.progress] : "بلا متابعة"}${g.due ? ` · ${ltr(g.due)}` : ""}`)]}
        chips={c.overdue ? [{ label: "مراجعة متأخرة", tone: "danger" }] : []} />
    )} />
  );
};

/* ───────────── البرامج والخطة السنوية ───────────── */
const MONTH = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { month: "long", year: "numeric" });
const PROG_EVENT: Record<string, string> = { create: "إنشاء", update: "تعديل", start: "بدء", complete: "تسجيل التنفيذ", cancel: "إلغاء", reopen: "إعادة فتح" };
const Programs: React.FC<{ canExport: boolean; school: string; edit: (r?: Program) => void }> = ({ canExport, school, edit }) => {
  const [yr, setYr] = useState(() => schoolYear(schoolDay())); const [st, setSt] = useState("");
  const q = useLoad(() => rpc<{ can_edit: boolean; today: string; rows: Program[] }>("edu_prog_list", { _school: school, _from: yr.from, _to: yr.to }), [school, yr.from]);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk(); const ex = useCareExport();
  const d = q.data;
  if (q.error || !d) return <StaffList loading={q.loading} error={q.error} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />;
  const rows = d.rows.filter((r) => !st || r.status === st);
  const months = [...new Set(rows.map((r) => r.start_date.slice(0, 7)))].sort();
  const shift = (n: number) => { const y = Number(yr.from.slice(0, 4)) + n; setYr({ from: `${y}-09-01`, to: `${y + 1}-08-31` }); };
  async function act(r: Program, action: string) {
    const p: Record<string, unknown> = {};
    if (action === "complete") {
      const oc = await ask.askText({ title: "ما الذي تحقق مقارنة بمؤشر النجاح؟", required: true }); if (!oc) return;
      const n = await ask.askText({ title: "عدد المستفيدين (رقم)", numeric: true, required: true }); if (n === null) return;
      if (!/^\d+$/.test(n.trim())) { await run(() => Promise.reject(new Error("أدخل عدد المستفيدين أرقامًا")), ""); return; }
      p["outcome"] = oc; p["participants"] = Number(n.trim());
    }
    if (action === "cancel" || action === "reopen") { const why = await ask.askText({ title: action === "cancel" ? "سبب الإلغاء" : "سبب إعادة الفتح", required: true }); if (!why) return; p["reason"] = why; }
    await run(() => rpc("edu_prog_act", { _id: r.id, _rev: r.rev, _action: action, _p: p }), "تم التحديث", q.reload);
  }
  return (
    <>
      {ask.node}{node}{ex.node}
      <StaffActions><Button title="العام السابق" variant="secondary" onPress={() => shift(-1)} /><Button title="العام التالي" variant="secondary" onPress={() => shift(1)} /></StaffActions>
      <Note>العام الدراسي {ltr(yr.from.slice(0, 4))}/{ltr(yr.to.slice(0, 4))}</Note>
      <Pick label="حالة البرنامج" value={st} options={PROGRAM_STATUS} onChange={setSt} empty="كل الحالات" />
      {d.can_edit ? <Button title="برنامج جديد" onPress={() => edit()} /> : <Note>{viewOnly()}؛ يُعد الموجّه الطلابي البرامج ويحدّث تنفيذها.</Note>}
      {!rows.length ? <Note>لا توجد برامج في هذا العام.</Note> : months.map((m) => (
        <View key={m} style={{ gap: 10 }}>
          <SSection title={MONTH(m)} />
          {rows.filter((r) => r.start_date.startsWith(m)).map((r) => {
            const open = r.status === "planned" || r.status === "in_progress";
            return (
              <StaffRow key={r.id} icon={ClipboardList} tone={r.status === "done" ? "mint" : r.status === "cancelled" ? "muted" : "blue"} title={r.title}
                lines={[`${PROGRAM_KIND[r.kind]} · ${PROGRAM_DOMAIN[r.domain]} · ${ltr(r.start_date)} ← ${ltr(r.end_date)}${r.target ? ` · ${r.target}` : ""}`, r.objectives, `مؤشر النجاح: ${r.indicator}`, r.status === "done" ? `ما تحقق: ${r.outcome} · المستفيدون: ${ltr(r.participants)}` : null, r.reason ? `${r.status === "cancelled" ? "سبب الإلغاء" : "سبب إعادة الفتح"}: ${r.reason}` : null, r.events.length ? `السجل: ${r.events.map((e) => PROG_EVENT[e.action] ?? e.action).join("، ")}` : null]}
                chips={[{ label: PROGRAM_STATUS[r.status] ?? r.status, tone: r.status === "done" ? "mint" : "blue" }]}>
                {d.can_edit ? (
                  <StaffActions>
                    {open ? <Button title="تعديل" variant="ghost" onPress={() => edit(r)} /> : null}
                    {r.status === "planned" ? <Button title="بدء التنفيذ" variant="secondary" disabled={busy || r.start_date > d.today} onPress={() => void act(r, "start")} /> : null}
                    {open ? <Button title="تسجيل التنفيذ" disabled={busy || r.start_date > d.today} onPress={() => void act(r, "complete")} /> : null}
                    {open ? <Button title="إلغاء" variant="secondary" disabled={busy} onPress={() => void act(r, "cancel")} /> : <Button title="إعادة فتح" variant="secondary" disabled={busy} onPress={() => void act(r, "reopen")} />}
                  </StaffActions>
                ) : null}
              </StaffRow>
            );
          })}
        </View>
      ))}
      {canExport && rows.length ? <Button title="مشاركة الخطة السنوية (نص CSV)" variant="secondary" disabled={busy} onPress={() => void run(async () => {
        await rpc("edu_guidance_export_log", { _school: school, _report: "programs", _rows: rows.length, _filters: { from: yr.from, to: yr.to, format: "csv" } });
        await ex.shareTable("الخطة السنوية للتوجيه الطلابي", [`${yr.from} ← ${yr.to}`, st ? PROGRAM_STATUS[st] ?? "" : "كل الحالات"], ["البرنامج", "النوع", "المجال", "الفئة المستهدفة", "البداية", "النهاية", "الحالة", "مؤشر النجاح", "ما تحقق", "المستفيدون"], rows.map((r) => [r.title, PROGRAM_KIND[r.kind], PROGRAM_DOMAIN[r.domain], r.target, r.start_date, r.end_date, PROGRAM_STATUS[r.status], r.indicator, r.outcome, r.participants]));
      }, "")} /> : null}
      <Note>التصدير هنا نص CSV عبر المشاركة (الويب يصدّر Excel وPDF).</Note>
    </>
  );
};
const blankProg = { kind: "preventive", domain: "behavioral", title: "", target: "", objectives: "", activities: "", indicator: "", start_date: "", end_date: "" };
const ProgramForm: React.FC<{ school: string; row?: Program | undefined; close: () => void }> = ({ school, row, close }) => {
  const [v, setV] = useState(row ? { kind: row.kind, domain: row.domain, title: row.title, target: row.target, objectives: row.objectives, activities: row.activities, indicator: row.indicator, start_date: row.start_date, end_date: row.end_date } : blankProg);
  const { busy, run, node } = useRunner(); const [tried, setTried] = useState(false);
  const issues = programIssues(v);
  async function save() { setTried(true); if (issues.length) return; const ok = await run(() => rpc("edu_prog_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: v }), "حُفظ البرنامج"); if (ok) close(); }
  return (
    <SSubPage title={row ? "تعديل البرنامج" : "برنامج جديد"} subtitle="البرامج والخطة السنوية" onBack={close}>
      {node}
      <FormBox>
        <Fld label="عنوان البرنامج" max={200} value={v.title} onChange={(x) => setV({ ...v, title: x })} />
        <Pick label="النوع" value={v.kind} options={PROGRAM_KIND} onChange={(x) => setV({ ...v, kind: x })} />
        <Pick label="المجال" value={v.domain} options={PROGRAM_DOMAIN} onChange={(x) => setV({ ...v, domain: x })} />
        <DateField label="البداية" value={v.start_date} onChange={(x) => setV({ ...v, start_date: x })} />
        <DateField label="النهاية" value={v.end_date} onChange={(x) => setV({ ...v, end_date: x })} {...(v.start_date ? { min: v.start_date } : {})} />
        <Fld label="الفئة المستهدفة (دون أسماء)" max={500} value={v.target} onChange={(x) => setV({ ...v, target: x })} placeholder="مثال: طلاب الصف الأول المتوسط" />
        <Fld label="الأهداف" multi max={3000} value={v.objectives} onChange={(x) => setV({ ...v, objectives: x })} />
        <Fld label="الأنشطة والإجراءات" multi max={3000} value={v.activities} onChange={(x) => setV({ ...v, activities: x })} />
        <Fld label="مؤشر النجاح" multi max={3000} value={v.indicator} onChange={(x) => setV({ ...v, indicator: x })} placeholder="مثال: انخفاض حالات التأخر الأسبوعية" />
        {tried && issues.length ? <Note tone="danger">{issues.join("، ")}</Note> : null}
        <StaffActions><Button title="حفظ البرنامج" disabled={busy} onPress={() => void save()} /><Button title="إلغاء" variant="secondary" onPress={close} /></StaffActions>
      </FormBox>
    </SSubPage>
  );
};

/* ───────────── التقارير (مشاركة CSV؛ Excel وPDF على الويب) ───────────── */
type Stats = { suppressed: boolean; referrals: number; referrals_by_status: Record<string, number>; cases_opened: number; cases_by_status: Record<string, number>; cases_by_category: Record<string, number>; closed_by_outcome: Record<string, number>; sessions_done: number; sessions_missed: number; group_sessions: number; goals_achieved: number; programs_by_kind: Record<string, number>; programs_by_status: Record<string, number>; participants: number; by_month: { month: string; cases: number; sessions: number }[] };
const Reports: React.FC<{ school: string; counselor: boolean; canExport: boolean; statsExport: boolean }> = ({ school, counselor, canExport, statsExport }) => {
  const [kind, setKind] = useState<"operational" | "statistical">(counselor ? "operational" : "statistical");
  const [range, setRange] = useState(() => ({ from: schoolYear(schoolDay()).from, to: schoolDay() }));
  const days = (Date.parse(range.to) - Date.parse(range.from)) / 86400000; const bad = !range.from || !range.to || days < 0 || days > 366;
  return (
    <>
      {counselor ? <SPillTabs label="نوع التقرير" value={kind} onChange={setKind} items={[{ key: "operational", label: "تقرير تشغيلي" }, { key: "statistical", label: "تقرير إحصائي" }]} /> : null}
      <FormBox><DateField label="من" value={range.from} onChange={(x) => setRange({ ...range, from: x })} /><DateField label="إلى" value={range.to} onChange={(x) => setRange({ ...range, to: x })} /></FormBox>
      <Note>{kind === "operational" ? "التقرير التشغيلي بالأسماء للموجّه فقط، لمتابعة العمل اليومي." : "التقرير الإحصائي أعداد فقط بلا أسماء؛ تُخفى الأعداد الصغيرة عن غير الموجّه."} النطاق سنة على الأكثر. المشاركة نص CSV وتُسجَّل في سجل التصدير (الويب يصدّر Excel وPDF).</Note>
      {bad ? <Note tone="danger">اختر نطاقًا صحيحًا لا يتجاوز سنة.</Note> : kind === "operational" ? <Operational school={school} range={range} canExport={canExport} /> : <Statistical school={school} range={range} canExport={statsExport} />}
      {counselor ? <ExportLog school={school} /> : null}
    </>
  );
};
const Operational: React.FC<{ school: string; range: { from: string; to: string }; canExport: boolean }> = ({ school, range, canExport }) => {
  const { busy, run, node } = useRunner(); const ex = useCareExport();
  const q = useLoad(() => rpc<OpReport>("edu_guidance_report", { _school: school, _from: range.from, _to: range.to }), [school, range.from, range.to]);
  const d = q.data;
  if (q.error || !d) return <StaffList loading={q.loading} error={q.error} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />;
  return (
    <>
      {node}{ex.node}
      {canExport && d.cases.length ? <Button title="مشاركة التقرير التشغيلي (نص CSV)" variant="secondary" disabled={busy} onPress={() => void run(async () => {
        await rpc("edu_guidance_export_log", { _school: school, _report: "operational", _rows: d.cases.length, _filters: { ...range, format: "csv" } });
        await ex.shareTable("التقرير التشغيلي للتوجيه الطلابي", [`${range.from} ← ${range.to}`], ["رقم الحالة", "الطالب", "الحالة", "المجال", "تاريخ الفتح", "موعد المراجعة", "متأخرة", "جلسات منفذة", "غياب عن جلسات", "آخر جلسة", "الموعد القادم", "أهداف تحققت"], d.cases.map((c) => [c.ref_no, c.person, CASE_STATUS[c.status] ?? c.status, EDU_CATEGORIES.case[c.category] ?? c.category, c.record_date, c.due_date, c.overdue ? "نعم" : "لا", c.sessions_done, c.sessions_missed, c.last_session, c.next_session, `${c.goals_achieved} من ${c.goals_total}`]), "سري — للاستخدام المهني داخل المدرسة");
      }, "")} /> : null}
      <SSection title={`الحالات (${ltr(d.cases.length)})`} />
      {!d.cases.length ? <Note>لا توجد حالات في النطاق.</Note> : d.cases.map((c) => (
        <StaffRow key={c.id} icon={ClipboardList} tone={c.overdue ? "danger" : "mint"} title={c.person}
          lines={[`${ltr(c.ref_no)} · ${CASE_STATUS[c.status] ?? c.status} · ${EDU_CATEGORIES.case[c.category] ?? c.category}`, `فُتحت ${ltr(c.record_date)} · المراجعة ${ltr(c.due_date)}`, `جلسات منفذة ${ltr(c.sessions_done)} · غياب ${ltr(c.sessions_missed)} · آخر جلسة ${ltr(c.last_session)} · القادم ${ltr(c.next_session)}`, `أهداف تحققت ${ltr(c.goals_achieved)} من ${ltr(c.goals_total)}`]} chips={c.overdue ? [{ label: "متأخرة", tone: "danger" }] : []} />
      ))}
      <SSection title={`إحالات تنتظر قرارًا (${ltr(d.referrals.length)})`} />
      {!d.referrals.length ? <Note>لا توجد إحالات معلقة.</Note> : d.referrals.map((r) => <Note key={r.id} tone={r.waiting > 7 ? "danger" : "muted"}>{ltr(r.ref_no)} · {r.person} · {REF_STATUS[r.status]} · منذ {ltr(r.waiting)} يوم</Note>)}
    </>
  );
};
const Statistical: React.FC<{ school: string; range: { from: string; to: string }; canExport: boolean }> = ({ school, range, canExport }) => {
  const { busy, run, node } = useRunner(); const ex = useCareExport();
  const q = useLoad(() => rpc<Stats>("edu_guidance_stats", { _school: school, _from: range.from, _to: range.to }), [school, range.from, range.to]);
  const s = q.data;
  if (q.error || !s) return <StaffList loading={q.loading} error={q.error} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />;
  const groups: [string, Record<string, number>, Record<string, string>][] = [["الإحالات حسب المرحلة", s.referrals_by_status, REF_STATUS], ["الحالات حسب الوضع", s.cases_by_status, CASE_STATUS], ["الحالات حسب المجال", s.cases_by_category, EDU_CATEGORIES.case], ["نتائج الحالات المغلقة", s.closed_by_outcome, { ...CASE_OUTCOME, none: "بلا نتيجة" }], ["البرامج حسب النوع", s.programs_by_kind, PROGRAM_KIND], ["البرامج حسب الحالة", s.programs_by_status, PROGRAM_STATUS]];
  const kpis: [string, number][] = [["إحالات مستلمة", s.referrals], ["حالات فُتحت", s.cases_opened], ["جلسات منفذة", s.sessions_done], ["جلسات جماعية", s.group_sessions], ["غياب عن جلسات", s.sessions_missed], ["أهداف تحقق مؤشرها", s.goals_achieved], ["مستفيدو البرامج", s.participants]];
  const exportRows = [...kpis.map(([l, n]) => ["المؤشرات", l, n]), ...groups.flatMap(([g, o, L]) => Object.entries(o).map(([k, n]) => [g, L[k] ?? k, countLabel(n)])), ...s.by_month.map((m) => ["حسب الشهر", m.month, `حالات ${m.cases} · جلسات ${m.sessions}`])];
  return (
    <>
      {node}{ex.node}
      {canExport ? <Button title="مشاركة التقرير الإحصائي (نص CSV)" variant="secondary" disabled={busy} onPress={() => void run(async () => {
        await rpc("edu_guidance_export_log", { _school: school, _report: "statistical", _rows: exportRows.length, _filters: { ...range, format: "csv" } });
        await ex.shareTable("التقرير الإحصائي للتوجيه الطلابي", [`${range.from} ← ${range.to}`], ["القسم", "البند", "العدد"], exportRows, s.suppressed ? "الأعداد الأقل من 3 مخفية لحماية الخصوصية" : undefined);
      }, "")} /> : null}
      <KpiGrid>
        <Kpi icon={Inbox} label="إحالات مستلمة" value={s.referrals} tone="blue" /><Kpi icon={ClipboardList} label="حالات فُتحت" value={s.cases_opened} tone="mint" />
        <Kpi icon={CalendarCheck} label="جلسات منفذة" value={s.sessions_done} tone="mint" hint="فردية وجماعية؛ التنفيذ نشاط لا تحسّن" /><Kpi icon={Users} label="جلسات جماعية" value={s.group_sessions} tone="violet" />
        <Kpi icon={AlertTriangle} label="غياب عن جلسات" value={s.sessions_missed} tone="amber" /><Kpi icon={BarChart3} label="أهداف تحقق مؤشرها" value={s.goals_achieved} tone="mint" hint="بدليل مكتوب على المؤشر" /><Kpi icon={Users} label="مستفيدو البرامج" value={s.participants} tone="blue" />
      </KpiGrid>
      {groups.map(([g, o, L]) => <FormBox key={g} title={g}>{!Object.keys(o).length ? <Note>لا بيانات.</Note> : Object.entries(o).map(([k, n]) => <Row2 key={k} k={L[k] ?? k} v={countLabel(n)} />)}</FormBox>)}
      <FormBox title="حسب الشهر">{s.by_month.map((m) => <Note key={m.month}>{ltr(m.month)} · حالات {ltr(m.cases)} · جلسات {ltr(m.sessions)}</Note>)}</FormBox>
      {s.suppressed ? <Note>«أقل من 3» تعني عددًا صغيرًا أُخفي حتى لا يُستدل منه على طالب بعينه.</Note> : null}
    </>
  );
};
const ExportLog: React.FC<{ school: string }> = ({ school }) => {
  const q = useLoad(() => rpc<{ details: { report?: string; rows?: number; format?: string }; created_at: string; name: string }[]>("edu_access_view", { _school: school, _record: null }), [school]);
  const L: Record<string, string> = { operational: "التشغيلي", statistical: "الإحصائي", programs: "الخطة السنوية" };
  return <FormBox title="سجل التصدير">{q.error ? <Note>تعذر التحميل.</Note> : !(q.data ?? []).length ? <Note>لا توجد عمليات تصدير.</Note> : q.data!.map((l, i) => <Note key={i}>{l.name} · {L[l.details.report ?? ""] ?? l.details.report} · {(l.details.format ?? "").toUpperCase()} · {ltr(l.details.rows)} سجل · {when(l.created_at)}</Note>)}</FormBox>;
};
