// Ops (ws/14): route picker (dept + eligible person) — native mirror of web RoutePicker (support/route-picker.tsx).
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { supportRouteCandidates, supportRouteDepartments, type Row } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { spRoleLabel } from "./sp-shared";

export type SpRouteCand = { user_id: string; name: string; role: string; school_name: string; dept_name: string | null };

export function SpRoutePicker({ school, ticket, dept, onDept, who, onWho, showDept = true }: {
  school: string; ticket?: string | null; dept: string; onDept: (v: string) => void; who: SpRouteCand | null; onWho: (v: SpRouteCand | null) => void; showDept?: boolean;
}) {
  const tr = useT();
  const th = useTheme();
  const [q, setQ] = useState("");
  const [choose, chooseNode] = useChoose();
  const depts = useLoad(() => (school ? supportRouteDepartments(school, ticket ?? null) : Promise.resolve([] as Row[])), [school, ticket]);
  const enabled = !!school && (q.trim().length >= 2 || !!dept);
  const cands = useLoad(() => (enabled ? supportRouteCandidates(school, dept || null, q.trim() || null, ticket ?? null) : Promise.resolve([] as Row[])), [school, dept, q, ticket]);
  const deptName = (depts.data ?? []).find((d) => d.id === dept)?.name as string | undefined;
  const list = (cands.data ?? []) as unknown as SpRouteCand[];
  const searched = enabled && !cands.loading;
  const eligibleLabel = (d: Row) => tr("sp.ro.eligible", { name: d.name, n: d.eligible });

  return (
    <View style={{ gap: 10 }}>
      {showDept ? (
        <View style={{ gap: 4 }}>
          <AppText variant="label" color={th.s.ink}>{tr("sp.ro.deptLabel")} <AppText variant="micro" color={th.s.text2}>{tr("sp.ro.deptOpt")}</AppText></AppText>
          <Button
            title={!school ? tr("sp.ro.pickSchool") : dept ? String(deptName ?? "—") : tr("sp.ro.noDept")}
            variant="secondary"
            onPress={() => school && choose(tr("sp.ro.deptLabel"), [tr("sp.ro.noDept"), ...(depts.data ?? []).map((d) => eligibleLabel(d))], (l) => {
              const found = (depts.data ?? []).find((d) => eligibleLabel(d) === l);
              onDept(found ? String(found.id) : ""); onWho(null); setQ("");
            }, undefined, dept ? String(deptName) : undefined)}
          />
          {school && depts.data && depts.data.length === 0 ? <AppText variant="micro" color={th.s.text2}>{tr("sp.ro.noDepts")}</AppText> : null}
        </View>
      ) : null}
      <View style={{ gap: 6 }}>
        <AppText variant="label" color={th.s.ink}>{tr("sp.ro.whoLabel", { dept: deptName ? tr("sp.ro.forDept", { dept: deptName }) : "" })}</AppText>
        {who ? (
          <View style={st(th).who}>
            <AppText color={th.s.ink} style={{ flex: 1, fontSize: 13 }}>{who.name} · {spRoleLabel(who.role)}{who.dept_name ? ` · ${who.dept_name}` : ""} · {who.school_name}</AppText>
            <Button title={tr("sp.ro.remove")} variant="secondary" onPress={() => onWho(null)} />
          </View>
        ) : (
          <>
            <TextField label="" placeholder={!school ? tr("sp.ro.pickSchool") : dept ? tr("sp.ro.searchDept", { dept: deptName ?? "" }) : tr("sp.ro.searchBranch")} value={q} onChangeText={setQ} editable={!!school} />
            {list.length > 0 ? (
              <ScrollView style={st(th).candList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                {list.map((c) => (
                  <Pressable key={c.user_id} style={st(th).cand} onPress={() => { onWho(c); setQ(""); }} accessibilityRole="button">
                    <AppText color={th.s.ink} style={{ flex: 1, fontSize: 13 }}>{c.name}</AppText>
                    <AppText variant="micro" color={th.s.text2}>{spRoleLabel(c.role)} · {c.dept_name ?? tr("sp.ro.noDeptShort")} · {c.school_name}</AppText>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
            {searched && list.length === 0 ? (
              <View style={st(th).noCand}>
                <AppText variant="micro" color={th.s.text2}>{dept ? tr("sp.ro.noCandDept") : tr("sp.ro.noCandBranch")}{dept ? "" : tr("sp.ro.orLeave")}</AppText>
                {dept ? <Button title={tr("sp.ro.searchAll")} variant="secondary" onPress={() => onDept("")} /> : null}
              </View>
            ) : null}
          </>
        )}
      </View>
      {chooseNode}
    </View>
  );
}

const st = (th: ReturnType<typeof useTheme>) => StyleSheet.create({
  who: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: th.s.well, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, alignSelf: "flex-start" },
  candList: { maxHeight: 220, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 12, backgroundColor: th.s.surface },
  cand: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderBottomWidth: 1, borderBottomColor: th.s.hairline },
  noCand: { gap: 6, borderWidth: 1, borderStyle: "dashed", borderColor: th.s.border, borderRadius: 12, padding: 10 },
});
