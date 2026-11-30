/** حضور الحصص (الإدارة) + كشف الحصة + مدة تعديل المعلم. مصدر الويب: attendance/lessons.tsx (LessonsSchoolTab, Session, EditWindow). الصلاحيات: العرض لمن يرى التبويب؛ الرصد الاستثنائي والحفظ والاعتماد وأحداث اليوم يحكمها الخادم (can_edit)؛ مدة التعديل للمدير عبر att_daily_settings_save. */
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { BookOpen } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { approveLa, dayEvent, fetchEditDays, fetchLaDetail, fetchSchoolDay, openException, saveEditDays, saveLa, type SchoolLesson } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { T } from "../../../theme/teacher";
import { Sheet } from "../students/kit";
import { DataState } from "../../../components/StudentKit";
import { Hint, hm, ltr, ymd } from "./common";

import { t as tr, fmtDate } from "../../../i18n";
<<<<<<< HEAD
import { lazy } from "../../../i18n/wp12lazy";
=======
import { tp } from "../../../i18n/plural";
import { lazy } from "../../../i18n/lazy";
>>>>>>> d3ed487 (feat(i18n): plural keys, admin/collab harness cases [skip eas])
import { usePal, type Pal } from "../../../theme/wp12Pal";
type St = "present" | "absent" | "late" | "excused";
const ST: Record<St, string> = lazy(() => ({ present: tr("wp12.adm.381"), absent: tr("wp12.adm.382"), late: tr("wp12.adm.65"), excused: tr("wp12.att.36") }));
const ACT: Record<string, string> = lazy(() => ({ open: tr("wp12.att.50"), approve: tr("wp12.att.51"), correct: tr("wp12.att.52"), exception: tr("wp12.att.53"), late_arrival: tr("wp12.att.54"), left_early: tr("wp12.att.55"), report: tr("wp12.att.56") }));
const stLabel = (s: SchoolLesson["status"]) => (s === "approved" ? tr("wp12.att.57") : s === "draft" ? tr("wp12.adm.225") : tr("wp12.att.58"));
const stTone = (s: SchoolLesson["status"]) => (s === "approved" ? "mint" : s === "draft" ? "amber" : "muted") as "mint" | "amber" | "muted";

export const LessonsTab: React.FC<{ school: string }> = ({ school }) => {
  const [date, setDate] = useState(riyadhToday());
  const [open, setOpen] = useState<string | null>(null);
  const q = useLoad(() => fetchSchoolDay(school, date), [school, date]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const rows = q.data ?? [];
  const a = rows.filter((r) => r.status === "approved").length; const dr = rows.filter((r) => r.status === "draft").length;
  const absent = rows.reduce((s, r) => s + (r.absent || 0), 0);
  return (
    <View style={{ gap: 12 }}>
      {node}
      <DateField label={tr("wp12.adm.315")} value={date} onChange={(v) => v && setDate(v)} />
      {rows.length ? <Hint>{tr("wp12.att.59", { p0: rows.length, a, dr, p3: rows.length - a - dr, absent })}</Hint> : null}
      <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle={tr("wp12.att.60")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r.slot_id} icon={BookOpen} tone={r.no_taker ? "danger" : "mint"} title={`${r.subject} — ${r.section}`}
          lines={[`${r.period} · ${ltr(String(r.start).slice(0, 5))}`, r.no_taker ? tr("wp12.att.61") : `${r.teacher ?? "—"}${r.kind === "lesson" ? tr("wp12.att.62") : ""}`, r.session_id ? tr("wp12.att.63", { p0: r.absent, p1: r.late }) : null, r.in_school_absent ? tr("wp12.att.64", { p0: r.in_school_absent }) : null]}
          chips={[{ label: stLabel(r.status), tone: stTone(r.status) }]}>
          <StaffActions>
            {r.session_id ? <StaffBtn title={tr("wp12.att.65")} variant="secondary" onPress={() => setOpen(r.session_id)} />
              : r.kind === "daily" && date === riyadhToday() ? <StaffBtn title={tr("wp12.att.66")} variant={r.no_taker ? "primary" : "ghost"} disabled={busy} onPress={async () => { const t = await ask.askText({ title: tr("wp12.att.67"), label: tr("wp12.adm.262"), required: true, confirm: tr("wp12.att.68") }); if (!t) return; let id: string | null = null; if (await run(async () => { id = await openException(r.slot_id, date, t); }, tr("wp12.att.69"), q.reload) && id) setOpen(id); }} /> : null}
          </StaffActions>
        </StaffRow>
      )} />
      <EditWindow school={school} />
      <Sheet visible={!!open} title={tr("wp12.att.70")} onClose={() => setOpen(null)} tall>{open ? <Session id={open} onChange={q.reload} /> : null}</Sheet>
      {ask.node}
    </View>
  );
};

