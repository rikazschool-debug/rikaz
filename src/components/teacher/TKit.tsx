import React from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, UserRound, type LucideIcon } from "../../lib/icons";
import { AppText } from "../ui";
import { AvatarIcon } from "../Avatar";
import { SWell } from "../student/SKit";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { pressScale } from "../../lib/motion";
import { T, TR, TSHADOW } from "../../theme/teacher";
import { SPACING, TOUCH } from "../../theme/tokens";

/** أقل من 400 نقطة عرضًا (أغلب جوالات 320–393): نرتب العناصر عموديًا ونختصر النصوص بدل كسرها. */
export const COMPACT_WIDTH = 400;
export function useCompact(): boolean {
  const { width } = useWindowDimensions();
  return width < COMPACT_WIDTH;
}

/** الشريط العلوي للمعلم: الصورة والاسم والمدرسة يمينًا، والإشعارات يسارًا. */
export const TTopBar: React.FC<{ name: string; school?: string; title?: string; onBell: () => void; onAccount: () => void }> = ({ name, school, title, onBell, onAccount }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={s.top}>
      <View style={[s.topRow, { paddingTop: insets.top + SPACING.sm }]}>
        <Pressable onPress={onAccount} accessibilityRole="button" accessibilityLabel="حسابي" hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.me, pressed && { opacity: 0.85 }]}>
          <AvatarIcon size={44} icon={UserRound} iconSize={20} color={T.onPrimary} />
        </Pressable>
        <View style={s.flex}>
          {title ? (
            <>
              <AppText variant="bodyStrong" weight="bold" color={T.ink} numberOfLines={1}>{title}</AppText>
              <AppText variant="caption" color={T.text2} numberOfLines={1}>{name}</AppText>
            </>
          ) : (<>
          <View style={s.nameRow}>
            <AppText variant="bodyStrong" weight="bold" color={T.ink} numberOfLines={1} style={s.shrink}>{name}</AppText>
            <View style={s.role}><AppText variant="micro" weight="semibold" color={T.primary}>معلم</AppText></View>
          </View>
          {school ? <AppText variant="caption" color={T.text2} numberOfLines={1}>{school}</AppText> : null}
          </>)}
        </View>
        <Pressable onPress={onBell} accessibilityRole="button" accessibilityLabel="الإشعارات" hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.bell, pressed && { backgroundColor: T.well }]}>
          <Bell size={22} color={T.ink} />
        </Pressable>
      </View>
    </View>
  );
};

/** بطاقة خدمة: أيقونة في بئر هادئ، عنوان، ووصف قصير، وشارة اختيارية. */
export const TTile: React.FC<{ icon: LucideIcon; title: string; hint?: string; onPress: () => void; compact?: boolean; tone?: "mint" | "amber" | "blue" | "violet" | "danger" | "muted"; style?: object }> = ({ icon, title, hint, onPress, compact, tone, style }) => {
  const reduced = useReducedMotion();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => [s.tile, compact ? s.tileCompact : s.tileWide, style, pressed && s.pressed, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
      <SWell icon={icon} tone={tone} size={compact ? 56 : 50} />
      <AppText variant={compact ? "label" : "bodyStrong"} weight="bold" color={T.ink} align={compact ? "center" : undefined} numberOfLines={2} style={compact ? { fontSize: 13, lineHeight: 19 } : undefined}>{title}</AppText>
      {hint ? <AppText variant="micro" color={T.text2} style={compact ? { fontSize: 10, lineHeight: 15 } : undefined} align={compact ? "center" : undefined} numberOfLines={2}>{hint}</AppText> : null}
    </Pressable>
  );
};

/** مؤشر تقدم أفقي داخل البطاقات الزمردية أو البيضاء. */
export const TProgress: React.FC<{ ratio: number; onDark?: boolean; label: string }> = ({ ratio, onDark, label }) => (
  <View style={[s.track, onDark && s.trackDark]} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}>
    <View style={[s.fill, onDark && s.fillDark, { width: `${Math.max(0, Math.min(1, ratio)) * 100}%`, minWidth: 14 }]} />
  </View>
);

/** خانة رقمية صغيرة (إحصائية). */
export const TStat: React.FC<{ label: string; value: string; tone?: "mint" | "amber" | "muted" }> = ({ label, value, tone = "muted" }) => {
  const compact = useCompact();
  return (
  <View style={[s.stat, { backgroundColor: tone === "mint" ? T.mint : tone === "amber" ? T.amberWash : T.well }]}>
    <AppText variant="micro" color={T.text2} numberOfLines={2}>{label}</AppText>
    <AppText variant={compact ? "bodyStrong" : "headline"} weight="bold" color={tone === "amber" ? T.amberText : T.ink} numberOfLines={2}>{value}</AppText>
  </View>
  );
};

export const tStyles = StyleSheet.create({
  heroLight: { backgroundColor: "#EAF6F1", borderWidth: 1, borderColor: "#D6ECE3", borderRadius: 28, padding: SPACING.xl, gap: SPACING.md, overflow: "hidden", ...TSHADOW.l1 },
  heroCircleA: { position: "absolute", top: -50, start: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: "#DDF0E8", opacity: 0.8 },
  heroCircleB: { position: "absolute", bottom: -60, end: 60, width: 130, height: 130, borderRadius: 65, backgroundColor: "#DDF0E8", opacity: 0.6 },
  heroDivider: { height: 1, backgroundColor: "#CFE6DC" },
  hero: { backgroundColor: T.primary, borderRadius: TR.card, padding: SPACING.xl, gap: SPACING.md, ...TSHADOW.l2 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  between: { justifyContent: "space-between" },
  flex: { flex: 1 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.md },
  list: { backgroundColor: T.surface, paddingHorizontal: SPACING.lg, borderRadius: TR.tile + 4, borderWidth: 1, borderColor: T.hairline, ...TSHADOW.l1 },
  ltr: { writingDirection: "ltr" },
});

const s = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  top: { backgroundColor: T.canvas },
  topRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm, width: "100%", maxWidth: 600, alignSelf: "center" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  role: { backgroundColor: T.mintStrong, borderRadius: TR.chip, paddingHorizontal: SPACING.sm, paddingVertical: 1 },
  me: { width: 44, height: 44, borderRadius: 22, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  bell: { width: 44, height: 44, borderRadius: 16, borderWidth: 1, borderColor: T.border, backgroundColor: T.surface, alignItems: "center", justifyContent: "center", ...TSHADOW.l1 },
  tile: { backgroundColor: T.surface, borderRadius: TR.tile + 4, borderWidth: 1, borderColor: T.hairline, padding: SPACING.lg, gap: SPACING.xs, ...TSHADOW.l1 },
  tileWide: { flexBasis: "46%", flexGrow: 1, minHeight: 148 },
  tileCompact: { flexBasis: "30%", flexGrow: 1, minHeight: 140, alignItems: "center", paddingHorizontal: SPACING.sm, paddingVertical: SPACING.lg + 4 },
  pressed: { backgroundColor: T.mint, borderColor: T.mintStrong },
  track: { height: 14, borderRadius: 7, backgroundColor: T.well, overflow: "hidden" },
  trackDark: { backgroundColor: T.onPrimarySubtle },
  fill: { height: 14, borderRadius: 7, backgroundColor: T.primary },
  fillDark: { backgroundColor: T.mintStrong },
  stat: { flex: 1, borderRadius: TR.tile, padding: SPACING.sm + 2, gap: 2, minWidth: 0 },
});
