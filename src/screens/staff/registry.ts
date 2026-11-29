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
import { StaffFamilyRequests } from "./students/StaffFamilyRequests";
import { StaffGuardians } from "./students/StaffGuardians";
import { StaffStudents } from "./students/StaffStudents";
import { StaffTags } from "./students/StaffTags";
import { StaffCirculars } from "./comm/StaffCirculars";
import { StaffGroups } from "./comm/StaffGroups";
import { StaffGroupsManage } from "./comm/StaffGroupsManage";
import { StaffChatSettings } from "./comm/StaffChatSettings";
import { StaffHub } from "./comm/StaffHub";
import { OpsMaintenance, OpsBusMaintenance } from "./ops/OpsMaintenance";
import { OpsSupportPage, OpsCallsPage, OpsAutomationPage } from "./ops/OpsPage";
import { OpsTransport } from "./ops/OpsTransport";
import { StaffClassrooms } from "./learning/StaffClassrooms";
import { StaffHomework, StaffTests } from "./learning/StaffHomework";
import { StaffStation } from "./station/StaffStation";
import { HR_B_SCREENS } from "./hr-b";
import { HR_A_SCREENS } from "./hr-a";
import { ProcurementScreen, StudentFinanceScreen } from "./finance";
import { StaffHrTraining } from "./hr-a/StaffHrTraining";
import { StaffAdmin } from "./admin/StaffAdmin";
import { StaffDuties } from "./admin/StaffDuties";
import { StaffMeetings } from "./admin/StaffMeetings";
import { StaffCollaboration } from "./collaboration/StaffCollaboration";
import { StaffEvents } from "./events/StaffEvents";
import { StaffFamilyVisits } from "./family-visits/StaffFamilyVisits";
import { StaffHealth } from "./care/StaffHealth";
import { StaffGuidance } from "./care/StaffGuidance";
import { StaffRemedial } from "./care/StaffRemedial";
import { StaffGifted } from "./care/StaffGifted";
import { StaffEvaluation } from "./eval/StaffEvaluation";
import { StaffVisits } from "./eval/StaffVisits";
import { StaffSupervision } from "./eval/StaffSupervision";
import { StaffReports } from "./eval/StaffReports";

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
  students: StaffStudents,
  guardians: StaffGuardians,
  tags: StaffTags,
  family_requests: StaffFamilyRequests,
  circulars: StaffCirculars,
  comm_groups: StaffGroups,
  comm_manage: StaffGroupsManage,
  chat_settings: StaffChatSettings,
  comm_hub: StaffHub,
  station: StaffStation,
  classrooms: StaffClassrooms,
  homework: StaffHomework,
  tests: StaffTests,
  maintenance: OpsMaintenance,
  bus_maintenance: OpsBusMaintenance,
  transport: OpsTransport,
  support: OpsSupportPage,
  calls: OpsCallsPage,
  automation: OpsAutomationPage,
  procurement: ProcurementScreen,
  student_finance: StudentFinanceScreen,
  ...(HR_A_SCREENS as Partial<Record<StaffKey, React.ComponentType<{ onBack: () => void }>>>),
  ...(HR_B_SCREENS as Partial<Record<StaffKey, React.ComponentType<{ onBack: () => void }>>>),
  hr_training: StaffHrTraining,
  admin: StaffAdmin,
  duties: StaffDuties,
  meetings: StaffMeetings,
  collaboration: StaffCollaboration,
  family_visits: StaffFamilyVisits,
  events: StaffEvents,
  health: StaffHealth,
  student_guidance: StaffGuidance,
  remedial_plans: StaffRemedial,
  gifted_care: StaffGifted,
  evaluation: StaffEvaluation,
  visits: StaffVisits,
  supervision: StaffSupervision,
  reports: StaffReports,
};
