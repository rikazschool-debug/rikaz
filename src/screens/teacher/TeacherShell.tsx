import React, { useEffect, useState } from "react";
import { BackHandler, Linking, Pressable, StyleSheet, View } from "react-native";
import { CalendarDays, ExternalLink, GraduationCap, Headphones, LayoutGrid, MessagesSquare, MonitorSmartphone, UserRound } from "lucide-react-native";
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
import { FontSetContext, READEX } from "../../theme/fontSet";
import { T, TR } from "../../theme/teacher";
import { SPACING } from "../../theme/tokens";
import { Classrooms } from "../shared/Classrooms";
import { TeacherNewChat, Thread } from "../shared/Conversations";
import { Events } from "../shared/Events";
import { Collaboration } from "./Collaboration";
import { TeacherAccount } from "./TeacherAccount";
import { TeacherComm, type TeacherCommTab } from "./TeacherComm";
import { TeacherHome } from "./TeacherHome";
import { TeacherTimetable } from "./TeacherTimetable";
import { EduRecords, LessonAttendance, TeacherDuties, TeacherHomework, TeacherMeetings, TeacherTasks, TeacherVisits, TodayLessons } from "./TeacherSections";
import { GROUPS, SEC, type Sec } from "./teacherMenu";

export type TeacherTab = "home" | "schedule" | "comm" | "more" | "account";
const TABS: BottomItem<TeacherTab>[] = [
  { key: "home", label: "الحصص", icon: GraduationCap },
  { key: "schedule", label: "جدولي", icon: CalendarDays },
  { key: "comm", label: "التواصل", icon: MessagesSquare },
  { key: "more", label: "الخدمات", icon: LayoutGrid },
  { key: "account", label: "حسابي", icon: UserRound },
];
const TONES: Partial<Record<Sec, "mint" | "amber" | "blue" | "violet" | "danger">> = { classrooms: "mint", lessons: "mint", homework: "amber", duties: "blue", meetings: "violet", tasks: "danger" };
const BAR = { active: "#0F5145", inactive: "#7C908A", surface: "#FFFFFF" };

