import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Clock, ChevronDown } from "../lib/icons";
import { AppText } from "./ui";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import { t as tg, useT } from "../i18n";
import { useStartAlign } from "../i18n/rtl";
const P = (t: Theme, l: string, d: string) => (t.isDark ? d : l);


const p2 = (n: number) => String(n).padStart(2, "0");
const label12 = (v: string) => { const h = Number.parseInt(v, 10); return `${h % 12 || 12}:${v.slice(3, 5)} ${h < 12 ? tg("time.am") : tg("time.pm")}`; };

/** حقل وقت بأي دقيقة (JS فقط): ورقة سفلية بعمودي الساعة والدقيقة، كما يسمح الويب (type=time). */
export const TimeField: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string; optional?: boolean; label: string; showLabel?: boolean }> = ({ value, onChange, placeholder, optional, label, showLabel }) => {
  const th = useTheme(); const st = use_st(th); const tr = useT(); const align = useStartAlign();
  const ph = placeholder ?? tr("time.choose");
  const [open, setOpen] = useState(false);
  const [h, setH] = useState(value ? Number.parseInt(value, 10) : 11);
  const [m, setM] = useState(value ? Number.parseInt(value.slice(3, 5), 10) : 30);
  useEffect(() => { if (open && value) { setH(Number.parseInt(value, 10)); setM(Number.parseInt(value.slice(3, 5), 10)); } }, [open, value]);
  const inner = (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? label12(value) : ph}`} onPress={() => setOpen(true)} style={st.box}>
        <Clock size={20} color={th.x.link} />
        <AppText weight="bold" color={value ? th.x.title : P(th, "#8A9C96", th.x.subtitle)} style={[st.text, { textAlign: align }]}>{value ? label12(value) : ph}</AppText>
        <ChevronDown size={18} color={th.x.subtitle} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel={tr("common.close")}>
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.grab} />
            <AppText weight="extrabold" color={th.x.title} style={[st.title, { textAlign: align }]}>{label}</AppText>
            <AppText weight="extrabold" color={th.x.link} style={st.big}>{label12(`${p2(h)}:${p2(m)}`)}</AppText>
            <View style={st.cols}>
              <View style={st.col}>
                <AppText color={th.x.subtitle} style={st.colT}>{tr("time.minute")}</AppText>
                <ScrollView style={st.list} showsVerticalScrollIndicator={false}>
                  {Array.from({ length: 60 }, (_, i) => <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: i === m }} onPress={() => setM(i)} style={[st.cell, i === m && st.cellOn]}><AppText weight="bold" color={i === m ? "#FFFFFF" : th.x.title} style={st.cellT}>{p2(i)}</AppText></Pressable>)}
                </ScrollView>
              </View>
              <View style={st.col}>
                <AppText color={th.x.subtitle} style={st.colT}>{tr("time.hour")}</AppText>
                <ScrollView style={st.list} showsVerticalScrollIndicator={false}>
                  {Array.from({ length: 24 }, (_, i) => <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: i === h }} onPress={() => setH(i)} style={[st.cell, i === h && st.cellOn]}><AppText weight="bold" color={i === h ? "#FFFFFF" : th.x.title} style={st.cellT}>{`${p2(i)} ${i < 12 ? tr("time.am") : tr("time.pm")}`}</AppText></Pressable>)}
                </ScrollView>
              </View>
            </View>
            <View style={st.actions}>
              <Pressable accessibilityRole="button" onPress={() => { onChange(`${p2(h)}:${p2(m)}`); setOpen(false); }} style={st.ok}><AppText weight="bold" color="#FFFFFF" style={st.okT}>{tr("common.confirm")}</AppText></Pressable>
              {optional && value ? <Pressable accessibilityRole="button" onPress={() => { onChange(""); setOpen(false); }} style={st.clear}><AppText weight="bold" color={th.isDark ? th.x.chipOff : "#4E6760"} style={st.okT}>{tr("common.clear")}</AppText></Pressable> : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
  return showLabel ? <View style={{ gap: 6 }}><AppText variant="label" color={th.x.title}>{label}</AppText>{inner}</View> : inner;
};

const mk_st = (t: Theme) => StyleSheet.create({
  box: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: P(t, "#E7F0EB", t.s.border), borderRadius: 18, backgroundColor: t.s.surface, paddingHorizontal: 14 },
  text: { flex: 1, fontSize: 14.5 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: t.s.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: P(t, "#D6E3DD", t.s.border), marginBottom: 12 },
  title: { fontSize: 16, lineHeight: 24 },
  big: { fontSize: 26, lineHeight: 36, textAlign: "center", marginVertical: 6 },
  cols: { flexDirection: "row", gap: 12 },
  col: { flex: 1, gap: 4 },
  colT: { fontSize: 12, textAlign: "center" },
  list: { height: 220 },
  cell: { minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 14, marginBottom: 4, backgroundColor: P(t, "#F3F9F6", t.s.well) },
  cellOn: { backgroundColor: t.s.primary },
  cellT: { fontSize: 14.5 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  ok: { flex: 1, minHeight: 50, borderRadius: 18, backgroundColor: t.s.primary, alignItems: "center", justifyContent: "center" },
  clear: { minHeight: 50, paddingHorizontal: 22, borderRadius: 18, backgroundColor: P(t, "#E8F3EE", t.s.mint), alignItems: "center", justifyContent: "center" },
  okT: { fontSize: 14.5 },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
