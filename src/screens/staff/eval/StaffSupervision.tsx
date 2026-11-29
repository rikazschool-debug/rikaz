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
import { T } from "../../../theme/teacher";
import { ltr, ExportHost } from "./kit";
import { Filler } from "./sv/Filler";
import { PlansVisits } from "./sv/Work";
import { TeachersDevelopment } from "./sv/Pd";
import { LearningOutcomes } from "./sv/Lo";
import { ResourcesTab } from "./sv/Res";
import { FormEditor } from "./sv/FormEditor";
import { APPROVAL, canUse, diffSpecs, DOMAINS, filterCards, formCards, formDomain, formPurpose, PURPOSES, type FormFilter } from "./sv/forms";
import { ACTION_LABEL, ASG_STATE, canCreate, DELEG_KIND, FORM_STATUS, fromRiyadh, missingFields, REC_STATUS, recordNo, riyadhParts, riyadhText, sourceLine, type Named, type SvAssignment, type SvDelegation, type SvForm, type SvMe, type SvRecord, type SvRecordFull, type SvRecordStatus } from "./sv/model";

/** Detail page inside the hub: the hub already owns the scroll view and top bar, so this is only a back row and a title. */
const Nested: React.FC<{ title: string; subtitle?: string; onBack: () => void; children?: React.ReactNode }> = ({ title, subtitle, onBack, children }) => (
  <View style={{ gap: 12 }}>
    <StaffActions><Button title="رجوع" variant="ghost" onPress={onBack} /></StaffActions>
    <AppText weight="extrabold" color={T.ink} style={{ fontSize: 18 }}>{title}</AppText>
    {subtitle ? <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{subtitle}</AppText> : null}
    {children}
  </View>
);

type Tab = "work" | "pd" | "outcomes" | "resources" | "records" | "assign" | "forms" | "deleg";
const REC_TONE: Record<SvRecordStatus, StaffTone> = { draft: "muted", submitted: "blue", needs_info: "danger", approved: "mint" };
type Pool = { supervisors: Named[]; teachers: (Named & { specialization?: string | null; course_ids?: string[] })[]; subjects: Named[]; courses: (Named & { teacher_id?: string })[] };
type Staff = { user_id: string; school_id: string; role: string; name: string };
const ROLE: Record<string, string> = { principal: "مدير", vice_principal: "وكيل", supervisor: "مشرف", dept_head: "رئيس قسم", org_owner: "مالك" };

const StaffSupervisionInner: React.FC<{ onBack: () => void; initialTab?: Tab; sub?: { view?: "plans" | "visits"; cal?: "list" | "week" | "month"; open?: string; res?: "library" | "manage" | "portfolio" | "dashboard"; resId?: string; formId?: string; link?: { id?: string; view?: string; pd?: string; lo?: string; rs?: string } } }> = ({ onBack, initialTab, sub }) => {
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
    return ([["work", "الخطط والزيارات", true], ["pd", "المعلمون والتطوير", true], ["outcomes", "نواتج التعلم", true], ["resources", "الموارد والتقارير", true], ["records", "السجلات الإشرافية", true], ["assign", "الإسناد الإشرافي", m.owner || anyP || anyS || m.schools.some((s) => s.can_assign)], ["forms", "مكتبة النماذج", m.owner || m.forms_admin || anyP || anyS], ["deleg", "التفويضات", m.owner]] as [Tab, string, boolean][]).filter((t) => t[2]).map(([key, label]) => ({ key, label }));
  }, [m]);
  if (!org) return <SSubPage title="الإشراف التربوي" onBack={onBack}><Notice tone="info">اختر المؤسسة أولًا</Notice></SSubPage>;
  return (
    <SSubPage title="الإشراف التربوي" subtitle="الإسناد، والنماذج وإصداراتها، والسجلات ومراجعتها واعتمادها. لا أحد يعتمد عمله، ولا درجات أو أوزان غير معتمدة." onBack={onBack} refreshing={me.loading} onRefresh={me.reload}>
      {me.error ? <Notice tone="error">تعذر تحميل بيانات الإشراف</Notice> : null}
      {m ? (
        <>
          {tabs.length > 1 ? <SChips items={tabs} value={tab} onChange={(t) => { setLink({ n: link.n + 1 }); setTab(t); }} label="أقسام الإشراف" /> : null}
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
function Records({ org, me, use, clearUse, initialOpen }: { org: string; me: SvMe; use?: string | undefined; clearUse: () => void; initialOpen?: string | undefined }) {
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
      <SChips items={([["all", "الكل"], ["mine", "بانتظار عملي"], ["review", "بانتظار اعتمادي"], ["teacher", "تخصّني كمعلم"], ["handover", "تحتاج تسليمًا"]] as const).map(([key, label]) => ({ key, label, count: all.filter((r) => pick(r, key)).length }))} value={f} onChange={setF} label="تصنيف السجلات" />
      {creatable ? <StaffActions><Button title="نموذج جديد" onPress={() => setCreating(true)} /></StaffActions> : null}
      {creating ? <NewRecord org={org} me={me} preset={use} onDone={(id) => { setCreating(false); clearUse(); if (id) { list.reload(); setOpen(id); } }} /> : null}
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={all.length ? "لا سجلات في هذا التصنيف" : "لا توجد سجلات إشرافية بعد"} onRetry={list.reload} render={(r) => (
        <StaffRow key={r.id} icon={ClipboardCheck} tone={REC_TONE[r.status]} title={r.title} onPress={() => setOpen(r.id)}
          lines={[`${r.school}${r.teacher ? ` — ${r.teacher}` : ""} · الإصدار ${ltr(r.form_version)}`, `أعدّه ${r.author}${r.handler ? ` · يتابعه الآن ${r.handler}` : ""}`, riyadhText(r.updated_at)]}
          chips={[{ label: REC_STATUS[r.status], tone: REC_TONE[r.status] }, ...(r.can_work ? [{ label: "بانتظار عملك", tone: "blue" as StaffTone }] : []), ...(r.can_approve ? [{ label: "بانتظار اعتمادك", tone: "blue" as StaffTone }] : []), ...(r.needs_handover ? [{ label: "انتهى الإسناد: يحتاج مسؤولًا", tone: "danger" as StaffTone }] : []), ...(r.teacher_id && r.status !== "draft" ? [{ label: r.teacher_ack_at ? "اطّلع المعلم" : "لم يطّلع المعلم بعد", tone: "muted" as StaffTone }] : [])]} />
      )} />
    </>
  );
}

function NewRecord({ org, me, preset, onDone }: { org: string; me: SvMe; preset?: string | undefined; onDone: (id?: string) => void }) {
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
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15 }}>نموذج جديد</AppText>
      {node}
      <SelectField label="الفرع" value={school || null} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => { setSchool(v); setKey(""); setTeacher(""); }} />
      <SelectField label="النموذج" value={key || null} options={options.map((x) => ({ value: x.key, label: x.title }))} onChange={(v) => { setKey(v); setTeacher(""); }} placeholder="— اختر —" />
      {form?.spec.teacher ? <SelectField label="المعلم" value={teacher || null} options={(teachers.data ?? []).map((t) => ({ value: t.id, label: t.name }))} onChange={setTeacher} placeholder="— اختر —" /> : null}
      {form?.spec.teacher && teachers.data && !teachers.data.length ? <AppText color={T.text2} style={{ fontSize: 12 }}>لا يوجد معلمون ضمن نطاقك الحالي في هذا الفرع.</AppText> : null}
      {preset && !forms.loading && !options.some((x) => x.key === preset) ? <Notice tone="error">النموذج المختار غير متاح لك للإنشاء في هذا الفرع (يحتاج اعتمادًا للمؤسسة ودورًا مناسبًا أو إسنادًا ساريًا).</Notice> : null}
      {!options.length && !forms.loading ? <AppText color={T.text2} style={{ fontSize: 12 }}>لا توجد نماذج يمكنك إنشاؤها في هذا الفرع الآن. المشرف يحتاج إسنادًا ساريًا.</AppText> : null}
      {form ? <AppText color={T.text2} style={{ fontSize: 12 }}>{form.purpose} — الإصدار {ltr(form.version)}</AppText> : null}
      <StaffActions>
        <Button title="إنشاء مسودة" disabled={busy || !form || (!!form.spec.teacher && !teacher)} onPress={() => run(async () => { const id = await rpc<string>("sv_rec_save", { _id: null, _rev: null, _p: { school_id: school, form_key: key, teacher_id: teacher || null, data: {} } }); onDone(id); }, "أُنشئت مسودة؛ أكملها ثم أرسلها")} />
        <Button title="إلغاء" variant="ghost" onPress={() => onDone()} />
      </StaffActions>
    </View>
  );
}

