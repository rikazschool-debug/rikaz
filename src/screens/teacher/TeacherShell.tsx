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
import { TTopBar, useTStyles } from "../../components/teacher/TKit";
import { Card, Head, Page, Row, RowGroup, SearchBar, Section, SoftBtn, Well, v5 } from "../../components/teacher/V5";
import { useLoad } from "../../hooks/useLoad";
import { fetchMyMeetings, fetchMyTasks } from "../../api/teacher";
import { TSPACE, useTeacherTokens } from "../../theme/teacher";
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

/** تبويب «الخدمات» المعتمد: بحث، تحضير الحصص كبطاقة مستقلة، ثم المهام المدرسية والطلاب والمتابعة، وبطاقتا البوابة والدعم. */
export const TeacherServices: React.FC<{ name?: string; onSec: (s: Sec) => void; onComm: () => void; onSchedule: () => void; nav?: ServerNav; onStaff?: (k: StaffKey) => void; onHr?: () => void }> = ({ onSec, nav, onStaff, onHr }) => {
  const p = useTeacherTokens();
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const [search, setSearch] = useState("");
  const term = search.trim();
  const mq = useLoad(() => (school ? fetchMyMeetings(school) : Promise.resolve([])), [school]);
  const tq = useLoad(() => (school ? fetchMyTasks(school) : Promise.resolve([])), [school]);
  const nowIso = new Date().toISOString();
  const meetings = (mq.data ?? []).filter((m) => m.status === "scheduled" && m.starts_at >= nowIso).length;
  const openTasks = (tq.data ?? []).filter((t) => t.status === "new" || t.status === "returned").length;
  const hit = (title: string, hint: string) => !term || title.includes(term) || hint.includes(term);

  const schoolRows = [
    { key: "calendar", icon: SEC.calendar.icon, title: SEC.calendar.label, hint: SEC.calendar.hint, badge: 0, onPress: () => onSec("calendar") },
    { key: "meetings", icon: SEC.meetings.icon, title: SEC.meetings.label, hint: SEC.meetings.hint, badge: meetings, onPress: () => onSec("meetings") },
    { key: "tasks", icon: SEC.tasks.icon, title: SEC.tasks.label, hint: SEC.tasks.hint, badge: openTasks, onPress: () => onSec("tasks") },
    { key: "events", icon: SEC.events.icon, title: SEC.events.label, hint: SEC.events.hint, badge: 0, onPress: () => onSec("events") },
  ].filter((r) => hit(r.title, r.hint));
  const peopleRows = [
    ...(nav?.people === true && onStaff ? [{ key: "students", icon: GraduationCap, title: tr("wp10.TeacherShell.5"), hint: tr("wp10.TeacherShell.6"), onPress: () => onStaff("students") }] : []),
    ...(nav?.people === true && onStaff ? [{ key: "guardians", icon: Users, title: tr("wp10.TeacherShell.7"), hint: tr("wp10.TeacherShell.8"), onPress: () => onStaff("guardians") }] : []),
  ].filter((r) => hit(r.title, r.hint));
  const followRows = [
    { key: "reports", icon: BarChart3, title: tr("wp10.TeacherShell.14"), hint: tr("wp10.TeacherShell.15"), onPress: () => void Linking.openURL(CONFIG.platformUrl) },
    ...(nav?.myHr !== false && onHr ? [{ key: "my_hr", icon: IdCard, title: tr("wp10.TeacherShell.16"), hint: tr("wp10.TeacherShell.17"), onPress: onHr }] : []),
  ].filter((r) => hit(r.title, r.hint));
  const nothing = !schoolRows.length && !peopleRows.length && !followRows.length && !hit(SEC.lessons.label, SEC.lessons.hint);

  return (
    <Page>
      <Head title={tr("wp10.TeacherShell.34")} subtitle={tr("t5.servicesSub")} />
      <SearchBar value={search} onChange={setSearch} placeholder={tr("wp10.TeacherShell.18")} label={tr("wp10.TeacherShell.19")} />

      {hit(SEC.lessons.label, SEC.lessons.hint) ? (
        <RowGroup>
          <Row first icon={SEC.lessons.icon} title={SEC.lessons.label} subtitle={SEC.lessons.hint} onPress={() => onSec("lessons")} chevron />
        </RowGroup>
      ) : null}

      {schoolRows.length ? (
        <>
          <Section title={tr("wp10.TeacherShell.3")} />
          <RowGroup>
            {schoolRows.map((r, i) => (
              <Row key={r.key} first={i === 0} icon={r.icon} title={r.title} subtitle={r.hint} onPress={r.onPress} chevron
                end={r.badge ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: p.mint, alignItems: "center", justifyContent: "center" }}><AppText {...v5("micro")} color={p.primary}>{String(r.badge)}</AppText></View> : undefined} />
            ))}
          </RowGroup>
        </>
      ) : null}

      {peopleRows.length ? (
        <>
          <Section title={tr("wp10.TeacherShell.4")} />
          <RowGroup>
            {peopleRows.map((r, i) => <Row key={r.key} first={i === 0} icon={r.icon} title={r.title} subtitle={r.hint} onPress={r.onPress} chevron />)}
          </RowGroup>
        </>
      ) : null}

      {followRows.length ? (
        <>
          <Section title={tr("wp10.TeacherShell.9")} />
          <RowGroup>
            {followRows.map((r, i) => <Row key={r.key} first={i === 0} icon={r.icon} title={r.title} subtitle={r.hint} onPress={r.onPress} chevron />)}
          </RowGroup>
        </>
      ) : null}

      {nothing ? <AppText {...v5("caption")} color={p.text2} align="center">{tr("wp10.TeacherShell.20")}</AppText> : null}

      <Card style={{ padding: TSPACE.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: TSPACE.md }}>
          <Well icon={Globe} solid size={48} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText {...v5("label")} color={p.ink} numberOfLines={1}>{tr("wp10.TeacherShell.21")}</AppText>
            <AppText {...v5("caption")} color={p.text2} numberOfLines={2}>{tr("wp10.TeacherShell.22")}</AppText>
          </View>
        </View>
        <SoftBtn label={tr("wp10.TeacherShell.24")} onPress={() => void Linking.openURL(CONFIG.platformUrl)} />
      </Card>

      <Card style={{ padding: TSPACE.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: TSPACE.md }}>
          <Well icon={LifeBuoy} tone="blue" round size={48} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText {...v5("label")} color={p.ink} numberOfLines={1}>{tr("wp10.TeacherShell.25")}</AppText>
            <AppText {...v5("caption")} color={p.text2} numberOfLines={2}>{tr("wp10.TeacherShell.26")}</AppText>
          </View>
        </View>
        <SoftBtn label={tr("wp10.TeacherShell.27")} icon={MessageCircle} onPress={() => openSection("support")} />
      </Card>
    </Page>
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
        {!screen && tab === "schedule" ? <STopBar hideAvatar title={tab === "schedule" ? t("tabs.schedule") : t("tabs.home")} subtitle={tab === "schedule" ? weekRangeLabel(riyadhToday(), riyadhWeekday(new Date())) : tr("wp10.TeacherShell.32")} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
        {!screen && (tab === "comm" || tab === "account") ? <TTopBar name={name} school={active?.schoolName} title={tab === "account" ? t("tabs.account") : undefined} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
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
