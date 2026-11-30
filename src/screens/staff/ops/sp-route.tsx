// Ops (ws/14): route picker (dept + eligible person) — native mirror of web RoutePicker (support/route-picker.tsx).
import React, { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { supportRouteCandidates, supportRouteDepartments, type Row } from "../../../api/staff-ops";
import { translate as tx } from "../../../i18n/core";
import { useThemedStyles, useTheme } from "../../../theme/ThemeProvider";
import { spRoleLabel } from "./sp-shared";

export type SpRouteCand = { user_id: string; name: string; role: string; school_name: string; dept_name: string | null };

export function SpRoutePicker({ school, ticket, dept, onDept, who, onWho, showDept = true }: {
  school: string; ticket?: string | null; dept: string; onDept: (v: string) => void; who: SpRouteCand | null; onWho: (v: SpRouteCand | null) => void; showDept?: boolean;
}) {
  const th = useTheme();
  const T = th.s;
  const st = useThemedStyles((t) => ({
    who: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: t.s.well, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, alignSelf: "flex-start" },
    candList: { maxHeight: 220, borderWidth: 1, borderColor: t.s.hairline, borderRadius: 12, backgroundColor: t.s.surface },
    cand: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderBottomWidth: 1, borderBottomColor: t.s.hairline },
    noCand: { gap: 6, borderWidth: 1, borderStyle: "dashed", borderColor: t.s.border, borderRadius: 12, padding: 10 },
  }));
  const none = tx("ops8.r0");
  const [q, setQ] = useState("");
  const [choose, chooseNode] = useChoose();
  const depts = useLoad(() => (school ? supportRouteDepartments(school, ticket ?? null) : Promise.resolve([] as Row[])), [school, ticket]);
  const enabled = !!school && (q.trim().length >= 2 || !!dept);
  const cands = useLoad(() => (enabled ? supportRouteCandidates(school, dept || null, q.trim() || null, ticket ?? null) : Promise.resolve([] as Row[])), [school, dept, q, ticket]);
  const deptName = (depts.data ?? []).find((d) => d.id === dept)?.name as string | undefined;
  const list = (cands.data ?? []) as unknown as SpRouteCand[];
  const searched = enabled && !cands.loading;

  return (
    <View style={{ gap: 10 }}>
      {showDept ? (
        <View style={{ gap: 4 }}>
          <AppText variant="label" color={T.ink}>{tx("ops8.r2")} <AppText variant="micro" color={T.text2}>{tx("ops8.r3")}</AppText></AppText>
          <Button
            title={!school ? tx("ops8.r1") : dept ? String(deptName ?? "—") : none}
            variant="secondary"
            onPress={() => school && choose(tx("ops8.r2"), [none, ...(depts.data ?? []).map((d) => tx("ops8.r4", { p0: String(d.name), p1: String(d.eligible) }))], (l) => {
              const found = (depts.data ?? []).find((d) => tx("ops8.r4", { p0: String(d.name), p1: String(d.eligible) }) === l);
              onDept(found ? String(found.id) : ""); onWho(null); setQ("");
            }, undefined, dept ? String(deptName) : undefined)}
          />
          {school && depts.data && depts.data.length === 0 ? <AppText variant="micro" color={T.text2}>{tx("ops8.r5")}</AppText> : null}
        </View>
      ) : null}
      <View style={{ gap: 6 }}>
        <AppText variant="label" color={T.ink}>{tx("ops8.r6")}{deptName ? tx("ops8.r7", { p0: deptName }) : ""})</AppText>
        {who ? (
          <View style={st.who}>
            <AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{who.name} · {spRoleLabel(who.role)}{who.dept_name ? ` · ${who.dept_name}` : ""} · {who.school_name}</AppText>
            <Button title={tx("ops8.r8")} variant="secondary" onPress={() => onWho(null)} />
          </View>
        ) : (
          <>
            <TextField label="" placeholder={!school ? tx("ops8.r1") : dept ? tx("ops8.r9", { p0: deptName ?? "" }) : tx("ops8.r10")} value={q} onChangeText={setQ} editable={!!school} />
            {list.length > 0 ? (
              <ScrollView style={st.candList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                {list.map((c) => (
                  <Pressable key={c.user_id} style={st.cand} onPress={() => { onWho(c); setQ(""); }} accessibilityRole="button">
                    <AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{c.name}</AppText>
                    <AppText variant="micro" color={T.text2}>{spRoleLabel(c.role)} · {c.dept_name ?? tx("ops8.r11")} · {c.school_name}</AppText>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
            {searched && list.length === 0 ? (
              <View style={st.noCand}>
                <AppText variant="micro" color={T.text2}>{dept ? tx("ops8.r12") : tx("ops8.r13")}.{dept ? "" : tx("ops8.r14")}</AppText>
                {dept ? <Button title={tx("ops8.r15")} variant="secondary" onPress={() => onDept("")} /> : null}
              </View>
            ) : null}
          </>
        )}
      </View>
      {chooseNode}
    </View>
  );
}

