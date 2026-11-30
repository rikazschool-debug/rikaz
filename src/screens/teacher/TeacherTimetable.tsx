import { dayMonth } from "./hr/HrKit";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { BookOpen, Calculator, CalendarDays, CheckCircle2, ChevronLeft, Coffee, MapPin, ShieldCheck, UserCheck } from "../../lib/icons";
import { AppText, Button } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SBadge, SCard, SHeader, SPillTabs, SScreen, SSection, SWell } from "../../components/student/SKit";
import { useCompact, TProgress, TStat, useTStyles } from "../../components/teacher/TKit";
import { fetchMyDuties, fetchMyLessons, fetchMyTimetable, type Lesson } from "../../api/teacher";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { DAY_NAMES, hm, riyadhToday, riyadhWeekday, schoolDate } from "../../lib/studentData";
import { BREAK_MIN, riyadhMinutes, toMinutes } from "../../lib/studentDay";
import { DUTY_STATUS, EXEC_STATUS, slotsByDay, type TeacherSlot } from "../../lib/teacherData";
import { byStart, lessonProgress, timeState, upcoming, shortDay, weekDate, weekLoad } from "../../lib/teacherDay";
import { T, TR } from "../../theme/teacher";
import { SPACING } from "../../theme/tokens";
import { t as tr } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

type Mode = "day" | "week" | "duties";
const BTN_f = (th: Theme) => ({ primary: th.s.onPrimary, primaryPressed: th.s.mintStrong, primaryForeground: th.s.primary });
const SCHOOL_DAYS = [0, 1, 2, 3, 4];
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const c12 = (t: string | null) => { const h = Number.parseInt(t ?? "", 10); const m = (t ?? "").slice(3, 5); return Number.isNaN(h) ? "" : `${h % 12 || 12}:${m}`; };
const mer = (t: string | null) => (Number.parseInt(t ?? "0", 10) < 12 ? tr("wp10.TeacherTimetable.1") : tr("wp10.TeacherTimetable.2"));
const c12m = (t: string | null) => (t ? `${c12(t)} ${mer(t)}` : "");
const range = (s: { start: string | null; end: string | null }) => [hm(s.start), hm(s.end)].filter(Boolean).join(" – ");
const hm0 = (t: string | null) => hm(t).replace(/^0/, "");
const ORD_f = (): Record<string, string> => ({ "الأول": "1", "الثاني": "2", "الثالث": "3", "الرابع": "4", "الخامس": "5", "السادس": "6" });
const shortSection = (sec: string) => sec.replace(/الأول|الثاني|الثالث|الرابع|الخامس|السادس/g, (m) => ORD_f()[m] ?? m).replace(/\s*\/\s*/g, "/");

