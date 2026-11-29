/** حضور اليوم لشعبة حصة لاحقة + بلاغ «غير موجود في حصتي». مصدر الويب: attendance/lessons.tsx SectionToday (la_section_today, la_report_missing). الصلاحيات: معلم الحصة؛ الخادم يحكم. */
import React from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { fetchSectionToday, reportMissing } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { DataState } from "../../../components/StudentKit";
import { DAY_LABEL } from "./common";

export const SectionToday: React.FC<{ slot: string }> = ({ slot }) => {
  const q = useLoad(() => fetchSectionToday(slot), [slot]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  if (q.loading) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const d = q.data;
  const rep = async (student: string) => {
    const note = await ask.askText({ title: "ملاحظة للإدارة (اختياري)", label: "الملاحظة", required: false, confirm: "إرسال البلاغ" });
    if (note === null) return;
    await run(() => reportMissing(slot, student, note || null), "أُرسل البلاغ للإدارة");
  };
  return (
    <View style={{ gap: 6 }}>
      {node}
      <AppText weight="bold" color="#0F2A25" style={{ fontSize: 14 }}>حضور اليوم لهذه الشعبة</AppText>
      {d.students.map((x) => (
        <View key={x.student_id} style={{ borderWidth: 1, borderColor: "#E1EEE8", borderRadius: 12, padding: 10, gap: 6, backgroundColor: "#fff" }}>
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13.5 }}>{x.name}</AppText>
          <AppText color="#6B7F79" style={{ fontSize: 12 }}>{x.status ? DAY_LABEL[x.status] ?? x.status : "لم يُرصد"}</AppText>
          {x.status === "present" || x.status === "late" ? <StaffActions><StaffBtn title="غير موجود في حصتي" variant="ghost" disabled={busy} onPress={() => rep(x.student_id)} /></StaffActions> : null}
        </View>
      ))}
      {ask.node}
    </View>
  );
};
