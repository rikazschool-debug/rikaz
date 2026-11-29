// الحضور والانصراف (الموارد البشرية): لوحة اليوم، التصحيحات، تقرير الفترة، الورديات والإعداد.
// مصدر الويب: routes/_authenticated/app/hr_.attendance.tsx + components/hr/attendance.tsx.
// الصلاحيات (hr_att_caps على الخادم): hr_attendance.view | record | correct | settings | close | export.
//  - اللوحة والتقرير: view. بصمة يدوية: can_record لكل صف. إغلاق/إعادة فتح اليوم: can_close لكل مدرسة. التصحيحات: can_decide لكل صف.
//  - الورديات/التعيين/العطلات/الإعداد: settings (setup.can_edit). لوحة ADMS وبطاقات الأجهزة في AdmsPanel وDevices (مزامنة الجسر من الويب فقط).
import React, { useState } from "react";
import { UserCheck } from "../../../lib/icons";
import { SSearch } from "../../../components/student/SKit";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import * as Location from "expo-location";
import { pickSheet } from "./xlsxRead";
import { AdmsPanel } from "./AdmsPanel";
import { LegacyDevices } from "./Devices";
import { rpc, AT_STATUS, SOURCE, WEEKDAYS, LTR, addDays, attAssign, attAssignEnd, attAssignments, attBoard, attCaps, attClose, attCorrDecide, attCorrList, attEmpDays, attHolidayDelete, attHolidaySave, attPunchAdd, attReopen, attReport, attSettingsSave, attSetup, attShiftSave, attSiteSave, attSites, attUnassigned, dtm, latin, mins, riyadhToday, tm, type AttCaps, type BoardRow, type AttSite } from "../../../api/staff-hr-b";
import { Block, ExportBar, DateField, FormSheet, Hint, HrPage, Pick, ReadOnlyNote, Stats, Tabs, TextField, TimeField, Toggle, toneOf, useLoad } from "./kit";

const EmpSheet: React.FC<{ id: string; onClose: () => void }> = ({ id, onClose }) => {
  const today = riyadhToday();
  const q = useLoad(() => attEmpDays(id, addDays(today, -30), today), [id]);
  const d = q.data;
  return (
    <FormSheet open title={d ? `${d.employee.employee} · ${d.employee.employee_no}` : "سجل الموظف"} desc="آخر 31 يومًا: النتيجة المحسوبة ثم البصمات الخام بمصدرها." onClose={onClose} onSubmit={onClose} submitLabel="إغلاق">
      {!d ? <Hint>{q.error ? "تعذر التحميل." : "جارٍ التحميل…"}</Hint> : (
        <>
          {d.days.map((x) => <StaffRow key={x.date} icon={UserCheck} tone="mint" title={LTR(x.date)} chips={[{ label: AT_STATUS[x.status] ?? x.status, tone: toneOf(x.status) }]} lines={[`${x.shift ?? "بلا وردية"} · دخول ${tm(x.first_in)} · خروج ${tm(x.last_out)}`, x.late_min ? `تأخير ${x.late_min}د` : null]} />)}
          {d.punches.map((p, i) => <Hint key={i}>{`${dtm(p.at)} · ${SOURCE[p.source] ?? p.source}${p.reason ? ` · ${p.reason}` : ""}`}</Hint>)}
        </>
      )}
    </FormSheet>
  );
};

