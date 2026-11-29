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
import { T } from "../../../../theme/teacher";
import { ltr, shareTable } from "../kit";
import { Filler } from "./Filler";
import { EvidencePanel } from "./Evidence";
import { ACTION_LABEL, fromRiyadh, missingFields, REC_STATUS, riyadhParts, riyadhText, type SvAssignment, type SvForm, type SvMe, type SvRecord, type SvRecordFull } from "./model";

type Pool = { teachers: { id: string; name: string; user_id: string | null }[]; courses: { id: string; name: string; section_id: string; subject_id: string; teacher_ids: string[] | null }[]; years: { id: string; name: string }[]; terms: { id: string; name: string; year_id: string }[]; periods: { id: string; name: string; start: string; end: string }[] };
type Plan = SvRecord & { record_id: string; kind: "annual" | "term" | "weekly"; parent_id: string | null; year_id: string | null; term_id: string | null; execution: string; data: Record<string, unknown> };
type Visit = { id: string; school_id: string; school: string; author_id: string; author: string; teacher_id: string; teacher: string; course_id: string; course: string; period_id: string | null; plan_id: string | null; record_id: string | null; kind: "classroom" | "peer"; starts_at: string; ends_at: string; purpose: string; focus: string; participant_ids: string[]; state: "scheduled" | "executed" | "cancelled"; reason: string | null; timetable_verified: boolean; rev: number; can_work: boolean; can_document: boolean; documentation_status: string | null; teacher_ack_at: string | null };
type Rec = { id: string; no: number; action: string; responsible_id: string; due: string; expected_evidence: string; state: string; update_note: string | null; verification_note: string | null; reason: string | null; rev: number; can_update: boolean; can_verify: boolean; overdue: boolean };
type VisitFull = Visit & { recommendations: Rec[]; reflections: { teacher_id: string; teacher: string; reflection: string }[]; events: { action: string; actor: string; at: string; details: Record<string, unknown> }[] };
const PLAN_KIND: Record<string, string> = { annual: "خطة عامة للعام", term: "خطة فصلية", weekly: "جدول أسبوعي" };
const EXECUTION: Record<string, string> = { not_started: "لم تبدأ", ongoing: "جارية", completed: "مكتملة", blocked: "متعذرة" };
const VISIT_STATE: Record<string, string> = { scheduled: "مجدولة", executed: "منفذة", cancelled: "ملغاة" };
const REC_STATE: Record<string, string> = { ...EXECUTION, submitted: "مقدمة للتحقق" };
const ACTION_STATE: Record<string, string> = { not_started: "لم يبدأ", ongoing: "جارٍ", submitted: "مقدَّم للتحقق", completed: "مكتمل (متحقق منه)", blocked: "متعذر" };
const day = (iso: string) => new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(0, 10);
const tone = (s: string): StaffTone => (s === "approved" || s === "executed" ? "mint" : s === "needs_info" || s === "cancelled" ? "danger" : s === "submitted" || s === "scheduled" ? "blue" : "muted");

