/** مقارنة الفروع (لمالك المؤسسة فقط). مصدر الويب: attendance/staff.tsx CompareTab (attendance_compare). التصدير غير متاح في التطبيق. */
import React, { useState } from "react";
import { View } from "react-native";
import { DateField } from "../../../components/DateField";
import { StaffList } from "../../../components/staff/StaffKit";
import { fetchCompare } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { Panel, KV } from "../students/kit";
import { Hint } from "./common";

const COLS: [string, string][] = [["expected", "المتوقعون"], ["resolved", "محسوم"], ["unresolved", "غير محسوم"], ["completion_rate", "اكتمال الرصد %"], ["records", "سجلات"], ["present", "حاضر"], ["late", "متأخر"], ["absent", "غائب"], ["excused", "بعذر"], ["pending", "بانتظار المراجعة"], ["early_out", "خروج مبكر"], ["attendance_rate", "نسبة الحضور من المحسوم %"]];
export const CompareTab: React.FC<{ org: string }> = ({ org }) => {
  const [from, setFrom] = useState(riyadhToday()); const [to, setTo] = useState(riyadhToday());
  const q = useLoad(() => (org ? fetchCompare(org, from, to) : Promise.resolve([])), [org, from, to]);
  return (
    <View style={{ gap: 12 }}>
      <Hint>لمالك المؤسسة فقط. المتوقعون = الطلاب المسكّنون في أيام الدراسة حتى اليوم. اكتمال الرصد = المحسوم ÷ المتوقعين. نسبة الحضور = (حاضر + متأخر) ÷ المحسوم فقط، وليست نسبة نهائية لكل المتوقعين ما لم يكتمل الرصد. التوقيت المعتمد: الرياض.</Hint>
      <DateField label="من" value={from} max={to} onChange={(v) => v && setFrom(v)} />
      <DateField label="إلى" value={to} min={from} max={riyadhToday()} onChange={(v) => v && setTo(v)} />
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد بيانات" onRetry={q.reload} render={(r) => (
        <Panel key={r["school_id"]} title={r["school_name"]}><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{COLS.map(([k, l]) => <KV key={k} k={l} v={r[k] == null ? "—" : String(r[k])} />)}</View></Panel>
      )} />
    </View>
  );
};
