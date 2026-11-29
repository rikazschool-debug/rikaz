import React from "react";
import { View } from "react-native";
import { AuthPreviewContext } from "../hooks/useAuth";
import { FontSetContext, READEX } from "../theme/fontSet";
import { StaffShell } from "../screens/staff/StaffShell";
import { TeacherShell } from "../screens/teacher/TeacherShell";

/** حالات harness لقدرات الخادم في القائمة (ws/04 r7): رد إيجابي، رد سلبي، فشل الاستدعاء (يجب ألا يُخفي شيئًا).
 *  `{ __fail: 1 }` في MOCKS يعني أن الـ harness المحلي يرد 500 (تعديل Preview محلي لا يُدمج). */
const noop = () => undefined;
const FAIL = { __fail: 1 };
const wrap = (role: string, node: React.ReactNode) => {
  const c = { key: "s", role, personName: "عبدالله الراشد", orgId: "o", orgName: "مدرسة الاختبار", schoolId: "1", schoolName: "مدرسة الاختبار", departmentId: null, title: role === "teacher" ? "معلم" : "مرشد طلابي" };
  return (
    <FontSetContext.Provider value={READEX}>
      <AuthPreviewContext.Provider value={{ fullName: "عبدالله الراشد", contexts: [c], active: c, perms: null, chooseContext: async () => {}, contextsLoading: false, contextsError: false, reloadContexts: async () => {}, signOut: async () => true } as never}>
        <View style={{ flex: 1, backgroundColor: "#F3F9F6" }}>{node}</View>
      </AuthPreviewContext.Provider>
    </FontSetContext.Provider>
  );
};
const EMP = { employee: { id: "e1", full_name: "عبدالله الراشد", job_title: "مرشد" }, assignments: [] };
const CAPS = { owner: false, delegated: 0, family: false, tpl_view: false, schools: [{ id: "1", name: "مدرسة الاختبار", trip: { view: true }, general: { view: true }, course: { view: true } }] };
const POS = { staff_view: true, hr_my_employment: EMP, evt_caps: CAPS };
const NEG = { staff_view: false, hr_my_employment: null, evt_caps: { owner: false, delegated: 0, family: false, tpl_view: false, schools: [] } };
const BAD = { staff_view: FAIL, hr_my_employment: FAIL, evt_caps: FAIL };
const staff = () => wrap("counselor", <StaffShell onSwitch={noop} initialTab="more" />);
const teacher = () => wrap("teacher", <TeacherShell onSwitch={noop} />);
export const SERVERNAV_CASES: Record<string, { MOCKS: Record<string, unknown>; render: () => React.ReactNode }> = {
  "sn-st-pos": { MOCKS: POS, render: staff }, "sn-st-neg": { MOCKS: NEG, render: staff }, "sn-st-fail": { MOCKS: BAD, render: staff },
  "sn-t-pos": { MOCKS: POS, render: teacher }, "sn-t-neg": { MOCKS: NEG, render: teacher }, "sn-t-fail": { MOCKS: BAD, render: teacher },
};
