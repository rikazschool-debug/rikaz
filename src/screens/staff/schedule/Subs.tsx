import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { DataState } from "../../../components/StudentKit";
import { SCard } from "../../../components/student/SKit";
import { StaffList, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";
import { DAY_NAMES, affectedSlots, assignSubstitute, availableSubstitutes, cancelSubstitution, dowOf, fetchAbsences, fetchCurrentTimetable, fetchDaySubs, fetchOptions, fetchSlots, recordAbsence, todayISO, type Row } from "../../../api/staff-schedule";
import { Hint, SBadge, StaffActions, StaffBtn, Title, LTR, hm } from "./bits";

/** تبويب «البدلاء»: غياب المعلمين ليوم واحد، الحصص المتأثرة، اقتراح/تعيين/إلغاء البديل (record_absence/assign_substitute/cancel_substitution).
 *  التبديل بتاريخ+حصة ولا يغيّر الجدول الأساسي. الصلاحية: تبويب للمدير والوكيل كما في الويب (scheduleTabs)؛ الخادم يحكم. */
export const SubsTab: React.FC<{ school: string }> = ({ school }) => {
  const [date, setDate] = useState(todayISO());
  const [teacher, setTeacher] = useState("");
  const [note, setNote] = useState("");
  const teachers = useLoad(() => fetchOptions("teachers", "full_name", school), [school]);
  const cur = useLoad(() => fetchCurrentTimetable(school, date), [school, date]);
  const slots = useLoad(() => fetchSlots(cur.data), [cur.data]);
  const absences = useLoad(() => fetchAbsences(school, date), [school, date]);
  const subs = useLoad(() => fetchDaySubs(school, date), [school, date]);
  const { busy, run, node } = useRunner();
  const [ver, setVer] = useState(0);
  const refresh = () => { absences.reload(); subs.reload(); setVer((v) => v + 1); };
  const dow = dowOf(date);
  const todays = (slots.data ?? []).filter((s) => s["day"] === dow);
  const covered = new Set((subs.data ?? []).filter((x) => x["status"] === "active").map((x) => x["slot_id"]));
  const absent = new Set((absences.data ?? []).map((a) => a["teacher_id"]));
  const uncovered = todays.filter((s) => absent.has(s["teacher_id"]) && !covered.has(s["id"]));
  return (
    <View style={{ gap: 12 }}>
      <Hint>التبديل يخص التاريخ والحصة فقط، ولا يغيّر الجدول الأساسي أو ملكية المقرر. البديل المقترح بلا تعارض في الوقت، ولا يخالف توافره الإلزامي أو حده اليومي.</Hint>
      <DateField label="التاريخ" value={date} onChange={(v) => v && setDate(v)} />
      <Hint>{DAY_NAMES[dow]} — {todays.length} حصة في الجدول الساري — {uncovered.length} بلا تغطية</Hint>
      {node}
      {cur.loading ? <DataState loading /> : !cur.data ? <DataState empty emptyTitle="لا يوجد جدول منشور ساري لهذا التاريخ" /> : (
        <>
          <SCard>
            <Title>تسجيل غياب معلم لهذا اليوم</Title>
            <SelectField label="المعلم" value={teacher} placeholder="— المعلم —" options={teachers.data ?? []} onChange={setTeacher} />
            <TextField label="ملاحظة (اختياري)" value={note} onChangeText={setNote} />
            <StaffActions>
              <StaffBtn title="تسجيل" disabled={busy} onPress={async () => {
                if (!teacher) return run(async () => { throw new Error("اختر المعلم"); }, "");
                await run(() => recordAbsence(teacher, date, note || null), "سُجّل الغياب التشغيلي", () => { setTeacher(""); setNote(""); refresh(); });
              }} />
            </StaffActions>
          </SCard>
          <StaffList loading={absences.loading} error={absences.error} rows={absences.data} emptyTitle="لا يوجد غياب مسجل لهذا التاريخ" onRetry={absences.reload}
            render={(a) => <Absence key={`${a["id"]}${ver}`} a={a} date={date} subs={subs.data ?? []} onDone={refresh} />} />
        </>
      )}
    </View>
  );
};

const Absence: React.FC<{ a: Row; date: string; subs: Row[]; onDone: () => void }> = ({ a, date, subs, onDone }) => {
  const aff = useLoad(() => affectedSlots(a["id"]), [a["id"]]);
  return (
    <SCard>
      <Title>{a["teachers"]?.full_name}{a["note"] ? ` — ${a["note"]}` : ""}</Title>
      {aff.loading ? <DataState loading /> : aff.error ? <DataState error onRetry={aff.reload} /> : !aff.data?.length ? <Hint>لا حصص له في هذا اليوم.</Hint> : (
        <View style={{ gap: 8 }}>{aff.data.map((s) => <Affected key={s["slot_id"]} s={s} a={a} date={date} history={subs.filter((x) => x["slot_id"] === s["slot_id"])} onDone={onDone} />)}</View>
      )}
    </SCard>
  );
};

const Affected: React.FC<{ s: Row; a: Row; date: string; history: Row[]; onDone: () => void }> = ({ s, a, date, history, onDone }) => {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState("");
  const [reason, setReason] = useState("");
  const avail = useLoad(() => (open ? availableSubstitutes(s["slot_id"], date) : Promise.resolve([] as Row[])), [open, s["slot_id"], date]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const active = history.find((x) => x["status"] === "active");
  const cancelled = history.filter((x) => x["status"] === "cancelled");
  return (
    <View style={{ gap: 8, borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 12 }}>
      <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}><AppText weight="bold" color={T.ink}>{s["period_name"]}</AppText> ({LTR(hm(s["start_time"]))}) — {s["subject"]} — شعبة {s["section"]}</AppText>
      {active ? <SBadge label={`البديل: ${s["substitute_name"]}`} tone="mint" /> : null}
      {cancelled.length > 0 ? <Hint>تبديلات ملغاة: {cancelled.map((c) => `${c["teachers"]?.full_name} (${c["cancel_reason"]})`).join("، ")}</Hint> : null}
      {node}
      <StaffActions>
        {active ? (
          <StaffBtn title="إلغاء التبديل" variant="secondary" disabled={busy} onPress={async () => {
            const r = await ask.askText({ title: "سبب إلغاء التبديل", label: "سبب الإلغاء", required: true });
            if (r) await run(() => cancelSubstitution(active["id"], r), "أُلغي التبديل", onDone);
          }} />
        ) : <StaffBtn title={open ? "إغلاق" : "اختيار بديل"} variant="secondary" onPress={() => setOpen(!open)} />}
      </StaffActions>
      {open && !active ? (
        <View style={{ gap: 10 }}>
          {avail.loading ? <DataState loading /> : (
            <SelectField label="البديل" value={pick} placeholder={`— ${avail.data?.length ?? 0} بديل متاح بلا تعارض —`} onChange={setPick}
              options={(avail.data ?? []).map((t) => ({ value: t["teacher_id"], label: `${t["full_name"]}${t["same_department"] ? " (نفس القسم)" : ""}` }))} />
          )}
          <TextField label="سبب/ملاحظة" value={reason} onChangeText={setReason} />
          <StaffActions>
            <StaffBtn title="نشر التبديل" disabled={busy} onPress={async () => {
              if (!pick) return run(async () => { throw new Error("اختر البديل"); }, "");
              await run(() => assignSubstitute(a["id"], s["slot_id"], pick, reason || null), "نُشر التبديل وأُشعر المعنيون", () => { setOpen(false); onDone(); });
            }} />
          </StaffActions>
        </View>
      ) : null}
      {ask.node}
    </View>
  );
};