/** استيراد بصمات من Excel/CSV: أعمدة الرقم الوظيفي | التاريخ | الوقت؛ كل صف عبر hr_att_punch_add بمفتاح صف فلا تتكرر عند إعادة الاستيراد (كالويب). */
const ImportPunches: React.FC<{ org: string; onDone: () => void }> = ({ org, onDone }) => {
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const go = async () => {
    let picked;
    try { picked = await pickSheet(); } catch (e) { await ask.info("تعذّر قراءة الملف", e instanceof Error ? e.message : undefined); return; }
    if (!picked) return;
    const file = picked;
    let summary = "";
    const ok = await run(async () => {
      const rows = file.rows.slice(1).filter((r) => r.some((c) => String(c).trim()));
      const emps = await attAssignments(org, true);
      const byNo = new Map(emps.map((e) => [e.employee_no, e.employee_id]));
      let okN = 0, dup = 0; const bad: string[] = [];
      for (const [i, r] of rows.entries()) {
        const no = String(r[0] ?? "").trim(), d = String(r[1] ?? "").trim(), t = String(r[2] ?? "").trim();
        const emp = byNo.get(no);
        if (!emp) { bad.push(`سطر ${i + 2}: رقم وظيفي غير معروف أو بلا وردية`); continue; }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{1,2}:\d{2}$/.test(t)) { bad.push(`سطر ${i + 2}: التاريخ YYYY-MM-DD والوقت HH:MM`); continue; }
        const at = `${d}T${t.padStart(5, "0")}:00+03:00`;
        try { const x = await rpc<{ duplicate: boolean }>("hr_att_punch_add", { _emp: emp, _at: at, _source: "import", _reason: `استيراد ${file.name}`, _key: `${no}:${at}` }); if (x.duplicate) dup++; else okN++; }
        catch { bad.push(`سطر ${i + 2}: رُفض من الخادم`); }
      }
      summary = `أُضيفت ${okN} بصمة${dup ? ` · ${dup} موجودة مسبقًا` : ""}${bad.length ? ` · ${bad.length} مرفوضة` : ""}`;
      if (bad.length) summary += `\n${bad.slice(0, 5).join("\n")}`;
    }, "تم الاستيراد", onDone);
    if (ok && summary) await ask.info("نتيجة الاستيراد", summary);
  };
  return <>{ask.node}{node}<StaffBtn title={busy ? "جارٍ الاستيراد…" : "استيراد بصمات Excel"} variant="secondary" disabled={busy} onPress={() => void go()} /></>;
};

