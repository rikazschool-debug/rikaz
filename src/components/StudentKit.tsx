import React from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { ChevronLeft, ChevronRight, ExternalLink, Inbox, WifiOff, type LucideIcon } from "../lib/icons";
import { AppText } from "./ui";
import { RikazLogo } from "./RikazLogo";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { pressScale } from "../lib/motion";
import { CONFIG } from "../config";
import { SECTIONS, type SectionKey } from "../lib/sections";
import { COLORS, RADIUS, SHADOWS, SPACING, TOUCH } from "../theme/tokens";
import { t, useT } from "../i18n";
import { useTheme } from "../theme/ThemeProvider";
import { ChevronPrev } from "../i18n/rtl";

import { useTheme, type Theme } from "../theme/ThemeProvider";
import { dk } from "../theme/dk";
/** يفتح قسم الطالب في منصة ركاز حتى تُبنى صفحته داخل التطبيق. */
export function openSection(key: SectionKey) {
  void Linking.openURL(`${CONFIG.platformUrl}${SECTIONS[key].path}`);
}

export const WEB_HINT = "يفتح في منصة ركاز، وقد يُطلب منك الدخول هناك";

/** عنوان الشاشة: سطر تعريفي ذهبي + عنوان كبير + زر اختياري. */
export const ScreenTitle: React.FC<{ eyebrow?: string; title: string; action?: React.ReactNode }> = ({ eyebrow, title, action }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); return (
  <View style={styles.titleRow}>
    <View style={styles.flex}>
      {eyebrow ? (
        <View style={styles.eyebrow}>
          <AppText variant="micro" weight="bold" color={COLORS.primary}>{eyebrow}</AppText>
          <View style={styles.eyebrowLine} />
        </View>
      ) : null}
      <AppText weight="extrabold" style={styles.title} accessibilityRole="header">{title}</AppText>
    </View>
    {action}
  </View>
); };

export const IconButton: React.FC<{ icon: LucideIcon; label: string; onPress: () => void; dot?: boolean }> = ({ icon: Icon, label, onPress, dot }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); return (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
    <Icon size={20} color={COLORS.foreground} />
    {dot ? <View style={styles.dot} /> : null}
  </Pressable>
); };

/** تبويبات مقسّمة داخل الشاشة. */
export function SegmentTabs<T extends string>({ items, value, onChange, label }: { items: { key: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); 
  return (
    <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel={label}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.tabOn]}>
            <AppText variant="label" weight={on ? "extrabold" : "semibold"} color={on ? COLORS.primary : COLORS.mutedForeground} align="center" numberOfLines={1}>
              {it.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export const IconTileBox: React.FC<{ icon: LucideIcon; size?: number; tone?: "primary" | "accent" }> = ({ icon: Icon, size = 44, tone = "primary" }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); return (
  <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.3 }, tone === "accent" && { backgroundColor: COLORS.warningTint }]}>
    <Icon size={size * 0.5} color={tone === "accent" ? dk(th, "#B45309", "fg") : COLORS.primary} />
  </View>
); };

/** بطاقة مهمة سريعة (ثلاث في الصف). */
export const QuickTile: React.FC<{ icon: LucideIcon; label: string; hint?: string; onPress: () => void; web?: boolean }> = ({ icon, label, hint, onPress, web }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); 
  const reduced = useReducedMotion();
  return (
    <Pressable onPress={onPress} accessibilityRole={web ? "link" : "button"} accessibilityLabel={label} accessibilityHint={web ? WEB_HINT : undefined} style={({ pressed }) => [styles.quick, pressed && styles.pressedTile, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
      <IconTileBox icon={icon} />
      <AppText variant="label" weight="bold" align="center" numberOfLines={2}>{label}</AppText>
      {hint ? <AppText variant="micro" color={COLORS.mutedForeground} align="center" numberOfLines={1}>{hint}</AppText> : null}
    </Pressable>
  );
};

/** صف قائمة بأيقونة وسهم. */
export const ListRow: React.FC<{ icon: LucideIcon; title: string; subtitle?: string; onPress?: () => void; web?: boolean; first?: boolean }> = ({ icon, title, subtitle, onPress, web, first }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); return (
  <Pressable
    onPress={onPress}
    disabled={!onPress}
    accessibilityRole={web ? "link" : "button"}
    accessibilityLabel={subtitle ? `${title}${t("common.sep")} ${subtitle}` : title}
    accessibilityHint={web ? WEB_HINT : undefined}
    style={({ pressed }) => [styles.row, !first && styles.rowBorder, pressed && styles.pressed]}
  >
    <IconTileBox icon={icon} size={38} />
    <View style={styles.flex}>
      <AppText variant="bodyStrong" numberOfLines={2}>{title}</AppText>
      {subtitle ? <AppText variant="micro" color={COLORS.mutedForeground} numberOfLines={2}>{subtitle}</AppText> : null}
    </View>
    {onPress ? (web ? <ExternalLink size={16} color={COLORS.mutedForeground} /> : <ChevronLeft size={18} color={COLORS.mutedForeground} />) : null}
  </Pressable>
); };

