import { ChevronNext } from "../../i18n/rtl";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Bell, BookOpen, CalendarDays, ClipboardList, MapPin, Search, ShieldCheck, UsersRound } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { Avatar } from "../../components/Avatar";
import { fetchConversations, fetchRooms, type Conversation } from "../../api/family";
import { fetchMyDuties, fetchMyLessons, fetchMyTimetable, fetchTeacherHomework, type Lesson } from "../../api/teacher";
import { fetchMaterials } from "../../api/collab";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { hm, riyadhToday } from "../../lib/studentData";
import { riyadhMinutes } from "../../lib/studentDay";
import { byStart, lessonProgress, timeState, upcoming, weekLoad } from "../../lib/teacherDay";
import { TRADIUS, TSPACE, useTeacherTokens, type TeacherPalette } from "../../theme/teacher";
import { t as tr, fmtDate, localeOf } from "../../i18n";
import { Chip, Head, Page, RowGroup, Section, Well, v5 } from "../../components/teacher/V5";
import { ErrorBoundary } from "../../components/ErrorBoundary";
import type { Sec } from "./teacherMenu";

/**
 * الرئيسية المعتمدة: ترويسة بالاسم والصورة، بطاقة «يومك» الزمردية (الحصة الجارية وحصص اليوم)،
 * بطاقة المناوبة الكهرمانية، ثلاثة أرقام لليوم، المهام اليومية في شبكة بنتو، وآخر المحادثات.
 * كل القيم من قراءات قائمة (la_my_lessons، adm_duty_list، my_conversations، homework_list، section_rooms_list)، والعرض فقط.
 */
type Props = {
  name: string;
  revision: number;
  onLesson: (l: Lesson) => void;
  onSec: (k: Sec) => void;
  onAll: () => void;
  onSchedule: () => void;
  onComm?: () => void;
};

const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
/** «الثاني / ب» ← «ثاني ب» لعرض مختصر داخل الشرائح. */
const shortSection = (section: string) => section.replace(/\s*\/\s*/g, " ").replace(/^ال/, "").trim();
const clock = (t: string | null) => hm(t).replace(/^0/, "");
const dayWord = (iso: string) => new Date(`${iso}T12:00:00+03:00`).toLocaleDateString(localeOf(undefined, true), { weekday: "long", timeZone: "Asia/Riyadh" });
const dayMonth = (iso: string) => new Date(`${iso}T12:00:00+03:00`).toLocaleDateString(localeOf(undefined, true), { day: "numeric", month: "long", timeZone: "Asia/Riyadh" });
const AVATAR_TONES: ("mint" | "amber" | "violet" | "blue")[] = ["mint", "amber", "violet", "blue"];
const riyadhClock = (ms: number) => new Date(ms + 3 * 3600_000).toISOString().slice(11, 19);
const minutesLeft = (end: string | null | undefined, ms: number) => (end ? Math.max(0, Math.round((Date.parse(`1970-01-01T${end}`) - Date.parse(`1970-01-01T${riyadhClock(ms)}`)) / 60000)) : null);

