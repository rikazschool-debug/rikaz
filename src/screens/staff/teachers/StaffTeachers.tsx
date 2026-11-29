/** الكادر التعليمي والإداري (ws/02 teachers).
 *  مصدر الويب: src/routes/_authenticated/app/teachers.tsx (StaffPage: دليل الموارد البشرية لمن يراه، وإلا قائمة المعلمين + الهوية).
 *  مفاتيح الصلاحية: people_staff.view|edit، people_identity.view|edit (الدور الافتراضي مدير/مالك + المنح؛ الخادم يحكم). */
import React from "react";
import { SSubPage } from "../../../components/student/SKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { canEditIdentity, canEditStaff, canViewIdentity, seesStaffDirectory, teachersLabel } from "../../../lib/staffCaps.teachers";
import { StaffDirectoryView } from "./StaffDirectoryView";
import { TeachersListView } from "./TeachersListView";

export const StaffTeachers: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const { role, perms } = useStaffCan();
  const school = active?.schoolId ?? "";
  const dirMode = seesStaffDirectory(role, perms);
  return (
    <SSubPage title={teachersLabel(role)} onBack={onBack}>
      {dirMode
        ? <StaffDirectoryView key={school} school={school} idView={canViewIdentity(perms)} />
        : <TeachersListView key={school} school={school} role={role} canWrite={canEditStaff(role, perms)} idView={canViewIdentity(perms)} idEdit={canEditIdentity(perms)} />}
    </SSubPage>
  );
};
