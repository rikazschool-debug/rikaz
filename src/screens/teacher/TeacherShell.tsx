import { registerLinkHandler } from "../../lib/inAppLink";
import type { HrPage } from "./hr/TeacherHr";
import React, { useEffect, useState } from "react";
import { BackHandler, Linking, Pressable, StyleSheet, View } from "react-native";
import { BarChart3, CalendarDays, ExternalLink, Globe, GraduationCap, Home, IdCard, LayoutGrid, LifeBuoy, MessageCircle, MessagesSquare, PartyPopper, UserRound, Users } from "../../lib/icons";
import { BottomBar, type BottomItem } from "../../components/BottomBar";
import { AppText, Notice } from "../../components/ui";
import { ErrorBoundary } from "../../components/ErrorBoundary";
import { openSection } from "../../components/StudentKit";
import { riyadhToday, riyadhWeekday } from "../../lib/studentData";
import { weekRangeLabel } from "../../lib/teacherDay";
import { SBadge, SCard, STopBar, SScreen, SSearch, SSection, SWell } from "../../components/student/SKit";
import { TTile, TTopBar, useTStyles } from "../../components/teacher/TKit";
import type { Conversation } from "../../api/family";
import { fetchConversations } from "../../api/family";
import type { Lesson } from "../../api/teacher";
import { CONFIG } from "../../config";
import { useAuth } from "../../hooks/useAuth";
import { useServerNav } from "../../hooks/useServerNav";
import type { ServerNav } from "../../lib/staffCaps.serverNav";
import { NATIVE_SCREENS } from "../staff/registry";
import type { StaffKey } from "../../lib/staffNav";
import { FontSetContext, READEX } from "../../theme/fontSet";
import { T, TR } from "../../theme/teacher";
import { SPACING } from "../../theme/tokens";
import { TeacherHomeTop } from "./TeacherHomeTop";
import { TeacherHome } from "./TeacherHome";
import { TeacherCalendar } from "./TeacherCalendar";
import { Classrooms } from "../shared/Classrooms";
import { TeacherNewChat, Thread } from "../shared/Conversations";
import { Events } from "../shared/Events";
import { Collaboration } from "./Collaboration";
import { TeacherAccount } from "./TeacherAccount";
import { TeacherHr } from "./hr/TeacherHr";
import { TeacherComm, type TeacherCommTab } from "./TeacherComm";
import { TeacherTimetable } from "./TeacherTimetable";
import { EduRecords, LessonAttendance, TeacherDuties, TeacherHomework, TeacherMeetings, TeacherTasks, TeacherVisits, TodayLessons } from "./TeacherSections";
import { GROUPS, SEC, type Sec } from "./teacherMenu";
import { t } from "../../i18n";
import { t as tr } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

