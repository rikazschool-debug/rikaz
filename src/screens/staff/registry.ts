import type React from "react";
import type { StaffKey } from "../../lib/staffNav";
import { StaffAttendance } from "./StaffAttendance";
import { StaffPickup } from "./StaffPickup";
import { StaffFamilyRequests } from "./students/StaffFamilyRequests";
import { StaffGuardians } from "./students/StaffGuardians";
import { StaffStudents } from "./students/StaffStudents";
import { StaffTags } from "./students/StaffTags";

/** سجل الشاشات الأصلية للأقسام الإدارية: المفتاح ← شاشة تأخذ onBack فقط وتقرأ صلاحياتها بنفسها (useStaffCan). ما ليس هنا يفتح صفحته على الويب. */
export const NATIVE_SCREENS: Partial<Record<StaffKey, React.ComponentType<{ onBack: () => void }>>> = {
  attendance: StaffAttendance,
  pickup: StaffPickup,
  students: StaffStudents,
  guardians: StaffGuardians,
  tags: StaffTags,
  family_requests: StaffFamilyRequests,
};
