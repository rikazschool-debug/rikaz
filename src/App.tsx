import { registerLinkHandler } from "./lib/inAppLink";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, I18nManager, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { CalendarDays, GraduationCap, Home, MessagesSquare, LayoutGrid, MessageCircle, UserRound, type LucideIcon } from "./lib/icons";
import { BottomBar, type BottomItem } from "./components/BottomBar";
import { StudentHome, type StudentSub, type StudentTab } from "./screens/student/StudentHome";
import { StudentHomework } from "./screens/student/StudentHomework";
import { StudentResults } from "./screens/student/StudentResults";
import { StudentAttendance } from "./screens/student/StudentAttendance";
import { StudentComm } from "./screens/student/StudentComm";
import { StudentSchedule } from "./screens/student/StudentSchedule";
import { StudentMore } from "./screens/student/StudentMore";
import { StudentAccount } from "./screens/student/StudentAccount";
import { GuardianShell } from "./screens/guardian/GuardianScreens";
import { TeacherShell } from "./screens/teacher/TeacherShell";
import { accountKind } from "./lib/contexts";
import { StaffShell } from "./screens/staff/StaffShell";
import { useOpsStaff } from "./hooks/useOpsStaff";
import { Classrooms } from "./screens/shared/Classrooms";
import { StudentPickup } from "./screens/shared/Pickup";
import { Events } from "./screens/shared/Events";
import { NewChat, Thread } from "./screens/shared/Conversations";
import { NotificationsList } from "./screens/shared/Notifications";
import { SubScreen } from "./components/StudentKit";
import { SSubPage, STopBar, SubChromeContext } from "./components/student/SKit";
import { FontSetContext, READEX } from "./theme/fontSet";
import { ThemeProvider, ThemedStatusBar, useTheme } from "./theme/ThemeProvider";
import { S } from "./theme/student";
import type { Conversation } from "./api/family";
import { PostLoginWelcome } from "./screens/PostLoginWelcome";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { useStudentProfile } from "./screens/student/useStudentProfile";
import { fetchNotifications } from "./api/notifications";
import { LoginScreen } from "./screens/LoginScreen";
import { usePresenceBeat } from "./hooks/usePresence";
import { ChooseContextScreen } from "./screens/ChooseContextScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { AccountScreen } from "./screens/AccountScreen";
import { RikazLogo } from "./components/RikazLogo";
import { COLORS, FONTS, SPACING } from "./theme/tokens";
import { ScaledText } from "./components/Scaled";

// نسخة المتصفح تتبع اتجاه التطبيق نفسه حتى تطابق المعاينة الجوال
if (Platform.OS === "web" && typeof document !== "undefined") {
  document.documentElement.dir = "rtl";
  document.documentElement.lang = "ar";
}

// الواجهة عربية بالكامل: اتجاه من اليمين لليسار (يسري بعد أول إعادة فتح للتطبيق إن لم يكن مفعّلًا)
if (!I18nManager.isRTL) {
  try {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(true);
  } catch {
    // لا شيء
  }
}

type Tab = "home" | "account";

import { LoadingScreen, SplashScreen } from "./components/Splash";
const TeacherOrOps: React.FC<{ onSwitch: () => void }> = ({ onSwitch }) => {
  const ops = useOpsStaff();
  if (ops.loading) return <LoadingScreen />;
  if (ops.opsOnly) return <StaffShell onSwitch={onSwitch} ops={{ keys: ops.keys, title: ops.title, central: ops.central }} />;
  return <TeacherShell onSwitch={onSwitch} />;
};
const Splash: React.FC<{ loading?: boolean }> = ({ loading }) => (loading ? <LoadingScreen /> : <SplashScreen />);

const TabBar: React.FC<{ tab: Tab; onChange: (t: Tab) => void }> = ({ tab, onChange }) => {
  const th = useTheme();
  const insets = useSafeAreaInsets();
  const items: { key: Tab; label: string; icon: LucideIcon }[] = [
    { key: "home", label: "الرئيسية", icon: Home },
    { key: "account", label: "حسابي", icon: UserRound },
  ];
  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, SPACING.sm), backgroundColor: th.c.card, borderTopColor: th.c.border }]} accessibilityRole="tablist">
      {items.map((it) => {
        const on = it.key === tab;
        const Icon = it.icon;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.label} style={styles.tabItem}>
            <View style={[styles.tabIndicator, on && styles.tabIndicatorOn, on && { backgroundColor: th.c.primaryTint }]}>
              <Icon size={22} color={on ? th.x.link : th.c.mutedForeground} strokeWidth={on ? 2.2 : 1.8} />
            </View>
            <ScaledText style={[styles.tabLabel, { color: on ? th.x.link : th.c.mutedForeground, fontFamily: on ? FONTS.bold : FONTS.medium }]}>
              {it.label}
            </ScaledText>
          </Pressable>
        );
      })}
    </View>
  );
};