function RecordView({ id, org, onBack }: { id: string; org: string; onBack: () => void }) {
  const q = useLoad(() => rpc<SvRecordFull>("sv_rec_get", { _id: id }), [id]);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [comment, setComment] = useState("");
  const [rev, setRev] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  const r = q.data;
  if (q.loading && !r) return <Nested title="السجل" onBack={onBack}><Notice tone="info">جارٍ التحميل…</Notice></Nested>;
  if (!r) return <Nested title="السجل" onBack={onBack}><Notice tone="error">تعذر فتح السجل (قد لا يكون ضمن نطاقك)</Notice></Nested>;
  const spec = r.form_snapshot.spec; const cur = data ?? r.data; const miss = missingFields(spec, cur);
  const dirty = data !== null && JSON.stringify(data) !== JSON.stringify(r.data);
  const editing = r.can_work;
  const teacherOnly = !!r.private_hidden || (r.is_teacher && !r.can_work && !r.can_approve);
  const after = () => { setData(null); setRev(null); setComment(""); q.reload(); };
  const save = () => run(() => rpc("sv_rec_save", { _id: r.id, _rev: rev ?? r.rev, _p: { data: cur } }), "حُفظت المسودة", after);
  const act = (action: string, text: string | null = null, rv = r.rev) => run(() => rpc("sv_rec_act", { _id: r.id, _rev: rv, _action: action, _text: text }), ACTION_LABEL[action] ? `تم: ${ACTION_LABEL[action]}` : "تم", after);
  async function submit() {
    if (miss.length) { setMsg({ tone: "error", t: `أكمل قبل الإرسال: ${miss.join("، ")}` }); return; }
    if (!(await ask.confirm("إرسال السجل للمراجعة؟", "لا يُعدَّل بعد الإرسال إلا إن أُعيد.", "إرسال"))) return;
    if (dirty) { const ok = await run(() => rpc("sv_rec_save", { _id: r!.id, _rev: rev ?? r!.rev, _p: { data: cur } }), "حُفظت"); if (!ok) return; await act("submit", null, (rev ?? r!.rev) + 1); return; }
    await act("submit");
  }
  const stages: [string, boolean][] = [["مسودة", true], ["أُرسل للمراجعة", !!r.submitted_at], ...(spec.approve === "none" ? [] : [[r.status === "needs_info" ? "مطلوب استكماله" : "اعتماد المدير", r.status === "approved"] as [string, boolean]]), ...(r.teacher_id ? [["اطلاع المعلم", !!r.teacher_ack_at] as [string, boolean]] : [])];
  const src = r.form_snapshot.source;
  return (
    <Nested title={r.title} subtitle={`${REC_STATUS[r.status]} · الإصدار ${ltr(r.form_version)} · رقم السجل ${ltr(recordNo(r.id))}`} onBack={() => { if (dirty) { void ask.confirm("تغييرات غير محفوظة", "تجاهل التغييرات والرجوع؟", "تجاهل").then((ok) => ok && onBack()); } else onBack(); }}>
      {node}
      <View style={st.card}>
        <AppText color={T.text2} style={st.line}>{r.school}{r.teacher ? ` — المعلم: ${r.teacher}` : ""} · أعدّه {r.author}{r.handler ? ` · يتابعه ${r.handler}` : ""}{r.approver ? ` · اعتمده ${r.approver}` : ""}</AppText>
        <AppText color={T.text2} style={st.line}>{src.type === "official" ? `مستند إلى: ${src.title} — ${src.issuer}، ${src.version} (تحقق ${src.checked_on}). ${src.limits ?? ""}` : src.refs?.length ? `نموذج داخلي مستأنس بمراجع: ${src.refs.map((x) => `${x.title} (${x.issuer})`).join("؛ ")} — دون ادعاء اعتماد رسمي أو توافق كامل.` : "نموذج داخلي مقترح — لا يستند إلى وثيقة رسمية متحقق منها."}</AppText>
        <AppText color={T.ink} style={st.line}>{stages.map(([l, ok]) => `${ok ? "✓" : "○"} ${l}`).join("  ·  ")}</AppText>
        {r.private_hidden ? <AppText color={T.text2} style={st.line}>بعض البنود الداخلية لا تظهر في نسختك.</AppText> : null}
      </View>
      {r.needs_reason && r.status === "needs_info" ? <Notice tone="error">المطلوب استكماله: {r.needs_reason}</Notice> : null}
      {r.needs_handover ? <Notice tone="error">انتهى إسناد المشرف الذي أعدّ هذا السجل. يحدد المدير أو المالك مسؤولًا مخوّلًا لمتابعته.</Notice> : null}
      {editing ? <Notice tone={miss.length ? "info" : "success"}>{miss.length ? `يمكن حفظ المسودة ناقصة. قبل الإرسال أكمل: ${miss.join("، ")}` : "اكتملت الحقول المطلوبة، ويمكن الإرسال للمراجعة."}{dirty ? " • تغييرات غير محفوظة" : ""}</Notice> : null}
      {editing ? <SChips items={[{ key: "fill", label: "التعبئة" }, { key: "prev", label: "معاينة قبل الإرسال" }]} value={preview ? "prev" : "fill"} onChange={(k) => setPreview(k === "prev")} label="طريقة العرض" /> : null}
      <Filler spec={spec} data={cur} readOnly={!editing || preview} hidePrivate={teacherOnly} missing={miss} onChange={(d) => { if (rev === null) setRev(r.rev); setData(d); }} />
      {r.teacher_id && r.status !== "draft" ? (
        <View style={st.card}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5 }}>اطلاع المعلم وتعقيبه</AppText>
          <AppText color={T.text2} style={st.line}>الاطلاع لا يعني الموافقة، ولا يغني عن مراجعة المدير. {r.teacher_ack_at ? `اطّلع المعلم في ${riyadhText(r.teacher_ack_at)}` : "لم يطّلع المعلم بعد"}</AppText>
          {r.teacher_comment ? <Notice tone="info">تعقيب المعلم: {r.teacher_comment}</Notice> : null}
          {r.is_teacher ? (
            <>
              {!r.teacher_ack_at ? <StaffActions><Button title="اطلعت" variant="secondary" disabled={busy} onPress={() => act("ack")} /></StaffActions> : null}
              {r.status !== "approved" || r.form_key === "support_visit" ? (
                <>
                  <TextField label="تعقيبك (اختياري)" value={comment} onChangeText={setComment} multiline />
                  <StaffActions><Button title="حفظ التعقيب" variant="secondary" disabled={busy || comment.trim().length < 3} onPress={() => act("comment", comment)} /></StaffActions>
                </>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}
      <StaffActions>
        {editing ? (<><Button title="حفظ مسودة" variant="secondary" disabled={busy || !dirty} onPress={save} /><Button title="إرسال للمراجعة" disabled={busy} onPress={submit} /></>) : null}
        {r.can_approve ? (<>
          <Button title="طلب استكمال" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "ما المطلوب استكماله؟", label: "المطلوب", required: true, text: true, confirm: "طلب استكمال" }); if (t) act("request_info", t); }} />
          <Button title="اعتماد" disabled={busy} onPress={async () => { if (await ask.confirm("اعتماد هذا السجل؟", "بعد الاعتماد لا يُعدَّل إلا بإعادة فتح موثّقة.", "اعتماد")) act("approve"); }} /></>) : null}
        {r.can_reopen && !spec.sv3_plan ? <Button title="إعادة فتح للتعديل" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "سبب إعادة فتح السجل المعتمد", label: "السبب", required: true, text: true, confirm: "إعادة فتح" }); if (t) act("reopen", t); }} /> : null}
      </StaffActions>
      {r.needs_handover ? <Handover r={r} org={org} onDone={after} /> : null}
      <SSection title={`سجل الإجراءات (${ltr(r.events.length)})`} />
      {r.events.map((e, i) => <AppText key={i} color={T.text2} style={st.line}>{ACTION_LABEL[e.action] ?? e.action} · {e.actor} · {riyadhText(e.at)}{typeof e.details?.["text"] === "string" ? ` — ${e.details["text"]}` : ""}</AppText>)}
      {ask.node}
    </Nested>
  );
}

