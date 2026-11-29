/**
 * التوظيف (HR).
 * مصدر الويب: hr_.recruit.tsx + components/hr/extensions.tsx
 * مفاتيح الصلاحية: hr_recruit.view | manage | approve | convert | export من hr_ext_list (+ علم تفعيل الامتداد بقرار المالك).
 */
import React, { useState } from "react";
import { Users } from "../../../lib/icons";
import { SChips, SSection, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { extList, rcCandidate, rcCandidates, rcCandidateSave, rcConvert, rcInterview, rcOfferAct, rcOfferSave, rcStage, rcVacancies, rcVacancyAct, rcVacancySave, type Ext, type Offer, type Vac } from "../../../api/staff-hr-a";
import { Extensions, sar } from "./ext";
import { FormCard, HrGate, Hint, Line, PickField, SaveCancel, ShareText, ViewOnly, ltr } from "./kit";

const VS: Record<string, string> = { requested: "احتياج بانتظار الاعتماد", open: "شاغر مفتوح", rejected: "مرفوض", filled: "مكتمل", closed: "مغلق" };
const CS: Record<string, string> = { applied: "متقدم", screening: "قيد الفرز", shortlisted: "قائمة مختصرة", interview: "مقابلة", offer: "عرض", accepted: "قبل العرض", rejected: "مستبعد", withdrawn: "منسحب", converted: "حُوّل إلى موظف" };
const OS: Record<string, string> = { draft: "مسودة بانتظار الاعتماد", approved: "معتمد — بانتظار رد المرشح", accepted: "مقبول", declined: "اعتذر", superseded: "مستبدل بإصدار أحدث", withdrawn: "مسحوب" };
const RES: Record<string, string> = { pass: "ناجح", hold: "معلّق", fail: "غير ناجح" };

export const StaffHrRecruit: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const q = useLoad(() => extList(org), [org]);
  const d = q.data;
  const on = d?.items.find((i) => i.ext === "recruit")?.enabled;
  const view = hrCan(d?.recruit.view, perms, "hr_recruit", "view");
  return (
    <SSubPage title="التوظيف" subtitle="من الاحتياج إلى التحويل لموظف" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <HrGate loading={q.loading && !d} missing={!q.loading && !d} error={q.error} onRetry={q.reload} locked={!!d && !d.hr}>
        {d ? (
          <>
            {d.owner ? <Extensions org={org} d={d} only="recruit" onDone={q.reload} /> : null}
            {!on ? <DataState empty emptyTitle="امتداد التوظيف غير مفعّل" emptyHint={d.owner ? "فعّله أعلاه بقرار موثق." : "يفعّله مالك المؤسسة."} />
              : !view ? <DataState empty emptyTitle="لا تملك صلاحية هذا القسم" emptyHint="تُمنح الصلاحية من مالك المؤسسة." />
              : <Workspace org={org} d={d} manage={hrCan(d.recruit.manage, perms, "hr_recruit", "manage")} />}
          </>
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function Workspace({ org, d, manage }: { org: string; d: Ext; manage: boolean }) {
  const [st, setSt] = useState("");
  const vq = useLoad(() => rcVacancies(org, st), [org, st]);
  const [vac, setVac] = useState<string | null>(null);
  const [nv, setNv] = useState<{ school_id: string; job_title: string; subject: string; stage: string; seats: string; reason: string } | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const vact = async (v: Vac, action: string) => {
    let r: string | null = null;
    if (action !== "approve") { r = await ask.askText({ title: action === "reject" ? "سبب الرفض" : "سبب الإغلاق", label: "السبب" }); if (!r) return; }
    await run(() => rcVacancyAct(v.id, v.rev, action, r), "حُدّث الشاغر", vq.reload);
  };
  return (
    <>
      {node}{ask.node}
      {!manage && !(vq.data ?? []).some((v) => v.can.decide || v.can.add || v.can.close) ? <ViewOnly /> : null}
      <SChips label="حالة الشاغر" value={st} onChange={setSt} items={[{ key: "", label: "كل الحالات" }, ...Object.entries(VS).map(([key, label]) => ({ key, label }))]} />
      {manage && d.recruit_schools.length > 0 && !nv ? <StaffActions><Button title="احتياج جديد" onPress={() => setNv({ school_id: d.recruit_schools[0]!.id, job_title: "", subject: "", stage: "", seats: "1", reason: "" })} /></StaffActions> : null}
      {nv ? (
        <FormCard title="احتياج جديد" actions={<SaveCancel saveLabel="إرسال للاعتماد" busy={busy} disabled={!nv.job_title.trim() || !nv.reason.trim()} onCancel={() => setNv(null)} onSave={() => run(() => rcVacancySave(org, nv), "أُرسل الاحتياج للاعتماد", () => { setNv(null); vq.reload(); })} />}>
          <PickField label="المدرسة" value={nv.school_id} onChange={(v) => setNv({ ...nv, school_id: v })} options={d.recruit_schools.map((s) => ({ value: s.id, label: s.name }))} />
          <TextField label="المسمى الوظيفي" value={nv.job_title} onChangeText={(v) => setNv({ ...nv, job_title: v })} />
          <TextField label="عدد الشواغر" value={nv.seats} onChangeText={(v) => setNv({ ...nv, seats: v })} keyboardType="number-pad" ltr />
          <TextField label="التخصص/المقرر (اختياري)" value={nv.subject} onChangeText={(v) => setNv({ ...nv, subject: v })} />
          <TextField label="المرحلة (اختياري)" value={nv.stage} onChangeText={(v) => setNv({ ...nv, stage: v })} />
          <TextField label="مبرر الاحتياج" value={nv.reason} onChangeText={(v) => setNv({ ...nv, reason: v })} />
        </FormCard>
      ) : null}
      {d.recruit.export ? <ShareText title="احتياجات التوظيف" header={["المرجع", "المدرسة", "الوظيفة", "الحالة", "الشواغر", "المرشحون"]} rows={(vq.data ?? []).map((v) => [v.ref, v.school, v.job_title, VS[v.status] ?? v.status, v.seats, v.candidates])} /> : null}
      <StaffList loading={vq.loading} error={vq.error} rows={vq.data} emptyTitle="لا توجد احتياجات" onRetry={vq.reload} render={(v) => (
        <StaffRow key={v.id} icon={Users} tone={v.status === "open" ? "mint" : v.status === "requested" ? "amber" : "muted"} title={`${v.job_title} — ${v.school}`} onPress={() => setVac(vac === v.id ? null : v.id)}
          chips={[{ label: VS[v.status] ?? v.status, tone: v.status === "open" ? "mint" : v.status === "requested" ? "amber" : "muted" }]}
          lines={[`${ltr(v.ref)} · ${v.seats} شاغر · ${v.candidates} مرشح · ${v.hired} معيّن${v.subject ? ` · ${v.subject}` : ""}`, `${v.reason}${v.decided_by ? ` · قرار: ${v.decided_by}` : ""}${v.decision_reason ? ` — ${v.decision_reason}` : ""}`]}>
          {v.can.decide || v.can.close ? (
            <StaffActions>
              {v.can.decide ? <><Button title="اعتماد الشاغر" disabled={busy} onPress={() => vact(v, "approve")} /><Button title="رفض" variant="secondary" onPress={() => vact(v, "reject")} /></> : null}
              {v.can.close ? <Button title="إغلاق" variant="ghost" onPress={() => vact(v, "close")} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {vac ? <Candidates org={org} vac={(vq.data ?? []).find((v) => v.id === vac)} onChange={vq.reload} /> : null}
    </>
  );
}

function Candidates({ org, vac, onChange }: { org: string; vac: Vac | undefined; onChange: () => void }) {
  const lq = useLoad(() => (vac ? rcCandidates(org, vac.id) : Promise.resolve([])), [org, vac?.id]);
  const [open, setOpen] = useState<string | null>(null);
  const [nc, setNc] = useState<Record<"full_name" | "national_id" | "email" | "phone" | "education" | "experience" | "languages", string> | null>(null);
  const { busy, run, node } = useRunner();
  if (!vac) return null;
  const fields = [["full_name", "الاسم"], ["education", "التعليم"], ["experience", "الخبرة"], ["languages", "اللغات"], ["national_id", "رقم الهوية (حساس)"], ["email", "البريد (حساس)"], ["phone", "الجوال (حساس)"]] as const;
  return (
    <>
      {node}
      <SSection title={`مرشحو ${vac.job_title}`} />
      <Hint>الهوية وبيانات التواصل تظهر وتُدخل لمن يملك صلاحية البيانات الحساسة فقط.</Hint>
      {vac.can.add && !nc ? <StaffActions><Button title="مرشح جديد" onPress={() => setNc({ full_name: "", national_id: "", email: "", phone: "", education: "", experience: "", languages: "" })} /></StaffActions> : null}
      {nc ? (
        <FormCard title="مرشح جديد" actions={<SaveCancel busy={busy} disabled={!nc.full_name.trim()} onCancel={() => setNc(null)} onSave={() => run(() => rcCandidateSave(vac.id, nc), "أُضيف المرشح", () => { setNc(null); lq.reload(); onChange(); })} />}>
          {fields.map(([k, l]) => <TextField key={k} label={l} value={nc[k]} onChangeText={(v) => setNc({ ...nc, [k]: v })} ltr={["national_id", "email", "phone"].includes(k)} />)}
        </FormCard>
      ) : null}
      <StaffList loading={lq.loading} error={lq.error} rows={lq.data} emptyTitle="لا يوجد مرشحون" onRetry={lq.reload} render={(c) => (
        <React.Fragment key={c.id}>
          <StaffRow icon={Users} tone={c.stage === "converted" || c.stage === "accepted" ? "mint" : c.stage === "rejected" || c.stage === "withdrawn" ? "danger" : "amber"} title={c.full_name} onPress={() => setOpen(open === c.id ? null : c.id)} chips={[{ label: CS[c.stage] ?? c.stage }]} />
          {open === c.id ? <CandPanel id={c.id} onDone={() => { lq.reload(); onChange(); }} /> : null}
        </React.Fragment>
      )} />
    </>
  );
}

function CandPanel({ id, onDone }: { id: string; onDone: () => void }) {
  const q = useLoad(() => rcCandidate(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [iv, setIv] = useState<{ panel: string; held_on: string; result: string; notes: string; criteria: { name: string; score: string }[] } | null>(null);
  const [of, setOf] = useState<{ job_title: string; start_date: string; basic: string; allowances: string; notes: string } | null>(null);
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const c = q.data;
  const after = () => { setIv(null); setOf(null); q.reload(); onDone(); };
  const stage = async (s: string) => {
    let r: string | null = null;
    if (["rejected", "withdrawn"].includes(s)) { r = await ask.askText({ title: "السبب", label: "السبب" }); if (!r) return; }
    await run(() => rcStage(c.id, c.rev, s, r), "حُدّثت المرحلة", after);
  };
  const respond = async (o: Offer, action: "accept" | "decline") => {
    const ref = await ask.askText({ title: "مرجع رد المرشح (توقيع أو رسالة)", label: "المرجع" });
    if (!ref) return;
    let r: string | null = null;
    if (action === "decline") { r = await ask.askText({ title: "سبب الاعتذار", label: "السبب" }); if (!r) return; }
    await run(() => rcOfferAct(o.id, action, ref, r), action === "accept" ? "سُجّل القبول" : "سُجّل الاعتذار", after);
  };
  const convert = async () => {
    if (!(await ask.confirm("تحويل المرشح إلى ملف موظف؟", "يتم مرة واحدة فقط، دون إنشاء حساب دخول أو تكليف أكاديمي.", "تحويل"))) return;
    try { await rcConvert(c.id, c.rev, false); after(); }
    catch (e) {
      const m = String((e as { message?: string })?.message ?? "");
      if (m.includes("EXISTS:") && (await ask.confirm(m.replace("EXISTS:", "") + " — ربط المرشح بالملف الموجود؟", undefined, "ربط"))) await run(() => rcConvert(c.id, c.rev, true), "رُبط بالملف الموجود", after);
      else await run(() => Promise.reject(e), "");
    }
  };
  return (
    <>
      {node}{ask.node}
      <FormCard title={c.full_name}>
        <Line k="الشاغر" v={`${c.vacancy} · ${ltr(c.vacancy_ref)} · ${CS[c.stage]}${c.stage_reason ? ` — ${c.stage_reason}` : ""}`} />
        <Line k="الهوية" v={ltr(c.national_id)} />
        <Line k="التواصل" v={c.sensitive ? ltr([c.email, c.phone].filter(Boolean).join(" · ") || null) : "محجوب"} />
        <Line k="التعليم" v={c.education} /><Line k="الخبرة" v={c.experience} /><Line k="اللغات" v={c.languages} />
        {c.employee_id ? <Hint>حُوّل إلى موظف بواسطة {c.converted_by}</Hint> : null}
        {c.can.manage ? (
          <StaffActions>
            {c.stage === "applied" ? <Button title="بدء الفرز" variant="secondary" onPress={() => stage("screening")} /> : null}
            {c.stage === "screening" ? <Button title="إلى القائمة المختصرة" variant="secondary" onPress={() => stage("shortlisted")} /> : null}
            {["screening", "shortlisted", "interview"].includes(c.stage) && !iv ? <Button title="تسجيل مقابلة" variant="secondary" onPress={() => setIv({ panel: "", held_on: "", result: "pass", notes: "", criteria: [{ name: "", score: "3" }] })} /> : null}
            {["interview", "offer"].includes(c.stage) && c.interviews.some((i) => i.result === "pass") && !of ? <Button title={c.offers.length ? "إصدار جديد للعرض" : "إعداد عرض"} onPress={() => setOf({ job_title: c.vacancy, start_date: "", basic: "", allowances: "", notes: "" })} /> : null}
            <Button title="استبعاد" variant="ghost" onPress={() => stage("rejected")} /><Button title="انسحاب" variant="ghost" onPress={() => stage("withdrawn")} />
          </StaffActions>
        ) : null}
      </FormCard>
      {iv ? (
        <FormCard title="مقابلة" actions={<SaveCancel busy={busy} disabled={!iv.panel.trim()} onCancel={() => setIv(null)} saveLabel="حفظ المقابلة" onSave={() => run(() => rcInterview(c.id, { panel: iv.panel, result: iv.result, notes: iv.notes, ...(iv.held_on ? { held_on: iv.held_on } : {}), criteria: iv.criteria.map((x) => ({ name: x.name, score: Number(x.score) })) }), "سُجّلت المقابلة", after)} />}>
          <TextField label="اللجنة" value={iv.panel} onChangeText={(v) => setIv({ ...iv, panel: v })} />
          <DateField label="تاريخ المقابلة" value={iv.held_on} onChange={(v) => setIv({ ...iv, held_on: v })} />
          <PickField label="النتيجة" value={iv.result} onChange={(v) => setIv({ ...iv, result: v })} options={Object.entries(RES).map(([value, label]) => ({ value, label }))} />
          <TextField label="ملاحظات" value={iv.notes} onChangeText={(v) => setIv({ ...iv, notes: v })} />
          {iv.criteria.map((x, i) => (
            <React.Fragment key={i}>
              <TextField label={`المعيار ${i + 1}`} value={x.name} onChangeText={(v) => setIv({ ...iv, criteria: iv.criteria.map((y, j) => (j === i ? { ...y, name: v } : y)) })} />
              <PickField label={`درجة المعيار ${i + 1}`} value={x.score} onChange={(v) => setIv({ ...iv, criteria: iv.criteria.map((y, j) => (j === i ? { ...y, score: v } : y)) })} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))} />
            </React.Fragment>
          ))}
          <StaffActions><Button title="+ معيار" variant="ghost" onPress={() => setIv({ ...iv, criteria: [...iv.criteria, { name: "", score: "3" }] })} /></StaffActions>
        </FormCard>
      ) : null}
      {of ? (
        <FormCard title="عرض وظيفي" actions={<SaveCancel busy={busy} disabled={!of.job_title.trim() || !of.start_date || !of.basic} onCancel={() => setOf(null)} saveLabel="حفظ العرض" onSave={() => run(() => rcOfferSave(c.id, c.rev, of), "حُفظ العرض بإصدار جديد بانتظار الاعتماد", after)} />}>
          <TextField label="المسمى" value={of.job_title} onChangeText={(v) => setOf({ ...of, job_title: v })} />
          <DateField label="تاريخ المباشرة" value={of.start_date} onChange={(v) => setOf({ ...of, start_date: v })} />
          <TextField label="الأجر الأساسي (ر.س)" value={of.basic} onChangeText={(v) => setOf({ ...of, basic: v.replace(/[^\d.]/g, "") })} keyboardType="decimal-pad" ltr />
          <TextField label="البدلات (وصف)" value={of.allowances} onChangeText={(v) => setOf({ ...of, allowances: v })} />
          <TextField label="ملاحظات" value={of.notes} onChangeText={(v) => setOf({ ...of, notes: v })} />
        </FormCard>
      ) : null}
      {c.interviews.length ? (
        <FormCard title="المقابلات">
          {c.interviews.map((i) => <Hint key={i.id}>• {ltr(i.held_on)} — {i.panel} — {RES[i.result]}{i.criteria.length ? ` — ${i.criteria.map((x) => `${x.name}: ${x.score}/5`).join("، ")}` : ""}{i.notes ? ` — ${i.notes}` : ""}</Hint>)}
        </FormCard>
      ) : null}
      {c.offers.map((o) => (
        <StaffRow key={o.id} icon={Users} tone={o.status === "accepted" ? "mint" : o.status === "approved" || o.status === "draft" ? "amber" : "muted"} title={`الإصدار ${o.version} — ${o.terms.job_title} — ${sar(o.terms.basic)}`} chips={[{ label: OS[o.status] ?? o.status, tone: (o.status === "accepted" ? "mint" : "amber") as StaffTone }]}
          lines={[`المباشرة ${ltr(o.terms.start_date)}${o.terms.allowances ? ` · ${o.terms.allowances}` : ""} · أعدّه ${o.created_by}${o.approved_by ? ` · اعتمده ${o.approved_by}` : ""}${o.response_ref ? ` · مرجع الرد ${o.response_ref}` : ""}`]}>
          <StaffActions>
            {o.can_approve ? <Button title="اعتماد العرض" disabled={busy} onPress={() => run(() => rcOfferAct(o.id, "approve", null, null), "اعتُمد العرض", after)} /> : null}
            {o.status === "approved" && c.can.manage ? <><Button title="تسجيل القبول" variant="secondary" onPress={() => respond(o, "accept")} /><Button title="تسجيل الاعتذار" variant="ghost" onPress={() => respond(o, "decline")} /></> : null}
          </StaffActions>
        </StaffRow>
      ))}
      {c.can.convert ? <StaffActions><Button title="تحويل إلى موظف" onPress={convert} /></StaffActions> : null}
    </>
  );
}
