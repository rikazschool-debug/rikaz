import { useTheme, type Theme } from "../../theme/ThemeProvider";
import React, { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Award, ClipboardCheck, ClipboardList, Clock } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { FadeIn } from "../../components/FadeIn";
import { SScreen } from "../../components/student/SKit";
import { ServiceTile } from "../../components/student/ServiceTile";
import { LessonCard } from "../../components/student/LessonCard";
import { useAuth } from "../../hooks/useAuth";
import { fetchHomework, fetchOverview } from "../../api/student";
import { hm, lessonsOn, riyadhWeekday, type Slot } from "../../lib/studentData";
import { currentOrNext, planDay, riyadhMinutes, toMinutes, upcomingWork } from "../../lib/studentDay";
import { subjectStyle } from "../../lib/subjectStyle";
import { useStudentQuery } from "./useStudentData";
import { fmtDate, t, teacherLabel, useLang, useT } from "../../i18n";
import { ChevronNext } from "../../i18n/rtl";

const mer = (v: string | null) => t(Number.parseInt(v ?? "0", 10) < 12 ? "home.am" : "home.pm");
export type StudentTab = "account" | "comm" | "home" | "schedule" | "more";
/** شاشات بيانات الطالب داخل التطبيق. */
export type StudentSub = "homework" | "results" | "attendance" | "classrooms" | "pickup" | "events" | "activities" | "notifications";

function todayLabel(): string {
  try {
    return fmtDate(new Date(), { weekday: "long", day: "numeric", month: "long" });
  } catch {
    return "";
  }
}
const clock = (t: string | null | undefined) => (t ? hm(t).replace(/^0/, "") : "");

export const StudentHome: React.FC<{ onTab: (t: StudentTab) => void; onOpen: (s: StudentSub) => void }> = ({ onTab, onOpen }) => {
  const { active } = useAuth();
  const ov = useStudentQuery((_, id) => fetchOverview(id));
  const hw = useStudentQuery((_, id) => fetchHomework(id));
  const weekday = riyadhWeekday(new Date());
  const today = useMemo(() => lessonsOn(ov.data?.timetable ?? [], weekday), [ov.data, weekday]);
  const homeworkCount = upcomingWork(hw.data ?? [], Date.now()).filter((r) => (r.kind ?? "homework") === "homework").length;
  return <StudentHomeView today={today} nowMin={riyadhMinutes()} loading={ov.loading} error={ov.error} homeworkCount={homeworkCount} schoolName={active?.schoolName} onTab={onTab} onOpen={onOpen} />;
};