function Handover({ r, org, onDone }: { r: SvRecordFull; org: string; onDone: () => void }) {
  const asg = useLoad(() => rpc<SvAssignment[]>("sv_asg_list", { _org: org }), [org]);
  const cands = (asg.data ?? []).filter((a) => a.state === "current" && a.school_id === r.school_id && (!r.teacher_id || a.teacher_ids.includes(r.teacher_id)));
  const [to, setTo] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  return (
    <View style={st.card}>
      {node}
      <SelectField label="المسؤول المستلم" value={to || null} options={[{ value: "me", label: "أنا (مدير الفرع)" }, ...cands.map((a) => ({ value: a.supervisor_id, label: `${a.supervisor} (مسند إليه المعلم)` }))]} onChange={setTo} placeholder="— المستلم —" />
      <StaffActions><Button title="تسليم المتابعة" variant="secondary" disabled={!to || busy} onPress={async () => {
        const why = await ask.askText({ title: "سبب التسليم", label: "السبب", required: true }); if (!why) return;
        await run(async () => { const target = to === "me" ? (await supabase.auth.getUser()).data.user?.id : to; await rpc("sv_handover", { _id: r.id, _to: target, _reason: why }); }, "سُلّم السجل", onDone);
      }} /></StaffActions>
      {ask.node}
    </View>
  );
}