export function PlansVisits({ org, me, openRecord, initialView, initialCal, initialOpen }: { org: string; me: SvMe; openRecord: (id: string) => void; initialView?: "plans" | "visits"; initialCal?: "list" | "week" | "month"; initialOpen?: string }) {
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
      <SChips items={[{ key: "plans", label: "الخطط" }, { key: "visits", label: "الزيارات" }]} value={view} onChange={(v) => { setView(v); setState(""); setKind(""); }} label="الخطط والزيارات" />
      <MyActions org={org} />
      {ind.data ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>توصيات مفتوحة: {ltr(ind.data.open)} · متأخرة: {ltr(ind.data.overdue)} · مقدمة للتحقق: {ltr(ind.data.submitted)} · متحقق منها: {ltr(ind.data.verified)}</AppText> : null}
      {canCreate ? <StaffActions><Button title={view === "plans" ? "خطة جديدة" : "جدولة زيارة"} onPress={() => setOpen("new")} /></StaffActions> : null}
      <SSearch value={search} onChange={setSearch} placeholder="بحث بالمعلم أو المقرر أو العنوان" label="بحث الخطط والزيارات" />
      <SelectField label="الفرع" value={school} options={[{ value: "", label: "كل الفروع المتاحة" }, ...me.schools.map((s) => ({ value: s.id, label: s.name }))]} onChange={setSchool} />
      <SelectField label="الحالة" value={state} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(view === "plans" ? REC_STATUS : VISIT_STATE).map(([value, label]) => ({ value, label }))]} onChange={setState} />
      <SelectField label="النوع" value={kind} options={[{ value: "", label: "كل الأنواع" }, ...Object.entries(view === "plans" ? PLAN_KIND : { classroom: "صفية", peer: "تبادلية" }).map(([value, label]) => ({ value, label }))]} onChange={setKind} />
      <DateField label="من تاريخ" value={from} onChange={setFrom} placeholder="اختياري" />
      <DateField label="إلى تاريخ" value={to} onChange={setTo} placeholder="اختياري" />
      {view === "visits" ? <SChips items={[{ key: "list", label: "قائمة" }, { key: "week", label: "أسبوع" }, { key: "month", label: "شهر" }]} value={cal} onChange={(v) => setCal(v as "list" | "week" | "month")} label="عرض الزيارات" /> : null}
      {view === "visits" && cal !== "list" ? <DateField label="التاريخ المرجعي للتقويم" value={anchor} onChange={setAnchor} /> : null}
      {view === "visits" && cal !== "list" ? (
        <View style={{ gap: 6 }}>
          {calendarDays(anchor, cal).map((d) => { const dv = vs.filter((v) => dayOf(v.starts_at) === d); return (
            <View key={d} style={{ gap: 4, borderTopWidth: 1, borderColor: "#D6ECE3", paddingTop: 6 }}>
              <AppText color={T.ink} style={{ fontWeight: "700", fontSize: 12.5 }}>{ltr(d)}</AppText>
              {dv.map((v) => <StaffRow key={v.id} icon={CalendarDays} tone={tone(v.state)} title={v.teacher} lines={[v.purpose]} onPress={() => setOpen(v.id)} />)}
            </View>); })}
        </View>
      ) : view === "plans" ? (
        <StaffList loading={plans.loading} error={plans.error} rows={pl} emptyTitle="لا خطط في هذا النطاق" onRetry={plans.reload} render={(r) => (
          <StaffRow key={r.id} icon={ClipboardCheck} tone={tone(r.status)} title={r.title} onPress={() => setOpen(r.id)} lines={[`${r.school} · ${PLAN_KIND[r.kind]}`, `التنفيذ: ${EXECUTION[r.execution] ?? r.execution}`]} chips={[{ label: REC_STATUS[r.status], tone: tone(r.status) }]} />
        )} />
      ) : (
        <StaffList loading={visits.loading} error={visits.error} rows={vs} emptyTitle="لا زيارات في هذا النطاق" onRetry={visits.reload} render={(r) => (
          <StaffRow key={r.id} icon={CalendarDays} tone={tone(r.state)} title={r.purpose} onPress={() => setOpen(r.id)} lines={[`${r.school} · ${r.teacher}`, riyadhText(r.starts_at), r.timetable_verified ? "الحصة مطابقة للجدول" : "تعذر التحقق من التعارض"]} chips={[{ label: VISIT_STATE[r.state], tone: tone(r.state) }, ...(r.documentation_status ? [{ label: `التوثيق: ${REC_STATUS[r.documentation_status as keyof typeof REC_STATUS]}`, tone: "muted" as StaffTone }] : [])]} />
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
const IMPACT_L: Record<string, string> = { not_measured: "لم يُقس الأثر بعد", not_met: "لم يتحقق الأثر", partial: "تحقق جزئيًا بدليل", met: "تحقق بدليل" };
const impactLine = (impact: string, ev: string | null | undefined) => (impact === "not_measured" ? IMPACT_L.not_measured : `${IMPACT_L[impact] ?? impact} — الدليل: ${ev?.trim() || "—"}`);

const RLABEL: Record<string, string> = { goal: "وصف الهدف", indicator: "مؤشر التحقق", baseline: "خط الأساس", target: "المستهدف", owner: "المسؤول", due: "الموعد", action: "الإجراء", evidence: "الشاهد المتوقع", text: "التوصية", follow_due: "موعد المتابعة" };
const REVENT: Record<string, string> = { ...ACTION_LABEL, schedule: "جدولة", reschedule: "إعادة جدولة", execute: "تنفيذ", recommendation: "إضافة توصية", recommendation_state: "تحديث توصية", attachment: "إرفاق شاهد", followup: "جلسة متابعة", reflection: "تأمل مشارك" };
/** Mirrors web work-report.ts planReport: exported through the system Share sheet as text. */
function planReport(plan: Plan, record: SvRecordFull) {
  const rows: (string | number)[][] = [["النطاق", "نوع الخطة", PLAN_KIND[plan.kind]], ["النطاق", "حالة الاعتماد", REC_STATUS[plan.status]], ["النطاق", "التنفيذ", EXECUTION[plan.execution] ?? plan.execution], ["النطاق", "إصدار النموذج", plan.form_version]];
  for (const section of record.form_snapshot.spec.sections) for (const field of section.fields) {
    const value = record.data[field.key];
    if (Array.isArray(value)) for (const [i, item] of value.entries()) {
      if (item && typeof item === "object") for (const [key, cell] of Object.entries(item)) rows.push([field.label, `${i + 1}. ${RLABEL[key] ?? key}`, String(cell ?? "")]);
      else rows.push([field.label, String(i + 1), String(item ?? "")]);
    } else rows.push([section.title, field.label, String(value ?? "—")]);
  }
  for (const e of record.events) rows.push(["سجل الإجراءات", REVENT[e.action] ?? e.action, `${e.actor} · ${riyadhText(e.at)}`]);
  return { title: `تقرير الخطة — ${plan.title}`, filters: [plan.school, PLAN_KIND[plan.kind], "اعتماد الخطة مستقل عن تقدم التنفيذ"], headers: ["القسم", "البند", "القيمة"], rows };
}
function visitReport(v: VisitFull, record: SvRecordFull | null, sessions: { held_on: string; notes: string; evidence: string | null; impact: string; author: string }[]) {
  const rows: (string | number)[][] = [["الملخص", "المعلم", v.teacher], ["الملخص", "المقرر", v.course], ["الملخص", "الهدف", v.purpose], ["الملخص", "المحور", v.focus], ["الملخص", "الموعد", riyadhText(v.starts_at)], ["الملخص", "التنفيذ", VISIT_STATE[v.state]], ["الملخص", "اعتماد التوثيق", v.documentation_status ? REC_STATUS[v.documentation_status as keyof typeof REC_STATUS] : "لم يبدأ"], ["الملخص", "اطلاع المعلم", v.teacher_ack_at ? riyadhText(v.teacher_ack_at) : "لم يسجل"], ["الملخص", "الجدول المدرسي", v.timetable_verified ? "الحصة مطابقة للجدول" : "التعارض غير متحقق"]];
  if (v.reason) rows.push(["الملخص", "السبب", v.reason]);
  for (const r of v.recommendations) rows.push([`توصية ${r.no}`, "الإجراء", r.action], [`توصية ${r.no}`, "الموعد والحالة", `${r.due} · ${REC_STATE[r.state] ?? r.state}${r.overdue ? " · متأخرة" : ""}`], [`توصية ${r.no}`, "الدليل المتوقع", r.expected_evidence], [`توصية ${r.no}`, "تحديث التنفيذ", r.update_note ?? "—"], [`توصية ${r.no}`, "التحقق", r.verification_note ?? "—"]);
  for (const r of v.reflections) rows.push(["التأمل", r.teacher, r.reflection]);
  for (const e of v.events) rows.push(["سجل الإجراءات", REVENT[e.action] ?? e.action, `${e.actor} · ${riyadhText(e.at)}`]);
  if (record) for (const section of record.form_snapshot.spec.sections) for (const field of section.fields) {
    const value = record.data[field.key];
    if (field.type === "indicators" && value && typeof value === "object") {
      for (const item of field.items ?? []) { const en = (value as Record<string, { state?: string; level?: string; reason?: string }>)[item.code]; rows.push(["نموذج الزيارة", item.label, en?.state === "nl" ? "لم يُلاحظ" : en?.state === "na" ? `لا ينطبق — ${en.reason ?? ""}` : en?.level ?? "—"]); }
    } else if (Array.isArray(value)) for (const [i, row] of value.entries()) rows.push(["نموذج الزيارة", `${field.label} ${i + 1}`, row && typeof row === "object" ? Object.entries(row).map(([k, x]) => `${RLABEL[k] ?? k}: ${String(x ?? "")}`).join(" · ") : String(row)]);
    else rows.push(["نموذج الزيارة", field.label, field.type === "datetime" ? riyadhText(typeof value === "string" ? value : null) : String(value ?? "—")]);
  }
  for (const s of sessions) rows.push(["جلسة متابعة", `${s.held_on} · ${s.author}`, `${s.notes} · ${impactLine(s.impact, s.evidence)}`]);
  return { title: `تقرير الزيارة — ${v.teacher}`, filters: [v.school, riyadhText(v.starts_at), v.course, "التنفيذ واعتماد التوثيق واطلاع المعلم حالات مستقلة؛ التقرير ضمن نطاق الاطلاع الحالي"], headers: ["القسم", "البند", "القيمة"], rows };
}

function Followups({ v, reload }: { v: VisitFull; reload: () => void }) {
  const [rec, setRec] = useState(""); const [date, setDate] = useState(""); const [notes, setNotes] = useState(""); const [impact, setImpact] = useState("not_measured"); const [evidence, setEvidence] = useState(""); const [shared, setShared] = useState(false);
  const q = useLoad(() => rpc<{ id: string; held_on: string; notes: string; evidence: string; impact: string; author: string }[]>("sv3_followup_list", { _visit: v.id }), [v.id, v.rev]);
  const { busy, run, node } = useRunner();
  const needEv = impact !== "not_measured" && evidence.trim().length < 3;
  return (
    <View style={{ gap: 8 }}>
      <SSection title="جلسات المتابعة والأثر" />
      {node}
      {v.can_work ? (<>
        <SelectField label="توصية جلسة المتابعة" value={rec} options={[{ value: "", label: "اختر التوصية" }, ...v.recommendations.map((r) => ({ value: r.id, label: `${r.no}. ${r.action}` }))]} onChange={setRec} />
        <DateField label="موعد جلسة المتابعة" value={date} onChange={setDate} />
        <TextField label="ملاحظة المتابعة" value={notes} onChangeText={setNotes} multiline />
        <SelectField label="تحقق أثر التوصية" value={impact} options={Object.entries(IMPACT_L).map(([value, label]) => ({ value, label }))} onChange={setImpact} />
        <TextField label="دليل الأثر" value={evidence} onChangeText={setEvidence} />
        <SChips items={[{ key: "n", label: "الجلسة غير مشاركة" }, { key: "y", label: "مشاركة الجلسة مع المعني بالتوصية" }]} value={shared ? "y" : "n"} onChange={(x) => setShared(x === "y")} label="مشاركة الجلسة" />
        {needEv ? <Notice tone="error">اختيار حالة أثر يحتاج دليلًا موثقًا؛ لا يُستنتج التحسن أو عدمه دون دليل. اختر «لم يُقس الأثر بعد» إن لم يتوفر.</Notice> : null}
        <StaffActions><Button title="حفظ جلسة متابعة" disabled={busy || !rec || !date || notes.length < 3 || needEv} onPress={() => run(() => rpc("sv3_followup_save", { _recommendation: rec, _p: { held_on: date, notes, evidence, impact, teacher_visible: shared } }), "حُفظت جلسة المتابعة", () => { setNotes(""); setEvidence(""); setImpact("not_measured"); q.reload(); reload(); })} /></StaffActions>
      </>) : null}
      {q.error ? <Notice tone="error">تعذر تحميل جلسات المتابعة</Notice> : null}
      {(q.data ?? []).map((x) => <AppText key={x.id} color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{ltr(x.held_on)} · {x.author} — {x.notes} · {impactLine(x.impact, x.evidence)}</AppText>)}
    </View>
  );
}

function Handover({ v, me, org, reload }: { v: VisitFull; me: SvMe; org: string; reload: () => void }) {
  const [to, setTo] = useState("me"); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const allowed = me.owner || me.schools.some((s) => s.id === v.school_id && s.principal);
  const q = useLoad(() => (allowed ? rpc<SvAssignment[]>("sv_asg_list", { _org: org }) : Promise.resolve([] as SvAssignment[])), [org, allowed]);
  if (!allowed || !v.recommendations.some((r) => r.state !== "completed")) return null;
  const list = (q.data ?? []).filter((a) => a.state === "current" && a.school_id === v.school_id && a.teacher_ids.includes(v.teacher_id));
  return (
    <View style={{ gap: 8 }}>
      {node}{ask.node}
      <SelectField label="مستلم متابعة التوصيات" value={to} options={[{ value: "me", label: "أنا — متابعة إدارية" }, ...list.map((a) => ({ value: a.id, label: a.supervisor }))]} onChange={setTo} />
      <StaffActions><Button title="تسليم التوصيات المفتوحة" variant="secondary" disabled={busy} onPress={async () => {
        const reason = await ask.askText({ title: "سبب تسليم التوصيات المفتوحة", label: "السبب", required: true, text: true }); if (!reason) return;
        const a = list.find((x) => x.id === to); const uid = a?.supervisor_id ?? (await supabase.auth.getUser()).data.user?.id; if (!uid) return;
        await run(() => rpc("sv3_followup_handover", { _visit: v.id, _to: uid, _assignment: a?.id ?? null, _rev: v.rev, _reason: reason }), "سُلّمت المتابعة مع حفظ صاحب السجل", reload);
      }} /></StaffActions>
    </View>
  );
}

function MyActions({ org }: { org: string }) {
  const q = useLoad(() => rpc<Mine[]>("sv3_my_actions", { _org: org }), [org]);
  const [edit, setEdit] = useState<{ key: string; state: string; note: string } | null>(null);
  const { busy, run, node } = useRunner();
  if (!q.data?.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <SSection title="أنشطتي في الخطط المعتمدة" />
      {node}
      {q.data.map((m) => {
        const key = `${m.record_id}:${m.index}`;
        return (
          <StaffRow key={key} icon={ClipboardCheck} title={m.action} lines={[`${m.state ? ACTION_STATE[m.state] : "لم يبدأ"}${m.due ? ` · ${m.due}` : ""}`, m.evidence ? `الشاهد المتوقع: ${m.evidence}` : null]}>
            {m.state === "completed" ? null : edit?.key === key ? (
              <View style={{ gap: 8 }}>
                <SelectField label="الحالة" value={edit.state} options={["not_started", "ongoing", "submitted", "blocked"].map((k) => ({ value: k, label: ACTION_STATE[k]! }))} onChange={(v) => setEdit({ ...edit, state: v })} />
                <TextField label="دليل أو سبب" value={edit.note} onChangeText={(v) => setEdit({ ...edit, note: v })} multiline />
                <StaffActions><Button title="حفظ" disabled={busy} onPress={() => run(() => rpc("sv3_plan_progress_save", { _record: m.record_id, _index: m.index, _state: edit.state, _note: edit.note }), "سُجّل تقدم نشاطك", () => { setEdit(null); q.reload(); })} /><Button title="إلغاء" variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
              </View>
            ) : <StaffActions><Button title="تحديث نشاطي" variant="secondary" onPress={() => setEdit({ key, state: m.state && m.state !== "not_started" ? m.state : "ongoing", note: "" })} /></StaffActions>}
          </StaffRow>
        );
      })}
    </View>
  );
}

function PlanEditor({ org, me, plan, plans, onBack, openRecord }: { org: string; me: SvMe; plan?: Plan | undefined; plans: Plan[]; onBack: () => void; openRecord: (id: string) => void }) {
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
  const people = [...(pool.data?.teachers.filter((t) => t.user_id).map((t) => ({ id: t.user_id ?? "", name: t.name })) ?? []), ...(uid.data ? [{ id: uid.data, name: "أنا" }] : [])];
  async function save(submit: boolean) {
    if (!spec) return;
    if (submit) { const m = missingFields(spec, data); if (m.length) { setMsg({ tone: "error", t: `أكمل قبل الإرسال: ${m.join("، ")}` }); return; } if (!(await ask.confirm("إرسال الخطة للمراجعة؟", undefined, "إرسال"))) return; }
    await run(async () => {
      const id = await rpc<string>("sv3_plan_save", { _id: copying ? null : plan?.id ?? null, _rev: copying ? null : plan?.rev ?? null, _p: { school_id: school, kind, year_id: year || null, term_id: term || null, parent_id: parent || null, data } });
      if (submit) { const g = await rpc<{ rev: number }>("sv_rec_get", { _id: id }); await rpc("sv_rec_act", { _id: id, _rev: g.rev, _action: "submit", _text: null }); }
    }, submit ? "أُرسلت الخطة للمراجعة" : "حُفظت مسودة الخطة", onBack);
  }
  const copyData = () => { const c = JSON.parse(JSON.stringify(plan?.data ?? {})) as Record<string, unknown>; delete c["period_from"]; delete c["period_to"]; if (Array.isArray(c["goals"])) c["goals"] = (c["goals"] as Record<string, unknown>[]).map((r) => ({ goal: r["goal"] ?? "", indicator: r["indicator"] ?? "", baseline: r["baseline"] ?? "", target: r["target"] ?? "", owner: "", due: "" })); c["actions"] = (Array.isArray(c["actions"]) ? (c["actions"] as Record<string, unknown>[]) : []).map((r) => ({ action: r["action"] ?? "", owner: "", due: "", evidence: r["evidence"] ?? "" })); return c; };
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title="العودة إلى الخطط" variant="ghost" onPress={onBack} /></StaffActions>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17 }}>{plan && !copying ? plan.title : "خطة إشرافية جديدة"}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>{plan && !copying ? `${REC_STATUS[plan.status]} · التنفيذ: ${EXECUTION[plan.execution]} · إصدار النموذج ${ltr(plan.form_version)}` : "مسودة"}</AppText>
      {node}
      {!editable && plan ? <StaffActions><Button title="المراجعة والاعتماد وسجل التغيير" onPress={() => openRecord(plan.id)} /><Button title="نسخ كمسودة جديدة" variant="secondary" onPress={() => { setData(copyData()); setYear(""); setTerm(""); setParent(""); setCopying(true); }} /></StaffActions> : null}
      {plan?.status === "approved" && !copying ? (
        <>
          <StaffActions><Button title="مراجعة جديدة مع حفظ النسخة المعتمدة" variant="secondary" onPress={async () => { const reason = await ask.askText({ title: "سبب مراجعة الخطة المعتمدة", label: "السبب", required: true, text: true }); if (reason) run(() => rpc("sv3_plan_revision", { _id: plan.id, _rev: plan.rev, _reason: reason }), "أُنشئت مراجعة جديدة", onBack); }} /></StaffActions>
          <SelectField label="تقدم التنفيذ" value={plan.execution} options={Object.entries(EXECUTION).map(([value, label]) => ({ value, label }))} onChange={(v) => run(() => rpc("sv3_plan_execution", { _id: plan.id, _rev: plan.rev, _state: v }), "حُدث التنفيذ دون تغيير الاعتماد", onBack)} />
        </>
      ) : null}
      <SelectField label="الفرع" value={school || null} options={(editable ? schools : me.schools).map((s) => ({ value: s.id, label: s.name }))} onChange={plan && !copying ? () => undefined : (v) => { setSchool(v); setYear(""); setTerm(""); setParent(""); }} />
      <SelectField label="نوع الخطة" value={kind} options={Object.entries(PLAN_KIND).map(([value, label]) => ({ value, label }))} onChange={editable ? (v) => { setKind(v as Plan["kind"]); setParent(""); } : () => undefined} />
      <SelectField label="العام الدراسي" value={year || null} options={(pool.data?.years ?? []).map((y) => ({ value: y.id, label: y.name }))} onChange={editable ? (v) => { setYear(v); setTerm(""); } : () => undefined} placeholder="اختر العام" />
      {kind !== "annual" ? (
        <>
          <SelectField label="الفصل" value={term || null} options={(pool.data?.terms ?? []).filter((t) => t.year_id === year).map((t) => ({ value: t.id, label: t.name }))} onChange={editable ? setTerm : () => undefined} placeholder="اختر الفصل" />
          <SelectField label="الخطة الأصل" value={parent || null} options={plans.filter((p) => p.school_id === school && p.kind === (kind === "term" ? "annual" : "term") && p.id !== plan?.id).map((p) => ({ value: p.id, label: `${p.title} — ${String(p.data["period_from"] ?? "")}` }))} onChange={editable ? (v) => { setParent(v); const p = plans.find((x) => x.id === v); if (p) { setYear(p.year_id ?? ""); setTerm(p.term_id ?? ""); setData((d) => ({ ...p.data, ...d })); } } : () => undefined} placeholder="اختر الخطة الأصل" />
        </>
      ) : null}
      {pool.error && editable ? <Notice tone="error">تعذر تحميل بيانات الفرع</Notice> : null}
      {!spec ? <Notice tone="info">اعتمد نموذج «خطة التحسين الإشرافية» للمؤسسة من مكتبة النماذج أولًا.</Notice> : <Filler spec={spec} data={data} onChange={setData} people={people} readOnly={!editable} />}
      {plan?.status === "approved" && !copying ? <ActionProgress plan={plan.id} actions={(Array.isArray(plan.data["actions"]) ? plan.data["actions"] : []) as Record<string, unknown>[]} /> : null}
      {plan && !copying ? <StaffActions><Button title="تقرير الخطة (مشاركة)" variant="secondary" disabled={!record.data} onPress={() => { if (record.data) { const r = planReport(plan, record.data); void shareTable(r.title, r.filters, r.headers, r.rows); } }} /></StaffActions> : null}
      {plan && !copying ? <EvidencePanel plan={plan.id} canWork={plan.can_work} /> : null}
      {editable ? <StaffActions><Button title="حفظ مسودة" variant="secondary" disabled={busy || !spec} onPress={() => save(false)} /><Button title="إرسال للمراجعة" disabled={busy || !spec} onPress={() => save(true)} />{plan && !copying ? <Button title="فتح سجل المراجعة" variant="ghost" onPress={() => openRecord(plan.id)} /> : null}</StaffActions> : null}
      {ask.node}
    </View>
  );
}

function ActionProgress({ plan, actions }: { plan: string; actions: Record<string, unknown>[] }) {
  const list = useLoad(() => rpc<{ index: number; state: string; note: string | null; actor: string; at: string }[]>("sv3_plan_progress_list", { _record: plan }), [plan]);
  const [edit, setEdit] = useState<{ index: number; state: string; note: string } | null>(null);
  const { busy, run, node } = useRunner();
  if (!actions.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <SSection title="تنفيذ الأنشطة بعد الاعتماد" />
      <AppText color={T.text2} style={{ fontSize: 12 }}>اعتماد الخطة منفصل عن تنفيذها؛ «مكتمل» يسجله المخوّل بعد التحقق، ولا يتحقق مسؤول النشاط من نشاطه.</AppText>
      {node}
      {actions.map((a, i) => {
        const last = (list.data ?? []).filter((e) => e.index === i)[0];
        return (
          <StaffRow key={i} icon={ClipboardCheck} title={`${ltr(i + 1)}. ${String(a["action"] ?? "")}`} lines={[last ? ACTION_STATE[last.state] : "لا تحديث بعد", last?.note ? `${last.note} — ${last.actor}` : null]}>
            {edit?.index === i ? (
              <View style={{ gap: 8 }}>
                <SelectField label="الحالة" value={edit.state} options={Object.entries(ACTION_STATE).map(([value, label]) => ({ value, label }))} onChange={(v) => setEdit({ ...edit, state: v })} />
                <TextField label="دليل أو سبب" value={edit.note} onChangeText={(v) => setEdit({ ...edit, note: v })} multiline />
                <StaffActions><Button title="حفظ التقدم" disabled={busy} onPress={() => run(() => rpc("sv3_plan_progress_save", { _record: plan, _index: i, _state: edit.state, _note: edit.note }), "سُجّل تقدم النشاط دون تغيير الخطة المعتمدة", () => { setEdit(null); list.reload(); })} /><Button title="إلغاء" variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
              </View>
            ) : <StaffActions><Button title={`تحديث النشاط ${ltr(i + 1)}`} variant="secondary" onPress={() => setEdit({ index: i, state: last?.state ?? "ongoing", note: "" })} /></StaffActions>}
          </StaffRow>
        );
      })}
    </View>
  );
}

function VisitEditor({ me, plans, visit, onDone }: { me: SvMe; plans: Plan[]; visit?: Visit | undefined; onDone: (id?: string) => void }) {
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
      <StaffActions><Button title="العودة" variant="ghost" onPress={() => onDone()} /></StaffActions>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17 }}>{visit ? "إعادة جدولة الزيارة" : "جدولة زيارة"}</AppText>
      {node}
      <SelectField label="الفرع" value={school || null} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={visit ? () => undefined : (v) => { setSchool(v); setTeacher(""); setCourse(""); }} />
      <SelectField label="المعلم" value={teacher || null} options={(pool.data?.teachers ?? []).map((t) => ({ value: t.id, label: t.name }))} onChange={(v) => { setTeacher(v); setCourse(""); setPeriod(""); }} placeholder="اختر المعلم" />
      <SelectField label="المقرر والصف والشعبة" value={course || null} options={(pool.data?.courses ?? []).filter((c) => c.teacher_ids?.includes(teacher)).map((c) => ({ value: c.id, label: c.name }))} onChange={(v) => { setCourse(v); setPeriod(""); }} placeholder="اختر المقرر" />
      <SelectField label="نوع الزيارة" value={kind} options={[{ value: "classroom", label: "زيارة صفية" }, { value: "peer", label: "زيارة تبادلية" }]} onChange={(v) => setKind(v as Visit["kind"])} />
      <DateField label="التاريخ" value={date} onChange={(v) => { setDate(v); setPeriod(""); }} />
      <SelectField label="الحصة المتاحة" value={period || null} options={(slots.data ?? []).map((s) => ({ value: s.period_id, label: `${s.name} — ${riyadhParts(s.starts_at).time}` }))} onChange={(v) => { setPeriod(v); const s = slots.data?.find((x) => x.period_id === v); if (s) { setSt(riyadhParts(s.starts_at).time); setEn(riyadhParts(s.ends_at).time); } }} placeholder="تحديد الوقت" />
      <TimeField showLabel label="البداية (الرياض)" value={st} onChange={(v) => { setSt(v); setPeriod(""); }} />
      <TimeField showLabel label="النهاية (الرياض)" value={en} onChange={(v) => { setEn(v); setPeriod(""); }} />
      <SelectField label="الخطة المرتبطة" value={plan} options={[{ value: "", label: "دون خطة" }, ...plans.filter((p) => p.school_id === school).map((p) => ({ value: p.id, label: p.title }))]} onChange={setPlan} />
      <TextField label="هدف الزيارة" value={purpose} onChangeText={setPurpose} />
      <TextField label="محور الزيارة" value={focus} onChangeText={setFocus} multiline />
      {kind === "peer" ? (pool.data?.teachers.filter((t) => t.id !== teacher && t.user_id) ?? []).map((t) => <SChips key={t.id} items={[{ key: "n", label: `${t.name}: غير مشارك` }, { key: "y", label: "مشارك" }]} value={peers.includes(t.id) ? "y" : "n"} onChange={(v) => setPeers(v === "y" ? [...peers, t.id] : peers.filter((x) => x !== t.id))} label={`مشاركة ${t.name}`} />) : null}
      {visit ? <TextField label="سبب إعادة الجدولة" value={reason} onChangeText={setReason} multiline /> : null}
      {!slots.data?.length && teacher && course ? <AppText color={T.text2} style={{ fontSize: 12 }}>تعذر التحقق من التعارض</AppText> : null}
      <StaffActions><Button title={visit ? "حفظ إعادة الجدولة" : "حفظ الزيارة"} disabled={busy || !teacher || !course || !st || !en || purpose.trim().length < 3} onPress={() => run(async () => { const id = await rpc<string>("sv3_visit_save", { _id: visit?.id ?? null, _rev: visit?.rev ?? null, _p: { school_id: school, teacher_id: teacher, course_id: course, kind, plan_id: plan || null, participant_ids: peers, starts_at: fromRiyadh(date, st), ends_at: fromRiyadh(date, en), period_id: period || null, purpose, focus, reason } }); onDone(id); }, visit ? "حُفظت إعادة الجدولة والتاريخ السابق" : "جُدولت الزيارة")} /></StaffActions>
    </View>
  );
}

