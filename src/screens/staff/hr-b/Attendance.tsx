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
import { rpc, LTR, addDays, attAssign, attAssignEnd, attAssignments, attBoard, attCaps, attClose, attCorrDecide, attCorrList, attEmpDays, attHolidayDelete, attHolidaySave, attPunchAdd, attReopen, attReport, attSettingsSave, attSetup, attShiftSave, attSiteSave, attSites, attUnassigned, latin, riyadhToday, type AttCaps, type BoardRow, type AttSite } from "../../../api/staff-hr-b";
import { AT_STATUS, SOURCE, WEEKDAYS, dtm, mins, tm } from "./labels";
import { Block, ExportBar, DateField, FormSheet, Hint, HrPage, Pick, ReadOnlyNote, Stats, Tabs, TextField, TimeField, Toggle, toneOf, useLoad } from "./kit";
import { t as tr } from "../../../i18n";
import { getLang } from "../../../i18n/core";

const EmpSheet: React.FC<{ id: string; onClose: () => void }> = ({ id, onClose }) => {
  const today = riyadhToday();
  const q = useLoad(() => attEmpDays(id, addDays(today, -30), today), [id]);
  const d = q.data;
  return (
    <FormSheet open title={d ? `${d.employee.employee} · ${d.employee.employee_no}` : tr("w11.432")} desc={tr("w11.433")} onClose={onClose} onSubmit={onClose} submitLabel={tr("w11.3")}>
      {!d ? <Hint>{q.error ? tr("w11.337") : tr("w11.68")}</Hint> : (
        <>
          {d.days.map((x) => <StaffRow key={x.date} icon={UserCheck} tone="mint" title={LTR(x.date)} chips={[{ label: AT_STATUS[x.status] ?? x.status, tone: toneOf(x.status) }]} lines={[tr("w11.434", { p0: x.shift ?? tr("w11.435"), p1: tm(x.first_in), p2: tm(x.last_out) }), x.late_min ? tr("w11.436", { late_min: x.late_min }) : null]} />)}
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
    try { picked = await pickSheet(); } catch (e) { await ask.info(tr("w11.437"), e instanceof Error ? e.message : undefined); return; }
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
        if (!emp) { bad.push(tr("w11.438", { p0: i + 2 })); continue; }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{1,2}:\d{2}$/.test(t)) { bad.push(tr("w11.439", { p0: i + 2 })); continue; }
        const at = `${d}T${t.padStart(5, "0")}:00+03:00`;
        try { const x = await rpc<{ duplicate: boolean }>("hr_att_punch_add", { _emp: emp, _at: at, _source: "import", _reason: tr("w11.440", { name: file.name }), _key: `${no}:${at}` }); if (x.duplicate) dup++; else okN++; }
        catch { bad.push(tr("w11.441", { p0: i + 2 })); }
      }
      summary = tr("w11.442", { okN, p1: dup ? tr("w11.443", { dup }) : "", p2: bad.length ? tr("w11.444", { length: bad.length }) : "" });
      if (bad.length) summary += `\n${bad.slice(0, 5).join("\n")}`;
    }, tr("w11.445"), onDone);
    if (ok && summary) await ask.info(tr("w11.446"), summary);
  };
  return <>{ask.node}{node}<StaffBtn title={busy ? tr("w11.447") : tr("w11.448")} variant="secondary" disabled={busy} onPress={() => void go()} /></>;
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
      <DateField label={tr("w11.449")} value={date} max={today} onChange={(v) => v && setDate(v)} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder={tr("w11.450")} label={tr("w11.412")} />
      <Pick label={tr("w11.223")} value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[{ value: "", label: tr("w11.224") }, ...Object.entries(AT_STATUS).map(([v, l]) => ({ value: v, label: l }))]} />
      {(b?.closed.length ?? 0) > 1 ? <Pick label={tr("w11.451")} value={f.school} onChange={(v) => setF({ ...f, school: v })} options={[{ value: "", label: tr("w11.452") }, ...b!.closed.map((x) => ({ value: x.school_id, label: x.school }))]} /> : null}
      <Stats value={f.status} onPick={(k) => setF({ ...f, status: k })} items={[{ key: "present", label: tr("w11.453"), n: c("present") }, { key: "late", label: tr("w11.454"), n: c("late") }, { key: "absent", label: tr("w11.293"), n: c("absent") }, { key: "incomplete", label: tr("w11.455"), n: c("incomplete") }]} />
      {b?.closed.map((x) => (
        <StaffRow key={x.school_id} icon={UserCheck} title={x.school} chips={[{ label: x.closed ? tr("w11.456") : tr("w11.457"), tone: x.closed ? "muted" : "mint" }]}
          lines={x.log.length ? [x.log.map((l) => `${l.action === "close" ? tr("w11.3") : tr("w11.458")} ${dtm(l.at)}${l.by ? ` · ${l.by}` : ""}${l.reason ? ` · ${l.reason}` : ""}`).join(" — ")] : []}>
          {x.can_close && date < today ? (
            <StaffActions>
              {x.closed
                ? <StaffBtn title={tr("w11.458")} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("w11.459", { date, school: x.school }), label: tr("w11.397") }); if (r) await run(() => attReopen(x.school_id, date, r), tr("w11.460"), q.reload); }} />
                : <StaffBtn title={tr("w11.461")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("w11.462", { date, school: x.school }), tr("w11.463"), tr("w11.3"))) await run(() => attClose(x.school_id, date), tr("w11.464"), q.reload); }} />}
            </StaffActions>
          ) : null}
        </StaffRow>
      ))}
      <StaffList loading={q.loading} error={!!q.error} rows={rows} emptyTitle={tr("w11.465")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r.employee_id} icon={UserCheck} tone="mint" title={r.employee} onPress={() => setEmp(r.employee_id)} chips={[...(r.closed ? [{ label: tr("w11.466") }] : []), { label: AT_STATUS[r.status] ?? r.status, tone: toneOf(r.status) }]}
          lines={[`${r.employee_no} · ${r.shift ?? tr("w11.435")}`, tr("w11.467", { p0: tm(r.first_in), p1: tm(r.last_out), p2: r.late_min ? tr("w11.468", { late_min: r.late_min }) : "", p3: r.early_min ? tr("w11.469", { early_min: r.early_min }) : "", p4: r.duplicates ? tr("w11.470", { duplicates: r.duplicates }) : "" })]}>
          {r.can_record && !r.closed ? <StaffActions><StaffBtn title={tr("w11.471")} variant="secondary" disabled={busy} onPress={() => setPn({ r, time: "", reason: "" })} /></StaffActions> : null}
        </StaffRow>
      )} />
      {emp ? <EmpSheet id={emp} onClose={() => setEmp(null)} /> : null}
      <FormSheet open={!!pn} title={pn ? tr("w11.472", { employee: pn.r.employee }) : ""} desc={tr("w11.473", { date })} onClose={() => setPn(null)} busy={busy} canSubmit={!!pn?.time && !!pn?.reason.trim()}
        onSubmit={async () => { if (pn && (await run(() => attPunchAdd(pn.r.employee_id, `${date}T${pn.time}:00+03:00`, pn.reason), tr("w11.474"), q.reload))) setPn(null); }}>
        {pn ? <><TimeField showLabel label={tr("w11.475")} value={pn.time} onChange={(v) => setPn({ ...pn, time: v })} /><TextField label={tr("w11.476")} value={pn.reason} onChangeText={(v) => setPn({ ...pn, reason: v })} /></> : null}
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
      <Pick label={tr("w11.223")} value={status} onChange={setStatus} options={[{ value: "pending", label: tr("w11.477") }, { value: "applied", label: tr("w11.187") }, { value: "rejected", label: tr("w11.478") }, { value: "", label: tr("w11.479") }]} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.254")} onRetry={q.reload} render={(c) => (
        <StaffRow key={c.id} icon={UserCheck} tone="amber" title={`${c.employee} · ${LTR(c.date)}`} lines={[`${c.kind === "punch" ? tr("w11.480", { p0: tm(c.at) }) : tr("w11.481")} · ${c.reason}${c.decided_by ? ` · ${c.decided_by}` : ""}${c.decision_reason ? ` · ${c.decision_reason}` : ""}`]}>
          {c.can_decide ? (
            <StaffActions>
              <StaffBtn title={tr("w11.169")} disabled={busy} onPress={() => run(() => attCorrDecide(c.id, true, null), tr("w11.482"), q.reload)} />
              <StaffBtn title={tr("w11.171")} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("w11.483"), label: tr("w11.397") }); if (r) await run(() => attCorrDecide(c.id, false, r), tr("w11.482"), q.reload); }} />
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
      <DateField label={tr("w11.484")} value={f.from} onChange={(v) => setF({ ...f, from: v })} />
      <DateField label={tr("w11.485")} value={f.to} max={today} onChange={(v) => setF({ ...f, to: v })} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder={tr("w11.450")} label={tr("w11.412")} />
      <Hint>{tr("w11.486")}</Hint>
      <ExportBar show={canExport} title={tr("w11.487")} head={[tr("w11.419"), tr("w11.488"), tr("w11.451"), tr("w11.453"), tr("w11.454"), tr("w11.293"), tr("w11.489"), tr("w11.490"), tr("w11.491"), tr("w11.492"), tr("w11.493"), tr("w11.494")]}
        rows={(q.data ?? []).map((r) => [r.employee, r.employee_no, r.school ?? "", r.present, r.late, r.absent, r.incomplete, r.leave, r.excused, r.late_min, r.early_min, Math.round(r.worked_min / 6) / 10])}
        notes={[tr("w11.495", { from: f.from }), tr("w11.496", { to: f.to }), tr("w11.486")]} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.497")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r.employee_id} icon={UserCheck} title={r.employee} lines={[`${r.employee_no} · ${r.school ?? ""}`, tr("w11.498", { present: r.present, late: r.late, absent: r.absent, incomplete: r.incomplete, leave: r.leave, excused: r.excused, late_min: r.late_min, p7: mins(r.worked_min) })]} />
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
    <Block title={tr("w11.499")}>
      {node}
      {(q.data ?? []).map((s: AttSite) => (
        <StaffRow key={s.school_id} icon={UserCheck} title={s.school} lines={[s.lat == null ? tr("w11.500") : tr("w11.501", { radius_m: (s.radius_m) ?? "", max_accuracy_m: (s.max_accuracy_m) ?? "", p2: LTR(`${s.lat.toFixed(5)}, ${s.lng!.toFixed(5)}`) })]}>
          <StaffActions><StaffBtn title={s.lat == null ? tr("w11.502") : tr("w11.12")} variant="secondary" onPress={() => setEd({ id: s.school_id, lat: s.lat?.toString() ?? "", lng: s.lng?.toString() ?? "", r: String(s.radius_m ?? 150), a: String(s.max_accuracy_m ?? 50) })} /></StaffActions>
        </StaffRow>
      ))}
      <FormSheet open={!!ed} title={tr("w11.503")} desc={tr("w11.504")} onClose={() => setEd(null)} busy={busy} canSubmit={!!ed && [ed.lat, ed.lng, ed.r, ed.a].every((x) => Number.isFinite(n(x)) && x.trim() !== "")}
        onSubmit={async () => { if (ed && (await run(() => attSiteSave(ed.id, n(ed.lat), n(ed.lng), n(ed.r), n(ed.a)), tr("w11.505"), q.reload))) setEd(null); }}>
        {ed ? <>
          <TextField label={tr("w11.506")} value={ed.lat} onChangeText={(v) => setEd({ ...ed, lat: v })} keyboardType="decimal-pad" />
          <TextField label={tr("w11.507")} value={ed.lng} onChangeText={(v) => setEd({ ...ed, lng: v })} keyboardType="decimal-pad" />
          <StaffActions><StaffBtn title={tr("w11.508")} variant="secondary" onPress={async () => {
            try {
              const p = await Location.requestForegroundPermissionsAsync();
              if (!p.granted) { setMsg({ tone: "error", t: tr("w11.509") }); return; }
              const x = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
              setEd((v) => v && { ...v, lat: x.coords.latitude.toFixed(6), lng: x.coords.longitude.toFixed(6) });
            } catch { setMsg({ tone: "error", t: tr("w11.509") }); }
          }} /></StaffActions>
          <TextField label={tr("w11.510")} value={ed.r} onChangeText={(v) => setEd({ ...ed, r: v })} keyboardType="numeric" />
          <TextField label={tr("w11.511")} value={ed.a} onChangeText={(v) => setEd({ ...ed, a: v })} keyboardType="numeric" />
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
  if (!d) return <Hint>{setup.error ? tr("w11.337") : tr("w11.68")}</Hint>;
  const can = d.can_edit;
  const num = (v: string) => (v === "" ? null : Number(latin(v)));
  return (
    <>
      {ask.node}{node}
      {!can ? <ReadOnlyNote>{tr("w11.512")}</ReadOnlyNote> : null}
      <Block title={tr("w11.513")} desc={tr("w11.514")}>
        <Hint>{d.work_days ? d.work_days.map((x) => WEEKDAYS[x]).join(getLang() === "ar" ? "، " : ", ") : tr("w11.515")}</Hint>
      </Block>
      <Block title={tr("w11.516")} desc={tr("w11.517")}>
        {can ? <StaffBtn title={tr("w11.518")} onPress={() => setSf(blank)} /> : null}
        {d.shifts.length === 0 ? <Hint>{tr("w11.519")}</Hint> : d.shifts.map((s) => (
          <StaffRow key={s.id} icon={UserCheck} title={s.name} chips={[...(s.night ? [{ label: tr("w11.520") }] : []), ...(s.is_active ? [] : [{ label: tr("w11.188") }])]} lines={[tr("w11.521", { p0: LTR(`${s.start_time}–${s.end_time}`), grace_in_min: s.grace_in_min, grace_out_min: s.grace_out_min, break_min: s.break_min, assigned: s.assigned })]}>
            {can ? <StaffActions><StaffBtn title={s.is_active ? tr("w11.522") : tr("w11.523")} variant="ghost" disabled={busy} onPress={() => run(() => attShiftSave(org, s.id, { ...s, id: s.id, is_active: !s.is_active }), tr("w11.524"), reload)} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      {k.caps.settings ? (
        <Block title={tr("w11.525")} desc={tr("w11.526")}>
          <Pick label={tr("w11.527")} value={af.shift} onChange={(v) => setAf({ ...af, shift: v })} placeholder={tr("w11.528")} options={d.shifts.filter((s) => s.is_active).map((s) => ({ value: s.id, label: s.name }))} />
          <DateField label={tr("w11.484")} value={af.from} onChange={(v) => setAf({ ...af, from: v })} />
          <DateField label={tr("w11.529")} value={af.to} min={af.from} onChange={(v) => setAf({ ...af, to: v })} />
          <Hint>{tr("w11.530", { p0: LTR(free.data?.length ?? 0) })}</Hint>
          {(free.data ?? []).map((e) => <Toggle key={e.employee_id} label={e.employee} value={af.emps.includes(e.employee_id)} onChange={(on) => setAf({ ...af, emps: on ? [...af.emps, e.employee_id] : af.emps.filter((y) => y !== e.employee_id) })} />)}
          <StaffBtn title={tr("w11.531", { length: af.emps.length })} disabled={busy || !af.shift || !af.emps.length} onPress={() => run(async () => { const r = await attAssign(org, af.emps, af.shift, af.from, af.to || null); return r; }, tr("w11.532"), () => { setAf({ ...af, emps: [] }); reload(); })} />
        </Block>
      ) : null}
      <Block title={tr("w11.533")}>
        {(assigns.data ?? []).length === 0 ? <Hint>{tr("w11.534")}</Hint> : assigns.data!.map((a) => (
          <StaffRow key={a.id} icon={UserCheck} title={a.employee} lines={[`${a.shift} · ${LTR(a.start_date)}${a.end_date ? ` ← ${LTR(a.end_date)}` : tr("w11.535")}`]}>
            {k.caps.settings ? <StaffActions><StaffBtn title={tr("w11.173")} variant="ghost" disabled={busy} onPress={async () => { const end = await ask.askText({ title: tr("w11.536"), label: "YYYY-MM-DD" }); if (!end) return; const reason = await ask.askText({ title: tr("w11.397"), label: tr("w11.397") }); if (reason) await run(() => attAssignEnd(a.id, latin(end), reason), tr("w11.537"), reload); }} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      <Block title={tr("w11.538")} desc={tr("w11.539")}>
        {can ? <StaffBtn title={tr("w11.540")} onPress={() => setHf({ date: "", name: "", school: "" })} /> : null}
        {d.holidays.length === 0 ? <Hint>{tr("w11.541")}</Hint> : d.holidays.map((h) => (
          <StaffRow key={h.id} icon={UserCheck} title={h.name} lines={[`${LTR(h.date)}${h.school ? ` · ${h.school}` : ""}`]}>
            {can ? <StaffActions><StaffBtn title={tr("w11.8")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("w11.542", { name: h.name }), undefined, tr("w11.8"))) await run(() => attHolidayDelete(h.id), tr("w11.543"), reload); }} /></StaffActions> : null}
          </StaffRow>
        ))}
      </Block>
      {can ? (
        <Block title={tr("w11.544")} desc={tr("w11.545")}>
          <Toggle label={tr("w11.546")} value={d.allow_self_punch} disabled={busy} onChange={(v) => run(() => attSettingsSave(org, v, d.require_location), tr("w11.547"), reload)} />
          <Sites org={org} />
        </Block>
      ) : null}
      {can ? <AdmsPanel org={org} /> : null}
      {can ? <LegacyDevices org={org} devices={d.devices} schools={d.schools} reload={reload} /> : null}
      <FormSheet open={!!sf} title={tr("w11.548")} onClose={() => setSf(null)} busy={busy} canSubmit={!!sf?.name.trim() && !!sf?.start_time && !!sf?.end_time}
        onSubmit={async () => { if (sf && (await run(() => attShiftSave(org, null, { name: sf.name, start_time: sf.start_time, end_time: sf.end_time, grace_in_min: num(sf.grace_in_min), grace_out_min: num(sf.grace_out_min), break_min: num(sf.break_min), school_id: sf.school_id || null }), tr("w11.524"), reload))) setSf(null); }}>
        {sf ? <>
          <TextField label={tr("w11.549")} value={sf.name} onChangeText={(v) => setSf({ ...sf, name: v })} />
          {d.schools.length > 1 ? <Pick label={tr("w11.451")} value={sf.school_id} onChange={(v) => setSf({ ...sf, school_id: v })} options={[{ value: "", label: tr("w11.550") }, ...d.schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
          <TimeField showLabel label={tr("w11.551")} value={sf.start_time} onChange={(v) => setSf({ ...sf, start_time: v })} />
          <TimeField showLabel label={tr("w11.552")} value={sf.end_time} onChange={(v) => setSf({ ...sf, end_time: v })} />
          <TextField label={tr("w11.553")} value={sf.grace_in_min} onChangeText={(v) => setSf({ ...sf, grace_in_min: v })} keyboardType="numeric" />
          <TextField label={tr("w11.554")} value={sf.grace_out_min} onChangeText={(v) => setSf({ ...sf, grace_out_min: v })} keyboardType="numeric" />
          <TextField label={tr("w11.555")} value={sf.break_min} onChangeText={(v) => setSf({ ...sf, break_min: v })} keyboardType="numeric" />
        </> : null}
      </FormSheet>
      <FormSheet open={!!hf} title={tr("w11.556")} onClose={() => setHf(null)} busy={busy} canSubmit={!!hf?.date && !!hf?.name.trim()}
        onSubmit={async () => { if (hf && (await run(() => attHolidaySave(org, hf.school || null, hf.date, hf.name), tr("w11.557"), reload))) setHf(null); }}>
        {hf ? <>
          <DateField label={tr("w11.558")} value={hf.date} onChange={(v) => setHf({ ...hf, date: v })} />
          <TextField label={tr("w11.559")} value={hf.name} onChangeText={(v) => setHf({ ...hf, name: v })} />
          {d.schools.length > 1 ? <Pick label={tr("w11.451")} value={hf.school} onChange={(v) => setHf({ ...hf, school: v })} options={[{ value: "", label: tr("w11.550") }, ...d.schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
        </> : null}
      </FormSheet>
    </>
  );
};

const Workspace: React.FC<{ org: string; k: AttCaps }> = ({ org, k }) => {
  const c = k.caps;
  const tabs = ([["day", tr("w11.449"), c.view], ["corrections", tr("w11.560"), c.correct || c.view], ["report", tr("w11.561"), c.view], ["shifts", tr("w11.562"), c.settings || c.view]] as const).filter((t) => t[2]).map((t) => ({ key: t[0], label: t[1] }));
  const [tab, setTab] = useState<string>(tabs[0]?.key ?? "day");
  return (
    <>
      <Tabs items={tabs} value={tab} onChange={setTab} label={tr("w11.563")} />
      {tab === "day" ? <DayBoard org={org} canRecord={k.caps.record} /> : tab === "corrections" ? <Corrections org={org} /> : tab === "report" ? <Report org={org} canExport={k.caps.export} /> : <Shifts org={org} k={k} />}
    </>
  );
};

export const HrAttendance: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<AttCaps> title={tr("w11.564")} subtitle={tr("w11.565")} onBack={onBack} load={attCaps} locked={(c) => !c.enabled} allowed={(c) => Object.values(c.caps).some(Boolean)}>
    {(k, _r, org) => <Workspace org={org} k={k} />}
  </HrPage>
);
