import React, { useState } from "react";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import { useT } from "../i18n";
import { useStartAlign } from "../i18n/rtl";

import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check } from "../lib/icons";
import { AppText } from "./ui";

const P = (t: Theme, l: string, d: string) => (t.isDark ? d : l);
type Sheet = { title: string; opts: string[]; set: (v: string) => void; fmt?: (v: string) => string; cur?: string };

/** بديل عن Alert.alert للاختيار: ورقة سفلية بخيارات منسّقة (JS فقط). */
export function useChoose(): [(title: string, opts: string[], set: (v: string) => void, fmt?: (v: string) => string, cur?: string) => void, React.ReactNode] {
  const th = useTheme(); const st = use_st(th); const tr = useT(); const align = useStartAlign();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const choose = (title: string, opts: string[], set: (v: string) => void, fmt?: (v: string) => string, cur?: string) => setSheet({ title, opts, set, fmt, cur });
  const node = (
    <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
      <Pressable style={st.backdrop} onPress={() => setSheet(null)} accessibilityLabel={tr("common.close")}>
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color={th.x.title} style={[st.title, { textAlign: align }]}>{sheet?.title ?? ""}</AppText>
          <ScrollView style={st.list}>
            {(sheet?.opts ?? []).map((o) => {
              const on = o === sheet?.cur;
              return (
                <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { sheet?.set(o); setSheet(null); }} style={[st.row, on && st.rowOn]}>
                  <AppText weight={on ? "bold" : "medium"} color={on ? th.x.link : th.x.title} style={st.rowText}>{sheet?.fmt ? sheet.fmt(o) : o}</AppText>
                  {on ? <Check size={18} color={th.x.link} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable accessibilityRole="button" onPress={() => setSheet(null)} style={st.cancel}><AppText weight="bold" color={th.isDark ? th.x.chipOff : "#4E6760"} style={st.rowText}>{tr("common.cancel")}</AppText></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
  return [choose, node];
}

const mk_st = (t: Theme) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: t.s.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, maxHeight: "75%" },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: P(t, "#D6E3DD", t.s.border), marginBottom: 12 },
  title: { fontSize: 16, lineHeight: 24, marginBottom: 8 },
  list: { flexGrow: 0 },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, borderRadius: 16, marginBottom: 6, backgroundColor: P(t, "#F3F9F6", t.s.well) },
  rowOn: { backgroundColor: P(t, "#DDF1EB", t.s.mintStrong) },
  rowText: { fontSize: 14.5 },
  cancel: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
