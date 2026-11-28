import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { CheckCircle2, ChevronLeft, Coffee, MapPin, ShieldCheck, UserCheck } from "lucide-react-native";
import { AppText, Button } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SBadge, SCard, SHeader, SPillTabs, SScreen, SSection, SWell } from "../../components/student/SKit";
import { useCompact, TProgress, TStat, tStyles } from "../../components/teacher/TKit";
import { fetchMyDuties, fetchMyLessons, fetchMyTimetable, type Lesson } from "../../api/teacher";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { DAY_NAMES, hm, riyadhToday, riyadhWeekday, schoolDate } from "../../lib/studentData";
import { riyadhMinutes } from "../../lib/studentDay";
import { DUTY_STATUS, EXEC_STATUS, slotsByDay, type TeacherSlot } from "../../lib/teacherData";
import { lessonProgress, timeState, upcoming, shortDay, weekDate, weekLoad, withBreaks } from "../../lib/teacherDay";
import { T, TR } from "../../theme/teacher";
import { SPACING } from "../../theme/tokens";

type Mode = "day" | "week" | "duties";
const BTN = { primary: T.onPrimary, primaryPressed: T.mintStrong, primaryForeground: T.primary };
const SCHOOL_DAYS = [0, 1, 2, 3, 4];
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const range = (s: { start: string | null; end: string | null }) => [hm(s.start), hm(s.end)].filter(Boolean).join(" – ");

