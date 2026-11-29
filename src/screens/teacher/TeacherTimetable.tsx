import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { BookOpen, Calculator, CalendarDays, CheckCircle2, ChevronLeft, Coffee, MapPin, ShieldCheck, UserCheck } from "lucide-react-native";
import { AppText, Button } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SBadge, SCard, SHeader, SPillTabs, SScreen, SSection, SWell } from "../../components/student/SKit";
import { useCompact, TProgress, TStat, tStyles } from "../../components/teacher/TKit";
import { fetchMyDuties, fetchMyLessons, fetchMyTimetable, type Lesson } from "../../api/teacher";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { DAY_NAMES, hm, riyadhToday, riyadhWeekday, schoolDate } from "../../lib/studentData";
import { BREAK_MIN, riyadhMinutes, toMinutes } from "../../lib/studentDay";
import { DUTY_STATUS, EXEC_STATUS, slotsByDay, type TeacherSlot } from "../../lib/teacherData";
import { byStart, dayMonth, lessonProgress, timeState, upcoming, shortDay, weekDate, weekLoad } from "../../lib/teacherDay";
import { T, TR } from "../../theme/teacher";
import { SPACING } from "../../theme/tokens";

type Mode = "day" | "week" | "duties";
const BTN = { primary: T.onPrimary, primaryPressed: T.mintStrong, primaryForeground: T.primary };
const SCHOOL_DAYS = [0, 1, 2, 3, 4];
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const c12 = (t: string | null) => { const h = Number.parseInt(t ?? "", 10); const m = (t ?? "").slice(3, 5); return Number.isNaN(h) ? "" : `${h % 12 || 12}:${m}`; };
const mer = (t: string | null) => (Number.parseInt(t ?? "0", 10) < 12 ? "ص" : "م");
const c12m = (t: string | null) => (t ? `${c12(t)} ${mer(t)}` : "");
const range = (s: { start: string | null; end: string | null }) => [hm(s.start), hm(s.end)].filter(Boolean).join(" – ");
const hm0 = (t: string | null) => hm(t).replace(/^0/, "");
const ORD: Record<string, string> = { "الأول": "1", "الثاني": "2", "الثالث": "3", "الرابع": "4", "الخامس": "5", "السادس": "6" };
const shortSection = (sec: string) => sec.replace(/الأول|الثاني|الثالث|الرابع|الخامس|السادس/g, (m) => ORD[m] ?? m).replace(/\s*\/\s*/g, "/");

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

  const first = rows[0]; const last = rows[rows.length - 1];
  const dateLabel = `${DAY_NAMES[day] ?? ""}، ${dayMonth(weekDate(today, wd, day))}`;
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
    <SScreen refresh={<RefreshControl refreshing={q.loading} onRefresh={() => { q.reload(); lq.reload(); }} tintColor={T.primary} />}>
      <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.length} emptyTitle="لا توجد حصص لك في الجدول المنشور" onRetry={q.reload}>
        <View style={st.days} accessibilityRole="tablist" accessibilityLabel="أيام الأسبوع">
          {days.map((d) => { const on = d === day; return (
            <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={DAY_NAMES[d]} style={[st.day, on && st.dayOn]}>
              <AppText color={on ? "#FFFFFF" : "#6B7F79"} style={{ fontSize: 12, lineHeight: 18 }}>{DAY_NAMES[d]}</AppText>
              <AppText weight="extrabold" color={on ? "#FFFFFF" : "#0F2A25"} style={{ fontSize: 24, lineHeight: 32 }}>{Number(weekDate(today, wd, d).slice(8))}</AppText>
              {on && d === wd ? <View style={st.dotOn} /> : null}
            </Pressable>
          ); })}
        </View>
        <View style={[tStyles.heroLight, { padding: SPACING.lg }]}>
          <View pointerEvents="none" style={tStyles.heroCircleA} /><View pointerEvents="none" style={tStyles.heroCircleB} />
          <View style={tStyles.row}>
            <View style={tStyles.flex}>
              <AppText weight="extrabold" color={T.ink} style={{ fontSize: 22, lineHeight: 30 }}>{dateLabel}</AppText>
              <AppText variant="caption" color={T.text2}>{rows.length ? `${totalPeriods} حصص · من ${c12m(first?.start ?? null)} إلى ${c12m(last?.end ?? null)}` : "لا توجد حصص"}</AppText>
            </View>
            <View style={st.heroIcon}><CalendarDays size={30} color={T.onPrimary} /></View>
          </View>
        </View>
        <SSection title={`حصص ${DAY_NAMES[day] ?? ""}`} />
        {rows.length ? <View style={st.list}>{items.map((it) => {
          if (it.kind === "break") return <View key={`b${it.start}`} style={st.break}><View style={st.breakIcon}><Coffee size={18} color={T.text2} /></View><AppText variant="label" color={T.text2} style={tStyles.flex}>استراحة</AppText><AppText variant="caption" color={T.text2}>{`${hm0(it.start)} - ${hm0(it.end)}`}</AppText></View>;
          if (it.kind === "gap") return <View key={`g${it.start}`} style={st.break}><View style={tStyles.flex}><AppText variant="label" weight="bold" color={T.ink}>حصة فارغة</AppText><AppText variant="caption" color={T.text2}>{`${hm0(it.start)} - ${hm0(it.end)}`}</AppText></View><AppText variant="bodyStrong" weight="bold" color={T.text2}>{it.num}</AppText></View>;
          const s2 = it.item; const state = isToday ? timeState(s2, now) : "none"; const lesson = lessonFor(s2);
          const live = focus?.item.id === s2.id && focus?.live;
          return (
            <Pressable key={s2.id} disabled={!lesson} onPress={() => lesson && onLesson(lesson)} accessibilityRole="button" style={st.slot}>
              <View style={st.periodCol}><View style={st.periodDot}><AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 24 }}>{s2.sort || it.index + 1}</AppText></View><AppText variant="micro" color={T.text2}>{c12(s2.start)}</AppText></View>
              <View style={st.subjIcon}>{s2.subject.includes("رياض") ? <Calculator size={24} color={T.primary} /> : <BookOpen size={24} color={T.primary} />}</View>
              <View style={tStyles.flex}>
                <AppText weight="extrabold" color={T.ink} numberOfLines={1} style={{ fontSize: 17, lineHeight: 24 }}>{s2.subject}</AppText>
                <AppText variant="caption" color={T.text2} numberOfLines={1}>{[s2.section.trim() ? `الصف ${shortSection(s2.section)}` : "", s2.room ? (s2.room.includes("قاعة") ? s2.room : `قاعة ${s2.room}`) : ""].filter(Boolean).join(" · ")}</AppText>
              </View>
              {state === "done" ? <SBadge label="انتهت" tone="muted" /> : live ? <SBadge label="جارية الآن" tone="mint" /> : isToday ? <SBadge label="قادمة" tone="blue" /> : null}
            </Pressable>
          );
        })}</View> : <SCard><AppText color={T.text2} align="center">لا توجد حصص لك في هذا اليوم</AppText></SCard>}
      </DataState>
    </SScreen>
  );
}