/** «جدولي»: الجدول المنشور الساري (timetable_slots) مع ربط حصص اليوم بتحضيرها (la_my_lessons). */
export function TeacherTimetable({ onLesson, onDuties }: { onLesson: (l: Lesson) => void; onDuties: () => void }) {
  const tStyles = useTStyles(); const th = useTheme(); const st = use_st(th);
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
    const fg = hot ? th.s.onPrimary : th.s.ink; const sub = hot ? th.s.onPrimaryMuted : th.s.text2;
    return (
      <View key={s.id} style={[st.slot, hot && st.slotHot]}>
        <View style={tStyles.row}>
          <View style={[st.period, compact && st.periodCompact, hot && st.periodHot]}><AppText variant="micro" color={sub}>{tr("wp10.TeacherTimetable.3")}</AppText><AppText variant="headline" weight="bold" color={hot ? th.s.onPrimary : th.s.primary}>{s.sort || index + 1}</AppText></View>
          <View style={tStyles.flex}>
            <AppText variant="bodyStrong" weight="bold" color={fg} numberOfLines={2}>{s.subject}</AppText>
            {s.section ? <AppText variant="caption" color={sub} numberOfLines={2}>{s.section}</AppText> : null}
            {s.room ? <View style={st.wrap}><MapPin size={14} color={sub} /><AppText variant="caption" color={sub}>{s.room}</AppText></View> : null}
          </View>
          <View style={st.end}>
            <AppText variant="micro" color={sub}>{range(s)}</AppText>
            {state === "done" ? <SBadge label={tr("wp10.TeacherTimetable.4")} icon={CheckCircle2} tone="muted" /> : hot ? <SBadge label={focus?.live ? tr("wp10.TeacherTimetable.5") : tr("wp10.TeacherTimetable.6")} /> : state === "next" ? <SBadge label={tr("wp10.TeacherTimetable.7")} tone="amber" /> : null}
          </View>
        </View>
        {lesson && (hot || state === "done") ? (
          hot ? <Button title={lesson.status === "approved" ? tr("wp10.TeacherTimetable.8") : tr("wp10.TeacherTimetable.9")} icon={UserCheck} colors={BTN_f(th)} onPress={() => onLesson(lesson)} />
            : <Pressable onPress={() => onLesson(lesson)} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherTimetable.10", { p0: s.subject })} style={st.footer}><AppText variant="caption" color={th.s.text2}>{lesson.status === "approved" ? tr("wp10.TeacherTimetable.11", { p0: lesson.absent ? tr("wp10.TeacherTimetable.12", { p0: lesson.absent }) : "" }) : tr("wp10.TeacherTimetable.13")}</AppText><AppText variant="caption" weight="bold" color={th.s.secondary}>{tr("wp10.TeacherTimetable.14")}</AppText></Pressable>
        ) : null}
      </View>
    );
  };

  const first = rows[0]; const last = rows[rows.length - 1];
  const dateLabel = tr("wp10.TeacherTimetable.15", { p0: displayDays()[day] ?? "", p1: dayMonth(weekDate(today, wd, day)) });
  // فجوة قصيرة بين حصتين = استراحة؛ فجوة بطول حصة أو أكثر = «حصة فارغة» برقمها الناقص، كما في التصميم.
  const items = useMemo(() => {
    const sorted = byStart(rows);
    const out: ({ kind: "item"; item: TeacherSlot; index: number } | { kind: "break"; start: string; end: string; num: number } | { kind: "gap"; start: string; end: string; num: number })[] = [];
    sorted.forEach((r, i) => {
      out.push({ kind: "item", item: r, index: i });
      const n = sorted[i + 1];
      const end = toMinutes(r.end ?? null);
      const next = toMinutes(n?.start ?? null);
      if (n && end !== null && next !== null && next - end >= BREAK_MIN) {
        const num = (r.sort || i + 1) + 1;
        out.push({ kind: next - end >= 45 ? "gap" : "break", start: r.end as string, end: n.start as string, num });
      }
    });
    return out;
  }, [rows]);
  const totalPeriods = items.filter((it) => it.kind !== "break").length;
  return (
    <SScreen refresh={<RefreshControl refreshing={q.loading} onRefresh={() => { q.reload(); lq.reload(); }} tintColor={th.s.primary} />}>
      <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.length} emptyTitle={tr("wp10.TeacherTimetable.16")} onRetry={q.reload}>
        <View style={st.days} accessibilityRole="tablist" accessibilityLabel={tr("wp10.TeacherTimetable.17")}>
          {days.map((d) => { const on = d === day; return (
            <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={displayDays()[d]} style={[st.day, on && st.dayOn]}>
              <AppText color={on ? "#FFFFFF" : dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{displayDays()[d]}</AppText>
              <AppText weight="extrabold" color={on ? "#FFFFFF" : dk(th, "#0F2A25", "fg")} style={{ fontSize: 24, lineHeight: 32 }}>{Number(weekDate(today, wd, d).slice(8))}</AppText>
              {on && d === wd ? <View style={st.dotOn} /> : null}
            </Pressable>
          ); })}
        </View>
        <View style={[tStyles.heroLight, { padding: SPACING.lg }]}>
          <View pointerEvents="none" style={tStyles.heroCircleA} /><View pointerEvents="none" style={tStyles.heroCircleB} />
          <View style={tStyles.row}>
            <View style={tStyles.flex}>
              <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 22, lineHeight: 30 }}>{dateLabel}</AppText>
              <AppText variant="caption" color={th.s.text2}>{rows.length ? tr("wp10.TeacherTimetable.18", { p0: totalPeriods, p1: c12m(first?.start ?? null), p2: c12m(last?.end ?? null) }) : tr("wp10.TeacherTimetable.19")}</AppText>
            </View>
            <View style={st.heroIcon}><CalendarDays size={30} color={th.s.onPrimary} /></View>
          </View>
        </View>
        <SSection title={tr("wp10.TeacherTimetable.20", { p0: displayDays()[day] ?? "" })} />
        {rows.length ? <View style={st.list}>{items.map((it) => {
          if (it.kind === "break") return <View key={`b${it.start}`} style={st.break}><View style={st.breakIcon}><Coffee size={18} color={th.s.text2} /></View><AppText variant="label" color={th.s.text2} style={tStyles.flex}>{tr("wp10.TeacherTimetable.21")}</AppText><AppText variant="caption" color={th.s.text2}>{`${hm0(it.start)} - ${hm0(it.end)}`}</AppText></View>;
          if (it.kind === "gap") return <View key={`g${it.start}`} style={st.break}><View style={tStyles.flex}><AppText variant="label" weight="bold" color={th.s.ink}>{tr("wp10.TeacherTimetable.22")}</AppText><AppText variant="caption" color={th.s.text2}>{`${hm0(it.start)} - ${hm0(it.end)}`}</AppText></View><AppText variant="bodyStrong" weight="bold" color={th.s.text2}>{it.num}</AppText></View>;
          const s2 = it.item; const state = isToday ? timeState(s2, now) : "none"; const lesson = lessonFor(s2);
          const live = focus?.item.id === s2.id && focus?.live;
          return (
            <Pressable key={s2.id} disabled={!lesson} onPress={() => lesson && onLesson(lesson)} accessibilityRole="button" style={st.slot}>
              <View style={st.periodCol}><View style={st.periodDot}><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 24 }}>{s2.sort || it.index + 1}</AppText></View><AppText variant="micro" color={th.s.text2}>{c12(s2.start)}</AppText></View>
              <View style={st.subjIcon}>{s2.subject.includes("رياض") ? <Calculator size={24} color={th.isDark ? th.x.link : th.s.primary} /> : <BookOpen size={24} color={th.isDark ? th.x.link : th.s.primary} />}</View>
              <View style={tStyles.flex}>
                <AppText weight="extrabold" color={th.s.ink} numberOfLines={1} style={{ fontSize: 17, lineHeight: 24 }}>{s2.subject}</AppText>
                <AppText variant="caption" color={th.s.text2} numberOfLines={1}>{[s2.section.trim() ? tr("wp10.TeacherTimetable.23", { p0: shortSection(s2.section) }) : "", s2.room ? (s2.room.includes("قاعة") ? s2.room : tr("wp10.TeacherTimetable.24", { p0: s2.room })) : ""].filter(Boolean).join(" · ")}</AppText>
              </View>
              {state === "done" ? <SBadge label={tr("wp10.TeacherTimetable.4")} tone="muted" /> : live ? <SBadge label={tr("wp10.TeacherTimetable.25")} tone="mint" /> : isToday ? <SBadge label={tr("wp10.TeacherTimetable.26")} tone="blue" /> : null}
            </Pressable>
          );
        })}</View> : <SCard><AppText color={th.s.text2} align="center">{tr("wp10.TeacherTimetable.27")}</AppText></SCard>}
      </DataState>
    </SScreen>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  heroIcon: { width: 64, height: 64, borderRadius: 24, backgroundColor: th.s.primary, alignItems: "center", justifyContent: "center" },
  dotOn: { width: 6, height: 6, borderRadius: 3, backgroundColor: th.s.surface },
  periodCol: { alignItems: "center", gap: 4, width: 48 },
  periodDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: th.s.primary, alignItems: "center", justifyContent: "center" },
  subjIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" },
  breakIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" },
  list: { gap: 14 },
  stats: { gap: SPACING.md },
  days: { flexDirection: "row", gap: SPACING.sm },
  daysFill: { flexGrow: 1 },
  dayFixed: { flexGrow: 0, flexShrink: 0, flexBasis: "auto", width: 58 },
  shrink: { flexShrink: 1 },
  periodCompact: { width: 46, height: 52 },
  day: { flex: 1, minHeight: 80, borderRadius: 24, backgroundColor: th.s.surface, borderWidth: 1, borderColor: th.s.hairline, alignItems: "center", justifyContent: "center", gap: 2, paddingHorizontal: 2 },
  dayOn: { backgroundColor: th.s.primary, borderColor: th.s.primary },
  dot: { width: 6, height: 6, borderRadius: 3 },
  slot: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: th.s.surface, borderRadius: 26, paddingHorizontal: SPACING.lg, paddingVertical: 17 },
  slotHot: { backgroundColor: th.s.primary, borderColor: th.s.primary },
  period: { width: 56, height: 56, borderRadius: TR.tile, backgroundColor: th.s.mint, alignItems: "center", justifyContent: "center" },
  periodHot: { backgroundColor: th.s.onPrimarySubtle },
  wrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.xs + 2 },
  end: { alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: th.s.hairline, paddingTop: SPACING.sm, minHeight: 40 },
  break: { flexDirection: "row", alignItems: "center", gap: SPACING.md, borderWidth: 1.5, borderStyle: "dashed", borderColor: dk(th, "#BFD9CF", "line"), borderRadius: 22, paddingHorizontal: SPACING.md, paddingVertical: 12 },
  weekRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: 60 },
  border: { borderTopWidth: 1, borderTopColor: th.s.hairline },
  time: { width: 52 },
  note: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.xs },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);

const displayDays = () => [tr("wp10.TeacherHr.87"), tr("wp10.TeacherHr.88"), tr("wp10.TeacherHr.89"), tr("wp10.TeacherHr.90"), tr("wp10.TeacherHr.91"), tr("wp10.TeacherHr.92"), tr("wp10.TeacherHr.93")];