/** تبويب «الخدمات» كما في التصميم المعتمد: بحث ثم مجموعات البلاطات، ثم بطاقة بوابة الويب والدعم. */
export const TeacherServices: React.FC<{ name?: string; onSec: (s: Sec) => void; onComm: () => void; onSchedule: () => void; nav?: ServerNav; onStaff?: (k: StaffKey) => void; onHr?: () => void }> = ({ name = tr("wp10.TeacherShell.1"), onSec, onComm, onSchedule, nav, onStaff, onHr }) => {
  const tStyles = useTStyles(); const th = useTheme(); const st = use_st(th);
  const [search, setSearch] = useState("");
  const term = search.trim();
  const tile = (k: Sec) => ({ key: k as string, icon: SEC[k].icon, tone: TONES[k], title: SEC[k].label, hint: SEC[k].hint, onPress: () => onSec(k) });
  const groups = [
    { title: tr("wp10.TeacherShell.2"), keys: ["classrooms", "lessons", "homework"] as Sec[] },
    { title: tr("wp10.TeacherShell.3"), keys: ["calendar", "duties", "meetings", "tasks", "events"] as Sec[] },
    // staff_view من الخادم (usePeopleRead في الويب): الطلاب وأولياء الأمور لمن يملك القراءة فقط
    { title: tr("wp10.TeacherShell.4"), keys: [] as Sec[], extra: nav?.people === true && onStaff ? [
      { key: "students", icon: GraduationCap, tone: "blue" as const, title: tr("wp10.TeacherShell.5"), hint: tr("wp10.TeacherShell.6"), onPress: () => onStaff("students") },
      { key: "guardians", icon: Users, tone: "danger" as const, title: tr("wp10.TeacherShell.7"), hint: tr("wp10.TeacherShell.8"), onPress: () => onStaff("guardians") },
    ] : [] },
    { title: tr("wp10.TeacherShell.9"), keys: [] as Sec[], extra: [
      { key: "schedule", icon: CalendarDays, tone: "mint" as const, title: tr("wp10.TeacherShell.10"), hint: tr("wp10.TeacherShell.11"), onPress: onSchedule },
      { key: "comm", icon: MessageCircle, tone: "blue" as const, title: tr("wp10.TeacherShell.12"), hint: tr("wp10.TeacherShell.13"), onPress: onComm },
      { key: "reports", icon: BarChart3, tone: "amber" as const, title: tr("wp10.TeacherShell.14"), hint: tr("wp10.TeacherShell.15"), onPress: () => void Linking.openURL(CONFIG.platformUrl) },
      // hr_my_employment: يُخفى فقط عند رد ناجح بلا ملف أو بانتظار التفعيل؛ الفشل أو البطء لا يُخفيه
      ...(nav?.myHr !== false && onHr ? [{ key: "my_hr", icon: IdCard, tone: "mint" as const, title: tr("wp10.TeacherShell.16"), hint: tr("wp10.TeacherShell.17"), onPress: onHr }] : []),
    ] },
  ].map((g) => {
    const items = [...g.keys.map(tile), ...(g.extra ?? [])].filter((it) => !term || it.title.includes(term) || it.hint.includes(term));
    return { title: g.title, items };
  }).filter((g) => g.items.length);
  return (
    <SScreen>
      <TeacherHomeTop name={name} onSec={onSec} onComm={onComm} />
      <SSearch value={search} onChange={setSearch} placeholder={tr("wp10.TeacherShell.18")} label={tr("wp10.TeacherShell.19")} />
      {groups.map((g) => (
        <View key={g.title} style={st.group}>
          <SSection title={g.title} />
          <View style={tStyles.grid}>{g.items.map((it) => <TTile key={it.key} compact icon={it.icon} tone={it.tone as never} title={it.title} hint={it.hint} onPress={it.onPress} />)}</View>
        </View>
      ))}
      {term && !groups.length ? <Notice tone="info">{tr("wp10.TeacherShell.20")}</Notice> : null}
      <View style={tStyles.heroLight}>
        <View pointerEvents="none" style={tStyles.heroCircleA} /><View pointerEvents="none" style={tStyles.heroCircleB} />
        <View style={tStyles.row}>
          <View style={tStyles.flex}>
            <AppText variant="title" weight="bold" color={th.s.ink}>{tr("wp10.TeacherShell.21")}</AppText>
            <AppText variant="caption" color={th.s.text2}>{tr("wp10.TeacherShell.22")}</AppText>
          </View>
          <View style={st.webIcon}><Globe size={26} color={th.s.onPrimary} /></View>
        </View>
        <Pressable onPress={() => void Linking.openURL(CONFIG.platformUrl)} accessibilityRole="link" accessibilityLabel={tr("wp10.TeacherShell.23")} style={({ pressed }) => [st.webBtn, pressed && { opacity: 0.85 }]}>
          <AppText variant="label" weight="bold" color={th.s.onPrimary}>{tr("wp10.TeacherShell.24")}</AppText><ExternalLink size={16} color={th.s.onPrimary} />
        </Pressable>
      </View>
      <SCard onPress={() => openSection("support")} label={tr("wp10.TeacherShell.25")} style={tStyles.row}>
        <SWell icon={LifeBuoy} tone="blue" round size={44} />
        <View style={tStyles.flex}><AppText variant="bodyStrong" weight="bold" color={th.s.ink}>{tr("wp10.TeacherShell.25")}</AppText><AppText variant="caption" color={th.s.text2}>{tr("wp10.TeacherShell.26")}</AppText></View>
        <View style={st.supportPill}><AppText variant="label" weight="bold" color={th.isDark ? th.x.link : th.s.primary}>{tr("wp10.TeacherShell.27")}</AppText></View>
      </SCard>
    </SScreen>
  );
};

