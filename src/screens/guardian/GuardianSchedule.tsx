import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { BookOpen, Calculator, Check, Coffee, FlaskConical, Globe, MapPin, Star, type LucideIcon } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SScreen } from "../../components/student/SKit";
import { fetchOverview, type FamilyChild } from "../../api/student";
import { schoolWeek } from "../../lib/mask";
import { hm, lessonsOn, riyadhWeekday, type Slot } from "../../lib/studentData";
import { planDay, riyadhMinutes, type DayItem } from "../../lib/studentDay";
import { StudentScope, useStudentQuery } from "../student/useStudentData";
import { t as tt } from "../../i18n";

import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
import { dayName } from "../../i18n/wp7.dates";
const clock = (t: string | null | undefined) => (t ? hm(t).replace(/^0/, "") : "");

/** أيقونة ولون المادة في جدول ولي الأمر كما في التصميم. */
/** أيقونة ولون المادة في جدول ولي الأمر كما في التصميم. */
function gSubject(name: string, th: Theme): { icon: LucideIcon; bg: string; fg: string } {
  const n = name || "";
  if (/رياض|math/i.test(n)) return { icon: Calculator, bg: dk(th, "#EAF1FA", "bg"), fg: dk(th, "#7890DF", "fg") };
  if (/عرب/.test(n)) return { icon: BookOpen, bg: dk(th, "#E9F4EF", "bg"), fg: dk(th, "#659088", "fg") };
  if (/علوم|فيزياء|كيمياء|أحياء|احياء/.test(n)) return { icon: FlaskConical, bg: dk(th, "#DFF0EE", "bg"), fg: dk(th, "#16706A", "fg") };
  if (/إنجليز|انجليز|english/i.test(n)) return { icon: Globe, bg: dk(th, "#EEE8FB", "bg"), fg: dk(th, "#6A3DD0", "fg") };
  if (/إسلام|اسلام|دين|قرآن|قران/.test(n)) return { icon: Star, bg: dk(th, "#FCEFDD", "bg"), fg: dk(th, "#C9640F", "fg") };
  if (/اجتماع|تاريخ|جغراف/.test(n)) return { icon: MapPin, bg: dk(th, "#FCE6E4", "bg"), fg: dk(th, "#C73A32", "fg") };
  if (/حاسب|رقمي|تقنية/.test(n)) return { icon: Calculator, bg: dk(th, "#EAF1FA", "bg"), fg: dk(th, "#7890DF", "fg") };
  return { icon: BookOpen, bg: dk(th, "#E9F4EF", "bg"), fg: (th.isDark ? th.x.link : "#0F5145") };
}

const first = (name: string | null) => (name ?? "").trim().split(/\s+/)[0] || tt("gSched.1");

