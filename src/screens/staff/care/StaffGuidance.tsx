import { tr, flowArrow } from "./model/edu";
import { useTheme } from "../../../theme/ThemeProvider";
import { lz } from "./model/edu";
import { fmtDate } from "../../../i18n";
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
import { addDaysIso, careRpc as rpc, schoolDay, storedFileUrl } from "../../../api/staff-care";
import { EDU_CATEGORIES, EDU_PRIORITY, type EduRecord } from "./model/edu";
import { REF_CONTEXT, REF_EVENT, REF_FREQUENCY, REF_STATUS, refActions, refIssues, type RefPlan } from "./model/guidance";
import { CaseAttach } from "./EvidenceAdd";
import { CASE_OUTCOME, CASE_SOURCE, CASE_STATUS, CASE_TRACK, DOC_TYPE, PROGRAM_DOMAIN, PROGRAM_KIND, PROGRAM_STATUS, PROGRESS, SESSION_MODE, SESSION_STATUS, caseIssues, countLabel, followIssues, programIssues, schoolYear, sessionIssues, type CaseGoal, type CasePlan, type Program } from "./model/guidanceCase";
import { CareTabs, DateField, Fld, FormBox, Kpi, KpiGrid, Note, Pick, Sheet, Sub, Toggle, viewOnly, fmtDateTime, ltr, openLink, useCareExport } from "./careKit";

type Me = { counselor: boolean; can_refer: boolean; can_export: boolean; stats: boolean; stats_export: boolean };
type Tab = "board" | "referrals" | "cases" | "sessions" | "plans" | "programs" | "reports";
const TAB_DEFS: { key: Tab; label: string; who: "counselor" | "refer" | "stats" }[] = lz([
  { key: "board", label: "wp6.149", who: "counselor" }, { key: "referrals", label: "wp6.736", who: "refer" }, { key: "cases", label: "wp6.735", who: "counselor" },
  { key: "sessions", label: "wp6.734", who: "counselor" }, { key: "plans", label: "wp6.146", who: "counselor" }, { key: "programs", label: "wp6.145", who: "stats" }, { key: "reports", label: "wp6.143", who: "stats" },
]);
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
    <SSubPage title={tr("wp6.733")} subtitle={tr("wp6.732")} onBack={onBack} refreshing={me.loading} onRefresh={me.reload}>
      {!school ? <Notice tone="info">{tr("wp6.132")}</Notice> : me.error ? <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={me.reload} render={() => null} /> : !m ? null : !tabs.length ? (
        <Notice tone="info">{tr("wp6.731")}</Notice>
      ) : (
        <>
          <Note>{tr("wp6.730")}</Note>
          {!m.counselor && !m.can_refer ? <Note>{tr("wp6.1444", { p1: viewOnly() })}</Note> : null}
          {tabs.length > 1 ? <CareTabs label={tr("wp6.729")} value={cur ?? tabs[0]!.key} onChange={(k) => { setRefStatus(undefined); setTab(k); }} items={tabs.map((t) => ({ key: t.key, label: t.label }))} /> : null}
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
const REASON: Record<string, string> = lz({ new: "wp6.708", triage: "wp6.728", overdue: "wp6.727", today: "wp6.726", urgent: "wp6.725" });
const Board: React.FC<{ school: string; go: (t: "referrals" | "cases", o?: { status?: string; id?: string }) => void }> = ({ school, go }) => {
  const b = useLoad(() => rpc<BoardData>("edu_guidance_board", { _school: school }), [school]);
  const s = b.data;
  if (b.error || b.loading || !s) return <StaffList loading={b.loading} error={b.error} rows={[]} emptyTitle="" onRetry={b.reload} render={() => null} />;
  return (
    <>
      <KpiGrid>
        <Kpi icon={Inbox} label={tr("wp6.724")} value={s.new_referrals} tone="blue" onPress={() => go("referrals", { status: "sent" })} />
        <Kpi icon={Send} label={tr("wp6.713")} value={s.in_triage} tone="violet" onPress={() => go("referrals", { status: "triage" })} />
        <Kpi icon={AlertTriangle} label={tr("wp6.723")} value={s.needs_info} tone="amber" onPress={() => go("referrals", { status: "needs_info" })} />
        <Kpi icon={ClipboardList} label={tr("wp6.722")} value={s.open_cases} tone="mint" onPress={() => go("cases")} />
        <Kpi icon={CalendarClock} label={tr("wp6.721")} value={s.due_today} tone="blue" onPress={() => go("cases")} />
        <Kpi icon={CalendarClock} label={tr("wp6.720")} value={s.overdue} tone="danger" onPress={() => go("cases")} />
      </KpiGrid>
      <SSection title={tr("wp6.719")} />
      <Note>{tr("wp6.718")}</Note>
      <StaffList loading={false} error={false} rows={s.items} emptyTitle={tr("wp6.717")} onRetry={b.reload} render={(i) => (
        <StaffRow key={i.id} icon={i.kind === "case" ? ClipboardList : Send} tone={i.reason === "overdue" || i.reason === "urgent" ? "danger" : "amber"} title={i.person} onPress={() => go(i.kind === "case" ? "cases" : "referrals", { id: i.id })}
          lines={[`${ltr(i.ref_no)} · ${i.kind === "case" ? (CASE_STATUS[i.status] ?? i.status) : REF_STATUS[i.status]}${i.due_date ? ` · ${tr("wp6.716", { p1: ltr(i.due_date) })}` : ""}${i.priority !== "normal" ? ` · ${EDU_PRIORITY[i.priority]}` : ""}`]} chips={[{ label: REASON[i.reason] ?? i.reason, tone: "amber" }]} />
      )} />
      <Note>{tr("wp6.715")}</Note>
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
  const tabs: [string, string][] = counselor ? [["sent", tr("wp6.714")], ["triage", tr("wp6.713")], ["needs_info", tr("wp6.711")], ["accepted", tr("wp6.637")], ["closed", tr("wp6.710")], ["", tr("wp6.005")]] : [["", tr("wp6.712")], ["draft", tr("wp6.639")], ["needs_info", tr("wp6.711")], ["closed", tr("wp6.710")]];
  const total = list.data?.total ?? 0;
  return (
    <>
      <CareTabs label={tr("wp6.709")} value={status} onChange={(k) => { setStatus(k); setPage(0); }} items={tabs.map(([key, label]) => ({ key, label }))} />
      {canRefer ? <Button title={tr("wp6.708")} onPress={create} /> : null}
      <SSearch value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder={tr("wp6.707")} label={tr("wp6.706")} />
      <StaffList loading={list.loading} error={list.error} rows={list.data?.rows} emptyTitle={q || status ? tr("wp6.705") : counselor ? tr("wp6.704") : tr("wp6.703")} onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={Send} tone={REF_TONE_[r.status] ?? "muted"} title={r.person} onPress={() => open(r.id)}
          lines={[`${ltr(r.ref_no)} · ${ltr(r.record_date)}`, `${EDU_CATEGORIES.referral[r.category] ?? r.category}${counselor && r.priority !== "normal" ? ` · ${tr("wp6.701", { p1: EDU_PRIORITY[r.priority] })}` : ""}${counselor && r.owner_name ? ` · ${tr("wp6.702", { owner_name: r.owner_name })}` : ""}`]}
          chips={[{ label: REF_STATUS[r.status] ?? r.status, tone: REF_TONE_[r.status] ?? "muted" }]} />
      )} />
      {total > 25 ? (
        <StaffActions><Button title={tr("wp6.321")} variant="secondary" disabled={!page} onPress={() => setPage(page - 1)} /><Button title={tr("wp6.700", { p1: ltr(`${page + 1}/${Math.ceil(total / 25)}`) })} variant="secondary" disabled={(page + 1) * 25 >= total} onPress={() => setPage(page + 1)} /></StaffActions>
      ) : null}
    </>
  );
};

type RefDetail = RefRow & { events?: { action: string; created_at: string; actor_name: string; details: Record<string, unknown> }[] };
const ACTION_LABEL: Record<string, string> = lz({ triage: "wp6.699", accept: "wp6.698", needs_info: "wp6.141", open_case: "wp6.635", tips: "wp6.697", close: "wp6.696", reopen: "wp6.053" });
const ReferralView: React.FC<{ id: string; counselor: boolean; onBack: () => void; edit: (r: CaseRow) => void; openCase: (id: string) => void }> = ({ id, counselor, onBack, edit, openCase }) => {
  const d = useLoad(() => rpc<RefDetail>("edu_detail", { _id: id }), [id]);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const [caseCat, setCaseCat] = useState("");
  const r = d.data; const p = (r?.plan ?? {}) as RefPlan;
  async function act(action: string) {
    if (!r) return;
    let payload: Record<string, unknown> = {};
    if (action === "needs_info") { const t = await ask.askText({ title: tr("wp6.695"), required: true }); if (!t) return; payload = { note: t }; }
    if (action === "close") { const t = await ask.askText({ title: tr("wp6.694"), required: true }); if (!t) return; payload = { note: t }; }
    if (action === "reopen") { const t = await ask.askText({ title: tr("wp6.430"), required: true }); if (!t) return; payload = { note: t }; }
    if (action === "tips" || action === "accept") { const t = await ask.askText({ title: action === "accept" ? tr("wp6.693") : tr("wp6.692"), required: action === "tips" }); if (t === null) return; payload = { class_tips: t }; }
    if (action === "open_case") { if (!caseCat) { await run(() => Promise.reject(new Error(tr("wp6.691"))), ""); return; } if (!(await ask.confirm(tr("wp6.690")))) return; payload = { category: caseCat }; }
    let newCase: string | undefined;
    const ok = await run(async () => { const res = await rpc<{ case_id?: string }>("edu_ref_act", { _id: r.id, _rev: r.rev, _action: action, _p: payload }); newCase = res?.case_id; }, tr("wp6.578"), d.reload);
    if (ok && action === "open_case" && newCase) openCase(newCase);
  }
  const actions = r && counselor ? refActions(r.status, !!p.case_id) : [];
  return (
    <SSubPage title={r?.person ?? tr("wp6.689")} subtitle={r ? `${r.ref_no ?? ""} · ${REF_STATUS[r.status] ?? r.status}` : ""} onBack={onBack} refreshing={d.loading} onRefresh={d.reload}>
      {ask.node}{node}
      {d.error || !r ? <StaffList loading={d.loading} error={d.error} rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} /> : r.kind !== "referral" ? <Notice tone="info">{tr("wp6.688")}</Notice> : (
        <>
          {!counselor ? <Note>{tr("wp6.687")}</Note> : null}
          {p.request_note && r.status === "needs_info" ? <Note tone="amber">{tr("wp6.663")} {p.request_note}</Note> : null}
          {p.class_tips ? <Note>{tr("wp6.686")} {p.class_tips}</Note> : null}
          {p.close_reason && r.status === "closed" ? <Note>{tr("wp6.685")} {p.close_reason}</Note> : null}
          <FormBox title={tr("wp6.684")}>
            <Row2 k={tr("wp6.647")} v={EDU_CATEGORIES.referral[r.category] ?? r.category} />
            <Row2 k={tr("wp6.657")} v={ltr(p.observed_on)} /><Row2 k={tr("wp6.656")} v={REF_CONTEXT[p.context ?? ""] ?? "—"} /><Row2 k={tr("wp6.655")} v={REF_FREQUENCY[p.frequency ?? ""] ?? "—"} />
            <Row2 k={tr("wp6.654")} v={r.description || "—"} /><Row2 k={tr("wp6.644")} v={p.prior_support || "—"} />
          </FormBox>
          <SSection title={tr("wp6.683")} />
          <Files evidence={(r as { evidence?: Ev[] }).evidence} />
          {!counselor && ["draft", "sent", "needs_info"].includes(r.status) ? <><Note>{tr("wp6.682")}</Note><CaseAttach id={r.id} docTypes={DOC_TYPE} busy={busy} sessions={[]} run={(fn, ok) => run(fn, ok, d.reload)} /></> : null}
          {r.can_edit ? <Button title={r.status === "needs_info" ? tr("wp6.681") : tr("wp6.574")} onPress={() => edit(r as CaseRow)} /> : null}
          {counselor ? (
            <FormBox title={tr("wp6.680")}>
              <Note>{tr("wp6.679")}</Note>
              {p.case_id ? <Button title={tr("wp6.678")} variant="secondary" onPress={() => openCase(p.case_id!)} /> : null}
              {actions.includes("open_case") ? <><Pick label={tr("wp6.677")} value={caseCat} options={EDU_CATEGORIES.case} onChange={setCaseCat} empty={tr("wp6.676")} /><Button title={tr("wp6.635")} variant="secondary" disabled={busy} onPress={() => void act("open_case")} /></> : null}
              <StaffActions>{actions.filter((a) => a !== "open_case").map((a) => <Button key={a} title={ACTION_LABEL[a] ?? a} variant={a === "accept" ? "primary" : "secondary"} disabled={busy} onPress={() => void act(a)} />)}</StaffActions>
            </FormBox>
          ) : null}
          <SSection title={tr("wp6.675")} />
          {(r.events ?? []).map((e, i) => <Note key={i}>{REF_EVENT[e.action] ?? e.action}{typeof e.details?.["status"] === "string" ? ` ${flowArrow()} ${REF_STATUS[e.details["status"] as string] ?? ""}` : ""} · {e.actor_name} · {when(e.created_at)}</Note>)}
        </>
      )}
    </SSubPage>
  );
};
const Row2: React.FC<{ k: string; v: string }> = ({ k, v }) => { const th = useTheme(); return (
  <View style={{ gap: 2 }}><AppText color={th.s.muted} style={{ fontSize: 12 }}>{k}</AppText><AppText color={th.s.ink} style={{ fontSize: 14, lineHeight: 22 }}>{v}</AppText></View>
); };

