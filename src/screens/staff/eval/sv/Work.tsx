// الخطط والزيارات الإشرافية. مصدر الويب: src/components/supervision/{work,work-model,work-plan,work-progress,work-visit}.tsx
// الصلاحيات: sv_me (owner / principal / supervisor لإنشاء خطة أو جدولة زيارة) + أعلام الصف (can_work, can_document, can_update, can_verify) من sv3_*.
// المبني أيضًا: عرض التقويم (قائمة/أسبوع/شهر) وجلسات المتابعة والأثر (sv3_followup_*) وتسليم التوصيات. غير مبني هنا: المرفقات (تحتاج server function للرفع)، تصدير تقرير الخطة/الزيارة الكامل.
import React, { useState } from "react";
import { View } from "react-native";
import { CalendarDays, ClipboardCheck } from "../../../../lib/icons";
import { SChips, SSearch, SSection } from "../../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../../components/ui";
import { DateField } from "../../../../components/DateField";
import { TimeField } from "../../../../components/TimeField";
import { SelectField } from "../../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../../components/staff/StaffKit";
import { supabase } from "../../../../api/client";
import { rpc } from "../../../../api/staff-eval";
import { useLoad } from "../../../../hooks/useLoad";
import { ltr, shareTable } from "../kit";
import { Filler } from "./Filler";
import { EvidencePanel } from "./Evidence";
import { ACTION_LABEL, fromRiyadh, missingFields, REC_STATUS, riyadhParts, riyadhText, type SvAssignment, type SvForm, type SvMe, type SvRecord, type SvRecordFull } from "./model";
import { useT, t as tg } from "../../../../i18n";
import { useTheme, useThemedStyles, type Theme } from "../../../../theme/ThemeProvider";
import { lkMap, rawOf, pk } from "../lazyT";

type Pool = { teachers: { id: string; name: string; user_id: string | null }[]; courses: { id: string; name: string; section_id: string; subject_id: string; teacher_ids: string[] | null }[]; years: { id: string; name: string }[]; terms: { id: string; name: string; year_id: string }[]; periods: { id: string; name: string; start: string; end: string }[] };
type Plan = SvRecord & { record_id: string; kind: "annual" | "term" | "weekly"; parent_id: string | null; year_id: string | null; term_id: string | null; execution: string; data: Record<string, unknown> };
type Visit = { id: string; school_id: string; school: string; author_id: string; author: string; teacher_id: string; teacher: string; course_id: string; course: string; period_id: string | null; plan_id: string | null; record_id: string | null; kind: "classroom" | "peer"; starts_at: string; ends_at: string; purpose: string; focus: string; participant_ids: string[]; state: "scheduled" | "executed" | "cancelled"; reason: string | null; timetable_verified: boolean; rev: number; can_work: boolean; can_document: boolean; documentation_status: string | null; teacher_ack_at: string | null };
type Rec = { id: string; no: number; action: string; responsible_id: string; due: string; expected_evidence: string; state: string; update_note: string | null; verification_note: string | null; reason: string | null; rev: number; can_update: boolean; can_verify: boolean; overdue: boolean };
type VisitFull = Visit & { recommendations: Rec[]; reflections: { teacher_id: string; teacher: string; reflection: string }[]; events: { action: string; actor: string; at: string; details: Record<string, unknown> }[] };
const PLAN_KIND: Record<string, string> = lkMap({ annual: "wp4.wk.1", term: "wp4.wk.2", weekly: "wp4.wk.3" });
const EXECUTION: Record<string, string> = lkMap({ not_started: "wp4.wk.4", ongoing: "wp4.wk.5", completed: "wp4.wk.6", blocked: "wp4.wk.7" });
const VISIT_STATE: Record<string, string> = lkMap({ scheduled: "wp4.vis.3", executed: "wp4.pd.25", cancelled: "wp4.rpt.82" });
const REC_STATE: Record<string, string> = lkMap({ ...rawOf(EXECUTION), submitted: "wp4.wk.8" });
const ACTION_STATE: Record<string, string> = lkMap({ not_started: "wp4.evl.113", ongoing: "wp4.wk.9", submitted: "wp4.wk.10", completed: "wp4.wk.11", blocked: "wp4.wk.12" });
const day = (iso: string) => new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(0, 10);
const tone = (s: string): StaffTone => (s === "approved" || s === "executed" ? "mint" : s === "needs_info" || s === "cancelled" ? "danger" : s === "submitted" || s === "scheduled" ? "blue" : "muted");

