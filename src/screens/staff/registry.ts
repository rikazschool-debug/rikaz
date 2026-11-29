import type React from "react";
import type { StaffKey } from "../../lib/staffNav";
import { StaffAttendance } from "./StaffAttendance";
import { StaffPickup } from "./StaffPickup";
import { StaffHealth } from "./care/StaffHealth";
import { StaffGuidance } from "./care/StaffGuidance";
import { StaffRemedial } from "./care/StaffRemedial";
import { StaffGifted } from "./care/StaffGifted";

/** سجل الشاشات الأصلية للأقسام الإدارية: المفتاح ← شاشة تأخذ onBack فقط وتقرأ صلاحياتها بنفسها (useStaffCan). ما ليس هنا يفتح صفحته على الويب. */
export const NATIVE_SCREENS: Partial<Record<StaffKey, React.ComponentType<{ onBack: () => void }>>> = {
  attendance: StaffAttendance,
  pickup: StaffPickup,
  health: StaffHealth,
  student_guidance: StaffGuidance,
  remedial_plans: StaffRemedial,
  gifted_care: StaffGifted,
};
