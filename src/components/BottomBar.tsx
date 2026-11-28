import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LucideIcon } from "lucide-react-native";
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
export type BarPalette = { active: string; inactive: string; pill?: string; surface?: string; border?: string };

/** الشريط السفلي العائم: بطاقة بيضاء مستديرة بظل ناعم، والتبويب النشط كبسولة خضراء بأيقونة بيضاء. الترتيب يبدأ من اليمين. */
export function BottomBar<K extends string>({ items, value, onChange, palette }: { items: BottomItem<K>[]; value: K; onChange: (k: K) => void; palette?: BarPalette }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const F = useFontSet();
  const activeColor = palette?.active ?? COLORS.primary;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, SPACING.sm) }]}>
      <View style={[styles.bar, palette?.surface ? { backgroundColor: palette.surface } : null]}>
        {items.map((it) => {
          const on = it.key === value;
          const Icon = it.icon;
          const color = on ? activeColor : palette?.inactive ?? COLORS.mutedForeground;
          return (
            <Pressable
              key={it.key}
              onPress={() => onChange(it.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={it.label}
              style={({ pressed }) => [styles.item, { transform: [{ scale: pressScale(pressed, reduced) }] }]}
            >
              <View style={[styles.iconWrap, on && { backgroundColor: activeColor }]}>
                <Icon size={22} color={on ? "#FFFFFF" : color} strokeWidth={on ? 2.3 : 1.8} />
              </View>
              <Text maxFontSizeMultiplier={FONT_SCALE.control} numberOfLines={1} style={[styles.label, { color, fontFamily: on ? F.extrabold : F.semibold }]}>
                {it.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACING.md, paddingTop: SPACING.xs },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 28,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 12,
  },
  item: { flex: 1, alignItems: "center", gap: 2, minHeight: 56, justifyContent: "center" },
  iconWrap: { width: 64, height: 36, borderRadius: 18, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  label: { fontSize: 11.5, lineHeight: 17 },
});
