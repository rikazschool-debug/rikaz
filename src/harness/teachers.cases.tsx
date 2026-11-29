import React from "react";
import { View } from "react-native";
import { AuthPreviewContext } from "../hooks/useAuth";
import { FontSetContext, READEX } from "../theme/fontSet";
import { StaffTeachers } from "../screens/staff/teachers/StaffTeachers";

/** حالات harness لمسار teachers (ws/02). تُربط في Preview.tsx من المُدمِج: CASE_DATA يُدمج من TEACHERS_CASE_DATA، والحالات من teachersCase(name). */
const noop = () => undefined;
const DIR = [
  { employee_id: "e1", full_name: "خالد عبدالله العتيبي", employee_no: "1024", job_title: "معلم رياضيات", assignment_note: "الصف الثالث / أ", department: "الرياضيات", phone: "0551234567", kind: "تعليمي", school_name: "مدرسة الاختبار", account: "linked" },
  { employee_id: "e2", full_name: "نورة سعد القحطاني", employee_no: "1031", job_title: "معلمة علوم", assignment_note: null, department: "العلوم", phone: "0557654321", kind: "تعليمي", school_name: "مدرسة الاختبار", account: "none" },
  { employee_id: "e3", full_name: "فهد محمد الشهري", employee_no: "2005", job_title: "سكرتير", assignment_note: "الإدارة", department: "الشؤون الإدارية", phone: "0503334444", kind: "إداري", school_name: "مدرسة الاختبار", account: "inactive" },
];
const PRES = [{ employee_id: "e1", online: true, last_seen: null }, { employee_id: "e2", online: false, last_seen: "2026-11-29T08:00:00Z" }, { teacher_id: "t1", online: true, last_seen: null }];
const TEACH = [
  { id: "t1", school_id: "1", user_id: "u1", full_name: "خالد عبدالله العتيبي", display_name: "خالد العتيبي", email: "k@example.com", phone: "966551234567", specialization: "رياضيات", department_id: "d1", status: "active", created_at: "2026-09-01T00:00:00Z", departments: { name: "الرياضيات" } },
  { id: "t2", school_id: "1", user_id: null, full_name: "نورة سعد القحطاني", display_name: "نورة سعد القحطاني", email: "n@example.com", phone: "0557654321", specialization: "علوم", department_id: "d2", status: "inactive", created_at: "2026-09-02T00:00:00Z", departments: { name: "العلوم" } },
];
const EXTRA = [{ employee_id: "e1", teacher_id: "t1", employee_no: "1024", assignment_title: "معلم أول", school_name: "مدرسة الاختبار", stages: "الابتدائية، المتوسطة" }, { employee_id: "e2", teacher_id: "t2", employee_no: "1031", assignment_title: null, school_name: "مدرسة الاختبار", stages: null }];
const IDS = [{ teacher_id: "t1", national_id: "1012345678", hr_national_id: "1012345678", state: "ready", problem: null }, { teacher_id: "t2", national_id: null, hr_national_id: "1098765432", state: "missing", problem: "الهوية غير مسجلة" }];
export const TEACHERS_CASE_DATA: Record<string, { MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {
  "tc-dir": { MOCKS: { school_staff_directory_details: DIR, staff_directory_tools: { tag_view: true, tags: [{ id: "g1", name: "رائد", active: true, assignable: true }], employees: { e1: { assignment_edit: true, tags_edit: true, tags: ["g1"] }, e2: { assignment_edit: true, tags_edit: true, tags: [] }, e3: { assignment_edit: false, tags_edit: false, tags: [] } } }, staff_hr_identity: [{ employee_id: "e1", national_id: "1012345678" }, { employee_id: "e2", national_id: null }], edu_staff_presence: PRES } },
  "tc-dir-view": { MOCKS: { school_staff_directory_details: DIR, staff_directory_tools: { tag_view: false, tags: [], employees: {} }, edu_staff_presence: PRES } },
  "tc-list": { MOCKS: { staff_extra: EXTRA, teacher_id_status: IDS, staff_hr_identity: [{ employee_id: "e1", national_id: "1012345678" }], edu_staff_presence: PRES }, TBL: { teachers: TEACH, departments: [{ id: "d1", name: "الرياضيات" }, { id: "d2", name: "العلوم" }] } },
};
TEACHERS_CASE_DATA["tc-list-view"] = TEACHERS_CASE_DATA["tc-list"]!;

const ctx = (role: string) => ({ key: "s", role, personName: "اختبار", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: "" });
const wrap = (role: string, perms: Record<string, boolean> | null) => {
  const c = ctx(role);
  return <FontSetContext.Provider value={READEX}><AuthPreviewContext.Provider value={{ fullName: "اختبار", contexts: [c], active: c, perms, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}><View style={{ flex: 1, backgroundColor: "#F3F9F6" }}><StaffTeachers onBack={noop} /></View></AuthPreviewContext.Provider></FontSetContext.Provider>;
};
export function teachersCase(name: string): React.ReactElement | null {
  if (name === "tc-dir") return wrap("principal", { "people_staff.view": true, "people_identity.view": true });
  if (name === "tc-dir-view") return wrap("principal", null);
  if (name === "tc-list") return wrap("dept_head", { "people_staff.edit": true, "people_identity.view": true, "people_identity.edit": true });
  if (name === "tc-list-view") return wrap("dept_head", { "people_identity.view": true });
  return null;
}
