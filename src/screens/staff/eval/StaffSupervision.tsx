// الإشراف التربوي. مصدر الويب: src/routes/_authenticated/app/supervision.tsx + src/components/supervision/{hub,records,assign,forms,delegations}.tsx
// الصلاحيات: كلها من الخادم عبر sv_me (owner/forms_admin/schools[principal,supervisor,teacher,dept_head,can_assign]) وأعلام كل صف (can_work/can_approve/can_reopen/can_manage/can_edit/can_publish/can_adopt).
// المبني: السجلات، الإسناد، مكتبة النماذج (معاينة/إصدارات/مقارنة/مراجع/اعتماد/مراجعة/نشر/أرشفة)، التفويضات. غير المبني (انظر التقرير): الخطط والزيارات، التطوير المهني، نواتج التعلم، الموارد، محرر تعريف النموذج.
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ClipboardCheck, FileText, Lock, Users } from "../../../lib/icons";
import { SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { supabase } from "../../../api/client";
import { rpc } from "../../../api/staff-eval";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { ltr, ExportHost } from "./kit";
import { Filler } from "./sv/Filler";
import { PlansVisits } from "./sv/Work";
import { TeachersDevelopment } from "./sv/Pd";
import { LearningOutcomes } from "./sv/Lo";
import { ResourcesTab } from "./sv/Res";
import { FormEditor } from "./sv/FormEditor";
import { APPROVAL, canUse, diffSpecs, DOMAINS, filterCards, formCards, formDomain, formPurpose, PURPOSES, type FormFilter } from "./sv/forms";
import { ACTION_LABEL, ASG_STATE, canCreate, DELEG_KIND, FORM_STATUS, fromRiyadh, missingFields, REC_STATUS, recordNo, riyadhParts, riyadhText, sourceLine, type Named, type SvAssignment, type SvDelegation, type SvForm, type SvMe, type SvRecord, type SvRecordFull, type SvRecordStatus } from "./sv/model";
import { useT } from "../../../i18n";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { lkMap, lkRows, pk } from "./lazyT";

/** Detail page inside the hub: the hub already owns the scroll view and top bar, so this is only a back row and a title. */
const Nested: React.FC<{ title: string; subtitle?: string; onBack: () => void; children?: React.ReactNode }> = ({ title, subtitle, onBack, children }) => {
  const tr = useT(); const th = useTheme();
  return (
  <View style={{ gap: 12 }}>
    <StaffActions><Button title={tr("wp4.evl.40")} variant="ghost" onPress={onBack} /></StaffActions>
    <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 18 }}>{title}</AppText>
    {subtitle ? <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{subtitle}</AppText> : null}
    {children}
  </View>
  );
};

type Tab = "work" | "pd" | "outcomes" | "resources" | "records" | "assign" | "forms" | "deleg";
const REC_TONE: Record<SvRecordStatus, StaffTone> = { draft: "muted", submitted: "blue", needs_info: "danger", approved: "mint" };
type Pool = { supervisors: Named[]; teachers: (Named & { specialization?: string | null; course_ids?: string[] })[]; subjects: Named[]; courses: (Named & { teacher_id?: string })[] };
type Staff = { user_id: string; school_id: string; role: string; name: string };
const ROLE: Record<string, string> = lkMap({ principal: "wp4.sup.1", vice_principal: "wp4.sup.2", supervisor: "wp4.sup.3", dept_head: "wp4.sup.4", org_owner: "wp4.sup.5" });

const StaffSupervisionInner: React.FC<{ onBack: () => void; initialTab?: Tab; sub?: { view?: "plans" | "visits"; cal?: "list" | "week" | "month"; open?: string; res?: "library" | "manage" | "portfolio" | "dashboard"; resId?: string; formId?: string; link?: { id?: string; view?: string; pd?: string; lo?: string; rs?: string } } }> = ({ onBack, initialTab, sub }) => { const tr = useT();
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const me = useLoad(() => (org ? rpc<SvMe>("sv_me", { _org: org }) : Promise.resolve(null)), [org]);
  const [tab, setTab] = useState<Tab>(initialTab ?? "records");
  const [link, setLink] = useState<{ id?: string; view?: string; pd?: string; lo?: string; rs?: string; n: number }>({ n: 0, ...sub?.link });
  const goLink = (l: { tab: string; id?: string; view?: string; pd?: string; lo?: string; rs?: string }) => { if (l.tab === "records") setOpenRec(l.id); setLink({ id: l.id, view: l.view, pd: l.pd, lo: l.lo, rs: l.rs, n: link.n + 1 }); setTab(l.tab as Tab); };
  const [use, setUse] = useState<string | undefined>();
  const [openRec, setOpenRec] = useState<string | undefined>();
  const m = me.data;
  const tabs = useMemo(() => {
    if (!m) return [] as { key: Tab; label: string }[];
    const anyP = m.schools.some((s) => s.principal), anyS = m.schools.some((s) => s.supervisor) || m.live.length > 0;
    return ([["work", tr("wp4.sup.6"), true], ["pd", tr("wp4.sup.7"), true], ["outcomes", tr("wp4.sup.8"), true], ["resources", tr("wp4.sup.9"), true], ["records", tr("wp4.sup.10"), true], ["assign", tr("wp4.sup.11"), m.owner || anyP || anyS || m.schools.some((s) => s.can_assign)], ["forms", tr("wp4.sup.12"), m.owner || m.forms_admin || anyP || anyS], ["deleg", tr("wp4.sup.13"), m.owner]] as [Tab, string, boolean][]).filter((t) => t[2]).map(([key, label]) => ({ key, label }));
  }, [m]);
  if (!org) return <SSubPage title={tr("wp4.sup.14")} onBack={onBack}><Notice tone="info">{tr("wp4.sup.212")}</Notice></SSubPage>;
  return (
    <SSubPage title={tr("wp4.sup.14")} subtitle={tr("wp4.sup.15")} onBack={onBack} refreshing={me.loading} onRefresh={me.reload}>
      {me.error ? <Notice tone="error">{tr("wp4.sup.213")}</Notice> : null}
      {m ? (
        <>
          {tabs.length > 1 ? <SChips items={tabs} value={tab} onChange={(t) => { setLink({ n: link.n + 1 }); setTab(t); }} label={tr("wp4.sup.16")} /> : null}
          {tab === "work" ? <PlansVisits key={`w${link.n}`} initialView={(link.view as "plans" | "visits" | undefined) ?? sub?.view} initialCal={sub?.cal} initialOpen={link.id ?? sub?.open} org={org} me={m} openRecord={(id) => { setOpenRec(id); setTab("records"); }} /> : null}
          {tab === "pd" ? <TeachersDevelopment key={`p${link.n}`} initialView={link.pd as "teachers" | "devplans" | "programs" | undefined} openId={link.id} org={org} me={m} /> : null}
          {tab === "resources" ? <ResourcesTab key={`r${link.n}`} initialView={(link.rs as "library" | "manage" | "portfolio" | "dashboard" | undefined) ?? sub?.res} initialId={link.id ?? sub?.resId} org={org} me={m} go={goLink} /> : null}
          {tab === "outcomes" ? <LearningOutcomes key={`l${link.n}`} initialView={link.lo as "measures" | "compare" | "mastery" | "actions" | undefined} initialId={link.id} org={org} me={m} /> : null}
          {tab === "records" ? <Records key={openRec ?? "r"} org={org} me={m} use={use} initialOpen={openRec} clearUse={() => { setUse(undefined); setOpenRec(undefined); }} /> : null}
          {tab === "assign" ? <Assignments org={org} me={m} /> : null}
          {tab === "forms" ? <FormLibrary initialOpen={sub?.formId} org={org} me={m} useForm={(k) => { setUse(k); setTab("records"); }} /> : null}
          {tab === "deleg" ? <Delegations org={org} me={m} /> : null}
        </>
      ) : null}
    </SSubPage>
  );
};