/* ---------------- الإسناد ---------------- */
const ASG_TONE: Record<string, StaffTone> = { current: "mint", future: "blue", ended: "muted", cancelled: "muted" };
function Assignments({ org, me }: { org: string; me: SvMe }) {
  const list = useLoad(() => rpc<SvAssignment[]>("sv_asg_list", { _org: org }), [org]);
  const [stt, setStt] = useState<"current" | "future" | "ended">("current");
  const [edit, setEdit] = useState<SvAssignment | "new" | null>(null);
  const [hist, setHist] = useState<string | null>(null);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const all = list.data ?? [];
  const inS = (a: SvAssignment, k: string) => (k === "ended" ? a.state === "ended" || a.state === "cancelled" : a.state === k);
  const manage = me.schools.filter((s) => s.principal || s.can_assign || me.owner);
  async function end(a: SvAssignment) {
    const why = await ask.askText({ title: a.state === "future" ? "إلغاء الإسناد" : "إنهاء الإسناد الآن", label: "السبب", required: true }); if (!why) return;
    await run(() => rpc("sv_asg_end", { _id: a.id, _rev: a.rev, _reason: why }), "انتهى الإسناد", list.reload);
  }
  if (edit) return <AssignForm org={org} me={me} a={edit === "new" ? null : edit} schools={manage} onDone={(ok) => { setEdit(null); if (ok) list.reload(); }} />;
  return (
    <>
      {node}
      <AppText color={T.text2} style={st.line}>يعمل المشرف داخل فرعه وإسناده الساري فقط، وتنتهي صلاحيته بانتهاء الإسناد.</AppText>
      <SChips items={(["current", "future", "ended"] as const).map((key) => ({ key, label: key === "current" ? "الحالية" : key === "future" ? "المستقبلية" : "المنتهية", count: all.filter((a) => inS(a, key)).length }))} value={stt} onChange={setStt} label="حالة الإسناد" />
      {manage.length ? <StaffActions><Button title="إسناد جديد" onPress={() => setEdit("new")} /></StaffActions> : null}
      <StaffList loading={list.loading} error={list.error} rows={all.filter((a) => inS(a, stt))} emptyTitle="لا توجد إسنادات" onRetry={list.reload} render={(a) => (
        <StaffRow key={a.id} icon={Users} tone={ASG_TONE[a.state] ?? "muted"} title={`${a.supervisor} — ${a.school}`}
          lines={[`${riyadhText(a.starts_at)} ← ${riyadhText(a.ends_at)}`, `المعلمون: ${a.teachers.map((t) => t.name).join("، ") || "—"}`, a.courses.length ? `المقررات: ${a.courses.map((t) => t.name).join("، ")}` : null, a.subjects.length ? `المواد: ${a.subjects.map((t) => t.name).join("، ")}` : null, `السبب: ${a.cancel_reason ?? a.reason}`, `أنشأه ${a.created_by_name}${a.handover ? ` · ${ltr(a.handover)} سجل يحتاج تسليمًا` : ""}`]}
          chips={[{ label: ASG_STATE[a.state], tone: ASG_TONE[a.state] ?? "muted" }]}>
          <StaffActions>
            {a.can_manage && (a.state === "current" || a.state === "future") ? (<><Button title="تعديل" variant="secondary" onPress={() => setEdit(a)} /><Button title={a.state === "future" ? "إلغاء" : "إنهاء الآن"} variant="secondary" disabled={busy} onPress={() => end(a)} /></>) : null}
            <Button title="سجل التغيير" variant="ghost" onPress={() => setHist(hist === a.id ? null : a.id)} />
          </StaffActions>
          {hist === a.id ? <AsgHistory id={a.id} /> : null}
        </StaffRow>
      )} />
      {ask.node}
    </>
  );
}
function AsgHistory({ id }: { id: string }) {
  const q = useLoad(() => rpc<{ action: string; actor: string; at: string }[]>("sv_asg_events", { _id: id }), [id]);
  return <View style={{ gap: 2 }}>{(q.data ?? []).map((e, i) => <AppText key={i} color={T.text2} style={st.line}>{ACTION_LABEL[e.action] ?? e.action} · {e.actor} · {riyadhText(e.at)}</AppText>)}</View>;
}
function Checks({ label, items, sel, set }: { label: string; items: Named[]; sel: string[]; set: (v: string[]) => void }) {
  return (
    <View style={st.card}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{label}</AppText>
      {!items.length ? <AppText color={T.text2} style={{ fontSize: 12 }}>لا يوجد</AppText> : items.map((t) => {
        const on = sel.includes(t.id);
        return <Pressable key={t.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t.name} onPress={() => set(on ? sel.filter((x) => x !== t.id) : [...sel, t.id])} style={st.chk}><View style={[st.box, on && st.boxOn]}>{on ? <AppText color="#fff" style={{ fontSize: 12, lineHeight: 16 }}>✓</AppText> : null}</View><AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{t.name}</AppText></Pressable>;
      })}
    </View>
  );
}
function DateTimePick({ label, iso, set, disabled }: { label: string; iso: string; set: (iso: string) => void; disabled?: boolean }) {
  const p = riyadhParts(iso || null);
  if (disabled) return <AppText color={T.text2} style={st.line}>{label}: {riyadhText(iso)}</AppText>;
  return <View style={{ gap: 6 }}><DateField label={`${label} (الرياض)`} value={p.date} onChange={(d) => set(fromRiyadh(d, p.time || "08:00") ?? "")} /><TimeField label={`${label}: الوقت`} value={p.time} onChange={(t) => set(fromRiyadh(p.date || riyadhParts(new Date().toISOString()).date, t) ?? "")} /></View>;
}
function AssignForm({ org: _org, me: _me, a, schools, onDone }: { org: string; me: SvMe; a: SvAssignment | null; schools: SvMe["schools"]; onDone: (ok: boolean) => void }) {
  const [school, setSchool] = useState(a?.school_id ?? schools[0]?.id ?? "");
  const [sup, setSup] = useState(a?.supervisor_id ?? ""); const [tch, setTch] = useState<string[]>(a?.teacher_ids ?? []); const [crs, setCrs] = useState<string[]>(a?.course_ids ?? []); const [sub, setSub] = useState<string[]>(a?.subject_ids ?? []);
  const started = !!a && new Date(a.starts_at).getTime() <= Date.now();
  const [st0, setSt0] = useState(a?.starts_at ?? new Date().toISOString()); const [en, setEn] = useState(a?.ends_at ?? ""); const [why, setWhy] = useState(a?.reason ?? "");
  const pool = useLoad(() => (school ? rpc<Pool>("sv_pool", { _school: school }) : Promise.resolve(null)), [school]);
  const { busy, run, node } = useRunner();
  const courses = (pool.data?.courses ?? []).filter((c) => !c.teacher_id || tch.includes(c.teacher_id));
  return (
    <Nested title={a ? "تعديل الإسناد" : "إسناد جديد"} subtitle="الإسناد محدد بفرع واحد ومدة ومعلمين." onBack={() => onDone(false)}>
      {node}
      <SelectField label="الفرع (فرع واحد)" value={school || null} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={a ? () => undefined : (v) => { setSchool(v); setSup(""); setTch([]); setCrs([]); setSub([]); }} />
      <SelectField label="المشرف" value={sup || null} options={(pool.data?.supervisors ?? []).map((s) => ({ value: s.id, label: s.name }))} onChange={a ? () => undefined : setSup} placeholder="— اختر —" />
      {pool.data && !pool.data.supervisors.length ? <AppText color={T.text2} style={st.line}>لا يوجد مشرف نشط في هذا الفرع. أضف الدور من «المستخدمون والأدوار».</AppText> : null}
      <DateTimePick label="البداية" iso={st0} set={setSt0} disabled={started} />
      {started ? <AppText color={T.text2} style={st.line}>لا تتغير بداية إسناد بدأ</AppText> : null}
      <DateTimePick label="النهاية" iso={en} set={setEn} />
      {pool.data ? (<>
        <Checks label="المعلمون المسندون" items={pool.data.teachers.map((t) => ({ id: t.id, name: t.name + (t.specialization ? ` — ${t.specialization}` : "") }))} sel={tch} set={setTch} />
        <Checks label="المقررات (من مقررات المعلمين المختارين)" items={courses} sel={crs} set={setCrs} />
        <Checks label="التخصصات أو المواد" items={pool.data.subjects} sel={sub} set={setSub} />
      </>) : null}
      <TextField label="سبب الإسناد" value={why} onChangeText={setWhy} />
      <StaffActions>
        <Button title="حفظ الإسناد" disabled={busy || !sup || !tch.length || !en || why.trim().length < 3} onPress={() => run(() => rpc("sv_asg_save", { _id: a?.id ?? null, _rev: a?.rev ?? null, _p: { school_id: school, supervisor_id: sup, teacher_ids: tch, course_ids: crs.filter((c) => courses.some((x) => x.id === c)), subject_ids: sub, starts_at: started ? a!.starts_at : st0, ends_at: en, reason: why } }), "حُفظ الإسناد", () => onDone(true))} />
        <Button title="إلغاء" variant="ghost" onPress={() => onDone(false)} />
      </StaffActions>
    </Nested>
  );
}

