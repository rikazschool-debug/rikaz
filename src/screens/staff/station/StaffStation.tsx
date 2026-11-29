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

/**
 * محطة الحضور «المسح والبوابة والنداء» (ws/16).
 * مصدر الويب: src/routes/_authenticated/app/attendance-station.tsx
 * (+ scanner.tsx وstudent-search.tsx وstaff.tsx GateTab وcalls-settings.tsx CallsTab وfield-test-guide.tsx).
 * مفاتيح الصلاحيات: gate.operate (فتح القسم وتبويبا البوابة/النداء)، gate.scan (تبويبا المسح/الدليل)،
 * attendance.approve (التسجيل اليدوي). عرض فقط: بلا تسجيل يدوي. الخادم هو الحكم في كل إجراء.
 * التسجيل في registry.ts عند المُدمِج: station: StaffStation (مفتاح staffNav: station ← /app/attendance-station).
 */
const LABEL: Record<StationTab, string> = { scan: "مسح الحضور والبحث", gate: "البوابة", calls: "النداء", guide: "دليل الاختبار الميداني" };

/** شريط تبويبات يلتف مثل الويب (rounded-full + flex-wrap)؛ SPillTabs لا يلتف فيقتطع 4 تبويبات. */
const st = StyleSheet.create({
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 4, backgroundColor: "#FFFFFF", borderRadius: 22, padding: 6, shadowColor: "#0F5145", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  tab: { flexGrow: 1, minHeight: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  tabOn: { backgroundColor: "#0F5145" },
});

export const StaffStation: React.FC<{ onBack: () => void; initialTab?: StationTab }> = ({ onBack, initialTab }) => {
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
      <SSubPage title="المسح والبوابة والنداء" onBack={onBack}>
        <Notice tone="info">هذا القسم متاح للأمن والاستقبال والمخولين فقط</Notice>
      </SSubPage>
    );
  }
  const tab: StationTab = picked && tabs.includes(picked) ? picked : tabs[0]!;
  const canScan = canStationScan(role, perms);
  const canApprove = canStationApprove(role, perms);
  return (
    <SSubPage title="المسح والبوابة والنداء" subtitle={schoolName} onBack={onBack} refreshing={false} onRefresh={reload}>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>الحضور الصباحي بالبطاقة أو بالبحث، وحركة البوابة، وطابور النداء. الوقت والحالة يحددهما الخادم.</AppText>
      <View style={st.tabs} accessibilityRole="tablist" accessibilityLabel="أقسام المحطة">
        {tabs.map((t) => {
          const on = t === tab;
          return (
            <Pressable key={t} onPress={() => setPicked(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[st.tab, on && st.tabOn]}>
              <AppText weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : "#5B6F69"} align="center" style={{ fontSize: 12.5, lineHeight: 19 }}>{LABEL[t]}</AppText>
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
