// Ops (ws/14): support summary cards — native mirror of web SupportSummary (support/summary.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { orgSchools, supportSummary } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import type { SupportTab } from "./sp-shared";

const CARDS: [string, string, SupportTab, string][] = [
  ["open", "sp.sum.open", "manage", "open"], ["unassigned", "sp.sum.unassigned", "manage", "unassigned"], ["waiting", "sp.sum.waiting", "manage", "waiting"],
  ["overdue", "sp.sum.overdue", "manage", "overdue"], ["resolved", "sp.sum.resolved", "manage", "done"], ["mine_assigned", "sp.sum.mine", "assigned", "open"],
];

export function SpSupportSummary({ role, orgId, schoolId, onPick }: {
  role: string; orgId: string | null; schoolId: string | null; onPick: (tab: SupportTab, st?: string) => void;
}) {
  const tr = useT();
  const th = useTheme();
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
        <Button variant="secondary" title={school ? String((branches.data ?? []).find((s) => s.id === school)?.name ?? "—") : tr("sp.sum.allSchools")}
          onPress={() => choose(tr("sp.sum.school"), [tr("sp.sum.allSchools"), ...(branches.data ?? []).map((s) => String(s.name))], (l) => {
            const s = (branches.data ?? []).find((x) => x.name === l);
            setSchool(s ? String(s.id) : "");
          })} />
      ) : null}
      {q.error ? <Notice tone="error">{tr("sp.sum.err")}</Notice> : null}
      {q.loading && !d ? <AppText color={th.s.text2} align="center">{tr("common.loading")}</AppText> : null}
      {d ? (
        <View style={st.grid}>
          {CARDS.map(([k, l, tab, stt]) => (
            <Button key={k} variant="secondary" title={`${d[k] ?? 0} — ${tr(l)}`} onPress={() => onPick(tab, stt)} />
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
