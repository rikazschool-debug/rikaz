/**
 * الأداء الوظيفي (HR). مصدر الويب: hr_.performance.tsx
 * مفاتيح الصلاحية: hr_performance.view | assign | review | publish | evidence | export (+ evaluator) من hr_ext_list/hr_pf_setup،
 * وعلم تفعيل الامتداد بقرار المالك. التصدير إلى Excel غير مبني.
 */
import React, { useState } from "react";
import { Users } from "../../../lib/icons";
import { SChips, SSection, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { extList, pfAssign, pfCycleSave, pfEvaluators, pfFormSave, pfGet, pfList, pfPeople, pfPublish, pfResolve, pfReview, pfSave, pfSetup, type Ext, type PfRev, type PfSetup } from "../../../api/staff-hr-a";
import { Extensions } from "./ext";
import { EventLog, FormCard, HrGate, Hint, Line, PickField, SaveCancel, ShareText, Toggle, ViewOnly, ltr, ridayh } from "./kit";

const PF_ST: Record<string, string> = { assigned: "بانتظار التقييم", submitted: "بانتظار المراجعة", returned: "أُعيد للمقيّم", reviewed: "روجع — بانتظار النشر", published: "منشور — بانتظار رد الموظف", acknowledged: "أقرّ الموظف", objected: "اعتراض قائم", resolved: "بُتّ في الاعتراض" };
const CAT: Record<string, string> = { teacher: "المعلمون", admin: "الإداريون", support: "الخدمات المساندة", staff: "عام" };
const ACT: Record<string, string> = { assign: "تكليف", save: "حفظ مسودة", submit: "إرسال للمراجعة", return: "إعادة", review_ok: "اعتماد المراجعة", publish: "نشر", ack: "إقرار الموظف", object: "اعتراض", amend: "تعديل النتيجة بعد الاعتراض", uphold: "تثبيت النتيجة" };

export const StaffHrPerformance: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const q = useLoad(() => extList(org), [org]);
  const d = q.data;
  const on = d?.items.find((i) => i.ext === "performance")?.enabled;
  const p = d?.performance;
  const can = !!p && (hrCan(p.view, perms, "hr_performance", "view") || hrCan(p.assign, perms, "hr_performance", "assign") || hrCan(p.review, perms, "hr_performance", "review") || hrCan(p.publish, perms, "hr_performance", "publish") || p.evaluator);
  return (
    <SSubPage title="الأداء الوظيفي" subtitle="تقييم ومراجعة ونشر وإقرار" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <HrGate loading={q.loading && !d} missing={!q.loading && !d} error={q.error} onRetry={q.reload} locked={!!d && !d.hr}>
        {d ? (
          <>
            {d.owner ? <Extensions org={org} d={d} only="performance" onDone={q.reload} /> : null}
            {!on ? <DataState empty emptyTitle="امتداد الأداء غير مفعّل" emptyHint={d.owner ? "فعّله أعلاه بقرار موثق." : "يفعّله مالك المؤسسة."} />
              : !can ? <DataState empty emptyTitle="لا تملك صلاحية هذا القسم" emptyHint="تُمنح الصلاحية من مالك المؤسسة." />
              : <Workspace org={org} d={d} />}
          </>
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function Workspace({ org, d }: { org: string; d: Ext }) {
  const sq = useLoad(() => pfSetup(org), [org]);
  const [tab, setTab] = useState<"reviews" | "setup">("reviews");
  if (sq.loading && !sq.data) return <DataState loading />;
  if (sq.error || !sq.data) return <DataState error onRetry={sq.reload} />;
  const s = sq.data;
  return (
    <>
      {s.caps.assign ? <SChips label="أقسام الأداء" value={tab} onChange={setTab} items={[{ key: "reviews", label: "التقييمات" }, { key: "setup", label: "النماذج والدورات" }]} /> : <ViewOnlyIf d={d} s={s} />}
      {tab === "setup" && s.caps.assign ? <SetupPanel org={org} s={s} reload={sq.reload} /> : <Reviews org={org} s={s} d={d} />}
    </>
  );
}
function ViewOnlyIf({ d, s }: { d: Ext; s: PfSetup }) {
  return !s.caps.review && !s.caps.publish && !d.performance.evaluator ? <ViewOnly /> : null;
}

function SetupPanel({ org, s, reload }: { org: string; s: PfSetup; reload: () => void }) {
  const blank = () => ({ id: "", name: "", category: "teacher", criteria: [{ key: "c1", label: "", weight: "50", max: "5" }, { key: "c2", label: "", weight: "50", max: "5" }] });
  const [f, setF] = useState<{ id: string; name: string; category: string; criteria: { key: string; label: string; weight: string; max: string }[] } | null>(null);
  const [c, setC] = useState<{ name: string; period_start: string; period_end: string } | null>(null);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      <SSection title="نماذج التقييم" />
      <Hint>أي تعديل على المعايير ينشئ إصدارًا جديدًا. التقييمات المسندة تحتفظ بنسختها ولا تتأثر.</Hint>
      {!f ? <StaffActions><Button title="نموذج جديد" onPress={() => setF(blank())} /></StaffActions> : (
        <FormCard title="نموذج تقييم" hint="الوزن نسبي، والنتيجة من 100. الدرجة القصوى لكل معيار من 1 إلى 10."
          actions={<SaveCancel busy={busy} disabled={!f.name.trim() || f.criteria.some((x) => !x.label.trim())} onCancel={() => setF(null)} onSave={() => run(() => pfFormSave(org, f.id || null, { name: f.name, category: f.category, criteria: f.criteria.map((x) => ({ key: x.key, label: x.label, weight: Number(x.weight), max: Number(x.max) })) }), "حُفظ النموذج", () => { setF(null); reload(); })} />}>
          <TextField label="اسم النموذج" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
          <PickField label="الفئة" value={f.category} onChange={(v) => setF({ ...f, category: v })} options={Object.entries(CAT).map(([value, label]) => ({ value, label }))} />
          {f.criteria.map((x, i) => (
            <React.Fragment key={x.key}>
              <TextField label={`المعيار ${i + 1}`} value={x.label} onChangeText={(v) => setF({ ...f, criteria: f.criteria.map((y, j) => (j === i ? { ...y, label: v } : y)) })} />
              <TextField label={`وزن المعيار ${i + 1}`} value={x.weight} keyboardType="decimal-pad" ltr onChangeText={(v) => setF({ ...f, criteria: f.criteria.map((y, j) => (j === i ? { ...y, weight: v } : y)) })} />
              <TextField label={`الدرجة القصوى ${i + 1}`} value={x.max} keyboardType="number-pad" ltr onChangeText={(v) => setF({ ...f, criteria: f.criteria.map((y, j) => (j === i ? { ...y, max: v } : y)) })} />
              {f.criteria.length > 1 ? <StaffActions><Button title="حذف المعيار" variant="ghost" onPress={() => setF({ ...f, criteria: f.criteria.filter((_, j) => j !== i) })} /></StaffActions> : null}
            </React.Fragment>
          ))}
          <StaffActions><Button title="+ معيار" variant="ghost" onPress={() => setF({ ...f, criteria: [...f.criteria, { key: `c${Date.now()}`, label: "", weight: "10", max: "5" }] })} /></StaffActions>
        </FormCard>
      )}
      {s.forms.length === 0 ? <DataState empty emptyTitle="لا توجد نماذج" /> : s.forms.map((x) => (
        <StaffRow key={x.id} icon={Users} tone="blue" title={x.name} chips={[{ label: `إصدار ${x.version}`, tone: "muted" }]} lines={[`${CAT[x.category] ?? x.category} · ${x.criteria.map((k) => `${k.label} (${k.weight})`).join("، ")}`]}>
          {!f ? <StaffActions><Button title="تعديل" variant="secondary" onPress={() => setF({ id: x.id, name: x.name, category: x.category, criteria: x.criteria.map((k) => ({ key: k.key, label: k.label, weight: String(k.weight), max: String(k.max) })) })} /></StaffActions> : null}
        </StaffRow>
      ))}
      <SSection title="دورات التقييم" />
      {!c ? <StaffActions><Button title="دورة جديدة" variant="secondary" onPress={() => setC({ name: "", period_start: "", period_end: "" })} /></StaffActions> : (
        <FormCard title="دورة تقييم" actions={<SaveCancel busy={busy} disabled={!c.name.trim() || !c.period_start || !c.period_end} onCancel={() => setC(null)} onSave={() => run(() => pfCycleSave(org, c), "أُضيفت الدورة", () => { setC(null); reload(); })} />}>
          <TextField label="الاسم" value={c.name} onChangeText={(v) => setC({ ...c, name: v })} />
          <DateField label="من" value={c.period_start} onChange={(v) => setC({ ...c, period_start: v })} />
          <DateField label="إلى" value={c.period_end} onChange={(v) => setC({ ...c, period_end: v })} />
        </FormCard>
      )}
      {s.cycles.length === 0 ? <DataState empty emptyTitle="لا توجد دورات" /> : s.cycles.map((x) => (
        <StaffRow key={x.id} icon={Users} tone={x.status === "open" ? "mint" : "muted"} title={x.name} chips={[{ label: x.status === "open" ? "مفتوحة" : "مغلقة", tone: x.status === "open" ? "mint" : "muted" }]} lines={[`${ltr(x.period_start)} ← ${ltr(x.period_end)}`]} />
      ))}
    </>
  );
}

function Reviews({ org, s, d }: { org: string; s: PfSetup; d: Ext }) {
  const [f, setF] = useState({ cycle: "", status: "", mine: false });
  const q = useLoad(() => pfList(org, f), [org, f.cycle, f.status, f.mine]);
  const [open, setOpen] = useState<string | null>(null);
  const [asg, setAsg] = useState<{ school: string; cycle: string; emp: string; form: string; evaluator: string } | null>(null);
  const people = useLoad(() => (asg?.school ? pfPeople(asg.school) : Promise.resolve([])), [asg?.school]);
  const evs = useLoad(() => (asg?.school ? pfEvaluators(asg.school) : Promise.resolve([])), [asg?.school]);
  const { busy, run, node } = useRunner();
  const openCycles = s.cycles.filter((c) => c.status === "open");
  const forms = s.forms.filter((x) => x.active);
  return (
    <>
      {node}
      <PickField label="الدورة" value={f.cycle} onChange={(v) => setF({ ...f, cycle: v })} options={[{ value: "", label: "كل الدورات" }, ...s.cycles.map((c) => ({ value: c.id, label: c.name }))]} />
      <PickField label="الحالة" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(PF_ST).map(([value, label]) => ({ value, label }))]} />
      {d.performance.evaluator ? <Toggle label="المسندة إليّ" value={f.mine} onChange={(v) => setF({ ...f, mine: v })} /> : null}
      {s.caps.assign && s.schools.length > 0 && openCycles.length > 0 && forms.length > 0 && !asg ? <StaffActions><Button title="إسناد تقييم" onPress={() => setAsg({ school: s.schools[0]!.id, cycle: openCycles[0]!.id, emp: "", form: forms[0]!.id, evaluator: "" })} /></StaffActions> : null}
      {asg ? (
        <FormCard title="إسناد تقييم" hint="تظهر في قائمة المقيّمين فقط الحسابات التي تملك صلاحية التقييم في هذه المدرسة."
          actions={<SaveCancel busy={busy} saveLabel="إسناد" disabled={!asg.emp || !asg.evaluator} onCancel={() => setAsg(null)} onSave={() => run(() => pfAssign(asg.cycle, asg.emp, asg.form, asg.evaluator), "أُسند التقييم", () => { setAsg(null); q.reload(); })} />}>
          <PickField label="المدرسة" value={asg.school} onChange={(v) => setAsg({ ...asg, school: v, emp: "", evaluator: "" })} options={s.schools.map((x) => ({ value: x.id, label: x.name }))} />
          <PickField label="الدورة" value={asg.cycle} onChange={(v) => setAsg({ ...asg, cycle: v })} options={openCycles.map((x) => ({ value: x.id, label: x.name }))} />
          <PickField label="الموظف" value={asg.emp} placeholder="اختر…" onChange={(v) => setAsg({ ...asg, emp: v })} options={(people.data ?? []).map((x) => ({ value: x.id, label: x.name }))} />
          <PickField label="النموذج" value={asg.form} onChange={(v) => setAsg({ ...asg, form: v })} options={forms.map((x) => ({ value: x.id, label: `${x.name} (إصدار ${x.version})` }))} />
          <PickField label="المقيّم" value={asg.evaluator} placeholder="اختر…" onChange={(v) => setAsg({ ...asg, evaluator: v })} options={(evs.data ?? []).map((x) => ({ value: x.user_id, label: x.name }))} />
        </FormCard>
      ) : null}
      {s.caps.export ? <ShareText title="تقرير الأداء (بلا أدلة)" header={["الموظف", "الرقم", "المدرسة", "الدورة", "المقيّم", "الحالة", "النتيجة"]} rows={(q.data ?? []).map((r) => [r.employee, r.employee_no, r.school, r.cycle, r.evaluator, PF_ST[r.status] ?? r.status, r.total])} /> : null}
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد تقييمات" onRetry={q.reload} render={(r) => (
        <React.Fragment key={r.id}>
          <StaffRow icon={Users} tone={["published", "acknowledged", "resolved"].includes(r.status) ? "mint" : r.status === "objected" ? "danger" : "amber"} title={r.employee} onPress={() => setOpen(open === r.id ? null : r.id)}
            chips={[{ label: PF_ST[r.status] ?? r.status }]} lines={[`${r.cycle} · ${r.school} · المقيّم: ${r.evaluator}${r.total != null ? ` · ${r.total}/100` : ""}`]} />
          {open === r.id ? <Detail id={r.id} onDone={q.reload} /> : null}
        </React.Fragment>
      )} />
    </>
  );
}

