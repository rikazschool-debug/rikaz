/** حضور اليوم لشعبة حصة لاحقة + بلاغ «غير موجود في حصتي». مصدر الويب: attendance/lessons.tsx SectionToday (la_section_today, la_report_missing). الصلاحيات: معلم الحصة؛ الخادم يحكم. */
import React from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { fetchSectionToday, reportMissing } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { DataState } from "../../../components/StudentKit";
import { DAY_LABEL } from "./common";

import { t as tr } from "../../../i18n";
import { usePal } from "../../../theme/wp12Pal";
export const SectionToday: React.FC<{ slot: string }> = ({ slot }) => {
  const { P } = usePal();

  const q = useLoad(() => fetchSectionToday(slot), [slot]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  if (q.loading) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const d = q.data;
  const rep = async (student: string) => {
    const note = await ask.askText({ title: tr("wp12.att.126"), label: tr("wp12.ads.55"), required: false, confirm: tr("wp12.att.127") });
    if (note === null) return;
    await run(() => reportMissing(slot, student, note || null), tr("wp12.att.128"));
  };
  return (
    <View style={{ gap: 6 }}>
      {node}
      <AppText weight="bold" color={P.ink} style={{ fontSize: 14 }}>{tr("wp12.att.129")}</AppText>
      {d.students.map((x) => (
        <View key={x.student_id} style={{ borderWidth: 1, borderColor: P.border, borderRadius: 12, padding: 10, gap: 6, backgroundColor: P.surface }}>
          <AppText weight="bold" color={P.ink} style={{ fontSize: 13.5 }}>{x.name}</AppText>
          <AppText color={P.muted} style={{ fontSize: 12 }}>{x.status ? DAY_LABEL[x.status] ?? x.status : tr("wp12.att.58")}</AppText>
          {x.status === "present" || x.status === "late" ? <StaffActions><StaffBtn title={tr("wp12.att.130")} variant="ghost" disabled={busy} onPress={() => rep(x.student_id)} /></StaffActions> : null}
        </View>
      ))}
      {ask.node}
    </View>
  );
};
