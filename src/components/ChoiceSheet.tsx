import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check } from "../lib/icons";
import { AppText } from "./ui";

type Sheet = { title: string; opts: string[]; set: (v: string) => void; fmt?: (v: string) => string; cur?: string };

/** بديل عن Alert.alert للاختيار: ورقة سفلية بخيارات منسّقة (JS فقط). */
export function useChoose(): [(title: string, opts: string[], set: (v: string) => void, fmt?: (v: string) => string, cur?: string) => void, React.ReactNode] {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const choose = (title: string, opts: string[], set: (v: string) => void, fmt?: (v: string) => string, cur?: string) => setSheet({ title, opts, set, fmt, cur });
  const node = (
    <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
      <Pressable style={st.backdrop} onPress={() => setSheet(null)} accessibilityLabel="إغلاق">
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color="#0F2A25" style={st.title}>{sheet?.title ?? ""}</AppText>
          <ScrollView style={st.list}>
            {(sheet?.opts ?? []).map((o) => {
              const on = o === sheet?.cur;
              return (
                <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { sheet?.set(o); setSheet(null); }} style={[st.row, on && st.rowOn]}>
                  <AppText weight={on ? "bold" : "medium"} color={on ? "#0F5145" : "#0F2A25"} style={st.rowText}>{sheet?.fmt ? sheet.fmt(o) : o}</AppText>
                  {on ? <Check size={18} color="#0F5145" /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable accessibilityRole="button" onPress={() => setSheet(null)} style={st.cancel}><AppText weight="bold" color="#4E6760" style={st.rowText}>إلغاء</AppText></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
  return [choose, node];
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, maxHeight: "75%" },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD", marginBottom: 12 },
  title: { fontSize: 16, lineHeight: 24, marginBottom: 8, textAlign: "right" },
  list: { flexGrow: 0 },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, borderRadius: 16, marginBottom: 6, backgroundColor: "#F3F9F6" },
  rowOn: { backgroundColor: "#DDF1EB" },
  rowText: { fontSize: 14.5 },
  cancel: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