export function TeacherHome({ name, revision, onLesson, onSec, onAll, onSchedule, onComm }: Props) {
  const p = useTeacherTokens();
  const st = useMemo(() => mk(p), [p]);
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const org = active?.orgId ?? "";
  const today = riyadhToday();
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNowMs(Date.now()), 60000); return () => clearInterval(t); }, []);
  const now = riyadhMinutes(new Date(nowMs));

  const lq = useLoad(() => fetchMyLessons(today), [today, revision]);
  const dq = useLoad(() => (school ? fetchMyDuties(school, today, addDays(today, 4)) : Promise.resolve([])), [school, today]);
  const cq = useLoad(() => (school ? fetchConversations(school) : Promise.resolve([])), [school]);
  const hq = useLoad(() => (school ? fetchTeacherHomework(school, "homework") : Promise.resolve([])), [school]);
  const tq = useLoad(() => (school ? fetchTeacherHomework(school, "test") : Promise.resolve([])), [school]);
  const rq = useLoad(() => (school ? fetchRooms(school) : Promise.resolve([])), [school]);
  const ttq = useLoad(() => (school ? fetchMyTimetable(school, today) : Promise.resolve([])), [school, today]);
  const mq = useLoad(() => (org ? fetchMaterials(org, "", "", 1).then((r) => r.rows).catch(() => []) : Promise.resolve([])), [org]);

  const lessons = useMemo(() => byStart(lq.data ?? []), [lq.data]);
  const prog = lessonProgress(lessons);
  const live = lessons.find((l) => timeState(l, now) === "now") ?? null;
  const hero = live ?? upcoming(lessons, now)?.item ?? null;
  const next = live ? upcoming(lessons, now)?.item ?? null : null;
  const heroEnds = minutesLeft(hero?.end, nowMs);
  const unread = (cq.data ?? []).reduce((n, c) => n + (c.unread ?? 0), 0);
  const homework = [...(hq.data ?? []), ...(tq.data ?? [])];
  const toGrade = homework.reduce((n, h) => n + (h.to_grade ?? 0), 0);
  const graded = homework.filter((h) => h.status === "published" && !h.to_grade).length;
  const duty = (dq.data ?? []).find((d) => d.date === today && d.status !== "cancelled") ?? null;
  const dutyLeft = minutesLeft(duty?.end_time, nowMs);
  const rooms = rq.data ?? [];
  const posts = rooms.reduce((n, r) => n + (r.posts ?? 0), 0);
  const materials = (mq.data ?? []).length;
  const load = weekLoad(ttq.data ?? []);
  const first = (name ?? "").split(/\s+/)[0] ?? name;
  const recent = useMemo(() => [...(cq.data ?? [])].filter((c) => !c.archived).sort((a, b) => (b.last_at ?? "").localeCompare(a.last_at ?? "")).slice(0, 3), [cq.data]);
  const hwTotal = toGrade + graded;

  return (
    <Page refresh={<RefreshControl refreshing={lq.loading} onRefresh={() => { lq.reload(); dq.reload(); cq.reload(); hq.reload(); tq.reload(); rq.reload(); ttq.reload(); mq.reload(); }} tintColor={p.primary} />}>
      <Head
        title={name}
        subtitle={active?.schoolName ?? undefined}
        leading={<Avatar name={first} size={46} radius={TRADIUS.control} bg={p.mint} fg={p.primary} fontSize={18} />}
        actions={<>
          <Pressable onPress={() => (onComm ?? onAll)()} accessibilityRole="button" accessibilityLabel={tr("common.notifications")} style={({ pressed }) => [st.circle, pressed && st.pressed]}>
            <Bell size={20} color={p.primary} />
            {unread > 0 ? <View style={[st.dot, { backgroundColor: p.amber }]} /> : null}
          </Pressable>
          <Pressable onPress={onAll} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherShell.19")} style={({ pressed }) => [st.circle, pressed && st.pressed]}>
            <Search size={20} color={p.primary} />
          </Pressable>
        </>}
      />

      <ErrorBoundary>
        <View style={[st.hero, { backgroundColor: p.primary }]}>
          <View style={st.between}>
            <View style={st.heroChip}><CalendarDays size={13} color={p.onPrimary} /><AppText {...v5("micro")} color={p.onPrimary} numberOfLines={1}>{`${dayWord(today)} ${dayMonth(today)}`}</AppText></View>
            <View style={st.heroChip}><CalendarDays size={13} color={p.onPrimaryMuted} /><AppText {...v5("micro")} color={p.onPrimary} numberOfLines={1}>{tr("t5.yourDay")}</AppText></View>
          </View>

          {hero ? (
            <>
              <AppText {...v5("caption")} color={p.onPrimaryMuted}>{live ? tr("t5.current") : tr("t5.nextLesson")}</AppText>
              <View style={st.between}>
                <AppText {...v5("h1")} color={p.onPrimary} numberOfLines={1} style={st.flex}>{shortSection(hero.section)}</AppText>
                {live && heroEnds !== null ? <AppText {...v5("caption")} color={p.onPrimaryMuted}>{tr("t5.endsIn", { p0: heroEnds })}</AppText> : null}
              </View>
              <View style={st.chips}>
                {lessons.slice(0, 5).map((l) => {
                  const on = l === hero;
                  return (
                    <Pressable key={l.slot_id + (l.kind ?? "")} onPress={() => onLesson(l)} accessibilityRole="button" accessibilityLabel={`${shortSection(l.section)} ${hm(l.start)}`}
                      style={[st.heroChipCol, on && { backgroundColor: p.onPrimarySubtle }]}>
                      <AppText {...v5("micro")} color={on ? p.onPrimary : p.onPrimaryMuted} numberOfLines={1}>{hm(l.start)}</AppText>
                      <AppText {...v5("micro")} color={on ? p.onPrimary : p.onPrimaryMuted} numberOfLines={1}>{shortSection(l.section)}</AppText>
                    </Pressable>
                  );
                })}
              </View>
              <View style={st.heroDivider} />
              <View style={st.between}>
                <AppText {...v5("micro")} color={p.onPrimaryMuted} numberOfLines={1} style={st.flex}>
                  {next ? `${tr("t5.next")} · ${shortSection(next.section)} · ${hm(next.start)}${next.room ? ` · ${next.room}` : ""}` : tr("wp10.TeacherHome.21")}
                </AppText>
                <AppText {...v5("micro")} color={p.onPrimary} numberOfLines={1}>{tr("t5.prepOf", { p0: prog.done, p1: prog.total })}</AppText>
              </View>
            </>
          ) : (
            <Pressable onPress={onSchedule} accessibilityRole="button" style={st.heroEmpty}>
              <AppText {...v5("card")} color={p.onPrimary}>{tr("wp10.TeacherHome.20")}</AppText>
              <AppText {...v5("caption")} color={p.onPrimaryMuted}>{tr("wp10.TeacherHome.21")}</AppText>
            </Pressable>
          )}
        </View>

        {duty ? (
          <Pressable onPress={() => onSec("duties")} accessibilityRole="button" accessibilityLabel={duty.post} style={({ pressed }) => [st.duty, pressed && st.pressed]}>
            <Well icon={MapPin} tone="amber" size={44} />
            <View style={st.flex}>
              <AppText {...v5("label")} color={p.amberStrong} numberOfLines={1}>{`${tr("wp10.TeacherHome.28")} · ${duty.post}`}</AppText>
              <AppText {...v5("caption")} color={p.amberInk} numberOfLines={1}>{duty.start_time && duty.end_time ? `${clock(duty.start_time)} - ${clock(duty.end_time)}` : ""}</AppText>
            </View>
            {dutyLeft !== null ? (
              <View style={st.dutyLeft}>
                <Chip label={tr("wp10.TeacherHome.26")} tone="amber" dot />
                <AppText {...v5("micro")} color={p.amberInk} numberOfLines={1}>{tr("t5.leftMin", { p0: dutyLeft })}</AppText>
              </View>
            ) : null}
          </Pressable>
        ) : null}

        <View style={st.stats}>
          <View style={st.stat}><AppText {...v5("numMd")} color={p.ink}>{lq.loading && !lq.data ? "…" : lessons.length}</AppText><AppText {...v5("micro")} color={p.text2} align="center" numberOfLines={2}>{tr("t5.todayLessons")}</AppText></View>
          <View style={st.stat}><AppText {...v5("numMd")} color={p.ink}>{hq.loading && !hq.data ? "…" : toGrade}</AppText><AppText {...v5("micro")} color={p.text2} align="center" numberOfLines={2}>{tr("t5.awaitingGrade")}</AppText></View>
          <View style={st.stat}><AppText {...v5("numMd")} color={p.ink}>{cq.loading && !cq.data ? "…" : unread}</AppText><AppText {...v5("micro")} color={p.text2} align="center" numberOfLines={2}>{tr("t5.unreadMsgs")}</AppText></View>
        </View>

        <Section title={tr("t5.dailyTasks")} />
        <View style={st.bento}>
          <Pressable onPress={() => onSec("classrooms")} accessibilityRole="button" accessibilityLabel={tr("wp10.teacherMenu.5")} style={({ pressed }) => [st.bentoCard, pressed && st.pressed]}>
            <Chip label={tr("wp10.teacherMenu.5")} icon={BookOpen} />
            <View style={st.bentoNum}><AppText {...v5("numXL")} color={p.ink}>{rooms.length}</AppText><AppText {...v5("caption")} color={p.text2}>{tr("t5.sectionsUnit")}</AppText></View>
            <AppText {...v5("micro")} color={p.muted} numberOfLines={1}>{tr("t5.postsLine", { p0: posts, p1: load.weekly })}</AppText>
          </Pressable>
          <Pressable onPress={() => onSec("duties")} accessibilityRole="button" accessibilityLabel={tr("wp10.teacherMenu.9")} style={({ pressed }) => [st.bentoCard, pressed && st.pressed]}>
            <Chip label={tr("wp10.teacherMenu.9")} icon={ShieldCheck} />
            <View style={st.bentoNum}><AppText {...v5("numXL")} color={p.ink}>{(dq.data ?? []).filter((d) => d.status !== "cancelled").length}</AppText><AppText {...v5("caption")} color={p.text2}>{tr("t5.dutiesUnit")}</AppText></View>
            <AppText {...v5("micro")} color={p.muted} numberOfLines={1}>{duty ? `${duty.post} · ${duty.start_time ? clock(duty.start_time) : ""}` : tr("wp10.TeacherHome.39")}</AppText>
          </Pressable>
          {org ? (
            <Pressable onPress={() => onSec("collab")} accessibilityRole="button" accessibilityLabel={tr("wp10.teacherMenu.19")} style={({ pressed }) => [st.bentoCard, pressed && st.pressed]}>
              <Chip label={tr("wp10.teacherMenu.19")} icon={UsersRound} />
              <View style={st.bentoNum}><AppText {...v5("numXL")} color={p.ink}>{materials}</AppText><AppText {...v5("caption")} color={p.text2}>{tr("t5.materialsUnit")}</AppText></View>
              <AppText {...v5("micro")} color={p.muted} numberOfLines={1}>{tr("wp10.teacherMenu.20")}</AppText>
            </Pressable>
          ) : null}
          <Pressable onPress={() => onSec("homework")} accessibilityRole="button" accessibilityLabel={tr("wp10.teacherMenu.3")} style={({ pressed }) => [st.bentoCard, pressed && st.pressed]}>
            <Chip label={tr("wp10.teacherMenu.3")} icon={ClipboardList} />
            <View style={st.bentoNum}><AppText {...v5("numXL")} color={p.ink}>{homework.length}</AppText><AppText {...v5("caption")} color={p.text2}>{tr("t5.tasksUnit")}</AppText></View>
            <View style={st.bar}><View style={[st.barFill, { backgroundColor: p.primary, width: `${hwTotal ? (graded / hwTotal) * 100 : 0}%` }]} /></View>
            <AppText {...v5("micro")} color={p.muted} numberOfLines={1}>{tr("t5.hwLine", { p0: toGrade, p1: graded })}</AppText>
          </Pressable>
        </View>

        {recent.length ? (
          <>
            <Section title={tr("t5.latest")} end={<Pressable onPress={() => (onComm ?? onAll)()} accessibilityRole="button" style={st.linkRow}><AppText {...v5("caption")} color={p.text2}>{tr("t5.all")}</AppText><ChevronNext size={14} color={p.text2} /></Pressable>} />
            <RowGroup>
              {recent.map((c, i) => <RecentRow key={c.id} c={c} first={i === 0} p={p} onPress={() => (onComm ?? onAll)()} />)}
            </RowGroup>
          </>
        ) : null}
      </ErrorBoundary>
    </Page>
  );
}

