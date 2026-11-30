/** harness StaffKit: #sk[-en][-dark] (StaffRow, أزرار، ورقة تأكيد). */
import "../theme/installScale";
import React from "react";
import { View, ScrollView } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from "@expo-google-fonts/tajawal";
import { Users, FileText, Upload } from "lucide-react-native";
import { FontSetContext, READEX } from "../theme/fontSet";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";
import { setLangMemory } from "../i18n";
import "../i18n/dict";
import { StaffActions, StaffBtn, StaffRow, useStaffAsk } from "../components/staff/StaffKit";

const raw = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "sk";
const dark = raw.endsWith("-dark"); const r2 = dark ? raw.slice(0, -5) : raw; const en = r2.endsWith("-en");
setLangMemory(en ? "en" : "ar");
if (typeof document !== "undefined") { document.documentElement.dir = en ? "ltr" : "rtl"; document.documentElement.lang = en ? "en" : "ar"; }
const Body: React.FC = () => {
  const t = useTheme(); const ask = useStaffAsk();
  React.useEffect(() => { const id = setTimeout(() => void ask.confirm(en ? "Delete contract?" : "حذف العقد؟", en ? "This cannot be undone." : "لا يمكن التراجع."), 800); return () => clearTimeout(id); }, []);
  return (
    <View style={{ flex: 1, backgroundColor: t.s.canvas }}><ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      <StaffRow icon={Users} tone="mint" title={en ? "Sara Al-Otaibi" : "سارة العتيبي"} lines={[en ? "Teacher · Main branch" : "معلمة · الفرع الرئيسي", "0551234567"]} chips={[{ label: en ? "Active" : "نشط", tone: "mint" }, { label: en ? "Contract ends soon" : "عقد ينتهي قريبًا", tone: "amber" }]} onPress={() => undefined}>
        <StaffActions><StaffBtn title={en ? "Open" : "فتح"} onPress={() => undefined} /><StaffBtn title={en ? "Renew" : "تجديد"} variant="secondary" onPress={() => undefined} /><StaffBtn title={en ? "Skip" : "تخطي"} variant="ghost" onPress={() => undefined} /></StaffActions>
      </StaffRow>
      <StaffRow icon={FileText} tone="blue" title={en ? "Employment contract 2026" : "عقد عمل 2026"} lines={[en ? "Ends 2026-12-31" : "ينتهي 2026-12-31"]} chips={[{ label: en ? "Valid" : "ساري", tone: "blue" }]} />
      <StaffRow icon={Upload} tone="danger" title={en ? "Import failed" : "فشل الاستيراد"} lines={[en ? "3 rows have errors" : "3 صفوف بها أخطاء"]} chips={[{ label: en ? "Error" : "خطأ", tone: "danger" }]} />
    </ScrollView>{ask.node}</View>
  );
};
export default function Harness() {
  const [ok, err] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  return <ThemeProvider initialMode={dark ? "dark" : "light"}><SafeAreaProvider><View style={{ flex: 1 }} {...({ dir: en ? "ltr" : "rtl" } as object)}>{ok || err ? <FontSetContext.Provider value={READEX}><Body /></FontSetContext.Provider> : <View />}</View></SafeAreaProvider></ThemeProvider>;
}
