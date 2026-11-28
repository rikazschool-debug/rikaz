import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LucideIcon } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { pressScale } from "../lib/motion";
import { useFontSet } from "../theme/fontSet";
import { COLORS, FONT_SCALE, SPACING } from "../theme/tokens";

export interface BottomItem<K extends string> {
  key: K;
  label: string;
  icon: LucideIcon;
  /** محفوظ للتوافق: كل الأزرار تُرسم بنفس النمط، والنشط كبسولة خضراء. */
  center?: boolean;
}

/** ألوان اختيارية للشريط؛ active هو لون كبسولة التبويب النشط. */
export type BarPalette = { active: string; inactive: string; pill?: string; surface?: string; border?: string; gradient?: [string, string] };

/** الشريط السفلي العائم كما في التصميم المعتمد: بطاقة بيضاء كبسولية، والتبويب النشط كبسولة زمردية (أيقونة واسم أبيضان بداخلها). الترتيب يبدأ من اليمين. */
export function BottomBar<K extends string>({ items, value, onChange, palette }: { items: BottomItem<K>[]; value: K; onChange: (k: K) => void; palette?: BarPalette }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const F = useFontSet();
  const activeColor = palette?.active ?? COLORS.primary;
  const inactive = palette?.inactive ?? INACTIVE;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, SPACING.sm) }]}>
      <View style={[styles.bar, palette?.surface ? { backgroundColor: palette.surface } : null]} accessibilityRole="tablist">
        {items.map((it) => {
          const on = it.key === value;
          const Icon = it.icon;
          const color = on ? "#FFFFFF" : inactive;
          const inner = (
            <>
              <Icon size={24} color={color} strokeWidth={on ? 2.2 : 1.9} />
              <Text maxFontSizeMultiplier={FONT_SCALE.control} numberOfLines={1} style={[styles.label, { color, fontFamily: on ? F.bold : F.medium }]}>{it.label}</Text>
            </>
          );
          return (
            <Pressable
              key={it.key}
              onPress={() => onChange(it.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={it.label}
              style={({ pressed }) => [styles.item, on && styles.itemOn, { transform: [{ scale: pressScale(pressed, reduced) }] }]}
            >
              {on ? (
                palette?.gradient ? (
                  <LinearGradient colors={palette.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill}>{inner}</LinearGradient>
                ) : (
                  <View style={[styles.pill, { backgroundColor: activeColor }]}>{inner}</View>
                )
              ) : (
                <View style={styles.plain}>{inner}</View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const INACTIVE = "#7C908A";
const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 17, paddingTop: SPACING.xs },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 36,
    height: 72,
    paddingHorizontal: 6,
    shadowColor: "#0F5145",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 14,
  },
  item: { flex: 1, height: 60, alignItems: "center", justifyContent: "center" },
  itemOn: { flex: 1.22 },
  pill: { width: "100%", height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", gap: 3, overflow: "hidden" },
  plain: { alignItems: "center", justifyContent: "center", gap: 3 },
  label: { fontSize: 12.5, lineHeight: 18 },
});