const DayBoard: React.FC<{ org: string; canRecord: boolean }> = ({ org, canRecord }) => {
  const today = riyadhToday();
  const [date, setDate] = useState(addDays(today, -1));
  const [f, setF] = useState({ q: "", status: "", school: "" });
  const [emp, setEmp] = useState<string | null>(null);
  const [pn, setPn] = useState<{ r: BoardRow; time: string; reason: string } | null>(null);
  const q = useLoad(() => attBoard(org, date, f), [org, date, f.q, f.status, f.school]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const b = q.data;
  const rows = b?.rows ?? [];
  const c = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      {ask.node}{node}
      {canRecord ? <StaffActions><ImportPunches org={org} onDone={q.reload} /></StaffActions> : null}
      <DateField label="اليوم" value={date} max={today} onChange={(v) => v && setDate(v)} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder="بحث بالاسم أو الرقم" label="بحث" />
      <Pick label="الحالة" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(AT_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      {(b?.closed.length ?? 0) > 1 ? <Pick label="المدرسة" value={f.school} onChange={(v) => setF({ ...f, school: v })} options={[{ value: "", label: "كل المدارس" }, ...b!.closed.map((x) => ({ value: x.school_id, label: x.school }))]} /> : null}
      <Stats value={f.status} onPick={(k) => setF({ ...f, status: k })} items={[{ key: "present", label: "حاضر", n: c("present") }, { key: "late", label: "متأخر", n: c("late") }, { key: "absent", label: "غائب", n: c("absent") }, { key: "incomplete", label: "بصمة ناقصة", n: c("incomplete") }]} />
      {b?.closed.map((x) => (
        <StaffRow key={x.school_id} icon={UserCheck} title={x.school} chips={[{ label: x.closed ? "اليوم مغلق" : "مفتوح للتعديل", tone: x.closed ? "muted" : "mint" }]}
          lines={x.log.length ? [x.log.map((l) => `${l.action === "close" ? "إغلاق" : "إعادة فتح"} ${dtm(l.at)}${l.by ? ` · ${l.by}` : ""}${l.reason ? ` · ${l.reason}` : ""}`).join(" — ")] : []}>
          {x.can_close && date < today ? (
            <StaffActions>
              {x.closed
                ? <StaffBtn title="إعادة فتح" variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: `سبب إعادة فتح ${date} — ${x.school}`, label: "السبب" }); if (r) await run(() => attReopen(x.school_id, date, r), "أُعيد فتح اليوم", q.reload); }} />
                : <StaffBtn title="إغلاق اليوم" disabled={busy} onPress={async () => { if (await ask.confirm(`إغلاق ${date} — ${x.school}؟`, "بعد الإغلاق لا تُقبل بصمات يدوية ولا تصحيحات لهذا اليوم إلا بإعادة فتحه.", "إغلاق")) await run(() => attClose(x.school_id, date), "أُغلق اليوم", q.reload); }} />}
            </StaffActions>
          ) : null}
        </StaffRow>
      ))}
      <StaffList loading={q.loading} error={!!q.error} rows={rows} emptyTitle="لا توجد نتائج لهذا اليوم" onRetry={q.reload} render={(r) => (
        <StaffRow key={r.employee_id} icon={UserCheck} tone="mint" title={r.employee} onPress={() => setEmp(r.employee_id)} chips={[...(r.closed ? [{ label: "مغلق" }] : []), { label: AT_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
          lines={[`${r.employee_no} · ${r.shift ?? "بلا وردية"}`, `دخول ${tm(r.first_in)} · خروج ${tm(r.last_out)}${r.late_min ? ` · تأخير ${r.late_min}د` : ""}${r.early_min ? ` · مبكر ${r.early_min}د` : ""}${r.duplicates ? ` · ${r.duplicates} مكررة` : ""}`]}>
          {r.can_record && !r.closed ? <StaffActions><StaffBtn title="بصمة يدوية" variant="secondary" disabled={busy} onPress={() => setPn({ r, time: "", reason: "" })} /></StaffActions> : null}
        </StaffRow>
      )} />
      {emp ? <EmpSheet id={emp} onClose={() => setEmp(null)} /> : null}
      <FormSheet open={!!pn} title={pn ? `بصمة يدوية — ${pn.r.employee}` : ""} desc={`يوم ${date}`} onClose={() => setPn(null)} busy={busy} canSubmit={!!pn?.time && !!pn?.reason.trim()}
        onSubmit={async () => { if (pn && (await run(() => attPunchAdd(pn.r.employee_id, `${date}T${pn.time}:00+03:00`, pn.reason), "سُجلت البصمة", q.reload))) setPn(null); }}>
        {pn ? <><TimeField showLabel label="وقت البصمة" value={pn.time} onChange={(v) => setPn({ ...pn, time: v })} /><TextField label="سبب التسجيل اليدوي" value={pn.reason} onChangeText={(v) => setPn({ ...pn, reason: v })} /></> : null}
      </FormSheet>
    </>
  );
};

const Corrections: React.FC<{ org: string }> = ({ org }) => {
  const [status, setStatus] = useState("pending");
  const q = useLoad(() => attCorrList(org, status), [org, status]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  return (
    <>
      {ask.node}{node}
      <Pick label="الحالة" value={status} onChange={setStatus} options={[{ value: "pending", label: "قيد المراجعة" }, { value: "applied", label: "معتمدة" }, { value: "rejected", label: "مرفوضة" }, { value: "", label: "الكل" }]} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد طلبات تصحيح" onRetry={q.reload} render={(c) => (
        <StaffRow key={c.id} icon={UserCheck} tone="amber" title={`${c.employee} · ${LTR(c.date)}`} lines={[`${c.kind === "punch" ? `إضافة بصمة ${tm(c.at)}` : "عذر لليوم"} · ${c.reason}${c.decided_by ? ` · ${c.decided_by}` : ""}${c.decision_reason ? ` · ${c.decision_reason}` : ""}`]}>
          {c.can_decide ? (
            <StaffActions>
              <StaffBtn title="اعتماد" disabled={busy} onPress={() => run(() => attCorrDecide(c.id, true, null), "سُجل القرار", q.reload)} />
              <StaffBtn title="رفض" variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "سبب الرفض", label: "السبب" }); if (r) await run(() => attCorrDecide(c.id, false, r), "سُجل القرار", q.reload); }} />
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
    </>
  );
};