export function TeacherShell({ onSwitch }: { onSwitch: () => void }) {
  const { active, fullName } = useAuth();
  const [tab, setTabRaw] = useState<TeacherTab>("home");
  const [sec, setSec] = useState<Sec | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [conv, setConv] = useState<Conversation | null>(null);
  const [commTab, setCommTab] = useState<TeacherCommTab>("chats");
  const [rev, setRev] = useState(0);
  const [newChat, setNewChat] = useState(false);
  const [search, setSearch] = useState("");
  const setTab = (t: TeacherTab) => { setNewChat(false); setSec(null); setLesson(null); setConv(null); setTabRaw(t); };
  const back = () => { if (lesson) { setLesson(null); setRev((v) => v + 1); } else if (newChat) setNewChat(false); else { setSec(null); setConv(null); } };
  const showComm = (t: TeacherCommTab) => { setCommTab(t); setTab("comm"); };

  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (lesson || sec || conv || newChat) { back(); return true; }
      if (tab !== "home") { setTabRaw("home"); return true; }
      return false;
    });
    return () => h.remove();
  }, [tab, sec, lesson, conv, newChat]);

  let screen: React.ReactNode = null;
  if (lesson) screen = <LessonAttendance lesson={lesson} onBack={back} />;
  else if (conv) screen = <Thread conv={conv} onBack={back} eyebrow={conv.kind === "family" ? `ولي أمر${conv.student_name ? ` ${conv.student_name}` : ""}` : undefined} />;
  else if (newChat) screen = <TeacherNewChat onBack={back} onCreated={async (id) => {
    const rows = await fetchConversations(active?.schoolId ?? "").catch(() => []);
    setNewChat(false);
    const c = rows.find((x) => x.id === id);
    if (c) setConv(c);
  }} />;
  else if (sec === "lessons") screen = <TodayLessons key={rev} onBack={back} onOpen={setLesson} />;
  else if (sec === "homework") screen = <TeacherHomework onBack={back} />;
  else if (sec === "classrooms") screen = <Classrooms onBack={back} canComment={false} grid />;
  else if (sec === "tasks") screen = <TeacherTasks onBack={back} />;
  else if (sec === "duties") screen = <TeacherDuties onBack={back} />;
  else if (sec === "meetings") screen = <TeacherMeetings onBack={back} />;
  else if (sec === "events") screen = <Events onBack={back} />;
  else if (sec === "visits") screen = <TeacherVisits onBack={back} />;
  else if (sec === "collab") screen = <Collaboration onBack={back} />;
  else if (sec) screen = <EduRecords kind={sec} onBack={back} />;

  const name = fullName || "المعلم";
  const term = search.trim();
  const groups = GROUPS.map((g) => ({ ...g, keys: g.keys.filter((k) => !term || SEC[k].label.includes(term) || SEC[k].hint.includes(term)) })).filter((g) => g.keys.length);

  let body: React.ReactNode;
  if (tab === "home") body = <TeacherHome key={rev} name={name} revision={rev} onLesson={setLesson} onSec={setSec} onAll={() => setTab("more")} onSchedule={() => setTab("schedule")} />;
  else if (tab === "schedule") body = <TeacherTimetable key={rev} onLesson={setLesson} onDuties={() => setSec("duties")} />;
  else if (tab === "account") body = <TeacherAccount onSwitch={onSwitch} onNotifications={() => showComm("notifications")} />;
  else if (tab === "comm") body = <SScreen><TeacherComm tab={commTab} onTab={setCommTab} onOpen={setConv} onNew={() => setNewChat(true)} /></SScreen>;
  else body = (
    <SScreen>
      <SSearch value={search} onChange={setSearch} placeholder="ابحث عن خدمة" label="البحث في الخدمات" />
      {groups.map((g) => (
        <View key={g.title} style={st.group}>
          <SSection title={g.title} />
          <View style={tStyles.grid}>{g.keys.map((k) => <TTile key={k} compact icon={SEC[k].icon} tone={TONES[k]} title={SEC[k].label} hint={SEC[k].hint} onPress={() => setSec(k)} />)}</View>
          {g.title === GROUPS[1]?.title && !term ? (
            <View style={tStyles.heroLight}>
              <SBadge label="بوابة المعلم المتكاملة" icon={MonitorSmartphone} tone="primary" />
              <AppText variant="title" weight="bold" color={T.ink}>منصة ركاز ويب للمعلمين</AppText>
              <AppText variant="caption" color={T.text2}>رصد الدرجات، التقارير، وبنك الأسئلة وبقية الأقسام المتقدمة على الويب.</AppText>
              <Pressable onPress={() => void Linking.openURL(CONFIG.platformUrl)} accessibilityRole="link" accessibilityLabel="فتح منصة ركاز" style={({ pressed }) => [st.webBtn, pressed && { opacity: 0.85 }]}>
                <AppText variant="label" weight="bold" color={T.onPrimary}>فتح المنصة</AppText><ExternalLink size={16} color={T.onPrimary} />
              </Pressable>
            </View>
          ) : null}
        </View>
      ))}
      {term && !groups.length ? <Notice tone="info">لا توجد خدمات مطابقة</Notice> : null}
      <SCard onPress={() => openSection("support")} label="الدعم الفني والمساعدة" style={tStyles.row}>
        <SWell icon={Headphones} round size={44} />
        <View style={tStyles.flex}><AppText variant="bodyStrong" weight="bold" color={T.ink}>الدعم الفني والمساندة</AppText><AppText variant="caption" color={T.text2}>يفتح في منصة ركاز</AppText></View>
        <AppText variant="label" weight="bold" color={T.secondary}>تواصل</AppText>
      </SCard>
    </SScreen>
  );

  return (
    <FontSetContext.Provider value={READEX}>
      <View style={st.flex}>
        {!screen && (tab === "schedule" || tab === "more") ? <STopBar hideAvatar title={tab === "schedule" ? "جدولي" : "الخدمات"} subtitle={tab === "schedule" ? weekRangeLabel(riyadhToday(), riyadhWeekday(new Date())) : "كل ما تحتاجه في مكان واحد"} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
        {!screen && tab !== "schedule" && tab !== "more" ? <TTopBar name={name} school={active?.schoolName} title={tab === "account" ? "حسابي" : undefined} onBell={() => showComm("notifications")} onAccount={() => setTab("account")} /> : null}
        <View style={st.flex}>{screen ?? body}</View>
        <BottomBar items={TABS} value={tab} onChange={setTab} palette={BAR} />
      </View>
    </FontSetContext.Provider>
  );
}

const st = StyleSheet.create({
  flex: { flex: 1, backgroundColor: T.canvas },
  group: { gap: SPACING.md },
  webBtn: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, alignSelf: "flex-start", backgroundColor: T.primary, borderRadius: TR.chip, paddingHorizontal: SPACING.lg, minHeight: 44 },
});