/** عرض الصفحة الرئيسية للطالب (بيانات جاهزة)، ويُستعمل أيضًا للمعاينة. */
export const StudentHomeView: React.FC<{ today: Slot[]; nowMin: number; loading?: boolean; error?: boolean; homeworkCount: number; schoolName?: string; dateLabel?: string; onTab: (t: StudentTab) => void; onOpen: (s: StudentSub) => void }> = ({ today, nowMin, loading, error, homeworkCount, schoolName, dateLabel, onTab, onOpen }) => {
  const tr = useT();
  const lang = useLang();
  const t = useTheme(); const st = use_st(t);
  const ov = { loading: !!loading, error: !!error };
  const active = { schoolName };
  const cur = currentOrNext(today, nowMin);
  const items = useMemo(() => planDay(today, nowMin), [today, nowMin]);
  const allLessons = items.flatMap((i) => (i.kind === "lesson" ? [i] : []));
  const curIdx = cur ? allLessons.findIndex((l) => l.slot === cur.slot) : -1;
  const lessons = curIdx > 0 ? allLessons.slice(curIdx - 1) : allLessons;
  const a = cur ? toMinutes(cur.slot.start) : null;
  const b = cur ? toMinutes(cur.slot.end) : null;
  const live = !!cur?.live;
  const progress = live && a !== null && b !== null && b > a ? Math.min(1, Math.max(0, (nowMin - a) / (b - a))) : 0;
  const left = live && b !== null ? b - nowMin : null;
  const idx = cur ? today.findIndex((s) => s === cur.slot) : -1;
  const next = idx >= 0 ? today[idx + 1] : undefined;
  const heroSty = subjectStyle(cur?.slot.subject ?? "");
  const HeroIcon = heroSty.icon;
  const NextIcon = subjectStyle(next?.subject ?? "").icon;

  return (
    <SScreen>
      <FadeIn>
        <LinearGradient colors={["#247A6A", "#1E6355", "#1A564A"]} start={{ x: 0, y: 0 }} end={{ x: 0.25, y: 1 }} style={st.hero}>
          <View pointerEvents="none" style={st.circA} />
          <View pointerEvents="none" style={st.circB} />
          <View style={st.heroTop}>
            <View style={st.chipGlass}>
              <Clock size={15} color={t.x.fillText} />
              <AppText weight="bold" color={t.x.fillText} numberOfLines={1} style={st.chipText}>
                {cur ? `${tr(live ? "home.currentLesson" : "home.nextLesson")}${cur.slot.period ? ` · ${cur.slot.period}` : ""}` : today.length ? tr("home.dayDone") : tr("home.yourDay")}
              </AppText>
            </View>
            <AppText color="rgba(255,255,255,0.85)" numberOfLines={1} style={st.heroDate}>{dateLabel ?? todayLabel()}</AppText>
          </View>
          {ov.loading ? (
            <AppText weight="extrabold" color={t.x.fillText} style={st.heroTitle}>{tr("home.loadingDay")}</AppText>
          ) : cur ? (
            <>
              <View style={st.subjectRow}>
                <View style={st.subjectTile}><HeroIcon size={26} color={t.x.fillText} /></View>
                <View style={st.flex}>
                  <AppText weight="extrabold" color={t.x.fillText} numberOfLines={2} style={st.heroTitle}>{cur.slot.subject}</AppText>
                  {cur.slot.teacher ? <AppText color="rgba(255,255,255,0.8)" numberOfLines={1} style={st.heroSub}>{teacherLabel(cur.slot.teacher, lang)}</AppText> : null}
                </View>
              </View>
              <View style={st.timeRow}>
                <AppText weight="bold" color={t.x.fillText} style={st.timeText}>{`${clock(cur.slot.start)} - ${clock(cur.slot.end)} ${mer(cur.slot.end)}`}</AppText>
                {live && left !== null ? <AppText weight="bold" color="rgba(255,255,255,0.9)" style={st.timeText}>{tr("home.remaining", { n: left })}</AppText> : <AppText weight="bold" color="rgba(255,255,255,0.9)" style={st.timeText}>{tr("home.after", { n: Math.max(cur.startsIn, 1) })}</AppText>}
              </View>
              <View style={st.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
                <View style={[st.fill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
              {next ? (
                <View style={st.nextBox}>
                  <View style={st.nextTile}><NextIcon size={22} color={t.x.fillText} /></View>
                  <AppText weight="bold" color={t.x.fillText} numberOfLines={1} style={[st.flex, st.nextText]}>{tr("home.next", { subject: next.subject })}</AppText>
                  <AppText color="rgba(255,255,255,0.85)" style={st.nextTime}>{`${clock(next.start)} ${mer(next.start)}`}</AppText>
                </View>
              ) : null}
            </>
          ) : (
            <View style={st.subjectRow}>
              <View style={st.flex}>
                <AppText weight="extrabold" color={t.x.fillText} numberOfLines={2} style={st.heroTitle}>{today.length ? tr("home.well") : active?.schoolName || tr("home.yourSchool")}</AppText>
                <AppText color="rgba(255,255,255,0.8)" style={st.heroSub}>{today.length ? tr("home.reviewHw") : tr("home.noLessons")}</AppText>
              </View>
            </View>
          )}
          <Pressable onPress={() => onTab("schedule")} accessibilityRole="button" accessibilityLabel={tr("home.openSchedule")} style={StyleSheet.absoluteFill} />
        </LinearGradient>
      </FadeIn>

      <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color={t.x.title} style={st.secTitle}>{tr("home.quick")}</AppText></View>
      <View style={st.grid}>
        <ServiceTile icon={ClipboardList} label={tr("svc.homework")} hint={tr("svc.homeworkHint")} bg="#FFEBD3" fg="#C2570C" badge={homeworkCount} onPress={() => onOpen("homework")} />
        <ServiceTile icon={Award} label={tr("svc.results")} hint={tr("svc.resultsHint")} bg="#EDE4FA" fg="#6B2FD0" onPress={() => onOpen("results")} />
        <ServiceTile icon={ClipboardCheck} label={tr("svc.tests")} hint={tr("svc.testsHint")} bg="#DDF1EF" fg="#0F8B7A" onPress={() => onOpen("homework")} />
      </View>

      <View style={st.secHead}>
        <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color={t.x.title} style={st.secTitle}>{tr("home.todayLessons")}</AppText></View>
        <Pressable onPress={() => onTab("schedule")} accessibilityRole="button" accessibilityLabel={tr("home.fullSchedule")} style={st.fullLink}>
          <AppText weight="bold" color={t.x.link} style={st.fullText}>{tr("home.fullSchedule")}</AppText>
          <ChevronNext size={16} color={t.x.link} />
        </Pressable>
      </View>
      {lessons.length ? (
        <View style={st.list}>
          {lessons.map((l) => (
            <LessonCard key={`${l.slot.sort}-${l.slot.subject}`} subject={l.slot.subject} teacher={l.slot.teacher} time={`${clock(l.slot.start)} - ${clock(l.slot.end)}`} state={l.state} />
          ))}
        </View>
      ) : (
        <View style={st.empty}><AppText color={t.x.subtitle} align="center" style={st.fullText}>{ov.loading ? tr("common.loading") : ov.error ? tr("home.loadSchedFailed") : tr("home.noLessonsShort")}</AppText></View>
      )}
    </SScreen>
  );
};

const mk_st = (t: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  hero: { borderRadius: 26, padding: 16, gap: 8, overflow: "hidden", shadowColor: "#0F5145", shadowOpacity: 0.25, shadowRadius: 22, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
  circA: { position: "absolute", end: -70, top: -60, width: 230, height: 230, borderRadius: 115, backgroundColor: "rgba(255,255,255,0.07)" },
  circB: { position: "absolute", start: 20, bottom: -90, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,255,255,0.06)" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  chipGlass: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 16, paddingHorizontal: 11, height: 30, flexShrink: 1 },
  chipText: { fontSize: 11.5, lineHeight: 17 },
  heroDate: { fontSize: 11.5, lineHeight: 17, flexShrink: 1 },
  subjectRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  subjectTile: { width: 78, height: 78, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 28, lineHeight: 37 },
  heroSub: { fontSize: 12, lineHeight: 18 },
  timeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  timeText: { fontSize: 12, lineHeight: 18 },
  track: { height: 9, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.22)", overflow: "hidden" },
  fill: { height: 9, borderRadius: 5, backgroundColor: t.x.fillText },
  nextBox: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 20, paddingHorizontal: 12, height: 52 },
  nextTile: { width: 42, height: 42, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  nextText: { fontSize: 13, lineHeight: 19 },
  nextTime: { fontSize: 12, lineHeight: 18 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  secHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: "#176B5D" },
  secTitle: { fontSize: 17, lineHeight: 24 },
  fullLink: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 44 },
  fullText: { fontSize: 12, lineHeight: 18 },
  grid: { flexDirection: "row", gap: 10 },
  list: { gap: 10 },
  empty: { backgroundColor: t.s.surface, borderRadius: 26, padding: 24, borderWidth: 1, borderColor: t.x.hairlineSoft },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
