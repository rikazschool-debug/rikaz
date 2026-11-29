import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Clock, ChevronDown } from "../lib/icons";
import { AppText } from "./ui";

const p2 = (n: number) => String(n).padStart(2, "0");
const label12 = (v: string) => { const h = Number.parseInt(v, 10); return `${h % 12 || 12}:${v.slice(3, 5)} ${h < 12 ? "ص" : "م"}`; };

/** حقل وقت بأي دقيقة (JS فقط): ورقة سفلية بعمودي الساعة والدقيقة، كما يسمح الويب (type=time). */
export const TimeField: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string; optional?: boolean; label: string; showLabel?: boolean }> = ({ value, onChange, placeholder = "اختر الوقت", optional, label, showLabel }) => {
  const [open, setOpen] = useState(false);
  const [h, setH] = useState(value ? Number.parseInt(value, 10) : 11);
  const [m, setM] = useState(value ? Number.parseInt(value.slice(3, 5), 10) : 30);
  useEffect(() => { if (open && value) { setH(Number.parseInt(value, 10)); setM(Number.parseInt(value.slice(3, 5), 10)); } }, [open, value]);
  const inner = (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? label12(value) : placeholder}`} onPress={() => setOpen(true)} style={st.box}>
        <Clock size={20} color="#0F5145" />
        <AppText weight="bold" color={value ? "#0F2A25" : "#8A9C96"} style={st.text}>{value ? label12(value) : placeholder}</AppText>
        <ChevronDown size={18} color="#6B7F79" />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel="إغلاق">
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.grab} />
            <AppText weight="extrabold" color="#0F2A25" style={st.title}>{label}</AppText>
            <AppText weight="extrabold" color="#0F5145" style={st.big}>{label12(`${p2(h)}:${p2(m)}`)}</AppText>
            <View style={st.cols}>
              <View style={st.col}>
                <AppText color="#6B7F79" style={st.colT}>الدقيقة</AppText>
                <ScrollView style={st.list} showsVerticalScrollIndicator={false}>
                  {Array.from({ length: 60 }, (_, i) => <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: i === m }} onPress={() => setM(i)} style={[st.cell, i === m && st.cellOn]}><AppText weight="bold" color={i === m ? "#FFFFFF" : "#0F2A25"} style={st.cellT}>{p2(i)}</AppText></Pressable>)}
                </ScrollView>
              </View>
              <View style={st.col}>
                <AppText color="#6B7F79" style={st.colT}>الساعة</AppText>
                <ScrollView style={st.list} showsVerticalScrollIndicator={false}>
                  {Array.from({ length: 24 }, (_, i) => <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: i === h }} onPress={() => setH(i)} style={[st.cell, i === h && st.cellOn]}><AppText weight="bold" color={i === h ? "#FFFFFF" : "#0F2A25"} style={st.cellT}>{`${p2(i)} ${i < 12 ? "ص" : "م"}`}</AppText></Pressable>)}
                </ScrollView>
              </View>
            </View>
            <View style={st.actions}>
              <Pressable accessibilityRole="button" onPress={() => { onChange(`${p2(h)}:${p2(m)}`); setOpen(false); }} style={st.ok}><AppText weight="bold" color="#FFFFFF" style={st.okT}>تأكيد</AppText></Pressable>
              {optional && value ? <Pressable accessibilityRole="button" onPress={() => { onChange(""); setOpen(false); }} style={st.clear}><AppText weight="bold" color="#4E6760" style={st.okT}>مسح</AppText></Pressable> : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
  return showLabel ? <View style={{ gap: 6 }}><AppText variant="label" color="#0F2A25">{label}</AppText>{inner}</View> : inner;
};

const st = StyleSheet.create({
  box: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: "#E7F0EB", borderRadius: 18, backgroundColor: "#FFFFFF", paddingHorizontal: 14 },
  text: { flex: 1, fontSize: 14.5, textAlign: "right" },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD", marginBottom: 12 },
  title: { fontSize: 16, lineHeight: 24, textAlign: "right" },
  big: { fontSize: 26, lineHeight: 36, textAlign: "center", marginVertical: 6 },
  cols: { flexDirection: "row", gap: 12 },
  col: { flex: 1, gap: 4 },
  colT: { fontSize: 12, textAlign: "center" },
  list: { height: 220 },
  cell: { minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 14, marginBottom: 4, backgroundColor: "#F3F9F6" },
  cellOn: { backgroundColor: "#0F5145" },
  cellT: { fontSize: 14.5 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  ok: { flex: 1, minHeight: 50, borderRadius: 18, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center" },
  clear: { minHeight: 50, paddingHorizontal: 22, borderRadius: 18, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  okT: { fontSize: 14.5 },
});
