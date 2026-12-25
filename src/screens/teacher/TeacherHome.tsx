import { ChevronNext } from "../../i18n/rtl";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, ChevronDown, ClipboardCheck, ClipboardList, Mail, Megaphone, UsersRound, type LucideIcon } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { ThemedStatusBar } from "../../theme/ThemeProvider";
import { fetchConversations } from "../../api/family";
import { fetchMyDuties, fetchMyLessons, fetchMyMeetings, fetchMyTasks, fetchMyTimetable, type Lesson } from "../../api/teacher";
import { fetchMyProfile } from "../../api/profile";
import { Avatar } from "../../components/Avatar";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { pressScale } from "../../lib/motion";
import { hm, riyadhToday } from "../../lib/studentData";
import { riyadhMinutes } from "../../lib/studentDay";
import { byStart, lessonProgress, timeState, upcoming, weekLoad } from "../../lib/teacherDay";
import { TSPACE, TTYPE, TRADIUS, TELEVATION, useTeacherTokens, type TeacherPalette, type TeacherTypeName } from "../../theme/teacher";
import { t as tr, localeOf } from "../../i18n";
import { GROUPS, SEC, type Sec } from "./teacherMenu";

/**
 * شاشة المعلم الرئيسية بالتصميم المعتمد (v4): ترويسة متدرجة، بطاقتا تحضير اليوم والمناوبة،
 * صف «يحتاج إجراء»، ثم حصص اليوم (الحصة الجارية كبيرة، والقادمة بالترتيب، والمنتهية مطوية).
 * العرض فقط: نفس قراءات la_my_lessons وadm_* المستخدمة في الشل، بلا أي تغيير في المنطق أو الصلاحيات.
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

const lessonTitle = (l: Lesson) => (l.kind === "daily" ? tr("wp10.TeacherHome.1") : l.subject);
const meridiem = (start: string) => (Number(start.slice(0, 2)) < 12 ? tr("time.am") : tr("time.pm"));
const lessonMeta = (l: Lesson) => [l.room ? tr("wp10.TeacherSections.26", { p0: l.room }) : "", l.total ? tr("wp10.TeacherSections.25", { p0: l.total }) : ""].filter(Boolean).join(" · ");
/** صفوف من عمودين متساويين: لا تتجاوز البطاقة جارتها ولا يتسرب نصها. */
const chunk2 = <T,>(arr: readonly T[]): T[][] => arr.reduce<T[][]>((acc, v, i) => { if (i % 2 === 0) acc.push([v]); else acc[acc.length - 1]!.push(v); return acc; }, []);
const weekDay = (iso: string) => new Date(iso).toLocaleDateString(localeOf(undefined, true), { weekday: "long", timeZone: "Asia/Riyadh" });
const clockAt = (iso: string) => hm(new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(11, 16));
/** مختصر أنماط السلّم الطباعي في prop واحد لـ AppText. */
const tx = (v: TeacherTypeName) => ({ weight: TTYPE[v].weight, style: { fontSize: TTYPE[v].size, lineHeight: TTYPE[v].line } });

