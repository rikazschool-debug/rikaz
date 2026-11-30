import { registerLinkHandler } from "../../lib/inAppLink";
import type { HrPage } from "./hr/TeacherHr";
import React, { useEffect, useState } from "react";
import { BackHandler, Linking, Pressable, StyleSheet, View } from "react-native";
import { BarChart3, CalendarDays, ExternalLink, Globe, GraduationCap, IdCard, LayoutGrid, LifeBuoy, MessageCircle, MessagesSquare, PartyPopper, UserRound, Users } from "../../lib/icons";
import { BottomBar, type BottomItem } from "../../components/BottomBar";
import { AppText, Notice } from "../../components/ui";
import { openSection } from "../../components/StudentKit";
import { riyadhToday, riyadhWeekday } from "../../lib/studentData";
import { weekRangeLabel } from "../../lib/teacherDay";
import { SBadge, SCard, STopBar, SScreen, SSearch, SSection, SWell } from "../../components/student/SKit";
import { TTile, TTopBar, tStyles } from "../../components/teacher/TKit";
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

/** تبويب «الخدمات» كما في التصميم المعتمد: بحث ثم مجموعات البلاطات، ثم بطاقة بوابة الويب والدعم. */
export const TeacherServices: React.FC<{ name?: string; onSec: (s: Sec) => void; onComm: () => void; onSchedule: () => void; nav?: ServerNav; onStaff?: (k: StaffKey) => void; onHr?: () => void }> = ({ name = "المعلم", onSec, onComm, onSchedule, nav, onStaff, onHr }) => {
  const [search, setSearch] = useState("");
  const term = search.trim();
  const tile = (k: Sec) => ({ key: k as string, icon: SEC[k].icon, tone: TONES[k], title: SEC[k].label, hint: SEC[k].hint, onPress: () => onSec(k) });
  const groups = [
    { title: "التدريس والحصص", keys: ["classrooms", "lessons", "homework"] as Sec[] },
    { title: "المهام المدرسية", keys: ["calendar", "duties", "meetings", "tasks", "events"] as Sec[] },
    // staff_view من الخادم (usePeopleRead في الويب): الطلاب وأولياء الأمور لمن يملك القراءة فقط
    { title: "الطلاب وأولياء الأمور", keys: [] as Sec[], extra: nav?.people === true && onStaff ? [
      { key: "students", icon: GraduationCap, tone: "blue" as const, title: "الطلاب", hint: "بحث وملفات", onPress: () => onStaff("students") },
      { key: "guardians", icon: Users, tone: "danger" as const, title: "أولياء الأمور", hint: "الارتباط والبيانات", onPress: () => onStaff("guardians") },
    ] : [] },
    { title: "المتابعة والتواصل", keys: [] as Sec[], extra: [
      { key: "schedule", icon: CalendarDays, tone: "mint" as const, title: "جدولي", hint: "الجدول الأسبوعي", onPress: onSchedule },
      { key: "comm", icon: MessageCircle, tone: "blue" as const, title: "التواصل", hint: "أولياء الأمور والزملاء", onPress: onComm },
      { key: "reports", icon: BarChart3, tone: "amber" as const, title: "التقارير", hint: "ملخص الأداء والحضور", onPress: () => void Linking.openURL(CONFIG.platformUrl) },
      // hr_my_employment: يُخفى فقط عند رد ناجح بلا ملف أو بانتظار التفعيل؛ الفشل أو البطء لا يُخفيه
      ...(nav?.myHr !== false && onHr ? [{ key: "my_hr", icon: IdCard, tone: "mint" as const, title: "ملفي الوظيفي", hint: "الحضور والإجازات والراتب والعقد", onPress: onHr }] : []),
    ] },
  ].map((g) => {
    const items = [...g.keys.map(tile), ...(g.extra ?? [])].filter((it) => !term || it.title.includes(term) || it.hint.includes(term));
    return { title: g.title, items };
  }).filter((g) => g.items.length);
  return (
    <SScreen>
      <TeacherHomeTop name={name} onSec={onSec} onComm={onComm} />
      <SSearch value={search} onChange={setSearch} placeholder="ابحث عن خدمة" label="البحث في الخدمات" />
      {groups.map((g) => (
        <View key={g.title} style={st.group}>
          <SSection title={g.title} />
          <View style={tStyles.grid}>{g.items.map((it) => <TTile key={it.key} compact icon={it.icon} tone={it.tone as never} title={it.title} hint={it.hint} onPress={it.onPress} />)}</View>
        </View>
      ))}
      {term && !groups.length ? <Notice tone="info">لا توجد خدمات مطابقة</Notice> : null}
      <View style={tStyles.heroLight}>
        <View pointerEvents="none" style={tStyles.heroCircleA} /><View pointerEvents="none" style={tStyles.heroCircleB} />
        <View style={tStyles.row}>
          <View style={tStyles.flex}>
            <AppText variant="title" weight="bold" color={T.ink}>بوابة الويب</AppText>
            <AppText variant="caption" color={T.text2}>أدر الجداول والتقارير والدرجات من الحاسوب بشاشة أوسع</AppText>
          </View>
          <View style={st.webIcon}><Globe size={26} color={T.onPrimary} /></View>
        </View>
        <Pressable onPress={() => void Linking.openURL(CONFIG.platformUrl)} accessibilityRole="link" accessibilityLabel="فتح بوابة الويب" style={({ pressed }) => [st.webBtn, pressed && { opacity: 0.85 }]}>
          <AppText variant="label" weight="bold" color={T.onPrimary}>فتح البوابة</AppText><ExternalLink size={16} color={T.onPrimary} />
        </Pressable>
      </View>
      <SCard onPress={() => openSection("support")} label="الدعم والمساعدة" style={tStyles.row}>
        <SWell icon={LifeBuoy} tone="blue" round size={44} />
        <View style={tStyles.flex}><AppText variant="bodyStrong" weight="bold" color={T.ink}>الدعم والمساعدة</AppText><AppText variant="caption" color={T.text2}>فريق ركاز يرد خلال ساعات العمل</AppText></View>
        <View style={st.supportPill}><AppText variant="label" weight="bold" color={T.primary}>تواصل معنا</AppText></View>
      </SCard>
    </SScreen>
  );
};

