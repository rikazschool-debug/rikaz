import React, { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Award, ChevronLeft, ClipboardCheck, ClipboardList, Clock, type LucideIcon } from "lucide-react-native";
import { AppText } from "../../components/ui";
import { FadeIn } from "../../components/FadeIn";
import { SScreen } from "../../components/student/SKit";
import { LessonCard } from "../../components/student/LessonCard";
import { useAuth } from "../../hooks/useAuth";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { pressScale } from "../../lib/motion";
import { fetchHomework, fetchOverview } from "../../api/student";
import { hm, lessonsOn, riyadhWeekday, type Slot } from "../../lib/studentData";
import { currentOrNext, planDay, riyadhMinutes, toMinutes, upcomingWork } from "../../lib/studentDay";
import { subjectStyle } from "../../lib/subjectStyle";
import { useStudentQuery } from "./useStudentData";

export type StudentTab = "account" | "comm" | "home" | "schedule" | "more";
/** شاشات بيانات الطالب داخل التطبيق. */
export type StudentSub = "homework" | "results" | "attendance" | "classrooms" | "pickup" | "events" | "notifications";

function todayLabel(): string {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" }).format(new Date());
  } catch {
    return "";
  }
}
const clock = (t: string | null | undefined) => (t ? hm(t).replace(/^0/, "") : "");

