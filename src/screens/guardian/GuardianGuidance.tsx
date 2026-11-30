import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { G, GHeader, GKids } from "../../components/guardian/GSub";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner } from "../../components/staff/StaffKit";
import { HeartHandshake } from "../../lib/icons";
import { useLoad } from "../../hooks/useLoad";
import { eduFamilyGuidance, eduFamilyGuidanceRead } from "../../api/staff-finance";
import { t as tt } from "../../i18n";

import { useTheme, type Theme } from "../../theme/ThemeProvider";
/** رسائل المتابعة لولي الأمر: الملخصات التي اختار المرشد مشاركتها فقط (edu_family_guidance)؛ لا الحالة ولا الملاحظات ولا الملفات. */
/** رسائل المتابعة لولي الأمر: الملخصات التي اختار المرشد مشاركتها فقط (edu_family_guidance)؛ لا الحالة ولا الملاحظات ولا الملفات. */
export const GuardianGuidance: React.FC<{ studentId: string; name: string; onBack: () => void; kids?: { id: string; name: string }[]; onSwitch?: (id: string) => void }> = ({ studentId, name, onBack, kids, onSwitch }) => { const th = useTheme(); const G = th.s; const st = React.useMemo(() => mk_st(th), [th]); 
  const q = useLoad(() => eduFamilyGuidance(studentId), [studentId]);
  const { busy, run, node } = useRunner();
  const items = q.data ?? [];
  return (
    <View style={st.screen}>
      <GHeader title={tt("gGuid.1")} subtitle={name.split(/\s+/)[0]} onBack={onBack} />
      <ScrollView contentContainerStyle={st.content}>
        {kids && kids.length > 1 ? <GKids kids={kids} value={studentId} onChange={(id) => onSwitch?.(id)} /> : null}
        {node}
        <DataState loading={q.loading && !q.data} error={q.error} empty={!q.loading && !items.length} emptyTitle={tt("gGuid.2")} onRetry={q.reload}>
          {items.map((i) => (
            <StaffRow key={i.id} icon={HeartHandshake} tone={i.read ? "muted" : "mint"} title={tt("gGuid.3", { date: i.date })} lines={[i.summary, i.recommendations ? tt("gGuid.4", { recommendations: i.recommendations }) : null, i.read ? tt("gGuid.5") : null]}>
              {!i.read ? <StaffActions><Button title={tt("gGuid.5")} variant="secondary" disabled={busy} onPress={() => void run(() => eduFamilyGuidanceRead(i.id), tt("gGuid.6"), q.reload)} /></StaffActions> : null}
            </StaffRow>
          ))}
        </DataState>
        {!q.loading && !items.length && !q.error ? <AppText color={G.muted} style={{ fontSize: 12, textAlign: "center" }}>{tt("gGuid.7")}</AppText> : null}
      </ScrollView>
    </View>
  );
};

const mk_st = (th: Theme) => { const G = th.s;  return StyleSheet.create({ screen: { flex: 1, backgroundColor: G.canvas }, content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 12 } }); };
