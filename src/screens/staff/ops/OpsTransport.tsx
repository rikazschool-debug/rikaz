// Ops (ws/14): transport section — the web page is an UnderConstruction placeholder (transport.tsx), mirrored exactly.
import React from "react";
import { View } from "react-native";
import { SSubPage } from "../../../components/student/SKit";
import { AppText } from "../../../components/ui";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { Construction } from "./shared";

/** النقل المدرسي — تحت الإنشاء (مطابق للويب: لا بيانات ولا وظائف بعد). */
export const OpsTransport: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const tr = useT();
  const th = useTheme();
  return (
  <SSubPage title={tr("ops.transport")} onBack={onBack}>
    <View style={{ alignItems: "center", gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: th.s.border, borderRadius: 20, backgroundColor: th.s.surface, padding: 28 }}>
      <Construction size={26} color={th.s.muted} />
      <AppText weight="bold" color={th.s.ink}>{tr("ops.transportTitle")}</AppText>
      <AppText color={th.s.text2} align="center" style={{ fontSize: 13 }}>{tr("ops.transportBody")}</AppText>
    </View>
  </SSubPage>
  );
};