const Tile: React.FC<{ icon: LucideIcon; label: string; hint: string; bg: string; fg: string; badge?: number; onPress: () => void }> = ({ icon: Icon, label, hint, bg, fg, badge, onPress }) => {
  const reduced = useReducedMotion();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}، ${hint}${badge ? `، ${badge}` : ""}`}
      style={({ pressed }) => [st.tile, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
      <View style={[st.tileWell, { backgroundColor: bg }]}>
        <Icon size={24} color={fg} strokeWidth={2} />
        {badge ? <View style={st.badge}><AppText weight="bold" color="#FFFFFF" style={st.badgeText}>{String(badge)}</AppText></View> : null}
      </View>
      <AppText weight="extrabold" color="#0F2A25" align="center" numberOfLines={2} style={st.tileLabel}>{label}</AppText>
      <AppText color="#6B7F79" align="center" numberOfLines={2} style={st.tileHint}>{hint}</AppText>
    </Pressable>
  );
};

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
  const ov = { loading: !!loading, error: !!error };
  const active = { schoolName };
  const cur = currentOrNext(today, nowMin);
  const items = useMemo(() => planDay(today, nowMin), [today, nowMin]);
  const lessons = items.flatMap((i) => (i.kind === "lesson" ? [i] : []));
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
        <LinearGradient colors={["#176B5D", "#0F5145", "#0B3F36"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.hero}>
          <View pointerEvents="none" style={st.circA} />
          <View pointerEvents="none" style={st.circB} />
          <View style={st.heroTop}>
            <View style={st.chipGlass}>
              <Clock size={15} color="#FFFFFF" />
              <AppText weight="bold" color="#FFFFFF" numberOfLines={1} style={st.chipText}>
                {cur ? (live ? `الحصة الحالية${cur.slot.period ? ` · ${cur.slot.period}` : ""}` : `الحصة القادمة${cur.slot.period ? ` · ${cur.slot.period}` : ""}`) : today.length ? "انتهت حصص اليوم" : "يومك الدراسي"}
              </AppText>
            </View>
            <AppText color="rgba(255,255,255,0.85)" numberOfLines={1} style={st.heroDate}>{dateLabel ?? todayLabel()}</AppText>
          </View>
          {ov.loading ? (
            <AppText weight="extrabold" color="#FFFFFF" style={st.heroTitle}>جارٍ تحميل يومك…</AppText>
          ) : cur ? (
            <>
              <View style={st.subjectRow}>
                <View style={st.subjectTile}><HeroIcon size={26} color="#FFFFFF" /></View>
                <View style={st.flex}>
                  <AppText weight="extrabold" color="#FFFFFF" numberOfLines={2} style={st.heroTitle}>{cur.slot.subject}</AppText>
                  {cur.slot.teacher ? <AppText color="rgba(255,255,255,0.8)" numberOfLines={1} style={st.heroSub}>{cur.slot.teacher.startsWith("أ.") ? cur.slot.teacher : `أ. ${cur.slot.teacher}`}</AppText> : null}
                </View>
              </View>
              <View style={st.timeRow}>
                <AppText weight="bold" color="#FFFFFF" style={st.timeText}>{`${clock(cur.slot.start)} - ${clock(cur.slot.end)}`}</AppText>
                {live && left !== null ? <AppText weight="bold" color="rgba(255,255,255,0.9)" style={st.timeText}>{`متبقي ${left} دقيقة`}</AppText> : <AppText weight="bold" color="rgba(255,255,255,0.9)" style={st.timeText}>{`بعد ${Math.max(cur.startsIn, 1)} دقيقة`}</AppText>}
              </View>
              <View style={st.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
                <View style={[st.fill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
              {next ? (
                <View style={st.nextBox}>
                  <View style={st.nextTile}><NextIcon size={22} color="#FFFFFF" /></View>
                  <AppText weight="bold" color="#FFFFFF" numberOfLines={1} style={[st.flex, st.nextText]}>{`التالية: ${next.subject}`}</AppText>
                  <AppText color="rgba(255,255,255,0.85)" style={st.nextTime}>{clock(next.start)}</AppText>
                </View>
              ) : null}
            </>
          ) : (
            <View style={st.subjectRow}>
              <View style={st.flex}>
                <AppText weight="extrabold" color="#FFFFFF" numberOfLines={2} style={st.heroTitle}>{today.length ? "أحسنت، أنهيت يومك" : active?.schoolName || "مدرستك"}</AppText>
                <AppText color="rgba(255,255,255,0.8)" style={st.heroSub}>{today.length ? "راجع واجباتك واستعد للغد." : "لا توجد حصص منشورة لهذا اليوم."}</AppText>
              </View>
            </View>
          )}
          <Pressable onPress={() => onTab("schedule")} accessibilityRole="button" accessibilityLabel="فتح الجدول" style={StyleSheet.absoluteFill} />
        </LinearGradient>
      </FadeIn>

      <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color="#0F2A25" style={st.secTitle}>وصول سريع</AppText></View>
      <View style={st.grid}>
        <Tile icon={ClipboardList} label="الواجبات" hint="المطلوبة والمسلّمة" bg="#FFEBD3" fg="#C2570C" badge={homeworkCount} onPress={() => onOpen("homework")} />
        <Tile icon={Award} label="النتائج" hint="الدرجات والتقييم" bg="#EDE4FA" fg="#6B2FD0" onPress={() => onOpen("results")} />
        <Tile icon={ClipboardCheck} label="الاختبارات" hint="القادمة والسابقة" bg="#DDF1EF" fg="#0F8B7A" onPress={() => onOpen("homework")} />
      </View>

      <View style={st.secHead}>
        <View style={st.secRow}><View style={st.secBar} /><AppText weight="extrabold" color="#0F2A25" style={st.secTitle}>حصص اليوم</AppText></View>
        <Pressable onPress={() => onTab("schedule")} accessibilityRole="button" accessibilityLabel="الجدول كامل" style={st.fullLink}>
          <AppText weight="bold" color="#0F5145" style={st.fullText}>الجدول كامل</AppText>
          <ChevronLeft size={16} color="#0F5145" />
        </Pressable>
      </View>
      {lessons.length ? (
        <View style={st.list}>
          {lessons.map((l) => (
            <LessonCard key={`${l.slot.sort}-${l.slot.subject}`} subject={l.slot.subject} teacher={l.slot.teacher} time={`${clock(l.slot.start)} - ${clock(l.slot.end)}`} state={l.state} />
          ))}
        </View>
      ) : (
        <View style={st.empty}><AppText color="#6B7F79" align="center" style={st.fullText}>{ov.loading ? "جارٍ التحميل…" : ov.error ? "تعذر تحميل الجدول" : "لا توجد حصص منشورة لهذا اليوم"}</AppText></View>
      )}
    </SScreen>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  hero: { borderRadius: 26, padding: 18, gap: 10, overflow: "hidden", shadowColor: "#0F5145", shadowOpacity: 0.25, shadowRadius: 22, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
  circA: { position: "absolute", end: -70, top: -60, width: 230, height: 230, borderRadius: 115, backgroundColor: "rgba(255,255,255,0.07)" },
  circB: { position: "absolute", start: 20, bottom: -90, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,255,255,0.06)" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  chipGlass: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 16, paddingHorizontal: 11, height: 30, flexShrink: 1 },
  chipText: { fontSize: 11.5, lineHeight: 17 },
  heroDate: { fontSize: 11.5, lineHeight: 17, flexShrink: 1 },
  subjectRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  subjectTile: { width: 62, height: 62, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 26, lineHeight: 36 },
  heroSub: { fontSize: 12, lineHeight: 18 },
  timeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  timeText: { fontSize: 12, lineHeight: 18 },
  track: { height: 9, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.22)", overflow: "hidden" },
  fill: { height: 9, borderRadius: 5, backgroundColor: "#FFFFFF" },
  nextBox: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 20, paddingHorizontal: 10, height: 54 },
  nextTile: { width: 36, height: 36, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  nextText: { fontSize: 13, lineHeight: 19 },
  nextTime: { fontSize: 12, lineHeight: 18 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  secHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  secBar: { width: 4, height: 20, borderRadius: 3, backgroundColor: "#176B5D" },
  secTitle: { fontSize: 17, lineHeight: 24 },
  fullLink: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 44 },
  fullText: { fontSize: 12, lineHeight: 18 },
  grid: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, minHeight: 140, backgroundColor: "#FFFFFF", borderRadius: 24, borderWidth: 1, borderColor: "#E6EFEA", paddingVertical: 16, paddingHorizontal: 8, alignItems: "center", gap: 6, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  tileWell: { width: 54, height: 54, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  tileLabel: { fontSize: 13.5, lineHeight: 20 },
  tileHint: { fontSize: 10.5, lineHeight: 16 },
  badge: { position: "absolute", top: -8, start: -8, minWidth: 26, height: 26, borderRadius: 13, backgroundColor: "#E5483E", alignItems: "center", justifyContent: "center", paddingHorizontal: 6, borderWidth: 2, borderColor: "#FFFFFF" },
  badgeText: { fontSize: 13, lineHeight: 18 },
  list: { gap: 10 },
  empty: { backgroundColor: "#FFFFFF", borderRadius: 26, padding: 24, borderWidth: 1, borderColor: "#E6EFEA" },
});
