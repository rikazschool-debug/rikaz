// الرواتب والسلف: المسيرات، القرارات، السلف، البنود والإعدادات والسياسات المؤرخة.
// مصدر الويب: routes/_authenticated/app/hr_.payroll.tsx + components/hr/money.tsx + pay-policies.tsx.
// الصلاحيات (hr_money_caps على الخادم): money = hr_money.view|draft|approve|items|export ، pay = hr_payroll.view|prepare|finance_review|approve|post|pay|export.
//  - المسيرات: pay.view؛ الإنشاء pay.prepare؛ أزرار كل مرحلة من run.can (فصل المهام يقرره الخادم). القرارات والسلف: money.view؛ الإنشاء money.draft؛ الاعتماد/الإلغاء/الصرف من can لكل صف.
//  - البنود: setup.can_items. الربط المالي والإعدادات: setup.can_settings (المالك). السياسات: can_edit. استثناء الشهر الجزئي: المالك فقط.
//  - التصدير Excel/PDF غير مبني في الجوال.
import React, { useState } from "react";
import { Banknote } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { ADV_STATUS, CAT_L, DEC_STATUS, HOLD_L, KIND_L, PAY_STATUS, POST_STATUS, RUN_EV, RUN_STATUS, SRC_L, TOPIC_L, LTR, advAct, advList, advSave, dt16, decAct, decList, decSave, latin, mon, moneyCaps, moneyPeople, nextMonth, payExceptionSet, payItemSave, payLineResolve, payPolicies, payPolicySave, payRunAct, payRunCreate, payRunGet, payRuns, paySettingsSave, paySetup, policySummary, sar, thisMonth, type Advance, type Dec, type MoneyCaps, type Run, type Topic } from "../../../api/staff-hr-b";
import { Block, ExportBar, DateField, FormSheet, Hint, HrPage, Notice, Pick, ReadOnlyNote, Tabs, TextField, Toggle, toneOf, useLoad } from "./kit";

const States = (r: Run) => [`المسير: ${RUN_STATUS[r.status] ?? r.status}${r.status === "finance_review" && r.reviewed_version ? " — روجع وبانتظار الإدارة" : ""}`, `القيد: ${POST_STATUS[r.posting_status] ?? r.posting_status}`, `الدفع: ${PAY_STATUS[r.payment_status] ?? r.payment_status}`];
const XK: Record<string, string> = { excluded: "مستبعد بقرار", partial: "استثناء شهر جزئي موثق", no_contract: "بلا عقد ساري", no_basic: "بلا أجر أساسي" };