/* ---------------- مكتبة النماذج ---------------- */
function FormLibrary({ org, me, useForm, initialOpen }: { org: string; me: SvMe; useForm: (key: string) => void; initialOpen?: string }) {
  const q = useLoad(() => rpc<SvForm[]>("sv_form_list", { _org: org }), [org]);
  const [open, setOpen] = useState<string | null>(initialOpen ?? null);
  const [flt, setFlt] = useState<FormFilter>({ q: "", domain: "", purpose: "", approval: "" });
  const cards = useMemo(() => formCards(q.data ?? []), [q.data]);
  const shown = filterCards(cards, flt);
  const sel = (q.data ?? []).find((f) => f.id === open);
  if (sel) return <FormDetail f={sel} all={q.data ?? []} me={me} org={org} useForm={useForm} onBack={() => setOpen(null)} onOpen={setOpen} refresh={q.reload} />;
  const all = { value: "", label: "الكل" };
  return (
    <>
      <AppText color={T.text2} style={st.line}>القوالب العامة للمعاينة فقط، ولا يُنشأ منها سجل قبل اعتمادها للمؤسسة. الإصدار المعتمد لا يتغير؛ أي تطوير ينشئ إصدارًا جديدًا يعتمده المالك أو مفوَّضه، ويحتفظ كل سجل بإصداره.</AppText>
      <SSearch value={flt.q} onChange={(v) => setFlt({ ...flt, q: v })} placeholder="بحث بالاسم أو الوصف" label="بحث في النماذج" />
      <SelectField label="المجال" value={flt.domain} options={[all, ...Object.entries(DOMAINS).map(([value, label]) => ({ value, label }))]} onChange={(v) => setFlt({ ...flt, domain: v })} />
      <SelectField label="الغرض" value={flt.purpose} options={[all, ...PURPOSES.map((p) => ({ value: p, label: p }))]} onChange={(v) => setFlt({ ...flt, purpose: v })} />
      <SelectField label="حالة الاعتماد" value={flt.approval} options={[all, ...Object.entries(APPROVAL).map(([value, label]) => ({ value, label }))]} onChange={(v) => setFlt({ ...flt, approval: v })} />
      <AppText color={T.text2} style={st.line}>{ltr(shown.length)} من {ltr(cards.length)} نموذجًا</AppText>
      <StaffList loading={q.loading} error={q.error} rows={shown} emptyTitle="لا نماذج مطابقة" onRetry={q.reload} render={(c) => {
        const f = c.main;
        return (
          <StaffRow key={c.key} icon={FileText} tone={c.approval === "adopted" || c.approval === "branch" ? "mint" : "muted"} title={f.title}
            lines={[`${DOMAINS[formDomain(f.kind)]} · ${formPurpose(f.kind)}`, f.purpose, `الاعتماد: ${APPROVAL[c.approval]}${f.school ? ` (${f.school})` : ""}${c.pending.length ? ` · ${c.pending.map((p) => `إ${p.version} ${FORM_STATUS[p.status]}`).join("، ")}` : ""}`, `المصدر: ${sourceLine(f.source)}`, `الإصدار ${ltr(f.version)}${c.newerTemplate ? ` · يتوفر قالب أحدث (إ${c.newerTemplate.version})` : ""}`]}>
            <StaffActions><Button title="معاينة وتفاصيل" variant="secondary" onPress={() => setOpen(f.id)} />{canUse(f) ? <Button title="استخدام النموذج" onPress={() => useForm(f.key)} /> : null}</StaffActions>
          </StaffRow>
        );
      }} />
    </>
  );
}