// تصميم الطالب المعتمد: الترتيب يبدأ من اليمين — الرئيسية، جدولي، التواصل، الخدمات، حسابي
const STUDENT_TABS: BottomItem<StudentTab>[] = [
  { key: "home", label: "الرئيسية", icon: GraduationCap },
  { key: "schedule", label: "جدولي", icon: CalendarDays },
  { key: "comm", label: "التواصل", icon: MessageCircle },
  { key: "more", label: "الخدمات", icon: LayoutGrid },
  { key: "account", label: "حسابي", icon: UserRound },
];
const STUDENT_TITLES: Record<StudentTab, string> = { home: "الرئيسية", schedule: "الجدول", comm: "التواصل", more: "المزيد", account: "حسابي" };
function weekRangeLabel(): string {
  const f = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", ...o }).format(d);
  const now = new Date();
  const dow = new Date(now.getTime() + 3 * 3600_000).getUTCDay();
  const start = new Date(now.getTime() - dow * 86400000);
  const end = new Date(start.getTime() + 4 * 86400000);
  return `الأسبوع الدراسي · ${f(start, { day: "numeric", month: "long" })} - ${f(end, { day: "numeric", month: "long" })}`;
}
const STUDENT_BAR = { active: "#0F5145", inactive: "#7C908A", surface: "#FFFFFF" };

const StudentShell: React.FC<{ onSwitch: () => void }> = ({ onSwitch }) => {
  const th = useTheme();
  const [tab, setTabRaw] = useState<StudentTab>("home");
  const [sub, setSub] = useState<StudentSub | "thread" | "newchat" | null>(null);
  const [conv, setConv] = useState<Conversation | null>(null);
  const setTab = (t: StudentTab) => {
    setSub(null);
    setTabRaw(t);
  };
  useEffect(() => registerLinkHandler((d) => {
    if (d === "chat") { setSub(null); setTabRaw("comm"); }
    else if (d === "schedule") { setSub(null); setTabRaw("schedule"); }
    else if (["homework", "results", "attendance", "classrooms", "pickup", "events"].includes(d)) { setTabRaw("home"); setSub(d as StudentSub); }
    else return false;
    return true;
  }), []);
  useEffect(() => {
    if (tab === "home" && !sub) return;
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (sub) setSub(null);
      else setTabRaw("home");
      return true;
    });
    return () => h.remove();
  }, [tab, sub]);
  const back = () => {
    setSub(null);
    setConv(null);
  };
  const openConv = (c: Conversation) => {
    setConv(c);
    setSub("thread");
  };
  const { profile } = useStudentProfile();
  const { fullName: authName, active: activeCtx } = useAuth();
  const person = (profile?.full_name || authName || "").trim();
  const firstName = person.split(/\s+/)[0] || "طالب ركاز";
  const [unread, setUnread] = useState(false);
  const [nCount, setNCount] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetchNotifications().then((r) => alive && setUnread(r.some((n) => !n.read_at))).catch(() => undefined);
    return () => { alive = false; };
  }, [sub]);
  const subtitleFor = tab === "home" ? [profile?.section, activeCtx?.schoolName].filter(Boolean).join(" · ") || undefined
    : tab === "schedule" ? weekRangeLabel()
    : tab === "more" ? "كل خدماتك في مكان واحد"
    : tab === "account" ? person || undefined
    : undefined;
  return (
    <FontSetContext.Provider value={READEX}>
    <SubChromeContext.Provider value={{ unread, onBell: () => setSub("notifications") }}>
    <View style={[styles.flex, { backgroundColor: th.s.canvas }]}>
      {!sub && tab !== "comm" ? <STopBar title={tab === "home" ? `أهلاً، ${firstName}` : STUDENT_TITLES[tab]} subtitle={subtitleFor} unread={unread} onBell={() => setSub("notifications")} onAccount={() => setTab("account")} accountActive={tab === "account"} /> : null}
      <View style={styles.flex}>
        {sub === "thread" && conv ? <Thread conv={conv} onBack={back} />
          : sub === "newchat" ? <NewChat role="student" onBack={back} onCreated={(id) => openConv({ id, title: "محادثة جديدة", kind: "student" })} />
          : sub === "homework" ? <StudentHomework onBack={back} />
          : sub === "results" ? <StudentResults onBack={back} />
          : sub === "attendance" ? <StudentAttendance onBack={back} />
          : sub === "classrooms" ? <Classrooms onBack={back} canComment />
          : sub === "pickup" ? <StudentPickup onBack={back} />
          : sub === "events" ? <Events onBack={back} />
          : sub === "activities" ? <Events onBack={back} initialChip="activity" />
          : sub === "notifications" ? <SSubPage title="الإشعارات" subtitle={nCount != null ? `${nCount} غير مقروءة` : "تنبيهاتك"} onBack={back}><NotificationsList cards onUnread={setNCount} /></SSubPage>
          : tab === "home" ? <StudentHome onTab={setTab} onOpen={setSub} />
          : tab === "comm" ? <StudentComm onOpen={openConv} onNew={() => setSub("newchat")} onAccount={() => setTab("account")} />
          : tab === "schedule" ? <StudentSchedule />
          : tab === "more" ? <StudentMore onOpen={setSub} onTab={setTab} />
          : <StudentAccount onSwitch={onSwitch} />}
      </View>
      <BottomBar items={STUDENT_TABS} value={tab} onChange={setTab} palette={STUDENT_BAR} />
    </View>
    </SubChromeContext.Provider>
    </FontSetContext.Provider>
  );
};

