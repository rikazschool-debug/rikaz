import React, { useMemo, useState } from "react";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
import { Pressable, StyleSheet, View } from "react-native";
import { Clock } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { FadeIn } from "../../components/FadeIn";
import { BackHeader, DataState } from "../../components/StudentKit";
import { SScreen } from "../../components/student/SKit";
import { LessonCard } from "../../components/student/LessonCard";
import { fetchOverview } from "../../api/student";
import { schoolWeek } from "../../lib/mask";
import { DAY_NAMES, hm, lessonsOn, riyadhWeekday, type Slot } from "../../lib/studentData";
import { planDay, riyadhMinutes } from "../../lib/studentDay";
import { useStudentQuery } from "./useStudentData";
import { t as tr } from "../../i18n";

const clock = (t: string | null | undefined) => (t ? hm(t).replace(/^0/, "") : "");

export const StudentSchedule: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const week = useMemo(() => schoolWeek(new Date()), []);
  const today = riyadhWeekday(new Date());
  const [day, setDay] = useState(today <= 4 ? today : 0);
  const ov = useStudentQuery((_, id) => fetchOverview(id));
  const rows = ov.data?.timetable ?? [];
  const now = day === today ? riyadhMinutes() : null;
  const dayRows = lessonsOn(rows, day);
  return (
    <SScreen topInset={!!onBack}>
      {onBack ? <BackHeader eyebrow={ov.data?.student.name ?? tr("wp9.1083")} title={tr("wp9.1084")} onBack={onBack} /> : null}
      <ScheduleView week={week} day={day} today={today} onDay={setDay} rows={dayRows} now={now} loading={ov.loading} error={ov.error} empty={!rows.length} onRetry={ov.reload} />
    </SScreen>
  );
};

/** عرض الجدول (بيانات جاهزة)؛ يُستعمل أيضًا للمعاينة. */
export const ScheduleView: React.FC<{ week: { label: string; day: number }[]; day: number; today: number; onDay: (i: number) => void; rows: Slot[]; now: number | null; loading?: boolean; error?: boolean; empty?: boolean; onRetry?: () => void }> = ({ week, day, today, onDay, rows, now, loading, error, empty, onRetry }) => { const th = useTheme(); const st = use_st(th); return (
  <>
    <View style={st.days} accessibilityRole="tablist" accessibilityLabel={tr("wp9.1085")}>
      {week.map((d, i) => {
        const on = i === day;
        return (
          <Pressable key={d.label} onPress={() => onDay(i)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tr("wp9.51", { p0: DAY_NAMES[i], p1: i === today ? tr("wp9.1248") : "" })} style={[st.day, on && st.dayOn]}>
            <AppText color={on ? dk(th, "#FFFFFF", "fg") : dk(th, "#6B7F79", "fg")} align="center" style={st.dayLabel}>{DAY_NAMES[i]}</AppText>
            <AppText weight="extrabold" color={on ? dk(th, "#FFFFFF", "fg") : dk(th, "#0F2A25", "fg")} align="center" style={st.dayNum}>{String(d.day)}</AppText>
          </Pressable>
        );
      })}
    </View>
    <FadeIn key={day}>
      <DataState loading={loading} error={error} empty={!!empty} emptyTitle={tr("wp9.1086")} emptyHint={tr("wp9.1087")} onRetry={onRetry}>
        <View style={st.head}>
          <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={st.secTitle}>{tr("wp9.1088", { p0: DAY_NAMES[day] })}</AppText></View>
          <AppText color={dk(th, "#6B7F79", "fg")} style={st.count}>{tr("wp9.1089", { p0: rows.length })}</AppText>
        </View>
        {rows.length ? (
          <View style={st.list}>
            {planDay(rows, now).map((it) =>
              it.kind === "lesson" ? (
                <LessonCard key={`l-${it.slot.sort}-${it.slot.subject}`} subject={it.slot.subject} teacher={it.slot.teacher} time={`${clock(it.slot.start)} - ${clock(it.slot.end)}`} state={it.state} />
              ) : (
                <View key={`b-${it.start}`} style={st.breakRow} accessible accessibilityLabel={tr("wp9.1090", { p0: it.minutes })}>
                  <View style={st.line} />
                  <View style={st.breakPill}>
                    <AppText weight="bold" color={dk(th, "#8A5A00", "fg")} style={st.breakText}>{tr("wp9.1091", { p0: clock(it.start), p1: clock(it.end) })}</AppText>
                    <Clock size={16} color={dk(th, "#8A5A00", "fg")} />
                  </View>
                  <View style={st.line} />
                </View>
              ),
            )}
          </View>
        ) : (
          <DataState empty emptyTitle={tr("wp9.1092")} />
        )}
      </DataState>
    </FadeIn>
  </>
); };

const mk_st = (th: Theme) => StyleSheet.create({
  days: { flexDirection: "row", gap: 8 },
  day: { flex: 1, backgroundColor: dk(th, "#FFFFFF", "bg"), borderRadius: 22, minHeight: 74, alignItems: "center", justifyContent: "center", gap: 2, shadowColor: dk(th, "#0F5145", "line"), shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  dayOn: { backgroundColor: dk(th, "#0F5145", "bg"), shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  dayLabel: { fontSize: 11.5, lineHeight: 17 },
  dayNum: { fontSize: 22, lineHeight: 30 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10, marginBottom: 12 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: dk(th, "#176B5D", "bg") },
  secTitle: { fontSize: 17, lineHeight: 24 },
  count: { fontSize: 12, lineHeight: 18 },
  list: { gap: 10 },
  breakRow: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 2 },
  line: { flex: 1, height: 1, backgroundColor: dk(th, "#D7E6DF", "bg") },
  breakPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: dk(th, "#FBEFC4", "bg"), borderRadius: 16, height: 30, paddingHorizontal: 10 },
  breakText: { fontSize: 11, lineHeight: 16 },
});
const use_st = (th: Theme) => useMemo(() => mk_st(th), [th]);
