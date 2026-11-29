// Ops (ws/14): support summary cards — native mirror of web SupportSummary (support/summary.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { orgSchools, supportSummary } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import type { SupportTab } from "./sp-shared";

const CARDS: [string, string, SupportTab, string][] = [
  ["open", "المفتوحة", "manage", "open"], ["unassigned", "بلا مسؤول", "manage", "unassigned"], ["waiting", "بانتظار رد", "manage", "waiting"],
  ["overdue", "المتأخرة", "manage", "overdue"], ["resolved", "المحلولة", "manage", "done"], ["mine_assigned", "المسندة إليّ", "assigned", "open"],
];

export function SpSupportSummary({ role, orgId, schoolId, onPick }: {
  role: string; orgId: string | null; schoolId: string | null; onPick: (tab: SupportTab, st?: string) => void;
}) {
  const owner = role === "org_owner";
  const [school, setSchool] = useState("");
  const scopeSchool = owner ? school || null : schoolId;
  const [choose, chooseNode] = useChoose();
  const branches = useLoad(() => (owner && orgId ? orgSchools(orgId, true) : Promise.resolve([])), [owner, orgId]);
  const q = useLoad(() => supportSummary(scopeSchool), [scopeSchool]);
  const d = q.data;

  return (
    <View style={{ gap: 10 }}>
      {owner ? (
        <Button variant="secondary" title={school ? String((branches.data ?? []).find((s) => s.id === school)?.name ?? "—") : "كل مدارس المجموعة"}
          onPress={() => choose("المدرسة", ["كل مدارس المجموعة", ...(branches.data ?? []).map((s) => String(s.name))], (l) => {
            const s = (branches.data ?? []).find((x) => x.name === l);
            setSchool(s ? String(s.id) : "");
          })} />
      ) : null}
      {q.error ? <Notice tone="error">تعذّر تحميل الملخص</Notice> : null}
      {q.loading && !d ? <AppText color={T.text2} align="center">جارٍ التحميل…</AppText> : null}
      {d ? (
        <View style={st.grid}>
          {CARDS.map(([k, l, tab, stt]) => (
            <Button key={k} variant="secondary" title={`${d[k] ?? 0} — ${l}`} onPress={() => onPick(tab, stt)} />
          ))}
        </View>
      ) : null}
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
