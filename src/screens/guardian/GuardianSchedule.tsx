import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { BookOpen, Calculator, Check, Coffee, FlaskConical, Globe, MapPin, Star, type LucideIcon } from "lucide-react-native";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SScreen } from "../../components/student/SKit";
import { fetchOverview, type FamilyChild } from "../../api/student";
import { schoolWeek } from "../../lib/mask";
import { DAY_NAMES, hm, lessonsOn, riyadhWeekday, type Slot } from "../../lib/studentData";
import { planDay, riyadhMinutes, type DayItem } from "../../lib/studentDay";
import { StudentScope, useStudentQuery } from "../student/useStudentData";

const clock = (t: string | null | undefined) => (t ? hm(t).replace(/^0/, "") : "");

/** أيقونة ولون المادة في جدول ولي الأمر كما في التصميم. */
function gSubject(name: string): { icon: LucideIcon; bg: string; fg: string } {
  const n = name || "";
  if (/رياض|math/i.test(n)) return { icon: Calculator, bg: "#EAF1FA", fg: "#7890DF" };
  if (/عرب/.test(n)) return { icon: BookOpen, bg: "#E9F4EF", fg: "#659088" };
  if (/علوم|فيزياء|كيمياء|أحياء|احياء/.test(n)) return { icon: FlaskConical, bg: "#DFF0EE", fg: "#16706A" };
  if (/إنجليز|انجليز|english/i.test(n)) return { icon: Globe, bg: "#EEE8FB", fg: "#6A3DD0" };
  if (/إسلام|اسلام|دين|قرآن|قران/.test(n)) return { icon: Star, bg: "#FCEFDD", fg: "#C9640F" };
  if (/اجتماع|تاريخ|جغراف/.test(n)) return { icon: MapPin, bg: "#FCE6E4", fg: "#C73A32" };
  if (/حاسب|رقمي|تقنية/.test(n)) return { icon: Calculator, bg: "#EAF1FA", fg: "#7890DF" };
  return { icon: BookOpen, bg: "#E9F4EF", fg: "#0F5145" };
}

const first = (name: string | null) => (name ?? "").trim().split(/\s+/)[0] || "؟";

/** تبويب «الجدول» لولي الأمر: اختيار الابن ثم جدول يومه كما في التصميم. */
export const GuardianSchedule: React.FC<{ kids: FamilyChild[]; child: FamilyChild; onSelect: (id: string) => void }> = ({ kids, child, onSelect }) => (
  <StudentScope key={child.student_id} studentId={child.student_id} schoolId={child.school_id}>
    <GuardianScheduleBody kids={kids} child={child} onSelect={onSelect} />
  </StudentScope>
);

const GuardianScheduleBody: React.FC<{ kids: FamilyChild[]; child: FamilyChild; onSelect: (id: string) => void }> = ({ kids, child, onSelect }) => {
  const week = useMemo(() => schoolWeek(new Date()), []);
  const today = riyadhWeekday(new Date());
  const [day, setDay] = useState(today <= 4 ? today : 0);
  const ov = useStudentQuery((_, id) => fetchOverview(id));
  const rows = ov.data?.timetable ?? [];
  const now = day === today ? riyadhMinutes() : null;
  const dayRows = lessonsOn(rows, day);
  return (
    <GuardianScheduleView
      kids={kids}
      selected={child.student_id}
      onSelect={onSelect}
      week={week}
      day={day}
      today={today}
      onDay={setDay}
      items={planDay(dayRows, now)}
      loading={ov.loading}
      error={ov.error}
      empty={!rows.length}
      onRetry={ov.reload}
    />
  );
};