const RecentRow: React.FC<{ c: Conversation; first: boolean; p: TeacherPalette; onPress: () => void }> = ({ c, first, p, onPress }) => {
  const st = useMemo(() => mk(p), [p]);
  const tone = AVATAR_TONES[(c.title ?? "?").length % AVATAR_TONES.length]!;
  const bg = tone === "amber" ? p.amberWash : tone === "violet" ? p.violetWash : tone === "blue" ? p.blueWash : p.mint;
  const fg = tone === "amber" ? p.amberInk : tone === "violet" ? p.violet : tone === "blue" ? p.blue : p.primary;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={c.title ?? ""} style={({ pressed }) => [st.recent, !first && st.recentDiv, pressed && st.pressed]}>
      <View style={[st.recentAv, { backgroundColor: bg }]}><AppText {...v5("card")} color={fg}>{(c.title ?? "?").trim().charAt(0)}</AppText></View>
      <View style={st.flex}>
        <View style={st.recentTop}>
          <AppText {...v5("label")} color={p.ink} numberOfLines={1} style={st.shrink}>{c.title ?? ""}</AppText>
          {c.student_name ? <Chip label={c.student_name} tone="muted" /> : null}
        </View>
        <AppText {...v5("caption")} color={p.text2} numberOfLines={1}>{c.last_body ?? ""}</AppText>
      </View>
      <View style={st.recentEnd}>
        <AppText {...v5("micro")} color={p.muted} numberOfLines={1}>{c.last_at ? fmtDate(c.last_at, { hour: "numeric", minute: "2-digit" }) : ""}</AppText>
        {c.unread ? <View style={[st.unread, { backgroundColor: p.primary }]}><AppText {...v5("micro")} color={p.onPrimary}>{String(c.unread)}</AppText></View> : null}
      </View>
    </Pressable>
  );
};

