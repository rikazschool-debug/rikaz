import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Bell, BookOpen, Calculator, CalendarDays, Check, Clock3 } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { Chip, Head, Page, Section, v5 } from "../../components/teacher/V5";
import { DataState } from "../../components/StudentKit";
import { fetchMyDuties, fetchMyLessons, fetchMyTimetable, type Lesson } from "../../api/teacher";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { hm, riyadhToday, riyadhWeekday } from "../../lib/studentData";
import { BREAK_MIN, riyadhMinutes, toMinutes } from "../../lib/studentDay";
import { slotsByDay, type TeacherSlot } from "../../lib/teacherData";
import { byStart, timeState, upcoming, weekDate } from "../../lib/teacherDay";
import { TRADIUS, TSPACE, useTeacherTokens, type TeacherPalette } from "../../theme/teacher";
import { t as tr, localeOf } from "../../i18n";

/** «جدولي» المعتمد: شريط الأيام أحد–خميس، ملخص اليوم، ثم الحصص والاستراحات، والحصة الجارية كارت زمردي بزر تحضير الطلاب. */
type Props = { onLesson: (l: Lesson) => void; onDuties: () => void; onBell?: () => void };

const SCHOOL_DAYS = [0, 1, 2, 3, 4];
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const hm0 = (t: string | null) => hm(t).replace(/^0/, "");
const ORD = (): Record<string, string> => ({ "الأول": "1", "الثاني": "2", "الثالث": "3", "الرابع": "4", "الخامس": "5", "السادس": "6" });
const shortSection = (sec: string) => sec.replace(/الأول|الثاني|الثالث|الرابع|الخامس|السادس/g, (m) => ORD()[m] ?? m).replace(/\s*\/\s*/g, " ").replace(/^ال/, "").trim();
const dayName = (iso: string) => new Date(`${iso}T12:00:00+03:00`).toLocaleDateString(localeOf(undefined, true), { weekday: "long", timeZone: "Asia/Riyadh" });
const dayNum = (iso: string) => Number(iso.slice(8));
const dayMonth = (iso: string) => new Date(`${iso}T12:00:00+03:00`).toLocaleDateString(localeOf(undefined, true), { day: "numeric", month: "long", timeZone: "Asia/Riyadh" });

