import { DAYS_AR as DAY_NAMES } from "./ttModel";
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { DataState } from "../../../components/StudentKit";
import { SCard } from "../../../components/student/SKit";
import { StaffList, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { affectedSlots, assignSubstitute, availableSubstitutes, cancelSubstitution, dowOf, fetchAbsences, fetchCurrentTimetable, fetchDaySubs, fetchOptions, fetchSlots, recordAbsence, todayISO, type Row } from "../../../api/staff-schedule";
import { Hint, SBadge, StaffActions, StaffBtn, Title, LTR, hm } from "./bits";

import { tr } from "../../../i18n/tr";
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
      <Hint>{tr("wp5.Subs.1")}</Hint>
      <DateField label={tr("wp5.Subs.2")} value={date} onChange={(v) => v && setDate(v)} />
      <Hint>{tr("wp5.Subs.3", { v0: DAY_NAMES[dow], length: todays.length, length2: uncovered.length })}</Hint>
      {node}
      {cur.loading ? <DataState loading /> : !cur.data ? <DataState empty emptyTitle={tr("wp5.Subs.4")} /> : (
        <>
          <SCard>
            <Title>{tr("wp5.Subs.5")}</Title>
            <SelectField label={tr("wp5.Subs.6")} value={teacher} placeholder={tr("wp5.Subs.7")} options={teachers.data ?? []} onChange={setTeacher} />
            <TextField label={tr("wp5.Subs.8")} value={note} onChangeText={setNote} />
            <StaffActions>
              <StaffBtn title={tr("wp5.Subs.9")} disabled={busy} onPress={async () => {
                if (!teacher) return run(async () => { throw new Error(tr("wp5.Subs.10")); }, "");
                await run(() => recordAbsence(teacher, date, note || null), tr("wp5.Subs.11"), () => { setTeacher(""); setNote(""); refresh(); });
              }} />
            </StaffActions>
          </SCard>
          <StaffList loading={absences.loading} error={absences.error} rows={absences.data} emptyTitle={tr("wp5.Subs.12")} onRetry={absences.reload}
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
      {aff.loading ? <DataState loading /> : aff.error ? <DataState error onRetry={aff.reload} /> : !aff.data?.length ? <Hint>{tr("wp5.Subs.13")}</Hint> : (
        <View style={{ gap: 8 }}>{aff.data.map((s) => <Affected key={s["slot_id"]} s={s} a={a} date={date} history={subs.filter((x) => x["slot_id"] === s["slot_id"])} onDone={onDone} />)}</View>
      )}
    </SCard>
  );
};

const Affected: React.FC<{ s: Row; a: Row; date: string; history: Row[]; onDone: () => void }> = ({ s, a, date, history, onDone }) => { const th = useTheme(); 
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState("");
  const [reason, setReason] = useState("");
  const avail = useLoad(() => (open ? availableSubstitutes(s["slot_id"], date) : Promise.resolve([] as Row[])), [open, s["slot_id"], date]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const active = history.find((x) => x["status"] === "active");
  const cancelled = history.filter((x) => x["status"] === "cancelled");
  return (
    <View style={{ gap: 8, borderRadius: 16, borderWidth: 1, borderColor: th.s.border, padding: 12 }}>
      <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}><AppText weight="bold" color={th.s.ink}>{s["period_name"]}</AppText>{tr("wp5.Subs.14", { v0: LTR(hm(s["start_time"])), v1: s["subject"], v2: s["section"] })}</AppText>
      {active ? <SBadge label={tr("wp5.Subs.15", { v0: s["substitute_name"] })} tone="mint" /> : null}
      {cancelled.length > 0 ? <Hint>{tr("wp5.Subs.17", { v0: cancelled.map((c) => `${c["teachers"]?.full_name} (${c["cancel_reason"]})`).join(tr("wp5.Subs.16")) })}</Hint> : null}
      {node}
      <StaffActions>
        {active ? (
          <StaffBtn title={tr("wp5.Subs.18")} variant="secondary" disabled={busy} onPress={async () => {
            const r = await ask.askText({ title: tr("wp5.Subs.19"), label: tr("wp5.Subs.20"), required: true });
            if (r) await run(() => cancelSubstitution(active["id"], r), tr("wp5.Subs.21"), onDone);
          }} />
        ) : <StaffBtn title={open ? tr("wp5.Subs.22") : tr("wp5.Subs.23")} variant="secondary" onPress={() => setOpen(!open)} />}
      </StaffActions>
      {open && !active ? (
        <View style={{ gap: 10 }}>
          {avail.loading ? <DataState loading /> : (
            <SelectField label={tr("wp5.Subs.24")} value={pick} placeholder={tr("wp5.Subs.25", { v0: avail.data?.length ?? 0 })} onChange={setPick}
              options={(avail.data ?? []).map((t) => ({ value: t["teacher_id"], label: `${t["full_name"]}${t["same_department"] ? tr("wp5.Subs.26") : ""}` }))} />
          )}
          <TextField label={tr("wp5.Subs.27")} value={reason} onChangeText={setReason} />
          <StaffActions>
            <StaffBtn title={tr("wp5.Subs.28")} disabled={busy} onPress={async () => {
              if (!pick) return run(async () => { throw new Error(tr("wp5.Subs.29")); }, "");
              await run(() => assignSubstitute(a["id"], s["slot_id"], pick, reason || null), tr("wp5.Subs.30"), () => { setOpen(false); onDone(); });
            }} />
          </StaffActions>
        </View>
      ) : null}
      {ask.node}
    </View>
  );
};
