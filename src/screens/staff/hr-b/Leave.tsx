// الإجازات (الموارد البشرية): طلبات، استئذان، أرصدة، أنواع وسياسات.
// مصدر الويب: routes/_authenticated/app/hr_.leave.tsx + components/hr/leave.tsx + p10.tsx.
// الصلاحيات (من hr_leave_caps على الخادم كما في الويب): hr_leave.view | approve | balances | settings | export.
//  - الطلبات والاستئذان: view. القرار والتعديل والإلغاء: من can لكل صف. الأرصدة: view أو balances، التسوية والمنح: balances.
//  - الأنواع والسياسات وأيام العمل: setup.can_edit (settings أو المالك). التصدير Excel/PDF غير مبني في الجوال.
import React, { useState } from "react";
import { CalendarCheck } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { SSearch } from "../../../components/student/SKit";
import { LV_EVENT, LV_STATUS, WEEKDAYS, daysTxt, dtm, leaveBalances, leaveCancel, leaveChange, leaveDecide, leaveGet, leaveGrant, leaveAdjust, leaveList, leavePolicySave, leaveReturn, leaveSetup, leaveTypeSave, leaveUpdate, leaveWorkdaysSave, leaveCaps, latin, policyTxt, LTR, riyadhToday, type BalRow, type LeaveCaps, type LeavePolicy, type LeaveRow, type LeaveSetup, type LeaveType } from "../../../api/staff-hr-b";
import { Block, DateField, ExportBar, FormSheet, Hint, HrPage, Notice, Pick, ReadOnlyNote, Stats, Tabs, TextField, Toggle, toneOf, useLoad } from "./kit";
import { PermQueue } from "./Perm";