/* ---------------- السجلات ---------------- */
function Records({ org, me, use, clearUse, initialOpen }: { org: string; me: SvMe; use?: string | undefined; clearUse: () => void; initialOpen?: string | undefined }) { const tr = useT();
  const list = useLoad(() => rpc<SvRecord[]>("sv_rec_list", { _org: org }), [org]);
  const [f, setF] = useState<"all" | "mine" | "review" | "teacher" | "handover">("all");
  const [creating, setCreating] = useState(!!use);
  const [open, setOpen] = useState<string | null>(initialOpen ?? null);
  const all = list.data ?? [];
  const pick = (r: SvRecord, k: typeof f) => k === "all" || (k === "mine" && r.can_work) || (k === "review" && r.can_approve) || (k === "teacher" && r.is_teacher) || (k === "handover" && r.needs_handover);
  const rows = all.filter((r) => pick(r, f));
  const creatable = me.schools.some((s) => s.supervisor || s.principal || s.teacher || s.dept_head);
  if (open) return <RecordView id={open} org={org} onBack={() => { setOpen(null); list.reload(); }} />;
  return (
    <>
      <SChips items={([["all", tr("wp4.sup.17")], ["mine", tr("wp4.sup.18")], ["review", tr("wp4.sup.19")], ["teacher", tr("wp4.sup.20")], ["handover", tr("wp4.sup.21")]] as const).map(([key, label]) => ({ key, label, count: all.filter((r) => pick(r, key)).length }))} value={f} onChange={setF} label={tr("wp4.sup.22")} />
      {creatable ? <StaffActions><Button title={tr("wp4.sup.23")} onPress={() => setCreating(true)} /></StaffActions> : null}
      {creating ? <NewRecord org={org} me={me} preset={use} onDone={(id) => { setCreating(false); clearUse(); if (id) { list.reload(); setOpen(id); } }} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={all.length ? tr("wp4.sup.24") : tr("wp4.sup.25")} onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={ClipboardCheck} tone={REC_TONE[r.status]} title={r.title} onPress={() => setOpen(r.id)}
          lines={[tr("wp4.sup.26", { n1: r.school, n2: r.teacher ? ` — ${r.teacher}` : "", n3: ltr(r.form_version) }), tr("wp4.sup.28", { n1: r.author, n2: r.handler ? tr("wp4.sup.27", { n1: r.handler }) : "" }), riyadhText(r.updated_at)]}
          chips={[{ label: REC_STATUS[r.status], tone: REC_TONE[r.status] }, ...(r.can_work ? [{ label: tr("wp4.sup.29"), tone: "blue" as StaffTone }] : []), ...(r.can_approve ? [{ label: tr("wp4.sup.30"), tone: "blue" as StaffTone }] : []), ...(r.needs_handover ? [{ label: tr("wp4.sup.31"), tone: "danger" as StaffTone }] : []), ...(r.teacher_id && r.status !== "draft" ? [{ label: r.teacher_ack_at ? tr("wp4.sup.32") : tr("wp4.sup.33"), tone: "muted" as StaffTone }] : [])]} />
      )} />
    </>
  );
}

function NewRecord({ org, me, preset, onDone }: { org: string; me: SvMe; preset?: string | undefined; onDone: (id?: string) => void }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const forms = useLoad(() => rpc<SvForm[]>("sv_form_list", { _org: org }), [org]);
  const schools = me.schools.filter((s) => s.supervisor || s.principal || s.teacher || s.dept_head);
  const [school, setSchool] = useState(schools[0]?.id ?? ""); const [key, setKey] = useState(preset ?? ""); const [teacher, setTeacher] = useState("");
  const { busy, run, node } = useRunner();
  const sc = me.schools.find((s) => s.id === school);
  const options = useMemo(() => {
    const pub = (forms.data ?? []).filter((x) => x.status === "published" && x.org_id && (!x.school_id || x.school_id === school));
    const rank = (x: SvForm) => (x.school_id ? 2 : x.org_id ? 1 : 0) * 1000 + x.version;
    const best = new Map<string, SvForm>(); for (const x of pub) { const b = best.get(x.key); if (!b || rank(x) > rank(b)) best.set(x.key, x); }
    return [...best.values()].filter((x) => canCreate(x.spec, sc));
  }, [forms.data, school, sc]);
  const form = options.find((x) => x.key === key);
  const teachers = useLoad(() => (school && form?.spec.teacher ? rpc<Named[]>("sv_rec_teachers", { _school: school }) : Promise.resolve([] as Named[])), [school, form?.key]);
  return (
    <View style={st.card}>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 15 }}>{tr("wp4.sup.23")}</AppText>
      {node}
      <SelectField label={tr("wp4.evl.21")} value={school || null} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => { setSchool(v); setKey(""); setTeacher(""); }} />
      <SelectField label={tr("wp4.sup.34")} value={key || null} options={options.map((x) => ({ value: x.key, label: x.title }))} onChange={(v) => { setKey(v); setTeacher(""); }} placeholder={tr("wp4.sup.35")} />
      {form?.spec.teacher ? <SelectField label={tr("wp4.evl.20")} value={teacher || null} options={(teachers.data ?? []).map((t) => ({ value: t.id, label: t.name }))} onChange={setTeacher} placeholder={tr("wp4.sup.35")} /> : null}
      {form?.spec.teacher && teachers.data && !teachers.data.length ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.sup.214")}</AppText> : null}
      {preset && !forms.loading && !options.some((x) => x.key === preset) ? <Notice tone="error">{tr("wp4.sup.215")}</Notice> : null}
      {!options.length && !forms.loading ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.sup.216")}</AppText> : null}
      {form ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.evl.168", { n1: form.purpose, n2: ltr(form.version) })}</AppText> : null}
      <StaffActions>
        <Button title={tr("wp4.sup.36")} disabled={busy || !form || (!!form.spec.teacher && !teacher)} onPress={() => run(async () => { const id = await rpc<string>("sv_rec_save", { _id: null, _rev: null, _p: { school_id: school, form_key: key, teacher_id: teacher || null, data: {} } }); onDone(id); }, tr("wp4.sup.37"))} />
        <Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => onDone()} />
      </StaffActions>
    </View>
  );
}

