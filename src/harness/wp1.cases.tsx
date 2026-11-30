/** harness ws/WP1-r10: kit في ar/en وlight/dark. Hash: #kit|entry-ar|en-light|dark */
import "../theme/installScale";
import React from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { User, Phone, Calendar } from "lucide-react-native";
import { FontSetContext, READEX } from "../theme/fontSet";
import { ThemeProvider, useTheme, type ThemeMode } from "../theme/ThemeProvider";
import { setLangMemory } from "../i18n/core";
import "../i18n/dict";
import { DateField } from "../components/DateField";
import { SelectField } from "../components/SelectField";
import { TimeField } from "../components/TimeField";
import { StaffBtn, StaffRow } from "../components/staff/StaffKit";
import { TextField } from "../components/ui";
import { OpPanel, FactGrid, OpCheck, OpEmpty, OpMore } from "../screens/staff/ops/shared";
import { EntryScreen, HeroCard, GradTile, GradButton, RoleTabs, EntryField } from "../components/entry/EntryKit";
import { AppText } from "../components/ui";
import { WelcomeView } from "../screens/PostLoginWelcome";

const raw = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "kit-ar-light";
const [name = "kit", lang = "ar", mode = "light"] = raw.split("-");
setLangMemory(lang === "en" ? "en" : "ar");
if (typeof document !== "undefined") document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
const noop = () => undefined;
const en = lang === "en";

const Kit: React.FC = () => {
  const t = useTheme();
  const [chk, setChk] = React.useState(true);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.s.canvas }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <DateField label={en ? "Birth date" : "تاريخ الميلاد"} value="2026-11-30" onChange={noop} />
      <DateField label={en ? "Due date" : "الموعد"} value="" onChange={noop} />
      <SelectField label={en ? "Course" : "المقرر"} value={null} options={[{ value: "a", label: "A" }]} onChange={noop} />
      <TimeField label={en ? "Start time" : "وقت البدء"} value="14:30" onChange={noop} />
      <TextField label={en ? "Notes" : "ملاحظات"} value="" onChangeText={noop} multiline />
      <OpPanel title={en ? "Requests" : "الطلبات"} count={3} end={<StaffBtn title={en ? "Add" : "إضافة"} onPress={noop} variant="secondary" />}>
        <FactGrid facts={[[en ? "Status" : "الحالة", en ? "Active" : "نشط"], [en ? "Owner" : "المسؤول", en ? "Ahmed Ali" : "أحمد علي"]]} />
        <OpCheck label={en ? "Notify guardians" : "إشعار أولياء الأمور"} checked={chk} onChange={setChk} />
        <StaffRow icon={Calendar} tone="mint" title={en ? "Trip to the museum" : "رحلة إلى المتحف"} lines={[en ? "Sunday, 30 Nov 2026" : "الأحد 30 نوفمبر 2026"]} chips={[{ label: en ? "Open" : "مفتوح", tone: "mint" }]} />
        <OpEmpty title={en ? "Nothing here yet" : "لا يوجد شيء بعد"} hint={en ? "New items appear here." : "تظهر العناصر الجديدة هنا."} />
        <OpMore title={en ? "Load more" : "تحميل المزيد"} onPress={noop} />
      </OpPanel>
    </ScrollView>
  );
};
const Entry: React.FC = () => (
  <EntryScreen>
    <View style={{ padding: 16, gap: 14 }}>
      <HeroCard><GradTile icon={User} /><AppText weight="extrabold" style={{ fontSize: 22 }}>{en ? "Welcome to Rikaz" : "مرحبًا بك في ركاز"}</AppText></HeroCard>
      <RoleTabs items={[{ key: "a", label: en ? "Student" : "طالب", icon: User }, { key: "b", label: en ? "Guardian" : "ولي أمر", icon: Phone }]} value="a" onChange={noop} />
      <EntryField label={en ? "Mobile number" : "رقم الجوال"} icon={Phone} hint={en ? "We will send a code" : "سنرسل رمزًا"} value="" placeholder="05xxxxxxxx" />
      <GradButton title={en ? "Continue" : "متابعة"} onPress={noop} />
    </View>
  </EntryScreen>
);
export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return (
    <ThemeProvider initialMode={mode as ThemeMode}>
      <SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: en ? "ltr" : "rtl" } as object)}>{ok || err ? (
        <FontSetContext.Provider value={READEX}>{name === "welcome" ? <WelcomeView first={en ? "Sara" : "سارة"} school={en ? "Test School" : "مدرسة الاختبار"} roleName={en ? "Guardian" : "ولي أمر"} guardian kidNames={en ? ["Noura", "Omar"] : ["نورة", "عمر"]} onStart={noop} onSwitch={noop} /> : name === "entry" ? <Entry /> : <Kit />}</FontSetContext.Provider>
      ) : null}</View></SafeAreaProvider>
    </ThemeProvider>
  );
}