/** ورقة تفاصيل الطلب مع كل إجراءاتها (can من الخادم). */
export const LeaveSheet: React.FC<{ id: string; onClose: () => void; onDone: () => void }> = ({ id, onClose, onDone }) => {
  const q = useLoad(() => leaveGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [mode, setMode] = useState<"" | "edit" | "change" | "back">("");
  const [f, setF] = useState({ from: "", to: "", note: "", reason: "" });
  const r = q.data;
  const done = () => { setMode(""); q.reload(); onDone(); };
  if (!r) return <FormSheet open title="تفاصيل الإجازة" onClose={onClose} onSubmit={onClose} submitLabel="إغلاق"><Hint>{q.error ? "تعذر التحميل." : "جارٍ التحميل…"}</Hint></FormSheet>;
  const stage = r.can.manager ? "manager" : r.can.hr ? "hr" : null;
  const decide = async (d: "approve" | "return" | "reject") => {
    let why: string | undefined;
    if (d !== "approve") { const t = await ask.askText({ title: d === "return" ? "سبب الإرجاع للتعديل" : "سبب الرفض", label: "السبب" }); if (!t) return; why = t; }
    await run(() => leaveDecide(r.id, r.rev, d, why), d === "approve" ? (stage === "manager" ? "وافقت وأُحيل الطلب للموارد البشرية" : "اعتُمدت الإجازة") : d === "return" ? "أُعيد الطلب للموظف" : "رُفض الطلب", done);
  };
  const cancel = async () => { const t = await ask.askText({ title: r.status === "approved" ? "سبب إلغاء الإجازة المعتمدة (يُعاد الرصيد وتُرفع أيام الغياب)" : "سبب إلغاء الطلب", label: "السبب" }); if (t) await run(() => leaveCancel(r.id, r.rev, t), "أُلغي الطلب", done); };
  const submit = () => {
    if (mode === "edit") return run(() => leaveUpdate(r.id, r.rev, f.from, f.to, f.note), "أُعيد إرسال الطلب", done);
    if (mode === "change") return run(() => leaveChange(r.id, f.to, f.reason), "أُرسل طلب تعديل المدة", done);
    return run(() => leaveReturn(r.id, r.rev, f.from, f.reason), "سُجلت العودة وأعيدت الأيام غير المستخدمة", done);
  };
  return (
    <>
      <FormSheet open title={`${r.type} — ${r.employee}`} desc={`${r.school ?? ""} · قُدّم ${dtm(r.requested_at)}`} onClose={mode ? () => setMode("") : onClose} onSubmit={mode ? submit : onClose} submitLabel={mode ? "حفظ" : "إغلاق"} busy={busy}
        canSubmit={mode === "edit" ? !!f.from && !!f.to : mode === "change" ? !!f.to && !!f.reason.trim() : mode === "back" ? !!f.from && !!f.reason.trim() : true}>
        {ask.node}{node}
        {!mode ? (
          <>
            <StaffRow icon={CalendarCheck} title={`${LTR(r.start_date)} ← ${LTR(r.end_date)} (${daysTxt(r.days)})`} chips={[{ label: LV_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
              lines={[r.actual_end && `آخر يوم فعلي: ${LTR(r.actual_end)} (المخصوم ${daysTxt(r.taken)})`, r.parent && `تعديل لإجازة: ${LTR(r.parent.start_date)} ← ${LTR(r.parent.end_date)} (${daysTxt(r.parent.days)})`,
                `المدير المباشر: ${r.manager ?? "لا يوجد — يذهب الطلب للموارد البشرية مباشرة"}`, r.manager_by && `موافقة المدير: ${r.manager_by} · ${r.manager_at ? dtm(r.manager_at) : ""}`, r.hr_by && `الموارد البشرية: ${r.hr_by} · ${r.hr_at ? dtm(r.hr_at) : ""}`,
                r.teacher_days > 0 && `أيام غياب مسجلة للبدلاء: ${r.teacher_days}`, r.note && `ملاحظة: ${r.note}`, r.decision_reason && `سبب القرار: ${r.decision_reason}`, r.cancel_reason && `سبب الإلغاء: ${r.cancel_reason}`]} />
            {r.open_change ? <Notice tone="info">يوجد طلب تعديل مدة قيد الاعتماد؛ تبقى هذه الإجازة سارية حتى يُعتمد.</Notice> : null}
            <StaffActions>
              {stage ? <><StaffBtn title={stage === "manager" ? "موافقة وإحالة للموارد البشرية" : "اعتماد نهائي"} disabled={busy} onPress={() => decide("approve")} /><StaffBtn title="إرجاع للتعديل" variant="secondary" disabled={busy} onPress={() => decide("return")} /><StaffBtn title="رفض" variant="secondary" disabled={busy} onPress={() => decide("reject")} /></> : null}
              {r.can.edit ? <StaffBtn title="تعديل الطلب" variant="secondary" onPress={() => { setF({ from: r.start_date, to: r.end_date, note: r.note ?? "", reason: "" }); setMode("edit"); }} /> : null}
              {r.can.change ? <StaffBtn title="تمديد / تقصير" variant="secondary" onPress={() => { setF({ from: "", to: r.end_date, note: "", reason: "" }); setMode("change"); }} /> : null}
              {r.can.early_return ? <StaffBtn title="تسجيل عودة مبكرة" variant="secondary" onPress={() => { setF({ from: "", to: "", note: "", reason: "" }); setMode("back"); }} /> : null}
              {r.can.cancel ? <StaffBtn title={r.status === "approved" ? "إلغاء الإجازة" : "إلغاء الطلب"} variant="ghost" disabled={busy} onPress={cancel} /> : null}
            </StaffActions>
            {r.events?.length ? <Block title="السجل">{r.events.map((e, i) => <Hint key={i}>{`${dtm(e.at)} · ${e.by} · ${LV_EVENT[e.action] ?? e.action}${e.reason ? ` — ${e.reason}` : ""}`}</Hint>)}</Block> : null}
          </>
        ) : mode === "edit" ? (
          <>
            {r.parent_id ? <Hint>تاريخ البداية ثابت لطلب التعديل.</Hint> : <DateField label="من" value={f.from} onChange={(v) => setF({ ...f, from: v, to: f.to && f.to < v ? v : f.to })} />}
            <DateField label="إلى" value={f.to} min={f.from || undefined} onChange={(v) => setF({ ...f, to: v })} />
            <TextField label="ملاحظة" value={f.note} onChangeText={(v) => setF({ ...f, note: v })} />
          </>
        ) : mode === "change" ? (
          <>
            <DateField label="تاريخ النهاية الجديد" value={f.to} min={r.start_date} onChange={(v) => setF({ ...f, to: v })} />
            <TextField label="السبب" value={f.reason} onChangeText={(v) => setF({ ...f, reason: v })} />
            <Hint>يمر التمديد أو التقصير على المدير المباشر ثم الموارد البشرية، وتبقى الإجازة الحالية سارية حتى الاعتماد.</Hint>
          </>
        ) : (
          <>
            <DateField label="تاريخ المباشرة" value={f.from} min={r.start_date} max={r.end_date} onChange={(v) => setF({ ...f, from: v })} />
            <TextField label="السبب" value={f.reason} onChangeText={(v) => setF({ ...f, reason: v })} />
          </>
        )}
      </FormSheet>
    </>
  );
};

export const leaveRowCard = (r: LeaveRow, onOpen: () => void, withEmp = true) => (
  <StaffRow key={r.id} icon={CalendarCheck} tone={r.status.startsWith("pending") ? "amber" : "mint"} title={withEmp ? `${r.employee} · ${r.type}` : r.type} onPress={onOpen}
    chips={[{ label: LV_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
    lines={[`${LTR(r.start_date)} ← ${LTR(r.end_date)} (${daysTxt(r.days)})`, r.school, r.parent && "طلب تعديل مدة"]} />
);

const Requests: React.FC<{ org: string; setup: LeaveSetup | null; canExport: boolean }> = ({ org, setup, canExport }) => {
  const [f, setF] = useState({ q: "", status: "", type: "", school: "", from: "", to: "" });
  const [open, setOpen] = useState<string | null>(null);
  const q = useLoad(() => leaveList(org, f), [org, f.q, f.status, f.type, f.school, f.from, f.to]);
  const rows = q.data ?? [];
  const c = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <Stats value={f.status} onPick={(k) => setF({ ...f, status: k })} items={[{ key: "pending_manager", label: "عند المدير المباشر", n: c("pending_manager") }, { key: "pending_hr", label: "بانتظار اعتمادنا", n: c("pending_hr") }, { key: "approved", label: "معتمدة", n: c("approved") }, { key: "returned", label: "أُعيدت للتعديل", n: c("returned") }]} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder="بحث بالاسم أو الرقم الوظيفي" label="بحث" />
      <Pick label="الحالة" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(LV_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      <Pick label="النوع" value={f.type} onChange={(v) => setF({ ...f, type: v })} options={[{ value: "", label: "كل الأنواع" }, ...(setup?.types ?? []).map((t) => ({ value: t.id, label: t.name }))]} />
      {(setup?.schools.length ?? 0) > 1 ? <Pick label="المدرسة" value={f.school} onChange={(v) => setF({ ...f, school: v })} options={[{ value: "", label: "كل المدارس" }, ...setup!.schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
      <DateField label="من" value={f.from} onChange={(v) => setF({ ...f, from: v })} />
      <DateField label="إلى" value={f.to} onChange={(v) => setF({ ...f, to: v })} />
      <ExportBar show={canExport} title="سجل الإجازات" head={["الموظف", "الرقم الوظيفي", "المدرسة", "النوع", "من", "إلى", "آخر يوم فعلي", "الأيام", "الحالة", "المدير", "اعتماد الموارد"]}
        rows={rows.map((r) => [r.employee, r.employee_no, r.school ?? "", r.type, r.start_date, r.end_date, r.actual_end ?? "", Number(r.days), LV_STATUS[r.status] ?? r.status, r.manager_by ?? "", r.hr_by ?? ""])}
        notes={[f.status ? LV_STATUS[f.status] ?? "" : "", f.from ? `من ${f.from}` : "", f.to ? `إلى ${f.to}` : "", f.q ? `بحث: ${f.q}` : ""].filter(Boolean)} />
      <StaffList loading={q.loading} error={!!q.error} rows={rows} emptyTitle="لا توجد طلبات إجازة" onRetry={q.reload} render={(r) => leaveRowCard(r, () => setOpen(r.id))} />
      {open ? <LeaveSheet id={open} onClose={() => setOpen(null)} onDone={q.reload} /> : null}
    </>
  );
};

const Balances: React.FC<{ org: string; k: LeaveCaps; setup: LeaveSetup | null }> = ({ org, k, setup }) => {
  const year = new Date().getFullYear();
  const [f, setF] = useState({ year: String(year), type: "", school: "", q: "" });
  const [g, setG] = useState({ type: "", school: "" });
  const [adj, setAdj] = useState<BalRow | null>(null);
  const [a, setA] = useState({ days: "", reason: "" });
  const q = useLoad(() => (k.caps.view ? leaveBalances(org, f) : Promise.resolve([] as BalRow[])), [org, f.year, f.type, f.school, f.q]);
  const { busy, run, node } = useRunner();
  const types = (setup?.types ?? []).filter((t) => t.is_active);
  const schools = setup?.schools ?? [];
  const days = Number(latin(a.days));
  return (
    <>
      {node}
      {k.caps.balances ? (
        <Block title="منح الاستحقاق السنوي" desc="يُمنح لكل موظف نشط مرة واحدة لكل نوع وسنة حسب السياسة السارية لمدرسته؛ تكرار المنح لا يضيف شيئًا. لا يُحتسب تناسب تلقائي لتاريخ المباشرة — استخدم التسوية بسبب.">
          <Pick label="النوع" value={g.type} onChange={(v) => setG({ ...g, type: v })} options={types.map((t) => ({ value: t.id, label: t.name }))} placeholder="— اختر —" />
          {schools.length > 1 ? <Pick label="المدرسة" value={g.school} onChange={(v) => setG({ ...g, school: v })} options={[{ value: "", label: "كل المدارس المصرح بها" }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
          <Hint>{`السنة ${LTR(f.year)}`}</Hint>
          <StaffBtn title="منح" disabled={busy || !g.type} onPress={() => run(async () => { const r = await leaveGrant(org, g.type, Number(f.year), g.school || null); return r; }, `تم المنح`, q.reload)} />
        </Block>
      ) : null}
      {k.caps.view ? (
        <>
          <Pick label="السنة" value={f.year} onChange={(v) => setF({ ...f, year: v })} options={[year - 1, year, year + 1].map((y) => ({ value: String(y), label: String(y) }))} />
          <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder="بحث بالاسم أو الرقم" label="بحث" />
          <Pick label="النوع" value={f.type} onChange={(v) => setF({ ...f, type: v })} options={[{ value: "", label: "كل الأنواع" }, ...types.map((t) => ({ value: t.id, label: t.name }))]} />
          <ExportBar show={k.caps.export} title={`أرصدة الإجازات ${f.year}`} head={["الموظف", "الرقم الوظيفي", "المدرسة", "النوع", "السنة", "افتتاحي", "الاستحقاق", "التسويات", "المأخوذ", "المعلّق", "الرصيد"]}
            rows={(q.data ?? []).map((r) => [r.employee, r.employee_no, r.school ?? "", r.type, r.year, Number(r.opening ?? 0), Number(r.granted), Number(r.adjusted), Number(r.taken), Number(r.pending), Number(r.balance)])}
            notes={f.q ? [`بحث: ${f.q}`] : []} />
          <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد أرصدة لهذه السنة. امنح الاستحقاق السنوي أولًا." onRetry={q.reload} render={(r) => (
            <StaffRow key={r.employee_id + r.type_id} icon={CalendarCheck} title={`${r.employee} · ${LTR(Number(r.balance))} يوم`}
              lines={[`${r.type} · ${r.school ?? ""}`, `${Number(r.opening ?? 0) ? `افتتاحي ${LTR(Number(r.opening))} · ` : ""}استحقاق ${LTR(Number(r.granted))} · تسويات ${LTR(Number(r.adjusted))} · مأخوذ ${LTR(Number(r.taken))}${Number(r.pending) ? ` · معلّق ${daysTxt(r.pending)}` : ""}`]}>
              {k.caps.balances ? <StaffActions><StaffBtn title="تسوية" variant="secondary" onPress={() => { setA({ days: "", reason: "" }); setAdj(r); }} /></StaffActions> : null}
            </StaffRow>
          )} />
        </>
      ) : null}
      <FormSheet open={!!adj} title={adj ? `تسوية ${adj.employee} — ${adj.type}` : ""} desc="موجب للإضافة، سالب للخصم" onClose={() => setAdj(null)} busy={busy} canSubmit={Number.isFinite(days) && days !== 0 && !!a.reason.trim()}
        onSubmit={async () => { if (adj && (await run(() => leaveAdjust(adj.employee_id, adj.type_id, Number(f.year), days, a.reason), "سُجلت التسوية", q.reload))) setAdj(null); }}>
        <TextField label="عدد أيام التسوية" value={a.days} onChangeText={(v) => setA({ ...a, days: v })} keyboardType="numbers-and-punctuation" />
        <TextField label="سبب التسوية" value={a.reason} onChangeText={(v) => setA({ ...a, reason: v })} />
      </FormSheet>
    </>
  );
};

const PolicySheet: React.FC<{ open: boolean; schools: { id: string; name: string }[]; busy: boolean; onClose: () => void; onSave: (p: Record<string, unknown>) => void }> = ({ open, schools, busy, onClose, onSave }) => {
  const [p, setP] = useState({ school_id: "", effective_from: "", uses_balance: "", annual_days: "", count_mode: "", max_days: "", allow_negative: false });
  return (
    <FormSheet open={open} title="نسخة سياسة جديدة" desc="لا يملأ النظام أي قيمة افتراضية. كل حفظ نسخة جديدة بتاريخ سريان، والنسخة السابقة تُغلق في اليوم السابق ولا تُعدّل." onClose={onClose} busy={busy}
      onSubmit={() => onSave({ ...p, uses_balance: p.uses_balance === "" ? null : p.uses_balance === "yes" })}>
      <Pick label="النطاق" value={p.school_id} onChange={(v) => setP({ ...p, school_id: v })} options={[{ value: "", label: "المؤسسة كلها" }, ...schools.map((s) => ({ value: s.id, label: `${s.name} (تتقدم على المؤسسة)` }))]} />
      <DateField label="تاريخ السريان" value={p.effective_from} onChange={(v) => setP({ ...p, effective_from: v })} />
      <Pick label="يُخصم من رصيد؟" value={p.uses_balance} onChange={(v) => setP({ ...p, uses_balance: v })} placeholder="— اختر —" options={[{ value: "yes", label: "نعم" }, { value: "no", label: "لا" }]} />
      {p.uses_balance === "yes" ? <TextField label="الاستحقاق السنوي (يوم)" value={p.annual_days} onChangeText={(v) => setP({ ...p, annual_days: v })} keyboardType="decimal-pad" /> : null}
      <Pick label="احتساب الأيام" value={p.count_mode} onChange={(v) => setP({ ...p, count_mode: v })} placeholder="— اختر —" options={[{ value: "work", label: "أيام العمل فقط" }, { value: "calendar", label: "كل الأيام التقويمية" }]} />
      <TextField label="الحد الأعلى للطلب الواحد (اختياري)" value={p.max_days} onChangeText={(v) => setP({ ...p, max_days: v })} keyboardType="decimal-pad" />
      {p.uses_balance === "yes" ? <Toggle label="يسمح بتجاوز الرصيد (سالب)" value={p.allow_negative} onChange={(v) => setP({ ...p, allow_negative: v })} /> : null}
    </FormSheet>
  );
};

const Settings: React.FC<{ org: string; setup: LeaveSetup; reload: () => void }> = ({ org, setup: d, reload }) => {
  const [wd, setWd] = useState<number[] | null>(null);
  const [newType, setNewType] = useState("");
  const [polFor, setPolFor] = useState<LeaveType | null>(null);
  const { busy, run, node } = useRunner();
  const cur = wd ?? d.work_days ?? [];
  const today = riyadhToday();
  const isLive = (p: LeavePolicy) => p.effective_from <= today && (!p.effective_to || p.effective_to >= today);
  return (
    <>
      {node}
      {!d.can_edit ? <ReadOnlyNote>عرض فقط. يضبط الأنواع والسياسات المالك أو من يملك صلاحية «إعداد أنواع الإجازات وسياساتها».</ReadOnlyNote> : null}
      <Block title="أيام العمل" desc="تُستخدم لاحتساب الإجازات بأيام العمل ولأيام غياب المعلم. لا توجد قيمة افتراضية.">
        {d.work_days == null && !wd ? <Hint tone="warn">لم تُحدد بعد؛ السياسات التي تحتسب أيام العمل موقوفة حتى تُحدد.</Hint> : null}
        {WEEKDAYS.map((n, i) => <Toggle key={i} label={n} value={cur.includes(i)} disabled={!d.can_edit} onChange={(on) => setWd(on ? [...cur, i].sort() : cur.filter((x) => x !== i))} />)}
        {d.can_edit && wd ? <StaffBtn title="حفظ أيام العمل" disabled={busy} onPress={() => run(() => leaveWorkdaysSave(org, wd), "حُفظت أيام العمل", () => { setWd(null); reload(); })} /> : null}
      </Block>
      <Block title="أنواع الإجازات وسياساتها" desc="سياسة المدرسة تتقدم على سياسة المؤسسة. كل نسخة لها تاريخ سريان، والطلبات تُقيَّم بالنسخة السارية في تاريخ بدايتها.">
        {d.can_edit ? (
          <>
            <TextField label="اسم نوع جديد" placeholder="مثال: إجازة اضطرارية" value={newType} onChangeText={setNewType} />
            <StaffBtn title="إضافة نوع" disabled={busy || !newType.trim()} onPress={() => run(() => leaveTypeSave(org, null, newType, true), "حُفظ النوع", () => { setNewType(""); reload(); })} />
          </>
        ) : null}
        {d.types.length === 0 ? <Hint>لا توجد أنواع إجازات. يضيفها المالك ثم يحدد لكل نوع سياسة مؤرخة.</Hint> : d.types.map((t) => (
          <StaffRow key={t.id} icon={CalendarCheck} title={t.name} chips={t.is_active ? [] : [{ label: "موقوف" }]}
            lines={[!t.policies.some(isLive) && "لا توجد سياسة سارية اليوم؛ لا يستطيع الموظفون طلب هذا النوع.", ...t.policies.map((p) => `${p.school ?? "المؤسسة كلها"} · نسخة ${p.version} · من ${LTR(p.effective_from)}${p.effective_to ? ` إلى ${LTR(p.effective_to)}` : " (مستمرة)"} — ${policyTxt(p)}${p.created_by ? ` · ${p.created_by}` : ""}`)]}>
            {d.can_edit ? <StaffActions><StaffBtn title="نسخة سياسة جديدة" variant="secondary" onPress={() => setPolFor(t)} /><StaffBtn title={t.is_active ? "إيقاف" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => run(() => leaveTypeSave(org, t.id, t.name, !t.is_active), "حُفظ النوع", reload)} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      <PolicySheet open={!!polFor} schools={d.schools} busy={busy} onClose={() => setPolFor(null)} onSave={async (p) => { if (polFor && (await run(() => leavePolicySave(org, polFor.id, p), "حُفظت نسخة السياسة", reload))) setPolFor(null); }} />
    </>
  );
};

const Workspace: React.FC<{ org: string; k: LeaveCaps }> = ({ org, k }) => {
  const [tab, setTab] = useState<"requests" | "permissions" | "balances" | "settings">(k.caps.view ? "requests" : k.caps.balances ? "balances" : "settings");
  const setup = useLoad(() => leaveSetup(org), [org]);
  const tabs = ([["requests", "الطلبات", k.caps.view], ["permissions", "الاستئذان", k.caps.view], ["balances", "الأرصدة", k.caps.view || k.caps.balances], ["settings", "الأنواع والسياسات", true]] as const).filter((t) => t[2]).map((t) => ({ key: t[0], label: t[1] }));
  return (
    <>
      <Tabs items={tabs} value={tab} onChange={setTab} label="أقسام الإجازات" />
      {tab === "requests" && k.caps.view ? <Requests org={org} setup={setup.data} canExport={k.caps.export} /> : null}
      {tab === "permissions" && k.caps.view ? <PermQueue org={org} /> : null}
      {tab === "balances" ? <Balances org={org} k={k} setup={setup.data} /> : null}
      {tab === "settings" ? (setup.data ? <Settings org={org} setup={setup.data} reload={setup.reload} /> : <Hint>{setup.error ? "تعذر التحميل." : "جارٍ التحميل…"}</Hint>) : null}
    </>
  );
};

export const HrLeave: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<LeaveCaps> title="الإجازات" subtitle="الموظف يطلب ← المدير المباشر يوافق ← الموارد البشرية تعتمد" onBack={onBack} load={leaveCaps} locked={(c) => !c.enabled} allowed={(c) => Object.values(c.caps).some(Boolean)}>
    {(k, _r, org) => <Workspace org={org} k={k} />}
  </HrPage>
);
