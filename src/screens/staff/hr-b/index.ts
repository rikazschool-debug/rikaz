import type React from "react";
import { HrAssets } from "./Assets";
import { HrAttendance } from "./Attendance";
import { HrHousing } from "./Housing";
import { HrInsurance } from "./Insurance";
import { HrLeave } from "./Leave";
import { HrOpening } from "./Opening";
import { HrPayroll } from "./Payroll";
import { HrReports } from "./Reports";
import { TeamLeave } from "./TeamLeave";

/** شاشات ws/12 (الموارد البشرية ب). المفاتيح مقترحة؛ يضيفها المُدمِج إلى StaffKey/STAFF_ITEM/القوائم (انظر التقرير). */
export const HR_B_SCREENS: Record<string, React.ComponentType<{ onBack: () => void }>> = {
  hr_leave: HrLeave,
  team_leave: TeamLeave,
  hr_attendance: HrAttendance,
  hr_payroll: HrPayroll,
  hr_opening: HrOpening,
  hr_assets: HrAssets,
  hr_housing: HrHousing,
  hr_insurance: HrInsurance,
  hr_reports: HrReports,
};
