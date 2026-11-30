import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check, ChevronDown } from "../lib/icons";
import { AppText } from "./ui";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import { useT } from "../i18n";
import { useStartAlign } from "../i18n/rtl";
const P = (t: Theme, l: string, d: string) => (t.isDark ? d : l);


export type SelectOption = { value: string; label: string };

/** قائمة منسدلة (JS فقط): حقل يفتح قائمة خيارات في نافذة. */
export function SelectField({ label, value, options, onChange, placeholder }: { label: string; value: string | null; options: SelectOption[]; onChange: (v: string) => void; placeholder?: string }) {
  const th = useTheme(); const st = use_st(th); const tr = useT(); const align = useStartAlign();
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value);
  return (
    <View style={st.field}>
      <AppText variant="label" color={th.c.foreground}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${cur?.label ?? tr("common.choose")}`} onPress={() => setOpen(true)} style={st.box}>
        <AppText weight="semibold" color={cur ? th.c.foreground : P(th, "#8A9697", th.x.subtitle)} style={[st.boxText, { textAlign: align }]}>{cur?.label ?? placeholder ?? tr("common.choose")}</AppText>
        <ChevronDown size={18} color={th.x.link} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel={tr("common.close")}>
          <Pressable style={st.sheet} onPress={() => undefined}>
            <AppText weight="extrabold" color={th.x.title} style={[st.title, { textAlign: align }]}>{label}</AppText>
            <ScrollView style={st.list}>
              {options.map((o) => {
                const on = o.value === value;
                return (
                  <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { onChange(o.value); setOpen(false); }} style={[st.row, on && st.rowOn]}>
                    <AppText weight={on ? "bold" : "medium"} color={on ? th.x.link : th.x.title} style={[st.rowText, { textAlign: align }]}>{o.label}</AppText>
                    {on ? <Check size={18} color={th.x.link} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const mk_st = (t: Theme) => StyleSheet.create({
  field: { gap: 6 },
  box: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: t.c.border, backgroundColor: t.c.inputBg, paddingHorizontal: 12 },
  boxText: { flex: 1, fontSize: 14 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.4)", justifyContent: "center", paddingHorizontal: 24 },
  sheet: { backgroundColor: t.s.surface, borderRadius: 22, padding: 14, gap: 6, maxHeight: "70%" },
  title: { fontSize: 16, paddingHorizontal: 6 },
  list: { flexGrow: 0 },
  row: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderRadius: 12 },
  rowOn: { backgroundColor: P(t, "#EAF6F1", t.s.mint) },
  rowText: { fontSize: 14, flex: 1 },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
