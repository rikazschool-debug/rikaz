/** متابعة المواظبة (إرشاد فقط، لا عقوبات تلقائية). مصدر الويب: attendance/staff.tsx FollowupTab (attendance_alerts). الصلاحيات: attendance.follow|approve|وأدوار المرشد والإدارة. */
import React, { useState } from "react";
import { View } from "react-native";
import { AlertTriangle } from "../../../lib/icons";
import { TextField } from "../../../components/ui";
import { StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { fetchAlerts } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { Hint } from "./common";
import { StaffActions, StaffBtn } from "../../../components/staff/StaffKit";
import { useExport } from "../../../components/staff/useExport";
import { useAuth } from "../../../hooks/useAuth";
import { FOLLOWUP_HEADERS, followupRow } from "./exports";
import { TimelineSheet } from "./RecordsTab";

export const FollowupTab: React.FC<{ school: string }> = ({ school }) => {
  const [days, setDays] = useState("30"); const [min, setMin] = useState("3");
  const ex = useExport(); const { active } = useAuth();
  const [tl, setTl] = useState<{ id: string; name: string } | null>(null);
  const d = Math.min(180, Math.max(1, Number(days) || 30)); const m = Math.max(1, Number(min) || 1);
  const from = new Date(Date.now() - d * 86400e3).toISOString().slice(0, 10);
  const q = useLoad(() => fetchAlerts(school, from, riyadhToday(), m), [school, from, m]);
  return (
    <View style={{ gap: 12 }}>
      <Hint>تنبيهات للمتابعة الإرشادية فقط؛ لا تُطبَّق أي عقوبة تلقائيًا.</Hint>
      <TextField label="آخر (يوم)" keyboardType="number-pad" ltr value={days} onChangeText={(v) => setDays(v.replace(/[^0-9]/g, ""))} />
      <TextField label="الحد الأدنى للتكرار" keyboardType="number-pad" ltr value={min} onChangeText={(v) => setMin(v.replace(/[^0-9]/g, ""))} />
      {q.data?.length ? <StaffActions><StaffBtn title="تصدير التنبيهات (Excel / PDF / CSV)" variant="secondary" onPress={() => void ex.exportTable("تنبيهات المواظبة", FOLLOWUP_HEADERS, (q.data ?? []).map(followupRow), [active?.schoolName ?? "", `آخر ${d} يومًا · التكرار ≥ ${m}`])} /></StaffActions> : null}
      {ex.node}
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا يوجد طلاب تجاوزوا الحد في الفترة" onRetry={q.reload} render={(r) => (
        <StaffRow key={r["student_id"]} icon={AlertTriangle} tone="amber" title={r["student_name"]} lines={[r["section"], `تأخر ${r["late"]} • غياب ${r["absent"]} • خروج مبكر ${r["early_out"]}`]} onPress={() => setTl({ id: r["student_id"], name: r["student_name"] })} />
      )} />
      <TimelineSheet student={tl} days={d} onClose={() => setTl(null)} />
    </View>
  );
};
