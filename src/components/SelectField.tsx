import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check, ChevronDown } from "../lib/icons";
import { AppText } from "./ui";
import { COLORS } from "../theme/tokens";

export type SelectOption = { value: string; label: string };

/** قائمة منسدلة (JS فقط): حقل يفتح قائمة خيارات في نافذة. */
export function SelectField({ label, value, options, onChange, placeholder }: { label: string; value: string | null; options: SelectOption[]; onChange: (v: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value);
  return (
    <View style={st.field}>
      <AppText variant="label" color={COLORS.foreground}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${cur?.label ?? "اختر"}`} onPress={() => setOpen(true)} style={st.box}>
        <AppText weight="semibold" color={cur ? COLORS.foreground : "#8A9697"} style={st.boxText}>{cur?.label ?? placeholder ?? "اختر"}</AppText>
        <ChevronDown size={18} color="#0F5145" />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel="إغلاق">
          <Pressable style={st.sheet} onPress={() => undefined}>
            <AppText weight="extrabold" color="#0F2A25" style={st.title}>{label}</AppText>
            <ScrollView style={st.list}>
              {options.map((o) => {
                const on = o.value === value;
                return (
                  <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { onChange(o.value); setOpen(false); }} style={[st.row, on && st.rowOn]}>
                    <AppText weight={on ? "bold" : "medium"} color={on ? "#0F5145" : "#0F2A25"} style={st.rowText}>{o.label}</AppText>
                    {on ? <Check size={18} color="#0F5145" /> : null}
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

const st = StyleSheet.create({
  field: { gap: 6 },
  box: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.inputBg, paddingHorizontal: 12 },
  boxText: { flex: 1, textAlign: "right", fontSize: 14 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.4)", justifyContent: "center", paddingHorizontal: 24 },
  sheet: { backgroundColor: "#FFFFFF", borderRadius: 22, padding: 14, gap: 6, maxHeight: "70%" },
  title: { fontSize: 16, textAlign: "right", paddingHorizontal: 6 },
  list: { flexGrow: 0 },
  row: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderRadius: 12 },
  rowOn: { backgroundColor: "#EAF6F1" },
  rowText: { fontSize: 14, textAlign: "right", flex: 1 },
});