export type TeacherTab = "home" | "schedule" | "comm" | "more" | "account";
const TABS: BottomItem<TeacherTab>[] = [
  { key: "more", label: "الرئيسية", labelKey: "tabs.home", icon: LayoutGrid },
  { key: "schedule", label: "جدولي", labelKey: "tabs.schedule", icon: CalendarDays },
  { key: "comm", label: "التواصل", labelKey: "tabs.comm", icon: MessagesSquare },
  { key: "account", label: "حسابي", labelKey: "tabs.account", icon: UserRound },
];
const TONES: Partial<Record<Sec, "mint" | "amber" | "blue" | "violet" | "danger">> = { classrooms: "mint", lessons: "mint", homework: "amber", duties: "blue", meetings: "violet", tasks: "danger" };
const BAR = { active: "#0F5145", inactive: "#7C908A", surface: "#FFFFFF" };

export function TeacherShell({ onSwitch }: { onSwitch: () => void }) {
  const { active, fullName } = useAuth();
  const [tab, setTabRaw] = useState<TeacherTab>("more");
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
      if (tab !== "more") { setTabRaw("more"); return true; }
      return false;
    });
    return () => h.remove();
  }, [tab, sec, lesson, conv, newChat, hr, staffSec]);

  let screen: React.ReactNode = null;
  const StaffSec = staffSec ? NATIVE_SCREENS[staffSec] : undefined;
  if (StaffSec) screen = <StaffSec onBack={back} />;
  else if (lesson) screen = <LessonAttendance lesson={lesson} onBack={back} />;
  else if (conv) screen = <Thread conv={conv} onBack={back} eyebrow={conv.kind === "family" ? `ولي أمر${conv.student_name ? ` ${conv.student_name}` : ""}` : undefined} />;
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

  const name = fullName || "المعلم";

  let body: React.ReactNode;
  if (tab === "home") body = <SScreen><TodayLessons key={rev} embedded onOpen={setLesson} /></SScreen>;
  else if (tab === "schedule") body = <TeacherTimetable key={rev} onLesson={setLesson} onDuties={() => setSec("duties")} />;
  else if (tab === "account") body = <TeacherAccount onSwitch={onSwitch} onNotifications={() => showComm("notifications")} onHr={srv.myHr === false ? undefined : () => setHr(true)} trustHr />;
  else if (tab === "comm") body = <SScreen><TeacherComm tab={commTab} onTab={setCommTab} onOpen={setConv} onNew={() => setNewChat(true)} /></SScreen>;
  else body = <TeacherServices name={name} onSec={setSec} onComm={() => setTab("comm")} onSchedule={() => setTab("schedule")} nav={srv} onStaff={setStaffSec} onHr={() => setHr(true)} />;

  return (
    <FontSetContext.Provider value={READEX}>
      <View style={st.flex}>
        {!screen && (tab === "schedule" || tab === "more" || tab === "home") ? <STopBar hideAvatar title={tab === "schedule" ? t("tabs.schedule") : tab === "home" ? "تحضير الحصص" : t("tabs.home")} subtitle={tab === "schedule" ? weekRangeLabel(riyadhToday(), riyadhWeekday(new Date())) : tab === "home" ? "رصد حضور حصص اليوم" : "كل ما تحتاجه في مكان واحد"} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
        {!screen && tab !== "schedule" && tab !== "more" && tab !== "home" ? <TTopBar name={name} school={active?.schoolName} title={tab === "account" ? t("tabs.account") : undefined} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
        <View style={st.flex}>{screen ?? body}</View>
        <BottomBar items={TABS} value={tab} onChange={setTab} palette={BAR} />
      </View>
    </FontSetContext.Provider>
  );
}

const st = StyleSheet.create({
  flex: { flex: 1, backgroundColor: T.canvas },
  group: { gap: SPACING.md, marginBottom: SPACING.md },
  webIcon: { width: 52, height: 52, borderRadius: 20, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  supportPill: { backgroundColor: T.mint, borderRadius: TR.chip, paddingHorizontal: SPACING.lg, minHeight: 40, justifyContent: "center" },
  webBtn: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, alignSelf: "flex-start", backgroundColor: T.primary, borderRadius: TR.chip, paddingHorizontal: SPACING.lg, minHeight: 44 },
});
