import React, { useEffect, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { BookOpen, CalendarDays, CalendarPlus, ChevronLeft, ClipboardCheck, Clock3, Coffee, GraduationCap, Megaphone, UserCheck } from "../../lib/icons";
import { AppText, Button } from "../../components/ui";
import { AvatarIcon } from "../../components/Avatar";
import { DataState } from "../../components/StudentKit";
import { SBadge, SCard, SScreen, SSection, SWell } from "../../components/student/SKit";
import { TProgress, TTile, tStyles, useCompact } from "../../components/teacher/TKit";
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

const TONES: Partial<Record<Sec, "mint" | "amber" | "blue" | "violet" | "danger">> = { classrooms: "mint", lessons: "mint", homework: "amber", duties: "blue", meetings: "violet", tasks: "danger" };

const BTN = { primary: T.primary, primaryPressed: T.primaryPressed, primaryForeground: T.onPrimary };
const range = (l: Lesson) => [hm(l.start), hm(l.end ?? null)].filter(Boolean).join(" – ");
const title = (l: Lesson) => (l.kind === "daily" ? "التحضير اليومي" : l.subject);

/** «الحصص»: حصص اليوم كما تعيدها la_my_lessons، والتقدم = الحصص المعتمد تحضيرها؛ لا أرقام مصطنعة. */
export function TeacherHome({ name, revision, onLesson, onSec, onAll, onSchedule }: { name: string; revision: number; onLesson: (l: Lesson) => void; onSec: (k: Sec) => void; onAll: () => void; onSchedule: () => void }) {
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
  const wk = new Date(`${today}T12:00:00+03:00`).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { weekday: "long", timeZone: "Asia/Riyadh" });
  const chip = new Date(`${today}T12:00:00+03:00`).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Riyadh" }).replace(" ", "، ");
  const first = name.split(/\s+/)[0] ?? name;

  return (
    <SScreen refresh={<RefreshControl refreshing={q.loading} onRefresh={() => { q.reload(); d.reload(); }} tintColor={T.primary} />}>
      <View style={tStyles.heroLight}>
        <View pointerEvents="none" style={tStyles.heroCircleA} /><View pointerEvents="none" style={tStyles.heroCircleB} />
        <View style={st.dateRow}><SBadge label={`${wk} ${schoolDate(today)}`} icon={CalendarDays} tone="primary" /></View>
        <View style={tStyles.row}>
          <View style={tStyles.flex}>
            <AppText variant="title" weight="bold" color={T.ink}>{`أهلاً بك، ${first}`}</AppText>
            <AppText variant="caption" color={T.text2} numberOfLines={1}>نتمنى لك يوماً دراسياً موفقاً</AppText>
          </View>
          <View style={st.heroIcon}><AvatarIcon size={64} radius={24} icon={GraduationCap} iconSize={28} color={T.onPrimary} /></View>
        </View>
        <View style={tStyles.heroDivider} />
        <View style={[tStyles.row, tStyles.between, st.progRow]}>
          <View style={[tStyles.row, st.shrink]}><ClipboardCheck size={18} color={T.primary} /><AppText variant="label" weight="bold" color={T.primary} numberOfLines={1}>تحضير اليوم</AppText></View>
          <AppText variant="caption" color={T.text2}>{q.loading ? "…" : <><AppText variant="label" weight="bold" color={T.ink}>{prog.done}</AppText>{` من `}<AppText variant="label" weight="bold" color={T.ink}>{prog.total}</AppText>{` حصص`}</>}</AppText>
        </View>
        <TProgress ratio={prog.ratio} label="إنجاز تحضير حصص اليوم" />
      </View>

      {duty ? (
        <Pressable onPress={() => onSec("duties")} accessibilityRole="button" accessibilityLabel={`مناوبة ${duty.post}`} style={({ pressed }) => [st.duty, pressed && { opacity: 0.85 }]}>
          <View style={st.dutyIcon}><Megaphone size={20} color={T.onPrimary} /></View>
          <View style={tStyles.flex}>
            <AppText variant="bodyStrong" weight="bold" color={T.ink}>{`مناوبة اليوم: ${duty.post}`}</AppText>
            <AppText variant="caption" color={T.amberText}>{[hm(duty.start_time), hm(duty.end_time)].filter(Boolean).join(" – ") || "عرض التفاصيل"}</AppText>
          </View>
          <ChevronLeft size={20} color={T.amberText} />
        </Pressable>
      ) : null}

      {next ? (
        <>
          <SSection title={next.live ? "الحصة الحالية" : "الحصة القادمة"} end={!next.live && next.startsIn <= 60 ? <AppText variant="caption" weight="semibold" color={T.secondary}>{`تبدأ خلال ${next.startsIn} دقيقة`}</AppText> : undefined} />
          <SCard style={st.next}>
            <View style={tStyles.row}>
              <View style={tStyles.flex}>
                <SBadge label={range(next.item)} icon={Clock3} tone="muted" />
                <AppText variant="headline" weight="bold" color={T.ink} style={st.gapTop}>{title(next.item)}</AppText>
                <AppText variant="caption" color={T.text2}>{`${next.item.section}${next.item.substitute ? " · حصة بديلة" : ""}`}</AppText>
              </View>
              <SWell icon={GraduationCap} round size={56} />
            </View>
            <Button title="رصد الحضور والغياب" icon={UserCheck} colors={BTN} onPress={() => onLesson(next.item)} />
          </SCard>
        </>
      ) : null}

      <SSection title="وصول سريع" end={<Pressable onPress={onAll} accessibilityRole="button" hitSlop={8}><AppText variant="caption" weight="semibold" color={T.secondary}>جميع الخدمات</AppText></Pressable>} />
      <View style={tStyles.grid}>{QUICK.map((k) => <TTile key={k} compact icon={SEC[k].icon} tone={TONES[k]} title={SEC[k].label} hint={SEC[k].hint} onPress={() => onSec(k)} />)}</View>

      <SSection title={lessons.length ? `حصص اليوم · ${lessons.length}` : "حصص اليوم"} end={<Pressable onPress={onSchedule} accessibilityRole="button" hitSlop={8} style={st.chip}><AppText variant="caption" weight="semibold" color={T.text2}>{chip}</AppText></Pressable>} />
      {!q.loading && !q.error && !lessons.length ? (
        <Pressable onPress={onSchedule} accessibilityRole="button" style={st.empty}>
          <SWell icon={CalendarPlus} round size={64} />
          <View style={tStyles.flex}>
            <AppText variant="headline" weight="bold" color={T.ink}>لا توجد حصص مجدولة اليوم</AppText>
            <AppText variant="caption" color={T.text2}>استعرض جدولك الأسبوعي من تبويب «جدولي»</AppText>
          </View>
        </Pressable>
      ) : null}
      <DataState loading={q.loading && !q.data} error={q.error} empty={false} onRetry={q.reload}>
        <View style={st.list}>
          {withBreaks(lessons).map((it) => it.kind === "break" ? (
            <View key={`b${it.start}`} style={st.break}><Coffee size={15} color={T.text2} /><AppText variant="caption" color={T.text2}>{`فسحة · ${hm(it.start)} – ${hm(it.end)}`}</AppText></View>
          ) : (() => {
            const l = it.item; const state = timeState(l, now); const live = state === "now";
            return (
              <SCard key={l.slot_id + (l.kind ?? "")} onPress={() => onLesson(l)} label={`${title(l)} ${l.section}`} style={[st.lesson, live && st.live]}>
                <View style={[st.period, live && st.periodLive]}>
                  <AppText variant="micro" color={live ? T.onPrimaryMuted : T.text2}>الحصة</AppText>
                  <AppText variant="headline" weight="bold" color={live ? T.onPrimary : T.primary}>{it.index + 1}</AppText>
                </View>
                <View style={tStyles.flex}>
                  <AppText variant="bodyStrong" weight="bold" color={T.ink} numberOfLines={2}>{`${title(l)} · ${l.section}`}</AppText>
                  <AppText variant="caption" color={T.text2} numberOfLines={2}>{[range(l), l.absent ? `${l.absent} غائب` : "", l.late ? `${l.late} متأخر` : ""].filter(Boolean).join(" · ")}</AppText>
                </View>
                <SBadge label={live ? "الآن" : LESSON_STATUS[l.status ?? "none"] ?? "لم يُرصد"} tone={live ? "mint" : l.status === "approved" ? "mint" : l.status === "draft" ? "amber" : "muted"} />
              </SCard>
            );
          })())}
        </View>
      </DataState>
    </SScreen>
  );
}

