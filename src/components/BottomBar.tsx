import { useTheme, type Theme } from "../theme/ThemeProvider";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LucideIcon } from "../lib/icons";
import { LinearGradient } from "expo-linear-gradient";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { pressScale } from "../lib/motion";
import { useFontSet } from "../theme/fontSet";
import { ScaledText } from "./Scaled";
import { COLORS, SPACING } from "../theme/tokens";
import { useT } from "../i18n";

export interface BottomItem<K extends string> {
  key: K;
  label: string;
  icon: LucideIcon;
  /** مفتاح ترجمة للتسمية (يتقدم على label عند وجوده). */
  labelKey?: string;
  /** محفوظ للتوافق: كل الأزرار تُرسم بنفس النمط، والنشط كبسولة خضراء. */
  center?: boolean;
}

/** ألوان اختيارية للشريط؛ active هو لون كبسولة التبويب النشط. */
export type BarPalette = { active: string; inactive: string; pill?: string; surface?: string; border?: string; gradient?: [string, string] };

/** الشريط السفلي العائم كما في التصميم المعتمد: بطاقة بيضاء كبسولية، والتبويب النشط كبسولة زمردية (أيقونة واسم أبيضان بداخلها). الترتيب يبدأ من اليمين. */
export function BottomBar<K extends string>({ items, value, onChange, palette }: { items: BottomItem<K>[]; value: K; onChange: (k: K) => void; palette?: BarPalette }) {
  const t = useTheme(); const styles = use_styles(t);
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const F = useFontSet();
  const tr = useT();
  const activeColor = t.isDark ? t.s.primary : palette?.active ?? t.c.primary;
  const inactive = t.isDark || !palette?.inactive ? t.x.barInactive : palette.inactive;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom - 4, 4) }]}>
      <View style={[styles.bar, palette?.surface && !t.isDark ? { backgroundColor: palette.surface } : null]} accessibilityRole="tablist">
        {items.map((it) => {
          const on = it.key === value;
          const Icon = it.icon;
          const label = it.labelKey ? tr(it.labelKey) : it.label;
          const color = on ? "#FFFFFF" : inactive;
          const inner = (
            <>
              <Icon size={18} color={color} strokeWidth={on ? 2.2 : 1.9} />
              <ScaledText numberOfLines={1} style={[styles.label, { color, fontFamily: on ? F.bold : F.medium }]}>{label}</ScaledText>
            </>
          );
          return (
            <Pressable
              key={it.key}
              onPress={() => onChange(it.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={label}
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

const mk_styles = (t: Theme) => StyleSheet.create({
  wrap: { paddingHorizontal: 13, paddingTop: 0 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: t.s.surface,
    borderRadius: 26,
    minHeight: 60,
    paddingHorizontal: 5,
    shadowColor: "#0F5145",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 14,
  },
  item: { flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center" },
  itemOn: { flex: 1.22 },
  pill: { width: "100%", minHeight: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 5, overflow: "hidden" },
  plain: { alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 5 },
  label: { fontSize: 11.5, lineHeight: 16, includeFontPadding: false },
});
const use_styles = (t: Theme) => React.useMemo(() => mk_styles(t), [t]);
