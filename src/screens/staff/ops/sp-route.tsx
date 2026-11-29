// Ops (ws/14): route picker (dept + eligible person) — native mirror of web RoutePicker (support/route-picker.tsx).
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { supportRouteCandidates, supportRouteDepartments, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { spRoleLabel } from "./sp-shared";

export type SpRouteCand = { user_id: string; name: string; role: string; school_name: string; dept_name: string | null };

export function SpRoutePicker({ school, ticket, dept, onDept, who, onWho, showDept = true }: {
  school: string; ticket?: string | null; dept: string; onDept: (v: string) => void; who: SpRouteCand | null; onWho: (v: SpRouteCand | null) => void; showDept?: boolean;
}) {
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
          <AppText variant="label" color={T.ink}>القسم الموجّه إليه <AppText variant="micro" color={T.text2}>(اختياري — منفصل عن تصنيف المشكلة)</AppText></AppText>
          <Button
            title={!school ? "اختر الفرع أولًا" : dept ? String(deptName ?? "—") : "بدون قسم — البحث في جميع المؤهلين بالفرع"}
            variant="secondary"
            onPress={() => school && choose("القسم الموجّه إليه", ["بدون قسم — البحث في جميع المؤهلين بالفرع", ...(depts.data ?? []).map((d) => `${d.name} (${d.eligible} مؤهل)`)], (l) => {
              const found = (depts.data ?? []).find((d) => `${d.name} (${d.eligible} مؤهل)` === l);
              onDept(found ? String(found.id) : ""); onWho(null); setQ("");
            }, undefined, dept ? String(deptName) : undefined)}
          />
          {school && depts.data && depts.data.length === 0 ? <AppText variant="micro" color={T.text2}>لا توجد أقسام في هذا الفرع.</AppText> : null}
        </View>
      ) : null}
      <View style={{ gap: 6 }}>
        <AppText variant="label" color={T.ink}>المسؤول (اختياري — بدون مسؤول تبقى في قائمة غير المسندة{deptName ? ` لقسم ${deptName}` : ""})</AppText>
        {who ? (
          <View style={st.who}>
            <AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{who.name} · {spRoleLabel(who.role)}{who.dept_name ? ` · ${who.dept_name}` : ""} · {who.school_name}</AppText>
            <Button title="إزالة" variant="secondary" onPress={() => onWho(null)} />
          </View>
        ) : (
          <>
            <TextField label="" placeholder={!school ? "اختر الفرع أولًا" : dept ? `ابحث في قسم ${deptName ?? ""} بالاسم أو جزء منه` : "ابحث في الفرع بالاسم (حرفان على الأقل)"} value={q} onChangeText={setQ} editable={!!school} />
            {list.length > 0 ? (
              <ScrollView style={st.candList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                {list.map((c) => (
                  <Pressable key={c.user_id} style={st.cand} onPress={() => { onWho(c); setQ(""); }} accessibilityRole="button">
                    <AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{c.name}</AppText>
                    <AppText variant="micro" color={T.text2}>{spRoleLabel(c.role)} · {c.dept_name ?? "بلا قسم"} · {c.school_name}</AppText>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
            {searched && list.length === 0 ? (
              <View style={st.noCand}>
                <AppText variant="micro" color={T.text2}>{dept ? "لا يوجد مؤهلون في هذا القسم" : "لا يوجد مؤهلون بهذا الاسم في الفرع"}.{dept ? "" : " أو اترك التذكرة بلا مسؤول."}</AppText>
                {dept ? <Button title="البحث على مستوى الفرع" variant="secondary" onPress={() => onDept("")} /> : null}
              </View>
            ) : null}
          </>
        )}
      </View>
      {chooseNode}
    </View>
  );
}

const st = StyleSheet.create({
  who: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: T.well, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, alignSelf: "flex-start" },
  candList: { maxHeight: 220, borderWidth: 1, borderColor: T.hairline, borderRadius: 12, backgroundColor: "#FFFFFF" },
  cand: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderBottomWidth: 1, borderBottomColor: T.hairline },
  noCand: { gap: 6, borderWidth: 1, borderStyle: "dashed", borderColor: T.border, borderRadius: 12, padding: 10 },
});