export function PlansVisits({ org, me, openRecord, initialView, initialCal, initialOpen }: { org: string; me: SvMe; openRecord: (id: string) => void; initialView?: "plans" | "visits"; initialCal?: "list" | "week" | "month"; initialOpen?: string }) { const tr = useT(); const th = useTheme();
  const [view, setView] = useState<"plans" | "visits">(initialView ?? "plans");
  const plans = useLoad(() => rpc<Plan[]>("sv3_plan_list", { _org: org }), [org]);
  const visits = useLoad(() => rpc<Visit[]>("sv3_visit_list", { _org: org }), [org]);
  const ind = useLoad(() => rpc<{ open: number; overdue: number; submitted: number; verified: number }>("sv3_indicators", { _org: org }), [org]);
  const [school, setSchool] = useState(""); const [state, setState] = useState(""); const [kind, setKind] = useState(""); const [search, setSearch] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [open, setOpen] = useState<string | "new" | null>(initialOpen ?? null);
  const [cal, setCal] = useState<"list" | "week" | "month">(initialCal ?? "list"); const [anchor, setAnchor] = useState(() => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10));
  const canCreate = me.owner || me.schools.some((s) => s.supervisor || s.principal);
  const refresh = () => { plans.reload(); visits.reload(); ind.reload(); };
  const pl = (plans.data ?? []).filter((r) => (!school || r.school_id === school) && (!state || r.status === state) && (!kind || r.kind === kind) && (!from || String(r.data["period_to"] ?? r.data["period_from"] ?? "9") >= from) && (!to || String(r.data["period_from"] ?? "") <= to) && (!search || JSON.stringify([r.school, r.title, r.author]).includes(search)));
  const vs = (visits.data ?? []).filter((r) => (!school || r.school_id === school) && (!state || r.state === state) && (!kind || r.kind === kind) && (!from || day(r.starts_at) >= from) && (!to || day(r.starts_at) <= to) && (!search || JSON.stringify([r.school, r.purpose, r.teacher, r.course, r.author]).includes(search)));
  if (open && view === "plans") return <PlanEditor key={`${open}-${(plans.data ?? []).some((p) => p.id === open) ? 1 : 0}`} org={org} me={me} plan={open === "new" ? undefined : (plans.data ?? []).find((p) => p.id === open)} plans={plans.data ?? []} onBack={() => { setOpen(null); refresh(); }} openRecord={openRecord} />;
  if (open === "new" && view === "visits") return <VisitEditor me={me} plans={plans.data ?? []} onDone={(id) => { refresh(); setOpen(id ?? null); }} />;
  if (open && view === "visits") return <VisitDetail id={open} org={org} me={me} plans={plans.data ?? []} onBack={() => { setOpen(null); refresh(); }} openRecord={openRecord} />;
  return (
    <>
      <SChips items={[{ key: "plans", label: tr("wp4.wk.13") }, { key: "visits", label: tr("wp4.vis.37") }]} value={view} onChange={(v) => { setView(v); setState(""); setKind(""); }} label={tr("wp4.sup.6")} />
      <MyActions org={org} />
      {ind.data ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.wk.158", { n1: ltr(ind.data.open), n2: ltr(ind.data.overdue), n3: ltr(ind.data.submitted), n4: ltr(ind.data.verified) })}</AppText> : null}
      {canCreate ? <StaffActions><Button title={view === "plans" ? tr("wp4.wk.14") : tr("wp4.wk.15")} onPress={() => setOpen("new")} /></StaffActions> : null}
      <SSearch value={search} onChange={setSearch} placeholder={tr("wp4.wk.16")} label={tr("wp4.wk.17")} />
      <SelectField label={tr("wp4.evl.21")} value={school} options={[{ value: "", label: tr("wp4.lo.4") }, ...me.schools.map((s) => ({ value: s.id, label: s.name }))]} onChange={setSchool} />
      <SelectField label={tr("wp4.evl.88")} value={state} options={[{ value: "", label: tr("wp4.lo.177") }, ...Object.entries(view === "plans" ? REC_STATUS : VISIT_STATE).map(([value, label]) => ({ value, label }))]} onChange={setState} />
      <SelectField label={tr("wp4.rpt.132")} value={kind} options={[{ value: "", label: tr("wp4.lo.6") }, ...Object.entries(view === "plans" ? PLAN_KIND : { classroom: tr("wp4.pd.24"), peer: tr("wp4.vis.6") }).map(([value, label]) => ({ value, label }))]} onChange={setKind} />
      <DateField label={tr("wp4.pd.7")} value={from} onChange={setFrom} placeholder={tr("wp4.vis.30")} />
      <DateField label={tr("wp4.pd.8")} value={to} onChange={setTo} placeholder={tr("wp4.vis.30")} />
      {view === "visits" ? <SChips items={[{ key: "list", label: tr("wp4.wk.18") }, { key: "week", label: tr("wp4.wk.19") }, { key: "month", label: tr("wp4.wk.20") }]} value={cal} onChange={(v) => setCal(v as "list" | "week" | "month")} label={tr("wp4.wk.21")} /> : null}
      {view === "visits" && cal !== "list" ? <DateField label={tr("wp4.wk.22")} value={anchor} onChange={setAnchor} /> : null}
      {view === "visits" && cal !== "list" ? (
        <View style={{ gap: 6 }}>
          {calendarDays(anchor, cal).map((d) => { const dv = vs.filter((v) => dayOf(v.starts_at) === d); return (
            <View key={d} style={{ gap: 4, borderTopWidth: 1, borderColor: pk(th, "#D6ECE3", th.s.border), paddingTop: 6 }}>
              <AppText color={th.s.ink} style={{ fontWeight: "700", fontSize: 12.5 }}>{ltr(d)}</AppText>
              {dv.map((v) => <StaffRow key={v.id} icon={CalendarDays} tone={tone(v.state)} title={v.teacher} lines={[v.purpose]} onPress={() => setOpen(v.id)} />)}
            </View>); })}
        </View>
      ) : view === "plans" ? (
        <StaffList loading={plans.loading} error={plans.error} rows={pl} emptyTitle={tr("wp4.wk.23")} onRetry={plans.reload} render={(r) => (
          <StaffRow key={r.id} icon={ClipboardCheck} tone={tone(r.status)} title={r.title} onPress={() => setOpen(r.id)} lines={[`${r.school} · ${PLAN_KIND[r.kind]}`, tr("wp4.lo.174", { n1: EXECUTION[r.execution] ?? r.execution })]} chips={[{ label: REC_STATUS[r.status], tone: tone(r.status) }]} />
        )} />
      ) : (
        <StaffList loading={visits.loading} error={visits.error} rows={vs} emptyTitle={tr("wp4.wk.24")} onRetry={visits.reload} render={(r) => (
          <StaffRow key={r.id} icon={CalendarDays} tone={tone(r.state)} title={r.purpose} onPress={() => setOpen(r.id)} lines={[`${r.school} · ${r.teacher}`, riyadhText(r.starts_at), r.timetable_verified ? tr("wp4.wk.25") : tr("wp4.wk.26")]} chips={[{ label: VISIT_STATE[r.state], tone: tone(r.state) }, ...(r.documentation_status ? [{ label: tr("wp4.wk.27", { n1: REC_STATUS[r.documentation_status as keyof typeof REC_STATUS] }), tone: "muted" as StaffTone }] : [])]} />
        )} />
      )}
    </>
  );
}

type Mine = { record_id: string; index: number; action: string; due: string | null; evidence: string | null; state: string | null };
const dayOf = (iso: string) => new Date(new Date(iso).getTime() + 3 * 3600e3).toISOString().slice(0, 10);
function calendarDays(anchor: string, mode: "week" | "month"): string[] {
  const date = new Date(anchor + "T12:00:00Z");
  if (mode === "week") date.setUTCDate(date.getUTCDate() - date.getUTCDay()); else date.setUTCDate(1);
  const count = mode === "week" ? 7 : new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => { const d = new Date(date); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); });
}
const IMPACT_L: Record<string, string> = lkMap({ not_measured: "wp4.wk.28", not_met: "wp4.wk.29", partial: "wp4.wk.30", met: "wp4.wk.31" });
const impactLine = (impact: string, ev: string | null | undefined) => (impact === "not_measured" ? IMPACT_L.not_measured : tg("wp4.wk.32", { n1: IMPACT_L[impact] ?? impact, n2: ev?.trim() || "—" }));

