import { useT } from "../../i18n";
import React, { forwardRef } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type TextInput, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemedStatusBar } from "../../theme/ThemeProvider";
import { ChevronRight, Inbox, WifiOff } from "../../lib/icons";
import { AppText, Button as BaseButton, TextField as BaseTextField } from "../ui";
import { SBadge, SChips, SPillTabs, SWell } from "../student/SKit";
import { T, TR, TSHADOW } from "../../theme/teacher";
import { SPACING, TOUCH } from "../../theme/tokens";

/**
 * Teacher inner pages: same props as the StudentKit primitives they replace, drawn with the approved
 * emerald teacher visual system, so swapping the import restyles a page without touching its logic.
 */

/** COLORS-shaped map onto the teacher palette (only the keys inner pages use). */
export const TC = {
  primary: T.primary, primaryTint: T.mint, primaryForeground: T.onPrimary, card: T.surface, border: T.border,
  muted: T.well, mutedForeground: T.text2, foreground: T.ink, destructive: T.danger,
} as const;


export const Button: React.FC<React.ComponentProps<typeof BaseButton>> = ({ colors, ...p }) => { const th = useTheme(); return <BaseButton {...p} colors={{ primary: th.s.primary, primaryPressed: th.s.primaryPressed, primaryForeground: th.s.onPrimary, ...colors }} />; };
export const TextField = forwardRef<TextInput, React.ComponentProps<typeof BaseTextField>>(({ colors, ...p }, ref) => { const th = useTheme(); return <BaseTextField ref={ref} {...p} colors={{ primary: th.s.primary, border: th.s.border, inputBackground: th.s.surface, foreground: th.s.ink, mutedForeground: th.s.muted, destructive: th.s.danger, ...colors }} inputStyle={[{ borderRadius: 22, minHeight: 54, borderColor: th.isDark ? th.s.border : "#DCEBE4", borderWidth: 1.5, paddingHorizontal: 18 }, p.multiline ? { minHeight: 110, paddingTop: 14, textAlignVertical: "top" } : null, p.inputStyle]} />; });
TextField.displayName = "TeacherTextField";

export const Panel: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ children, style }) => <View style={[s.panel, { backgroundColor: useTheme().s.surface }, style]}>{children}</View>;

const PILL = { primary: "mint", accent: "amber", danger: "danger", success: "mint", muted: "muted" } as const;
export const Pill: React.FC<{ label: string; tone?: keyof typeof PILL }> = ({ label, tone = "muted" }) => (
  <View style={s.pillWrap}><SBadge label={label} tone={PILL[tone] as never} /></View>
);

export function Chips<K extends string>(p: { items: { key: K; label: string }[]; value: K; onChange: (v: K) => void; label: string }) {
  return <SChips {...p} />;
}
export function SegmentTabs<K extends string>(p: { items: { key: K; label: string }[]; value: K; onChange: (v: K) => void; label: string }) {
  return <SPillTabs {...p} />;
}

export const DataState: React.FC<{ loading?: boolean; error?: boolean; missing?: boolean; empty?: boolean; emptyTitle?: string; emptyHint?: string; onRetry?: () => void; children?: React.ReactNode }> = ({ loading, error, missing, empty, emptyTitle, emptyHint, onRetry, children }) => {
  const th = useTheme(); const tr = useT();
  if (loading) return (
    <Panel style={s.state}>
      <ActivityIndicator color={th.x.link} accessibilityLabel={tr("common.loadingData")} />
      <AppText variant="caption" color={th.s.text2} align="center">{tr("data.loadingGeneric")}</AppText>
    </Panel>
  );
  if (error || missing || empty) {
    const title = error ? tr("data.error") : missing ? tr("data.missingLinked") : emptyTitle ?? tr("data.empty");
    const hint = error ? tr("data.errorHint") : missing ? tr("data.missingHintShort") : emptyHint;
    return (
      <Panel style={s.state}>
        <SWell icon={error ? WifiOff : Inbox} tone={error ? "amber" : "mint"} size={56} />
        <AppText variant="bodyStrong" weight="bold" color={th.s.ink} align="center" accessibilityRole={error ? "alert" : undefined}>{title}</AppText>
        {hint ? <AppText variant="caption" color={th.s.text2} align="center">{hint}</AppText> : null}
        {error && onRetry ? (
          <Pressable onPress={onRetry} accessibilityRole="button" style={({ pressed }) => [s.retry, pressed && { opacity: 0.85 }]}>
            <AppText variant="label" weight="bold" color={th.s.onPrimary}>{tr("common.retry")}</AppText>
          </Pressable>
        ) : null}
      </Panel>
    );
  }
  return <>{children}</>;
};

