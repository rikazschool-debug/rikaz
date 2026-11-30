import React from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, UserRound, type LucideIcon } from "../../lib/icons";
import { AppText } from "../ui";
import { AvatarIcon } from "../Avatar";
import { SWell } from "../student/SKit";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { pressScale } from "../../lib/motion";
import { TR, TSHADOW } from "../../theme/teacher";
import { SPACING, TOUCH } from "../../theme/tokens";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { LIGHT_C, LIGHT_S, LIGHT_X } from "../../theme/palettes";
import { useT } from "../../i18n";
const LIGHT: Theme = { mode: "light", scheme: "light", isDark: false, c: LIGHT_C, s: LIGHT_S, x: LIGHT_X, setMode: () => undefined };


/** أقل من 400 نقطة عرضًا (أغلب جوالات 320–393): نرتب العناصر عموديًا ونختصر النصوص بدل كسرها. */
export const COMPACT_WIDTH = 400;
export function useCompact(): boolean {
  const { width } = useWindowDimensions();
  return width < COMPACT_WIDTH;
}

/** الشريط العلوي للمعلم: الصورة والاسم والمدرسة يمينًا، والإشعارات يسارًا. */
export const TTopBar: React.FC<{ name: string; school?: string; title?: string; onBell: () => void; onAccount: () => void }> = ({ name, school, title, onBell, onAccount }) => {
  const insets = useSafeAreaInsets(); const th = useTheme(); const s = use_s(th); const tr = useT();
  return (
    <View style={s.top}>
      <View style={[s.topRow, { paddingTop: insets.top + SPACING.sm }]}>
        <Pressable onPress={onAccount} accessibilityRole="button" accessibilityLabel={tr("title.account")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.me, pressed && { opacity: 0.85 }]}>
          <AvatarIcon size={44} icon={UserRound} iconSize={20} color={th.s.onPrimary} />
        </Pressable>
        <View style={s.flex}>
          {title ? (
            <>
              <AppText variant="bodyStrong" weight="bold" color={th.s.ink} numberOfLines={1}>{title}</AppText>
              <AppText variant="caption" color={th.s.text2} numberOfLines={1}>{name}</AppText>
            </>
          ) : (<>
          <View style={s.nameRow}>
            <AppText variant="bodyStrong" weight="bold" color={th.s.ink} numberOfLines={1} style={s.shrink}>{name}</AppText>
            <View style={s.role}><AppText variant="micro" weight="semibold" color={th.x.link}>{tr("teacher.role")}</AppText></View>
          </View>
          {school ? <AppText variant="caption" color={th.s.text2} numberOfLines={1}>{school}</AppText> : null}
          </>)}
        </View>
        <Pressable onPress={onBell} accessibilityRole="button" accessibilityLabel={tr("common.notifications")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.bell, pressed && { backgroundColor: th.s.well }]}>
          <Bell size={22} color={th.s.ink} />
        </Pressable>
      </View>
    </View>
  );
};

/** بطاقة خدمة: أيقونة في بئر هادئ، عنوان، ووصف قصير، وشارة اختيارية. */
export const TTile: React.FC<{ icon: LucideIcon; title: string; hint?: string; onPress: () => void; compact?: boolean; tone?: "mint" | "amber" | "blue" | "violet" | "danger" | "muted"; style?: object }> = ({ icon, title, hint, onPress, compact, tone, style }) => {
  const reduced = useReducedMotion(); const th = useTheme(); const s = use_s(th);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => [s.tile, compact ? s.tileCompact : s.tileWide, style, pressed && s.pressed, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
      <SWell icon={icon} tone={tone} size={compact ? 56 : 50} />
      <AppText variant={compact ? "label" : "bodyStrong"} weight="bold" color={th.s.ink} align={compact ? "center" : undefined} numberOfLines={2} style={compact ? { fontSize: 13, lineHeight: 19 } : undefined}>{title}</AppText>
      {hint ? <AppText variant="micro" color={th.s.text2} style={compact ? { fontSize: 10, lineHeight: 15 } : undefined} align={compact ? "center" : undefined} numberOfLines={2}>{hint}</AppText> : null}
    </Pressable>
  );
};

/** مؤشر تقدم أفقي داخل البطاقات الزمردية أو البيضاء. */
export const TProgress: React.FC<{ ratio: number; onDark?: boolean; label: string }> = ({ ratio, onDark, label }) => {
  const th = useTheme(); const s = use_s(th);
  return (
  <View style={[s.track, onDark && s.trackDark]} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}>
    <View style={[s.fill, onDark && s.fillDark, { width: `${Math.max(0, Math.min(1, ratio)) * 100}%`, minWidth: 14 }]} />
  </View>
  );
};

/** خانة رقمية صغيرة (إحصائية). */
export const TStat: React.FC<{ label: string; value: string; tone?: "mint" | "amber" | "muted" }> = ({ label, value, tone = "muted" }) => {
  const compact = useCompact(); const th = useTheme(); const s = use_s(th);
  return (
  <View style={[s.stat, { backgroundColor: tone === "mint" ? th.s.mint : tone === "amber" ? th.s.amberWash : th.s.well }]}>
    <AppText variant="micro" color={th.s.text2} numberOfLines={2}>{label}</AppText>
    <AppText variant={compact ? "bodyStrong" : "headline"} weight="bold" color={tone === "amber" ? th.s.amberText : th.s.ink} numberOfLines={2}>{value}</AppText>
  </View>
  );
};

const P = (t: Theme, l: string, d: string) => (t.isDark ? d : l);
const mk_tStyles = (t: Theme) => { const T = t.s; return StyleSheet.create({
  heroLight: { backgroundColor: P(t, "#EAF6F1", T.mint), borderWidth: 1, borderColor: P(t, "#D6ECE3", T.border), borderRadius: 28, padding: SPACING.xl, gap: SPACING.md, overflow: "hidden", ...TSHADOW.l1 },
  heroCircleA: { position: "absolute", top: -50, start: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: P(t, "#DDF0E8", T.mintStrong), opacity: 0.8 },
  heroCircleB: { position: "absolute", bottom: -60, end: 60, width: 130, height: 130, borderRadius: 65, backgroundColor: P(t, "#DDF0E8", T.mintStrong), opacity: 0.6 },
  heroDivider: { height: 1, backgroundColor: P(t, "#CFE6DC", T.border) },
  hero: { backgroundColor: T.primary, borderRadius: TR.card, padding: SPACING.xl, gap: SPACING.md, ...TSHADOW.l2 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  between: { justifyContent: "space-between" },
  flex: { flex: 1 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.md },
  list: { backgroundColor: T.surface, paddingHorizontal: SPACING.lg, borderRadius: TR.tile + 4, borderWidth: 1, borderColor: T.hairline, ...TSHADOW.l1 },
  ltr: { writingDirection: "ltr" },
}); };
/** أنماط تتبع الثيم: const ts = useTStyles(). tStyles الثابت يبقى بالألوان الفاتحة للتوافق مع الشاشات غير المحوّلة. */
export const useTStyles = () => { const t = useTheme(); return React.useMemo(() => mk_tStyles(t), [t]); };
export const tStyles = mk_tStyles(LIGHT);

const mk_s = (t: Theme) => { const T = t.s; return StyleSheet.create({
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
}); };
const use_s = (t: Theme) => React.useMemo(() => mk_s(t), [t]);