function RecordView({ id, org, onBack }: { id: string; org: string; onBack: () => void }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const q = useLoad(() => rpc<SvRecordFull>("sv_rec_get", { _id: id }), [id]);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [comment, setComment] = useState("");
  const [rev, setRev] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  const r = q.data;
  if (q.loading && !r) return <Nested title={tr("wp4.sup.38")} onBack={onBack}><Notice tone="info">{tr("wp4.evl.122")}</Notice></Nested>;
  if (!r) return <Nested title={tr("wp4.sup.38")} onBack={onBack}><Notice tone="error">{tr("wp4.sup.217")}</Notice></Nested>;
  const spec = r.form_snapshot.spec; const cur = data ?? r.data; const miss = missingFields(spec, cur);
  const dirty = data !== null && JSON.stringify(data) !== JSON.stringify(r.data);
  const editing = r.can_work;
  const teacherOnly = !!r.private_hidden || (r.is_teacher && !r.can_work && !r.can_approve);
  const after = () => { setData(null); setRev(null); setComment(""); q.reload(); };
  const save = () => run(() => rpc("sv_rec_save", { _id: r.id, _rev: rev ?? r.rev, _p: { data: cur } }), tr("wp4.evl.83"), after);
  const act = (action: string, text: string | null = null, rv = r.rev) => run(() => rpc("sv_rec_act", { _id: r.id, _rev: rv, _action: action, _text: text }), ACTION_LABEL[action] ? tr("wp4.sup.39", { n1: ACTION_LABEL[action] }) : tr("wp4.sup.40"), after);
  async function submit() {
    if (miss.length) { setMsg({ tone: "error", t: tr("wp4.sup.42", { n1: miss.join(tr("wp4.sup.41")) }) }); return; }
    if (!(await ask.confirm(tr("wp4.sup.43"), tr("wp4.sup.44"), tr("wp4.sup.45")))) return;
    if (dirty) { const ok = await run(() => rpc("sv_rec_save", { _id: r!.id, _rev: rev ?? r!.rev, _p: { data: cur } }), tr("wp4.sup.46")); if (!ok) return; await act("submit", null, (rev ?? r!.rev) + 1); return; }
    await act("submit");
  }
  const stages: [string, boolean][] = [[tr("wp4.evl.72"), true], [tr("wp4.sup.47"), !!r.submitted_at], ...(spec.approve === "none" ? [] : [[r.status === "needs_info" ? tr("wp4.sup.48") : tr("wp4.sup.49"), r.status === "approved"] as [string, boolean]]), ...(r.teacher_id ? [[tr("wp4.sup.50"), !!r.teacher_ack_at] as [string, boolean]] : [])];
  const src = r.form_snapshot.source;
  return (
    <Nested title={r.title} subtitle={tr("wp4.sup.51", { n1: REC_STATUS[r.status], n2: ltr(r.form_version), n3: ltr(recordNo(r.id)) })} onBack={() => { if (dirty) { void ask.confirm(tr("wp4.sup.52"), tr("wp4.sup.53"), tr("wp4.sup.54")).then((ok) => ok && onBack()); } else onBack(); }}>
      {node}
      <View style={st.card}>
        <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.218", { n1: r.school, n2: r.teacher ? tr("wp4.sup.55", { n1: r.teacher }) : "", n3: r.author, n4: r.handler ? tr("wp4.sup.56", { n1: r.handler }) : "", n5: r.approver ? tr("wp4.sup.57", { n1: r.approver }) : "" })}</AppText>
        <AppText color={th.s.text2} style={st.line}>{src.type === "official" ? tr("wp4.sup.58", { n1: src.title ?? "", n2: src.issuer ?? "", n3: src.version ?? "", n4: src.checked_on ?? "", n5: src.limits ?? "" }) : src.refs?.length ? tr("wp4.sup.60", { n1: src.refs.map((x) => `${x.title} (${x.issuer})`).join(tr("wp4.sup.59")) }) : tr("wp4.sup.61")}</AppText>
        <AppText color={th.s.ink} style={st.line}>{stages.map(([l, ok]) => `${ok ? "✓" : "○"} ${l}`).join("  ·  ")}</AppText>
        {r.private_hidden ? <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.219")}</AppText> : null}
      </View>
      {r.needs_reason && r.status === "needs_info" ? <Notice tone="error">{tr("wp4.sup.220", { n1: r.needs_reason })}</Notice> : null}
      {r.needs_handover ? <Notice tone="error">{tr("wp4.sup.221")}</Notice> : null}
      {editing ? <Notice tone={miss.length ? "info" : "success"}>{miss.length ? tr("wp4.sup.62", { n1: miss.join(tr("wp4.sup.41")) }) : tr("wp4.sup.63")}{dirty ? tr("wp4.sup.64") : ""}</Notice> : null}
      {editing ? <SChips items={[{ key: "fill", label: tr("wp4.sup.65") }, { key: "prev", label: tr("wp4.sup.66") }]} value={preview ? "prev" : "fill"} onChange={(k) => setPreview(k === "prev")} label={tr("wp4.sup.67")} /> : null}
      <Filler spec={spec} data={cur} readOnly={!editing || preview} hidePrivate={teacherOnly} missing={miss} onChange={(d) => { if (rev === null) setRev(r.rev); setData(d); }} />
      {r.teacher_id && r.status !== "draft" ? (
        <View style={st.card}>
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5 }}>{tr("wp4.sup.222")}</AppText>
          <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.223", { n1: r.teacher_ack_at ? tr("wp4.sup.68", { n1: riyadhText(r.teacher_ack_at) }) : tr("wp4.sup.33") })}</AppText>
          {r.teacher_comment ? <Notice tone="info">{tr("wp4.sup.224", { n1: r.teacher_comment })}</Notice> : null}
          {r.is_teacher ? (
            <>
              {!r.teacher_ack_at ? <StaffActions><Button title={tr("wp4.sup.69")} variant="secondary" disabled={busy} onPress={() => act("ack")} /></StaffActions> : null}
              {r.status !== "approved" || r.form_key === "support_visit" ? (
                <>
                  <TextField label={tr("wp4.sup.70")} value={comment} onChangeText={setComment} multiline />
                  <StaffActions><Button title={tr("wp4.sup.71")} variant="secondary" disabled={busy || comment.trim().length < 3} onPress={() => act("comment", comment)} /></StaffActions>
                </>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}
      <StaffActions>
        {editing ? (<><Button title={tr("wp4.evl.98")} variant="secondary" disabled={busy || !dirty} onPress={save} /><Button title={tr("wp4.sup.72")} disabled={busy} onPress={submit} /></>) : null}
        {r.can_approve ? (<>
          <Button title={tr("wp4.sup.73")} variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: tr("wp4.sup.74"), label: tr("wp4.sup.75"), required: true, text: true, confirm: tr("wp4.sup.73") }); if (t) act("request_info", t); }} />
          <Button title={tr("wp4.evl.81")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp4.sup.76"), tr("wp4.sup.77"), tr("wp4.evl.81"))) act("approve"); }} /></>) : null}
        {r.can_reopen && !spec.sv3_plan ? <Button title={tr("wp4.sup.78")} variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: tr("wp4.sup.79"), label: tr("wp4.sup.80"), required: true, text: true, confirm: tr("wp4.sup.81") }); if (t) act("reopen", t); }} /> : null}
      </StaffActions>
      {r.needs_handover ? <Handover r={r} org={org} onDone={after} /> : null}
      <SSection title={tr("wp4.sup.82", { n1: ltr(r.events.length) })} />
      {r.events.map((e, i) => <AppText key={i} color={th.s.text2} style={st.line}>{ACTION_LABEL[e.action] ?? e.action} · {e.actor} · {riyadhText(e.at)}{typeof e.details?.["text"] === "string" ? ` — ${e.details["text"]}` : ""}</AppText>)}
      {ask.node}
    </Nested>
  );
}