type FTab = "preview" | "versions" | "source";
function FormDetail({ f, all, me, org, useForm, onBack, onOpen, refresh }: { f: SvForm; all: SvForm[]; me: SvMe; org: string; useForm: (k: string) => void; onBack: () => void; onOpen: (id: string) => void; refresh: () => void }) {
  const [tab, setTab] = useState<FTab>("preview"); const [prev, setPrev] = useState<Record<string, unknown>>({});
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const versions = all.filter((x) => x.key === f.key).sort((a, b) => (a.org_id ? 1 : 0) - (b.org_id ? 1 : 0) || b.version - a.version);
  const card = formCards(all).find((c) => c.key === f.key);
  const principalOf = me.schools.filter((s) => s.principal);
  const act = async (action: string, msg: string, reason: string | null = null) => { await run(() => rpc("sv_form_act", { _id: f.id, _rev: f.rev, _action: action, _reason: reason }), msg, refresh); };
  const draftFrom = (school: string | null, msg: string) => run(async () => { const id = await rpc<string>("sv_form_draft", { _org: org, _from: f.id, _school: school }); refresh(); if (id) onOpen(id); }, msg);
  return (
    <Nested title={f.title} subtitle={`الإصدار ${f.version} — ${f.is_template ? "قالب عام" : FORM_STATUS[f.status]}${f.school ? ` · تخصيص فرع: ${f.school}` : ""}`} onBack={onBack}>
      {node}
      <View style={st.card}>
        <AppText color={T.ink} style={st.line}>{f.purpose}</AppText>
        <AppText color={T.text2} style={st.line}>المصدر: {sourceLine(f.source)} · الاعتماد: {f.is_template ? "غير معتمد للمؤسسة — للمعاينة فقط" : f.status === "published" ? (f.adopter ? `اعتمده للمؤسسة ${f.adopter} في ${riyadhText(f.adopted_at ?? null)}` : f.publisher ? `اعتمده ${f.publisher} في ${riyadhText(f.published_at)}` : "معتمد") : FORM_STATUS[f.status]}</AppText>
        {f.return_reason && f.status === "draft" ? <Notice tone="error">أُعيد: {f.return_reason}</Notice> : null}
      </View>
      <StaffActions>
        {canUse(f) ? <Button title="استخدام النموذج" onPress={() => useForm(f.key)} /> : null}
        {f.can_adopt ? <Button title="اعتماد للمؤسسة" disabled={busy} onPress={async () => { if (await ask.confirm("اعتماد هذا القالب للمؤسسة؟", "تُحفظ نسخة ثابتة باسمك وتاريخ اليوم، ويصبح متاحًا لإنشاء السجلات.", "اعتماد")) await run(async () => { const id = await rpc<string>("sv_form_adopt", { _org: org, _template: f.id }); refresh(); if (id) onOpen(id); }, "اعتُمد النموذج للمؤسسة"); }} /> : null}
        {f.is_template && !f.can_adopt && me.forms_admin && card?.newerTemplate?.id === f.id ? <Button title="مسودة من هذا القالب للمؤسسة" variant="secondary" disabled={busy} onPress={() => draftFrom(null, "أُنشئت مسودة إصدار من القالب الأحدث؛ قارنها ثم أرسلها للمراجعة")} /> : null}
        {f.status === "published" && me.forms_admin && !f.school_id && !f.is_template ? <Button title="تطوير بإصدار جديد" variant="secondary" disabled={busy} onPress={() => draftFrom(null, "أُنشئت مسودة إصدار جديد")} /> : null}
        {f.status === "published" && !f.is_template ? principalOf.map((s) => <Button key={s.id} title={`اقتراح تعديل لـ${s.name}`} variant="secondary" disabled={busy} onPress={() => draftFrom(s.id, "أُنشئ اقتراح تخصيص للفرع (مسودة غير نافذة)")} />) : null}
        {f.can_edit ? <Button title="إرسال للمراجعة" disabled={busy} onPress={async () => { if (await ask.confirm("إرسال المسودة للمراجعة؟", "لا تُعدَّل بعدها إلا إن أُعيدت.", "إرسال")) act("review", "أُرسلت للمراجعة"); }} /> : null}
        {f.can_publish ? (<>
          <Button title="اعتماد للمؤسسة" disabled={busy} onPress={async () => { if (await ask.confirm("اعتماد هذا الإصدار ونشره؟", "يُؤرشف الإصدار المعتمد السابق، وتبقى السجلات السابقة على إصدارها.", "اعتماد")) act("publish", "اعتُمد الإصدار"); }} />
          <Button title="إعادة للتعديل" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "سبب الإعادة", label: "السبب", required: true }); if (t) act("return", "أُعيدت المسودة", t); }} /></>) : null}
        {f.status === "published" && me.forms_admin && f.org_id ? <Button title="أرشفة" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("أرشفة هذا الإصدار؟", "لن يُستخدم في سجلات جديدة.", "أرشفة")) act("archive", "أُرشف"); }} /> : null}
      </StaffActions>
      {f.status === "review" && !f.can_publish && me.forms_admin ? <AppText color={T.text2} style={st.line}>لا يعتمد أحد عمله: يعتمده شخص غير من أعدّه، مثل مفوَّض مستقل.</AppText> : null}
      {f.can_edit ? <FormEditor key={f.id + f.rev} f={f} branch={!!f.school_id} onSaved={refresh} /> : null}
      <SChips items={[{ key: "preview", label: "معاينة تفاعلية" }, { key: "versions", label: `الإصدارات والمقارنة (${versions.length})` }, { key: "source", label: "المرجع والأدوار" }]} value={tab} onChange={setTab} label="أقسام النموذج" />
      {tab === "preview" ? (f.spec.embedded ? <Notice tone="info">يُعبّأ هذا النموذج من داخل سجل آخر (مثل زيارة الدعم الصفي): زر «اطلعت» وحقل التعقيب للمعلم صاحب السجل.</Notice> : <><AppText color={T.text2} style={st.line}>جرّب التعبئة؛ المعاينة لا تحفظ شيئًا. الحقول المعلَّمة بـ* إلزامية عند الإرسال.</AppText><Filler spec={f.spec} data={prev} onChange={setPrev} missing={missingFields(f.spec, prev)} /><AppText color={T.text2} style={st.line}>ناقص قبل الإرسال: {missingFields(f.spec, prev).join("، ") || "لا شيء"}</AppText></>) : null}
      {tab === "versions" ? <Versions f={f} versions={versions} onOpen={onOpen} /> : null}
      {tab === "source" ? <SourcePanel f={f} /> : null}
      {ask.node}
    </Nested>
  );
}
const REF_KIND: Record<string, string> = { saudi: "متطلب أو مرجع سعودي", intl: "ممارسة دولية استرشادية", internal: "اختيار داخلي" };
const ROLE_ROWS: [string, string][] = [["create", "ينشئ"], ["edit", "يعدّل"], ["review", "يراجع"], ["approve", "يعتمد"], ["view", "يطّلع"], ["export", "يصدّر"]];
function Versions({ f, versions, onOpen }: { f: SvForm; versions: SvForm[]; onOpen: (id: string) => void }) {
  const others = versions.filter((v) => v.id !== f.id);
  const def = others.find((v) => v.id === f.based_on) ?? others.find((v) => v.status === "published") ?? others[0];
  const [cmp, setCmp] = useState(def?.id ?? ""); const other = versions.find((v) => v.id === cmp);
  const [older, newer] = other ? (other.version <= f.version && (other.org_id || !f.org_id) ? [other, f] : [f, other]) : [f, f];
  const changes = other ? diffSpecs(older.spec, newer.spec) : [];
  const name = (v: SvForm) => `${v.is_template ? "قالب" : v.school ? `تخصيص ${v.school}` : "المؤسسة"} إ${v.version} (${v.is_template && v.status === "published" ? "متاح" : FORM_STATUS[v.status]})`;
  return (
    <View style={{ gap: 10 }}>
      {versions.map((v) => <Pressable key={v.id} accessibilityRole="button" accessibilityLabel={name(v)} onPress={() => onOpen(v.id)} style={[st.card, v.id === f.id && { borderColor: T.primary }]}><AppText weight={v.id === f.id ? "bold" : "regular"} color={T.ink} style={st.line}>{name(v)}</AppText></Pressable>)}
      {others.length ? (
        <View style={st.card}>
          <SelectField label={`مقارنة ${name(f)} مع`} value={cmp || null} options={others.map((v) => ({ value: v.id, label: name(v) }))} onChange={setCmp} />
          {other ? <AppText color={T.text2} style={st.line}>التغييرات من {name(older)} إلى {name(newer)}. السجلات السابقة تحتفظ بحقولها وإصدارها.</AppText> : null}
          {other ? (changes.length ? changes.map((c, i) => <AppText key={i} color={T.ink} style={st.line}>{c.kind === "added" ? "＋ إضافة" : c.kind === "removed" ? "－ حذف" : "～ تعديل"} · {c.where}: {c.detail}</AppText>) : <AppText color={T.ink} style={st.line}>لا فروق في الحقول بين الإصدارين.</AppText>) : null}
        </View>
      ) : null}
    </View>
  );
}
function SourcePanel({ f }: { f: SvForm }) {
  const s = f.source;
  return (
    <View style={st.card}>
      <AppText color={T.ink} style={st.line}>{s.type === "official" ? `المرجع: ${s.title} — ${s.issuer} — ${s.version} · تحقق ${s.checked_on}. ${s.limits ?? ""}${s.url ? ` · ${s.url}` : ""}` : (s.note ?? "نموذج داخلي.")}</AppText>
      {(s.refs ?? []).map((r, i) => <AppText key={i} color={T.ink} style={st.line}>{REF_KIND[r.kind] ?? r.kind}: {r.title} — {r.issuer} · {r.version} · تحقق {r.checked_on}{"\n"}الاستخدام: {r.use}{"\n"}الحدود: {r.limits}{r.url ? `\n${r.url}` : ""}</AppText>)}
      <AppText color={T.text2} style={st.line}>الاستناد إلى مرجع لا يعني اعتمادًا رسميًا من الجهة أو توافقًا كاملًا معها.</AppText>
      {ROLE_ROWS.filter(([k]) => f.roles[k]).map(([k, l]) => <AppText key={k} color={T.ink} style={st.line}>{l}: {f.roles[k]}</AppText>)}
      <AppText color={T.ink} style={st.line}>معيار القبول: {f.acceptance}{"\n"}المخرج: {f.outputs}</AppText>
      {f.spec.autofill ? <AppText color={T.text2} style={st.line}>يُعبّأ تلقائيًا من مصادره: {f.spec.autofill.join("، ")}</AppText> : null}
      <AppText color={T.text2} style={st.line}>أعدّه {f.creator}</AppText>
    </View>
  );
}