const Report: React.FC<{ org: string; canExport: boolean }> = ({ org, canExport }) => {
  const today = riyadhToday();
  const [f, setF] = useState({ from: addDays(today, -30), to: addDays(today, -1), q: "" });
  const q = useLoad(() => attReport(org, f.from, f.to, f.q), [org, f.from, f.to, f.q]);
  return (
    <>
      <DateField label="من" value={f.from} onChange={(v) => setF({ ...f, from: v })} />
      <DateField label="إلى" value={f.to} max={today} onChange={(v) => setF({ ...f, to: v })} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder="بحث بالاسم أو الرقم" label="بحث" />
      <Hint>مصدر قابل للمراجعة؛ لا يُطبق منه أي خصم مالي إلا عبر مسار الرواتب المعتمد.</Hint>
      <ExportBar show={canExport} title="تقرير الحضور" head={["الموظف", "الرقم الوظيفي", "المدرسة", "حاضر", "متأخر", "غائب", "ناقص", "إجازة", "معذور", "دقائق التأخير", "دقائق الخروج المبكر", "ساعات العمل"]}
        rows={(q.data ?? []).map((r) => [r.employee, r.employee_no, r.school ?? "", r.present, r.late, r.absent, r.incomplete, r.leave, r.excused, r.late_min, r.early_min, Math.round(r.worked_min / 6) / 10])}
        notes={[`من ${f.from}`, `إلى ${f.to}`, "مصدر قابل للمراجعة؛ لا يُطبق منه أي خصم مالي إلا عبر مسار الرواتب المعتمد."]} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد بيانات للفترة" onRetry={q.reload} render={(r) => (
        <StaffRow key={r.employee_id} icon={UserCheck} title={r.employee} lines={[`${r.employee_no} · ${r.school ?? ""}`, `حاضر ${r.present} · متأخر ${r.late} · غائب ${r.absent} · ناقص ${r.incomplete} · إجازة ${r.leave} · معذور ${r.excused} · تأخير ${r.late_min}د · عمل ${mins(r.worked_min)}`]} />
      )} />
    </>
  );
};

const Sites: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => attSites(org), [org]);
  const [ed, setEd] = useState<{ id: string; lat: string; lng: string; r: string; a: string } | null>(null);
  const { busy, run, node, setMsg } = useRunner();
  const n = (v: string) => Number(latin(v));
  return (
    <Block title="مواقع المدارس المعتمدة">
      {node}
      {(q.data ?? []).map((s: AttSite) => (
        <StaffRow key={s.school_id} icon={UserCheck} title={s.school} lines={[s.lat == null ? "لم يُضبط — بصمة الجوال مرفوضة" : `نطاق ${s.radius_m} م · دقة ≤ ${s.max_accuracy_m} م · ${LTR(`${s.lat.toFixed(5)}, ${s.lng!.toFixed(5)}`)}`]}>
          <StaffActions><StaffBtn title={s.lat == null ? "ضبط الموقع" : "تعديل"} variant="secondary" onPress={() => setEd({ id: s.school_id, lat: s.lat?.toString() ?? "", lng: s.lng?.toString() ?? "", r: String(s.radius_m ?? 150), a: String(s.max_accuracy_m ?? 50) })} /></StaffActions>
        </StaffRow>
      ))}
      <FormSheet open={!!ed} title="موقع المدرسة" desc="أدخل الإحداثيات أو استخدم موقعك الحالي." onClose={() => setEd(null)} busy={busy} canSubmit={!!ed && [ed.lat, ed.lng, ed.r, ed.a].every((x) => Number.isFinite(n(x)) && x.trim() !== "")}
        onSubmit={async () => { if (ed && (await run(() => attSiteSave(ed.id, n(ed.lat), n(ed.lng), n(ed.r), n(ed.a)), "حُفظ موقع المدرسة", q.reload))) setEd(null); }}>
        {ed ? <>
          <TextField label="خط العرض" value={ed.lat} onChangeText={(v) => setEd({ ...ed, lat: v })} keyboardType="decimal-pad" />
          <TextField label="خط الطول" value={ed.lng} onChangeText={(v) => setEd({ ...ed, lng: v })} keyboardType="decimal-pad" />
          <StaffActions><StaffBtn title="موقعي الحالي" variant="secondary" onPress={async () => {
            try {
              const p = await Location.requestForegroundPermissionsAsync();
              if (!p.granted) { setMsg({ tone: "error", t: "تعذّر قراءة موقعك" }); return; }
              const x = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
              setEd((v) => v && { ...v, lat: x.coords.latitude.toFixed(6), lng: x.coords.longitude.toFixed(6) });
            } catch { setMsg({ tone: "error", t: "تعذّر قراءة موقعك" }); }
          }} /></StaffActions>
          <TextField label="النطاق (متر)" value={ed.r} onChangeText={(v) => setEd({ ...ed, r: v })} keyboardType="numeric" />
          <TextField label="حد الدقة (متر)" value={ed.a} onChangeText={(v) => setEd({ ...ed, a: v })} keyboardType="numeric" />
        </> : null}
      </FormSheet>
    </Block>
  );
};