export function TeacherHome({ name, revision, onLesson, onSec, onAll, onSchedule, onComm }: Props) {
  const p = useTeacherTokens();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const st = use_st(p);
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const today = riyadhToday();
  const [clock, setClock] = useState(() => Date.now());
  const [openEnded, setOpenEnded] = useState(false);
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 60000); return () => clearInterval(t); }, []);
  const now = riyadhMinutes(new Date(clock));

  const q = useLoad(() => fetchMyLessons(today), [today, revision]);
  const d = useLoad(() => (school ? fetchMyDuties(school, today, today) : Promise.resolve([])), [school, today]);
  const cq = useLoad(() => (school ? fetchConversations(school) : Promise.resolve([])), [school]);
  const mq = useLoad(() => (school ? fetchMyMeetings(school) : Promise.resolve([])), [school]);
  const tq = useLoad(() => (school ? fetchMyTasks(school) : Promise.resolve([])), [school]);
  const pq = useLoad(() => fetchMyProfile(school), [school]);
  const ttq = useLoad(() => (school ? fetchMyTimetable(school, today) : Promise.resolve([])), [school, today]);
  const load = weekLoad(ttq.data ?? []);
  const subject = (pq.data?.section ?? "").trim();

  const lessons = useMemo(() => byStart(q.data ?? []), [q.data]);
  const prog = lessonProgress(lessons);
  const duty = (d.data ?? []).find((x) => x.status !== "cancelled");
  const live = lessons.find((l) => timeState(l, now) === "now") ?? null;
  const hero = live ?? upcoming(lessons, now)?.item ?? null;
  const rest = lessons.filter((l) => l !== hero && timeState(l, now) !== "done");
  const ended = lessons.filter((l) => timeState(l, now) === "done");
  const endedRange = ended.length ? tr("wp10.TeacherHome.29", { p0: hm(ended[0]!.start), p1: hm(ended[ended.length - 1]!.end ?? null) }) : "";
  const first = (name ?? "").split(/\s+/)[0] ?? name;

  const unread = (cq.data ?? []).reduce((n, c) => n + (c.unread ?? 0), 0);
  const nowIso = new Date(clock).toISOString();
  const meet = (mq.data ?? []).filter((m) => m.status === "scheduled" && m.starts_at >= nowIso).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
  const openTasks = (tq.data ?? []).filter((t) => t.status === "new" || t.status === "returned");
  const actions: { key: string; icon: LucideIcon; tint: string; ink: string; badge?: number; title: string; sub: string; onPress: () => void }[] = [];
  if (unread > 0) actions.push({ key: "msg", icon: Mail, tint: p.dangerWash, ink: p.dangerInk, badge: unread, title: tr("wp10.TeacherHome.33"), sub: tr("wp10.TeacherComm.1"), onPress: () => (onComm ?? onAll)() });
  if (meet) actions.push({ key: "meet", icon: UsersRound, tint: p.amberWash, ink: p.amberInk, title: tr("wp10.TeacherHome.34", { p0: weekDay(meet.starts_at) }), sub: `${clockAt(meet.starts_at)} · ${meet.title}`, onPress: () => onSec("meetings") });
  if (openTasks.length) actions.push({ key: "task", icon: ClipboardList, tint: p.mint, ink: p.primary, badge: openTasks.length, title: tr("wp10.teacherMenu.7"), sub: tr("wp10.TeacherHome.35"), onPress: () => onSec("tasks") });

  return (
    <ScrollView style={st.screen} contentContainerStyle={st.content} refreshControl={<RefreshControl refreshing={q.loading} onRefresh={() => { q.reload(); d.reload(); cq.reload(); mq.reload(); tq.reload(); }} tintColor={p.primary} />}>
      <ThemedStatusBar />

      <LinearGradient colors={[p.headerFrom, p.headerTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[st.header, { paddingTop: insets.top + TSPACE.md }]}>
        <View style={st.headerRow}>
          <View style={st.avatar}><Avatar name={first} size={52} radius={TRADIUS.tile} bg={p.onPrimarySubtle} fg={p.onPrimary} fontSize={20} /></View>
          <View style={st.headerText}>
            <AppText {...tx("greet")} color={p.onPrimary} numberOfLines={1} accessibilityRole="header">{tr("wp10.TeacherHome.2", { p0: first })}</AppText>
            <AppText {...tx("greetSub")} color={p.onPrimaryMuted} numberOfLines={1}>{tr("wp10.TeacherHome.3")}</AppText>
          </View>
          <Pressable onPress={() => (onComm ?? onAll)()} accessibilityRole="button" accessibilityLabel={tr("common.notifications")} style={({ pressed }) => [st.bell, pressed && st.pressedDim]}>
            <Bell size={22} color={p.onPrimary} />
            {unread > 0 ? <View style={st.bellDot} /> : null}
          </Pressable>
        </View>
      </LinearGradient>

      <View style={st.body}>
        <View style={st.idCard}>
          <View style={st.idRow}>
            <Avatar name={name} size={58} radius={TRADIUS.tile} bg={p.mint} fg={p.primary} fontSize={22} />
            <View style={st.flex}>
              <AppText {...tx("h1")} color={p.ink} numberOfLines={1}>{name}</AppText>
              <AppText {...tx("caption")} color={p.text2} numberOfLines={1}>{[subject, active?.schoolName].filter(Boolean).join(" · ")}</AppText>
            </View>
          </View>
          <View style={st.idStats}>
            <View style={st.idStat}>
              <AppText {...tx("numMd")} color={p.primary}>{ttq.loading && !ttq.data ? "…" : load.weekly}</AppText>
              <AppText {...tx("micro")} color={p.text2} numberOfLines={1}>{tr("wp10.TeacherAccount.7")}</AppText>
            </View>
            <View style={st.idDivider} />
            <View style={st.idStat}>
              <AppText {...tx("numMd")} color={p.primary}>{ttq.loading && !ttq.data ? "…" : load.sections.length}</AppText>
              <AppText {...tx("micro")} color={p.text2} numberOfLines={1}>{tr("wp10.TeacherAccount.9")}</AppText>
            </View>
          </View>
        </View>

        <View style={st.pair}>
          <LinearGradient colors={[p.surface, p.surfaceTint]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.progCard}>
            <View style={st.rowBetween}>
              <View style={st.chip}>
                <ClipboardCheck size={13} color={p.primary} />
                <AppText {...tx("micro")} color={p.primary} numberOfLines={1}>{tr("wp10.TeacherHome.4")}</AppText>
              </View>
              <AppText {...tx("micro")} color={p.muted} numberOfLines={1}>{`${weekDay(`${today}T12:00:00+03:00`)} ${new Date(`${today}T12:00:00+03:00`).toLocaleDateString(localeOf(undefined, true), { day: "numeric", month: "long", timeZone: "Asia/Riyadh" })}`}</AppText>
            </View>
            <View style={st.numRow}>
              <AppText {...tx("numXL")} color={p.ink}>{q.loading && !q.data ? "…" : prog.done}</AppText>
              <AppText {...tx("caption")} color={p.emerald}>{tr("wp10.TeacherHome.5")}{prog.total}</AppText>
            </View>
            <AppText {...tx("caption")} color={p.text2}>{tr("wp10.TeacherHome.31")}</AppText>
            <View style={st.segs} accessibilityRole="progressbar" accessibilityLabel={tr("wp10.TeacherHome.7")} accessibilityValue={{ min: 0, max: 100, now: Math.round(prog.ratio * 100) }}>
              {(prog.total ? Array.from({ length: prog.total }) : [0]).slice(0, 8).map((_, i) => (
                <View key={i} style={[st.seg, { backgroundColor: i < prog.done ? p.emerald : p.trackOff }]} />
              ))}
            </View>
            <View style={st.rowBetween}>
              <AppText {...tx("label")} color={p.emerald}>{`${Math.round(prog.ratio * 100)}%`}</AppText>
              <AppText {...tx("micro")} color={p.muted}>{tr("wp10.TeacherHome.30", { p0: Math.max(prog.total - prog.done, 0) })}</AppText>
            </View>
          </LinearGradient>

          <Pressable onPress={() => onSec("duties")} accessibilityRole="button" accessibilityLabel={duty ? tr("wp10.TeacherHome.9", { p0: duty.post }) : tr("wp10.TeacherHome.28")}
            style={({ pressed }) => [st.dutyCard, pressed && st.pressedDim, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
            <View style={st.rowBetween}>
              {duty ? <View style={st.nowPill}><View style={st.nowDot} /><AppText {...tx("micro")} color={p.onPrimary}>{tr("wp10.TeacherHome.26")}</AppText></View> : <View />}
              <View style={st.dutyWell}><Megaphone size={20} color={p.amberStrong} /></View>
            </View>
            <View style={st.dutyText}>
              <AppText {...tx("micro")} color={p.amberInk}>{tr("wp10.TeacherHome.28")}</AppText>
              <AppText {...tx("h2")} color={p.amberStrong} numberOfLines={2}>{duty ? duty.post : tr("wp10.TeacherHome.39")}</AppText>
              {duty ? <AppText {...tx("caption")} color={p.amberInk} numberOfLines={2}>{duty.start_time && duty.end_time ? tr("wp10.TeacherHome.29", { p0: hm(duty.start_time), p1: hm(duty.end_time) }) : ""}</AppText> : null}
            </View>
            {duty ? (
              <View style={st.rowBetween}>
                <AppText {...tx("label")} color={p.amberStrong} numberOfLines={1}>{tr("wp10.TeacherHome.10")}</AppText>
                <ChevronNext size={18} color={p.amberStrong} />
              </View>
            ) : null}
          </Pressable>
        </View>

        {actions.length ? (
          <>
            <View style={st.section}>
              <AppText {...tx("h1")} color={p.ink} accessibilityRole="header">{tr("wp10.TeacherHome.40")}</AppText>
              <AppText {...tx("micro")} color={p.muted}>{tr("wp10.TeacherHome.32", { p0: actions.length })}</AppText>
            </View>
            <View style={st.actions}>
              {actions.map((a) => (
                <Pressable key={a.key} onPress={a.onPress} accessibilityRole="button" accessibilityLabel={`${a.title} ${a.sub}`}
                  style={({ pressed }) => [st.actionCard, pressed && st.pressedDim, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
                  <View style={[st.actionWell, { backgroundColor: a.tint }]}>
                    <a.icon size={20} color={a.ink} />
                    {a.badge ? <View style={st.badge}><AppText {...tx("micro")} color={p.onPrimary}>{a.badge}</AppText></View> : null}
                  </View>
                  <AppText {...tx("label")} color={p.ink} align="center" numberOfLines={2}>{a.title}</AppText>
                  <AppText {...tx("micro")} color={p.muted} align="center" numberOfLines={1}>{a.sub}</AppText>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <View style={st.section}>
          <AppText {...tx("h1")} color={p.ink} accessibilityRole="header">{tr("wp10.TeacherHome.19")}</AppText>
          <Pressable onPress={onSchedule} accessibilityRole="button" accessibilityLabel={tr("wp10.TeacherHome.36")} hitSlop={8} style={st.linkRow}>
            <AppText {...tx("caption")} color={p.text2}>{tr("wp10.TeacherHome.36")}</AppText>
            <ChevronNext size={16} color={p.text2} />
          </Pressable>
        </View>

        <DataState loading={q.loading && !q.data} error={q.error} empty={false} onRetry={q.reload}>
          {!lessons.length && !q.loading ? (
            <Pressable onPress={onSchedule} accessibilityRole="button" style={st.empty}>
              <AppText {...tx("card")} color={p.ink}>{tr("wp10.TeacherHome.20")}</AppText>
              <AppText {...tx("caption")} color={p.text2}>{tr("wp10.TeacherHome.21")}</AppText>
            </Pressable>
          ) : null}

          {hero ? (
            <Pressable onPress={() => onLesson(hero)} accessibilityRole="button" accessibilityLabel={`${lessonTitle(hero)} ${hero.section}`}
              style={({ pressed }) => [st.hero, pressed && { backgroundColor: p.heroPressed }, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
              <View style={st.heroTop}>
                <View style={st.heroTime}>
                  <AppText {...tx("numMd")} color={p.onPrimary}>{hm(hero.start)}</AppText>
                  <AppText {...tx("micro")} color={p.onPrimaryMuted}>{meridiem(hero.start)}</AppText>
                </View>
                <View style={st.flex}>
                  <AppText {...tx("card")} color={p.onPrimary} numberOfLines={2}>{`${lessonTitle(hero)} · ${hero.section}`}</AppText>
                  <AppText {...tx("caption")} color={p.onPrimaryMuted} numberOfLines={2}>{[lessonMeta(hero), hero.substitute ? tr("wp10.TeacherHome.14") : ""].filter(Boolean).join(" · ")}</AppText>
                </View>
                <View style={st.livePill}>
                  {live ? <View style={st.nowDot} /> : null}
                  <AppText {...tx("micro")} color={p.onPrimary} numberOfLines={1}>{live ? tr("wp10.TeacherHome.26") : tr("wp10.TeacherSections.129")}</AppText>
                </View>
              </View>
              <View style={st.heroBtn}>
                <ChevronNext size={18} color={p.primary} />
                <AppText {...tx("label")} color={p.primary} numberOfLines={1}>{tr("wp10.TeacherTimetable.9")}</AppText>
              </View>
            </Pressable>
          ) : null}

          <View style={st.list}>
            {rest.map((l, i) => (
              <Pressable key={l.slot_id + (l.kind ?? "")} onPress={() => onLesson(l)} accessibilityRole="button" accessibilityLabel={`${lessonTitle(l)} ${l.section}`}
                style={({ pressed }) => [st.lesson, pressed && st.pressedDim, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
                <View style={st.lessonTime}>
                  <AppText {...tx("timeSm")} color={p.ink}>{hm(l.start)}</AppText>
                  <AppText {...tx("micro")} color={p.muted}>{meridiem(l.start)}</AppText>
                </View>
                <View style={[st.lessonBar, { backgroundColor: i === 0 ? p.amber : p.mintStrong }]} />
                <View style={st.flex}>
                  <AppText {...tx("card")} color={p.ink} numberOfLines={1}>{`${lessonTitle(l)} · ${l.section}`}</AppText>
                  <AppText {...tx("caption")} color={p.text2} numberOfLines={1}>{lessonMeta(l)}</AppText>
                </View>
                {i === 0 ? <View style={st.amberChip}><AppText {...tx("micro")} color={p.amberInk} numberOfLines={1}>{tr("wp10.TeacherSections.129")}</AppText></View> : null}
              </Pressable>
            ))}
          </View>

          {ended.length ? (
            <View style={st.endedWrap}>
              <Pressable onPress={() => setOpenEnded((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: openEnded }} accessibilityLabel={tr("wp10.TeacherHome.37")} style={st.ended}>
                <View style={{ transform: [{ rotate: openEnded ? "180deg" : "0deg" }] }}><ChevronDown size={18} color={p.muted} /></View>
                <AppText {...tx("caption")} color={p.text2} numberOfLines={1}>
                  <AppText {...tx("body")} color={p.ink}>{tr("wp10.TeacherHome.37")}</AppText>{`  ${endedRange}`}
                </AppText>
              </Pressable>
              {openEnded ? (
                <View style={st.list}>
                  {ended.map((l) => (
                    <Pressable key={`e${l.slot_id}`} onPress={() => onLesson(l)} accessibilityRole="button" accessibilityLabel={`${lessonTitle(l)} ${l.section}`} style={st.endedRow}>
                      <AppText {...tx("timeSm")} color={p.text2}>{hm(l.start)}</AppText>
                      <View style={st.flex}>
                        <AppText {...tx("body")} color={p.ink} numberOfLines={1}>{`${lessonTitle(l)} · ${l.section}`}</AppText>
                        <AppText {...tx("micro")} color={p.muted} numberOfLines={1}>{lessonMeta(l)}</AppText>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </DataState>

        <View style={st.svcWrap}>
          {GROUPS.map((g) => (
            <View key={g.title} style={st.svcGroup}>
              <View style={st.section}>
                <AppText {...tx("h1")} color={p.ink} accessibilityRole="header">{g.title}</AppText>
              </View>
              {chunk2(g.keys).map((row) => (
                <View key={row.join("-")} style={st.svcRow}>
                  {row.map((k) => {
                    const it = SEC[k];
                    const Icon = it.icon;
                    return (
                      <Pressable key={k} onPress={() => onSec(k)} accessibilityRole="button" accessibilityLabel={it.label}
                        style={({ pressed }) => [st.svcTile, pressed && st.pressedDim, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
                        <View style={st.svcWell}><Icon size={18} color={p.primary} /></View>
                        <AppText {...tx("label")} color={p.ink} numberOfLines={1}>{it.label}</AppText>
                        <AppText {...tx("micro")} color={p.muted} numberOfLines={2}>{it.hint}</AppText>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const mk_st = (p: TeacherPalette) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: p.canvas },
  content: { paddingBottom: TSPACE.xxxl },
  flex: { flex: 1 },
  header: { paddingHorizontal: TSPACE.lg, paddingBottom: TSPACE.xl, borderBottomLeftRadius: TRADIUS.card, borderBottomRightRadius: TRADIUS.card },
  headerRow: { flexDirection: "row", alignItems: "center", gap: TSPACE.md },
  headerText: { flex: 1, minWidth: 0, gap: 2 },
  avatar: { width: 52, height: 52, borderRadius: TRADIUS.tile, backgroundColor: p.onPrimarySubtle, borderWidth: 1, borderColor: p.onPrimarySubtle, alignItems: "center", justifyContent: "center" },
  bell: { width: 52, height: 52, borderRadius: TRADIUS.tile, borderWidth: 1.5, borderColor: p.onPrimarySubtle, backgroundColor: p.onPrimarySubtle, alignItems: "center", justifyContent: "center" },
  bellDot: { position: "absolute", top: 11, start: 11, width: 10, height: 10, borderRadius: 5, backgroundColor: p.amber },
  pressedDim: { opacity: 0.85 },
  body: { paddingHorizontal: TSPACE.lg, paddingTop: TSPACE.lg, gap: TSPACE.lg },
  pair: { flexDirection: "row", alignItems: "stretch", gap: TSPACE.md },
  progCard: { flex: 1, minWidth: 0, borderRadius: TRADIUS.hero, padding: TSPACE.lg, gap: TSPACE.sm, ...TELEVATION.card },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: p.mint, borderRadius: TRADIUS.chip, paddingHorizontal: TSPACE.sm, paddingVertical: 4, flexShrink: 1 },
  numRow: { flexDirection: "row", alignItems: "baseline", gap: TSPACE.xs },
  segs: { flexDirection: "row", gap: 5, marginTop: TSPACE.xs },
  seg: { flex: 1, height: 8, borderRadius: TRADIUS.chip },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: TSPACE.sm, minWidth: 0 },
  dutyCard: { flex: 1, minWidth: 0, backgroundColor: p.amberWash, borderRadius: TRADIUS.hero, padding: TSPACE.lg, gap: TSPACE.sm, justifyContent: "space-between", ...TELEVATION.card },
  nowPill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: p.primary, borderRadius: TRADIUS.chip, paddingHorizontal: TSPACE.sm, paddingVertical: 3 },
  nowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: p.mint },
  dutyWell: { width: 40, height: 40, borderRadius: 20, backgroundColor: p.amberSoft, alignItems: "center", justifyContent: "center" },
  dutyText: { gap: 2 },
  section: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: TSPACE.sm },
  idCard: { backgroundColor: p.surface, borderRadius: TRADIUS.hero, borderWidth: 1, borderColor: p.hairline, padding: TSPACE.lg, gap: TSPACE.md, ...TELEVATION.card },
  idRow: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, minWidth: 0 },
  idStats: { flexDirection: "row", alignItems: "center", gap: TSPACE.lg, borderTopWidth: 1, borderTopColor: p.hairline, paddingTop: TSPACE.md },
  idStat: { flex: 1, minWidth: 0, gap: 2 },
  idDivider: { width: 1, alignSelf: "stretch", backgroundColor: p.hairline },
  svcWrap: { gap: TSPACE.lg },
  svcGroup: { gap: TSPACE.sm },
  svcRow: { flexDirection: "row", gap: TSPACE.md },
  svcTile: { flex: 1, minWidth: 0, backgroundColor: p.surface, borderRadius: TRADIUS.tile, borderWidth: 1, borderColor: p.hairline, padding: TSPACE.md, gap: 4, ...TELEVATION.card },
  svcWell: { width: 34, height: 34, borderRadius: 12, backgroundColor: p.mint, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  actions: { flexDirection: "row", gap: TSPACE.sm },
  actionCard: { flex: 1, backgroundColor: p.surface, borderRadius: TRADIUS.tile, padding: TSPACE.sm + 2, alignItems: "center", gap: TSPACE.xs, borderWidth: 1, borderColor: p.hairline, ...TELEVATION.card },
  actionWell: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: -5, start: -5, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: p.danger, alignItems: "center", justifyContent: "center" },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  empty: { borderWidth: 1.5, borderStyle: "dashed", borderColor: p.dashed, borderRadius: TRADIUS.hero, padding: TSPACE.lg, gap: TSPACE.xs, backgroundColor: p.warm },
  hero: { backgroundColor: p.hero, borderRadius: TRADIUS.hero, padding: TSPACE.lg, gap: TSPACE.md, ...TELEVATION.hero },
  heroTop: { flexDirection: "row", alignItems: "center", gap: TSPACE.md },
  heroTime: { alignItems: "center" },
  livePill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: p.onPrimarySubtle, borderRadius: TRADIUS.chip, paddingHorizontal: TSPACE.sm, paddingVertical: 4 },
  heroBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: TSPACE.sm, backgroundColor: p.surface, borderRadius: TRADIUS.control, minHeight: 48 },
  list: { gap: TSPACE.md },
  lesson: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, backgroundColor: p.surface, borderRadius: TRADIUS.tile, padding: TSPACE.md + 2, borderWidth: 1, borderColor: p.hairline, ...TELEVATION.card },
  lessonTime: { alignItems: "center", minWidth: 42 },
  lessonBar: { width: 3, height: 34, borderRadius: 2 },
  amberChip: { backgroundColor: p.amberWash, borderRadius: TRADIUS.chip, paddingHorizontal: TSPACE.sm, paddingVertical: 3 },
  endedWrap: { gap: TSPACE.sm },
  ended: { flexDirection: "row", alignItems: "center", gap: TSPACE.sm, borderWidth: 1, borderStyle: "dashed", borderColor: p.dashed, borderRadius: TRADIUS.tile, padding: TSPACE.md + 2, backgroundColor: p.warm },
  endedRow: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, paddingHorizontal: TSPACE.md, paddingVertical: TSPACE.sm },
});
const use_st = (p: TeacherPalette) => useMemo(() => mk_st(p), [p]);