export function TeacherTimetable({ onLesson, onBell }: Props) {
  const p = useTeacherTokens();
  const st = useMemo(() => mk(p), [p]);
  const { active } = useAuth();
  const today = riyadhToday();
  const wd = riyadhWeekday(new Date());
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNowMs(Date.now()), 60000); return () => clearInterval(t); }, []);
  const now = riyadhMinutes(new Date(nowMs));
  const q = useLoad(() => fetchMyTimetable(active?.schoolId ?? "", today), [active?.schoolId, today]);
  const lq = useLoad(() => fetchMyLessons(today), [today]);
  const dq = useLoad(() => (active?.schoolId ? fetchMyDuties(active.schoolId, today, addDays(today, 6)) : Promise.resolve([])), [active?.schoolId, today]);
  const byDay = useMemo(() => slotsByDay(q.data ?? []), [q.data]);
  const days = useMemo(() => [...new Set([...SCHOOL_DAYS, ...byDay.keys()])].sort((a, b) => a - b), [byDay]);
  const [day, setDay] = useState(SCHOOL_DAYS.includes(wd) ? wd : 0);
  const rows = byDay.get(day) ?? [];
  const isToday = day === wd;
  const dayISO = weekDate(today, wd, day);
  const lessonFor = (s: TeacherSlot) => (isToday ? (lq.data ?? []).find((l) => l.slot_id === s.id) : undefined);
  const focus = isToday ? upcoming(rows, now) : null;
  const weekStart = weekDate(today, wd, 0);
  const weekEnd = weekDate(today, wd, 4);
  const first = rows.length ? byStart(rows)[0] : null;
  const last = rows.length ? byStart(rows)[rows.length - 1] : null;

  const items = useMemo(() => {
    const sorted = byStart(rows);
    const out: ({ kind: "item"; item: TeacherSlot; index: number } | { kind: "break"; start: string; end: string; num: number } | { kind: "gap"; start: string; end: string; num: number })[] = [];
    sorted.forEach((r, i) => {
      out.push({ kind: "item", item: r, index: i });
      const n = sorted[i + 1];
      const end = toMinutes(r.end ?? null);
      const next = toMinutes(n?.start ?? null);
      if (n && end !== null && next !== null && next - end >= BREAK_MIN) {
        out.push({ kind: next - end >= 45 ? "gap" : "break", start: r.end as string, end: n.start as string, num: (r.sort || i + 1) + 1 });
      }
    });
    return out;
  }, [rows]);

  const slotRow = (s: TeacherSlot, index: number) => {
    const state = isToday ? timeState(s, now) : "none";
    const live = focus?.item.id === s.id && focus?.live;
    const lesson = lessonFor(s);
    const meta = [s.section.trim() ? tr("wp10.TeacherTimetable.23", { p0: shortSection(s.section) }) : "", s.room ? (s.room.includes("قاعة") ? s.room : tr("wp10.TeacherTimetable.24", { p0: s.room })) : ""].filter(Boolean).join(" · ");
    const inner = (
      <>
        <View style={st.period}>
          <AppText {...v5("card")} color={p.primary}>{s.sort || index + 1}</AppText>
          <AppText {...v5("micro")} color={p.text2}>{hm0(s.start)}</AppText>
        </View>
        <View style={[st.subjWell, { backgroundColor: live ? p.onPrimarySubtle : p.mint }]}>
          {s.subject.includes("رياض") ? <Calculator size={20} color={live ? p.onPrimary : p.primary} /> : <BookOpen size={20} color={live ? p.onPrimary : p.primary} />}
        </View>
        <View style={st.flex}>
          <AppText {...v5("card")} color={live ? p.onPrimary : p.ink} numberOfLines={1}>{s.subject}</AppText>
          <AppText {...v5("caption")} color={live ? p.onPrimaryMuted : p.text2} numberOfLines={1}>{meta}</AppText>
        </View>
        {live ? <Chip label={tr("wp10.TeacherTimetable.5")} tone="muted" /> : state === "done" ? <Chip label={tr("wp10.TeacherTimetable.4")} tone="muted" /> : <Chip label={tr("wp10.TeacherTimetable.26")} tone="blue" />}
      </>
    );
    if (live) {
      return (
        <Pressable key={s.id} onPress={() => (lesson ? onLesson(lesson) : undefined)} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherTimetable.9")}
          style={({ pressed }) => [st.liveCard, pressed && st.pressed]}>
          <View style={st.row}>{inner}</View>
          <View style={st.liveBtn}>
            <Check size={18} color={p.primary} />
            <AppText {...v5("label")} color={p.primary}>{tr("wp10.TeacherTimetable.9")}</AppText>
          </View>
        </Pressable>
      );
    }
    return (
      <Pressable key={s.id} disabled={!lesson} onPress={() => (lesson ? onLesson(lesson) : undefined)} accessibilityRole="button" accessibilityLabel={`${s.subject} ${s.section}`}
        style={({ pressed }) => [st.slot, pressed && lesson && st.pressed]}>
        {inner}
      </Pressable>
    );
  };

  return (
    <Page refresh={<RefreshControl refreshing={q.loading} onRefresh={() => { q.reload(); lq.reload(); dq.reload(); }} tintColor={p.primary} />}>
      <Head title={tr("wp10.TeacherShell.10")} subtitle={`${dayMonth(weekStart)} - ${dayMonth(weekEnd)}`}
        actions={<Pressable onPress={onBell} accessibilityRole="button" accessibilityLabel={tr("common.notifications")} style={({ pressed }) => [st.circle, pressed && st.pressed]}><Bell size={20} color={p.primary} /></Pressable>} />

      <View style={st.days} accessibilityRole="tablist" accessibilityLabel={tr("wp10.TeacherTimetable.17")}>
        {days.map((d) => {
          const on = d === day;
          const iso = weekDate(today, wd, d);
          return (
            <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={dayName(iso)}
              style={[st.day, on && { backgroundColor: p.primary, borderColor: p.primary }]}>
              <AppText {...v5("micro")} color={on ? p.onPrimaryMuted : p.text2} numberOfLines={1}>{dayName(iso)}</AppText>
              <AppText {...v5("numMd")} color={on ? p.onPrimary : p.ink}>{String(dayNum(iso))}</AppText>
              {on ? <View style={[st.dayDot, { backgroundColor: p.onPrimary }]} /> : null}
            </Pressable>
          );
        })}
      </View>

      <View style={st.summary}>
        <View style={[st.summaryWell, { backgroundColor: p.primary }]}><CalendarDays size={24} color={p.onPrimary} /></View>
        <View style={st.flex}>
          <AppText {...v5("h1")} color={p.ink} numberOfLines={1}>{`${dayName(dayISO)} ${dayMonth(dayISO)}`}</AppText>
          <AppText {...v5("caption")} color={p.text2} numberOfLines={1}>
            {rows.length ? tr("wp10.TeacherTimetable.18", { p0: rows.length, p1: `${hm0(first?.start ?? null)} ${tr("wp10.TeacherTimetable.1")}`, p2: `${hm0(last?.end ?? null)} ${tr("wp10.TeacherTimetable.1")}` }) : tr("wp10.TeacherTimetable.19")}
          </AppText>
        </View>
      </View>

      <Section title={tr("wp10.TeacherTimetable.20", { p0: dayName(dayISO) })} />

      <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.length} emptyTitle={tr("wp10.TeacherTimetable.16")} onRetry={q.reload}>
        {rows.length ? (
          <View style={st.list}>
            {items.map((it) => {
              if (it.kind === "break" || it.kind === "gap") {
                return (
                  <View key={`b${it.start}`} style={st.break}>
                    <View style={st.breakWell}><Clock3 size={16} color={p.text2} /></View>
                    <AppText {...v5("label")} color={p.text2} style={st.flex} numberOfLines={1}>{it.kind === "break" ? tr("wp10.TeacherTimetable.21") : tr("wp10.TeacherTimetable.22")}</AppText>
                    <AppText {...v5("caption")} color={p.muted}>{`${hm0(it.start)} - ${hm0(it.end)}`}</AppText>
                  </View>
                );
              }
              return slotRow(it.item, it.index);
            })}
          </View>
        ) : (
          <View style={st.empty}><AppText {...v5("caption")} color={p.text2} align="center">{tr("wp10.TeacherTimetable.27")}</AppText></View>
        )}
      </DataState>
    </Page>
  );
}

