/** harness ws/14-r10-wpx2: Pickup/Conversations/Notifications في ar/en وlight/dark. Hash: #pk|chat|new|notif-ar|en-light|dark */
import "../theme/installScale";
import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { ThemeProvider, useTheme, type ThemeMode } from "../theme/ThemeProvider";
import { AuthPreviewContext } from "../hooks/useAuth";
import { setLangMemory } from "../i18n/core";
import "../i18n/dict";
import { GuardianPickup } from "../screens/shared/Pickup";
import { Thread, NewChat } from "../screens/shared/Conversations";
import { NotificationsPage } from "../screens/shared/Notifications";

const raw = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "pk-ar-light";
const [name = "pk", lang = "ar", mode = "light"] = raw.split("-");
setLangMemory(lang === "en" ? "en" : "ar");
if (typeof document !== "undefined") document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
const noop = () => undefined;

const todayAt = (h: number, m: number) => { const d = new Date(); d.setUTCHours(h - 3, m, 0, 0); return d.toISOString(); };

const kids = [
  { student_id: "s1", can_pickup: true, name: "سارة أحمد السيد" },
  { student_id: "s2", can_pickup: true, name: "محمد أحمد السيد" },
];
const lastReq = { id: "r1", student_id: "s1", kind: "pickup", status: "pending", reason: null, pickup_name: "أبو سارة", planned_at: null, created_at: todayAt(11, 20), decision_note: null, handed_at: null, students: { full_name: "سارة أحمد السيد" } };

const msgs = [
  { id: "1", seq: 1, body: "السلام عليكم أستاذ أحمد، أود إبلاغكم أن سارة تفوّقت في اختبار الرياضيات اليوم.", mine: false, sender_name: "نورة", created_at: todayAt(9, 2) },
  { id: "2", seq: 2, body: "وعليكم السلام ورحمة الله. جزاك الله خيراً، سعدت جداً بهذا الخبر.", mine: true, created_at: todayAt(9, 5), edited_at: todayAt(9, 6) },
  { id: "4", seq: 4, body: "هذا ملخص الدرس للمراجعة في البيت.", mine: false, sender_name: "نورة", created_at: todayAt(9, 10), pinned_at: todayAt(9, 11), reply_to: "1", files: [{ id: "f", name: "ملخص الدرس.pdf", mime: "application/pdf", size_bytes: 245760 }] },
  { id: "6", seq: 6, body: "شكراً أستاذة، سأتابع الواجب مع سارة", mine: true, created_at: todayAt(9, 14) },
];
const conv = { id: "c", kind: "student", title: "نورة العتيبي", status: "active", student_name: "سارة 3/أ" } as never;

const contacts = [
  { user_id: "u1", full_name: "أ. خالد العتيبي", label: null, kind: "teacher", school_name: null },
  { user_id: "u2", full_name: "أ. ريم القحطاني", label: null, kind: "teacher", school_name: null },
  { user_id: "u3", full_name: "شؤون الطلاب", label: "شؤون الطلاب", kind: null, school_name: null },
  { user_id: "u4", full_name: "إدارة المدرسة", label: "إدارة المدرسة", kind: null, school_name: null },
];
const gkids = [
  { student_id: "s1", guardian_id: "g", name: "سارة أحمد السيد", grade: "الصف الثالث", section: "3/أ" },
  { student_id: "s2", guardian_id: "g", name: "محمد أحمد السيد", grade: "الصف الأول", section: "1/ب" },
];

const notifRows = [
  { id: "n1", title: "واجب جديد: الرياضيات", body: "أضافت المعلمة نورة واجباً جديداً لصف سارة.", link: null, created_at: todayAt(8, 30), read_at: null },
  { id: "n2", title: "درجة اختبار العلوم", body: "حصلت سارة على 95 في اختبار العلوم.", link: null, created_at: todayAt(10, 5), read_at: null },
  { id: "n3", title: "تنبيه: طلب استلام جديد", body: "تم تسجيل طلب استلام لسارة اليوم.", link: null, created_at: todayAt(11, 20), read_at: todayAt(11, 30) },
  { id: "n4", title: "إعلان إداري", body: "تذكير باجتماع أولياء الأمور يوم الخميس.", link: null, created_at: "2026-11-27T09:00:00.000Z", read_at: null },
];

const sctx = { key: "g", role: "guardian", personName: "أبو سارة", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "ولي أمر" };

const Body: React.FC = () => {
  const t = useTheme();
  return (
  <View style={{ flex: 1, backgroundColor: t.s.canvas }}>
    {name === "pk" ? <GuardianPickup onBack={noop} initialChild="s1" preview={{ kids, last: lastReq }} /> : null}
    {name === "chat" ? <Thread conv={conv} onBack={noop} preview={msgs as never} eyebrow="معلمة الرياضيات · سارة 3/أ" peerOnline /> : null}
    {name === "new" ? <NewChat role="guardian" onBack={noop} onCreated={noop} previewKids={gkids as never} previewContacts={contacts as never} /> : null}
    {name === "notif" ? <NotificationsPage onBack={noop} previewRows={notifRows} /> : null}
  </View>
  );
};

export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return (
    <ThemeProvider initialMode={mode as ThemeMode}>
      <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: lang === "en" ? "ltr" : "rtl" } as object)}>{ok || err ? (
        <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "أبو سارة", contexts: [sctx], active: sctx, perms: null, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><Body /></AuthPreviewContext.Provider></FontSetContext.Provider>) : <View />}</View></SafeAreaProvider>
    </ThemeProvider>
  );
}
