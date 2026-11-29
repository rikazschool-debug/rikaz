import React, { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check, X } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { useChoose } from "../../../components/ChoiceSheet";
import { ChevronDown } from "../../../lib/icons";
import { SBadge } from "../../../components/student/SKit";
import { T } from "../../../theme/teacher";

/** عزل الأرقام والجوال داخل نص عربي. */
export const ltr = (v: string | number | null | undefined) => (v == null || v === "" ? "—" : `\u2066${v}\u2069`);
export const day = (v: unknown) => (v ? String(v).slice(0, 10) : "—");
/** تاريخ ووقت بتوقيت الرياض. */
export const fmt = (v: unknown) => (v ? new Date(String(v)).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) : "—");

/** ورقة سفلية لنماذج الإدخال (بديل عن النوافذ المنبثقة): عنوان، محتوى قابل للتمرير. */
export const FormSheet: React.FC<{ visible: boolean; title: string; onClose: () => void; children: React.ReactNode }> = ({ visible, title, onClose, children }) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={st.fill}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel="إغلاق">
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <View style={st.head}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24, flex: 1 }}>{title}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="إغلاق" onPress={onClose} hitSlop={10}><X size={20} color="#4E6760" /></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  </Modal>
);

/** حقل اختيار بورقة سفلية (قيمة/تسمية). */
export const PickField: React.FC<{ label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; placeholder?: string; disabled?: boolean }> = ({ label, value, options, onChange, placeholder, disabled }) => {
  const [choose, node] = useChoose();
  const cur = options.find((o) => o.value === value);
  return (
    <View style={{ gap: 6 }}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${cur?.label ?? "اختر"}`} disabled={disabled} onPress={() => choose(label, options.map((o) => o.value), onChange, (v) => options.find((o) => o.value === v)?.label ?? v, value)}
        style={[st.box, disabled && { opacity: 0.5 }]}>
        <AppText weight="semibold" color={cur ? T.ink : "#8A9697"} style={{ fontSize: 14, flex: 1 }}>{cur?.label ?? placeholder ?? "اختر"}</AppText>
        <ChevronDown size={18} color="#0F5145" />
      </Pressable>
      {node}
    </View>
  );
};

/** صف خانة اختيار (تفعيل/تعطيل). */
export const CheckRow: React.FC<{ label: string; on: boolean; onChange: (v: boolean) => void; hint?: string }> = ({ label, on, onChange, hint }) => (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => onChange(!on)} style={[st.check, on && st.checkOn]}>
    <View style={[st.cb, on && st.cbOn]}>{on ? <Check size={14} color="#FFFFFF" /> : null}</View>
    <View style={{ flex: 1 }}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{label}</AppText>
      {hint ? <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{hint}</AppText> : null}
    </View>
  </Pressable>
);

/** شارة اختيار متعددة (مثل المدارس المرتبطة). */
export const TogglePill: React.FC<{ label: string; on: boolean; onPress: () => void }> = ({ label, on, onPress }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={onPress} style={[st.pill, on && st.pillOn]}>
    <AppText weight="bold" color={on ? "#FFFFFF" : "#0F5145"} style={{ fontSize: 12.5, lineHeight: 20 }}>{label}</AppText>
  </Pressable>
);

/** بلاطة رقمية صغيرة (ملخص/إحصاء). */
export const StatTile: React.FC<{ label: string; value: string | number; hint?: string; tone?: "warn" | "danger"; onPress?: () => void }> = ({ label, value, hint, tone, onPress }) => (
  <Pressable accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${label}: ${value}`} disabled={!onPress} onPress={onPress} style={[st.tile, tone === "danger" && { backgroundColor: "#FCEAE8" }, tone === "warn" && { backgroundColor: "#FFF4E0" }]}>
    <AppText weight="extrabold" color={tone === "danger" ? "#B3261E" : T.ink} style={{ fontSize: 20, lineHeight: 28 }}>{String(value)}</AppText>
    <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{label}</AppText>
    {hint ? <AppText color={T.text2} style={{ fontSize: 10.5, lineHeight: 15 }}>{hint}</AppText> : null}
  </Pressable>
);

/** سطر «اسم: قيمة» داخل بطاقة تفاصيل. */
export const KV: React.FC<{ k: string; v: React.ReactNode }> = ({ k, v }) => (
  <View style={st.kv}>
    <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19, width: 104 }}>{k}</AppText>
    <View style={{ flex: 1 }}>{typeof v === "string" || typeof v === "number" ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{v}</AppText> : v}</View>
  </View>
);

export { SBadge };
export const kitStyles = StyleSheet.create({ grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 } });

const st = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, maxHeight: "90%", gap: 10 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD" },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  box: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: "#D6E3DD", backgroundColor: "#F8FBF9" },
  check: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: "#D6E3DD", backgroundColor: "#F8FBF9" },
  checkOn: { borderColor: "#0F5145", backgroundColor: "#E6F3EE" },
  cb: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: "#9DB5AD", alignItems: "center", justifyContent: "center", marginTop: 1 },
  cbOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
  pill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: "#0F5145", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  pillOn: { backgroundColor: "#0F5145" },
  tile: { width: "31.5%", minWidth: 96, flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 18, padding: 12, gap: 2 },
  kv: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingVertical: 3 },
});
