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
import { dateTimeAr } from "../students/format";

type St = "present" | "absent" | "late" | "excused";
const ST: Record<St, string> = { present: "حاضر", absent: "غائب", late: "متأخر", excused: "بعذر" };
const ACT: Record<string, string> = { open: "فتح المسودة", approve: "اعتماد", correct: "تعديل بعد الاعتماد", exception: "رصد استثنائي من الإدارة", late_arrival: "وصول متأخر", left_early: "خروج أثناء اليوم", report: "بلاغ من معلم حصة لاحقة" };
const stLabel = (s: SchoolLesson["status"]) => (s === "approved" ? "معتمد" : s === "draft" ? "مسودة" : "لم يُرصد");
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
      <DateField label="التاريخ" value={date} onChange={(v) => v && setDate(v)} />
      {rows.length ? <Hint>{`الحصص ${rows.length} · معتمدة ${a} · مسودات ${dr} · لم تُرصد ${rows.length - a - dr} · غياب ${absent}`}</Hint> : null}
      <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="لا حصص في الجدول المنشور لهذا اليوم" onRetry={q.reload} render={(r) => (
        <StaffRow key={r.slot_id} icon={BookOpen} tone={r.no_taker ? "danger" : "mint"} title={`${r.subject} — ${r.section}`}
          lines={[`${r.period} · ${ltr(String(r.start).slice(0, 5))}`, r.no_taker ? "لا يوجد مكلف — يحتاج معالجة الوكيل" : `${r.teacher ?? "—"}${r.kind === "lesson" ? " (حضور حصة سابق)" : ""}`, r.session_id ? `غائب ${r.absent} / متأخر ${r.late}` : null, r.in_school_absent ? `دخل المدرسة ولم يحضر الفصل: ${r.in_school_absent}` : null]}
          chips={[{ label: stLabel(r.status), tone: stTone(r.status) }]}>
          <StaffActions>
            {r.session_id ? <StaffBtn title="التفاصيل" variant="secondary" onPress={() => setOpen(r.session_id)} />
              : r.kind === "daily" && date === riyadhToday() ? <StaffBtn title="رصد استثنائي" variant={r.no_taker ? "primary" : "ghost"} disabled={busy} onPress={async () => { const t = await ask.askText({ title: "سبب الرصد الاستثنائي (يُسجَّل)", label: "السبب", required: true, confirm: "فتح الكشف" }); if (!t) return; let id: string | null = null; if (await run(async () => { id = await openException(r.slot_id, date, t); }, "فُتح كشف الرصد الاستثنائي", q.reload) && id) setOpen(id); }} /> : null}
          </StaffActions>
        </StaffRow>
      )} />
      <EditWindow school={school} />
      <Sheet visible={!!open} title="رصد حضور اليوم" onClose={() => setOpen(null)} tall>{open ? <Session id={open} onChange={q.reload} /> : null}</Sheet>
      {ask.node}
    </View>
  );
};

const EditWindow: React.FC<{ school: string }> = ({ school }) => {
  const q = useLoad(() => fetchEditDays(school), [school]);
  const { busy, run, node } = useRunner();
  const v = q.data?.teacher_edit_days ?? 0;
  return (
    <View style={{ gap: 8, borderWidth: 1, borderColor: "#D6ECE3", borderRadius: 16, padding: 12, backgroundColor: "#fff" }}>
      {node}
      <SelectField label="مدة تعديل المعلم بعد الاعتماد" value={String(v)} options={[0, 1, 2, 3, 7].map((n) => ({ value: String(n), label: n === 0 ? "يوم الرصد فقط" : `${n} أيام` }))} onChange={(x) => void run(() => saveEditDays(school, Number(x)), "حُفظت مدة التعديل", q.reload)} />
      <Hint>يغيّرها المدير فقط، وكل تغيير يُسجَّل. بعد المدة يصحّح الوكيل أو المدير بسبب.</Hint>
    </View>
  );
};

