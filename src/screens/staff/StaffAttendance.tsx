import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { SChips, SSubPage } from "../../components/student/SKit";
import { Notice } from "../../components/ui";
import { useAuth } from "../../hooks/useAuth";
import { type AttTab, attGateOpen, attTabsWith } from "../../lib/staffCaps.attendance";
import { useStaffCan } from "../../hooks/useStaffCan";
import { CardsTab } from "./attendance/CardsTab";
import { CompareTab } from "./attendance/CompareTab";
import { FollowupTab } from "./attendance/FollowupTab";
import { LessonsTab } from "./attendance/LessonsTab";
import { RecordsTab } from "./attendance/RecordsTab";
import { SettingsTab } from "./attendance/SettingsTab";
import { TodayTab } from "./attendance/TodayTab";

const LABEL: Record<AttTab, string> = { today: "اليوم", records: "السجلات", followup: "المتابعة", cards: "البطاقات", lessons: "حضور الحصص", settings: "الإعدادات", compare: "مقارنة الفروع" };

/**
 * المواظبة (الكادر الإداري). مصدر الويب: routes/_authenticated/app/attendance.tsx + components/attendance/{staff,lessons,calls-settings,tick-status}.tsx + lib/roles.ts (attTabsWith).
 * التبويبات بالدور ومنح المالك. الاعتماد والتحديث: attendance.approve. طلب التصحيح والبطاقات: gate.operate أو attendance.approve. الإعدادات: المدير/المنحة. المسح والبوابة والنداء والاستلام في قسم المسح والبوابة.
 */
export const StaffAttendance: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const cap = useStaffCan();
  const role = active?.role ?? "principal";
  const tabs = attTabsWith(role, perms);
  const [tab, setTab] = useState<AttTab>(tabs[0] ?? "today");
  useEffect(() => { if (!tabs.includes(tab)) setTab(tabs[0] ?? "today"); }, [tabs.join(","), tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const school = active?.schoolId ?? ""; const org = active?.orgId ?? "";
  const gate = attGateOpen(role, perms);
  const list: AttTab[] = tabs.length ? tabs : ["today"];
  return (
    <SSubPage title="المواظبة" subtitle="الحضور والغياب والمتابعة" onBack={onBack}>
      <View style={{ gap: 14 }}>
        {list.length > 1 ? <SChips label="أقسام المواظبة" value={tab} onChange={setTab} items={list.map((k) => ({ key: k, label: LABEL[k] }))} /> : null}
        {!tabs.length ? <Notice tone="info">لا تملك صلاحية في أقسام المواظبة.</Notice> : null}
        {tab === "today" ? <TodayTab school={school} canApprove={cap.approveAttendance} /> : null}
        {tab === "records" ? <RecordsTab school={school} canCorrect={gate} /> : null}
        {tab === "followup" ? <FollowupTab school={school} /> : null}
        {tab === "cards" ? <CardsTab school={school} canManage={gate} /> : null}
        {tab === "lessons" ? <LessonsTab school={school} /> : null}
        {tab === "settings" ? <SettingsTab org={org} school={school} /> : null}
        {tab === "compare" ? <CompareTab org={org} /> : null}
      </View>
    </SSubPage>
  );
};