export type TeacherTab = "home" | "schedule" | "comm" | "more" | "account";
const TABS_f = (): BottomItem<TeacherTab>[] => ([
  { key: "home", label: tr("wp10.TeacherShell.28"), labelKey: "tabs.home", icon: Home },
  { key: "more", label: tr("wp10.TeacherShell.34"), icon: LayoutGrid },
  { key: "schedule", label: tr("wp10.TeacherShell.10"), labelKey: "tabs.schedule", icon: CalendarDays },
  { key: "comm", label: tr("wp10.TeacherShell.12"), labelKey: "tabs.comm", icon: MessagesSquare },
  { key: "account", label: tr("wp10.TeacherShell.29"), labelKey: "tabs.account", icon: UserRound },
]);
const TONES: Partial<Record<Sec, "mint" | "amber" | "blue" | "violet" | "danger">> = { classrooms: "mint", lessons: "mint", homework: "amber", duties: "blue", meetings: "violet", tasks: "danger" };
const BAR_f = (th: Theme) => ({ active: th.c.primary, inactive: dk(th, "#7C908A", "fg"), surface: th.s.surface });

export function TeacherShell({ onSwitch }: { onSwitch: () => void }) {
  const tStyles = useTStyles(); const th = useTheme(); const st = use_st(th);
  const { active, fullName } = useAuth();
  const [tab, setTabRaw] = useState<TeacherTab>("home");
  const [sec, setSec] = useState<Sec | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [conv, setConv] = useState<Conversation | null>(null);
  const [commTab, setCommTab] = useState<TeacherCommTab>("chats");
  const [rev, setRev] = useState(0);
  const [newChat, setNewChat] = useState(false);
  const [hr, setHr] = useState(false);
  const srv = useServerNav(["events"]);
  const [staffSec, setStaffSec] = useState<StaffKey | null>(null);
  const [search, setSearch] = useState("");
  const setTab = (t: TeacherTab) => { setStaffSec(null); setNewChat(false); setSec(null); setLesson(null); setConv(null); setHr(false); setTabRaw(t); };
  const back = () => { if (staffSec) setStaffSec(null); else if (hr) setHr(false); else if (lesson) { setLesson(null); setRev((v) => v + 1); } else if (newChat) setNewChat(false); else { setSec(null); setConv(null); } };
  const showComm = (t: TeacherCommTab) => { setCommTab(t); setTab("comm"); };

  const [hrStart, setHrStart] = useState<HrPage | undefined>(undefined);
  useEffect(() => registerLinkHandler((d) => {
    const HRP: Record<string, HrPage["k"]> = { "hr:leaves": "leaves", "hr:att": "att", "hr:salary": "salary", "hr:contract": "contract", "hr:docs": "docs", "hr:letters": "letters", "hr:perf": "perf", "hr:ins": "ins", "hr:custody": "custody", "hr:perms": "perms" };
    setTab("more");
    if (d === "chat") { setCommTab("chats"); setTabRaw("comm"); }
    else if (d === "schedule") setTabRaw("schedule");
    else if (d === "hr" || HRP[d]) { setHrStart(HRP[d] ? ({ k: HRP[d] } as HrPage) : undefined); setHr(true); }
    else if (d === "lessons" || d === "attendance") setSec("lessons");
    else if (["tasks", "meetings", "duties", "homework", "classrooms", "events", "visits", "supervision", "talent", "referral", "student_plan"].includes(d)) setSec(d as Sec);
    else return false;
    return true;
  }), []);

  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (lesson || sec || conv || newChat || hr || staffSec) { back(); return true; }
      if (tab !== "home") { setTabRaw("home"); return true; }
      return false;
    });
    return () => h.remove();
  }, [tab, sec, lesson, conv, newChat, hr, staffSec]);

  let screen: React.ReactNode = null;
  const StaffSec = staffSec ? NATIVE_SCREENS[staffSec] : undefined;
  if (StaffSec) screen = <StaffSec onBack={back} />;
  else if (lesson) screen = <LessonAttendance lesson={lesson} onBack={back} />;
  else if (conv) screen = <Thread conv={conv} onBack={back} eyebrow={conv.kind === "family" ? tr("wp10.TeacherShell.30", { p0: conv.student_name ? ` ${conv.student_name}` : "" }) : undefined} />;
  else if (newChat) screen = <TeacherNewChat onBack={back} onCreated={async (id) => {
    const rows = await fetchConversations(active?.schoolId ?? "").catch(() => []);
    setNewChat(false);
    const c = rows.find((x) => x.id === id);
    if (c) setConv(c);
  }} />;
  else if (hr) screen = <TeacherHr key={hrStart?.k ?? "home"} initial={hrStart} onBack={() => { setHr(false); setHrStart(undefined); }} />;
  else if (sec === "lessons") screen = <TodayLessons key={rev} onBack={back} onOpen={setLesson} />;
  else if (sec === "homework") screen = <TeacherHomework onBack={back} />;
  else if (sec === "classrooms") screen = <Classrooms onBack={back} canComment={false} grid onHomework={() => setSec("homework")} />;
  else if (sec === "calendar") screen = <TeacherCalendar onBack={back} />;
  else if (sec === "tasks") screen = <TeacherTasks onBack={back} />;
  else if (sec === "duties") screen = <TeacherDuties onBack={back} />;
  else if (sec === "meetings") screen = <TeacherMeetings onBack={back} />;
  else if (sec === "events") screen = <Events onBack={back} />;
  else if (sec === "visits") screen = <TeacherVisits onBack={back} />;
  else if (sec === "collab") screen = <Collaboration onBack={back} />;
  else if (sec) screen = <EduRecords kind={sec} onBack={back} />;

  const name = fullName || tr("wp10.TeacherShell.1");

  let body: React.ReactNode;
  if (tab === "home") body = <TeacherHome name={name} revision={rev} onLesson={setLesson} onSec={setSec} onAll={() => setTab("more")} onSchedule={() => setTab("schedule")} onComm={() => setTab("comm")} />;
  else if (tab === "schedule") body = <TeacherTimetable key={rev} onLesson={setLesson} onDuties={() => setSec("duties")} />;
  else if (tab === "account") body = <TeacherAccount onSwitch={onSwitch} onNotifications={() => showComm("notifications")} onHr={srv.myHr === false ? undefined : () => setHr(true)} trustHr />;
  else if (tab === "comm") body = <SScreen><TeacherComm tab={commTab} onTab={setCommTab} onOpen={setConv} onNew={() => setNewChat(true)} /></SScreen>;
  else body = <TeacherServices name={name} onSec={setSec} onComm={() => setTab("comm")} onSchedule={() => setTab("schedule")} nav={srv} onStaff={setStaffSec} onHr={() => setHr(true)} />;

  return (
    <FontSetContext.Provider value={READEX}>
      <View style={st.flex}>
        {!screen && (tab === "schedule" || tab === "more") ? <STopBar hideAvatar title={tab === "schedule" ? t("tabs.schedule") : t("tabs.home")} subtitle={tab === "schedule" ? weekRangeLabel(riyadhToday(), riyadhWeekday(new Date())) : tr("wp10.TeacherShell.32")} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
        {!screen && tab !== "schedule" && tab !== "more" && tab !== "home" ? <TTopBar name={name} school={active?.schoolName} title={tab === "account" ? t("tabs.account") : undefined} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
        {/* حدود خطأ حول محتوى شاشة المعلم: إذا سقطت شاشة يبقى شريط التبويبات صالحًا للاستخدام. */}
        <View style={st.flex}>
          <ErrorBoundary resetKey={`${tab}:${sec ?? ""}:${lesson?.slot_id ?? ""}:${staffSec ?? ""}:${hr ? "hr" : ""}`}>
            {screen ?? body}
          </ErrorBoundary>
        </View>
        <BottomBar items={TABS_f()} value={tab} onChange={setTab} palette={BAR_f(th)} />
      </View>
    </FontSetContext.Provider>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  flex: { flex: 1, backgroundColor: th.s.canvas },
  group: { gap: SPACING.md, marginBottom: SPACING.md },
  webIcon: { width: 52, height: 52, borderRadius: 20, backgroundColor: th.s.primary, alignItems: "center", justifyContent: "center" },
  supportPill: { backgroundColor: th.s.mint, borderRadius: TR.chip, paddingHorizontal: SPACING.lg, minHeight: 40, justifyContent: "center" },
  webBtn: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, alignSelf: "flex-start", backgroundColor: th.s.primary, borderRadius: TR.chip, paddingHorizontal: SPACING.lg, minHeight: 44 },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