/** عرض جدول ولي الأمر (بيانات جاهزة)؛ يُستعمل أيضًا لمعاينة التصميم. */
export const GuardianScheduleView: React.FC<{
  kids: { student_id: string; student: string | null }[];
  selected: string;
  onSelect: (id: string) => void;
  week: { label: string; day: number }[];
  day: number;
  today: number;
  onDay: (i: number) => void;
  items: DayItem[];
  loading?: boolean;
  error?: boolean;
  empty?: boolean;
  onRetry?: () => void;
}> = ({ kids, selected, onSelect, week, day, today, onDay, items, loading, error, empty, onRetry }) => (
  <SScreen>
    {kids.length > 1 ? (
      <View style={st.kids} accessibilityRole="tablist" accessibilityLabel="الأبناء">
        {kids.map((k) => {
          const on = k.student_id === selected;
          const name = first(k.student);
          return (
            <Pressable key={k.student_id} onPress={() => onSelect(k.student_id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={k.student ?? ""} style={[st.kid, on && st.kidOn]}>
              <View style={[st.kidAvatar, on && st.kidAvatarOn]}><AppText weight="extrabold" color={on ? "#FFFFFF" : "#0F5145"} style={st.kidInitial}>{name.charAt(0)}</AppText></View>
              <AppText weight="bold" color={on ? "#FFFFFF" : "#0F2A25"} style={st.kidName}>{name}</AppText>
            </Pressable>
          );
        })}
      </View>
    ) : null}
    <View style={st.days} accessibilityRole="tablist" accessibilityLabel="أيام الأسبوع">
      {week.map((d, i) => {
        const on = i === day;
        return (
          <Pressable key={d.label} onPress={() => onDay(i)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${DAY_NAMES[i]}${i === today ? "، اليوم" : ""}`} style={[st.dayCard, on && st.dayOn]}>
            <AppText weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : "#304D47"} align="center" style={st.dayLabel}>{DAY_NAMES[i]}</AppText>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : "#0F2A25"} align="center" style={st.dayNum}>{String(d.day)}</AppText>
          </Pressable>
        );
      })}
    </View>
    <View style={st.secRow}>
      <View style={st.secBar} />
      <AppText weight="extrabold" color="#0F2A25" style={st.secTitle}>حصص اليوم</AppText>
    </View>
    <DataState loading={loading} error={error} empty={!!empty} emptyTitle="لا يوجد جدول منشور بعد" emptyHint="يظهر الجدول بعد اعتماده ونشره من إدارة المدرسة." onRetry={onRetry}>
      {items.length ? (
        <View style={st.list}>
          {items.map((it) =>
            it.kind === "lesson" ? (
              <GLessonCard key={`l-${it.slot.sort}-${it.slot.subject}`} slot={it.slot} state={it.state} />
            ) : (
              <View key={`b-${it.start}`} style={st.breakRow} accessible accessibilityLabel={`فسحة ${it.minutes} دقيقة`}>
                <View style={st.line} />
                <Coffee size={16} color="#6B7C76" />
                <AppText weight="bold" color="#6B7C76" style={st.breakText}>{`فسحة · ${clock(it.start)} - ${clock(it.end)}`}</AppText>
                <View style={st.line} />
              </View>
            ),
          )}
        </View>
      ) : (
        <DataState empty emptyTitle="لا توجد حصص في هذا اليوم" />
      )}
    </DataState>
  </SScreen>
);

const GLessonCard: React.FC<{ slot: Slot; state: "done" | "now" | "next" | "none" }> = ({ slot, state }) => {
  const g = gSubject(slot.subject);
  const Icon = g.icon;
  const done = state === "done";
  const now = state === "now";
  const sub = [slot.teacher, slot.room].filter(Boolean).join(" · ");
  return (
    <View style={[st.card, now && st.cardNow]} accessibilityLabel={`${slot.subject}${sub ? `، ${sub}` : ""}، ${clock(slot.start)} - ${clock(slot.end)}${done ? "، انتهت" : now ? "، الآن" : ""}`}>
      <View style={st.times}>
        <AppText weight="bold" color="#3F5A52" style={st.timeStart}>{clock(slot.start)}</AppText>
        <AppText color="#8AA198" style={st.timeEnd}>{clock(slot.end)}</AppText>
      </View>
      <View style={st.divider} />
      <View style={[st.well, { backgroundColor: g.bg }]}><Icon size={22} color={g.fg} strokeWidth={2} /></View>
      <View style={st.body}>
        <AppText weight="extrabold" color="#0E2F29" numberOfLines={1} style={st.name}>{slot.subject}</AppText>
        {sub ? <AppText color="#6B7F79" numberOfLines={1} style={st.sub}>{sub}</AppText> : null}
      </View>
      {done ? <Check size={22} color="#65C1A6" strokeWidth={3} /> : null}
      {now ? <View style={st.nowPill}><AppText weight="bold" color="#0F5145" style={st.nowText}>الآن</AppText></View> : null}
    </View>
  );
};

const st = StyleSheet.create({
  kids: { flexDirection: "row", gap: 12 },
  kid: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FFFFFF", borderRadius: 24, paddingVertical: 7, paddingHorizontal: 8, paddingEnd: 18, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  kidOn: { backgroundColor: "#0F5145", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  kidAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#E4F2EC", alignItems: "center", justifyContent: "center" },
  kidAvatarOn: { backgroundColor: "#3F736A" },
  kidInitial: { fontSize: 14, lineHeight: 20 },
  kidName: { fontSize: 16, lineHeight: 23 },
  days: { flexDirection: "row", gap: 8 },
  dayCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 20, minHeight: 69, alignItems: "center", justifyContent: "center", gap: 2, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  dayOn: { backgroundColor: "#0F5145", marginVertical: -7, shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  dayLabel: { fontSize: 11.5, lineHeight: 17 },
  dayNum: { fontSize: 20, lineHeight: 28 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, marginBottom: 6 },
  secBar: { width: 4, height: 22, borderRadius: 3, backgroundColor: "#176B5D" },
  secTitle: { fontSize: 18, lineHeight: 26 },
  list: { gap: 12 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFFFFF", borderRadius: 24, borderWidth: 1, borderColor: "#EDF4F0", paddingVertical: 13, paddingHorizontal: 14, minHeight: 76, shadowColor: "#0F5145", shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  cardNow: { borderWidth: 2, borderColor: "#0E5044" },
  times: { alignItems: "flex-start", gap: 2, minWidth: 44 },
  timeStart: { fontSize: 15, lineHeight: 21 },
  timeEnd: { fontSize: 13, lineHeight: 19 },
  divider: { width: 1, alignSelf: "stretch", marginVertical: 6, backgroundColor: "#E8F1ED" },
  well: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, alignItems: "flex-start", gap: 2 },
  name: { fontSize: 15, lineHeight: 22 },
  sub: { fontSize: 12, lineHeight: 18 },
  nowPill: { backgroundColor: "#E3F1EB", borderRadius: 14, height: 28, paddingHorizontal: 12, alignItems: "center", justifyContent: "center" },
  nowText: { fontSize: 12, lineHeight: 18 },
  breakRow: { flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 6 },
  line: { flex: 1, height: 1, backgroundColor: "#DDEAE3" },
  breakText: { fontSize: 12, lineHeight: 18 },
});