/** «جدولي»: الجدول المنشور الساري (timetable_slots) مع ربط حصص اليوم بتحضيرها (la_my_lessons). */
export function TeacherTimetable({ onLesson, onDuties }: { onLesson: (l: Lesson) => void; onDuties: () => void }) {
  const { active } = useAuth();
  const today = riyadhToday();
  const wd = riyadhWeekday(new Date());
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 60000); return () => clearInterval(t); }, []);
  const now = riyadhMinutes(new Date(clock));
  const q = useLoad(() => fetchMyTimetable(active?.schoolId ?? "", today), [active?.schoolId, today]);
  const lq = useLoad(() => fetchMyLessons(today), [today]);
  const dq = useLoad(() => (active?.schoolId ? fetchMyDuties(active.schoolId, today, addDays(today, 6)) : Promise.resolve([])), [active?.schoolId, today]);
  const [mode, setMode] = useState<Mode>("day");
  const compact = useCompact();
  const byDay = useMemo(() => slotsByDay(q.data ?? []), [q.data]);
  const days = useMemo(() => [...new Set([...SCHOOL_DAYS, ...byDay.keys()])].sort((a, b) => a - b), [byDay]);
  const [day, setDay] = useState(SCHOOL_DAYS.includes(wd) ? wd : 0);
  const load = weekLoad(q.data ?? []);
  const prog = lessonProgress(lq.data ?? []);
  const rows = byDay.get(day) ?? [];
  const isToday = day === wd;
  const lessonFor = (s: TeacherSlot) => (isToday ? (lq.data ?? []).find((l) => l.slot_id === s.id) : undefined);
  // أكثر من خمسة أيام على جوال صغير: شريط أيام قابل للتمرير بعرض ثابت بدل تضييق كل يوم حتى يُقص اسمه
  const scrollDays = compact && days.length > 5;
  const focus = isToday ? upcoming(rows, now) : null;

  const slotCard = (s: TeacherSlot, index: number) => {
    const state = isToday ? timeState(s, now) : "none";
    const hot = focus?.item.id === s.id;
    const lesson = lessonFor(s);
    const fg = hot ? T.onPrimary : T.ink; const sub = hot ? T.onPrimaryMuted : T.text2;
    return (
      <View key={s.id} style={[st.slot, hot && st.slotHot]}>
        <View style={tStyles.row}>
          <View style={[st.period, compact && st.periodCompact, hot && st.periodHot]}><AppText variant="micro" color={sub}>الحصة</AppText><AppText variant="headline" weight="bold" color={hot ? T.onPrimary : T.primary}>{s.sort || index + 1}</AppText></View>
          <View style={tStyles.flex}>
            <AppText variant="bodyStrong" weight="bold" color={fg} numberOfLines={2}>{s.subject}</AppText>
            {s.section ? <AppText variant="caption" color={sub} numberOfLines={2}>{s.section}</AppText> : null}
            {s.room ? <View style={st.wrap}><MapPin size={14} color={sub} /><AppText variant="caption" color={sub}>{s.room}</AppText></View> : null}
          </View>
          <View style={st.end}>
            <AppText variant="micro" color={sub}>{range(s)}</AppText>
            {state === "done" ? <SBadge label="انتهت" icon={CheckCircle2} tone="muted" /> : hot ? <SBadge label={focus?.live ? "الآن" : "القادمة"} /> : state === "next" ? <SBadge label="مجدولة" tone="amber" /> : null}
          </View>
        </View>
        {lesson && (hot || state === "done") ? (
          hot ? <Button title={lesson.status === "approved" ? "مراجعة التحضير" : "بدء تحضير الطلاب"} icon={UserCheck} colors={BTN} onPress={() => onLesson(lesson)} />
            : <Pressable onPress={() => onLesson(lesson)} accessibilityRole="button" accessibilityLabel={`سجل ${s.subject}`} style={st.footer}><AppText variant="caption" color={T.text2}>{lesson.status === "approved" ? `تم رصد الحضور${lesson.absent ? ` · ${lesson.absent} غائب` : ""}` : "لم يُعتمد التحضير بعد"}</AppText><AppText variant="caption" weight="bold" color={T.secondary}>السجل</AppText></Pressable>
        ) : null}
      </View>
    );
  };

  return (
    <SScreen refresh={<RefreshControl refreshing={q.loading} onRefresh={() => { q.reload(); lq.reload(); dq.reload(); }} tintColor={T.primary} />}>
      <SHeader eyebrow="الجدول المنشور الساري" title="جدولي الدراسي" />
      <SPillTabs label="عرض الجدول" value={mode} onChange={setMode} items={[{ key: "day", label: "اليوم" }, { key: "week", label: "الأسبوع" }, { key: "duties", label: "المناوبات" }]} />

      {mode === "duties" ? (
        <>
          <DataState loading={dq.loading && !dq.data} error={dq.error} empty={!dq.data?.length} emptyTitle="لا توجد مناوبات لك هذا الأسبوع" onRetry={dq.reload}>
            <View style={st.list}>{(dq.data ?? []).map((x) => (
              <SCard key={x.id} style={tStyles.row}>
                <SWell icon={ShieldCheck} round tone={x.date === today ? "amber" : "mint"} />
                <View style={tStyles.flex}>
                  <AppText variant="bodyStrong" weight="bold" color={T.ink}>{x.post}</AppText>
                  <AppText variant="caption" color={T.text2}>{[schoolDate(x.date), range({ start: x.start_time, end: x.end_time })].filter(Boolean).join(" · ")}</AppText>
                </View>
                <SBadge label={x.status === "assigned" ? EXEC_STATUS[x.exec_status] ?? "مسندة" : DUTY_STATUS[x.status] ?? x.status} tone={x.exec_status === "done" ? "mint" : x.status === "cancelled" ? "muted" : "amber"} />
              </SCard>
            ))}</View>
          </DataState>
          <Button title="إدارة المناوبات والتوثيق" variant="secondary" icon={ChevronLeft} onPress={onDuties} />
        </>
      ) : (
        <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.length} emptyTitle="لا توجد حصص لك في الجدول المنشور" onRetry={q.reload}>
          <SCard style={st.stats}>
            <View style={[tStyles.row, tStyles.between, st.wrap]}><AppText variant="bodyStrong" weight="bold" color={T.ink} style={st.shrink}>إحصائيات النصاب الأسبوعي</AppText><SBadge label="الأسبوع الحالي" tone="muted" /></View>
            <TProgress ratio={prog.ratio} label="إنجاز تحضير حصص اليوم" />
            <View style={tStyles.row}>
              <TStat label="النصاب الكلي" value={`${load.weekly} حصة`} />
              <TStat label="حصص اليوم" value={`${prog.total}`} tone="mint" />
              <TStat label="تم تحضيرها" value={`${prog.done}`} tone="amber" />
            </View>
          </SCard>

          {mode === "day" ? (
            <>
              <ScrollView horizontal={scrollDays} scrollEnabled={scrollDays} showsHorizontalScrollIndicator={false} contentContainerStyle={[st.days, !scrollDays && st.daysFill]} accessibilityRole="tablist" accessibilityLabel="أيام الأسبوع">
                {days.map((d) => { const on = d === day; const date = weekDate(today, wd, d); return (
                  <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={DAY_NAMES[d]} style={[st.day, scrollDays && st.dayFixed, on && st.dayOn]}>
                    <AppText variant="micro" color={on ? T.onPrimaryMuted : T.text2} numberOfLines={1}>{compact || days.length > 5 ? shortDay(DAY_NAMES[d]) : DAY_NAMES[d]}</AppText>
                    <AppText variant="headline" weight="bold" color={on ? T.onPrimary : T.ink}>{Number(date.slice(8))}</AppText>
                    <View style={[st.dot, { backgroundColor: byDay.get(d)?.length ? (on ? T.mintStrong : T.secondary) : "transparent" }]} />
                  </Pressable>
                ); })}
              </ScrollView>
              <SSection title={`جدول يوم ${DAY_NAMES[day] ?? ""}`} end={<SBadge label={`${rows.length} حصص`} tone="muted" />} />
              {rows.length ? <View style={st.list}>{withBreaks(rows).map((it) => it.kind === "break"
                ? <View key={`b${it.start}`} style={st.break}><Coffee size={15} color={T.amberText} /><AppText variant="caption" color={T.amberText}>{`فسحة · ${hm(it.start)} – ${hm(it.end)}`}</AppText></View>
                : slotCard(it.item, it.index))}</View>
                : <SCard><AppText color={T.text2} align="center">لا توجد حصص لك في هذا اليوم</AppText></SCard>}
            </>
          ) : (
            days.filter((d) => byDay.get(d)?.length).map((d) => (
              <View key={d} style={st.list}>
                <SSection title={DAY_NAMES[d] ?? ""} end={<SBadge label={`${byDay.get(d)?.length ?? 0} حصص`} tone={d === wd ? "mint" : "muted"} />} />
                <View style={tStyles.list}>{(byDay.get(d) ?? []).map((s, i) => (
                  <View key={s.id} style={[st.weekRow, i > 0 && st.border]}>
                    <AppText variant="label" weight="bold" color={T.primary} style={[tStyles.ltr, st.time]}>{hm(s.start)}</AppText>
                    <View style={tStyles.flex}><AppText variant="bodyStrong" weight="bold" color={T.ink} numberOfLines={1}>{s.subject}</AppText><AppText variant="caption" color={T.text2} numberOfLines={2}>{[s.section, s.room, s.period].filter(Boolean).join(" · ")}</AppText></View>
                  </View>
                ))}</View>
              </View>
            ))
          )}
        </DataState>
      )}
      <View style={st.note}><CheckCircle2 size={15} color={T.secondary} /><AppText variant="micro" color={T.text2}>جدول رسمي معتمد من إدارة مدرستك في منصة ركاز</AppText></View>
    </SScreen>
  );
}