const EditWindow: React.FC<{ school: string }> = ({ school }) => {
  const { P } = usePal();

  const q = useLoad(() => fetchEditDays(school), [school]);
  const { busy, run, node } = useRunner();
  const v = q.data?.teacher_edit_days ?? 0;
  return (
    <View style={{ gap: 8, borderWidth: 1, borderColor: P.borderTile, borderRadius: 16, padding: 12, backgroundColor: P.surface }}>
      {node}
      <SelectField label={tr("wp12.att.71")} value={String(v)} options={[0, 1, 2, 3, 7].map((n) => ({ value: String(n), label: n === 0 ? tr("wp12.att.72") : tp("wp12.att.73", n, { n }) }))} onChange={(x) => void run(() => saveEditDays(school, Number(x)), tr("wp12.att.74"), q.reload)} />
      <Hint>{tr("wp12.att.75")}</Hint>
    </View>
  );
};

const Session: React.FC<{ id: string; onChange: () => void }> = ({ id, onChange }) => {
  const { T, P } = usePal(); const s = use_s();

  const q = useLoad(() => fetchLaDetail(id), [id]);
  const [marks, setMarks] = useState<Record<string, St>>({});
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const d = q.data;
  useEffect(() => { if (d) setMarks(Object.fromEntries(d.marks.map((m) => [m.student_id, m.status]))); }, [d]);
  const changed = d ? d.marks.filter((m) => marks[m.student_id] && marks[m.student_id] !== m.status) : [];
  const counts = useMemo(() => { const c: Record<St, number> = { present: 0, absent: 0, late: 0, excused: 0 }; Object.values(marks).forEach((s) => { c[s]++; }); return c; }, [marks]);
  const payload = () => changed.map((m) => ({ student_id: m.student_id, status: marks[m.student_id] as string }));
  const refresh = () => { q.reload(); onChange(); };
  if (q.loading && !d) return <DataState loading />;
  if (q.error || !d) return <DataState error onRetry={q.reload} />;
  const save = async (approve: boolean) => {
    if (d.status === "approved") {
      const reason = await ask.askText({ title: tr("wp12.att.76"), label: tr("wp12.adm.262"), required: true, confirm: tr("wp12.att.77") });
      if (reason) await run(() => saveLa(id, d.rev, payload(), reason), tr("wp12.att.78"), refresh);
      return;
    }
    let ok = true;
    await run(async () => {
      let rev = d.rev;
      if (changed.length) rev = await saveLa(id, rev, payload(), null);
      if (approve) {
        ok = await ask.confirm(tr("wp12.att.79", { p0: counts.present, p1: counts.absent, p2: counts.late, p3: counts.excused }), undefined, tr("wp12.att.51"));
        if (!ok) return;
        await approveLa(id, rev);
      }
    }, approve ? tr("wp12.att.80") : tr("wp12.adm.1"), refresh);
  };
  const ev = async (st: string, kind: "late_arrival" | "left_early") => {
    const reason = await ask.askText({ title: kind === "late_arrival" ? tr("wp12.att.81") : tr("wp12.att.82"), label: tr("wp12.adm.262"), required: true, confirm: tr("wp12.att.83") });
    if (reason) await run(() => dayEvent(st, kind, reason), tr("wp12.att.84"), refresh);
  };
  return (
    <>
      {node}
      <View style={{ gap: 2 }}>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15 }}>{`${d.subject} — ${d.section}`}</AppText>
        <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${d.period} · ${ymd(d.date)} · ${d.teacher}`}</AppText>
        {d.exception_reason ? <AppText color={P.danger} style={{ fontSize: 12 }}>{tr("wp12.att.85", { p0: d.exception_reason })}</AppText> : null}
        <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${d.status === "approved" ? tr("wp12.att.57") : tr("wp12.adm.225")}${d.approved_at ? tr("wp12.att.86", { p0: d.approved_by ?? tr("wp12.att.87"), p1: hm(d.approved_at) }) : ""}`}</AppText>
      </View>
      <Hint>{tr("wp12.att.88", { p0: counts.present, p1: counts.absent, p2: counts.late, p3: counts.excused })}</Hint>
      {!d.marks.length ? <Hint>{tr("wp12.att.89")}</Hint> : d.marks.map((m) => (
        <View key={m.student_id} style={s.mark}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{m.name}</AppText>
          {m.gate_in ? <AppText color={m.gate_after ? P.danger : T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{tr("wp12.att.90", { p0: hm(m.gate_in), p1: m.gate_by ? tr("wp12.att.91", { p0: m.gate_by }) : tr("wp12.att.92"), p2: m.gate_after ? tr("wp12.att.93") : "" })}</AppText> : null}
          {m.gate_in && marks[m.student_id] === "absent" ? <AppText weight="bold" color={P.danger} style={{ fontSize: 11.5 }}>{tr("wp12.att.94")}</AppText> : null}
          {m.day_note ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{m.day_note}</AppText> : null}
          <View style={s.row}>
            {(Object.keys(ST) as St[]).map((k) => (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: marks[m.student_id] === k, disabled: !d.can_edit }} disabled={!d.can_edit} onPress={() => setMarks((x) => ({ ...x, [m.student_id]: k }))} style={[s.opt, marks[m.student_id] === k && s.optOn]}>
                <AppText weight={marks[m.student_id] === k ? "bold" : "medium"} color={marks[m.student_id] === k ? P.green : T.text2} style={{ fontSize: 12 }}>{ST[k]}</AppText>
              </Pressable>
            ))}
          </View>
          {d.status === "approved" && d.date === riyadhToday() ? (
            <View style={s.row}>
              <StaffBtn title={tr("wp12.att.95")} variant="ghost" disabled={busy} onPress={() => ev(m.student_id, "late_arrival")} />
              <StaffBtn title={tr("wp12.att.96")} variant="ghost" disabled={busy} onPress={() => ev(m.student_id, "left_early")} />
            </View>
          ) : null}
        </View>
      ))}
      {d.can_edit ? (
        <StaffActions>
          {d.status === "draft" ? (<><StaffBtn title={tr("wp12.att.97")} disabled={busy} onPress={() => save(true)} /><StaffBtn title={tr("wp12.adm.402")} variant="secondary" disabled={busy || !changed.length} onPress={() => save(false)} /></>)
            : <StaffBtn title={tr("wp12.att.98")} disabled={busy || !changed.length} onPress={() => save(false)} />}
        </StaffActions>
      ) : null}
      {d.events.length ? (
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={T.ink}>{tr("wp12.att.99", { p0: d.events.length })}</AppText>
          {d.events.map((e, i) => (
            <View key={i} style={s.ev}>
              <AppText color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${ACT[e.action] ?? e.action} — ${e.by ?? "—"} · ${fmtDate(e.at, { dateStyle: "medium", timeStyle: "short" })}`}</AppText>
              {e.reason ? <AppText color={T.text2} style={{ fontSize: 12 }}>{tr("wp12.adm.145", { p0: e.reason })}</AppText> : null}
              {e.action === "correct" ? e.changes.map((c, j) => <AppText key={j} color={T.text2} style={{ fontSize: 11.5 }}>{`${d.marks.find((m) => m.student_id === c.student_id)?.name}: ${ST[c.from as St] ?? ""} ← ${ST[c.to as St] ?? ""}`}</AppText>) : null}
            </View>
          ))}
        </View>
      ) : null}
      {ask.node}
    </>
  );
};
const mk_s = ({ T, P }: Pal) => StyleSheet.create({
  mark: { borderWidth: 1, borderColor: P.border, borderRadius: 14, padding: 10, gap: 6, backgroundColor: P.surface },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  opt: { paddingHorizontal: 12, minHeight: 36, borderRadius: 12, borderWidth: 1, borderColor: P.border, alignItems: "center", justifyContent: "center" },
  optOn: { backgroundColor: P.chipOn, borderColor: P.greenFill },
  ev: { backgroundColor: P.softBg, borderRadius: 10, padding: 8, gap: 2 },
});
const use_s = () => { const pal = usePal(); return React.useMemo(() => mk_s(pal), [pal]); };
