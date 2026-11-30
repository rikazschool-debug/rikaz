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

import { t as tr } from "../../../i18n";
import { lazy } from "../../../i18n/wp12lazy";
const COLS: [string, string][] = lazy(() => ([["expected", tr("wp12.att.31")], ["resolved", tr("wp12.att.32")], ["unresolved", tr("wp12.att.33")], ["completion_rate", tr("wp12.att.34")], ["records", tr("wp12.att.35")], ["present", tr("wp12.adm.381")], ["late", tr("wp12.adm.65")], ["absent", tr("wp12.adm.382")], ["excused", tr("wp12.att.36")], ["pending", tr("wp12.att.37")], ["early_out", tr("wp12.att.38")], ["attendance_rate", tr("wp12.att.39")]]), true);
export const CompareTab: React.FC<{ org: string }> = ({ org }) => {
  const [from, setFrom] = useState(riyadhToday()); const [to, setTo] = useState(riyadhToday());
  const q = useLoad(() => (org ? fetchCompare(org, from, to) : Promise.resolve([])), [org, from, to]);
  return (
    <View style={{ gap: 12 }}>
      <Hint>{tr("wp12.att.40")}</Hint>
      <DateField label={tr("wp12.adm.215")} value={from} max={to} onChange={(v) => v && setFrom(v)} />
      <DateField label={tr("wp12.adm.216")} value={to} min={from} max={riyadhToday()} onChange={(v) => v && setTo(v)} />
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle={tr("wp12.att.41")} onRetry={q.reload} render={(r) => (
        <Panel key={r["school_id"]} title={r["school_name"]}><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{COLS.map(([k, l]) => <KV key={k} k={l} v={r[k] == null ? "—" : String(r[k])} />)}</View></Panel>
      )} />
    </View>
  );
};