const RLABEL: Record<string, string> = lkMap({ goal: "wp4.wk.33", indicator: "wp4.pd.87", baseline: "wp4.wk.34", target: "wp4.pd.89", owner: "wp4.rpt.139", due: "wp4.lo.162", action: "wp4.lo.185", evidence: "wp4.wk.35", text: "wp4.wk.36", follow_due: "wp4.vis.29" });
const REVENT: Record<string, string> = lkMap({ ...rawOf(ACTION_LABEL), schedule: "wp4.wk.37", reschedule: "wp4.wk.38", execute: "wp4.wk.39", recommendation: "wp4.wk.40", recommendation_state: "wp4.wk.41", attachment: "wp4.wk.42", followup: "wp4.wk.43", reflection: "wp4.wk.44" });
/** Mirrors web work-report.ts planReport: exported through the system Share sheet as text. */
function planReport(plan: Plan, record: SvRecordFull) {
  const rows: (string | number)[][] = [[tg("wp4.res.20"), tg("wp4.wk.45"), PLAN_KIND[plan.kind]], [tg("wp4.res.20"), tg("wp4.sup.126"), REC_STATUS[plan.status]], [tg("wp4.res.20"), tg("wp4.lo.187"), EXECUTION[plan.execution] ?? plan.execution], [tg("wp4.res.20"), tg("wp4.wk.46"), plan.form_version]];
  for (const section of record.form_snapshot.spec.sections) for (const field of section.fields) {
    const value = record.data[field.key];
    if (Array.isArray(value)) for (const [i, item] of value.entries()) {
      if (item && typeof item === "object") for (const [key, cell] of Object.entries(item)) rows.push([field.label, `${i + 1}. ${RLABEL[key] ?? key}`, String(cell ?? "")]);
      else rows.push([field.label, String(i + 1), String(item ?? "")]);
    } else rows.push([section.title, field.label, String(value ?? "—")]);
  }
  for (const e of record.events) rows.push([tg("wp4.wk.47"), REVENT[e.action] ?? e.action, `${e.actor} · ${riyadhText(e.at)}`]);
  return { title: tg("wp4.wk.48", { n1: plan.title }), filters: [plan.school, PLAN_KIND[plan.kind], tg("wp4.wk.49")], headers: [tg("wp4.wk.50"), tg("wp4.res.32"), tg("wp4.lo.134")], rows };
}
function visitReport(v: VisitFull, record: SvRecordFull | null, sessions: { held_on: string; notes: string; evidence: string | null; impact: string; author: string }[]) {
  const rows: (string | number)[][] = [[tg("wp4.res.26"), tg("wp4.evl.20"), v.teacher], [tg("wp4.res.26"), tg("wp4.vis.23"), v.course], [tg("wp4.res.26"), tg("wp4.pd.86"), v.purpose], [tg("wp4.res.26"), tg("wp4.wk.51"), v.focus], [tg("wp4.res.26"), tg("wp4.lo.162"), riyadhText(v.starts_at)], [tg("wp4.res.26"), tg("wp4.lo.187"), VISIT_STATE[v.state]], [tg("wp4.res.26"), tg("wp4.wk.52"), v.documentation_status ? REC_STATUS[v.documentation_status as keyof typeof REC_STATUS] : tg("wp4.evl.113")], [tg("wp4.res.26"), tg("wp4.sup.50"), v.teacher_ack_at ? riyadhText(v.teacher_ack_at) : tg("wp4.wk.53")], [tg("wp4.res.26"), tg("wp4.wk.54"), v.timetable_verified ? tg("wp4.wk.25") : tg("wp4.wk.55")]];
  if (v.reason) rows.push([tg("wp4.res.26"), tg("wp4.sup.80"), v.reason]);
  for (const r of v.recommendations) rows.push([tg("wp4.wk.56", { n1: r.no }), tg("wp4.lo.185"), r.action], [tg("wp4.wk.56", { n1: r.no }), tg("wp4.wk.57"), `${r.due} · ${REC_STATE[r.state] ?? r.state}${r.overdue ? tg("wp4.wk.58") : ""}`], [tg("wp4.wk.56", { n1: r.no }), tg("wp4.wk.59"), r.expected_evidence], [tg("wp4.wk.56", { n1: r.no }), tg("wp4.wk.60"), r.update_note ?? "—"], [tg("wp4.wk.56", { n1: r.no }), tg("wp4.wk.61"), r.verification_note ?? "—"]);
  for (const r of v.reflections) rows.push([tg("wp4.wk.62"), r.teacher, r.reflection]);
  for (const e of v.events) rows.push([tg("wp4.wk.47"), REVENT[e.action] ?? e.action, `${e.actor} · ${riyadhText(e.at)}`]);
  if (record) for (const section of record.form_snapshot.spec.sections) for (const field of section.fields) {
    const value = record.data[field.key];
    if (field.type === "indicators" && value && typeof value === "object") {
      for (const item of field.items ?? []) { const en = (value as Record<string, { state?: string; level?: string; reason?: string }>)[item.code]; rows.push([tg("wp4.wk.63"), item.label, en?.state === "nl" ? tg("wp4.wk.64") : en?.state === "na" ? tg("wp4.wk.65", { n1: en.reason ?? "" }) : en?.level ?? "—"]); }
    } else if (Array.isArray(value)) for (const [i, row] of value.entries()) rows.push([tg("wp4.wk.63"), `${field.label} ${i + 1}`, row && typeof row === "object" ? Object.entries(row).map(([k, x]) => `${RLABEL[k] ?? k}: ${String(x ?? "")}`).join(" · ") : String(row)]);
    else rows.push([tg("wp4.wk.63"), field.label, field.type === "datetime" ? riyadhText(typeof value === "string" ? value : null) : String(value ?? "—")]);
  }
  for (const s of sessions) rows.push([tg("wp4.wk.43"), `${s.held_on} · ${s.author}`, `${s.notes} · ${impactLine(s.impact, s.evidence)}`]);
  return { title: tg("wp4.wk.66", { n1: v.teacher }), filters: [v.school, riyadhText(v.starts_at), v.course, tg("wp4.wk.67")], headers: [tg("wp4.wk.50"), tg("wp4.res.32"), tg("wp4.lo.134")], rows };
}

