import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { SPillTabs, SSubPage } from "../../../components/student/SKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { scheduleTabsFor, scheduleTitle, type ScheduleTab } from "../../../lib/staffCaps.schedule";
import { SubsTab } from "./Subs";
import { SettingsTab } from "./Settings";
import { TimetableTab } from "./Timetable";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
const LABEL: Record<ScheduleTab, string> = lazy(() => ({ timetable: tr("wp5.StaffSchedule.1"), subs: tr("wp5.StaffSchedule.2"), settings: tr("wp5.StaffSchedule.3") }));

/**
 * الجدول المدرسي (للكادر الإداري) = schedule.tsx + substitutions.tsx + school-day.tsx في الويب (الأخيران يحوّلان إلى تبويبي «البدلاء» و«الإعدادات»).
 * مصدر الويب: routes/app/schedule.tsx، components/schedule/{substitutions-tab,settings-tab,generate-panel}.tsx، lib/schedule.ts.
 * مفاتيح الصلاحيات: school_schedule.view | schedule_drafts.{view,create,edit,generate,publish,revise} | schedule_{day,rooms,loads,availability,requirements,sub_policy}.{view,edit} | bt_schedule.view (إخفاء الأداة).
 * تبويب البدلاء: المدير والوكيل (scheduleTabs). الخادم هو الحكم النهائي؛ الواجهة تخفي/تعطّل فقط.
 */
export const StaffSchedule: React.FC<{ onBack: () => void; initialTab?: ScheduleTab }> = ({ onBack, initialTab }) => {
  const { active, session } = useAuth();
  const cap = useStaffCan();
  const school = active?.schoolId ?? "";
  const role = cap.role;
  const tabs = scheduleTabsFor(role, cap.perms);
  const [tab, setTab] = useState<ScheduleTab>(initialTab ?? "timetable");
  useEffect(() => { if (!tabs.includes(tab)) setTab("timetable"); }, [tabs.join(","), tab]);
  const cur = tabs.includes(tab) ? tab : "timetable";
  return (
    <SSubPage title={scheduleTitle(role, cap.perms)} onBack={onBack}>
      {tabs.length > 1 ? <SPillTabs items={tabs.map((k) => ({ key: k, label: LABEL[k] }))} value={cur} onChange={setTab} label={tr("wp5.StaffSchedule.4")} /> : null}
      <View style={{ gap: 12 }}>
        {cur === "subs" ? <SubsTab school={school} /> : cur === "settings" ? <SettingsTab school={school} role={role} perms={cap.perms} /> : (
          <TimetableTab school={school} role={role} userId={session?.user.id ?? ""} departmentId={active?.departmentId ?? null} perms={cap.perms} />
        )}
      </View>
    </SSubPage>
  );
};
