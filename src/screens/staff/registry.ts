import type React from "react";
import type { StaffKey } from "../../lib/staffNav";
import { StaffAttendance } from "./StaffAttendance";
import { StaffPickup } from "./StaffPickup";
import { StaffCirculars } from "./comm/StaffCirculars";
import { StaffGroups } from "./comm/StaffGroups";
import { StaffGroupsManage } from "./comm/StaffGroupsManage";
import { StaffChatSettings } from "./comm/StaffChatSettings";

/** سجل الشاشات الأصلية للأقسام الإدارية: المفتاح ← شاشة تأخذ onBack فقط وتقرأ صلاحياتها بنفسها (useStaffCan). ما ليس هنا يفتح صفحته على الويب. */
export const NATIVE_SCREENS: Partial<Record<StaffKey, React.ComponentType<{ onBack: () => void }>>> = {
  attendance: StaffAttendance,
  pickup: StaffPickup,
  circulars: StaffCirculars,
  comm_groups: StaffGroups,
  comm_manage: StaffGroupsManage,
  chat_settings: StaffChatSettings,
};
