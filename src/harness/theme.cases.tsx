/** harness ws/01-r9-theme: light/dark renders. Hash: #acct|home|chat|login-light|dark */
import "../theme/installScale";
import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { GraduationCap, CalendarDays, MessageCircle, LayoutGrid, UserRound } from "lucide-react-native";
import { FontSetContext, READEX } from "../theme/fontSet";
import { ThemeProvider, useTheme, type ThemeMode } from "../theme/ThemeProvider";
import { AuthPreviewContext } from "../hooks/useAuth";
import { StudentAccount } from "../screens/student/StudentAccount";
import { StudentHomeView } from "../screens/student/StudentHome";
import { Thread } from "../screens/shared/Conversations";
import { BottomBar } from "../components/BottomBar";
import { STopBar } from "../components/student/SKit";

if (typeof document !== "undefined") document.documentElement.dir = "rtl";
const raw = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "acct-light";
const [name = "acct", mode = "light"] = raw.split("-");
const noop = () => undefined;
const bar = [
  { key: "home", label: "الرئيسية", icon: GraduationCap }, { key: "schedule", label: "جدولي", icon: CalendarDays }, { key: "comm", label: "التواصل", icon: MessageCircle },
  { key: "more", label: "الخدمات", icon: LayoutGrid }, { key: "account", label: "حسابي", icon: UserRound },
] as never;
const BAR = { active: "#0F5145", inactive: "#7C908A", surface: "#FFFFFF" };
const slots = [
  { day: 0, period: "الأولى", sort: 1, start: "07:00:00", end: "07:45:00", subject: "اللغة العربية", teacher: "ريم القحطاني" },
  { day: 0, period: "الثانية", sort: 2, start: "07:45:00", end: "08:30:00", subject: "التربية الإسلامية", teacher: "فيصل الحربي" },
  { day: 0, period: "الثالثة", sort: 3, start: "08:50:00", end: "09:35:00", subject: "اللغة الإنجليزية", teacher: "هند الدوسري" },
  { day: 0, period: "الرابعة", sort: 4, start: "09:35:00", end: "10:20:00", subject: "الرياضيات", teacher: "خالد العتيبي" },
  { day: 0, period: "الخامسة", sort: 5, start: "10:25:00", end: "11:10:00", subject: "العلوم", teacher: "نورة العتيبي" },
];
const todayAt = (h: number, m: number) => { const d = new Date(); d.setUTCHours(h - 3, m, 0, 0); return d.toISOString(); };
const msgs = [
  { id: "1", seq: 1, body: "السلام عليكم أستاذ أحمد، أود إبلاغكم أن سارة تفوّقت في اختبار الرياضيات اليوم.", mine: false, sender_name: "نورة", created_at: todayAt(9, 2) },
  { id: "2", seq: 2, body: "وعليكم السلام ورحمة الله. جزاك الله خيراً، سعدت جداً بهذا الخبر.", mine: true, created_at: todayAt(9, 5) },
  { id: "4", seq: 4, body: "هذا ملخص الدرس للمراجعة في البيت.", mine: false, sender_name: "نورة", created_at: todayAt(9, 10), files: [{ id: "f", name: "ملخص الدرس.pdf", mime: "application/pdf", size_bytes: 245760 }] },
  { id: "6", seq: 6, body: "شكراً أستاذة، سأتابع الواجب مع سارة", mine: true, created_at: todayAt(9, 14) },
];
const conv = { id: "c", kind: "student", title: "نورة العتيبي", status: "active", student_name: "سارة 3/أ" } as never;
const sctx = { key: "s", role: "student", personName: "سارة أحمد السيد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "طالب" };
const profile = { full_name: "سارة أحمد السيد", national_id: null, section: "الصف 3/أ" } as never;

const Body: React.FC = () => {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.s.canvas }}>
      {name === "acct" ? <><STopBar title="حسابي" subtitle="سارة أحمد السيد" unread onBell={noop} onAccount={noop} accountActive /><View style={{ flex: 1 }}><StudentAccount onSwitch={noop} preview={{ profile, attendancePct: 95, gpa: 92.4, school: "مدرسة الاختبار", subjects: 6 }} /></View><BottomBar items={bar} value="account" onChange={noop} palette={BAR} /></> : null}
      {name === "home" ? <><STopBar title="أهلاً، سارة" subtitle="الصف 3/أ · مدرسة الاختبار" unread onBell={noop} onAccount={noop} /><View style={{ flex: 1 }}><StudentHomeView today={slots as never} nowMin={9 * 60 + 41} homeworkCount={3} schoolName="مدرسة الاختبار" dateLabel="الأحد 29 نوفمبر" onTab={noop} onOpen={noop} /></View><BottomBar items={bar} value="home" onChange={noop} palette={BAR} /></> : null}
      {name === "chat" ? <Thread conv={conv} onBack={noop} preview={msgs as never} eyebrow="معلمة الرياضيات · سارة 3/أ" peerOnline /> : null}
    </View>
  );
};

export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return (
    <ThemeProvider initialMode={mode as ThemeMode}>
      <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: "rtl" } as object)}>{ok || err ? (
        <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "سارة أحمد السيد", contexts: [sctx], active: sctx, perms: null, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><Body /></AuthPreviewContext.Provider></FontSetContext.Provider>) : <View />}</View></SafeAreaProvider>
    </ThemeProvider>
  );
}