function Handover({ r, org, onDone }: { r: SvRecordFull; org: string; onDone: () => void }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const asg = useLoad(() => rpc<SvAssignment[]>("sv_asg_list", { _org: org }), [org]);
  const cands = (asg.data ?? []).filter((a) => a.state === "current" && a.school_id === r.school_id && (!r.teacher_id || a.teacher_ids.includes(r.teacher_id)));
  const [to, setTo] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  return (
    <View style={st.card}>
      {node}
      <SelectField label={tr("wp4.sup.83")} value={to || null} options={[{ value: "me", label: tr("wp4.sup.84") }, ...cands.map((a) => ({ value: a.supervisor_id, label: tr("wp4.sup.85", { n1: a.supervisor }) }))]} onChange={setTo} placeholder={tr("wp4.sup.86")} />
      <StaffActions><Button title={tr("wp4.sup.87")} variant="secondary" disabled={!to || busy} onPress={async () => {
        const why = await ask.askText({ title: tr("wp4.sup.88"), label: tr("wp4.sup.80"), required: true }); if (!why) return;
        await run(async () => { const target = to === "me" ? (await supabase.auth.getUser()).data.user?.id : to; await rpc("sv_handover", { _id: r.id, _to: target, _reason: why }); }, tr("wp4.sup.89"), onDone);
      }} /></StaffActions>
      {ask.node}
    </View>
  );
}