/** Inner page: floating white capsule header (back, optional leading avatar, title and subtitle, optional action) over an emerald-canvas body. */
export const SubScreen: React.FC<{ title: string; eyebrow?: React.ReactNode; onBack?: () => void; children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; leading?: React.ReactNode; action?: React.ReactNode; footer?: React.ReactNode; stickBottom?: boolean; scrollToken?: number }> = ({ title, eyebrow, onBack, children, refreshing, onRefresh, leading, action, footer, stickBottom, scrollToken }) => {
  const th = useTheme(); const tr = useT();
  const insets = useSafeAreaInsets();
  const scrollRef = React.useRef<ScrollView>(null);
  // المحادثات: ابقَ عند أحدث رسالة ما لم يصعد المستخدم للأعلى بنفسه
  const atBottom = React.useRef(true);
  React.useEffect(() => {
    if (!stickBottom || scrollToken === undefined) return;
    atBottom.current = true;
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(t);
  }, [scrollToken, stickBottom]);
  return (
    <View style={[s.flex, { backgroundColor: th.s.canvas }]}>
      <ThemedStatusBar />
      <View style={[s.headWrap, { paddingTop: insets.top + SPACING.sm + 10 }]}>
        <View style={[s.headRow, { backgroundColor: th.s.surface }]}>
          {onBack ? (
            <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr("common.back")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.back, { backgroundColor: th.s.mint }, pressed && { backgroundColor: th.s.mintStrong }]}>
              <ChevronRight size={22} color={th.x.title} />
            </Pressable>
          ) : null}
          {leading}
          <View style={s.titles}>
            <AppText weight="extrabold" color={th.x.title} numberOfLines={1} accessibilityRole="header" style={s.title}>{title}</AppText>
            {eyebrow ? (typeof eyebrow === "string" ? <AppText color={th.x.subtitle} numberOfLines={1} style={s.sub}>{eyebrow}</AppText> : eyebrow) : null}
          </View>
          {action}
        </View>
      </View>
      <ScrollView ref={scrollRef} style={[s.flex, { backgroundColor: th.s.canvas }]} keyboardShouldPersistTaps="handled"
        scrollEventThrottle={stickBottom ? 100 : undefined}
        onScroll={stickBottom ? (e) => { const m = e.nativeEvent; atBottom.current = m.contentOffset.y + m.layoutMeasurement.height >= m.contentSize.height - 80; } : undefined}
        onContentSizeChange={stickBottom ? () => { if (atBottom.current) scrollRef.current?.scrollToEnd({ animated: false }); } : undefined}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={T.primary} /> : undefined}
        contentContainerStyle={s.content}>
        {children}
      </ScrollView>
      {footer}
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: T.canvas },
  headWrap: { paddingHorizontal: 16, paddingBottom: 6, width: "100%", maxWidth: 600, alignSelf: "center" },
  titles: { flex: 1, alignItems: "flex-start" },
  title: { fontSize: 22, lineHeight: 30 },
  sub: { fontSize: 13, lineHeight: 19 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8, borderRadius: 32, backgroundColor: "#FFFFFF", shadowColor: "#0F5145", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  back: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg, paddingBottom: SPACING.xxxl + SPACING.lg, gap: SPACING.lg, width: "100%", maxWidth: 600, alignSelf: "center" },
  panel: { backgroundColor: T.surface, borderWidth: 0, borderColor: T.hairline, borderRadius: 28, paddingHorizontal: SPACING.lg, ...TSHADOW.l1 },
  state: { paddingVertical: SPACING.xl, gap: SPACING.sm, alignItems: "center" },
  retry: { marginTop: SPACING.sm, backgroundColor: T.primary, borderRadius: TR.chip, paddingHorizontal: SPACING.lg, minHeight: 44, justifyContent: "center" },
  pillWrap: { alignSelf: "flex-start" },
});