const RunSheet: React.FC<{ id: string; onClose: () => void; onDone: () => void; canExport: boolean }> = ({ id, onClose, onDone, canExport }) => {
  const q = useLoad(() => payRunGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [openLine, setOpenLine] = useState<string | null>(null);
  const r = q.data;
  if (!r) return <FormSheet open title="المسير" onClose={onClose} onSubmit={onClose} submitLabel="إغلاق"><Hint>{q.error ? "تعذر التحميل." : "جارٍ التحميل…"}</Hint></FormSheet>;
  const after = () => { q.reload(); onDone(); };
  const act = (action: string, msg: string, reason: string | null = null, ref: string | null = null) => run(() => payRunAct(r.id, r.rev, action, reason, ref), msg, after);
  const withText = async (title: string, action: string, msg: string, field: "reason" | "ref") => { const t = await ask.askText({ title, label: title }); if (t) await act(action, msg, field === "reason" ? t : null, field === "ref" ? t : null); };
  const resolve = async (emp: string, mode: string) => {
    let t: string | null = null;
    if (mode !== "clear") { t = await ask.askText({ title: mode === "exclude" ? "سبب استبعاد الموظف من هذا المسير" : "سبب الاستثناء الموثق ومرجعه (يظهر للمالية والإدارة العامة)", label: "السبب" }); if (!t) return; }
    await run(() => payLineResolve(r.id, r.rev, emp, mode, t), "حُدّث المسير", after);
  };
  const inc = r.lines.filter((l) => l.status === "included");
  const xs = r.lines.filter((l) => l.exception);
  return (
    <>
      <FormSheet open title={`مسير ${mon(r.month)} · النسخة ${r.version}`} desc={States(r).join(" · ")} onClose={onClose} onSubmit={onClose} submitLabel="إغلاق">
        {ask.node}{node}
        <StaffRow icon={Banknote} title="الإجماليات" lines={[`الموظفون ${r.totals.employees ?? 0} · الإجمالي ${sar(r.totals.gross)}`, `الاستقطاعات ${sar(r.totals.deductions)} · الصافي ${sar(r.totals.net)}`, Number(r.totals.employer_gosi ?? 0) > 0 && `حصة صاحب العمل في التأمينات (تكلفة لا تُخصم): ${sar(r.totals.employer_gosi)}`]} />
        <ExportBar show={canExport} label="تصدير المسير" title={`مسير ${mon(r.month)}`} head={["الموظف", "الرقم الوظيفي", "المدرسة", "الإجمالي", "الاستقطاعات", "الصافي", "موانع"]}
          rows={r.lines.filter((l) => l.status === "included").map((l) => [l.employee, l.employee_no, l.school ?? "", Number(l.gross), Number(l.deductions), Number(l.net), l.blockers.map((b) => b.msg).join("؛ ")])}
          notes={[`المسير: ${RUN_STATUS[r.status] ?? r.status}`, `القيد: ${POST_STATUS[r.posting_status] ?? r.posting_status}`, `الدفع: ${PAY_STATUS[r.payment_status] ?? r.payment_status}`, `النسخة ${r.version}`]} />
        <ExportBar show={canExport} label="تصدير كشف الاستثناءات" title={`كشف استثناءات مسير ${mon(r.month)}`} head={["الموظف", "الرقم الوظيفي", "النوع", "السبب", "الأثر", "الصافي المحسوب", "سجّله"]}
          rows={xs.map((l) => [l.employee, l.employee_no, XK[l.exception!.kind] ?? l.exception!.kind, l.exception!.reason, l.exception!.effect, Number(l.net), l.exception!.by ?? ""])}
          notes={[`المسير: ${RUN_STATUS[r.status] ?? r.status}`, `النسخة ${r.version} · ${xs.length} حالة`]} />
        <Hint>{(Object.keys(TOPIC_L) as Topic[]).map((t) => `${TOPIC_L[t]}: ${r.policies?.[t] ? `الإصدار ${r.policies[t]!.version}` : "غير مضبوطة"}`).join(" · ")}</Hint>
        {r.return_reason && r.status === "draft" ? <Notice tone="error">أُعيد للتعديل: {r.return_reason}</Notice> : null}
        {[r.submitted_by && `أعدّه وأرسله: ${r.submitted_by}`, r.reviewed_by && `راجعته المالية: ${r.reviewed_by} (النسخة ${r.reviewed_version})`, r.approved_by && `اعتمدته الإدارة العامة: ${r.approved_by} (النسخة ${r.approved_version})`, r.published_at && `نُشرت القسائم: ${LTR(dt16(r.published_at))}`, r.posting_ref && `مرجع القيد: ${LTR(r.posting_ref)}`, r.payment_ref && `مرجع الصرف: ${LTR(r.payment_ref)}`].filter(Boolean).map((t, i) => <Hint key={i}>{String(t)}</Hint>)}
        <StaffActions>
          {r.can.prepare ? <StaffBtn title="إعادة الاحتساب" variant="secondary" disabled={busy} onPress={() => act("prepare", "أُعيد الاحتساب")} /> : null}
          {r.can.submit ? <StaffBtn title="إرسال للمراجعة المالية" disabled={busy} onPress={() => act("submit", "أُرسل للمراجعة المالية")} /> : null}
          {r.can.review ? <StaffBtn title={`تأكيد المراجعة المالية للنسخة ${r.version}`} disabled={busy} onPress={() => act("review", "تمت المراجعة المالية")} /> : null}
          {r.can.approve ? <StaffBtn title={`اعتماد النسخة ${r.version} (الإدارة العامة)`} disabled={busy} onPress={() => act("approve", "اعتُمد المسير")} /> : null}
          {r.can.return ? <StaffBtn title="إرجاع للتعديل" variant="secondary" disabled={busy} onPress={() => withText("سبب الإرجاع للموارد البشرية", "return", "أُعيد المسير", "reason")} /> : null}
          {r.can.publish ? <StaffBtn title="نشر القسائم" disabled={busy} onPress={() => act("publish", "نُشرت القسائم للموظفين")} /> : null}
          {r.can.post ? (r.link ? <StaffBtn title="تأكيد القيد بمرجع" variant="secondary" disabled={busy} onPress={() => withText("المرجع المحاسبي للقيد", "post", "تأكد القيد", "ref")} /> : <Hint>القيد: بانتظار إعداد الربط المالي</Hint>) : null}
          {r.can.pay ? (r.link ? <StaffBtn title="تأكيد الصرف بمرجع" variant="secondary" disabled={busy} onPress={() => withText("مرجع الصرف", "pay", "تأكد الصرف", "ref")} /> : <Hint>الدفع: بانتظار إعداد الربط المالي</Hint>) : null}
        </StaffActions>
        {inc.map((l) => (
          <StaffRow key={l.id} icon={Banknote} tone={l.blockers.length ? "danger" : "mint"} title={`${l.employee} · ${l.employee_no}`} onPress={() => setOpenLine(openLine === l.id ? null : l.id)}
            chips={[...(l.blockers.length ? [{ label: "معلّق", tone: "danger" as const }] : []), ...(l.exception ? [{ label: "استثناء", tone: "amber" as const }] : [])]}
            lines={[`الصافي ${sar(l.net, l.currency ?? "SAR")}`, ...l.blockers.map((b) => b.msg), ...(openLine === l.id ? [...l.items.map((i) => `${i.label} (${SRC_L[i.source] ?? i.source}): ${i.kind === "deduction" ? "−" : ""}${sar(i.amount)}`), ...l.notes.map((n) => `• ${n}`)] : [])]}>
            {r.can.prepare && (l.blockers.length > 0 || l.resolution) ? (
              <StaffActions>
                {l.blockers.some((b) => b.code === "partial") && r.allow_partial_exception ? <StaffBtn title="تسجيل استثناء موثق" variant="secondary" onPress={() => resolve(l.employee_id, "confirm")} /> : null}
                <StaffBtn title="استبعاد بسبب" variant="secondary" onPress={() => resolve(l.employee_id, "exclude")} />
                {l.resolution ? <StaffBtn title="إلغاء المعالجة" variant="ghost" onPress={() => resolve(l.employee_id, "clear")} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        ))}
        {xs.length ? <Block title={`كشف الاستثناءات (${xs.length})`} desc="يظهر للمالية والإدارة العامة حتى لا يختفي مستحق أي موظف من المتابعة.">
          {xs.map((l) => <Hint key={l.id}>{`${l.employee} ${l.employee_no} — ${XK[l.exception!.kind] ?? l.exception!.kind}. السبب: ${l.exception!.reason}. الأثر: ${l.exception!.effect}`}</Hint>)}
        </Block> : null}
        {r.notes.map((n, i) => <Hint key={i}>{`• ${n}`}</Hint>)}
        {r.events.length ? <Block title={`السجل (${r.events.length})`}>{r.events.map((e, i) => <Hint key={i}>{`${LTR(dt16(e.at))} — ${RUN_EV[e.action] ?? e.action} — ${e.by}${e.reason ? ` — ${e.reason}` : ""}`}</Hint>)}</Block> : null}
      </FormSheet>
    </>
  );
};

const Runs: React.FC<{ org: string; k: MoneyCaps }> = ({ org, k }) => {
  const [month, setMonth] = useState(thisMonth());
  const [open, setOpen] = useState<string | null>(null);
  const q = useLoad(() => payRuns(org), [org]);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      {k.pay.prepare ? (
        <Block title="إنشاء مسير">
          <DateField mode="month" label="شهر المسير" value={month} onChange={setMonth} />
          <StaffBtn title="إنشاء مسير" disabled={busy || !month} onPress={async () => { let id: string | null = null; if (await run(async () => { id = await payRunCreate(org, month); }, "أُنشئ المسير واحتُسب", q.reload)) setOpen(id); }} />
        </Block>
      ) : null}
      <ExportBar show={k.pay.export} title="سجل مسيرات الرواتب" head={["الشهر", "حالة المسير", "القيد المحاسبي", "مرجع القيد", "الدفع", "مرجع الدفع", "الموظفون", "الإجمالي", "الاستقطاعات", "الصافي"]}
        rows={(q.data ?? []).map((r) => [mon(r.month), RUN_STATUS[r.status] ?? r.status, POST_STATUS[r.posting_status] ?? r.posting_status, r.posting_ref ?? "", PAY_STATUS[r.payment_status] ?? r.payment_status, r.payment_ref ?? "", Number(r.totals.employees ?? 0), Number(r.totals.gross ?? 0), Number(r.totals.deductions ?? 0), Number(r.totals.net ?? 0)])} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد مسيرات. أنشئ مسير الشهر ليُحتسب من العقود السارية والقرارات المعتمدة." onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={Banknote} title={`مسير ${mon(r.month)}${r.version ? ` · النسخة ${r.version}` : ""}`} onPress={() => setOpen(r.id)} lines={[...States(r), `${r.totals.employees ?? 0} موظف · الصافي ${sar(r.totals.net)}${r.totals.blocked ? ` · ${r.totals.blocked} بموانع` : ""}`]} />
      )} />
      {open ? <RunSheet id={open} onClose={() => setOpen(null)} onDone={q.reload} canExport={k.pay.export} /> : null}
    </>
  );
};

const Decisions: React.FC<{ org: string; k: MoneyCaps }> = ({ org, k }) => {
  const [st, setSt] = useState("");
  const q = useLoad(() => decList(org, st), [org, st]);
  const setup = useLoad(() => paySetup(org), [org]);
  const emps = useLoad(() => moneyPeople(org), [org]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const items = (setup.data?.items ?? []).filter((i) => i.is_active);
  const special = f ? ["overtime", "settlement"].includes(f.category!) : false;
  const act = async (d: Dec, action: string) => {
    let r: string | null = null;
    if (action === "cancel") { r = await ask.askText({ title: "سبب الإلغاء", label: "السبب" }); if (!r) return; }
    await run(() => decAct(d.id, d.rev, action, r), action === "approve" ? "اعتُمد القرار" : "أُلغي القرار", q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <Pick label="حالة القرار" value={st} onChange={setSt} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(DEC_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      {k.money.draft ? <StaffBtn title="قرار جديد" onPress={() => setF({ employee_id: "", item_id: "", category: "general", amount: "", hours: "", mode: "once", from_month: nextMonth(), to_month: "", reason: "" })} /> : null}
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد قرارات. القرار يُعدّه مختص ويعتمده آخر، ثم يدخل المسير في شهره." onRetry={q.reload} render={(d) => (
        <StaffRow key={d.id} icon={Banknote} tone={d.kind === "deduction" ? "danger" : "mint"} title={`${d.employee} — ${d.item}`} chips={[{ label: DEC_STATUS[d.status] ?? d.status, tone: toneOf(d.status) }]}
          lines={[`${CAT_L[d.category] && d.category !== "general" ? `${CAT_L[d.category]} · ` : ""}${KIND_L[d.kind]} ${d.category === "overtime" ? `${d.hours} ساعة (يُحسب بالسياسة)` : sar(d.amount)} · ${d.mode === "once" ? `مرة واحدة ${mon(d.from_month)}` : `شهري من ${mon(d.from_month)}${d.to_month ? ` إلى ${mon(d.to_month)}` : ""}`}`, `${d.reason} · أعدّه ${d.created_by}${d.approved_by ? ` · اعتمده ${d.approved_by}` : ""}`, d.cancel_reason && `إيقاف/إلغاء: ${d.cancel_reason}`]}>
          {d.can.approve || d.can.cancel ? <StaffActions>{d.can.approve ? <StaffBtn title="اعتماد" disabled={busy} onPress={() => act(d, "approve")} /> : null}{d.can.cancel ? <StaffBtn title="إلغاء" variant="ghost" disabled={busy} onPress={() => act(d, "cancel")} /> : null}</StaffActions> : null}
        </StaffRow>
      )} />
      <FormSheet open={!!f} title="قرار جديد" onClose={() => setF(null)} busy={busy} submitLabel="حفظ مسودة" canSubmit={!!f?.employee_id && !!f?.item_id && !!f?.reason.trim()}
        onSubmit={async () => { if (f && (await run(() => decSave(org, { ...f, amount: latin(f.amount!), hours: latin(f.hours!) }), "حُفظ القرار مسودة بانتظار الاعتماد", q.reload))) setF(null); }}>
        {f ? <>
          {items.length === 0 ? <Hint tone="warn">لا توجد بنود فعالة؛ أضفها من «البنود والإعدادات».</Hint> : null}
          <Pick label="الموظف" value={f.employee_id!} onChange={(v) => setF({ ...f, employee_id: v })} placeholder="اختر" options={(emps.data ?? []).map((x) => ({ value: x.id, label: `${x.full_name} — ${x.employee_no}` }))} />
          <Pick label="البند" value={f.item_id!} onChange={(v) => setF({ ...f, item_id: v })} placeholder="اختر" options={items.map((i) => ({ value: i.id, label: `${i.name} (${KIND_L[i.kind]})` }))} />
          <Pick label="نوع القرار" value={f.category!} onChange={(v) => setF({ ...f, category: v, ...(["overtime", "settlement"].includes(v) ? { mode: "once" } : {}) })} options={Object.entries(CAT_L).map(([v, l]) => ({ value: v, label: l }))} />
          {f.category === "overtime" ? <><TextField label="الساعات المعتمدة" value={f.hours!} onChangeText={(v) => setF({ ...f, hours: v })} keyboardType="decimal-pad" /><Hint>يُحسب المبلغ في المسير من سياسة العمل الإضافي.</Hint></> : <TextField label="المبلغ" value={f.amount!} onChangeText={(v) => setF({ ...f, amount: v })} keyboardType="decimal-pad" />}
          {f.category === "promotion" || f.category === "comp_change" ? <Hint>تغيير الأجر الأساسي أو المسمى يتم بتعديل العقد (إصدار جديد بتاريخ سريان) وتعيين الموظف؛ هذا القرار للفروقات المالية فقط.</Hint> : null}
          <Pick label="التكرار" value={f.mode!} onChange={(v) => setF({ ...f, mode: v })} options={[{ value: "once", label: "مرة واحدة" }, ...(special ? [] : [{ value: "monthly", label: "شهري" }])]} />
          <DateField mode="month" label={f.mode === "once" ? "الشهر" : "من شهر"} value={f.from_month!} onChange={(v) => setF({ ...f, from_month: v })} />
          {f.mode === "monthly" ? <DateField mode="month" label="إلى شهر (اختياري)" value={f.to_month!} onChange={(v) => setF({ ...f, to_month: v })} /> : null}
          <TextField label="سبب القرار" value={f.reason!} onChangeText={(v) => setF({ ...f, reason: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

const Advances: React.FC<{ org: string; k: MoneyCaps }> = ({ org, k }) => {
  const [st, setSt] = useState("");
  const q = useLoad(() => advList(org, st), [org, st]);
  const emps = useLoad(() => moneyPeople(org), [org]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const act = async (a: Advance, action: string) => {
    let r: string | null = null, ref: string | null = null;
    if (action === "reject" || action === "cancel") { r = await ask.askText({ title: action === "reject" ? "سبب الرفض" : "سبب الإلغاء", label: "السبب" }); if (!r) return; }
    if (action === "pay") { ref = await ask.askText({ title: "مرجع الصرف", label: "المرجع" }); if (!ref) return; }
    await run(() => advAct(a.id, a.rev, action, r, ref), ({ approve: "اعتُمدت السلفة", reject: "رُفضت", cancel: "أُلغيت", pay: "تأكد الصرف" } as Record<string, string>)[action] ?? "تم", q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <Pick label="حالة السلفة" value={st} onChange={setSt} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(ADV_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      {k.money.draft ? <StaffBtn title="سلفة لموظف" onPress={() => setF({ employee_id: "", amount: "", installments: "1", start_month: nextMonth(), reason: "" })} /> : null}
      <ExportBar show={k.money.export} title="سجل السلف" head={["الموظف", "الرقم الوظيفي", "المبلغ", "الأقساط", "القسط", "بداية الاستقطاع", "الحالة", "الصرف", "المسدد", "المتبقي"]}
        rows={(q.data ?? []).map((a) => [a.employee ?? "", a.employee_no ?? "", Number(a.amount), a.installments, Number(a.installment_amount), mon(a.start_month), ADV_STATUS[a.status] ?? a.status, PAY_STATUS[a.payment_status] ?? a.payment_status, Number(a.repaid), Number(a.outstanding)])}
        notes={st ? [ADV_STATUS[st] ?? st] : []} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد سلف. طلبات الموظفين والسلف المسجلة ضمن نطاقك." onRetry={q.reload} render={(a) => (
        <StaffRow key={a.id} icon={Banknote} title={`${a.employee ? `${a.employee} — ` : ""}سلفة ${sar(a.amount)}`} chips={[{ label: ADV_STATUS[a.status] ?? a.status, tone: toneOf(a.status) }, ...(a.status === "approved" ? [{ label: `الصرف: ${PAY_STATUS[a.payment_status] ?? a.payment_status}`, tone: toneOf(a.payment_status) }] : [])]}
          lines={[`${a.installments} قسط × ${sar(a.installment_amount)} · يبدأ الاستقطاع ${mon(a.start_month)} · ${a.reason}`, (a.status === "approved" || a.status === "closed") && `المسدد: ${sar(a.repaid)} · المتبقي: ${sar(a.outstanding)}${a.payment_ref ? ` · مرجع الصرف ${LTR(a.payment_ref)}` : ""}`,
            a.status === "approved" && a.payment_status !== "paid" && "لا تُستقطع الأقساط قبل تأكيد صرف السلفة.", a.decision_reason && `ملاحظة القرار: ${a.decision_reason}`, ...a.moves.filter((m) => m.kind === "installment").map((m) => `قسط ${mon(m.month)}: ${sar(-m.amount)}`)]}>
          {a.can.approve || a.can.pay || a.can.cancel ? (
            <StaffActions>
              {a.can.approve ? <><StaffBtn title="اعتماد" disabled={busy} onPress={() => act(a, "approve")} /><StaffBtn title="رفض" variant="secondary" disabled={busy} onPress={() => act(a, "reject")} /></> : null}
              {a.can.pay ? <StaffBtn title="تأكيد الصرف بمرجع" variant="secondary" disabled={busy} onPress={() => act(a, "pay")} /> : null}
              {a.can.cancel ? <StaffBtn title="إلغاء" variant="ghost" disabled={busy} onPress={() => act(a, "cancel")} /> : null}
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      <FormSheet open={!!f} title="سلفة لموظف" onClose={() => setF(null)} busy={busy} canSubmit={!!f?.employee_id && !!f?.amount && !!f?.reason.trim()}
        onSubmit={async () => { if (f && (await run(() => advSave(org, { ...f, amount: latin(f.amount!), installments: latin(f.installments!) }), "سُجل طلب السلفة بانتظار الاعتماد", q.reload))) setF(null); }}>
        {f ? <>
          <Pick label="الموظف" value={f.employee_id!} onChange={(v) => setF({ ...f, employee_id: v })} placeholder="اختر" options={(emps.data ?? []).map((x) => ({ value: x.id, label: `${x.full_name} — ${x.employee_no}` }))} />
          <TextField label="المبلغ" value={f.amount!} onChangeText={(v) => setF({ ...f, amount: v })} keyboardType="decimal-pad" />
          <TextField label="عدد الأقساط" value={f.installments!} onChangeText={(v) => setF({ ...f, installments: v })} keyboardType="numeric" />
          <DateField mode="month" label="بداية الاستقطاع" value={f.start_month!} onChange={(v) => setF({ ...f, start_month: v })} />
          <TextField label="السبب" value={f.reason!} onChangeText={(v) => setF({ ...f, reason: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

const PayPolicies: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => payPolicies(org), [org]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<{ topic: Topic; status: "set" | "not_applicable"; effective_from: string; reason: string; params: Record<string, any> } | null>(null);
  const d = q.data;
  if (!d) return <Hint>{q.error ? "تعذر التحميل." : "جارٍ التحميل…"}</Hint>;
  const P = (k: string) => String(edit?.params[k] ?? "");
  const setP = (k: string, v: unknown) => setEdit((e) => (e ? { ...e, params: { ...e.params, [k]: v } } : e));
  const numF = (label: string, k: string, kb: "decimal-pad" | "numeric" = "decimal-pad") => <TextField label={label} value={P(k)} onChangeText={(v) => setP(k, latin(v))} keyboardType={kb} />;
  const toggleExc = async () => {
    const on = !d.allow_partial_exception;
    if (on && !(await ask.confirm("السماح باستثناء موثق للشهر الجزئي؟", "يمر كل استثناء بمراجعة المالية واعتماد الإدارة العامة ويظهر في كشف الاستثناءات."))) return;
    const r = await ask.askText({ title: on ? "سبب السماح ومرجعه" : "سبب الإيقاف", label: "السبب" });
    if (r) await run(() => payExceptionSet(org, on, r), "حُفظ قرار الاستثناء", q.reload);
  };
  return (
    <Block title="سياسات الأجور المؤرخة" desc="تُطبّق بحسب شهر السريان. ما لم يُضبط يُعلّق المعاملات المتأثرة ولا يُخمَّن. لا يُغيّر شهرًا معتمدًا.">
      {ask.node}{node}
      {(Object.keys(TOPIC_L) as Topic[]).map((t) => {
        const p = d.current[t];
        return (
          <StaffRow key={t} icon={Banknote} tone={p ? "mint" : "amber"} title={TOPIC_L[t]} chips={[{ label: p ? `الإصدار ${p.version}` : "غير مضبوطة", tone: p ? "mint" : "amber" }]}
            lines={[policySummary(t, p, d.leave_types), p ? `سارية من ${mon(p.effective_from)} · ${p.by} · ${p.reason}` : `أثر عدم الضبط: ${HOLD_L[t]}`]}>
            {d.can_edit ? <StaffActions><StaffBtn title="ضبط إصدار جديد" variant="secondary" onPress={() => setEdit({ topic: t, status: "set", effective_from: nextMonth(), reason: "", params: {} })} /></StaffActions> : null}
          </StaffRow>
        );
      })}
      <StaffRow icon={Banknote} title="استثناء الشهر الجزئي الموثق" chips={[{ label: d.allow_partial_exception ? "مسموح" : "غير مسموح", tone: d.allow_partial_exception ? "mint" : "muted" }]}
        lines={[`بدون سياسة احتساب جزئي يبقى الراتب معلقًا. عند السماح، يُسجَّل الاستثناء بسبب، ويظهر أثره للمالية والإدارة العامة في كشف الاستثناءات. قرار المالك فقط.${d.exc_at ? ` آخر قرار: ${d.exc_by} — ${d.exc_reason}` : ""}`]}>
        {d.is_owner ? <StaffActions><StaffBtn title={d.allow_partial_exception ? "إيقاف" : "السماح"} variant="secondary" disabled={busy} onPress={toggleExc} /></StaffActions> : null}
      </StaffRow>
      {d.history.length ? <Block title={`سجل الإصدارات (${d.history.length})`}>{d.history.map((h, i) => <Hint key={i}>{`${TOPIC_L[h.topic]} — الإصدار ${h.version} — ${policySummary(h.topic, h, d.leave_types)} — من ${mon(h.effective_from)} — ${h.by} — ${h.reason}`}</Hint>)}</Block> : null}
      <FormSheet open={!!edit} title={edit ? `${TOPIC_L[edit.topic]} — إصدار جديد` : ""} onClose={() => setEdit(null)} busy={busy} submitLabel="حفظ كإصدار جديد" canSubmit={!!edit && edit.reason.trim().length >= 3}
        onSubmit={async () => { if (edit && (await run(() => payPolicySave(org, edit.topic, { status: edit.status, effective_from: edit.effective_from, reason: edit.reason, params: edit.params }), "حُفظت السياسة كإصدار جديد", q.reload))) setEdit(null); }}>
        {edit ? <>
          <Pick label="الحالة" value={edit.status} onChange={(v) => setEdit({ ...edit, status: v as "set" })} options={[{ value: "set", label: "تُطبّق بالقيم التالية" }, { value: "not_applicable", label: "لا تنطبق على المؤسسة" }]} />
          <DateField mode="month" label="سارية من شهر" value={edit.effective_from} onChange={(v) => setEdit({ ...edit, effective_from: v })} />
          <TextField label="السبب أو المرجع" value={edit.reason} onChangeText={(v) => setEdit({ ...edit, reason: v })} />
          {edit.status === "set" ? <>
            {edit.topic === "proration" ? <><Pick label="الطريقة" value={P("method")} onChange={(v) => setP("method", v)} placeholder="اختر" options={[{ value: "calendar", label: "أيام الشهر الفعلية" }, { value: "fixed", label: "شهر بعدد أيام ثابت" }]} />{P("method") === "fixed" ? numF("عدد الأيام", "divisor", "numeric") : null}</> : null}
            {edit.topic === "gosi" || edit.topic === "overtime" ? <Pick label={edit.topic === "gosi" ? "الأجر الخاضع" : "أساس أجر الساعة"} value={P("base")} onChange={(v) => setP("base", v)} placeholder="اختر" options={[{ value: "basic", label: "الأجر الأساسي" }, { value: "all_monthly", label: "كل البنود الشهرية" }]} /> : null}
            {edit.topic === "gosi" ? <>{numF("حصة الموظف %", "employee_rate")}{numF("حصة صاحب العمل %", "employer_rate")}{numF("حد أعلى للأجر الخاضع (اختياري)", "cap")}
              <TextField label="تنطبق على الجنسيات (اتركه فارغًا للجميع، افصل بفاصلة)" value={Array.isArray(edit.params.nationalities) ? edit.params.nationalities.join("، ") : P("nationalities")} onChangeText={(v) => setP("nationalities", v.split(/[،,]/).map((x) => x.trim()).filter(Boolean))} /></> : null}
            {edit.topic === "overtime" ? <>{numF("أيام الشهر", "month_days", "numeric")}{numF("ساعات اليوم", "day_hours")}{numF("المعامل", "multiplier")}</> : null}
            {edit.topic === "eos" ? <TextField label="أساس التسوية المعتمد ومرجعه" value={P("basis")} onChangeText={(v) => setP("basis", v)} /> : null}
            {edit.topic === "unpaid_leave" ? <>
              <Hint>أنواع الإجازة غير المدفوعة</Hint>
              {d.leave_types.length === 0 ? <Hint>لا توجد أنواع إجازات معرفة بعد.</Hint> : d.leave_types.map((t) => { const cur: string[] = edit.params.types ?? []; return <Toggle key={t.id} label={t.name} value={cur.includes(t.id)} onChange={(on) => setP("types", on ? [...cur, t.id] : cur.filter((x) => x !== t.id))} />; })}
              {numF("اليوم = الأساسي ÷", "divisor", "numeric")}
            </> : null}
          </> : null}
        </> : null}
      </FormSheet>
    </Block>
  );
};

const Settings: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => paySetup(org), [org]);
  const [name, setName] = useState("");
  const [kind, setKind] = useState("earning");
  const [s, setS] = useState<{ unpaid: string[]; divisor: string; link: string } | null>(null);
  const { busy, run, node } = useRunner();
  const d = q.data;
  if (!d) return <Hint>{q.error ? "تعذر التحميل." : "جارٍ التحميل…"}</Hint>;
  const cur = s ?? { unpaid: d.unpaid_leave_types, divisor: d.day_divisor ? String(d.day_divisor) : "", link: d.finance_link ?? "" };
  return (
    <>
      {node}
      <Block title="بنود الاستحقاق والاستقطاع" desc="تُستخدم في القرارات. لا يتغير نوع بند استُخدم.">
        {d.can_items ? <>
          <TextField label="اسم البند" value={name} onChangeText={setName} />
          <Pick label="نوع البند" value={kind} onChange={setKind} options={[{ value: "earning", label: "استحقاق" }, { value: "deduction", label: "استقطاع" }]} />
          <StaffBtn title="إضافة" disabled={busy || name.trim().length < 2} onPress={() => run(() => payItemSave(org, null, name.trim(), kind, true), "حُفظ البند", () => { setName(""); q.reload(); })} />
        </> : null}
        {d.items.length === 0 ? <Hint>لا توجد بنود.</Hint> : d.items.map((i) => (
          <StaffRow key={i.id} icon={Banknote} title={i.name} chips={[{ label: KIND_L[i.kind] ?? i.kind, tone: i.kind === "earning" ? "mint" : "danger" }, ...(i.is_active ? [] : [{ label: "موقوف" }])]}>
            {d.can_items ? <StaffActions><StaffBtn title={i.is_active ? "إيقاف" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => run(() => payItemSave(org, i.id, i.name, i.kind, !i.is_active), "حُفظ البند", q.reload)} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      <PayPolicies org={org} />
      <Block title="الربط المالي" desc="يحدده المالك فقط. أنواع الإجازة غير المدفوعة هنا إعداد سابق يُستخدم فقط إن لم تُضبط سياسة الإجازة غير المدفوعة أعلاه.">
        <Hint>أنواع الإجازات غير المدفوعة</Hint>
        {d.leave_types.length === 0 ? <Hint>لا توجد أنواع إجازات.</Hint> : d.leave_types.map((t) => <Toggle key={t.id} label={t.name} disabled={!d.can_settings} value={cur.unpaid.includes(t.id)} onChange={(on) => setS({ ...cur, unpaid: on ? [...cur.unpaid, t.id] : cur.unpaid.filter((x) => x !== t.id) })} />)}
        <TextField label="أساس احتساب اليوم (الأجر الأساسي ÷ عدد الأيام)" value={cur.divisor} editable={d.can_settings} onChangeText={(v) => setS({ ...cur, divisor: latin(v) })} keyboardType="numeric" />
        <Hint>إن لم يُحدد، يمنع وجود إجازة غير مدفوعة إرسال المسير حتى يُحدد.</Hint>
        <TextField label="الربط المالي المعتمد" value={cur.link} editable={d.can_settings} placeholder="مثال: النظام المحاسبي المعتمد — اسم الجهة المختصة" onChangeText={(v) => setS({ ...cur, link: v })} />
        <Hint>{d.finance_link ? `مسجل بواسطة ${d.link_by}` : "غير مسجل: القيد والدفع «بانتظار إعداد الربط المالي». سجّله فقط بعد اعتماد الربط من الجهة المختصة."}</Hint>
        {d.can_settings ? <StaffBtn title="حفظ" disabled={!s || busy} onPress={() => run(() => paySettingsSave(org, { unpaid_leave_types: s!.unpaid, day_divisor: s!.divisor || null, finance_link: s!.link }), "حُفظت الإعدادات", () => { setS(null); q.reload(); })} /> : <ReadOnlyNote>للاطلاع فقط — يعدّلها المالك.</ReadOnlyNote>}
      </Block>
    </>
  );
};

const Workspace: React.FC<{ org: string; k: MoneyCaps }> = ({ org, k }) => {
  const tabs = ([["runs", "مسيرات الرواتب", k.pay.view], ["decisions", "القرارات", k.money.view], ["advances", "السلف", k.money.view], ["settings", "البنود والإعدادات", true]] as const).filter((t) => t[2]).map((t) => ({ key: t[0], label: t[1] }));
  const [tab, setTab] = useState<string>(tabs[0]?.key ?? "settings");
  return (
    <>
      <Tabs items={tabs} value={tab} onChange={setTab} label="أقسام الرواتب" />
      {tab === "runs" ? <Runs org={org} k={k} /> : tab === "decisions" ? <Decisions org={org} k={k} /> : tab === "advances" ? <Advances org={org} k={k} /> : <Settings org={org} />}
    </>
  );
};

export const HrPayroll: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<MoneyCaps> title="الرواتب والسلف" subtitle="الموارد البشرية تُعدّ المسير ← المالية تراجع ← الإدارة العامة تعتمد. القيد والصرف حالتان منفصلتان." onBack={onBack} load={moneyCaps} locked={(c) => !c.enabled} allowed={(c) => Object.values(c.money).some(Boolean) || Object.values(c.pay).some(Boolean) || c.owner}>
    {(k, _r, org) => <Workspace org={org} k={k} />}
  </HrPage>
);