/* ---------------- الإسناد ---------------- */
const ASG_TONE: Record<string, StaffTone> = { current: "mint", future: "blue", ended: "muted", cancelled: "muted" };
function Assignments({ org, me }: { org: string; me: SvMe }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const list = useLoad(() => rpc<SvAssignment[]>("sv_asg_list", { _org: org }), [org]);
  const [stt, setStt] = useState<"current" | "future" | "ended">("current");
  const [edit, setEdit] = useState<SvAssignment | "new" | null>(null);
  const [hist, setHist] = useState<string | null>(null);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const all = list.data ?? [];
  const inS = (a: SvAssignment, k: string) => (k === "ended" ? a.state === "ended" || a.state === "cancelled" : a.state === k);
  const manage = me.schools.filter((s) => s.principal || s.can_assign || me.owner);
  async function end(a: SvAssignment) {
    const why = await ask.askText({ title: a.state === "future" ? tr("wp4.sup.90") : tr("wp4.sup.91"), label: tr("wp4.sup.80"), required: true }); if (!why) return;
    await run(() => rpc("sv_asg_end", { _id: a.id, _rev: a.rev, _reason: why }), tr("wp4.sup.92"), list.reload);
  }
  if (edit) return <AssignForm org={org} me={me} a={edit === "new" ? null : edit} schools={manage} onDone={(ok) => { setEdit(null); if (ok) list.reload(); }} />;
  return (
    <>
      {node}
      <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.225")}</AppText>
      <SChips items={(["current", "future", "ended"] as const).map((key) => ({ key, label: key === "current" ? tr("wp4.sup.93") : key === "future" ? tr("wp4.sup.94") : tr("wp4.sup.95"), count: all.filter((a) => inS(a, key)).length }))} value={stt} onChange={setStt} label={tr("wp4.sup.96")} />
      {manage.length ? <StaffActions><Button title={tr("wp4.sup.97")} onPress={() => setEdit("new")} /></StaffActions> : null}
      <StaffList loading={list.loading} error={list.error} rows={all.filter((a) => inS(a, stt))} emptyTitle={tr("wp4.sup.98")} onRetry={list.reload} render={(a) => (
        <StaffRow key={a.id} icon={Users} tone={ASG_TONE[a.state] ?? "muted"} title={`${a.supervisor} — ${a.school}`}
          lines={[`${riyadhText(a.starts_at)} ${tr("wp4.cap.4")} ${riyadhText(a.ends_at)}`, tr("wp4.sup.99", { n1: a.teachers.map((t) => t.name).join(tr("wp4.sup.41")) || "—" }), a.courses.length ? tr("wp4.sup.100", { n1: a.courses.map((t) => t.name).join(tr("wp4.sup.41")) }) : null, a.subjects.length ? tr("wp4.sup.101", { n1: a.subjects.map((t) => t.name).join(tr("wp4.sup.41")) }) : null, tr("wp4.sup.102", { n1: a.cancel_reason ?? a.reason }), tr("wp4.sup.104", { n1: a.created_by_name, n2: a.handover ? tr("wp4.sup.103", { n1: ltr(a.handover) }) : "" })]}
          chips={[{ label: ASG_STATE[a.state], tone: ASG_TONE[a.state] ?? "muted" }]}>
          <StaffActions>
            {a.can_manage && (a.state === "current" || a.state === "future") ? (<><Button title={tr("wp4.sup.105")} variant="secondary" onPress={() => setEdit(a)} /><Button title={a.state === "future" ? tr("wp4.evl.146") : tr("wp4.sup.106")} variant="secondary" disabled={busy} onPress={() => end(a)} /></>) : null}
            <Button title={tr("wp4.sup.107")} variant="ghost" onPress={() => setHist(hist === a.id ? null : a.id)} />
          </StaffActions>
          {hist === a.id ? <AsgHistory id={a.id} /> : null}
        </StaffRow>
      )} />
      {ask.node}
    </>
  );
}
function AsgHistory({ id }: { id: string }) { const th = useTheme(); const st = useThemedStyles(mk_st);
  const q = useLoad(() => rpc<{ action: string; actor: string; at: string }[]>("sv_asg_events", { _id: id }), [id]);
  return <View style={{ gap: 2 }}>{(q.data ?? []).map((e, i) => <AppText key={i} color={th.s.text2} style={st.line}>{ACTION_LABEL[e.action] ?? e.action} · {e.actor} · {riyadhText(e.at)}</AppText>)}</View>;
}
function Checks({ label, items, sel, set }: { label: string; items: Named[]; sel: string[]; set: (v: string[]) => void }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  return (
    <View style={st.card}>
      <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{label}</AppText>
      {!items.length ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.sup.226")}</AppText> : items.map((t) => {
        const on = sel.includes(t.id);
        return <Pressable key={t.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t.name} onPress={() => set(on ? sel.filter((x) => x !== t.id) : [...sel, t.id])} style={st.chk}><View style={[st.box, on && st.boxOn]}>{on ? <AppText color={th.s.onPrimary} style={{ fontSize: 12, lineHeight: 16 }}>✓</AppText> : null}</View><AppText color={th.s.ink} style={{ flex: 1, fontSize: 13 }}>{t.name}</AppText></Pressable>;
      })}
    </View>
  );
}
function DateTimePick({ label, iso, set, disabled }: { label: string; iso: string; set: (iso: string) => void; disabled?: boolean }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const p = riyadhParts(iso || null);
  if (disabled) return <AppText color={th.s.text2} style={st.line}>{label}: {riyadhText(iso)}</AppText>;
  return <View style={{ gap: 6 }}><DateField label={tr("wp4.sup.108", { n1: label })} value={p.date} onChange={(d) => set(fromRiyadh(d, p.time || "08:00") ?? "")} /><TimeField label={tr("wp4.sup.109", { n1: label })} value={p.time} onChange={(t) => set(fromRiyadh(p.date || riyadhParts(new Date().toISOString()).date, t) ?? "")} /></View>;
}
function AssignForm({ org: _org, me: _me, a, schools, onDone }: { org: string; me: SvMe; a: SvAssignment | null; schools: SvMe["schools"]; onDone: (ok: boolean) => void }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const [school, setSchool] = useState(a?.school_id ?? schools[0]?.id ?? "");
  const [sup, setSup] = useState(a?.supervisor_id ?? ""); const [tch, setTch] = useState<string[]>(a?.teacher_ids ?? []); const [crs, setCrs] = useState<string[]>(a?.course_ids ?? []); const [sub, setSub] = useState<string[]>(a?.subject_ids ?? []);
  const started = !!a && new Date(a.starts_at).getTime() <= Date.now();
  const [st0, setSt0] = useState(a?.starts_at ?? new Date().toISOString()); const [en, setEn] = useState(a?.ends_at ?? ""); const [why, setWhy] = useState(a?.reason ?? "");
  const pool = useLoad(() => (school ? rpc<Pool>("sv_pool", { _school: school }) : Promise.resolve(null)), [school]);
  const { busy, run, node } = useRunner();
  const courses = (pool.data?.courses ?? []).filter((c) => !c.teacher_id || tch.includes(c.teacher_id));
  return (
    <Nested title={a ? tr("wp4.sup.110") : tr("wp4.sup.97")} subtitle={tr("wp4.sup.111")} onBack={() => onDone(false)}>
      {node}
      <SelectField label={tr("wp4.sup.112")} value={school || null} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={a ? () => undefined : (v) => { setSchool(v); setSup(""); setTch([]); setCrs([]); setSub([]); }} />
      <SelectField label={tr("wp4.sup.113")} value={sup || null} options={(pool.data?.supervisors ?? []).map((s) => ({ value: s.id, label: s.name }))} onChange={a ? () => undefined : setSup} placeholder={tr("wp4.sup.35")} />
      {pool.data && !pool.data.supervisors.length ? <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.227")}</AppText> : null}
      <DateTimePick label={tr("wp4.sup.114")} iso={st0} set={setSt0} disabled={started} />
      {started ? <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.228")}</AppText> : null}
      <DateTimePick label={tr("wp4.sup.115")} iso={en} set={setEn} />
      {pool.data ? (<>
        <Checks label={tr("wp4.sup.116")} items={pool.data.teachers.map((t) => ({ id: t.id, name: t.name + (t.specialization ? ` — ${t.specialization}` : "") }))} sel={tch} set={setTch} />
        <Checks label={tr("wp4.sup.117")} items={courses} sel={crs} set={setCrs} />
        <Checks label={tr("wp4.sup.118")} items={pool.data.subjects} sel={sub} set={setSub} />
      </>) : null}
      <TextField label={tr("wp4.sup.119")} value={why} onChangeText={setWhy} />
      <StaffActions>
        <Button title={tr("wp4.sup.120")} disabled={busy || !sup || !tch.length || !en || why.trim().length < 3} onPress={() => run(() => rpc("sv_asg_save", { _id: a?.id ?? null, _rev: a?.rev ?? null, _p: { school_id: school, supervisor_id: sup, teacher_ids: tch, course_ids: crs.filter((c) => courses.some((x) => x.id === c)), subject_ids: sub, starts_at: started ? a!.starts_at : st0, ends_at: en, reason: why } }), tr("wp4.sup.121"), () => onDone(true))} />
        <Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => onDone(false)} />
      </StaffActions>
    </Nested>
  );
}

/* ---------------- مكتبة النماذج ---------------- */
function FormLibrary({ org, me, useForm, initialOpen }: { org: string; me: SvMe; useForm: (key: string) => void; initialOpen?: string }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const q = useLoad(() => rpc<SvForm[]>("sv_form_list", { _org: org }), [org]);
  const [open, setOpen] = useState<string | null>(initialOpen ?? null);
  const [flt, setFlt] = useState<FormFilter>({ q: "", domain: "", purpose: "", approval: "" });
  const cards = useMemo(() => formCards(q.data ?? []), [q.data]);
  const shown = filterCards(cards, flt);
  const sel = (q.data ?? []).find((f) => f.id === open);
  if (sel) return <FormDetail f={sel} all={q.data ?? []} me={me} org={org} useForm={useForm} onBack={() => setOpen(null)} onOpen={setOpen} refresh={q.reload} />;
  const all = { value: "", label: tr("wp4.sup.17") };
  return (
    <>
      <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.229")}</AppText>
      <SSearch value={flt.q} onChange={(v) => setFlt({ ...flt, q: v })} placeholder={tr("wp4.sup.122")} label={tr("wp4.sup.123")} />
      <SelectField label={tr("wp4.sup.124")} value={flt.domain} options={[all, ...Object.entries(DOMAINS).map(([value, label]) => ({ value, label }))]} onChange={(v) => setFlt({ ...flt, domain: v })} />
      <SelectField label={tr("wp4.sup.125")} value={flt.purpose} options={[all, ...PURPOSES.map((p) => ({ value: p, label: p }))]} onChange={(v) => setFlt({ ...flt, purpose: v })} />
      <SelectField label={tr("wp4.sup.126")} value={flt.approval} options={[all, ...Object.entries(APPROVAL).map(([value, label]) => ({ value, label }))]} onChange={(v) => setFlt({ ...flt, approval: v })} />
      <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.230", { n1: ltr(shown.length), n2: ltr(cards.length) })}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={shown} emptyTitle={tr("wp4.sup.127")} onRetry={q.reload} render={(c) => {
        const f = c.main;
        return (
          <StaffRow key={c.key} icon={FileText} tone={c.approval === "adopted" || c.approval === "branch" ? "mint" : "muted"} title={f.title}
            lines={[`${DOMAINS[formDomain(f.kind)]} · ${formPurpose(f.kind)}`, f.purpose, tr("wp4.sup.129", { n1: APPROVAL[c.approval], n2: f.school ? ` (${f.school})` : "", n3: c.pending.length ? ` · ${c.pending.map((p) => tr("wp4.sup.128", { n1: p.version, n2: FORM_STATUS[p.status] })).join(tr("wp4.sup.41"))}` : "" }), tr("wp4.sup.130", { n1: sourceLine(f.source) }), tr("wp4.sup.132", { n1: ltr(f.version), n2: c.newerTemplate ? tr("wp4.sup.131", { n1: c.newerTemplate.version }) : "" })]}>
            <StaffActions><Button title={tr("wp4.sup.133")} variant="secondary" onPress={() => setOpen(f.id)} />{canUse(f) ? <Button title={tr("wp4.sup.134")} onPress={() => useForm(f.key)} /> : null}</StaffActions>
          </StaffRow>
        );
      }} />
    </>
  );
}