function VisitDetail({ id, org, me, plans, onBack, openRecord }: { id: string; org: string; me: SvMe; plans: Plan[]; onBack: () => void; openRecord: (id: string) => void }) {
  const q = useLoad(() => rpc<VisitFull>("sv3_visit_get", { _id: id }), [id]);
  const [edit, setEdit] = useState(false); const [reflection, setReflection] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const v = q.data;
  if (!v) return <View style={{ gap: 8 }}><StaffActions><Button title="العودة" variant="ghost" onPress={onBack} /></StaffActions>{q.loading ? <Notice tone="info">جارٍ التحميل…</Notice> : <Notice tone="error">تعذر فتح الزيارة (قد لا تكون ضمن نطاقك)</Notice>}</View>;
  if (edit) return <VisitEditor me={me} plans={plans} visit={v} onDone={() => { setEdit(false); q.reload(); }} />;
  const act = async (action: string) => {
    const text = action === "cancel" ? await ask.askText({ title: "سبب إلغاء الزيارة", label: "السبب", required: true }) : null; if (action === "cancel" && !text) return;
    await run(async () => { const r = await rpc<string | null>("sv3_visit_act", { _id: id, _rev: v.rev, _action: action, _text: text }); q.reload(); if (r) openRecord(r); }, "تم");
  };
  return (
    <View style={{ gap: 10 }}>
      <StaffActions><Button title="العودة إلى الزيارات" variant="ghost" onPress={onBack} /></StaffActions>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17 }}>{v.purpose}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{v.school} · {v.teacher} · {v.course}{"\n"}{riyadhText(v.starts_at)} — {VISIT_STATE[v.state]}{"\n"}اعتماد التوثيق: {v.documentation_status ? REC_STATUS[v.documentation_status as keyof typeof REC_STATUS] : "لم يبدأ"} · اطلاع المعلم: {v.teacher_ack_at ? riyadhText(v.teacher_ack_at) : "لم يسجل بعد"}</AppText>
      {v.focus ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{v.focus}</AppText> : null}
      <AppText color={T.text2} style={{ fontSize: 12 }}>{v.timetable_verified ? "الحصة مطابقة للجدول المدرسي" : "تعذر التحقق من التعارض"}{v.reason ? ` · السبب: ${v.reason}` : ""}</AppText>
      {node}
      {v.can_work && v.state === "scheduled" ? <StaffActions><Button title="تنفيذ وفتح التوثيق" disabled={busy} onPress={() => act("execute")} /><Button title="إعادة الجدولة" variant="secondary" onPress={() => setEdit(true)} /><Button title="إلغاء بسبب" variant="secondary" disabled={busy} onPress={() => act("cancel")} /></StaffActions> : null}
      {v.record_id && v.can_document ? <StaffActions><Button title="فتح النموذج المثبت والمراجعة واطلاع المعلم" variant="secondary" onPress={() => openRecord(v.record_id ?? "")} /></StaffActions> : null}
      {v.kind === "peer" && !v.can_work && v.state === "executed" ? (
        <>
          <TextField label="تأملي في الزيارة" value={reflection} onChangeText={setReflection} multiline />
          <StaffActions><Button title="حفظ التأمل" disabled={reflection.trim().length < 3} onPress={() => run(() => rpc("sv3_reflection_save", { _visit: id, _text: reflection }), "حُفظ التأمل", () => { setReflection(""); q.reload(); })} /></StaffActions>
        </>
      ) : null}
      {v.reflections.map((r) => <AppText key={r.teacher_id} color={T.ink} style={{ fontSize: 13 }}>{r.teacher}: {r.reflection}</AppText>)}
      <Recs v={v} reload={q.reload} org={org} />
      <Followups v={v} reload={q.reload} />
      <EvidencePanel visit={id} canWork={v.can_work} recommendations={v.recommendations} />
      <Handover v={v} me={me} org={org} reload={q.reload} />
      <StaffActions><Button title="تقرير الزيارة (مشاركة)" variant="secondary" onPress={() => void run(async () => { const rec = v.record_id && v.can_document ? await rpc<SvRecordFull>("sv_rec_get", { _id: v.record_id }).catch(() => null) : null; const fu = await rpc<{ held_on: string; notes: string; evidence: string | null; impact: string; author: string }[]>("sv3_followup_list", { _visit: v.id }); const r = visitReport(v, rec, fu); await shareTable(r.title, r.filters, r.headers, r.rows); }, "جُهّز التقرير")} /></StaffActions>
      <SSection title={`سجل الإجراءات (${ltr(v.events.length)})`} />
      {v.events.map((e, i) => <AppText key={i} color={T.text2} style={{ fontSize: 12 }}>{({ schedule: "جدولة", reschedule: "إعادة جدولة", execute: "تنفيذ", cancel: "إلغاء", recommendation: "إضافة توصية", recommendation_state: "تحديث توصية", attachment: "إرفاق شاهد", followup: "جلسة متابعة", reflection: "تأمل مشارك" } as Record<string, string>)[e.action] ?? e.action} · {e.actor} · {riyadhText(e.at)}{typeof e.details?.["reason"] === "string" ? ` — ${e.details["reason"]}` : ""}</AppText>)}
      {ask.node}
    </View>
  );
}