const Shifts: React.FC<{ org: string; k: AttCaps }> = ({ org, k }) => {
  const setup = useLoad(() => attSetup(org), [org]);
  const assigns = useLoad(() => attAssignments(org), [org]);
  const free = useLoad(() => (k.caps.settings ? attUnassigned(org) : Promise.resolve([])), [org, k.caps.settings]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const reload = () => { setup.reload(); assigns.reload(); free.reload(); };
  const blank = { name: "", start_time: "", end_time: "", grace_in_min: "", grace_out_min: "", break_min: "", school_id: "" };
  const [sf, setSf] = useState<typeof blank | null>(null);
  const [af, setAf] = useState({ shift: "", from: riyadhToday(), to: "", emps: [] as string[] });
  const [hf, setHf] = useState<{ date: string; name: string; school: string } | null>(null);
  const d = setup.data;
  if (!d) return <Hint>{setup.error ? "تعذر التحميل." : "جارٍ التحميل…"}</Hint>;
  const can = d.can_edit;
  const num = (v: string) => (v === "" ? null : Number(latin(v)));
  return (
    <>
      {ask.node}{node}
      {!can ? <ReadOnlyNote>عرض فقط. يضبط الورديات والعطلات المالك أو من يملك صلاحية «إعداد الورديات والعطلات والأجهزة» على مستوى المؤسسة.</ReadOnlyNote> : null}
      <Block title="أيام العمل" desc="تقويم الموظفين منفصل عن التقويم الدراسي، ويُضبط من صفحة الإجازات.">
        <Hint>{d.work_days ? d.work_days.map((x) => WEEKDAYS[x]).join("، ") : "لم تُحدد؛ كل الأيام تُعامل أيام عمل حتى تُحدد."}</Hint>
      </Block>
      <Block title="الورديات" desc="لا توجد قيم افتراضية للسماح أو الراحة. الوردية المستخدمة لا تتغير أوقاتها؛ أنشئ وردية جديدة وعيّنها بتاريخ سريان. إذا انتهت قبل بدايتها فهي ليلية.">
        {can ? <StaffBtn title="إضافة وردية" onPress={() => setSf(blank)} /> : null}
        {d.shifts.length === 0 ? <Hint>لا توجد ورديات. أضف وردية ثم عيّنها للموظفين؛ لا يُحتسب حضور موظف بلا وردية.</Hint> : d.shifts.map((s) => (
          <StaffRow key={s.id} icon={UserCheck} title={s.name} chips={[...(s.night ? [{ label: "ليلية" }] : []), ...(s.is_active ? [] : [{ label: "موقوفة" }])]} lines={[`${LTR(`${s.start_time}–${s.end_time}`)} · سماح ${s.grace_in_min}/${s.grace_out_min}د · راحة ${s.break_min}د · ${s.assigned} موظف حاليًا`]}>
            {can ? <StaffActions><StaffBtn title={s.is_active ? "إيقاف" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => run(() => attShiftSave(org, s.id, { ...s, id: s.id, is_active: !s.is_active }), "حُفظت الوردية", reload)} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      {k.caps.settings ? (
        <Block title="تعيين وردية" desc="لموظف أو مجموعة بتاريخ سريان. التعيين المتداخل يُرفض حتى يُنهى السابق.">
          <Pick label="الوردية" value={af.shift} onChange={(v) => setAf({ ...af, shift: v })} placeholder="— اختر —" options={d.shifts.filter((s) => s.is_active).map((s) => ({ value: s.id, label: s.name }))} />
          <DateField label="من" value={af.from} onChange={(v) => setAf({ ...af, from: v })} />
          <DateField label="إلى (اختياري)" value={af.to} min={af.from} onChange={(v) => setAf({ ...af, to: v })} />
          <Hint>{`موظفون بلا وردية سارية (${LTR(free.data?.length ?? 0)}):`}</Hint>
          {(free.data ?? []).map((e) => <Toggle key={e.employee_id} label={e.employee} value={af.emps.includes(e.employee_id)} onChange={(on) => setAf({ ...af, emps: on ? [...af.emps, e.employee_id] : af.emps.filter((y) => y !== e.employee_id) })} />)}
          <StaffBtn title={`تعيين (${af.emps.length})`} disabled={busy || !af.shift || !af.emps.length} onPress={() => run(async () => { const r = await attAssign(org, af.emps, af.shift, af.from, af.to || null); return r; }, "عُيّنت الوردية", () => { setAf({ ...af, emps: [] }); reload(); })} />
        </Block>
      ) : null}
      <Block title="التعيينات السارية">
        {(assigns.data ?? []).length === 0 ? <Hint>لا توجد تعيينات.</Hint> : assigns.data!.map((a) => (
          <StaffRow key={a.id} icon={UserCheck} title={a.employee} lines={[`${a.shift} · ${LTR(a.start_date)}${a.end_date ? ` ← ${LTR(a.end_date)}` : " (مستمر)"}`]}>
            {k.caps.settings ? <StaffActions><StaffBtn title="إنهاء" variant="ghost" disabled={busy} onPress={async () => { const end = await ask.askText({ title: "آخر يوم للتعيين", label: "YYYY-MM-DD" }); if (!end) return; const reason = await ask.askText({ title: "السبب", label: "السبب" }); if (reason) await run(() => attAssignEnd(a.id, latin(end), reason), "أُنهي التعيين", reload); }} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      <Block title="العطلات" desc="على المؤسسة كلها أو مدرسة واحدة. يوم العطلة لا يُحسب غيابًا.">
        {can ? <StaffBtn title="إضافة عطلة" onPress={() => setHf({ date: "", name: "", school: "" })} /> : null}
        {d.holidays.length === 0 ? <Hint>لا توجد عطلات مسجلة.</Hint> : d.holidays.map((h) => (
          <StaffRow key={h.id} icon={UserCheck} title={h.name} lines={[`${LTR(h.date)}${h.school ? ` · ${h.school}` : ""}`]}>
            {can ? <StaffActions><StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(`حذف عطلة ${h.name}؟`, undefined, "حذف")) await run(() => attHolidayDelete(h.id), "حُذفت العطلة", reload); }} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      {can ? (
        <Block title="مصادر التسجيل" desc="الجوال معطّل افتراضيًا. كل بصمة جوال تتطلب قراءة موقع حديثة ودقيقة داخل نطاق مدرسة الموظف؛ المدرسة بلا موقع معتمد ترفض التسجيل.">
          <Toggle label="السماح للموظف بتسجيل بصمته من «حضوري»" value={d.allow_self_punch} disabled={busy} onChange={(v) => run(() => attSettingsSave(org, v, d.require_location), "حُفظ الإعداد", reload)} />
          <Sites org={org} />
        </Block>
      ) : null}
      {can ? <AdmsPanel org={org} /> : null}
      {can ? <LegacyDevices org={org} devices={d.devices} schools={d.schools} reload={reload} /> : null}
      <FormSheet open={!!sf} title="وردية جديدة" onClose={() => setSf(null)} busy={busy} canSubmit={!!sf?.name.trim() && !!sf?.start_time && !!sf?.end_time}
        onSubmit={async () => { if (sf && (await run(() => attShiftSave(org, null, { name: sf.name, start_time: sf.start_time, end_time: sf.end_time, grace_in_min: num(sf.grace_in_min), grace_out_min: num(sf.grace_out_min), break_min: num(sf.break_min), school_id: sf.school_id || null }), "حُفظت الوردية", reload))) setSf(null); }}>
        {sf ? <>
          <TextField label="الاسم" value={sf.name} onChangeText={(v) => setSf({ ...sf, name: v })} />
          {d.schools.length > 1 ? <Pick label="المدرسة" value={sf.school_id} onChange={(v) => setSf({ ...sf, school_id: v })} options={[{ value: "", label: "المؤسسة كلها" }, ...d.schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
          <TimeField showLabel label="البداية" value={sf.start_time} onChange={(v) => setSf({ ...sf, start_time: v })} />
          <TimeField showLabel label="النهاية" value={sf.end_time} onChange={(v) => setSf({ ...sf, end_time: v })} />
          <TextField label="سماح الدخول (د)" value={sf.grace_in_min} onChangeText={(v) => setSf({ ...sf, grace_in_min: v })} keyboardType="numeric" />
          <TextField label="سماح الخروج (د)" value={sf.grace_out_min} onChangeText={(v) => setSf({ ...sf, grace_out_min: v })} keyboardType="numeric" />
          <TextField label="الراحة (د)" value={sf.break_min} onChangeText={(v) => setSf({ ...sf, break_min: v })} keyboardType="numeric" />
        </> : null}
      </FormSheet>
      <FormSheet open={!!hf} title="عطلة جديدة" onClose={() => setHf(null)} busy={busy} canSubmit={!!hf?.date && !!hf?.name.trim()}
        onSubmit={async () => { if (hf && (await run(() => attHolidaySave(org, hf.school || null, hf.date, hf.name), "أُضيفت العطلة", reload))) setHf(null); }}>
        {hf ? <>
          <DateField label="التاريخ" value={hf.date} onChange={(v) => setHf({ ...hf, date: v })} />
          <TextField label="اسم العطلة" value={hf.name} onChangeText={(v) => setHf({ ...hf, name: v })} />
          {d.schools.length > 1 ? <Pick label="المدرسة" value={hf.school} onChange={(v) => setHf({ ...hf, school: v })} options={[{ value: "", label: "المؤسسة كلها" }, ...d.schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
        </> : null}
      </FormSheet>
    </>
  );
};

const Workspace: React.FC<{ org: string; k: AttCaps }> = ({ org, k }) => {
  const c = k.caps;
  const tabs = ([["day", "اليوم", c.view], ["corrections", "التصحيحات", c.correct || c.view], ["report", "تقرير الفترة", c.view], ["shifts", "الورديات والإعداد", c.settings || c.view]] as const).filter((t) => t[2]).map((t) => ({ key: t[0], label: t[1] }));
  const [tab, setTab] = useState<string>(tabs[0]?.key ?? "day");
  return (
    <>
      <Tabs items={tabs} value={tab} onChange={setTab} label="أقسام الحضور" />
      {tab === "day" ? <DayBoard org={org} canRecord={k.caps.record} /> : tab === "corrections" ? <Corrections org={org} /> : tab === "report" ? <Report org={org} canExport={k.caps.export} /> : <Shifts org={org} k={k} />}
    </>
  );
};

export const HrAttendance: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<AttCaps> title="الحضور والانصراف" subtitle="بصمات الموظفين ونتائجهم اليومية" onBack={onBack} load={attCaps} locked={(c) => !c.enabled} allowed={(c) => Object.values(c.caps).some(Boolean)}>
    {(k, _r, org) => <Workspace org={org} k={k} />}
  </HrPage>
);
