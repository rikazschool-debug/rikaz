import type React from "react";
import type { StaffKey } from "../../lib/staffNav";
import { StaffAttendance } from "./StaffAttendance";
import { StaffPickup } from "./StaffPickup";
import { StaffEvaluation } from "./eval/StaffEvaluation";
import { StaffVisits } from "./eval/StaffVisits";
import { StaffSupervision } from "./eval/StaffSupervision";
import { StaffReports } from "./eval/StaffReports";

/** سجل الشاشات الأصلية للأقسام الإدارية: المفتاح ← شاشة تأخذ onBack فقط وتقرأ صلاحياتها بنفسها (useStaffCan). ما ليس هنا يفتح صفحته على الويب. */
export const NATIVE_SCREENS: Partial<Record<StaffKey, React.ComponentType<{ onBack: () => void }>>> = {
  attendance: StaffAttendance,
  pickup: StaffPickup,
  evaluation: StaffEvaluation,
  visits: StaffVisits,
  supervision: StaffSupervision,
  reports: StaffReports,
};