function Followups({ v, reload }: { v: VisitFull; reload: () => void }) { const tr = useT(); const th = useTheme();
  const [rec, setRec] = useState(""); const [date, setDate] = useState(""); const [notes, setNotes] = useState(""); const [impact, setImpact] = useState("not_measured"); const [evidence, setEvidence] = useState(""); const [shared, setShared] = useState(false);
  const q = useLoad(() => rpc<{ id: string; held_on: string; notes: string; evidence: string; impact: string; author: string }[]>("sv3_followup_list", { _visit: v.id }), [v.id, v.rev]);
  const { busy, run, node } = useRunner();
  const needEv = impact !== "not_measured" && evidence.trim().length < 3;
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.wk.68")} />
      {node}
      {v.can_work ? (<>
        <SelectField label={tr("wp4.wk.69")} value={rec} options={[{ value: "", label: tr("wp4.wk.70") }, ...v.recommendations.map((r) => ({ value: r.id, label: `${r.no}. ${r.action}` }))]} onChange={setRec} />
        <DateField label={tr("wp4.wk.71")} value={date} onChange={setDate} />
        <TextField label={tr("wp4.lo.205")} value={notes} onChangeText={setNotes} multiline />
        <SelectField label={tr("wp4.wk.72")} value={impact} options={Object.entries(IMPACT_L).map(([value, label]) => ({ value, label }))} onChange={setImpact} />
        <TextField label={tr("wp4.lo.223")} value={evidence} onChangeText={setEvidence} />
        <SChips items={[{ key: "n", label: tr("wp4.wk.73") }, { key: "y", label: tr("wp4.wk.74") }]} value={shared ? "y" : "n"} onChange={(x) => setShared(x === "y")} label={tr("wp4.wk.75")} />
        {needEv ? <Notice tone="error">{tr("wp4.wk.159")}</Notice> : null}
        <StaffActions><Button title={tr("wp4.wk.76")} disabled={busy || !rec || !date || notes.length < 3 || needEv} onPress={() => run(() => rpc("sv3_followup_save", { _recommendation: rec, _p: { held_on: date, notes, evidence, impact, teacher_visible: shared } }), tr("wp4.wk.77"), () => { setNotes(""); setEvidence(""); setImpact("not_measured"); q.reload(); reload(); })} /></StaffActions>
      </>) : null}
      {q.error ? <Notice tone="error">{tr("wp4.wk.160")}</Notice> : null}
      {(q.data ?? []).map((x) => <AppText key={x.id} color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{ltr(x.held_on)} · {x.author} — {x.notes} · {impactLine(x.impact, x.evidence)}</AppText>)}
    </View>
  );
}

function Handover({ v, me, org, reload }: { v: VisitFull; me: SvMe; org: string; reload: () => void }) { const tr = useT();
  const [to, setTo] = useState("me"); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const allowed = me.owner || me.schools.some((s) => s.id === v.school_id && s.principal);
  const q = useLoad(() => (allowed ? rpc<SvAssignment[]>("sv_asg_list", { _org: org }) : Promise.resolve([] as SvAssignment[])), [org, allowed]);
  if (!allowed || !v.recommendations.some((r) => r.state !== "completed")) return null;
  const list = (q.data ?? []).filter((a) => a.state === "current" && a.school_id === v.school_id && a.teacher_ids.includes(v.teacher_id));
  return (
    <View style={{ gap: 8 }}>
      {node}{ask.node}
      <SelectField label={tr("wp4.wk.78")} value={to} options={[{ value: "me", label: tr("wp4.wk.79") }, ...list.map((a) => ({ value: a.id, label: a.supervisor }))]} onChange={setTo} />
      <StaffActions><Button title={tr("wp4.wk.80")} variant="secondary" disabled={busy} onPress={async () => {
        const reason = await ask.askText({ title: tr("wp4.wk.81"), label: tr("wp4.sup.80"), required: true, text: true }); if (!reason) return;
        const a = list.find((x) => x.id === to); const uid = a?.supervisor_id ?? (await supabase.auth.getUser()).data.user?.id; if (!uid) return;
        await run(() => rpc("sv3_followup_handover", { _visit: v.id, _to: uid, _assignment: a?.id ?? null, _rev: v.rev, _reason: reason }), tr("wp4.wk.82"), reload);
      }} /></StaffActions>
    </View>
  );
}

function MyActions({ org }: { org: string }) { const tr = useT();
  const q = useLoad(() => rpc<Mine[]>("sv3_my_actions", { _org: org }), [org]);
  const [edit, setEdit] = useState<{ key: string; state: string; note: string } | null>(null);
  const { busy, run, node } = useRunner();
  if (!q.data?.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.wk.83")} />
      {node}
      {q.data.map((m) => {
        const key = `${m.record_id}:${m.index}`;
        return (
          <StaffRow key={key} icon={ClipboardCheck} title={m.action} lines={[`${m.state ? ACTION_STATE[m.state] : tr("wp4.evl.113")}${m.due ? ` · ${m.due}` : ""}`, m.evidence ? tr("wp4.wk.84", { n1: m.evidence }) : null]}>
            {m.state === "completed" ? null : edit?.key === key ? (
              <View style={{ gap: 8 }}>
                <SelectField label={tr("wp4.evl.88")} value={edit.state} options={["not_started", "ongoing", "submitted", "blocked"].map((k) => ({ value: k, label: ACTION_STATE[k]! }))} onChange={(v) => setEdit({ ...edit, state: v })} />
                <TextField label={tr("wp4.wk.85")} value={edit.note} onChangeText={(v) => setEdit({ ...edit, note: v })} multiline />
                <StaffActions><Button title={tr("wp4.lo.28")} disabled={busy} onPress={() => run(() => rpc("sv3_plan_progress_save", { _record: m.record_id, _index: m.index, _state: edit.state, _note: edit.note }), tr("wp4.wk.86"), () => { setEdit(null); q.reload(); })} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
              </View>
            ) : <StaffActions><Button title={tr("wp4.wk.87")} variant="secondary" onPress={() => setEdit({ key, state: m.state && m.state !== "not_started" ? m.state : "ongoing", note: "" })} /></StaffActions>}
          </StaffRow>
        );
      })}
    </View>
  );
}