/** تبويب «الجدول» لولي الأمر: اختيار الابن ثم جدول يومه كما في التصميم. */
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
}> = ({ kids, selected, onSelect, week, day, today, onDay, items, loading, error, empty, onRetry }) => { const th = useTheme(); const st = React.useMemo(() => mk_st(th), [th]); return (
  <SScreen>
    {kids.length > 1 ? (
      <View style={st.kids} accessibilityRole="tablist" accessibilityLabel={tt("gSched.2")}>
        {kids.map((k) => {
          const on = k.student_id === selected;
          const name = first(k.student);
          return (
            <Pressable key={k.student_id} onPress={() => onSelect(k.student_id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={k.student ?? ""} style={[st.kid, on && st.kidOn]}>
              <View style={[st.kidAvatar, on && st.kidAvatarOn]}><AppText weight="extrabold" color={on ? dk(th, "#FFFFFF", "fg") : (th.isDark ? th.x.link : "#0F5145")} style={st.kidInitial}>{name.charAt(0)}</AppText></View>
              <AppText weight="bold" color={on ? dk(th, "#FFFFFF", "fg") : (th.isDark ? th.x.title : "#0F2A25")} style={st.kidName}>{name}</AppText>
            </Pressable>
          );
        })}
      </View>
    ) : null}
    <View style={st.days} accessibilityRole="tablist" accessibilityLabel={tt("gSched.3")}>
      {week.map((d, i) => {
        const on = i === day;
        return (
          <Pressable key={d.label} onPress={() => onDay(i)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${dayName(i)}${i === today ? tt("gSched.4") : ""}`} style={[st.dayCard, on && st.dayOn]}>
            <AppText weight={on ? "bold" : "medium"} color={on ? dk(th, "#FFFFFF", "fg") : dk(th, "#304D47", "fg")} align="center" style={st.dayLabel}>{dayName(i)}</AppText>
            <AppText weight="extrabold" color={on ? dk(th, "#FFFFFF", "fg") : (th.isDark ? th.x.title : "#0F2A25")} align="center" style={st.dayNum}>{String(d.day)}</AppText>
          </Pressable>
        );
      })}
    </View>
    <View style={st.secRow}>
      <View style={st.secBar} />
      <AppText weight="extrabold" color={(th.isDark ? th.x.title : "#0F2A25")} style={st.secTitle}>{tt("gSched.5")}</AppText>
    </View>
    <DataState loading={loading} error={error} empty={!!empty} emptyTitle={tt("gSched.6")} emptyHint={tt("gSched.7")} onRetry={onRetry}>
      {items.length ? (
        <View style={st.list}>
          {items.map((it) =>
            it.kind === "lesson" ? (
              <GLessonCard key={`l-${it.slot.sort}-${it.slot.subject}`} slot={it.slot} state={it.state} />
            ) : (
              <View key={`b-${it.start}`} style={st.breakRow} accessible accessibilityLabel={tt("gSched.8", { minutes: it.minutes })}>
                <View style={st.line} />
                <Coffee size={16} color={dk(th, "#6B7C76", "fg")} />
                <AppText weight="bold" color={dk(th, "#6B7C76", "fg")} style={st.breakText}>{tt("gSched.9", { v0: clock(it.start), v1: clock(it.end) })}</AppText>
                <View style={st.line} />
              </View>
            ),
          )}
        </View>
      ) : (
        <DataState empty emptyTitle={tt("gSched.10")} />
      )}
    </DataState>
  </SScreen>
); };

const GLessonCard: React.FC<{ slot: Slot; state: "done" | "now" | "next" | "none" }> = ({ slot, state }) => { const th = useTheme(); const st = React.useMemo(() => mk_st(th), [th]); 
  const g = gSubject(slot.subject, th);
  const Icon = g.icon;
  const done = state === "done";
  const now = state === "now";
  const sub = [slot.teacher, slot.room].filter(Boolean).join(" · ");
  return (
    <View style={[st.card, now && st.cardNow]} accessibilityLabel={tt("gSched.14", { subject: slot.subject, v1: sub ? tt("gSched.11", { sub }) : "", v2: clock(slot.start), v3: clock(slot.end), v4: done ? tt("gSched.12") : now ? tt("gSched.13") : "" })}>
      <View style={st.times}>
        <AppText weight="bold" color={dk(th, "#3F5A52", "fg")} style={st.timeStart}>{clock(slot.start)}</AppText>
        <AppText color={dk(th, "#8AA198", "fg")} style={st.timeEnd}>{clock(slot.end)}</AppText>
      </View>
      <View style={st.divider} />
      <View style={[st.well, { backgroundColor: g.bg }]}><Icon size={22} color={g.fg} strokeWidth={2} /></View>
      <View style={st.body}>
        <AppText weight="extrabold" color={dk(th, "#0E2F29", "fg")} numberOfLines={1} style={st.name}>{slot.subject}</AppText>
        {sub ? <AppText color={(th.isDark ? th.x.subtitle : "#6B7F79")} numberOfLines={1} style={st.sub}>{sub}</AppText> : null}
      </View>
      {done ? <Check size={22} color={dk(th, "#65C1A6", "fg")} strokeWidth={3} /> : null}
      {now ? <View style={st.nowPill}><AppText weight="bold" color={(th.isDark ? th.x.link : "#0F5145")} style={st.nowText}>{tt("gSched.15")}</AppText></View> : null}
    </View>
  );
};

const mk_st = (th: Theme) => {   return StyleSheet.create({
  kids: { flexDirection: "row", gap: 12 },
  kid: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 26, paddingVertical: 8, paddingHorizontal: 9, paddingEnd: 18, shadowColor: (th.isDark ? th.x.link : "#0F5145"), shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  kidOn: { backgroundColor: dk(th, "#0F5145", "bg"), shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  kidAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: dk(th, "#E4F2EC", "bg"), alignItems: "center", justifyContent: "center" },
  kidAvatarOn: { backgroundColor: dk(th, "#3F736A", "bg") },
  kidInitial: { fontSize: 14, lineHeight: 20 },
  kidName: { fontSize: 17, lineHeight: 24 },
  days: { flexDirection: "row", gap: 8 },
  dayCard: { flex: 1, backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 20, minHeight: 69, alignItems: "center", justifyContent: "center", gap: 2, shadowColor: (th.isDark ? th.x.link : "#0F5145"), shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  dayOn: { backgroundColor: dk(th, "#0F5145", "bg"), marginVertical: -7, shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  dayLabel: { fontSize: 11.5, lineHeight: 17 },
  dayNum: { fontSize: 20, lineHeight: 28 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, marginBottom: 6 },
  secBar: { width: 4, height: 22, borderRadius: 3, backgroundColor: dk(th, "#176B5D", "bg") },
  secTitle: { fontSize: 18, lineHeight: 26 },
  list: { gap: 12 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 24, borderWidth: 1, borderColor: dk(th, "#EDF4F0", "line"), paddingVertical: 13, paddingHorizontal: 14, minHeight: 76, shadowColor: (th.isDark ? th.x.link : "#0F5145"), shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  cardNow: { borderWidth: 2, borderColor: dk(th, "#0E5044", "line") },
  times: { alignItems: "flex-start", gap: 2, minWidth: 44 },
  timeStart: { fontSize: 15, lineHeight: 21 },
  timeEnd: { fontSize: 13, lineHeight: 19 },
  divider: { width: 1, alignSelf: "stretch", marginVertical: 6, backgroundColor: dk(th, "#E8F1ED", "bg") },
  well: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, alignItems: "flex-start", gap: 2 },
  name: { fontSize: 15, lineHeight: 22 },
  sub: { fontSize: 12, lineHeight: 18 },
  nowPill: { backgroundColor: dk(th, "#E3F1EB", "bg"), borderRadius: 14, height: 28, paddingHorizontal: 12, alignItems: "center", justifyContent: "center" },
  nowText: { fontSize: 12, lineHeight: 18 },
  breakRow: { flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 6 },
  line: { flex: 1, height: 1, backgroundColor: dk(th, "#DDEAE3", "bg") },
  breakText: { fontSize: 12, lineHeight: 18 },
}); };
