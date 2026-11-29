// Ops (ws/14): transport section — the web page is an UnderConstruction placeholder (transport.tsx), mirrored exactly.
import React from "react";
import { View } from "react-native";
import { SSubPage } from "../../../components/student/SKit";
import { AppText } from "../../../components/ui";
import { T } from "../../../theme/teacher";
import { Construction } from "./shared";

/** النقل المدرسي — تحت الإنشاء (مطابق للويب: لا بيانات ولا وظائف بعد). */
export const OpsTransport: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <SSubPage title="النقل المدرسي" onBack={onBack}>
    <View style={{ alignItems: "center", gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: T.border, borderRadius: 20, backgroundColor: "#FFFFFF", padding: 28 }}>
      <Construction size={26} color={T.muted} />
      <AppText weight="bold" color={T.ink}>النقل المدرسي — تحت الإنشاء</AppText>
      <AppText color={T.text2} align="center" style={{ fontSize: 13 }}>لم تُنفّذ وظائف هذا القسم بعد، ولا تُعرض فيه بيانات.</AppText>
    </View>
  </SSubPage>
);
