import { useT } from "../../i18n";
import React, { forwardRef } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type TextInput, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemedStatusBar } from "../../theme/ThemeProvider";
import { Inbox, WifiOff } from "../../lib/icons";
import { AppText, Button as BaseButton, TextField as BaseTextField } from "../ui";
import { ChevronPrev } from "../../i18n/rtl";
import { v5 } from "./V5";
import { TRADIUS, TSPACE, TTYPE, useTeacherTokens } from "../../theme/teacher";
import { TOUCH } from "../../theme/tokens";

/**
 * الصفحات الداخلية للمعلم بالنظام المعتمد: خلفية التطبيق الفاتحة، ترويسة بسيطة (رجوع، عنوان وسطر، زر طرفي)،
 * بطاقات بيضاء بزوايا 24، آبار نعناعية، وشريط تصفية واحد. نفس خصائص عناصر StudentKit التي تستبدلها،
 * فتبديل الاستيراد يعيد تنسيق الصفحة بلا لمس منطقها.
 */

/** خريطة بأسماء COLORS على لوحة المعلم (المفاتيح التي تستعملها الصفحات الداخلية فقط). */
export const TC = {
  primary: "#0F5145", primaryTint: "#E2ECE9", primaryForeground: "#FFFFFF", card: "#FFFFFF", border: "#E7E2D6",
  muted: "#EFF3F0", mutedForeground: "#5B6B65", foreground: "#101F1A", destructive: "#D93A3A",
} as const;

export const Button: React.FC<React.ComponentProps<typeof BaseButton>> = ({ colors, ...p }) => { const th = useTheme(); return <BaseButton {...p} colors={{ primary: th.s.primary, primaryPressed: th.s.primaryPressed, primaryForeground: th.s.onPrimary, ...colors }} />; };

export const TextField = forwardRef<TextInput, React.ComponentProps<typeof BaseTextField>>((props, ref) => {
  const th = useTheme();
  const { colors, ...rest } = props;
  const base = { borderRadius: TRADIUS.control, minHeight: 52, borderColor: th.s.hairline, borderWidth: 1.5, paddingHorizontal: 16 };
  const multi = rest.multiline ? { minHeight: 110, paddingTop: 14, textAlignVertical: "top" as const } : null;
  return (
    <BaseTextField
      ref={ref}
      {...rest}
      colors={{ primary: th.s.primary, border: th.s.border, inputBackground: th.s.surface, foreground: th.s.ink, mutedForeground: th.s.muted, destructive: th.s.danger, ...colors }}
      inputStyle={[base, multi, rest.inputStyle]}
    />
  );
});
TextField.displayName = "TeacherTextField";

export const Panel: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ children, style }) => {
  const p = useTeacherTokens();
  return <View style={[s.panel, { backgroundColor: p.surface, borderColor: p.hairline }, style]}>{children}</View>;
};

/** شارة صغيرة (نفس مظهر Chip في الشاشات المعتمدة). */
export const Pill: React.FC<{ label: string; tone?: "primary" | "accent" | "danger" | "success" | "muted" }> = ({ label, tone = "muted" }) => {
  const p = useTeacherTokens();
  const map = { primary: { bg: p.mint, fg: p.primary }, accent: { bg: p.amberWash, fg: p.amberInk }, danger: { bg: p.dangerWash, fg: p.dangerInk }, success: { bg: p.mint, fg: p.primary }, muted: { bg: p.well, fg: p.text2 } } as const;
  const t = map[tone];
  return <View style={[s.pillWrap, { backgroundColor: t.bg }]}><AppText {...v5("micro")} color={t.fg} numberOfLines={1}>{label}</AppText></View>;
};

/** شرائح أفقية بعدّاد اختياري؛ المختارة قرص زمردي. */
export function Chips<K extends string>({ items, value, onChange, label }: { items: { key: K; label: string; count?: number }[]; value: K; onChange: (v: K) => void; label: string }) {
  const p = useTeacherTokens();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} accessibilityRole="tablist" accessibilityLabel={label}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={[s.chip, { backgroundColor: on ? p.primary : p.surface, borderColor: on ? p.primary : p.hairline }]}>
            {it.count ? <View style={[s.chipCount, { backgroundColor: on ? p.onPrimarySubtle : p.mint }]}><AppText {...v5("micro")} color={on ? p.onPrimary : p.primary}>{String(it.count)}</AppText></View> : null}
            <AppText {...v5("label")} color={on ? p.onPrimary : p.text2} numberOfLines={1}>{it.label}</AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** تبويبات مقسّمة في شريط واحد: المختار قرص زمردي داخله. */