/* ---------------- التفويضات ---------------- */
function Delegations({ org, me }: { org: string; me: SvMe }) {
  const q = useLoad(() => rpc<SvDelegation[]>("sv_deleg_list", { _org: org }), [org]);
  const [adding, setAdding] = useState(false);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  if (adding) return <DelegForm org={org} me={me} onDone={(ok) => { setAdding(false); if (ok) q.reload(); }} />;
  return (
    <>
      {node}
      <AppText color={T.text2} style={st.line}>التفويض محدد بالعمل والنطاق والمدة، ويمنحه مدير النظام فقط. لا يعتمد المفوَّض عملًا كتبه، ولا يحصل على صلاحية عامة.</AppText>
      {me.owner ? <StaffActions><Button title="تفويض جديد" onPress={() => setAdding(true)} /></StaffActions> : null}
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد تفويضات" onRetry={q.reload} render={(d) => (
        <StaffRow key={d.id} icon={Lock} tone={d.live ? "mint" : "muted"} title={DELEG_KIND[d.kind]}
          lines={[`${d.delegate}${d.school ? ` — ${d.school}` : " — كل المجموعة"}${d.form_key ? ` · نموذج: ${d.form_key}` : ""}${d.record_id ? " · سجل محدد" : ""}`, `${riyadhText(d.starts_at)} ← ${riyadhText(d.ends_at)}`, `السبب: ${d.reason}${d.granter ? ` · منحه ${d.granter}` : ""}`]}
          chips={[{ label: d.revoked_at ? "ملغى" : d.live ? "ساري" : "غير ساري الآن", tone: d.live ? "mint" : "muted" }]}>
          {me.owner && !d.revoked_at ? <StaffActions><Button title="إلغاء" variant="secondary" disabled={busy} onPress={async () => { const why = await ask.askText({ title: "سبب إلغاء التفويض", label: "السبب", required: true, confirm: "إلغاء التفويض" }); if (why) run(() => rpc("sv_deleg_revoke", { _id: d.id, _reason: why }), "أُلغي التفويض", q.reload); }} /></StaffActions> : null}
        </StaffRow>
      )} />
      {ask.node}
    </>
  );
}
function DelegForm({ org, me, onDone }: { org: string; me: SvMe; onDone: (ok: boolean) => void }) {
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
    <Nested title="تفويض جديد" onBack={() => onDone(false)}>
      {node}
      <SelectField label="نوع التفويض" value={kind} options={Object.entries(DELEG_KIND).map(([value, label]) => ({ value, label }))} onChange={(v) => { setKind(v as SvDelegation["kind"]); setWho(""); }} />
      {kind !== "forms" ? <SelectField label="الفرع" value={school || null} options={me.schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => { setSchool(v); setWho(""); }} /> : null}
      <SelectField label="المفوَّض" value={who || null} options={uniq.map((p) => ({ value: p.user_id, label: `${p.name} (${ROLE[p.role] ?? p.role})` }))} onChange={setWho} placeholder="— اختر —" />
      {kind === "approve" ? <SelectField label="النموذج (اختياري لتضييق النطاق)" value={form} options={[{ value: "", label: "كل النماذج في الفرع" }, ...keys.map(([value, label]) => ({ value, label }))]} onChange={setForm} /> : null}
      {kind === "read" ? <SelectField label="الإسناد المنتهي" value={asgId || null} options={(asg.data ?? []).filter((a) => a.school_id === school && (a.state === "ended" || a.state === "cancelled")).map((a) => ({ value: a.id, label: `${a.supervisor} — حتى ${riyadhText(a.ends_at)}` }))} onChange={setAsg} placeholder="— اختر —" /> : null}
      <DateTimePick label="من" iso={st0} set={setSt0} />
      <DateTimePick label="إلى" iso={en} set={setEn} />
      <TextField label="السبب" value={why} onChangeText={setWhy} />
      <StaffActions>
        <Button title="منح التفويض" disabled={busy || !who || !en || why.trim().length < 3 || (kind === "read" && !asgId)} onPress={() => run(() => rpc("sv_deleg_save", { _p: { org_id: org, school_id: kind === "forms" ? null : school, delegate_id: who, kind, form_key: kind === "approve" ? form || null : null, assignment_id: kind === "read" ? asgId : null, starts_at: st0, ends_at: en, reason: why } }), "مُنح التفويض", () => onDone(true))} />
        <Button title="إلغاء" variant="ghost" onPress={() => onDone(false)} />
      </StaffActions>
    </Nested>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 14, gap: 8, borderWidth: 1, borderColor: "#D6ECE3" },
  line: { fontSize: 12.5, lineHeight: 20 },
  chk: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: "#9DB8AE", alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
});

export const StaffSupervision: React.FC<{ onBack: () => void; initialTab?: Tab; sub?: { view?: "plans" | "visits"; cal?: "list" | "week" | "month"; open?: string; res?: "library" | "manage" | "portfolio" | "dashboard"; resId?: string; formId?: string; link?: { id?: string; view?: string; pd?: string; lo?: string; rs?: string } } }> = (p) => <><ExportHost /><StaffSupervisionInner {...p} /></>;