function PlanEditor({ org, me, plan, plans, onBack, openRecord }: { org: string; me: SvMe; plan?: Plan | undefined; plans: Plan[]; onBack: () => void; openRecord: (id: string) => void }) { const tr = useT(); const th = useTheme();
  const schools = me.schools.filter((s) => me.owner || s.principal || s.supervisor);
  const [school, setSchool] = useState(plan?.school_id ?? schools[0]?.id ?? ""); const [kind, setKind] = useState<Plan["kind"]>(plan?.kind ?? "annual");
  const [year, setYear] = useState(plan?.year_id ?? ""); const [term, setTerm] = useState(plan?.term_id ?? ""); const [parent, setParent] = useState(plan?.parent_id ?? "");
  const [data, setData] = useState<Record<string, unknown>>(plan?.data ?? {}); const [copying, setCopying] = useState(false);
  const forms = useLoad(() => rpc<SvForm[]>("sv_form_list", { _org: org }), [org]);
  const pool = useLoad(() => (school && (!plan || plan.can_work) ? rpc<Pool>("sv3_pool", { _school: school }) : Promise.resolve(null)), [school]);
  const record = useLoad(() => (plan ? rpc<SvRecordFull>("sv_rec_get", { _id: plan.id }) : Promise.resolve(null)), [plan?.id]);
  const uid = useLoad(async () => (await supabase.auth.getUser()).data.user?.id ?? "", []);
  const ask = useStaffAsk(); const { busy, run, node, setMsg } = useRunner();
  const form = (forms.data ?? []).filter((f) => f.key === "improvement_plan" && f.org_id && f.status === "published" && (!f.school_id || f.school_id === school)).sort((a, b) => Number(!!b.school_id) - Number(!!a.school_id) || b.version - a.version)[0];
  const spec = record.data?.form_snapshot.spec ?? (form ? { ...form.spec, sv3_plan: true } : undefined);
  const editable = !plan || plan.can_work || copying;
  const people = [...(pool.data?.teachers.filter((t) => t.user_id).map((t) => ({ id: t.user_id ?? "", name: t.name })) ?? []), ...(uid.data ? [{ id: uid.data, name: tr("wp4.pd.81") }] : [])];
  async function save(submit: boolean) {
    if (!spec) return;
    if (submit) { const m = missingFields(spec, data); if (m.length) { setMsg({ tone: "error", t: tr("wp4.sup.42", { n1: m.join(tr("wp4.sup.41")) }) }); return; } if (!(await ask.confirm(tr("wp4.wk.88"), undefined, tr("wp4.sup.45")))) return; }
    await run(async () => {
      const id = await rpc<string>("sv3_plan_save", { _id: copying ? null : plan?.id ?? null, _rev: copying ? null : plan?.rev ?? null, _p: { school_id: school, kind, year_id: year || null, term_id: term || null, parent_id: parent || null, data } });
      if (submit) { const g = await rpc<{ rev: number }>("sv_rec_get", { _id: id }); await rpc("sv_rec_act", { _id: id, _rev: g.rev, _action: "submit", _text: null }); }
    }, submit ? tr("wp4.pd.63") : tr("wp4.wk.89"), onBack);
  }
  const copyData = () => { const c = JSON.parse(JSON.stringify(plan?.data ?? {})) as Record<string, unknown>; delete c["period_from"]; delete c["period_to"]; if (Array.isArray(c["goals"])) c["goals"] = (c["goals"] as Record<string, unknown>[]).map((r) => ({ goal: r["goal"] ?? "", indicator: r["indicator"] ?? "", baseline: r["baseline"] ?? "", target: r["target"] ?? "", owner: "", due: "" })); c["actions"] = (Array.isArray(c["actions"]) ? (c["actions"] as Record<string, unknown>[]) : []).map((r) => ({ action: r["action"] ?? "", owner: "", due: "", evidence: r["evidence"] ?? "" })); return c; };
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title={tr("wp4.pd.68")} variant="ghost" onPress={onBack} /></StaffActions>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{plan && !copying ? plan.title : tr("wp4.wk.90")}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{plan && !copying ? tr("wp4.wk.91", { n1: REC_STATUS[plan.status], n2: EXECUTION[plan.execution], n3: ltr(plan.form_version) }) : tr("wp4.evl.72")}</AppText>
      {node}
      {!editable && plan ? <StaffActions><Button title={tr("wp4.wk.92")} onPress={() => openRecord(plan.id)} /><Button title={tr("wp4.wk.93")} variant="secondary" onPress={() => { setData(copyData()); setYear(""); setTerm(""); setParent(""); setCopying(true); }} /></StaffActions> : null}
      {plan?.status === "approved" && !copying ? (
        <>
          <StaffActions><Button title={tr("wp4.wk.94")} variant="secondary" onPress={async () => { const reason = await ask.askText({ title: tr("wp4.wk.95"), label: tr("wp4.sup.80"), required: true, text: true }); if (reason) run(() => rpc("sv3_plan_revision", { _id: plan.id, _rev: plan.rev, _reason: reason }), tr("wp4.wk.96"), onBack); }} /></StaffActions>
          <SelectField label={tr("wp4.wk.97")} value={plan.execution} options={Object.entries(EXECUTION).map(([value, label]) => ({ value, label }))} onChange={(v) => run(() => rpc("sv3_plan_execution", { _id: plan.id, _rev: plan.rev, _state: v }), tr("wp4.wk.98"), onBack)} />
        </>
      ) : null}
      <SelectField label={tr("wp4.evl.21")} value={school || null} options={(editable ? schools : me.schools).map((s) => ({ value: s.id, label: s.name }))} onChange={plan && !copying ? () => undefined : (v) => { setSchool(v); setYear(""); setTerm(""); setParent(""); }} />
      <SelectField label={tr("wp4.wk.45")} value={kind} options={Object.entries(PLAN_KIND).map(([value, label]) => ({ value, label }))} onChange={editable ? (v) => { setKind(v as Plan["kind"]); setParent(""); } : () => undefined} />
      <SelectField label={tr("wp4.lo.17")} value={year || null} options={(pool.data?.years ?? []).map((y) => ({ value: y.id, label: y.name }))} onChange={editable ? (v) => { setYear(v); setTerm(""); } : () => undefined} placeholder={tr("wp4.wk.99")} />
      {kind !== "annual" ? (
        <>
          <SelectField label={tr("wp4.lo.136")} value={term || null} options={(pool.data?.terms ?? []).filter((t) => t.year_id === year).map((t) => ({ value: t.id, label: t.name }))} onChange={editable ? setTerm : () => undefined} placeholder={tr("wp4.wk.100")} />
          <SelectField label={tr("wp4.wk.101")} value={parent || null} options={plans.filter((p) => p.school_id === school && p.kind === (kind === "term" ? "annual" : "term") && p.id !== plan?.id).map((p) => ({ value: p.id, label: `${p.title} — ${String(p.data["period_from"] ?? "")}` }))} onChange={editable ? (v) => { setParent(v); const p = plans.find((x) => x.id === v); if (p) { setYear(p.year_id ?? ""); setTerm(p.term_id ?? ""); setData((d) => ({ ...p.data, ...d })); } } : () => undefined} placeholder={tr("wp4.wk.102")} />
        </>
      ) : null}
      {pool.error && editable ? <Notice tone="error">{tr("wp4.wk.161")}</Notice> : null}
      {!spec ? <Notice tone="info">{tr("wp4.wk.162")}</Notice> : <Filler spec={spec} data={data} onChange={setData} people={people} readOnly={!editable} />}
      {plan?.status === "approved" && !copying ? <ActionProgress plan={plan.id} actions={(Array.isArray(plan.data["actions"]) ? plan.data["actions"] : []) as Record<string, unknown>[]} /> : null}
      {plan && !copying ? <StaffActions><Button title={tr("wp4.wk.103")} variant="secondary" disabled={!record.data} onPress={() => { if (record.data) { const r = planReport(plan, record.data); void shareTable(r.title, r.filters, r.headers, r.rows); } }} /></StaffActions> : null}
      {plan && !copying ? <EvidencePanel plan={plan.id} canWork={plan.can_work} /> : null}
      {editable ? <StaffActions><Button title={tr("wp4.evl.98")} variant="secondary" disabled={busy || !spec} onPress={() => save(false)} /><Button title={tr("wp4.sup.72")} disabled={busy || !spec} onPress={() => save(true)} />{plan && !copying ? <Button title={tr("wp4.wk.104")} variant="ghost" onPress={() => openRecord(plan.id)} /> : null}</StaffActions> : null}
      {ask.node}
    </View>
  );
}