const st = StyleSheet.create({
  chip: { backgroundColor: T.surface, borderWidth: 1, borderColor: T.border, borderRadius: 20, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm },
  empty: { flexDirection: "row", alignItems: "center", gap: SPACING.lg, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#BFD9CF", borderRadius: 28, padding: SPACING.lg },
  progRow: { flexWrap: "nowrap" },
  shrink: { flexShrink: 1 },
  dateRow: { flexDirection: "row", justifyContent: "flex-start" },
  heroIcon: { width: 64, height: 64, borderRadius: 24, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  duty: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: T.amberWash, borderRadius: TR.tile + 4, padding: SPACING.lg },
  dutyIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: T.amberText, alignItems: "center", justifyContent: "center" },
  next: { gap: SPACING.lg, borderStartWidth: 5, borderStartColor: T.primary },
  gapTop: { marginTop: SPACING.sm },
  list: { gap: SPACING.md },
  lesson: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  live: { borderStartWidth: 5, borderStartColor: T.primary, backgroundColor: T.mint },
  period: { width: 58, height: 58, borderRadius: 29, backgroundColor: T.well, alignItems: "center", justifyContent: "center" },
  periodLive: { backgroundColor: T.primary },
  break: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, alignSelf: "center", backgroundColor: T.well, borderRadius: TR.chip, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.xs },
});