export const Panel: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ children, style }) => { const th = useTheme(); const styles = React.useMemo(() => mk_styles(th), [th]); return <View style={[styles.panel, style]}>{children}</View>; };

export const SectionTitle: React.FC<{ title: string; caption?: string }> = ({ title, caption }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); return (
  <View style={styles.sectionTitle}>
    <View style={styles.sectionStart}>
      <View style={styles.sectionBar} />
      <AppText variant="headline" weight="extrabold" accessibilityRole="header">{title}</AppText>
    </View>
    {caption ? <AppText variant="micro" color={COLORS.mutedForeground}>{caption}</AppText> : null}
  </View>
); };

/** بطاقة منصة ركاز على الويب. */
export const WebCard: React.FC<{ title: string; subtitle: string; onPress: () => void }> = ({ title, subtitle, onPress }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); return (
  <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={title} accessibilityHint={WEB_HINT} style={({ pressed }) => [styles.web, pressed && { opacity: 0.9 }]}>
    <RikazLogo size={34} color={COLORS.primaryForeground} />
    <View style={styles.flex}>
      <AppText variant="bodyStrong" color={COLORS.primaryForeground}>{title}</AppText>
      <AppText variant="micro" color={COLORS.onPrimaryMuted}>{subtitle}</AppText>
    </View>
    <ExternalLink size={18} color={COLORS.primaryForeground} />
  </Pressable>
); };

export const mk_studentStyles = (th: Theme) => {  const COLORS = th.c; return StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: SPACING.xl, gap: SPACING.lg, width: "100%", maxWidth: 600, alignSelf: "center" },
}); };

const mk_styles = (th: Theme) => {  const COLORS = th.c; return StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  eyebrow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  eyebrowLine: { width: 16, height: 3, borderRadius: 2, backgroundColor: COLORS.accent },
  title: { fontSize: 24, lineHeight: 38 },
  iconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", top: 9, end: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.accent, borderWidth: 2, borderColor: COLORS.card },
  pressed: { backgroundColor: COLORS.muted },
  pressedTile: { backgroundColor: COLORS.primaryTint, borderColor: COLORS.primary },
  tabs: { flexDirection: "row", backgroundColor: COLORS.muted, borderRadius: 14, padding: 4, gap: 4 },
  tab: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: SPACING.xs },
  tabOn: { backgroundColor: COLORS.card, ...SHADOWS.card },
  tile: { backgroundColor: COLORS.primaryTint, alignItems: "center", justifyContent: "center" },
  quick: { flexBasis: "30%", flexGrow: 1, minHeight: 112, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.lg, padding: SPACING.sm, alignItems: "center", justifyContent: "center", gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md, minHeight: TOUCH.min },
  rowBorder: { borderTopWidth: 1, borderTopColor: COLORS.border },
  panel: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 24, paddingHorizontal: SPACING.lg, ...SHADOWS.card },
  sectionStart: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  sectionBar: { width: 4, height: 22, borderRadius: 2, backgroundColor: COLORS.primary },
  sectionTitle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: SPACING.xs },
  web: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: COLORS.primary, borderRadius: 18, padding: SPACING.lg, ...SHADOWS.raised },
}); };