function Detail({ id, onDone }: { id: string; onDone: () => void }) {
  const q = useLoad(() => pfGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [form, setForm] = useState<{ scores: Record<string, string>; comments: string; evidence: string[] } | null>(null);
  const [res, setRes] = useState<{ amend: boolean; note: string; total: string } | null>(null);
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const r: PfRev = q.data;
  const after = () => { setForm(null); setRes(null); q.reload(); onDone(); };
  const start = () => setForm({ scores: Object.fromEntries(r.criteria.map((c) => [c.key, r.scores[c.key] != null ? String(r.scores[c.key]) : ""])), comments: r.comments ?? "", evidence: (r.evidence ?? []).map((x) => x.ref) });
  const save = (submit: boolean) => run(() => pfSave(id, { scores: Object.fromEntries(Object.entries(form!.scores).filter(([, v]) => v !== "")), comments: form!.comments, evidence: form!.evidence }, submit), submit ? "أُرسل للمراجعة" : "حُفظت المسودة", after);
  const back = async () => { const n = await ask.askText({ title: "سبب الإعادة للمقيّم", label: "السبب" }); if (n) await run(() => pfReview(id, false, n), "أُعيد للمقيّم", after); };
  return (
    <>
      {node}{ask.node}
      <FormCard title={r.employee}>
        <Hint>{r.form} · {r.cycle} · المقيّم: {r.evaluator} · {PF_ST[r.status]}</Hint>
        {form ? (
          <>
            {r.criteria.map((c) => <TextField key={c.key} label={`${c.label} (وزن ${c.weight}، من ${c.max})`} value={form.scores[c.key] ?? ""} keyboardType="decimal-pad" ltr onChangeText={(v) => setForm({ ...form, scores: { ...form.scores, [c.key]: v } })} />)}
            <TextField label="ملاحظات تُنشر للموظف" value={form.comments} multiline onChangeText={(v) => setForm({ ...form, comments: v })} />
            {(r.sources ?? []).length > 0 ? <Hint>أدلة من التقييم الحالي (زيارات صفية وتقييمات شهرية معتمدة)</Hint> : null}
            {(r.sources ?? []).map((x) => <Toggle key={x.ref} label={`${x.date} — ${x.label}${x.summary ? ` · ${x.summary}` : ""}`} value={form.evidence.includes(x.ref)} onChange={(v) => setForm({ ...form, evidence: v ? [...form.evidence, x.ref] : form.evidence.filter((y) => y !== x.ref) })} />)}
            <StaffActions><Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => save(false)} /><Button title="إرسال للمراجعة" disabled={busy} onPress={() => save(true)} /><Button title="إلغاء" variant="ghost" onPress={() => setForm(null)} /></StaffActions>
          </>
        ) : (
          <>
            {r.criteria.map((c) => <Line key={c.key} k={`${c.label} (وزن ${c.weight})`} v={r.scores[c.key] != null ? `${r.scores[c.key]} / ${c.max}` : "—"} />)}
            <Line k="النتيجة" v={`${r.total ?? "—"} / 100${r.published_total != null ? ` · المنشورة ${r.published_total}` : ""}${r.final_total != null && r.final_total !== r.published_total ? ` · النهائية ${r.final_total}` : ""}`} />
            {r.comments ? <Hint>{r.comments}</Hint> : null}
            {r.evidence ? r.evidence.map((x) => <Hint key={x.ref}>دليل: {x.date} — {x.label}</Hint>) : r.evidence_hidden ? <Hint>توجد أدلة مرجعية تحتاج صلاحية الاطلاع على الأدلة.</Hint> : null}
            {r.review_note ? <Hint>ملاحظة المراجع ({r.reviewer}): {r.review_note}</Hint> : null}
            {r.objection ? <Hint tone="warn">اعتراض الموظف: {r.objection}</Hint> : null}
            {r.resolution ? <Hint>البت: {r.resolution === "amended" ? "عُدّلت النتيجة" : "ثُبّتت النتيجة"} — {r.resolution_note} ({r.resolved_by})</Hint> : null}
            <StaffActions>
              {r.can.evaluate ? <Button title={r.status === "returned" ? "تعديل التقييم" : "تعبئة التقييم"} onPress={start} /> : null}
              {r.can.review ? <><Button title="اعتماد المراجعة" disabled={busy} onPress={() => run(() => pfReview(id, true, null), "اعتُمدت المراجعة", after)} /><Button title="إعادة للمقيّم" variant="secondary" onPress={back} /></> : null}
              {r.can.publish ? <Button title="نشر للموظف" disabled={busy} onPress={() => run(() => pfPublish(id), "نُشرت النتيجة للموظف", after)} /> : null}
              {r.can.resolve && !res ? <Button title="البت في الاعتراض" variant="secondary" onPress={() => setRes({ amend: false, note: "", total: String(r.published_total ?? "") })} /> : null}
            </StaffActions>
          </>
        )}
      </FormCard>
      {res ? (
        <FormCard title="البت في الاعتراض" actions={<SaveCancel busy={busy} disabled={!res.note.trim() || (res.amend && !res.total)} onCancel={() => setRes(null)} onSave={() => run(() => pfResolve(id, res.amend, res.note, res.amend ? Number(res.total) : null), "صدر البت في الاعتراض", after)} />}>
          <PickField label="القرار" value={res.amend ? "1" : "0"} onChange={(v) => setRes({ ...res, amend: v === "1" })} options={[{ value: "0", label: "تثبيت النتيجة" }, { value: "1", label: "تعديل النتيجة" }]} />
          {res.amend ? <TextField label="النتيجة المعدلة" value={res.total} keyboardType="decimal-pad" ltr onChangeText={(v) => setRes({ ...res, total: v })} /> : null}
          <TextField label="مسوغات القرار" value={res.note} onChangeText={(v) => setRes({ ...res, note: v })} />
        </FormCard>
      ) : null}
      {(r.events ?? []).length > 0 ? <EventLog rows={r.events!.map((e) => ({ at: ltr(ridayh(e.at)), label: ACT[e.action] ?? e.action, by: e.by, reason: e.reason }))} /> : null}
    </>
  );
}
