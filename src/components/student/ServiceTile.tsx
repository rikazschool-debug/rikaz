import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { AppText } from "../ui";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { pressScale } from "../../lib/motion";

/** بلاطة خدمة كما في التصاميم: بئر أيقونة ملوّن، عنوان، وسطر وصف، وعدّاد اختياري. */
export const ServiceTile: React.FC<{ icon: LucideIcon; label: string; hint: string; bg: string; fg: string; badge?: number; onPress: () => void }> = ({ icon: Icon, label, hint, bg, fg, badge, onPress }) => {
  const reduced = useReducedMotion();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}، ${hint}${badge ? `، ${badge}` : ""}`}
      style={({ pressed }) => [st.tile, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
      <View style={[st.well, { backgroundColor: bg }]}>
        <Icon size={26} color={fg} strokeWidth={2} />
        {badge ? <View style={st.badge}><AppText weight="bold" color="#FFFFFF" style={st.badgeText}>{String(badge)}</AppText></View> : null}
      </View>
      <AppText weight="extrabold" color="#0F2A25" align="center" numberOfLines={2} style={st.label}>{label}</AppText>
      <AppText color="#6B7F79" align="center" numberOfLines={2} style={st.hint}>{hint}</AppText>
    </Pressable>
  );
};

const st = StyleSheet.create({
  tile: { flex: 1, minWidth: 0, minHeight: 150, backgroundColor: "#FFFFFF", borderRadius: 24, borderWidth: 1, borderColor: "#E6EFEA", paddingVertical: 18, paddingHorizontal: 8, alignItems: "center", gap: 6, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  well: { width: 58, height: 58, borderRadius: 22, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  label: { fontSize: 14.5, lineHeight: 21 },
  hint: { fontSize: 11, lineHeight: 16 },
  badge: { position: "absolute", top: -8, start: -8, minWidth: 26, height: 26, borderRadius: 13, backgroundColor: "#E5483E", alignItems: "center", justifyContent: "center", paddingHorizontal: 6, borderWidth: 2, borderColor: "#FFFFFF" },
  badgeText: { fontSize: 13, lineHeight: 18 },
});
