import type React from "react";
import type { StaffKey } from "../../lib/staffNav";
import { StaffAttendance } from "./StaffAttendance";
import { StaffPickup } from "./StaffPickup";
import { StaffAdmissions } from "./admissions/StaffAdmissions";
import { StaffOrgDocs } from "./admissions/StaffOrgDocs";
import { StaffSchoolMap } from "./admissions/StaffSchoolMap";

/** سجل الشاشات الأصلية للأقسام الإدارية: المفتاح ← شاشة تأخذ onBack فقط وتقرأ صلاحياتها بنفسها (useStaffCan). ما ليس هنا يفتح صفحته على الويب. */
export const NATIVE_SCREENS: Partial<Record<StaffKey, React.ComponentType<{ onBack: () => void }>>> = {
  attendance: StaffAttendance,
  pickup: StaffPickup,
  admissions: StaffAdmissions,
  org_docs: StaffOrgDocs,
  school_map: StaffSchoolMap,
};