/* ───────────── المرفقات (عرض وفتح برابط مؤقت) ───────────── */
type Ev = { id: string; title: string; note?: string; doc_type?: string; actor_name: string; created_at: string; files: { id: string; path: string; name: string }[] };
const Files: React.FC<{ evidence?: Ev[] | undefined }> = ({ evidence }) => {
  const { run, node } = useRunner();
  const open = (path: string, name: string) => void run(async () => { const url = await storedFileUrl(path, name); if (!url) throw new Error(tr("wp6.674")); openLink(url); }, "");
  const ev = [...(evidence ?? [])].reverse();
  if (!ev.length) return <Note>{tr("wp6.673")}</Note>;
  return (
    <>
      {node}
      {ev.map((e) => (
        <StaffRow key={e.id} icon={FileText} tone="blue" title={e.title} lines={[`${e.doc_type ? `${DOC_TYPE[e.doc_type] ?? ""} · ` : ""}${e.actor_name} · ${when(e.created_at)}`, e.note]}>
          <StaffActions>{e.files.map((f, i) => <Button key={f.id} title={e.files.length > 1 ? tr("wp6.672", { p1: ltr(i + 1) }) : tr("wp6.671")} variant="secondary" onPress={() => open(f.path, f.name)} />)}</StaffActions>
        </StaffRow>
      ))}
      <Note>{tr("wp6.670")} </Note>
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
    const ok = await run(async () => { id = await rpc<string>("edu_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: { kind: "referral", status, student_id: student.id, teacher_id: null, course_id: null, category, area: row?.area || "teacher", title: tr("wp6.669", { p1: EDU_CATEGORIES.referral[category] ?? tr("wp6.301") }), description, record_date: row?.record_date ?? schoolDay(), goals: [], plan } }); }, status === "sent" ? tr("wp6.668") : tr("wp6.343"));
    if (ok) close(id);
  }
  const STEPS = [tr("wp6.348"), tr("wp6.667"), tr("wp6.644"), tr("wp6.666")];
  return (
    <SSubPage title={row ? tr("wp6.665") : tr("wp6.664")} subtitle={`${STEPS[step]} · ${ltr(`${step + 1}/${4}`)}`} onBack={() => close()}>
      {node}
      {(row?.plan as RefPlan | undefined)?.request_note ? <Note tone="amber">{tr("wp6.663")} {(row!.plan as RefPlan).request_note}</Note> : null}
      {step === 0 ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder={tr("wp6.338")} label={tr("wp6.298")} />
          <Note>{tr("wp6.662")}</Note>
          <StaffList loading={pool.loading} error={pool.error} rows={pool.data} emptyTitle={q ? tr("wp6.661") : tr("wp6.660")} onRetry={pool.reload} render={(s) => (
            <StaffRow key={s.id} icon={Users} tone={student?.id === s.id ? "mint" : "muted"} title={s.name} onPress={() => setStudent(s)} lines={[[s.stage, s.grade, s.section && tr("wp6.099", { section: s.section })].filter(Boolean).join(" · ") || tr("wp6.336"), s.csmart ? `C-Smart ${ltr(s.csmart)}` : null]} chips={student?.id === s.id ? [{ label: tr("wp6.335"), tone: "mint" }] : []} />
          )} />
        </>
      ) : null}
      {step === 1 ? (
        <FormBox>
          <Note tone="danger">{tr("wp6.659")}</Note>
          <Pick label={tr("wp6.658")} value={category} options={EDU_CATEGORIES.referral} onChange={setCategory} />
          <DateField label={tr("wp6.657")} value={plan.observed_on ?? ""} max={schoolDay()} onChange={(v) => setPlan({ ...plan, observed_on: v })} />
          <Pick label={tr("wp6.656")} value={plan.context ?? ""} options={REF_CONTEXT} onChange={(v) => setPlan({ ...plan, context: v })} />
          <Pick label={tr("wp6.655")} value={plan.frequency ?? ""} options={REF_FREQUENCY} onChange={(v) => setPlan({ ...plan, frequency: v })} />
          <Fld label={tr("wp6.654")} multi max={4000} value={description} onChange={setDescription} placeholder={tr("wp6.653")} hint={tr("wp6.652")} />
        </FormBox>
      ) : null}
      {step === 2 ? <FormBox><Fld label={tr("wp6.651")} multi max={3000} value={plan.prior_support ?? ""} onChange={(v) => setPlan({ ...plan, prior_support: v })} placeholder={tr("wp6.650")} hint={tr("wp6.649")} /></FormBox> : null}
      {step === 3 ? (
        <FormBox title={tr("wp6.648")}>
          <Row2 k={tr("wp6.348")} v={`${student?.name ?? "—"}${student?.csmart ? ` · C-Smart ${ltr(student.csmart)}` : ""}`} /><Row2 k={tr("wp6.647")} v={EDU_CATEGORIES.referral[category] ?? "—"} />
          <Row2 k={tr("wp6.646")} v={`${ltr(plan.observed_on)} · ${REF_CONTEXT[plan.context ?? ""]} · ${REF_FREQUENCY[plan.frequency ?? ""]}`} />
          <Row2 k={tr("wp6.645")} v={description || "—"} /><Row2 k={tr("wp6.644")} v={plan.prior_support || "—"} />
          {issues.length ? <Note tone="danger">{tr("wp6.643")} {issues.join(tr("wp6.019"))}</Note> : null}
          <Note>{tr("wp6.642")}</Note>
        </FormBox>
      ) : null}
      <StaffActions>
        {step > (row ? 1 : 0) ? <Button title={tr("wp6.321")} variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < 3 ? <Button title={tr("wp6.320")} disabled={step === 0 ? !student : step === 1 ? !category : false} onPress={() => setStep(step + 1)} /> : <Button title={tr("wp6.641")} disabled={busy || issues.length > 0 || !category} onPress={() => void save("sent")} />}
        {student && category && (!row || row.status === "draft") ? <Button title={tr("wp6.597")} variant="secondary" disabled={busy} onPress={() => void save("draft")} /> : null}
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
      <CareTabs label={tr("wp6.640")} value={status} onChange={setStatus} items={[["", tr("wp6.005")], ["draft", tr("wp6.639")], ["open", tr("wp6.638")], ["following", tr("wp6.637")], ["closed", tr("wp6.636")]].map(([key, label]) => ({ key: key!, label: label! }))} />
      {list.data?.can_create ? <Button title={tr("wp6.635")} onPress={create} /> : null}
      <SSearch value={q} onChange={setQ} placeholder={tr("wp6.634")} label={tr("wp6.633")} />
      <StaffList loading={list.loading} error={list.error} rows={list.data?.rows} emptyTitle={tr("wp6.632")} onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={Lock} tone={CASE_TONE[r.status] ?? "muted"} title={r.person} onPress={() => open(r.id)} lines={[`${ltr(r.ref_no)} · ${ltr(r.record_date)}${r.due_date ? ` · ${tr("wp6.448", { p1: ltr(r.due_date) })}` : ""}`]} chips={[{ label: CASE_STATUS[r.status] ?? r.status, tone: CASE_TONE[r.status] ?? "muted" }]} />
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
  const payload = (status: string) => ({ kind: "case", status, student_id: student?.id, teacher_id: null, course_id: null, category: v.category, title: row?.title ?? tr("wp6.631"), description: v.description, priority: v.priority, due_date: v.due_date || null, record_date: row?.record_date ?? schoolDay(), goals: cleanGoals, area: row?.area ?? "individual", plan: { ...plan, goal_details: goals.map((g, i) => ({ g, d: det[i] ?? blankGoal() })).filter((x) => x.g.trim()).map((x) => x.d) } });
  const target = row && row.status !== "draft" ? row.status : "open";
  const issues = caseIssues({ description: v.description, goals: cleanGoals, plan: payload(target).plan }, target, row?.status);
  useEffect(() => { const sub = BackHandler.addEventListener("hardwareBackPress", () => { if (step > (row ? 1 : 0)) { setStep(step - 1); return true; } close(); return true; }); return () => sub.remove(); }, [step, row, close]);
  async function save(status: string) { let id: string | undefined; const ok = await run(async () => { id = await rpc<string>("edu_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: payload(status) }); }, status === "draft" ? tr("wp6.343") : tr("wp6.630")); if (ok) close(id); }
  const STEPS = [tr("wp6.629"), tr("wp6.564"), tr("wp6.628"), tr("wp6.561"), tr("wp6.627")];
  const area = (k: "facts" | "statements" | "assessment" | "strengths" | "supports", label: string, hint: string) => <Fld label={label} multi max={4000} placeholder={hint} value={(plan[k] as string) ?? ""} onChange={(t) => P({ [k]: t })} />;
  return (
    <SSubPage title={row ? tr("wp6.626", { p1: row.ref_no ?? tr("wp6.006") }) : tr("wp6.625")} subtitle={`${STEPS[step]} · ${ltr(`${step + 1}/${5}`)}`} onBack={() => close()}>
      {node}
      <Note>{tr("wp6.624")}</Note>
      {step === 0 ? (
        <>
          {row ? <Note>{row.person}</Note> : (
            <>
              <SSearch value={q} onChange={setQ} placeholder={tr("wp6.102")} label={tr("wp6.298")} />
              <StaffList loading={pool.loading} error={pool.error} rows={pool.data} emptyTitle={tr("wp6.623")} onRetry={pool.reload} render={(s) => (
                <StaffRow key={s.id} icon={Users} tone={student?.id === s.id ? "mint" : "muted"} title={s.name} onPress={() => setStudent(s)} lines={[[s.grade, s.section && tr("wp6.099", { section: s.section }), s.csmart && `C-Smart ${ltr(s.csmart)}`].filter(Boolean).join(" · ")]} chips={student?.id === s.id ? [{ label: tr("wp6.335"), tone: "mint" }] : []} />
              )} />
            </>
          )}
          <FormBox>
            <Pick label={tr("wp6.622")} value={plan.source ?? ""} options={CASE_SOURCE} onChange={(x) => { if (!(plan.source === "referral" && plan.referral_id)) P({ source: x }); }} />
            <Pick label={tr("wp6.621")} value={v.priority} options={EDU_PRIORITY} onChange={(x) => setV({ ...v, priority: x })} />
            <DateField label={tr("wp6.401")} value={v.due_date} onChange={(x) => setV({ ...v, due_date: x })} />
          </FormBox>
        </>
      ) : null}
      {step === 1 ? (
        <FormBox>
          <Pick label={tr("wp6.620")} value={v.category} options={EDU_CATEGORIES.case} onChange={(x) => setV({ ...v, category: x })} />
          <Note>{tr("wp6.619")}</Note>
          <Fld label={tr("wp6.564")} multi max={6000} value={v.description} onChange={(x) => setV({ ...v, description: x })} placeholder={tr("wp6.618")} />
        </FormBox>
      ) : null}
      {step === 2 ? (
        <FormBox>
          {area("facts", tr("wp6.563"), tr("wp6.617"))}
          {area("statements", tr("wp6.562"), tr("wp6.616"))}
          <Sub>{tr("wp6.615")}</Sub>
          {(plan.reports ?? []).map((r, i) => {
            const set = (patch: Partial<typeof r>) => P({ reports: (plan.reports ?? []).map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <FormBox key={i}>
                <Fld label={tr("wp6.614")} value={r.source} onChange={(x) => set({ source: x })} /><DateField label={tr("wp6.613")} value={r.date} onChange={(x) => set({ date: x })} /><Fld label={tr("wp6.612")} multi value={r.recommendations} onChange={(x) => set({ recommendations: x })} />
                <Button title={tr("wp6.611")} variant="ghost" onPress={() => P({ reports: (plan.reports ?? []).filter((_, j) => j !== i) })} />
              </FormBox>
            );
          })}
          <Button title={tr("wp6.610")} variant="secondary" onPress={() => P({ reports: [...(plan.reports ?? []), { source: "", date: "", recommendations: "" }] })} />
          <Note>{tr("wp6.609")}</Note>
        </FormBox>
      ) : null}
      {step === 3 ? (
        <FormBox>
          {area("assessment", tr("wp6.608"), tr("wp6.607"))}
          {area("strengths", tr("wp6.091"), tr("wp6.606"))}
          {area("supports", tr("wp6.560"), tr("wp6.605"))}
          <Pick label={tr("wp6.569")} value={plan.track ?? "school"} options={CASE_TRACK} onChange={(x) => P({ track: x })} />
        </FormBox>
      ) : null}
      {step === 4 ? (
        <>
          {goals.map((g, i) => {
            const d = det[i] ?? blankGoal();
            const setD = (patch: Partial<CaseGoal>) => { const n = [...det]; while (n.length <= i) n.push(blankGoal()); n[i] = { ...d, ...patch }; P({ goal_details: n }); };
            return (
              <FormBox key={i} title={tr("wp6.293", { p1: ltr(i + 1) })}>
                <Fld label={tr("wp6.505")} value={g} onChange={(x) => !locked && setGoals(goals.map((y, j) => (j === i ? x : y)))} placeholder={tr("wp6.604")} />
                <Fld label={tr("wp6.603")} value={d.actions} onChange={(x) => !locked && setD({ actions: x })} /><Fld label={tr("wp6.007")} value={d.owner} onChange={(x) => !locked && setD({ owner: x })} />
                <DateField label={tr("wp6.289")} value={d.due} onChange={(x) => !locked && setD({ due: x })} /><Fld label={tr("wp6.602")} value={d.indicator} onChange={(x) => !locked && setD({ indicator: x })} />
                {!locked && goals.length > 1 ? <Button title={tr("wp6.288")} variant="ghost" onPress={() => { setGoals(goals.filter((_, j) => j !== i)); P({ goal_details: det.filter((_, j) => j !== i) }); }} /> : null}
              </FormBox>
            );
          })}
          {locked ? <Note>{tr("wp6.601")}</Note> : <Button title={tr("wp6.287")} variant="secondary" onPress={() => setGoals([...goals, ""])} />}
          {issues.length ? <Note tone="danger">{tr("wp6.600")} {issues.join(tr("wp6.019"))}</Note> : null}
        </>
      ) : null}
      <StaffActions>
        {step > (row ? 1 : 0) ? <Button title={tr("wp6.321")} variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < 4 ? <Button title={tr("wp6.320")} disabled={!student} onPress={() => setStep(step + 1)} /> : <Button title={row && row.status !== "draft" ? tr("wp6.599") : tr("wp6.598")} disabled={busy || issues.length > 0 || !v.category} onPress={() => void save(target)} />}
        {student && v.category && (!row || row.status === "draft") ? <Button title={tr("wp6.597")} variant="secondary" disabled={busy} onPress={() => void save("draft")} /> : null}
      </StaffActions>
    </SSubPage>
  );
};

const CASE_TABS: string[] = lz(["wp6.570", "wp6.565", "wp6.558", "wp6.555", "wp6.082", "wp6.553", "wp6.554", "wp6.552"]);
const EV: Record<string, string> = lz({ create: "wp6.444", update: "wp6.026", status: "wp6.588", session_planned: "wp6.530", session_done: "wp6.529", session_missed: "wp6.587", session_cancelled: "wp6.586", case_follow: "wp6.585", attach: "wp6.584", share_summary: "wp6.583", share_withdraw: "wp6.582" });
const CasePage: React.FC<{ id: string; onBack: () => void; edit: (r: CaseRow) => void }> = ({ id, onBack, edit }) => {
  const CASE_TAB_SHORT: Record<string, string> = lz({ [tr("wp6.570")]: "wp6.596", [tr("wp6.565")]: "wp6.595", [tr("wp6.558")]: "wp6.594", [tr("wp6.555")]: "wp6.593", [tr("wp6.082")]: "wp6.592", [tr("wp6.553")]: "wp6.591", [tr("wp6.554")]: "wp6.590", [tr("wp6.552")]: "wp6.589" });
  const d = useLoad(() => rpc<CaseRow & { evidence?: Ev[] }>("edu_detail", { _id: id }), [id]);
  const [tab, setTab] = useState<(typeof CASE_TABS)[number]>(tr("wp6.570"));
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const r = d.data; const p = (r?.plan ?? {}) as unknown as CasePlan;
  async function setStatus(status: string) {
    if (!r) return;
    let plan: CasePlan = { ...p };
    if (status === "closed") {
      const oc = await ask.askText({ title: tr("wp6.581", { p1: Object.values(CASE_OUTCOME).map((l, i) => `${i + 1}) ${l}`).join(tr("wp6.019")) }), required: true, numeric: true }); if (!oc) return;
      const key = Object.keys(CASE_OUTCOME)[Number(oc.trim()) - 1]; if (!key) { await run(() => Promise.reject(new Error(tr("wp6.580"))), ""); return; }
      const why = await ask.askText({ title: tr("wp6.566"), required: true }); if (!why) return; plan = { ...plan, outcome: key, close_reason: why };
    }
    if (r.status === "closed") { const why = await ask.askText({ title: tr("wp6.579"), required: true }); if (!why) return; plan = { ...plan, reopen_reason: why }; }
    await run(() => rpc("edu_save", { _school: r.school_id, _id: r.id, _rev: r.rev, _p: { kind: "case", status, student_id: r.student_id, teacher_id: null, course_id: null, category: r.category, title: r.title, description: r.description, priority: r.priority, due_date: r.due_date, record_date: r.record_date, goals: r.goals, area: r.area, actions: r.actions, plan } }), tr("wp6.578"), d.reload);
  }
  const F = (l: string, v?: string | undefined) => <Row2 key={l} k={l} v={v || "—"} />;
  return (
    <SSubPage title={r?.person ?? tr("wp6.006")} subtitle={r ? `${r.ref_no ?? ""} · ${CASE_STATUS[r.status] ?? r.status}` : ""} onBack={onBack} refreshing={d.loading} onRefresh={d.reload}>
      {ask.node}{node}
      {d.error || !r ? <StaffList loading={d.loading} error={d.error} rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} /> : r.kind !== "case" ? <Notice tone="info">{tr("wp6.577")}</Notice> : (
        <>
          <Note>{tr("wp6.576", { record_date: r.record_date, p2: r.owner_name ?? "—", p3: CASE_SOURCE[p.source ?? ""] ?? "", p4: r.priority !== "normal" ? ` · ${tr("wp6.701", { p1: EDU_PRIORITY[r.priority] })}` : "", p5: r.due_date ? ` · ${tr("wp6.737", { due_date: r.due_date })}` : "" })}</Note>
          <Note>{tr("wp6.575")}</Note>
          {r.can_edit ? (
            <StaffActions>
              <Button title={r.status === "draft" ? tr("wp6.574") : tr("wp6.026")} onPress={() => edit(r)} />
              {r.status === "open" ? <Button title={tr("wp6.573")} variant="secondary" disabled={busy} onPress={() => void setStatus("following")} /> : null}
              {["open", "following"].includes(r.status) ? <Button title={tr("wp6.572")} variant="secondary" disabled={busy} onPress={() => void setStatus("closed")} /> : null}
              {r.status === "closed" ? <Button title={tr("wp6.053")} variant="secondary" disabled={busy} onPress={() => void setStatus("following")} /> : null}
            </StaffActions>
          ) : null}
          <CareTabs label={tr("wp6.571")} value={tab} onChange={setTab} items={CASE_TABS.map((t) => ({ key: t, label: CASE_TAB_SHORT[t] }))} />
          {tab === tr("wp6.570") ? <FormBox>{F(tr("wp6.008"), EDU_CATEGORIES.case[r.category])}{F(tr("wp6.569"), CASE_TRACK[p.track ?? ""])}{F(tr("wp6.088"), tr("wp6.568", { length: r.goals.length }))}{F(tr("wp6.567"), CASE_OUTCOME[p.outcome ?? ""])}{r.status === "closed" ? F(tr("wp6.566"), p.close_reason) : null}</FormBox> : null}
          {tab === tr("wp6.565") ? (
            <FormBox>{F(tr("wp6.564"), r.description)}{F(tr("wp6.563"), p.facts)}{F(tr("wp6.562"), p.statements)}{F(tr("wp6.561"), p.assessment)}{F(tr("wp6.091"), p.strengths)}{F(tr("wp6.560"), p.supports)}
              <Sub>{tr("wp6.559")}</Sub>{(p.reports ?? []).length ? (p.reports ?? []).map((x, i) => <Note key={i}>{x.source} · {ltr(x.date)}{x.recommendations ? ` — ${x.recommendations}` : ""}</Note>) : <Note>—</Note>}</FormBox>
          ) : null}
          {tab === tr("wp6.558") ? (r.goals.length ? r.goals.map((g, i) => { const x = p.goal_details?.[i]; return <FormBox key={i} title={`${i + 1}. ${g}`}><Note>{tr("wp6.1445", { p1: tr("wp6.557"), p2: x?.actions || "—", p3: x?.owner || "—", p4: ltr(x?.due), p5: x?.indicator || "—" })}</Note></FormBox>; }) : <Note>{tr("wp6.556")}</Note>) : null}
          {tab === tr("wp6.555") ? <CaseSessions r={r} refresh={d.reload} /> : null}
          {tab === tr("wp6.082") ? <CaseFollow r={r} refresh={d.reload} /> : null}
          {tab === tr("wp6.554") ? <><Files evidence={r.evidence} />{r.can_edit && r.status !== "closed" ? <CaseAttach id={r.id} docTypes={DOC_TYPE} busy={false} sessions={((r.sessions ?? []) as unknown as CaseSession[]).filter((x) => x.status === "done").map((x) => ({ id: x.id, label: x.session_date }))} run={(fn, ok) => run(fn, ok, d.reload)} /> : null}</> : null}
          {tab === tr("wp6.553") ? <><LinkedReferral id={p.referral_id} /><CaseShares r={r} refresh={d.reload} /></> : null}
          {tab === tr("wp6.552") ? <>{(r.events ?? []).map((e, i) => <Note key={i}>{EV[e.action] ?? e.action}{typeof (e as { details?: Record<string, unknown> }).details?.["status"] === "string" ? ` ${flowArrow()} ${CASE_STATUS[(e as { details: Record<string, string> }).details["status"]!] ?? ""}` : ""} · {e.actor_name} · {when(e.created_at)}</Note>)}<AccessLog school={r.school_id} id={r.id} /></> : null}
        </>
      )}
    </SSubPage>
  );
};
const LinkedReferral: React.FC<{ id?: string | undefined }> = ({ id }) => {
  const q = useLoad(() => (id ? rpc<RefRow & { evidence?: Ev[] }>("edu_detail", { _id: id }) : Promise.resolve(null)), [id]);
  return (
    <FormBox title={tr("wp6.551")}>
      {!id ? <Note>{tr("wp6.550")}</Note> : q.loading ? <Note>{tr("wp6.549")}</Note> : q.error || !q.data ? <Note>{tr("wp6.548")}</Note> : <><Note>{tr("wp6.1446", { p1: q.data.ref_no ?? "", p2: q.data.owner_name ?? tr("wp6.547"), p3: q.data.record_date })}</Note><Files evidence={q.data.evidence} /></>}
    </FormBox>
  );
};
const AccessLog: React.FC<{ school: string; id: string }> = ({ school, id }) => {
  const q = useLoad(() => rpc<{ created_at: string; name: string }[]>("edu_access_view", { _school: school, _record: id }), [school, id]);
  return <FormBox title={tr("wp6.546")}><Note>{tr("wp6.545")}</Note>{q.error ? <Note>{tr("wp6.354")}</Note> : !(q.data ?? []).length ? <Note>{tr("wp6.544")}</Note> : q.data!.map((l, i) => <Note key={i}>{l.name} · {when(l.created_at)}</Note>)}</FormBox>;
};

/* ───────────── جلسات الحالة والمتابعات والتواصل ───────────── */
const SessionChip = (s: string): { label: string; tone: StaffTone } => ({ label: SESSION_STATUS[s] ?? s, tone: s === "planned" ? "blue" : s === "done" ? "mint" : "muted" });
const RecordSession: React.FC<{ s: { id: string; activity: string; session_date: string; group_id: string | null }; done: () => void }> = ({ s, done }) => {
  const [open, setOpen] = useState(false);
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const today = schoolDay(); const future = s.session_date > today;
  const [v, setV] = useState({ activity: s.activity, achieved: "", note: "", next_step: "", session_date: future ? today : s.session_date });
  const send = (p: Record<string, unknown>, ok: string) => run(() => rpc("edu_case_session_record", { _sid: s.id, _p: p }), ok, () => { setOpen(false); done(); });
  async function other(status: "missed" | "cancelled") { const reason = await ask.askText({ title: status === "missed" ? tr("wp6.543") : tr("wp6.542"), required: true }); if (!reason) return; await send({ status, reason, whole_group: status === "cancelled" && !!s.group_id }, tr("wp6.533")); }
  return (
    <View style={{ gap: 10 }}>
      {ask.node}{node}
      <StaffActions>
        <Button title={tr("wp6.427")} disabled={busy || future} onPress={() => setOpen(true)} />
        <Button title={tr("wp6.541")} variant="secondary" disabled={busy || future} onPress={() => void other("missed")} />
        <Button title={s.group_id ? tr("wp6.540") : tr("wp6.539")} variant="ghost" disabled={busy} onPress={() => void other("cancelled")} />
      </StaffActions>
      {future ? <Note>{tr("wp6.538")}</Note> : null}
      <Sheet visible={open} title={tr("wp6.537")} onClose={() => setOpen(false)}>
        <DateField label={tr("wp6.536")} value={v.session_date} max={today} onChange={(x) => setV({ ...v, session_date: x })} />
        <Fld label={tr("wp6.455")} max={1000} value={v.activity} onChange={(x) => setV({ ...v, activity: x })} />
        <Fld label={tr("wp6.526")} multi max={2000} value={v.achieved} onChange={(x) => setV({ ...v, achieved: x })} />
        <Fld label={tr("wp6.525")} multi max={4000} value={v.note} onChange={(x) => setV({ ...v, note: x })} />
        <Fld label={tr("wp6.524")} max={1000} value={v.next_step} onChange={(x) => setV({ ...v, next_step: x })} />
        <Note>{tr("wp6.535")}</Note>
        <Button title={tr("wp6.534")} disabled={busy || v.activity.trim().length < 2} onPress={() => void send({ status: "done", ...v }, tr("wp6.533"))} />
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
  const save = () => run(() => rpc("edu_case_session_save", { _p: { ...v, mode: "individual", case_ids: [r.id] } }), v.status === "planned" ? tr("wp6.472") : tr("wp6.471"), () => { setV({ ...v, session_date: "", start_time: "", activity: "", achieved: "", note: "", next_step: "" }); refresh(); });
  return (
    <>
      {node}
      {active ? (
        <FormBox title={tr("wp6.532")}>
          <Pick label={tr("wp6.531")} value={v.status} options={{ planned: tr("wp6.530"), done: tr("wp6.529") }} onChange={(x) => setV({ ...v, status: x })} />
          <DateField label={tr("wp6.033")} value={v.session_date} {...(v.status === "planned" ? { min: schoolDay() } : { max: schoolDay() })} onChange={(x) => setV({ ...v, session_date: x })} />
          <Fld label={tr("wp6.458")} ltr value={v.start_time} onChange={(x) => setV({ ...v, start_time: x })} max={5} />
          <Fld label={tr("wp6.457")} max={200} value={v.place} onChange={(x) => setV({ ...v, place: x })} placeholder={tr("wp6.528")} />
          <Pick label={tr("wp6.505")} value={v.goal_index} options={goalOpts} onChange={(x) => setV({ ...v, goal_index: x })} empty={tr("wp6.527")} />
          <Fld label={v.status === "planned" ? tr("wp6.456") : tr("wp6.455")} max={1000} value={v.activity} onChange={(x) => setV({ ...v, activity: x })} />
          {v.status === "done" ? <><Fld label={tr("wp6.526")} multi max={2000} value={v.achieved} onChange={(x) => setV({ ...v, achieved: x })} /><Fld label={tr("wp6.525")} multi max={4000} value={v.note} onChange={(x) => setV({ ...v, note: x })} /><Fld label={tr("wp6.524")} multi max={1000} value={v.next_step} onChange={(x) => setV({ ...v, next_step: x })} /></> : null}
          {v.session_date && issues.length ? <Note tone="danger">{issues.join(tr("wp6.019"))}</Note> : null}
          {!timeOk(v.start_time) ? <Note tone="danger">{tr("wp6.454")}</Note> : null}
          <Button title={v.status === "planned" ? tr("wp6.453") : tr("wp6.452")} disabled={busy || issues.length > 0 || !timeOk(v.start_time)} onPress={() => void save()} />
          <Note>{tr("wp6.523")}</Note>
        </FormBox>
      ) : <Note>{r.status === "draft" ? tr("wp6.522") : r.status === "closed" ? tr("wp6.521") : viewOnly()}</Note>}
      {!ss.length ? <Note>{tr("wp6.520")}</Note> : [...ss].reverse().map((s) => (
        <StaffRow key={s.id} icon={CalendarCheck} tone={s.status === "done" ? "mint" : s.status === "planned" ? "blue" : "muted"} title={s.mode === "group" ? tr("wp6.507", { topic: s.topic }) : s.activity}
          lines={[`${SESSION_MODE[s.mode]} · ${ltr(s.session_date)}${s.start_time ? ` · ${ltr(s.start_time.slice(0, 5))}` : ""}${s.place ? ` · ${s.place}` : ""}${s.goal_index !== null ? ` · ${tr("wp6.293", { p1: ltr(s.goal_index + 1) })}` : ""} · ${s.actor_name}`, s.mode === "group" ? tr("wp6.519", { activity: s.activity }) : null, s.status === "done" && s.achieved ? tr("wp6.518", { achieved: s.achieved }) : null, s.status === "done" && s.note ? tr("wp6.517", { note: s.note }) : null, s.status === "done" && s.next_step ? tr("wp6.516", { next_step: s.next_step }) : null, s.reason ? tr("wp6.515", { reason: s.reason }) : null]} chips={[SessionChip(s.status)]}>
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
  const save = () => run(() => rpc("edu_case_follow", { _id: r.id, _rev: r.rev, _p: { goal_index: v.goal === "" ? null : Number(v.goal), progress: v.goal === "" ? null : v.progress, note: v.note } }), tr("wp6.514"), () => { setV({ ...v, note: "" }); refresh(); });
  const indicator = (r.plan as { goal_details?: { indicator?: string }[] } | undefined)?.goal_details?.[Number(v.goal)]?.indicator ?? "—";
  return (
    <>
      {node}
      <FormBox title={tr("wp6.513")}>
        {!r.goals.length ? <Note>{tr("wp6.512")}</Note> : r.goals.map((g, i) => { const last = fs.filter((f) => f.goal_index === i).at(-1); return <Row2 key={i} k={`${i + 1}. ${g}`} v={last?.progress ? PROGRESS[last.progress] ?? "" : tr("wp6.511")} />; })}
        <Note>{tr("wp6.510")}</Note>
      </FormBox>
      <FormBox title={tr("wp6.509")}>{!upcoming.length && !r.due_date ? <Note>{tr("wp6.047")}</Note> : <>{r.due_date ? <Note>{tr("wp6.508")} {ltr(r.due_date)}</Note> : null}{upcoming.map((s) => <Note key={s.id}>{s.mode === "group" ? tr("wp6.507", { topic: s.topic }) : s.activity} · {ltr(s.session_date)}{s.start_time ? ` ${ltr(s.start_time.slice(0, 5))}` : ""}</Note>)}</>}</FormBox>
      {active ? (
        <FormBox title={tr("wp6.506")}>
          <Pick label={tr("wp6.505")} value={v.goal} options={goalOpts} onChange={(x) => setV({ ...v, goal: x })} empty={tr("wp6.504")} />
          {v.goal !== "" ? <Pick label={tr("wp6.503")} value={v.progress} options={PROGRESS} onChange={(x) => setV({ ...v, progress: x })} /> : null}
          <Fld label={v.goal !== "" && v.progress === "achieved" ? tr("wp6.502") : tr("wp6.501")} multi max={4000} value={v.note} onChange={(x) => setV({ ...v, note: x })} placeholder={v.goal !== "" ? tr("wp6.500", { indicator }) : ""} />
          {v.note && issues.length ? <Note tone="danger">{issues.join(tr("wp6.019"))}</Note> : null}
          <Button title={tr("wp6.271")} disabled={busy || issues.length > 0} onPress={() => void save()} />
        </FormBox>
      ) : null}
      {!fs.length ? <Note>{tr("wp6.080")}</Note> : [...fs].reverse().map((f) => <Note key={f.id}>{f.goal_index !== null ? tr("wp6.293", { p1: f.goal_index + 1 }) : tr("wp6.499")}{f.progress ? ` · ${PROGRESS[f.progress]}` : ""} — {f.note} · {f.actor_name} · {when(f.created_at)}</Note>)}
    </>
  );
};
const CaseShares: React.FC<{ r: CaseRow; refresh: () => void }> = ({ r, refresh }) => {
  const sh = r.shares ?? []; const can = r.can_edit && r.status !== "draft";
  const [v, setV] = useState({ summary: "", recommendations: "", confirm: false });
  const { busy, run, node } = useRunner(); const ask = useStaffAsk();
  const share = () => run(() => rpc("edu_case_share", { _id: r.id, _p: v }), tr("wp6.498"), () => { setV({ summary: "", recommendations: "", confirm: false }); refresh(); });
  async function withdraw(id: string) { const why = await ask.askText({ title: tr("wp6.497"), required: true }); if (!why) return; await run(() => rpc("edu_case_share_withdraw", { _share: id, _reason: why }), tr("wp6.496"), refresh); }
  return (
    <>
      {ask.node}{node}
      <SSection title={tr("wp6.495")} />
      {can ? (
        <FormBox>
          <Note>{tr("wp6.494")}</Note>
          <Fld label={tr("wp6.493")} multi max={1500} value={v.summary} onChange={(x) => setV({ ...v, summary: x })} />
          <Fld label={tr("wp6.492")} multi max={1500} value={v.recommendations} onChange={(x) => setV({ ...v, recommendations: x })} />
          <Toggle label={tr("wp6.491")} value={v.confirm} onChange={(x) => setV({ ...v, confirm: x })} />
          {v.summary && v.summary.trim().length < 20 ? <Note tone="danger">{tr("wp6.490")}</Note> : null}
          <Button title={tr("wp6.489")} disabled={busy || v.summary.trim().length < 20 || !v.confirm} onPress={() => void share()} />
        </FormBox>
      ) : r.status === "draft" ? <Note>{tr("wp6.488")}</Note> : null}
      {!sh.length ? <Note>{tr("wp6.487")}</Note> : sh.map((s) => (
        <StaffRow key={s.id} icon={Send} tone={s.status === "shared" ? "mint" : "muted"} title={s.summary} lines={[s.recommendations ? tr("wp6.486", { recommendations: s.recommendations }) : null, `${s.by} · ${when(s.created_at)} · ${s.reads.length ? tr("wp6.485", { p1: s.reads.map((x) => x.name).join(tr("wp6.019")) }) : tr("wp6.484")}`, s.status === "withdrawn" ? tr("wp6.483", { withdraw_reason: s.withdraw_reason }) : null]} chips={[{ label: s.status === "shared" ? tr("wp6.482") : tr("wp6.481"), tone: s.status === "shared" ? "mint" : "muted" }]}>
          {s.status === "shared" && r.can_edit ? <Button title={tr("wp6.480")} variant="ghost" onPress={() => void withdraw(s.id)} /> : null}
        </StaffRow>
      ))}
    </>
  );
};

/* ───────────── الجلسات (الأجندة الأسبوعية) ───────────── */
type A = { id: string; record_id: string; ref_no: string; person: string; session_date: string; start_time: string | null; place: string; status: string; mode: string; group_id: string | null; topic: string; activity: string };
type AgendaData = { today: string; rows: A[]; unrecorded: A[]; cases: { id: string; ref_no: string; person: string; goals: string[] }[] };
const DAY = (d: string) => fmtDate(`${d}T12:00:00Z`, { calendar: "gregory", weekday: "long", day: "numeric", month: "long" });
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
      <StaffActions><Button title={tr("wp6.479")} variant="secondary" onPress={() => setFrom(addDaysIso(from, -7))} /><Button title={tr("wp6.478")} variant="secondary" onPress={() => setFrom(schoolDay())} /><Button title={tr("wp6.477")} variant="secondary" onPress={() => setFrom(addDaysIso(from, 7))} /></StaffActions>
      <Note>{ltr(from)} ${flowArrow()} {ltr(to)}</Note>
      <Button title={tr("wp6.470")} disabled={!a.cases.length} onPress={() => setForm(true)} />
      {!a.cases.length ? <Note>{tr("wp6.476")}</Note> : null}
      {form ? <NewSession cases={a.cases} done={() => { setForm(false); refresh(); }} cancel={() => setForm(false)} /> : null}
      {a.unrecorded.length ? <><SSection title={tr("wp6.475", { p1: ltr(a.unrecorded.length) })} />{groupRows(a.unrecorded).map(Card)}</> : null}
      {!a.rows.length ? <Note>{tr("wp6.474")}</Note> : days.map((d) => { const rows = a.rows.filter((r) => r.session_date === d); if (!rows.length) return null; return <View key={d} style={{ gap: 10 }}><SSection title={`${DAY(d)}${d === a.today ? tr("wp6.473") : ""}`} />{groupRows(rows).map(Card)}</View>; })}
    </>
  );
};
const NewSession: React.FC<{ cases: AgendaData["cases"]; done: () => void; cancel: () => void }> = ({ cases, done, cancel }) => {
  const [mode, setMode] = useState<"individual" | "group">("individual"); const [ids, setIds] = useState<string[]>([]); const [absent, setAbsent] = useState<string[]>([]); const [q, setQ] = useState("");
  const [v, setV] = useState({ status: "planned", session_date: "", start_time: "", place: "", topic: "", activity: "" });
  const { busy, run, node } = useRunner();
  const issues = sessionIssues({ mode, caseCount: ids.length, status: v.status, date: v.session_date, topic: v.topic, activity: v.activity }, schoolDay());
  const toggle = (id: string) => setIds(mode === "individual" ? [id] : ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const save = () => run(() => rpc("edu_case_session_save", { _p: { ...v, mode, case_ids: ids, per: Object.fromEntries(absent.filter((x) => ids.includes(x)).map((x) => [x, { attended: false }])) } }), v.status === "planned" ? tr("wp6.472") : tr("wp6.471"), done);
  const shown = cases.filter((c) => !q || c.person.includes(q) || c.ref_no.includes(q));
  return (
    <FormBox title={tr("wp6.470")}>
      {node}
      <Pick label={tr("wp6.469")} value={mode} options={{ individual: tr("wp6.468"), group: tr("wp6.467") }} onChange={(x) => { setMode(x as "individual" | "group"); setIds([]); }} />
      <Pick label={tr("wp6.466")} value={v.status} options={{ planned: tr("wp6.465"), done: tr("wp6.464") }} onChange={(x) => setV({ ...v, status: x })} />
      <SSearch value={q} onChange={setQ} placeholder={tr("wp6.463")} label={mode === "group" ? tr("wp6.462", { length: ids.length }) : tr("wp6.006")} />
      {shown.slice(0, 40).map((c) => (
        <StaffRow key={c.id} icon={Users} tone={ids.includes(c.id) ? "mint" : "muted"} title={c.person} lines={[ltr(c.ref_no)]} onPress={() => toggle(c.id)} chips={ids.includes(c.id) ? [{ label: tr("wp6.335"), tone: "mint" }] : []}>
          {mode === "group" && v.status === "done" && ids.includes(c.id) ? <Toggle label={tr("wp6.461")} value={absent.includes(c.id)} onChange={(x) => setAbsent(x ? [...absent, c.id] : absent.filter((y) => y !== c.id))} /> : null}
        </StaffRow>
      ))}
      {mode === "group" ? <Fld label={tr("wp6.460")} max={200} value={v.topic} onChange={(x) => setV({ ...v, topic: x })} placeholder={tr("wp6.459")} /> : null}
      <DateField label={tr("wp6.033")} value={v.session_date} onChange={(x) => setV({ ...v, session_date: x })} />
      <Fld label={tr("wp6.458")} ltr max={5} value={v.start_time} onChange={(x) => setV({ ...v, start_time: x })} />
      <Fld label={tr("wp6.457")} max={200} value={v.place} onChange={(x) => setV({ ...v, place: x })} />
      <Fld label={v.status === "planned" ? tr("wp6.456") : tr("wp6.455")} max={1000} value={v.activity} onChange={(x) => setV({ ...v, activity: x })} />
      {(ids.length > 0 || v.session_date) && issues.length ? <Note tone="danger">{issues.join(tr("wp6.019"))}</Note> : null}
      {!timeOk(v.start_time) ? <Note tone="danger">{tr("wp6.454")}</Note> : null}
      <StaffActions><Button title={v.status === "planned" ? tr("wp6.453") : tr("wp6.452")} disabled={busy || issues.length > 0 || !timeOk(v.start_time)} onPress={() => void save()} /><Button title={tr("wp6.188")} variant="secondary" onPress={cancel} /></StaffActions>
      {mode === "group" ? <Note>{tr("wp6.451")}</Note> : null}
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
    <StaffList loading={q.loading} error={q.error} rows={q.data ? rows : null} emptyTitle={tr("wp6.450")} onRetry={q.reload} render={(c) => (
      <StaffRow key={c.id} icon={ClipboardList} tone={c.overdue ? "danger" : "mint"} title={c.person} onPress={() => openCase(c.id)}
        lines={[`${ltr(c.ref_no)} · ${CASE_STATUS[c.status]}${c.due_date ? ` · ${tr("wp6.448", { p1: ltr(c.due_date) })}` : ""}${c.next_session ? ` · ${tr("wp6.449", { p1: ltr(c.next_session) })}` : ""}`, tr("wp6.447", { p1: ltr(c.goals_achieved), p2: ltr(c.goals_total) }), ...c.goals.map((g, i) => `${i + 1}. ${g.goal} · ${g.progress ? PROGRESS[g.progress] : tr("wp6.446")}${g.due ? ` · ${ltr(g.due)}` : ""}`)]}
        chips={c.overdue ? [{ label: tr("wp6.445"), tone: "danger" }] : []} />
    )} />
  );
};

/* ───────────── البرامج والخطة السنوية ───────────── */
const MONTH = (m: string) => fmtDate(`${m}-15T12:00:00Z`, { calendar: "gregory", month: "long", year: "numeric" });
const PROG_EVENT: Record<string, string> = lz({ create: "wp6.444", update: "wp6.026", start: "wp6.443", complete: "wp6.427", cancel: "wp6.188", reopen: "wp6.053" });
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
      const oc = await ask.askText({ title: tr("wp6.442"), required: true }); if (!oc) return;
      const n = await ask.askText({ title: tr("wp6.441"), numeric: true, required: true }); if (n === null) return;
      if (!/^\d+$/.test(n.trim())) { await run(() => Promise.reject(new Error(tr("wp6.440"))), ""); return; }
      p["outcome"] = oc; p["participants"] = Number(n.trim());
    }
    if (action === "cancel" || action === "reopen") { const why = await ask.askText({ title: action === "cancel" ? tr("wp6.431") : tr("wp6.430"), required: true }); if (!why) return; p["reason"] = why; }
    await run(() => rpc("edu_prog_act", { _id: r.id, _rev: r.rev, _action: action, _p: p }), tr("wp6.439"), q.reload);
  }
  return (
    <>
      {ask.node}{node}{ex.node}
      <StaffActions><Button title={tr("wp6.438")} variant="secondary" onPress={() => shift(-1)} /><Button title={tr("wp6.437")} variant="secondary" onPress={() => shift(1)} /></StaffActions>
      <Note>{tr("wp6.436")} {ltr(yr.from.slice(0, 4))}/{ltr(yr.to.slice(0, 4))}</Note>
      <Pick label={tr("wp6.435")} value={st} options={PROGRAM_STATUS} onChange={setSt} empty={tr("wp6.074")} />
      {d.can_edit ? <Button title={tr("wp6.421")} onPress={() => edit()} /> : <Note>{tr("wp6.1447", { p1: viewOnly() })}</Note>}
      {!rows.length ? <Note>{tr("wp6.434")}</Note> : months.map((m) => (
        <View key={m} style={{ gap: 10 }}>
          <SSection title={MONTH(m)} />
          {rows.filter((r) => r.start_date.startsWith(m)).map((r) => {
            const open = r.status === "planned" || r.status === "in_progress";
            return (
              <StaffRow key={r.id} icon={ClipboardList} tone={r.status === "done" ? "mint" : r.status === "cancelled" ? "muted" : "blue"} title={r.title}
                lines={[`${PROGRAM_KIND[r.kind]} · ${PROGRAM_DOMAIN[r.domain]} · ${ltr(r.start_date)} ${flowArrow()} ${ltr(r.end_date)}${r.target ? ` · ${r.target}` : ""}`, r.objectives, tr("wp6.433", { indicator: r.indicator }), r.status === "done" ? tr("wp6.432", { outcome: r.outcome, p2: ltr(r.participants) }) : null, r.reason ? `${r.status === "cancelled" ? tr("wp6.431") : tr("wp6.430")}: ${r.reason}` : null, r.events.length ? tr("wp6.429", { p1: r.events.map((e) => PROG_EVENT[e.action] ?? e.action).join(tr("wp6.019")) }) : null]}
                chips={[{ label: PROGRAM_STATUS[r.status] ?? r.status, tone: r.status === "done" ? "mint" : "blue" }]}>
                {d.can_edit ? (
                  <StaffActions>
                    {open ? <Button title={tr("wp6.026")} variant="ghost" onPress={() => edit(r)} /> : null}
                    {r.status === "planned" ? <Button title={tr("wp6.428")} variant="secondary" disabled={busy || r.start_date > d.today} onPress={() => void act(r, "start")} /> : null}
                    {open ? <Button title={tr("wp6.427")} disabled={busy || r.start_date > d.today} onPress={() => void act(r, "complete")} /> : null}
                    {open ? <Button title={tr("wp6.188")} variant="secondary" disabled={busy} onPress={() => void act(r, "cancel")} /> : <Button title={tr("wp6.053")} variant="secondary" disabled={busy} onPress={() => void act(r, "reopen")} />}
                  </StaffActions>
                ) : null}
              </StaffRow>
            );
          })}
        </View>
      ))}
      {canExport && rows.length ? <Button title={tr("wp6.426")} variant="secondary" disabled={busy} onPress={() => void run(async () => {
        await rpc("edu_guidance_export_log", { _school: school, _report: "programs", _rows: rows.length, _filters: { from: yr.from, to: yr.to, format: "csv" } });
        await ex.shareTable(tr("wp6.425"), [`${yr.from} ${flowArrow()} ${yr.to}`, st ? PROGRAM_STATUS[st] ?? "" : tr("wp6.074")], [tr("wp6.030"), tr("wp6.161"), tr("wp6.008"), tr("wp6.064"), tr("wp6.418"), tr("wp6.417"), tr("wp6.006"), tr("wp6.413"), tr("wp6.424"), tr("wp6.423")], rows.map((r) => [r.title, PROGRAM_KIND[r.kind], PROGRAM_DOMAIN[r.domain], r.target, r.start_date, r.end_date, PROGRAM_STATUS[r.status], r.indicator, r.outcome, r.participants]));
      }, "")} /> : null}
      <Note>{tr("wp6.422")}</Note>
    </>
  );
};
const blankProg = { kind: "preventive", domain: "behavioral", title: "", target: "", objectives: "", activities: "", indicator: "", start_date: "", end_date: "" };
const ProgramForm: React.FC<{ school: string; row?: Program | undefined; close: () => void }> = ({ school, row, close }) => {
  const [v, setV] = useState(row ? { kind: row.kind, domain: row.domain, title: row.title, target: row.target, objectives: row.objectives, activities: row.activities, indicator: row.indicator, start_date: row.start_date, end_date: row.end_date } : blankProg);
  const { busy, run, node } = useRunner(); const [tried, setTried] = useState(false);
  const issues = programIssues(v);
  async function save() { setTried(true); if (issues.length) return; const ok = await run(() => rpc("edu_prog_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: v }), tr("wp6.255")); if (ok) close(); }
  return (
    <SSubPage title={row ? tr("wp6.269") : tr("wp6.421")} subtitle={tr("wp6.420")} onBack={close}>
      {node}
      <FormBox>
        <Fld label={tr("wp6.419")} max={200} value={v.title} onChange={(x) => setV({ ...v, title: x })} />
        <Pick label={tr("wp6.161")} value={v.kind} options={PROGRAM_KIND} onChange={(x) => setV({ ...v, kind: x })} />
        <Pick label={tr("wp6.008")} value={v.domain} options={PROGRAM_DOMAIN} onChange={(x) => setV({ ...v, domain: x })} />
        <DateField label={tr("wp6.418")} value={v.start_date} onChange={(x) => setV({ ...v, start_date: x })} />
        <DateField label={tr("wp6.417")} value={v.end_date} onChange={(x) => setV({ ...v, end_date: x })} {...(v.start_date ? { min: v.start_date } : {})} />
        <Fld label={tr("wp6.416")} max={500} value={v.target} onChange={(x) => setV({ ...v, target: x })} placeholder={tr("wp6.415")} />
        <Fld label={tr("wp6.088")} multi max={3000} value={v.objectives} onChange={(x) => setV({ ...v, objectives: x })} />
        <Fld label={tr("wp6.414")} multi max={3000} value={v.activities} onChange={(x) => setV({ ...v, activities: x })} />
        <Fld label={tr("wp6.413")} multi max={3000} value={v.indicator} onChange={(x) => setV({ ...v, indicator: x })} placeholder={tr("wp6.412")} />
        {tried && issues.length ? <Note tone="danger">{issues.join(tr("wp6.019"))}</Note> : null}
        <StaffActions><Button title={tr("wp6.256")} disabled={busy} onPress={() => void save()} /><Button title={tr("wp6.188")} variant="secondary" onPress={close} /></StaffActions>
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
      {counselor ? <CareTabs label={tr("wp6.411")} value={kind} onChange={setKind} items={[{ key: "operational", label: tr("wp6.410") }, { key: "statistical", label: tr("wp6.409") }]} /> : null}
      <FormBox><DateField label={tr("wp6.304")} value={range.from} onChange={(x) => setRange({ ...range, from: x })} /><DateField label={tr("wp6.303")} value={range.to} onChange={(x) => setRange({ ...range, to: x })} /></FormBox>
      <Note>{tr("wp6.1448", { p1: kind === "operational" ? tr("wp6.408") : tr("wp6.407") })}</Note>
      {bad ? <Note tone="danger">{tr("wp6.406")}</Note> : kind === "operational" ? <Operational school={school} range={range} canExport={canExport} /> : <Statistical school={school} range={range} canExport={statsExport} />}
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
      {canExport && d.cases.length ? <Button title={tr("wp6.405")} variant="secondary" disabled={busy} onPress={() => void run(async () => {
        await rpc("edu_guidance_export_log", { _school: school, _report: "operational", _rows: d.cases.length, _filters: { ...range, format: "csv" } });
        await ex.shareTable(tr("wp6.404"), [`${range.from} ${flowArrow()} ${range.to}`], [tr("wp6.403"), tr("wp6.348"), tr("wp6.006"), tr("wp6.008"), tr("wp6.402"), tr("wp6.401"), tr("wp6.388"), tr("wp6.368"), tr("wp6.365"), tr("wp6.400"), tr("wp6.399"), tr("wp6.398")], d.cases.map((c) => [c.ref_no, c.person, CASE_STATUS[c.status] ?? c.status, EDU_CATEGORIES.case[c.category] ?? c.category, c.record_date, c.due_date, c.overdue ? tr("wp6.397") : tr("wp6.396"), c.sessions_done, c.sessions_missed, c.last_session, c.next_session, tr("wp6.395", { goals_achieved: c.goals_achieved, goals_total: c.goals_total })]), tr("wp6.394"));
      }, "")} /> : null}
      <SSection title={tr("wp6.393", { p1: ltr(d.cases.length) })} />
      {!d.cases.length ? <Note>{tr("wp6.392")}</Note> : d.cases.map((c) => (
        <StaffRow key={c.id} icon={ClipboardList} tone={c.overdue ? "danger" : "mint"} title={c.person}
          lines={[`${ltr(c.ref_no)} · ${CASE_STATUS[c.status] ?? c.status} · ${EDU_CATEGORIES.case[c.category] ?? c.category}`, tr("wp6.391", { p1: ltr(c.record_date), p2: ltr(c.due_date) }), tr("wp6.390", { p1: ltr(c.sessions_done), p2: ltr(c.sessions_missed), p3: ltr(c.last_session), p4: ltr(c.next_session) }), tr("wp6.389", { p1: ltr(c.goals_achieved), p2: ltr(c.goals_total) })]} chips={c.overdue ? [{ label: tr("wp6.388"), tone: "danger" }] : []} />
      ))}
      <SSection title={tr("wp6.387", { p1: ltr(d.referrals.length) })} />
      {!d.referrals.length ? <Note>{tr("wp6.386")}</Note> : d.referrals.map((r) => <Note key={r.id} tone={r.waiting > 7 ? "danger" : "muted"}>{tr("wp6.1449", { p1: ltr(r.ref_no), p2: r.person, p3: REF_STATUS[r.status], p4: ltr(r.waiting) })}</Note>)}
    </>
  );
};
const Statistical: React.FC<{ school: string; range: { from: string; to: string }; canExport: boolean }> = ({ school, range, canExport }) => {
  const { busy, run, node } = useRunner(); const ex = useCareExport();
  const q = useLoad(() => rpc<Stats>("edu_guidance_stats", { _school: school, _from: range.from, _to: range.to }), [school, range.from, range.to]);
  const s = q.data;
  if (q.error || !s) return <StaffList loading={q.loading} error={q.error} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />;
  const groups: [string, Record<string, number>, Record<string, string>][] = [[tr("wp6.385"), s.referrals_by_status, REF_STATUS], [tr("wp6.384"), s.cases_by_status, CASE_STATUS], [tr("wp6.383"), s.cases_by_category, EDU_CATEGORIES.case], [tr("wp6.382"), s.closed_by_outcome, { ...CASE_OUTCOME, none: tr("wp6.381") }], [tr("wp6.380"), s.programs_by_kind, PROGRAM_KIND], [tr("wp6.379"), s.programs_by_status, PROGRAM_STATUS]];
  const kpis: [string, number][] = [[tr("wp6.370"), s.referrals], [tr("wp6.369"), s.cases_opened], [tr("wp6.368"), s.sessions_done], [tr("wp6.366"), s.group_sessions], [tr("wp6.365"), s.sessions_missed], [tr("wp6.364"), s.goals_achieved], [tr("wp6.362"), s.participants]];
  const exportRows = [...kpis.map(([l, n]) => [tr("wp6.378"), l, n]), ...groups.flatMap(([g, o, L]) => Object.entries(o).map(([k, n]) => [g, L[k] ?? k, countLabel(n)])), ...s.by_month.map((m) => [tr("wp6.360"), m.month, tr("wp6.377", { cases: m.cases, sessions: m.sessions })])];
  return (
    <>
      {node}{ex.node}
      {canExport ? <Button title={tr("wp6.376")} variant="secondary" disabled={busy} onPress={() => void run(async () => {
        await rpc("edu_guidance_export_log", { _school: school, _report: "statistical", _rows: exportRows.length, _filters: { ...range, format: "csv" } });
        await ex.shareTable(tr("wp6.375"), [`${range.from} ${flowArrow()} ${range.to}`], [tr("wp6.374"), tr("wp6.373"), tr("wp6.372")], exportRows, s.suppressed ? tr("wp6.371") : undefined);
      }, "")} /> : null}
      <KpiGrid>
        <Kpi icon={Inbox} label={tr("wp6.370")} value={s.referrals} tone="blue" /><Kpi icon={ClipboardList} label={tr("wp6.369")} value={s.cases_opened} tone="mint" />
        <Kpi icon={CalendarCheck} label={tr("wp6.368")} value={s.sessions_done} tone="mint" hint={tr("wp6.367")} /><Kpi icon={Users} label={tr("wp6.366")} value={s.group_sessions} tone="violet" />
        <Kpi icon={AlertTriangle} label={tr("wp6.365")} value={s.sessions_missed} tone="amber" /><Kpi icon={BarChart3} label={tr("wp6.364")} value={s.goals_achieved} tone="mint" hint={tr("wp6.363")} /><Kpi icon={Users} label={tr("wp6.362")} value={s.participants} tone="blue" />
      </KpiGrid>
      {groups.map(([g, o, L]) => <FormBox key={g} title={g}>{!Object.keys(o).length ? <Note>{tr("wp6.361")}</Note> : Object.entries(o).map(([k, n]) => <Row2 key={k} k={L[k] ?? k} v={countLabel(n)} />)}</FormBox>)}
      <FormBox title={tr("wp6.360")}>{s.by_month.map((m) => <Note key={m.month}>{tr("wp6.1450", { p1: ltr(m.month), p2: ltr(m.cases), p3: ltr(m.sessions) })}</Note>)}</FormBox>
      {s.suppressed ? <Note>{tr("wp6.359")}</Note> : null}
    </>
  );
};
const ExportLog: React.FC<{ school: string }> = ({ school }) => {
  const q = useLoad(() => rpc<{ details: { report?: string; rows?: number; format?: string }; created_at: string; name: string }[]>("edu_access_view", { _school: school, _record: null }), [school]);
  const L: Record<string, string> = { operational: tr("wp6.358"), statistical: tr("wp6.357"), programs: tr("wp6.356") };
  return <FormBox title={tr("wp6.355")}>{q.error ? <Note>{tr("wp6.354")}</Note> : !(q.data ?? []).length ? <Note>{tr("wp6.353")}</Note> : q.data!.map((l, i) => <Note key={i}>{tr("wp6.1451", { p1: l.name, p2: L[l.details.report ?? ""] ?? l.details.report, p3: (l.details.format ?? "").toUpperCase(), p4: ltr(l.details.rows), p5: when(l.created_at) })}</Note>)}</FormBox>;
};
