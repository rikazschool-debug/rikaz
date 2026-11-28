import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Clock } from "lucide-react-native";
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
      {onBack ? <BackHeader eyebrow={ov.data?.student.name ?? "الجدول"} title="الجدول الدراسي" onBack={onBack} /> : null}
      <ScheduleView week={week} day={day} today={today} onDay={setDay} rows={dayRows} now={now} loading={ov.loading} error={ov.error} empty={!rows.length} onRetry={ov.reload} />
    </SScreen>
  );
};

/** عرض الجدول (بيانات جاهزة)؛ يُستعمل أيضًا للمعاينة. */
export const ScheduleView: React.FC<{ week: { label: string; day: number }[]; day: number; today: number; onDay: (i: number) => void; rows: Slot[]; now: number | null; loading?: boolean; error?: boolean; empty?: boolean; onRetry?: () => void }> = ({ week, day, today, onDay, rows, now, loading, error, empty, onRetry }) => (
  <>
    <View style={st.days} accessibilityRole="tablist" accessibilityLabel="أيام الأسبوع">
      {week.map((d, i) => {
        const on = i === day;
        return (
          <Pressable key={d.label} onPress={() => onDay(i)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${DAY_NAMES[i]}${i === today ? "، اليوم" : ""}`} style={[st.day, on && st.dayOn]}>
            <AppText color={on ? "#FFFFFF" : "#6B7F79"} align="center" style={st.dayLabel}>{DAY_NAMES[i]}</AppText>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : "#0F2A25"} align="center" style={st.dayNum}>{String(d.day)}</AppText>
          </Pressable>
        );
      })}
    </View>
    <FadeIn key={day}>
      <DataState loading={loading} error={error} empty={!!empty} emptyTitle="لا يوجد جدول منشور لشعبتك بعد" emptyHint="يظهر الجدول بعد اعتماده ونشره من إدارة المدرسة." onRetry={onRetry}>
        <View style={st.head}>
          <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color="#0F2A25" style={st.secTitle}>{`جدول يوم ${DAY_NAMES[day]}`}</AppText></View>
          <AppText color="#6B7F79" style={st.count}>{`${rows.length} حصص`}</AppText>
        </View>
        {rows.length ? (
          <View style={st.list}>
            {planDay(rows, now).map((it) =>
              it.kind === "lesson" ? (
                <LessonCard key={`l-${it.slot.sort}-${it.slot.subject}`} subject={it.slot.subject} teacher={it.slot.teacher} time={`${clock(it.slot.start)} - ${clock(it.slot.end)}`} state={it.state} />
              ) : (
                <View key={`b-${it.start}`} style={st.breakRow} accessible accessibilityLabel={`فسحة ${it.minutes} دقيقة`}>
                  <View style={st.line} />
                  <View style={st.breakPill}>
                    <AppText weight="bold" color="#8A5A00" style={st.breakText}>{`فسحة · ${clock(it.start)} - ${clock(it.end)}`}</AppText>
                    <Clock size={16} color="#8A5A00" />
                  </View>
                  <View style={st.line} />
                </View>
              ),
            )}
          </View>
        ) : (
          <DataState empty emptyTitle="لا توجد حصص في هذا اليوم" />
        )}
      </DataState>
    </FadeIn>
  </>
);

const st = StyleSheet.create({
  days: { flexDirection: "row", gap: 8 },
  day: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 22, minHeight: 74, alignItems: "center", justifyContent: "center", gap: 2, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  dayOn: { backgroundColor: "#0F5145", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  dayLabel: { fontSize: 11.5, lineHeight: 17 },
  dayNum: { fontSize: 22, lineHeight: 30 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10, marginBottom: 12 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: "#176B5D" },
  secTitle: { fontSize: 17, lineHeight: 24 },
  count: { fontSize: 12, lineHeight: 18 },
  list: { gap: 10 },
  breakRow: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 2 },
  line: { flex: 1, height: 1, backgroundColor: "#D7E6DF" },
  breakPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#FBEFC4", borderRadius: 16, height: 32, paddingHorizontal: 14 },
  breakText: { fontSize: 12, lineHeight: 18 },
});