const st = StyleSheet.create({
  list: { gap: SPACING.md },
  stats: { gap: SPACING.md },
  days: { flexDirection: "row", gap: SPACING.sm },
  daysFill: { flexGrow: 1 },
  dayFixed: { flexGrow: 0, flexShrink: 0, flexBasis: "auto", width: 58 },
  shrink: { flexShrink: 1 },
  periodCompact: { width: 46, height: 52 },
  day: { flex: 1, minHeight: 84, borderRadius: TR.tile, backgroundColor: T.surface, borderWidth: 1, borderColor: T.hairline, alignItems: "center", justifyContent: "center", gap: 2, paddingHorizontal: 2 },
  dayOn: { backgroundColor: T.primary, borderColor: T.primary },
  dot: { width: 6, height: 6, borderRadius: 3 },
  slot: { backgroundColor: T.surface, borderRadius: TR.tile + 4, borderWidth: 1, borderColor: T.hairline, padding: SPACING.lg, gap: SPACING.md },
  slotHot: { backgroundColor: T.primary, borderColor: T.primary },
  period: { width: 56, height: 56, borderRadius: TR.tile, backgroundColor: T.mint, alignItems: "center", justifyContent: "center" },
  periodHot: { backgroundColor: T.onPrimarySubtle },
  wrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.xs + 2 },
  end: { alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: T.hairline, paddingTop: SPACING.sm, minHeight: 40 },
  break: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, backgroundColor: T.amberWash, borderRadius: TR.tile, paddingVertical: SPACING.sm },
  weekRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: 60 },
  border: { borderTopWidth: 1, borderTopColor: T.hairline },
  time: { width: 52 },
  note: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.xs },
});