function Recs({ v, reload }: { v: VisitFull; reload: () => void; org: string }) {
  const [adding, setAdding] = useState(false); const [action, setAction] = useState(""); const [due, setDue] = useState(""); const [expected, setExpected] = useState(""); const [responsible, setResponsible] = useState("");
  const [pending, setPending] = useState<{ id: string; rev: number; state: string } | null>(null); const [update, setUpdate] = useState("");
  const pool = useLoad(() => (v.can_work && adding ? rpc<Pool>("sv3_pool", { _school: v.school_id }) : Promise.resolve(null)), [adding]);
  const { busy, run, node } = useRunner();
  return (
    <View style={{ gap: 8 }}>
      <SSection title={`التوصيات (${ltr(v.recommendations.length)})`} />
      {node}
      {v.can_work && v.state === "executed" ? <StaffActions><Button title="توصية جديدة" variant="secondary" onPress={() => setAdding(!adding)} /></StaffActions> : null}
      {adding ? (
        <View style={{ gap: 8 }}>
          <TextField label="الإجراء" value={action} onChangeText={setAction} />
          <SelectField label="المسؤول" value={responsible || null} options={[...(pool.data?.teachers.filter((t) => (t.id === v.teacher_id || v.participant_ids.includes(t.id)) && t.user_id).map((t) => ({ value: t.user_id ?? "", label: t.name })) ?? []), { value: v.author_id, label: v.author }]} onChange={setResponsible} placeholder="اختر المسؤول" />
          <DateField label="الموعد" value={due} onChange={setDue} />
          <TextField label="الدليل المتوقع" value={expected} onChangeText={setExpected} />
          <StaffActions><Button title="حفظ التوصية" disabled={busy || !responsible || !due || action.length < 3 || expected.length < 3} onPress={() => run(() => rpc("sv3_recommendation_save", { _visit: v.id, _p: { responsible_id: responsible, due, action, expected_evidence: expected } }), "أُضيفت التوصية", () => { setAdding(false); setAction(""); setDue(""); setExpected(""); setResponsible(""); reload(); })} /></StaffActions>
        </View>
      ) : null}
      {pending ? (
        <View style={{ gap: 8 }}>
          <TextField label="تحديث التوصية والدليل" value={update} onChangeText={setUpdate} multiline />
          <StaffActions><Button title="حفظ تحديث التوصية" disabled={busy || update.trim().length < 3} onPress={() => run(() => rpc("sv3_recommendation_act", { _id: pending.id, _rev: pending.rev, _state: pending.state, _text: update }), "حُدثت التوصية", () => { setPending(null); setUpdate(""); reload(); })} /><Button title="إلغاء التحديث" variant="ghost" onPress={() => { setPending(null); setUpdate(""); }} /></StaffActions>
        </View>
      ) : null}
      {v.recommendations.map((r) => (
        <StaffRow key={r.id} icon={ClipboardCheck} tone={r.overdue ? "danger" : "muted"} title={`${ltr(r.no)}. ${r.action}`} lines={[`الموعد: ${ltr(r.due)} · الدليل المتوقع: ${r.expected_evidence}`, r.update_note ? `التنفيذ: ${r.update_note}` : null, r.verification_note ? `التحقق: ${r.verification_note}` : null, r.reason ? `السبب: ${r.reason}` : null]} chips={[{ label: `${REC_STATE[r.state]}${r.overdue ? " — متأخرة" : ""}`, tone: r.overdue ? "danger" : "muted" }]}>
          <StaffActions>
            {r.can_update && r.state !== "completed" ? (<><Button title="تحديث التنفيذ" variant="secondary" onPress={() => setPending({ id: r.id, rev: r.rev, state: "ongoing" })} /><Button title="تقديم للتحقق" onPress={() => setPending({ id: r.id, rev: r.rev, state: "submitted" })} /><Button title="متعذرة بسبب" variant="ghost" onPress={() => setPending({ id: r.id, rev: r.rev, state: "blocked" })} /></>) : null}
            {r.can_verify && r.state === "submitted" ? <Button title="تحقق من الإكمال" onPress={() => setPending({ id: r.id, rev: r.rev, state: "completed" })} /> : null}
          </StaffActions>
        </StaffRow>
      ))}
    </View>
  );
}