function ActionProgress({ plan, actions }: { plan: string; actions: Record<string, unknown>[] }) { const tr = useT(); const th = useTheme();
  const list = useLoad(() => rpc<{ index: number; state: string; note: string | null; actor: string; at: string }[]>("sv3_plan_progress_list", { _record: plan }), [plan]);
  const [edit, setEdit] = useState<{ index: number; state: string; note: string } | null>(null);
  const { busy, run, node } = useRunner();
  if (!actions.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.wk.105")} />
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.wk.163")}</AppText>
      {node}
      {actions.map((a, i) => {
        const last = (list.data ?? []).filter((e) => e.index === i)[0];
        return (
          <StaffRow key={i} icon={ClipboardCheck} title={`${ltr(i + 1)}. ${String(a["action"] ?? "")}`} lines={[last ? ACTION_STATE[last.state] : tr("wp4.pd.102"), last?.note ? `${last.note} — ${last.actor}` : null]}>
            {edit?.index === i ? (
              <View style={{ gap: 8 }}>
                <SelectField label={tr("wp4.evl.88")} value={edit.state} options={Object.entries(ACTION_STATE).map(([value, label]) => ({ value, label }))} onChange={(v) => setEdit({ ...edit, state: v })} />
                <TextField label={tr("wp4.wk.85")} value={edit.note} onChangeText={(v) => setEdit({ ...edit, note: v })} multiline />
                <StaffActions><Button title={tr("wp4.wk.106")} disabled={busy} onPress={() => run(() => rpc("sv3_plan_progress_save", { _record: plan, _index: i, _state: edit.state, _note: edit.note }), tr("wp4.wk.107"), () => { setEdit(null); list.reload(); })} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
              </View>
            ) : <StaffActions><Button title={tr("wp4.wk.108", { n1: ltr(i + 1) })} variant="secondary" onPress={() => setEdit({ index: i, state: last?.state ?? "ongoing", note: "" })} /></StaffActions>}
          </StaffRow>
        );
      })}
    </View>
  );
}