const Session: React.FC<{ id: string; onChange: () => void }> = ({ id, onChange }) => {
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
      const reason = await ask.askText({ title: "سبب تعديل الحضور بعد الاعتماد", label: "السبب", required: true, confirm: "حفظ التعديل" });
      if (reason) await run(() => saveLa(id, d.rev, payload(), reason), "حُفظ التعديل وسُجّل", refresh);
      return;
    }
    let ok = true;
    await run(async () => {
      let rev = d.rev;
      if (changed.length) rev = await saveLa(id, rev, payload(), null);
      if (approve) {
        ok = await ask.confirm(`اعتماد حضور اليوم: حاضر ${counts.present} · غائب ${counts.absent} · متأخر ${counts.late} · بعذر ${counts.excused}`, undefined, "اعتماد");
        if (!ok) return;
        await approveLa(id, rev);
      }
    }, approve ? "اعتُمد حضور اليوم" : "حُفظت المسودة", refresh);
  };
  const ev = async (st: string, kind: "late_arrival" | "left_early") => {
    const reason = await ask.askText({ title: kind === "late_arrival" ? "سبب الوصول المتأخر" : "سبب الخروج أثناء اليوم", label: "السبب", required: true, confirm: "تسجيل" });
    if (reason) await run(() => dayEvent(st, kind, reason), "سُجّل الحدث مع الإبقاء على الاعتماد الأصلي", refresh);
  };
  return (
    <>
      {node}
      <View style={{ gap: 2 }}>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15 }}>{`${d.subject} — ${d.section}`}</AppText>
        <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${d.period} · ${ymd(d.date)} · ${d.teacher}`}</AppText>
        {d.exception_reason ? <AppText color="#B3261E" style={{ fontSize: 12 }}>{`رصد استثنائي: ${d.exception_reason}`}</AppText> : null}
        <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${d.status === "approved" ? "معتمد" : "مسودة"}${d.approved_at ? ` · اعتمدها ${d.approved_by ?? "المعلم"} ${hm(d.approved_at)}` : ""}`}</AppText>
      </View>
      <Hint>{`حاضر ${counts.present} · غائب ${counts.absent} · متأخر ${counts.late} · بعذر ${counts.excused}`}</Hint>
      {!d.marks.length ? <Hint>لا طلاب مسجلون في هذه الشعبة</Hint> : d.marks.map((m) => (
        <View key={m.student_id} style={s.mark}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{m.name}</AppText>
          {m.gate_in ? <AppText color={m.gate_after ? "#B3261E" : T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{`دخل من البوابة الساعة ${hm(m.gate_in)}${m.gate_by ? ` · سجّله ${m.gate_by}` : " · آليًا"}${m.gate_after ? " · وصلت بعد الاعتماد (تعارض للمراجعة)" : ""}`}</AppText> : null}
          {m.gate_in && marks[m.student_id] === "absent" ? <AppText weight="bold" color="#B3261E" style={{ fontSize: 11.5 }}>دخل المدرسة ولم يحضر الفصل</AppText> : null}
          {m.day_note ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{m.day_note}</AppText> : null}
          <View style={s.row}>
            {(Object.keys(ST) as St[]).map((k) => (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: marks[m.student_id] === k, disabled: !d.can_edit }} disabled={!d.can_edit} onPress={() => setMarks((x) => ({ ...x, [m.student_id]: k }))} style={[s.opt, marks[m.student_id] === k && s.optOn]}>
                <AppText weight={marks[m.student_id] === k ? "bold" : "medium"} color={marks[m.student_id] === k ? "#0F5145" : T.text2} style={{ fontSize: 12 }}>{ST[k]}</AppText>
              </Pressable>
            ))}
          </View>
          {d.status === "approved" && d.date === riyadhToday() ? (
            <View style={s.row}>
              <StaffBtn title="وصل متأخرًا" variant="ghost" disabled={busy} onPress={() => ev(m.student_id, "late_arrival")} />
              <StaffBtn title="خرج" variant="ghost" disabled={busy} onPress={() => ev(m.student_id, "left_early")} />
            </View>
          ) : null}
        </View>
      ))}
      {d.can_edit ? (
        <StaffActions>
          {d.status === "draft" ? (<><StaffBtn title="اعتماد حضور اليوم" disabled={busy} onPress={() => save(true)} /><StaffBtn title="حفظ المسودة" variant="secondary" disabled={busy || !changed.length} onPress={() => save(false)} /></>)
            : <StaffBtn title="حفظ التعديل (بسبب)" disabled={busy || !changed.length} onPress={() => save(false)} />}
        </StaffActions>
      ) : null}
      {d.events.length ? (
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={T.ink}>{`سجل الحصة (${d.events.length})`}</AppText>
          {d.events.map((e, i) => (
            <View key={i} style={s.ev}>
              <AppText color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${ACT[e.action] ?? e.action} — ${e.by ?? "—"} · ${dateTimeAr(e.at)}`}</AppText>
              {e.reason ? <AppText color={T.text2} style={{ fontSize: 12 }}>{`السبب: ${e.reason}`}</AppText> : null}
              {e.action === "correct" ? e.changes.map((c, j) => <AppText key={j} color={T.text2} style={{ fontSize: 11.5 }}>{`${d.marks.find((m) => m.student_id === c.student_id)?.name}: ${ST[c.from as St] ?? ""} ← ${ST[c.to as St] ?? ""}`}</AppText>) : null}
            </View>
          ))}
        </View>
      ) : null}
      {ask.node}
    </>
  );
};
const s = StyleSheet.create({
  mark: { borderWidth: 1, borderColor: "#E1EEE8", borderRadius: 14, padding: 10, gap: 6, backgroundColor: "#fff" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  opt: { paddingHorizontal: 12, minHeight: 36, borderRadius: 12, borderWidth: 1, borderColor: "#E1EEE8", alignItems: "center", justifyContent: "center" },
  optOn: { backgroundColor: "#E6F3EE", borderColor: "#0F5145" },
  ev: { backgroundColor: "#F3F8F6", borderRadius: 10, padding: 8, gap: 2 },
});