const mk = (p: TeacherPalette) => StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.86 },
  circle: { width: 46, height: 46, borderRadius: TRADIUS.control, backgroundColor: p.surface, borderWidth: 1, borderColor: p.hairline, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", top: 9, start: 9, width: 9, height: 9, borderRadius: 5 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: TSPACE.sm, minWidth: 0 },
  hero: { borderRadius: TRADIUS.card, padding: TSPACE.lg, gap: TSPACE.sm },
  heroChip: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: p.onPrimarySubtle, borderRadius: TRADIUS.chip, paddingHorizontal: TSPACE.sm, paddingVertical: 5, flexShrink: 1 },
  chips: { flexDirection: "row", gap: 6, marginTop: TSPACE.xs },
  heroChipCol: { flex: 1, minWidth: 0, alignItems: "center", gap: 1, borderRadius: TRADIUS.control - 2, paddingVertical: 6, paddingHorizontal: 2 },
  heroDivider: { height: 1, backgroundColor: p.onPrimarySubtle, marginVertical: TSPACE.xs },
  heroEmpty: { gap: TSPACE.xs, paddingVertical: TSPACE.sm },
  duty: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, backgroundColor: p.amberWash, borderRadius: TRADIUS.hero, padding: TSPACE.md },
  dutyLeft: { alignItems: "flex-end", gap: 3 },
  stats: { flexDirection: "row", gap: TSPACE.sm },
  stat: { flex: 1, minWidth: 0, backgroundColor: p.surface, borderRadius: TRADIUS.tile, borderWidth: 1, borderColor: p.hairline, paddingVertical: TSPACE.md, paddingHorizontal: TSPACE.xs, alignItems: "center", gap: 2 },
  bento: { flexDirection: "row", flexWrap: "wrap", gap: TSPACE.md },
  bentoCard: { flexGrow: 1, flexBasis: "46%", maxWidth: "48%", backgroundColor: p.surface, borderRadius: TRADIUS.hero, borderWidth: 1, borderColor: p.hairline, padding: TSPACE.md, gap: TSPACE.sm, minHeight: 132, justifyContent: "space-between" },
  bentoNum: { flexDirection: "row", alignItems: "baseline", gap: 6, justifyContent: "flex-end" },
  bar: { height: 7, borderRadius: 4, backgroundColor: p.trackOff, overflow: "hidden" },
  barFill: { height: 7, borderRadius: 4 },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  recent: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, paddingHorizontal: TSPACE.md, paddingVertical: TSPACE.md, minHeight: 72 },
  recentDiv: { borderTopWidth: 1, borderTopColor: p.hairline },
  recentAv: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  recentTop: { flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 },
  recentEnd: { alignItems: "flex-end", gap: 4 },
  unread: { minWidth: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
});
