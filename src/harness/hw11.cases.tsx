/** harness ws/01-r11: الواجبات (قائمة الطالب، HeroS، FileList). Hash: #hw-ar|en-light|dark */
import "../theme/installScale";
import React from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { FontSetContext, READEX } from "../theme/fontSet";
import { ThemeProvider, useTheme, type ThemeMode } from "../theme/ThemeProvider";
import { setLangMemory } from "../i18n/core";
import "../i18n/dict";

const raw = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "kit-ar-light";
const [name = "kit", lang = "ar", mode = "light"] = raw.split("-");
setLangMemory(lang === "en" ? "en" : "ar");
if (typeof document !== "undefined") document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
const noop = () => undefined;
const en = lang === "en";

import { HomeworkListView } from "../screens/student/StudentHomework";
import { HeroS } from "../screens/shared/HomeworkDetail";
import { FileList } from "../screens/shared/HomeworkExtras";

const now = Date.parse("2026-11-29T06:41:00.000Z");
const rows = [
  { id: "1", title: en ? "Chapter 3 exercises" : "حل تمارين الفصل الثالث", subject: en ? "Mathematics" : "الرياضيات", kind: "homework", status: "published", sub_status: "none", due_at: "2026-12-01T20:30:00Z", effective_due: "2026-12-01T20:30:00Z" },
  { id: "2", title: en ? "Unit quiz" : "اختبار الوحدة", subject: en ? "Science" : "العلوم", kind: "test", status: "published", sub_status: "draft", due_at: "2026-12-02T08:05:00Z", effective_due: "2026-12-02T08:05:00Z" },
  { id: "3", title: en ? "Reading summary" : "تلخيص القراءة", subject: en ? "Arabic" : "اللغة العربية", kind: "homework", status: "published", sub_status: "returned", due_at: "2026-11-28T20:30:00Z", effective_due: "2026-11-28T20:30:00Z", last_late: true },
];
const hwd = { id: "h", title: en ? "Chapter 3 exercises" : "حل تمارين الفصل الثالث", kind: "homework", status: "published", instructions: "x", submission_types: ["text", "file"], max_score: 20, max_attempts: 2, due_at: "2026-12-01T20:30:00Z", late_until: null, criteria: null, school_id: "s", courses: { subjects: { name: en ? "Mathematics" : "الرياضيات" } }, sections: { name: "3/A" }, files: [] };
const files = [{ id: "f1", name: "worksheet-3.pdf", storage_path: "x/1", size_bytes: 245760 }, { id: "f2", name: "answers.docx", storage_path: "x/2", size_bytes: 81920 }];

const Body: React.FC = () => {
  const t = useTheme();
  const [tab, setTab] = React.useState("all");
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.s.canvas }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <HomeworkListView rows={rows as never} tab={tab as never} onTab={setTab as never} now={now} onOpen={noop} />
      <HeroS h={hwd as never} tiles subStatus="none" />
      <FileList files={files as never} />
    </ScrollView>
  );
};
export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return (
    <ThemeProvider initialMode={mode as ThemeMode}>
      <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: en ? "ltr" : "rtl" } as object)}>{ok || err ? (
        <FontSetContext.Provider value={READEX}><Body /></FontSetContext.Provider>
      ) : null}</View></SafeAreaProvider>
    </ThemeProvider>
  );
}