const Root: React.FC = () => {
  const th = useTheme();
  const { status, mustChoose, active, contextsLoading, contextsError, contexts } = useAuth();
  usePresenceBeat(status === "signedIn" && !!active);
  const [tab, setTab] = useState<Tab>("home");
  const [picker, setPicker] = useState(false);
  // الترحيب يظهر مرة بعد كل تسجيل دخول جديد في هذه الجلسة، لا عند استئناف جلسة محفوظة
  const [welcome, setWelcome] = useState(false);
  const prevStatus = useRef(status);
  useEffect(() => {
    if (prevStatus.current === "signedOut" && status === "signedIn") setWelcome(true);
    if (status === "signedOut") setWelcome(false);
    prevStatus.current = status;
  }, [status]);

  // زر الرجوع في أندرويد يغلق شاشة التبديل أولًا
  useEffect(() => {
    if (!picker) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setPicker(false);
      return true;
    });
    return () => sub.remove();
  }, [picker]);

  // العودة للرئيسية وإغلاق التبديل عند الخروج
  useEffect(() => {
    if (status !== "signedIn") {
      setTab("home");
      setPicker(false);
    }
  }, [status]);

  // شاشة بداية واحدة (نفسها) حتى تتحدد الجلسة والصفة والمدرسة، فلا تظهر شاشات وسيطة تومض.
  // شاشة "جاري تحميل بياناتك" بخطواتها تظهر فقط بعد تسجيل دخول جديد.
  // أقل مدة لعرض شاشة البداية عند فتح التطبيق حتى لا تومض
  const [minSplash, setMinSplash] = useState(true);
  useEffect(() => { const t = setTimeout(() => setMinSplash(false), 900); return () => clearTimeout(t); }, []);
  const justSignedIn = welcome || (prevStatus.current === "signedOut" && status === "signedIn");
  if (status === "loading" || minSplash) return <Splash />;
  if (status === "signedOut") return <LoginScreen />;
  // أثناء تحميل الصفات وتطبيق الصفة الوحيدة لا نعرض اختيار الحساب (كان يومض قبل الرئيسية)
  if (contextsLoading && !active) return justSignedIn ? <Splash loading /> : <Splash />;
  if (mustChoose || !active || contextsError) return <ChooseContextScreen />;
  if (welcome && !picker) return <PostLoginWelcome onStart={() => setWelcome(false)} onSwitch={() => setPicker(true)} />;
  if (picker) return <ChooseContextScreen onClose={() => setPicker(false)} />;

  if (active.role === "student") return <StudentShell onSwitch={() => setPicker(true)} />;
  if (active.role === "guardian") return <GuardianShell key={active.key} onSwitch={() => setPicker(true)} />;
  if (active.role === "teacher") return <TeacherOrOps key={active.key} onSwitch={() => setPicker(true)} />;
  if (accountKind(active.role) === "staff") return <StaffShell key={active.key} onSwitch={() => setPicker(true)} />;

  return (
    <View style={[styles.flex, { backgroundColor: th.c.background }]}>
      <View style={styles.flex}>{tab === "home" ? <HomeScreen onSwitch={() => setPicker(true)} /> : <AccountScreen onSwitch={() => setPicker(true)} />}</View>
      <TabBar tab={tab} onChange={setTab} />
    </View>
  );
};

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold,
  });
  return (
    <ThemeProvider>
    <SafeAreaProvider>
      {fontsLoaded || fontError ? (
        <AuthProvider>
          <Root />
        </AuthProvider>
      ) : (
        <Splash />
      )}
    </SafeAreaProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.background },
  tabBar: {
    flexDirection: "row",
    backgroundColor: COLORS.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
    shadowColor: COLORS.foreground,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  tabItem: { flex: 1, alignItems: "center", gap: 2, minHeight: 56 },
  tabIndicator: { width: 64, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  tabIndicatorOn: { backgroundColor: COLORS.primaryTint },
  tabLabel: { fontSize: 12, lineHeight: 18 },
});
