import type React from "react";
import type { StaffKey } from "../../lib/staffNav";
import { StaffAttendance } from "./StaffAttendance";
import { StaffPickup } from "./StaffPickup";
import { StaffTeachers } from "./teachers/StaffTeachers";
import { StaffSchedule } from "./schedule/StaffSchedule";
import { StaffAdmissions } from "./admissions/StaffAdmissions";
import { StaffOrgDocs } from "./admissions/StaffOrgDocs";
import { StaffSchoolMap } from "./admissions/StaffSchoolMap";
import { StaffAcademic } from "./academic/StaffAcademic";
import { StaffCourses } from "./academic/StaffCourses";
import { StaffResults } from "./academic/StaffResults";
import { StaffGrades } from "./academic/StaffGrades";

/** سجل الشاشات الأصلية للأقسام الإدارية: المفتاح ← شاشة تأخذ onBack فقط وتقرأ صلاحياتها بنفسها (useStaffCan). ما ليس هنا يفتح صفحته على الويب. */
export const NATIVE_SCREENS: Partial<Record<StaffKey, React.ComponentType<{ onBack: () => void }>>> = {
  attendance: StaffAttendance,
  pickup: StaffPickup,
  teachers: StaffTeachers,
  schedule: StaffSchedule,
  admissions: StaffAdmissions,
  org_docs: StaffOrgDocs,
  school_map: StaffSchoolMap,
  academic: StaffAcademic,
  courses: StaffCourses,
  results: StaffResults,
  grades: StaffGrades,
};
