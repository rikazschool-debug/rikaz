import { ChevronNext, ChevronPrev } from "../../i18n/rtl";
import React, { useEffect, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { BookOpen, CalendarDays, CalendarPlus, ChevronLeft, ClipboardCheck, Clock3, Coffee, GraduationCap, Megaphone, UserCheck } from "../../lib/icons";
import { AppText, Button } from "../../components/ui";
import { AvatarIcon } from "../../components/Avatar";
import { DataState } from "../../components/StudentKit";
import { SBadge, SCard, SScreen, SSection, SWell } from "../../components/student/SKit";
import { TProgress, TTile, useTStyles, useCompact } from "../../components/teacher/TKit";
import { fetchMyDuties, fetchMyLessons, type Lesson } from "../../api/teacher";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { hm, riyadhToday, schoolDate } from "../../lib/studentData";
import { riyadhMinutes } from "../../lib/studentDay";
import { LESSON_STATUS } from "../../lib/teacherData";
import { lessonProgress, timeState, upcoming, withBreaks } from "../../lib/teacherDay";
import { T, TR } from "../../theme/teacher";
import { SPACING } from "../../theme/tokens";
import { QUICK, SEC, type Sec } from "./teacherMenu";
import { t as tr, getLang, fmtDate, localeOf } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

const TONES: Partial<Record<Sec, "mint" | "amber" | "blue" | "violet" | "danger">> = { classrooms: "mint", lessons: "mint", homework: "amber", duties: "blue", meetings: "violet", tasks: "danger" };

const BTN_f = (th: Theme) => ({ primary: th.s.primary, primaryPressed: th.s.primaryPressed, primaryForeground: th.s.onPrimary });
const range = (l: Lesson) => [hm(l.start), hm(l.end ?? null)].filter(Boolean).join(" – ");
const title = (l: Lesson) => (l.kind === "daily" ? tr("wp10.TeacherHome.1") : l.subject);

/** «الحصص»: حصص اليوم كما تعيدها la_my_lessons، والتقدم = الحصص المعتمد تحضيرها؛ لا أرقام مصطنعة. */
export function TeacherHome({ name, revision, onLesson, onSec, onAll, onSchedule }: { name: string; revision: number; onLesson: (l: Lesson) => void; onSec: (k: Sec) => void; onAll: () => void; onSchedule: () => void }) {
  const tStyles = useTStyles(); const th = useTheme(); const st = use_st(th);
  const { active } = useAuth();
  const today = riyadhToday();
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 60000); return () => clearInterval(t); }, []);
  const now = riyadhMinutes(new Date(clock));
  const q = useLoad(() => fetchMyLessons(today), [today, revision]);
  const d = useLoad(() => (active?.schoolId ? fetchMyDuties(active.schoolId, today, today) : Promise.resolve([])), [active?.schoolId, today]);
  const lessons = q.data ?? [];
  const prog = lessonProgress(lessons);
  const next = upcoming(lessons, now);
  const duty = (d.data ?? []).find((x) => x.status !== "cancelled");
  const compact = useCompact();
  const wk = new Date(`${today}T12:00:00+03:00`).toLocaleDateString(localeOf(undefined, true), { weekday: "long", timeZone: "Asia/Riyadh" });
  const chip = new Date(`${today}T12:00:00+03:00`).toLocaleDateString(localeOf(undefined, true), { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Riyadh" }).replace(" ", getLang() === "ar" ? "، " : " ");
  const first = name.split(/\s+/)[0] ?? name;

  return (
    <SScreen refresh={<RefreshControl refreshing={q.loading} onRefresh={() => { q.reload(); d.reload(); }} tintColor={th.s.primary} />}>
      <View style={tStyles.heroLight}>
        <View pointerEvents="none" style={tStyles.heroCircleA} /><View pointerEvents="none" style={tStyles.heroCircleB} />
        <View style={st.dateRow}><SBadge label={`${wk} ${(getLang() === "ar" ? schoolDate(today) : fmtDate(today + "T12:00:00+03:00", { day: "numeric", month: "short", year: "numeric", calendar: "gregory" }))}`} icon={CalendarDays} tone="primary" /></View>
        <View style={tStyles.row}>
          <View style={tStyles.flex}>
            <AppText variant="title" weight="bold" color={th.s.ink}>{tr("wp10.TeacherHome.2", { p0: first })}</AppText>
            <AppText variant="caption" color={th.s.text2} numberOfLines={1}>{tr("wp10.TeacherHome.3")}</AppText>
          </View>
          <View style={st.heroIcon}><AvatarIcon size={64} radius={24} icon={GraduationCap} iconSize={28} color={th.s.onPrimary} /></View>
        </View>
        <View style={tStyles.heroDivider} />
        <View style={[tStyles.row, tStyles.between, st.progRow]}>
          <View style={[tStyles.row, st.shrink]}><ClipboardCheck size={18} color={th.isDark ? th.x.link : th.s.primary} /><AppText variant="label" weight="bold" color={th.isDark ? th.x.link : th.s.primary} numberOfLines={1}>{tr("wp10.TeacherHome.4")}</AppText></View>
          <AppText variant="caption" color={th.s.text2}>{q.loading ? "…" : <><AppText variant="label" weight="bold" color={th.s.ink}>{prog.done}</AppText>{tr("wp10.TeacherHome.5")}<AppText variant="label" weight="bold" color={th.s.ink}>{prog.total}</AppText>{tr("wp10.TeacherHome.6")}</>}</AppText>
        </View>
        <TProgress ratio={prog.ratio} label={tr("wp10.TeacherHome.7")} />
      </View>

      {duty ? (
        <Pressable onPress={() => onSec("duties")} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherHome.8", { p0: duty.post })} style={({ pressed }) => [st.duty, pressed && { opacity: 0.85 }]}>
          <View style={st.dutyIcon}><Megaphone size={20} color={th.s.onPrimary} /></View>
          <View style={tStyles.flex}>
            <AppText variant="bodyStrong" weight="bold" color={th.s.ink}>{tr("wp10.TeacherHome.9", { p0: duty.post })}</AppText>
            <AppText variant="caption" color={th.s.amberText}>{[hm(duty.start_time), hm(duty.end_time)].filter(Boolean).join(" – ") || tr("wp10.TeacherHome.10")}</AppText>
          </View>
          <ChevronNext size={20} color={th.s.amberText} />
        </Pressable>
      ) : null}

      {next ? (
        <>
          <SSection title={next.live ? tr("wp10.TeacherHome.11") : tr("wp10.TeacherHome.12")} end={!next.live && next.startsIn <= 60 ? <AppText variant="caption" weight="semibold" color={th.s.secondary}>{tr("wp10.TeacherHome.13", { p0: next.startsIn })}</AppText> : undefined} />
          <SCard style={st.next}>
            <View style={tStyles.row}>
              <View style={tStyles.flex}>
                <SBadge label={range(next.item)} icon={Clock3} tone="muted" />
                <AppText variant="headline" weight="bold" color={th.s.ink} style={st.gapTop}>{title(next.item)}</AppText>
                <AppText variant="caption" color={th.s.text2}>{`${next.item.section}${next.item.substitute ? tr("wp10.TeacherHome.14") : ""}`}</AppText>
              </View>
              <SWell icon={GraduationCap} round size={56} />
            </View>
            <Button title={tr("wp10.TeacherHome.15")} icon={UserCheck} colors={BTN_f(th)} onPress={() => onLesson(next.item)} />
          </SCard>
        </>
      ) : null}

      <SSection title={tr("wp10.TeacherHome.16")} end={<Pressable onPress={onAll} accessibilityRole="button" hitSlop={8}><AppText variant="caption" weight="semibold" color={th.s.secondary}>{tr("wp10.TeacherHome.17")}</AppText></Pressable>} />
      <View style={tStyles.grid}>{QUICK.map((k) => <TTile key={k} compact icon={SEC[k].icon} tone={TONES[k]} title={SEC[k].label} hint={SEC[k].hint} onPress={() => onSec(k)} />)}</View>

      <SSection title={lessons.length ? tr("wp10.TeacherHome.18", { p0: lessons.length }) : tr("wp10.TeacherHome.19")} end={<Pressable onPress={onSchedule} accessibilityRole="button" hitSlop={8} style={st.chip}><AppText variant="caption" weight="semibold" color={th.s.text2}>{chip}</AppText></Pressable>} />
      {!q.loading && !q.error && !lessons.length ? (
        <Pressable onPress={onSchedule} accessibilityRole="button" style={st.empty}>
          <SWell icon={CalendarPlus} round size={64} />
          <View style={tStyles.flex}>
            <AppText variant="headline" weight="bold" color={th.s.ink}>{tr("wp10.TeacherHome.20")}</AppText>
            <AppText variant="caption" color={th.s.text2}>{tr("wp10.TeacherHome.21")}</AppText>
          </View>
        </Pressable>
      ) : null}
      <DataState loading={q.loading && !q.data} error={q.error} empty={false} onRetry={q.reload}>
        <View style={st.list}>
          {withBreaks(lessons).map((it) => it.kind === "break" ? (
            <View key={`b${it.start}`} style={st.break}><Coffee size={15} color={th.s.text2} /><AppText variant="caption" color={th.s.text2}>{tr("wp10.TeacherHome.22", { p0: hm(it.start), p1: hm(it.end) })}</AppText></View>
          ) : (() => {
            const l = it.item; const state = timeState(l, now); const live = state === "now";
            return (
              <SCard key={l.slot_id + (l.kind ?? "")} onPress={() => onLesson(l)} label={`${title(l)} ${l.section}`} style={[st.lesson, live && st.live]}>
                <View style={[st.period, live && st.periodLive]}>
                  <AppText variant="micro" color={live ? th.s.onPrimaryMuted : th.s.text2}>{tr("wp10.TeacherHome.23")}</AppText>
                  <AppText variant="headline" weight="bold" color={live ? th.s.onPrimary : th.s.primary}>{it.index + 1}</AppText>
                </View>
                <View style={tStyles.flex}>
                  <AppText variant="bodyStrong" weight="bold" color={th.s.ink} numberOfLines={2}>{`${title(l)} · ${l.section}`}</AppText>
                  <AppText variant="caption" color={th.s.text2} numberOfLines={2}>{[range(l), l.absent ? tr("wp10.TeacherHome.24", { p0: l.absent }) : "", l.late ? tr("wp10.TeacherHome.25", { p0: l.late }) : ""].filter(Boolean).join(" · ")}</AppText>
                </View>
                <SBadge label={live ? tr("wp10.TeacherHome.26") : LESSON_STATUS[l.status ?? "none"] ?? tr("wp10.TeacherHome.27")} tone={live ? "mint" : l.status === "approved" ? "mint" : l.status === "draft" ? "amber" : "muted"} />
              </SCard>
            );
          })())}
        </View>
      </DataState>
    </SScreen>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  chip: { backgroundColor: th.s.surface, borderWidth: 1, borderColor: th.s.border, borderRadius: 20, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm },
  empty: { flexDirection: "row", alignItems: "center", gap: SPACING.lg, borderWidth: 1.5, borderStyle: "dashed", borderColor: dk(th, "#BFD9CF", "line"), borderRadius: 28, padding: SPACING.lg },
  progRow: { flexWrap: "nowrap" },
  shrink: { flexShrink: 1 },
  dateRow: { flexDirection: "row", justifyContent: "flex-start" },
  heroIcon: { width: 64, height: 64, borderRadius: 24, backgroundColor: th.s.primary, alignItems: "center", justifyContent: "center" },
  duty: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: th.s.amberWash, borderRadius: TR.tile + 4, padding: SPACING.lg },
  dutyIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: th.s.amberText, alignItems: "center", justifyContent: "center" },
  next: { gap: SPACING.lg, borderStartWidth: 5, borderStartColor: th.s.primary },
  gapTop: { marginTop: SPACING.sm },
  list: { gap: SPACING.md },
  lesson: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  live: { borderStartWidth: 5, borderStartColor: th.s.primary, backgroundColor: th.s.mint },
  period: { width: 58, height: 58, borderRadius: 29, backgroundColor: th.s.well, alignItems: "center", justifyContent: "center" },
  periodLive: { backgroundColor: th.s.primary },
  break: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, alignSelf: "center", backgroundColor: th.s.well, borderRadius: TR.chip, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.xs },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