function VisitEditor({ me, plans, visit, onDone }: { me: SvMe; plans: Plan[]; visit?: Visit | undefined; onDone: (id?: string) => void }) { const tr = useT(); const th = useTheme();
  const schools = me.schools.filter((s) => me.owner || s.principal || s.supervisor);
  const [school, setSchool] = useState(visit?.school_id ?? schools[0]?.id ?? ""); const [teacher, setTeacher] = useState(visit?.teacher_id ?? ""); const [course, setCourse] = useState(visit?.course_id ?? "");
  const [kind, setKind] = useState<Visit["kind"]>(visit?.kind ?? "classroom"); const [plan, setPlan] = useState(visit?.plan_id ?? ""); const [peers, setPeers] = useState<string[]>(visit?.participant_ids ?? []);
  const sp = riyadhParts(visit?.starts_at ?? me.now); const ep = riyadhParts(visit?.ends_at ?? null);
  const [date, setDate] = useState(sp.date); const [st, setSt] = useState(visit ? sp.time : ""); const [en, setEn] = useState(visit ? ep.time : ""); const [period, setPeriod] = useState(visit?.period_id ?? "");
  const [purpose, setPurpose] = useState(visit?.purpose ?? ""); const [focus, setFocus] = useState(visit?.focus ?? ""); const [reason, setReason] = useState("");
  const pool = useLoad(() => (school ? rpc<Pool>("sv3_pool", { _school: school }) : Promise.resolve(null)), [school]);
  const slots = useLoad(() => (school && teacher && course && date ? rpc<{ period_id: string; name: string; starts_at: string; ends_at: string }[]>("sv3_available_slots", { _school: school, _teacher: teacher, _course: course, _date: date }) : Promise.resolve([])), [school, teacher, course, date]);
  const { busy, run, node } = useRunner();
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title={tr("wp4.wk.109")} variant="ghost" onPress={() => onDone()} /></StaffActions>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{visit ? tr("wp4.wk.110") : tr("wp4.wk.15")}</AppText>
      {node}
      <SelectField label={tr("wp4.evl.21")} value={school || null} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={visit ? () => undefined : (v) => { setSchool(v); setTeacher(""); setCourse(""); }} />
      <SelectField label={tr("wp4.evl.20")} value={teacher || null} options={(pool.data?.teachers ?? []).map((t) => ({ value: t.id, label: t.name }))} onChange={(v) => { setTeacher(v); setCourse(""); setPeriod(""); }} placeholder={tr("wp4.vis.7")} />
      <SelectField label={tr("wp4.wk.111")} value={course || null} options={(pool.data?.courses ?? []).filter((c) => c.teacher_ids?.includes(teacher)).map((c) => ({ value: c.id, label: c.name }))} onChange={(v) => { setCourse(v); setPeriod(""); }} placeholder={tr("wp4.wk.112")} />
      <SelectField label={tr("wp4.vis.25")} value={kind} options={[{ value: "classroom", label: tr("wp4.wk.113") }, { value: "peer", label: tr("wp4.wk.114") }]} onChange={(v) => setKind(v as Visit["kind"])} />
      <DateField label={tr("wp4.rpt.98")} value={date} onChange={(v) => { setDate(v); setPeriod(""); }} />
      <SelectField label={tr("wp4.wk.115")} value={period || null} options={(slots.data ?? []).map((s) => ({ value: s.period_id, label: `${s.name} — ${riyadhParts(s.starts_at).time}` }))} onChange={(v) => { setPeriod(v); const s = slots.data?.find((x) => x.period_id === v); if (s) { setSt(riyadhParts(s.starts_at).time); setEn(riyadhParts(s.ends_at).time); } }} placeholder={tr("wp4.wk.116")} />
      <TimeField showLabel label={tr("wp4.pd.162")} value={st} onChange={(v) => { setSt(v); setPeriod(""); }} />
      <TimeField showLabel label={tr("wp4.pd.163")} value={en} onChange={(v) => { setEn(v); setPeriod(""); }} />
      <SelectField label={tr("wp4.wk.117")} value={plan} options={[{ value: "", label: tr("wp4.wk.118") }, ...plans.filter((p) => p.school_id === school).map((p) => ({ value: p.id, label: p.title }))]} onChange={setPlan} />
      <TextField label={tr("wp4.wk.119")} value={purpose} onChangeText={setPurpose} />
      <TextField label={tr("wp4.wk.120")} value={focus} onChangeText={setFocus} multiline />
      {kind === "peer" ? (pool.data?.teachers.filter((t) => t.id !== teacher && t.user_id) ?? []).map((t) => <SChips key={t.id} items={[{ key: "n", label: tr("wp4.wk.121", { n1: t.name }) }, { key: "y", label: tr("wp4.wk.122") }]} value={peers.includes(t.id) ? "y" : "n"} onChange={(v) => setPeers(v === "y" ? [...peers, t.id] : peers.filter((x) => x !== t.id))} label={tr("wp4.wk.123", { n1: t.name })} />) : null}
      {visit ? <TextField label={tr("wp4.wk.124")} value={reason} onChangeText={setReason} multiline /> : null}
      {!slots.data?.length && teacher && course ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.wk.26")}</AppText> : null}
      <StaffActions><Button title={visit ? tr("wp4.wk.125") : tr("wp4.wk.126")} disabled={busy || !teacher || !course || !st || !en || purpose.trim().length < 3} onPress={() => run(async () => { const id = await rpc<string>("sv3_visit_save", { _id: visit?.id ?? null, _rev: visit?.rev ?? null, _p: { school_id: school, teacher_id: teacher, course_id: course, kind, plan_id: plan || null, participant_ids: peers, starts_at: fromRiyadh(date, st), ends_at: fromRiyadh(date, en), period_id: period || null, purpose, focus, reason } }); onDone(id); }, visit ? tr("wp4.wk.127") : tr("wp4.wk.128"))} /></StaffActions>
    </View>
  );
}

function VisitDetail({ id, org, me, plans, onBack, openRecord }: { id: string; org: string; me: SvMe; plans: Plan[]; onBack: () => void; openRecord: (id: string) => void }) { const tr = useT(); const th = useTheme();
  const q = useLoad(() => rpc<VisitFull>("sv3_visit_get", { _id: id }), [id]);
  const [edit, setEdit] = useState(false); const [reflection, setReflection] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const v = q.data;
  if (!v) return <View style={{ gap: 8 }}><StaffActions><Button title={tr("wp4.wk.109")} variant="ghost" onPress={onBack} /></StaffActions>{q.loading ? <Notice tone="info">{tr("wp4.evl.122")}</Notice> : <Notice tone="error">{tr("wp4.wk.164")}</Notice>}</View>;
  if (edit) return <VisitEditor me={me} plans={plans} visit={v} onDone={() => { setEdit(false); q.reload(); }} />;
  const act = async (action: string) => {
    const text = action === "cancel" ? await ask.askText({ title: tr("wp4.wk.129"), label: tr("wp4.sup.80"), required: true }) : null; if (action === "cancel" && !text) return;
    await run(async () => { const r = await rpc<string | null>("sv3_visit_act", { _id: id, _rev: v.rev, _action: action, _text: text }); q.reload(); if (r) openRecord(r); }, tr("wp4.sup.40"));
  };
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title={tr("wp4.wk.130")} variant="ghost" onPress={onBack} /></StaffActions>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{v.purpose}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.wk.165", { n1: v.school, n2: v.teacher, n3: v.course, n4: riyadhText(v.starts_at), n5: VISIT_STATE[v.state], n6: v.documentation_status ? REC_STATUS[v.documentation_status as keyof typeof REC_STATUS] : tr("wp4.evl.113"), n7: v.teacher_ack_at ? riyadhText(v.teacher_ack_at) : tr("wp4.wk.131") })}</AppText>
      {v.focus ? <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{v.focus}</AppText> : null}
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{v.timetable_verified ? tr("wp4.wk.132") : tr("wp4.wk.26")}{v.reason ? tr("wp4.wk.133", { n1: v.reason }) : ""}</AppText>
      {node}
      {v.can_work && v.state === "scheduled" ? <StaffActions><Button title={tr("wp4.wk.134")} disabled={busy} onPress={() => act("execute")} /><Button title={tr("wp4.wk.135")} variant="secondary" onPress={() => setEdit(true)} /><Button title={tr("wp4.wk.136")} variant="secondary" disabled={busy} onPress={() => act("cancel")} /></StaffActions> : null}
      {v.record_id && v.can_document ? <StaffActions><Button title={tr("wp4.wk.137")} variant="secondary" onPress={() => openRecord(v.record_id ?? "")} /></StaffActions> : null}
      {v.kind === "peer" && !v.can_work && v.state === "executed" ? (
        <>
          <TextField label={tr("wp4.wk.138")} value={reflection} onChangeText={setReflection} multiline />
          <StaffActions><Button title={tr("wp4.wk.139")} disabled={reflection.trim().length < 3} onPress={() => run(() => rpc("sv3_reflection_save", { _visit: id, _text: reflection }), tr("wp4.wk.140"), () => { setReflection(""); q.reload(); })} /></StaffActions>
        </>
      ) : null}
      {v.reflections.map((r) => <AppText key={r.teacher_id} color={th.s.ink} style={{ fontSize: 13 }}>{r.teacher}: {r.reflection}</AppText>)}
      <Recs v={v} reload={q.reload} org={org} />
      <Followups v={v} reload={q.reload} />
      <EvidencePanel visit={id} canWork={v.can_work} recommendations={v.recommendations} />
      <Handover v={v} me={me} org={org} reload={q.reload} />
      <StaffActions><Button title={tr("wp4.wk.141")} variant="secondary" onPress={() => void run(async () => { const rec = v.record_id && v.can_document ? await rpc<SvRecordFull>("sv_rec_get", { _id: v.record_id }).catch(() => null) : null; const fu = await rpc<{ held_on: string; notes: string; evidence: string | null; impact: string; author: string }[]>("sv3_followup_list", { _visit: v.id }); const r = visitReport(v, rec, fu); await shareTable(r.title, r.filters, r.headers, r.rows); }, tr("wp4.wk.142"))} /></StaffActions>
      <SSection title={tr("wp4.sup.82", { n1: ltr(v.events.length) })} />
      {v.events.map((e, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 12 }}>{({ schedule: tr("wp4.wk.37"), reschedule: tr("wp4.wk.38"), execute: tr("wp4.wk.39"), cancel: tr("wp4.evl.146"), recommendation: tr("wp4.wk.40"), recommendation_state: tr("wp4.wk.41"), attachment: tr("wp4.wk.42"), followup: tr("wp4.wk.43"), reflection: tr("wp4.wk.44") } as Record<string, string>)[e.action] ?? e.action} · {e.actor} · {riyadhText(e.at)}{typeof e.details?.["reason"] === "string" ? ` — ${e.details["reason"]}` : ""}</AppText>)}
      {ask.node}
    </View>
  );
}