export function SegmentTabs<K extends string>({ items, value, onChange, label }: { items: { key: K; label: string }[]; value: K; onChange: (v: K) => void; label: string }) {
  const p = useTeacherTokens();
  return (
    <View style={[s.seg, { backgroundColor: p.surface, borderColor: p.hairline }]} accessibilityRole="tablist" accessibilityLabel={label}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.segItem, on && { backgroundColor: p.primary }]}>
            <AppText {...v5("label")} color={on ? p.onPrimary : p.text2} align="center" numberOfLines={1}>{it.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export const DataState: React.FC<{ loading?: boolean; error?: boolean; missing?: boolean; empty?: boolean; emptyTitle?: string; emptyHint?: string; onRetry?: () => void; children?: React.ReactNode }> = ({ loading, error, missing, empty, emptyTitle, emptyHint, onRetry, children }) => {
  const th = useTheme(); const tr = useT();
  if (loading) return (
    <Panel style={s.state}>
      <ActivityIndicator color={th.x.link} accessibilityLabel={tr("common.loadingData")} />
      <AppText {...v5("caption")} color={th.s.text2} align="center">{tr("data.loadingGeneric")}</AppText>
    </Panel>
  );
  if (error || missing || empty) {
    const title = error ? tr("data.error") : missing ? tr("data.missingLinked") : emptyTitle ?? tr("data.empty");
    const hint = error ? tr("data.errorHint") : missing ? tr("data.missingHintShort") : emptyHint;
    return (
      <Panel style={s.state}>
        <View style={[s.stateWell, { backgroundColor: th.s.mint }]}>
          {error ? <WifiOff size={24} color={th.s.primary} /> : <Inbox size={24} color={th.s.primary} />}
        </View>
        <AppText {...v5("card")} color={th.s.ink} align="center" accessibilityRole={error ? "alert" : undefined}>{title}</AppText>
        {hint ? <AppText {...v5("caption")} color={th.s.text2} align="center">{hint}</AppText> : null}
        {error && onRetry ? (
          <Pressable onPress={onRetry} accessibilityRole="button" style={({ pressed }) => [s.retry, { backgroundColor: th.s.primary }, pressed && { opacity: 0.85 }]}>
            <AppText {...v5("label")} color={th.s.onPrimary}>{tr("common.retry")}</AppText>
          </Pressable>
        ) : null}
      </Panel>
    );
  }
  return <>{children}</>;
};

/** صفحة داخلية: ترويسة بسيطة على خلفية التطبيق (رجوع، عنوان وسطر تعريفي، زر طرفي) ثم المحتوى. */
export const SubScreen: React.FC<{ title: string; eyebrow?: React.ReactNode; onBack?: () => void; children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; leading?: React.ReactNode; action?: React.ReactNode; footer?: React.ReactNode; stickBottom?: boolean; scrollToken?: number }> = ({ title, eyebrow, onBack, children, refreshing, onRefresh, leading, action, footer, stickBottom, scrollToken }) => {
  const p = useTeacherTokens(); const tr = useT();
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
    <View style={[s.flex, { backgroundColor: p.canvas }]}>
      <ThemedStatusBar />
      <View style={[s.headWrap, { paddingTop: insets.top + TSPACE.sm }]}>
        <View style={s.headRow}>
          {onBack ? (
            <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr("common.back")} hitSlop={TOUCH.hitSlop}
              style={({ pressed }) => [s.back, { backgroundColor: p.surface, borderColor: p.hairline }, pressed && { opacity: 0.86 }]}>
              <ChevronPrev size={20} color={p.primary} />
            </Pressable>
          ) : null}
          {leading}
          <View style={s.titles}>
            <AppText {...v5("h1")} color={p.ink} numberOfLines={1} accessibilityRole="header" style={s.title}>{title}</AppText>
            {eyebrow ? (typeof eyebrow === "string" ? <AppText {...v5("greetSub")} color={p.text2} numberOfLines={1}>{eyebrow}</AppText> : eyebrow) : null}
          </View>
          {action}
        </View>
      </View>
      <ScrollView ref={scrollRef} style={[s.flex, { backgroundColor: p.canvas }]} keyboardShouldPersistTaps="handled"
        scrollEventThrottle={stickBottom ? 100 : undefined}
        onScroll={stickBottom ? (e) => { const m = e.nativeEvent; atBottom.current = m.contentOffset.y + m.layoutMeasurement.height >= m.contentSize.height - 80; } : undefined}
        onContentSizeChange={stickBottom ? () => { if (atBottom.current) scrollRef.current?.scrollToEnd({ animated: false }); } : undefined}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={p.primary} /> : undefined}
        contentContainerStyle={s.content}>
        {children}
      </ScrollView>
      {footer}
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1 },
  headWrap: { paddingHorizontal: TSPACE.lg, paddingBottom: TSPACE.sm, width: "100%", maxWidth: 600, alignSelf: "center" },
  headRow: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, minHeight: 56 },
  titles: { flex: 1, minWidth: 0, alignItems: "flex-start", gap: 1 },
  title: { fontSize: 22, lineHeight: 32 },
  back: { width: 44, height: 44, borderRadius: TRADIUS.control, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: TSPACE.lg, paddingTop: TSPACE.md, paddingBottom: TSPACE.xxxl + TSPACE.xxl, gap: TSPACE.md, width: "100%", maxWidth: 600, alignSelf: "center" },
  panel: { borderWidth: 1, borderRadius: TRADIUS.hero, paddingHorizontal: TSPACE.md },
  state: { paddingVertical: TSPACE.xl, gap: TSPACE.sm, alignItems: "center" },
  stateWell: { width: 56, height: 56, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  retry: { marginTop: TSPACE.sm, borderRadius: TRADIUS.control, paddingHorizontal: TSPACE.lg, minHeight: 44, justifyContent: "center" },
  pillWrap: { alignSelf: "flex-start", borderRadius: TRADIUS.chip, paddingHorizontal: TSPACE.sm, paddingVertical: 3, maxWidth: "100%" },
  chips: { flexDirection: "row", gap: TSPACE.sm, paddingVertical: 2 },
  chip: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 40, paddingHorizontal: TSPACE.md, borderRadius: TRADIUS.chip, borderWidth: 1 },
  chipCount: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  seg: { flexDirection: "row", alignItems: "center", borderRadius: TRADIUS.control, borderWidth: 1, padding: 4, gap: 2 },
  segItem: { flex: 1, minWidth: 0, minHeight: 40, borderRadius: TRADIUS.control - 4, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
});