type FTab = "preview" | "versions" | "source";
function FormDetail({ f, all, me, org, useForm, onBack, onOpen, refresh }: { f: SvForm; all: SvForm[]; me: SvMe; org: string; useForm: (k: string) => void; onBack: () => void; onOpen: (id: string) => void; refresh: () => void }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const [tab, setTab] = useState<FTab>("preview"); const [prev, setPrev] = useState<Record<string, unknown>>({});
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const versions = all.filter((x) => x.key === f.key).sort((a, b) => (a.org_id ? 1 : 0) - (b.org_id ? 1 : 0) || b.version - a.version);
  const card = formCards(all).find((c) => c.key === f.key);
  const principalOf = me.schools.filter((s) => s.principal);
  const act = async (action: string, msg: string, reason: string | null = null) => { await run(() => rpc("sv_form_act", { _id: f.id, _rev: f.rev, _action: action, _reason: reason }), msg, refresh); };
  const draftFrom = (school: string | null, msg: string) => run(async () => { const id = await rpc<string>("sv_form_draft", { _org: org, _from: f.id, _school: school }); refresh(); if (id) onOpen(id); }, msg);
  return (
    <Nested title={f.title} subtitle={tr("wp4.sup.137", { n1: f.version, n2: f.is_template ? tr("wp4.sup.135") : FORM_STATUS[f.status], n3: f.school ? tr("wp4.sup.136", { n1: f.school }) : "" })} onBack={onBack}>
      {node}
      <View style={st.card}>
        <AppText color={th.s.ink} style={st.line}>{f.purpose}</AppText>
        <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.231", { n1: sourceLine(f.source), n2: f.is_template ? tr("wp4.sup.138") : f.status === "published" ? (f.adopter ? tr("wp4.sup.139", { n1: f.adopter, n2: riyadhText(f.adopted_at ?? null) }) : f.publisher ? tr("wp4.sup.140", { n1: f.publisher, n2: riyadhText(f.published_at) }) : tr("wp4.evl.71")) : FORM_STATUS[f.status] })}</AppText>
        {f.return_reason && f.status === "draft" ? <Notice tone="error">{tr("wp4.sup.232", { n1: f.return_reason })}</Notice> : null}
      </View>
      <StaffActions>
        {canUse(f) ? <Button title={tr("wp4.sup.134")} onPress={() => useForm(f.key)} /> : null}
        {f.can_adopt ? <Button title={tr("wp4.sup.141")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp4.sup.142"), tr("wp4.sup.143"), tr("wp4.evl.81"))) await run(async () => { const id = await rpc<string>("sv_form_adopt", { _org: org, _template: f.id }); refresh(); if (id) onOpen(id); }, tr("wp4.sup.144")); }} /> : null}
        {f.is_template && !f.can_adopt && me.forms_admin && card?.newerTemplate?.id === f.id ? <Button title={tr("wp4.sup.145")} variant="secondary" disabled={busy} onPress={() => draftFrom(null, tr("wp4.sup.146"))} /> : null}
        {f.status === "published" && me.forms_admin && !f.school_id && !f.is_template ? <Button title={tr("wp4.sup.147")} variant="secondary" disabled={busy} onPress={() => draftFrom(null, tr("wp4.sup.148"))} /> : null}
        {f.status === "published" && !f.is_template ? principalOf.map((s) => <Button key={s.id} title={tr("wp4.sup.149", { n1: s.name })} variant="secondary" disabled={busy} onPress={() => draftFrom(s.id, tr("wp4.sup.150"))} />) : null}
        {f.can_edit ? <Button title={tr("wp4.sup.72")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp4.sup.151"), tr("wp4.sup.152"), tr("wp4.sup.45"))) act("review", tr("wp4.sup.153")); }} /> : null}
        {f.can_publish ? (<>
          <Button title={tr("wp4.sup.141")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp4.sup.154"), tr("wp4.sup.155"), tr("wp4.evl.81"))) act("publish", tr("wp4.sup.156")); }} />
          <Button title={tr("wp4.sup.157")} variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: tr("wp4.sup.158"), label: tr("wp4.sup.80"), required: true }); if (t) act("return", tr("wp4.sup.159"), t); }} /></>) : null}
        {f.status === "published" && me.forms_admin && f.org_id ? <Button title={tr("wp4.sup.160")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp4.sup.161"), tr("wp4.sup.162"), tr("wp4.sup.160"))) act("archive", tr("wp4.sup.163")); }} /> : null}
      </StaffActions>
      {f.status === "review" && !f.can_publish && me.forms_admin ? <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.233")}</AppText> : null}
      {f.can_edit ? <FormEditor key={f.id + f.rev} f={f} branch={!!f.school_id} onSaved={refresh} /> : null}
      <SChips items={[{ key: "preview", label: tr("wp4.sup.164") }, { key: "versions", label: tr("wp4.sup.165", { n1: versions.length }) }, { key: "source", label: tr("wp4.sup.166") }]} value={tab} onChange={setTab} label={tr("wp4.sup.167")} />
      {tab === "preview" ? (f.spec.embedded ? <Notice tone="info">{tr("wp4.sup.234")}</Notice> : <><AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.235")}</AppText><Filler spec={f.spec} data={prev} onChange={setPrev} missing={missingFields(f.spec, prev)} /><AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.236", { n1: missingFields(f.spec, prev).join(tr("wp4.sup.41")) || tr("wp4.sup.168") })}</AppText></>) : null}
      {tab === "versions" ? <Versions f={f} versions={versions} onOpen={onOpen} /> : null}
      {tab === "source" ? <SourcePanel f={f} /> : null}
      {ask.node}
    </Nested>
  );
}
const REF_KIND: Record<string, string> = lkMap({ saudi: "wp4.sup.169", intl: "wp4.sup.170", internal: "wp4.sup.171" });
const ROLE_ROWS: [string, string][] = lkRows([["create", "wp4.sup.172"], ["edit", "wp4.sup.173"], ["review", "wp4.sup.174"], ["approve", "wp4.sup.175"], ["view", "wp4.sup.176"], ["export", "wp4.sup.177"]]);
function Versions({ f, versions, onOpen }: { f: SvForm; versions: SvForm[]; onOpen: (id: string) => void }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const others = versions.filter((v) => v.id !== f.id);
  const def = others.find((v) => v.id === f.based_on) ?? others.find((v) => v.status === "published") ?? others[0];
  const [cmp, setCmp] = useState(def?.id ?? ""); const other = versions.find((v) => v.id === cmp);
  const [older, newer] = other ? (other.version <= f.version && (other.org_id || !f.org_id) ? [other, f] : [f, other]) : [f, f];
  const changes = other ? diffSpecs(older.spec, newer.spec) : [];
  const name = (v: SvForm) => tr("wp4.sup.182", { n1: v.is_template ? tr("wp4.sup.178") : v.school ? tr("wp4.sup.179", { n1: v.school }) : tr("wp4.sup.180"), n2: v.version, n3: v.is_template && v.status === "published" ? tr("wp4.sup.181") : FORM_STATUS[v.status] });
  return (
    <View style={{ gap: 10 }}>
      {versions.map((v) => <Pressable key={v.id} accessibilityRole="button" accessibilityLabel={name(v)} onPress={() => onOpen(v.id)} style={[st.card, v.id === f.id && { borderColor: th.s.primary }]}><AppText weight={v.id === f.id ? "bold" : "regular"} color={th.s.ink} style={st.line}>{name(v)}</AppText></Pressable>)}
      {others.length ? (
        <View style={st.card}>
          <SelectField label={tr("wp4.sup.183", { n1: name(f) })} value={cmp || null} options={others.map((v) => ({ value: v.id, label: name(v) }))} onChange={setCmp} />
          {other ? <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.237", { n1: name(older), n2: name(newer) })}</AppText> : null}
          {other ? (changes.length ? changes.map((c, i) => <AppText key={i} color={th.s.ink} style={st.line}>{c.kind === "added" ? tr("wp4.sup.184") : c.kind === "removed" ? tr("wp4.sup.185") : tr("wp4.sup.186")} · {c.where}: {c.detail}</AppText>) : <AppText color={th.s.ink} style={st.line}>{tr("wp4.sup.238")}</AppText>) : null}
        </View>
      ) : null}
    </View>
  );
}
function SourcePanel({ f }: { f: SvForm }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const s = f.source;
  return (
    <View style={st.card}>
      <AppText color={th.s.ink} style={st.line}>{s.type === "official" ? tr("wp4.sup.187", { n1: s.title ?? "", n2: s.issuer ?? "", n3: s.version ?? "", n4: s.checked_on ?? "", n5: s.limits ?? "", n6: s.url ? ` · ${s.url}` : "" }) : (s.note ?? tr("wp4.sup.188"))}</AppText>
      {(s.refs ?? []).map((r, i) => <AppText key={i} color={th.s.ink} style={st.line}>{tr("wp4.sup.239", { n1: REF_KIND[r.kind] ?? r.kind, n2: r.title, n3: r.issuer, n4: r.version, n5: r.checked_on, n6: r.use, n7: r.limits, n8: r.url ? `\n${r.url}` : "" })}</AppText>)}
      <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.240")}</AppText>
      {ROLE_ROWS.filter(([k]) => f.roles[k]).map(([k, l]) => <AppText key={k} color={th.s.ink} style={st.line}>{l}: {f.roles[k]}</AppText>)}
      <AppText color={th.s.ink} style={st.line}>{tr("wp4.sup.241", { n1: f.acceptance, n2: f.outputs })}</AppText>
      {f.spec.autofill ? <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.242", { n1: f.spec.autofill.join(tr("wp4.sup.41")) })}</AppText> : null}
      <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.243", { n1: f.creator })}</AppText>
    </View>
  );
}

/* ---------------- التفويضات ---------------- */
function Delegations({ org, me }: { org: string; me: SvMe }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const q = useLoad(() => rpc<SvDelegation[]>("sv_deleg_list", { _org: org }), [org]);
  const [adding, setAdding] = useState(false);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  if (adding) return <DelegForm org={org} me={me} onDone={(ok) => { setAdding(false); if (ok) q.reload(); }} />;
  return (
    <>
      {node}
      <AppText color={th.s.text2} style={st.line}>{tr("wp4.sup.244")}</AppText>
      {me.owner ? <StaffActions><Button title={tr("wp4.sup.189")} onPress={() => setAdding(true)} /></StaffActions> : null}
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("wp4.sup.190")} onRetry={q.reload} render={(d) => (
        <StaffRow key={d.id} icon={Lock} tone={d.live ? "mint" : "muted"} title={DELEG_KIND[d.kind]}
          lines={[`${d.delegate}${d.school ? ` — ${d.school}` : tr("wp4.sup.191")}${d.form_key ? tr("wp4.sup.192", { n1: d.form_key }) : ""}${d.record_id ? tr("wp4.sup.193") : ""}`, `${riyadhText(d.starts_at)} ${tr("wp4.cap.4")} ${riyadhText(d.ends_at)}`, tr("wp4.sup.195", { n1: d.reason, n2: d.granter ? tr("wp4.sup.194", { n1: d.granter }) : "" })]}
          chips={[{ label: d.revoked_at ? tr("wp4.sup.196") : d.live ? tr("wp4.sup.197") : tr("wp4.sup.198"), tone: d.live ? "mint" : "muted" }]}>
          {me.owner && !d.revoked_at ? <StaffActions><Button title={tr("wp4.evl.146")} variant="secondary" disabled={busy} onPress={async () => { const why = await ask.askText({ title: tr("wp4.sup.199"), label: tr("wp4.sup.80"), required: true, confirm: tr("wp4.sup.200") }); if (why) run(() => rpc("sv_deleg_revoke", { _id: d.id, _reason: why }), tr("wp4.sup.201"), q.reload); }} /></StaffActions> : null}
        </StaffRow>
      )} />
      {ask.node}
    </>
  );
}
function DelegForm({ org, me, onDone }: { org: string; me: SvMe; onDone: (ok: boolean) => void }) { const tr = useT();
  const staff = useLoad(() => rpc<Staff[]>("sv_staff", { _org: org }), [org]);
  const forms = useLoad(() => rpc<SvForm[]>("sv_form_list", { _org: org }), [org]);
  const asg = useLoad(() => rpc<SvAssignment[]>("sv_asg_list", { _org: org }), [org]);
  const [kind, setKind] = useState<SvDelegation["kind"]>("assign"); const [school, setSchool] = useState(me.schools[0]?.id ?? ""); const [who, setWho] = useState(""); const [form, setForm] = useState(""); const [asgId, setAsg] = useState("");
  const [st0, setSt0] = useState(new Date().toISOString()); const [en, setEn] = useState(""); const [why, setWhy] = useState("");
  const { busy, run, node } = useRunner();
  const people = (staff.data ?? []).filter((p) => (kind === "forms" ? true : p.school_id === school) && (kind !== "assign" || p.role === "principal"));
  const uniq = [...new Map(people.map((p) => [p.user_id, p])).values()];
  const keys = [...new Map((forms.data ?? []).map((x) => [x.key, x.title])).entries()];
  return (
    <Nested title={tr("wp4.sup.189")} onBack={() => onDone(false)}>
      {node}
      <SelectField label={tr("wp4.sup.202")} value={kind} options={Object.entries(DELEG_KIND).map(([value, label]) => ({ value, label }))} onChange={(v) => { setKind(v as SvDelegation["kind"]); setWho(""); }} />
      {kind !== "forms" ? <SelectField label={tr("wp4.evl.21")} value={school || null} options={me.schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => { setSchool(v); setWho(""); }} /> : null}
      <SelectField label={tr("wp4.sup.203")} value={who || null} options={uniq.map((p) => ({ value: p.user_id, label: `${p.name} (${ROLE[p.role] ?? p.role})` }))} onChange={setWho} placeholder={tr("wp4.sup.35")} />
      {kind === "approve" ? <SelectField label={tr("wp4.sup.204")} value={form} options={[{ value: "", label: tr("wp4.sup.205") }, ...keys.map(([value, label]) => ({ value, label }))]} onChange={setForm} /> : null}
      {kind === "read" ? <SelectField label={tr("wp4.sup.206")} value={asgId || null} options={(asg.data ?? []).filter((a) => a.school_id === school && (a.state === "ended" || a.state === "cancelled")).map((a) => ({ value: a.id, label: tr("wp4.sup.207", { n1: a.supervisor, n2: riyadhText(a.ends_at) }) }))} onChange={setAsg} placeholder={tr("wp4.sup.35")} /> : null}
      <DateTimePick label={tr("wp4.sup.208")} iso={st0} set={setSt0} />
      <DateTimePick label={tr("wp4.sup.209")} iso={en} set={setEn} />
      <TextField label={tr("wp4.sup.80")} value={why} onChangeText={setWhy} />
      <StaffActions>
        <Button title={tr("wp4.sup.210")} disabled={busy || !who || !en || why.trim().length < 3 || (kind === "read" && !asgId)} onPress={() => run(() => rpc("sv_deleg_save", { _p: { org_id: org, school_id: kind === "forms" ? null : school, delegate_id: who, kind, form_key: kind === "approve" ? form || null : null, assignment_id: kind === "read" ? asgId : null, starts_at: st0, ends_at: en, reason: why } }), tr("wp4.sup.211"), () => onDone(true))} />
        <Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => onDone(false)} />
      </StaffActions>
    </Nested>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  card: { backgroundColor: th.s.surface, borderRadius: 20, padding: 14, gap: 8, borderWidth: 1, borderColor: pk(th, "#D6ECE3", th.s.border) },
  line: { fontSize: 12.5, lineHeight: 20 },
  chk: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: pk(th, "#9DB8AE", th.s.muted), alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: th.s.primary, borderColor: th.s.primary },
});

export const StaffSupervision: React.FC<{ onBack: () => void; initialTab?: Tab; sub?: { view?: "plans" | "visits"; cal?: "list" | "week" | "month"; open?: string; res?: "library" | "manage" | "portfolio" | "dashboard"; resId?: string; formId?: string; link?: { id?: string; view?: string; pd?: string; lo?: string; rs?: string } } }> = (p) => <><ExportHost /><StaffSupervisionInner {...p} /></>;