function Recs({ v, reload }: { v: VisitFull; reload: () => void; org: string }) { const tr = useT();
  const [adding, setAdding] = useState(false); const [action, setAction] = useState(""); const [due, setDue] = useState(""); const [expected, setExpected] = useState(""); const [responsible, setResponsible] = useState("");
  const [pending, setPending] = useState<{ id: string; rev: number; state: string } | null>(null); const [update, setUpdate] = useState("");
  const pool = useLoad(() => (v.can_work && adding ? rpc<Pool>("sv3_pool", { _school: v.school_id }) : Promise.resolve(null)), [adding]);
  const { busy, run, node } = useRunner();
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.wk.143", { n1: ltr(v.recommendations.length) })} />
      {node}
      {v.can_work && v.state === "executed" ? <StaffActions><Button title={tr("wp4.wk.144")} variant="secondary" onPress={() => setAdding(!adding)} /></StaffActions> : null}
      {adding ? (
        <View style={{ gap: 8 }}>
          <TextField label={tr("wp4.lo.185")} value={action} onChangeText={setAction} />
          <SelectField label={tr("wp4.rpt.139")} value={responsible || null} options={[...(pool.data?.teachers.filter((t) => (t.id === v.teacher_id || v.participant_ids.includes(t.id)) && t.user_id).map((t) => ({ value: t.user_id ?? "", label: t.name })) ?? []), { value: v.author_id, label: v.author }]} onChange={setResponsible} placeholder={tr("wp4.wk.145")} />
          <DateField label={tr("wp4.lo.162")} value={due} onChange={setDue} />
          <TextField label={tr("wp4.wk.59")} value={expected} onChangeText={setExpected} />
          <StaffActions><Button title={tr("wp4.wk.146")} disabled={busy || !responsible || !due || action.length < 3 || expected.length < 3} onPress={() => run(() => rpc("sv3_recommendation_save", { _visit: v.id, _p: { responsible_id: responsible, due, action, expected_evidence: expected } }), tr("wp4.wk.147"), () => { setAdding(false); setAction(""); setDue(""); setExpected(""); setResponsible(""); reload(); })} /></StaffActions>
        </View>
      ) : null}
      {pending ? (
        <View style={{ gap: 8 }}>
          <TextField label={tr("wp4.wk.148")} value={update} onChangeText={setUpdate} multiline />
          <StaffActions><Button title={tr("wp4.wk.149")} disabled={busy || update.trim().length < 3} onPress={() => run(() => rpc("sv3_recommendation_act", { _id: pending.id, _rev: pending.rev, _state: pending.state, _text: update }), tr("wp4.wk.150"), () => { setPending(null); setUpdate(""); reload(); })} /><Button title={tr("wp4.wk.151")} variant="ghost" onPress={() => { setPending(null); setUpdate(""); }} /></StaffActions>
        </View>
      ) : null}
      {v.recommendations.map((r) => (
        <StaffRow key={r.id} icon={ClipboardCheck} tone={r.overdue ? "danger" : "muted"} title={`${ltr(r.no)}. ${r.action}`} lines={[tr("wp4.wk.152", { n1: ltr(r.due), n2: r.expected_evidence }), r.update_note ? tr("wp4.lo.174", { n1: r.update_note }) : null, r.verification_note ? tr("wp4.wk.153", { n1: r.verification_note }) : null, r.reason ? tr("wp4.sup.102", { n1: r.reason }) : null]} chips={[{ label: `${REC_STATE[r.state]}${r.overdue ? tr("wp4.wk.154") : ""}`, tone: r.overdue ? "danger" : "muted" }]}>
          <StaffActions>
            {r.can_update && r.state !== "completed" ? (<><Button title={tr("wp4.wk.60")} variant="secondary" onPress={() => setPending({ id: r.id, rev: r.rev, state: "ongoing" })} /><Button title={tr("wp4.wk.155")} onPress={() => setPending({ id: r.id, rev: r.rev, state: "submitted" })} /><Button title={tr("wp4.wk.156")} variant="ghost" onPress={() => setPending({ id: r.id, rev: r.rev, state: "blocked" })} /></>) : null}
            {r.can_verify && r.state === "submitted" ? <Button title={tr("wp4.wk.157")} onPress={() => setPending({ id: r.id, rev: r.rev, state: "completed" })} /> : null}
          </StaffActions>
        </StaffRow>
      ))}
    </View>
  );
}