const st = StyleSheet.create({
  heroIcon: { width: 64, height: 64, borderRadius: 24, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  dotOn: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF" },
  periodCol: { alignItems: "center", gap: 4, width: 48 },
  periodDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  subjIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: T.mint, alignItems: "center", justifyContent: "center" },
  breakIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: T.mint, alignItems: "center", justifyContent: "center" },
  list: { gap: 14 },
  stats: { gap: SPACING.md },
  days: { flexDirection: "row", gap: SPACING.sm },
  daysFill: { flexGrow: 1 },
  dayFixed: { flexGrow: 0, flexShrink: 0, flexBasis: "auto", width: 58 },
  shrink: { flexShrink: 1 },
  periodCompact: { width: 46, height: 52 },
  day: { flex: 1, minHeight: 80, borderRadius: 24, backgroundColor: T.surface, borderWidth: 1, borderColor: T.hairline, alignItems: "center", justifyContent: "center", gap: 2, paddingHorizontal: 2 },
  dayOn: { backgroundColor: T.primary, borderColor: T.primary },
  dot: { width: 6, height: 6, borderRadius: 3 },
  slot: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: T.surface, borderRadius: 26, paddingHorizontal: SPACING.lg, paddingVertical: 17 },
  slotHot: { backgroundColor: T.primary, borderColor: T.primary },
  period: { width: 56, height: 56, borderRadius: TR.tile, backgroundColor: T.mint, alignItems: "center", justifyContent: "center" },
  periodHot: { backgroundColor: T.onPrimarySubtle },
  wrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.xs + 2 },
  end: { alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: T.hairline, paddingTop: SPACING.sm, minHeight: 40 },
  break: { flexDirection: "row", alignItems: "center", gap: SPACING.md, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#BFD9CF", borderRadius: 22, paddingHorizontal: SPACING.md, paddingVertical: 12 },
  weekRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: 60 },
  border: { borderTopWidth: 1, borderTopColor: T.hairline },
  time: { width: 52 },
  note: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.xs },
});
