import type React from "react";
import { StaffHrContracts } from "./StaffHrContracts";
import { StaffHrDocuments } from "./StaffHrDocuments";
import { StaffHrEmployees } from "./StaffHrEmployees";
import { StaffHrLetters } from "./StaffHrLetters";
import { StaffHrPerformance } from "./StaffHrPerformance";
import { StaffHrRecruit } from "./StaffHrRecruit";
import { StaffHrTraining } from "./StaffHrTraining";

/** مفاتيح غير موجودة بعد في StaffKey (staffNav): يضيفها المُدمج ثم يسجل هذه الشاشات. hr_training مسجّل في registry.ts. */
export const HR_A_SCREENS: Record<string, React.ComponentType<{ onBack: () => void }>> = {
  hr_employees: StaffHrEmployees, hr_contracts: StaffHrContracts, hr_documents: StaffHrDocuments, hr_letters: StaffHrLetters,
  hr_recruit: StaffHrRecruit, hr_performance: StaffHrPerformance, hr_training: StaffHrTraining,
};
export { StaffHrContracts, StaffHrDocuments, StaffHrEmployees, StaffHrLetters, StaffHrPerformance, StaffHrRecruit, StaffHrTraining };
