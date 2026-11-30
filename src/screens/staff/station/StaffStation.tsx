import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SSubPage } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { canStationApprove, canStationScan, stationTabs, type StationTab } from "../../../lib/staffCaps.station";
import { T } from "../../../theme/teacher";
import { ScanTab } from "./ScanTab";
import { GateTab } from "./GateTab";
import { CallsTab } from "./CallsTab";
import { GuideTab } from "./GuideTab";
import { t as tr } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

/**
 * محطة الحضور «المسح والبوابة والنداء» (ws/16).
 * مصدر الويب: src/routes/_authenticated/app/attendance-station.tsx
 * (+ scanner.tsx وstudent-search.tsx وstaff.tsx GateTab وcalls-settings.tsx CallsTab وfield-test-guide.tsx).
 * مفاتيح الصلاحيات: gate.operate (فتح القسم وتبويبا البوابة/النداء)، gate.scan (تبويبا المسح/الدليل)،
 * attendance.approve (التسجيل اليدوي). عرض فقط: بلا تسجيل يدوي. الخادم هو الحكم في كل إجراء.
 * التسجيل في registry.ts عند المُدمِج: station: StaffStation (مفتاح staffNav: station ← /app/attendance-station).
 */
const LABEL_f = (): Record<StationTab, string> => ({ scan: tr("wp10.StaffStation.1"), gate: tr("wp10.StaffStation.2"), calls: tr("wp10.StaffStation.3"), guide: tr("wp10.StaffStation.4") });

/** شريط تبويبات يلتف مثل الويب (rounded-full + flex-wrap)؛ SPillTabs لا يلتف فيقتطع 4 تبويبات. */
const mk_st = (th: Theme) => StyleSheet.create({
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 4, backgroundColor: th.s.surface, borderRadius: 22, padding: 6, shadowColor: "#0F5145", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  tab: { flexGrow: 1, minHeight: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  tabOn: { backgroundColor: th.s.primary },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);

export const StaffStation: React.FC<{ onBack: () => void; initialTab?: StationTab }> = ({ onBack, initialTab }) => {
  const th = useTheme(); const st = use_st(th);
  const { active } = useAuth();
  const cap = useStaffCan();
  const role = cap.role;
  const perms = cap.perms;
  const school = active?.schoolId ?? "";
  const schoolName = active?.schoolName ?? "";
  const tabs = stationTabs(role, perms);
  const [picked, setPicked] = useState<StationTab | null>(initialTab ?? null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  if (!tabs.length) {
    return (
      <SSubPage title={tr("wp10.StaffStation.5")} onBack={onBack}>
        <Notice tone="info">{tr("wp10.StaffStation.6")}</Notice>
      </SSubPage>
    );
  }
  const tab: StationTab = picked && tabs.includes(picked) ? picked : tabs[0]!;
  const canScan = canStationScan(role, perms);
  const canApprove = canStationApprove(role, perms);
  return (
    <SSubPage title={tr("wp10.StaffStation.5")} subtitle={schoolName} onBack={onBack} refreshing={false} onRefresh={reload}>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp10.StaffStation.7")}</AppText>
      <View style={st.tabs} accessibilityRole="tablist" accessibilityLabel={tr("wp10.StaffStation.8")}>
        {tabs.map((t) => {
          const on = t === tab;
          return (
            <Pressable key={t} onPress={() => setPicked(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[st.tab, on && st.tabOn]}>
              <AppText weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : dk(th, "#5B6F69", "fg")} align="center" style={{ fontSize: 12.5, lineHeight: 19 }}>{LABEL_f()[t]}</AppText>
            </Pressable>
          );
        })}
      </View>
      <View>
        {tab === "scan" ? <ScanTab schoolId={school} schoolName={schoolName} /> : null}
        {tab === "gate" ? <GateTab schoolId={school} canScan={canScan} canApprove={canApprove} onOpenScanner={() => setPicked("scan")} reloadKey={reloadKey} /> : null}
        {tab === "calls" ? <CallsTab schoolId={school} reloadKey={reloadKey} /> : null}
        {tab === "guide" ? <GuideTab schoolName={schoolName} /> : null}
      </View>
    </SSubPage>
  );
};