/** حالات التحميل/الخطأ/الفراغ الموحدة لشاشات بيانات الطالب. */
export const DataState: React.FC<{ loading?: boolean; error?: boolean; missing?: boolean; empty?: boolean; emptyTitle?: string; emptyHint?: string; onRetry?: () => void; children?: React.ReactNode }> = ({ loading, error, missing, empty, emptyTitle, emptyHint, onRetry, children }) => { const th = useTheme(); const COLORS = th.c; const stateStyles = React.useMemo(() => mk_stateStyles(th), [th]); 
  const t = useT();
  const th = useTheme();
  if (loading) {
    return (
      <Panel style={stateStyles.box}>
        <ActivityIndicator color={th.isDark ? th.x.link : th.c.primary} accessibilityLabel={t("common.loading")} />
        <AppText variant="caption" color={th.c.mutedForeground} align="center">{t("data.loadingText")}</AppText>
      </Panel>
    );
  }
  if (error || missing || empty) {
    const title = error ? t("data.error") : missing ? t("data.missing") : emptyTitle ?? t("data.empty");
    const hint = error ? t("data.errorHint") : missing ? t("data.missingHint") : emptyHint;
    return (
      <Panel style={stateStyles.box}>
        <IconTileBox icon={error ? WifiOff : Inbox} size={56} tone={error ? "accent" : "primary"} />
        <AppText variant="bodyStrong" align="center" accessibilityRole={error ? "alert" : undefined}>{title}</AppText>
        {hint ? <AppText variant="caption" color={th.c.mutedForeground} align="center">{hint}</AppText> : null}
        {error && onRetry ? (
          <Pressable onPress={onRetry} accessibilityRole="button" style={({ pressed }) => [stateStyles.retry, { backgroundColor: th.c.primary }, pressed && { opacity: 0.85 }]}>
            <AppText variant="label" weight="bold" color={th.c.primaryForeground}>{t("data.retry")}</AppText>
          </Pressable>
        ) : null}
      </Panel>
    );
  }
  return <>{children}</>;
};

/** رأس شاشة فرعية مع زر رجوع. */
export const BackHeader: React.FC<{ title: string; eyebrow?: string; onBack: () => void }> = ({ title, eyebrow, onBack }) => (
  <ScreenTitle eyebrow={eyebrow} title={title} action={<IconButton icon={ChevronPrev as unknown as LucideIcon} label={t("common.back")} onPress={onBack} />} />
);

/** شارة حالة صغيرة. */
export const Pill: React.FC<{ label: string; tone?: "primary" | "accent" | "danger" | "muted" | "success" }> = ({ label, tone = "muted" }) => { const th = useTheme(); const PILL = React.useMemo(() => mk_PILL(th), [th]); const stateStyles = React.useMemo(() => mk_stateStyles(th), [th]); 
  const t = PILL[tone];
  return (
    <View style={[stateStyles.pill, { backgroundColor: t.bg }]}>
      <AppText variant="micro" weight="bold" color={t.fg} numberOfLines={1}>{label}</AppText>
    </View>
  );
};
const mk_PILL = (th: Theme) => {  const COLORS = th.c; return {
  primary: { bg: COLORS.primaryTint, fg: COLORS.primary },
  accent: { bg: COLORS.warningTint, fg: dk(th, "#B45309", "fg") },
  danger: { bg: COLORS.destructiveTint, fg: COLORS.destructive },
  success: { bg: COLORS.successTint, fg: COLORS.success },
  muted: { bg: COLORS.muted, fg: COLORS.mutedForeground },
}; };

const mk_stateStyles = (th: Theme) => {  const COLORS = th.c; return StyleSheet.create({
  box: { paddingVertical: SPACING.xl, gap: SPACING.sm, alignItems: "center" },
  retry: { marginTop: SPACING.sm, backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: SPACING.lg, minHeight: 44, justifyContent: "center" },
  pill: { borderRadius: 999, paddingHorizontal: SPACING.sm + 2, paddingVertical: 2, alignSelf: "flex-start" },
}); };

/** شاشة فرعية بالرأس الأبيض الثابت نفسه لكل الأدوار (التنفيذ في TInner). */
export { SubScreen } from "./teacher/TInner";

/** اختيار من شرائح أفقية (الأبناء، الفئات…). */
export function Chips<T extends string>({ items, value, onChange, label }: { items: { key: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) { const th = useTheme(); const COLORS = th.c; const chipStyles = React.useMemo(() => mk_chipStyles(th), [th]); 
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={chipStyles.row} accessibilityRole="tablist" accessibilityLabel={label}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[chipStyles.chip, on && chipStyles.on]}>
            <AppText variant="label" weight="bold" color={on ? COLORS.primaryForeground : COLORS.foreground} numberOfLines={1}>{it.label}</AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
const mk_chipStyles = (th: Theme) => {  const COLORS = th.c; return StyleSheet.create({
  row: { gap: SPACING.sm, paddingVertical: 2 },
  chip: { minHeight: 40, justifyContent: "center", borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, borderRadius: 999, paddingHorizontal: SPACING.md },
  on: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
}); };