const mk = (p: TeacherPalette) => StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.88 },
  circle: { width: 46, height: 46, borderRadius: TRADIUS.control, backgroundColor: p.surface, borderWidth: 1, borderColor: p.hairline, alignItems: "center", justifyContent: "center" },
  days: { flexDirection: "row", gap: TSPACE.sm },
  day: { flex: 1, minWidth: 0, minHeight: 74, borderRadius: TRADIUS.tile, backgroundColor: p.surface, borderWidth: 1, borderColor: p.hairline, alignItems: "center", justifyContent: "center", gap: 2, paddingHorizontal: 2, paddingVertical: TSPACE.sm },
  dayDot: { width: 5, height: 5, borderRadius: 3, marginTop: 1 },
  summary: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, backgroundColor: p.surface, borderRadius: TRADIUS.card, borderWidth: 1, borderColor: p.hairline, padding: TSPACE.lg },
  summaryWell: { width: 56, height: 56, borderRadius: TRADIUS.tile, alignItems: "center", justifyContent: "center" },
  list: { gap: TSPACE.sm },
  row: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, minWidth: 0 },
  slot: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, backgroundColor: p.surface, borderRadius: TRADIUS.hero, borderWidth: 1, borderColor: p.hairline, padding: TSPACE.md },
  liveCard: { backgroundColor: p.primary, borderRadius: TRADIUS.hero, padding: TSPACE.md, gap: TSPACE.md },
  liveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: TSPACE.sm, minHeight: 46, borderRadius: TRADIUS.control, backgroundColor: p.surface },
  period: { alignItems: "center", justifyContent: "center", gap: 1, minWidth: 44, minHeight: 44, borderRadius: TRADIUS.tile, backgroundColor: p.mint },
  subjWell: { width: 44, height: 44, borderRadius: TRADIUS.tile, alignItems: "center", justifyContent: "center" },
  break: { flexDirection: "row", alignItems: "center", gap: TSPACE.sm, borderWidth: 1.5, borderStyle: "dashed", borderColor: p.dashed, borderRadius: TRADIUS.tile, paddingHorizontal: TSPACE.md, paddingVertical: TSPACE.sm },
  breakWell: { width: 30, height: 30, borderRadius: 15, backgroundColor: p.well, alignItems: "center", justifyContent: "center" },
  empty: { borderWidth: 1.5, borderStyle: "dashed", borderColor: p.dashed, borderRadius: TRADIUS.hero, padding: TSPACE.lg, backgroundColor: p.warm },
});
