import React, { forwardRef, useEffect, useState } from "react";
import { t as tg } from "../i18n";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { AlertCircle, CheckCircle2, Info, type LucideIcon } from "../lib/icons";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { pressScale } from "../lib/motion";
import { useTheme } from "../theme/ThemeProvider";
import type { ColorSet } from "../theme/palettes";
import { useFontSet } from "../theme/fontSet";
import { MAX_FONT_MULT, scaleText } from "../theme/uiScale";
import { ScaledText, ScaledTextInput } from "./Scaled";
import { useIsRTL } from "../i18n/rtl";
import { COLORS, FONTS, FontWeightName, RADIUS, SHADOWS, SPACING, TOUCH, TYPE, TypeVariant } from "../theme/tokens";

/* ------------------------------------------------------------------ النص */

type AppTextProps = TextProps & {
  variant?: TypeVariant;
  weight?: FontWeightName;
  color?: string;
  align?: TextStyle["textAlign"];
};

export const AppText: React.FC<AppTextProps> = ({ variant = "body", weight, color, align, style, ...rest }) => {
  const th = useTheme();
  const t = TYPE[variant];
  const F = useFontSet();
  const rtl = useIsRTL();
  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT_MULT}
      {...rest}
      style={scaleText([{ fontFamily: F[weight ?? t.weight], fontSize: t.fontSize, lineHeight: t.lineHeight, color: color ?? th.c.foreground, textAlign: align, writingDirection: rtl ? "rtl" : "ltr" }, style])}
    />
  );
};

/* ------------------------------------------------------------------ الأزرار */

type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  colors?: { primary?: string; primaryPressed?: string; primaryForeground?: string };
}

const btnMap = (c: ColorSet): Record<ButtonVariant, { bg: string; pressed: string; fg: string; border?: string }> => ({
  primary: { bg: c.primary, pressed: c.primaryPressed, fg: c.primaryForeground },
  secondary: { bg: c.card, pressed: c.muted, fg: c.primary, border: c.border },
  ghost: { bg: "transparent", pressed: c.primaryTint, fg: c.primary },
  destructive: { bg: c.destructiveTint, pressed: "#F8DCDA", fg: c.destructive },
});

export const Button: React.FC<ButtonProps> = ({ title, onPress, variant = "primary", loading, disabled, icon: Icon, style, accessibilityHint, colors }) => {
  const th = useTheme();
  const base = btnMap(th.c)[variant];
  const v = variant === "primary" && colors
    ? {
        ...base,
        bg: colors.primary ?? base.bg,
        pressed: colors.primaryPressed ?? base.pressed,
        fg: colors.primaryForeground ?? base.fg,
      }
    : base;
  const off = disabled || loading;
  const reduced = useReducedMotion();
  const F = useFontSet();
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      hitSlop={TOUCH.hitSlop}
      android_ripple={variant === "primary" ? { color: "rgba(255,255,255,0.18)" } : { color: th.c.primaryTint }}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border ?? "transparent", borderWidth: v.border ? 1 : 0 },
        off && styles.btnOff,
        { transform: [{ scale: pressScale(pressed && !off, reduced) }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.btnInner}>
          {Icon ? <Icon size={20} color={v.fg} strokeWidth={2} /> : null}
          <ScaledText style={[styles.btnText, { color: v.fg, fontFamily: F.bold }]}>
            {title}
          </ScaledText>
        </View>
      )}
    </Pressable>
  );
};

/* ------------------------------------------------------------------ الحقول */

interface FieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  hint?: string;
  error?: string | null;
  /** للأرقام والرموز والبريد: إدخال من اليسار لليمين */
  ltr?: boolean;
  large?: boolean;
  inputStyle?: StyleProp<TextStyle>;
  colors?: {
    primary?: string;
    border?: string;
    inputBackground?: string;
    foreground?: string;
    mutedForeground?: string;
    destructive?: string;
  };
}

export const TextField = forwardRef<TextInput, FieldProps>(({ label, hint, error, ltr, large, inputStyle, editable = true, onFocus, onBlur, colors, ...rest }, ref) => {
  const isRtlLang = useIsRTL();
  const th = useTheme();
  const [focused, setFocused] = useState(false);
  const F = useFontSet();
  const borderColor = error
    ? colors?.destructive ?? th.c.destructive
    : focused
      ? colors?.primary ?? th.c.primary
      : colors?.border ?? th.c.border;
  return (
    <View style={styles.field}>
      <AppText variant="label" color={colors?.foreground ?? th.c.foreground}>
        {label}
      </AppText>
      <ScaledTextInput
        ref={ref}
        editable={editable}
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={colors?.mutedForeground ?? "#8A9697"}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          large && styles.inputLarge,
          { fontFamily: large ? F.bold : F.medium },
          { borderColor, borderWidth: focused || error ? 1.5 : 1, backgroundColor: colors?.inputBackground ?? th.c.inputBg, color: colors?.foreground ?? th.c.foreground },
          !editable && styles.inputDisabled,
          !editable && th.isDark ? { backgroundColor: th.c.muted, color: th.c.mutedForeground } : null,
          ltr || !isRtlLang ? styles.ltr : styles.rtl,
          inputStyle,
        ]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" color={colors?.destructive ?? th.c.destructive} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors?.mutedForeground ?? th.c.mutedForeground}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});
TextField.displayName = "TextField";

/* ------------------------------------------------------------------ البطاقات والتنبيهات */

export const Card: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle>; raised?: boolean }> = ({ children, style, raised }) => {
  const th = useTheme();
  return (
  <View style={[styles.card, { backgroundColor: th.c.card, borderColor: th.c.border }, raised ? SHADOWS.raised : SHADOWS.card, style]}>{children}</View>
  );
};

type NoticeTone = "info" | "error" | "success" | "warning";
const toneMap = (c: ColorSet, dark: boolean): Record<NoticeTone, { bg: string; fg: string; icon: LucideIcon }> => ({
  info: { bg: c.primaryTint, fg: c.secondaryForeground, icon: Info },
  error: { bg: c.destructiveTint, fg: dark ? "#FDA4AF" : "#9E1F1C", icon: AlertCircle },
  success: { bg: c.successTint, fg: dark ? "#86EFAC" : "#17603A", icon: CheckCircle2 },
  warning: { bg: c.warningTint, fg: c.warningForeground, icon: Info },
});

export const Notice: React.FC<{ tone?: NoticeTone; title?: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ tone = "info", title, children, style }) => {
  const th = useTheme();
  const t = toneMap(th.c, th.isDark)[tone];
  const Icon = t.icon;
  const spoken = typeof children === "string" ? children : null;
  // iOS لا يقرأ المناطق الحيّة؛ نعلن رسالة الخطأ صراحةً لقارئ الشاشة.
  useEffect(() => {
    if (tone === "error" && Platform.OS === "ios" && spoken) {
      AccessibilityInfo.announceForAccessibility([title, spoken].filter(Boolean).join(`${tg("common.sep")} `));
    }
  }, [tone, title, spoken]);
  return (
    <View
      style={[styles.notice, { backgroundColor: t.bg }, style]}
      accessibilityRole={tone === "error" ? "alert" : undefined}
      accessibilityLiveRegion={tone === "error" ? "assertive" : "polite"}
    >
      <Icon size={20} color={t.fg} style={styles.noticeIcon} />
      <View style={styles.flex}>
        {title ? (
          <AppText variant="label" color={t.fg}>
            {title}
          </AppText>
        ) : null}
        <AppText variant="caption" color={t.fg}>
          {children}
        </AppText>
      </View>
    </View>
  );
};

/* ------------------------------------------------------------------ مبدّل الفئات */

export interface SegmentOption<T extends string> {
  key: T;
  label: string;
  icon: LucideIcon;
}

export function Segmented<T extends string>({ options, value, onChange, label, colors }: { options: SegmentOption<T>[]; value: T; onChange: (v: T) => void; label: string; colors?: { primary?: string; primaryTint?: string; muted?: string; mutedForeground?: string; border?: string } }) {
  const th = useTheme();
  return (
    <View
      style={[
        styles.segment,
        {
          backgroundColor: colors?.muted ?? th.c.muted,
          borderColor: colors?.border ?? "transparent",
          borderWidth: colors?.border ? 1 : 0,
        },
      ]}
      accessibilityRole="tablist"
      accessibilityLabel={label}
    >
      {options.map((o) => {
        const on = o.key === value;
        const Icon = o.icon;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={o.label}
            style={[
              styles.segmentItem,
              on && styles.segmentOn,
              on && colors?.primaryTint ? { backgroundColor: colors.primaryTint } : null,
            ]}
          >
            <Icon size={22} color={on ? th.c.primaryForeground : th.c.mutedForeground} strokeWidth={on ? 2.2 : 1.8} />
            <ScaledText
              style={[styles.segmentText, { color: on ? th.c.primaryForeground : th.c.foreground, fontFamily: on ? FONTS.bold : FONTS.medium }]}
            >
              {o.label}
            </ScaledText>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ عناصر مساعدة */

export const IconTile: React.FC<{ icon: LucideIcon; tone?: "primary" | "accent" | "muted"; size?: number }> = ({ icon: Icon, tone = "primary", size = 48 }) => {
  const th = useTheme();
  const bg = tone === "primary" ? th.c.primaryTint : tone === "accent" ? th.c.secondary : th.c.muted;
  const fg = tone === "primary" ? th.c.primary : tone === "accent" ? "#B45309" : th.c.mutedForeground;
  return (
    <View style={[styles.iconTile, { width: size, height: size, backgroundColor: bg }]}>
      <Icon size={Math.round(size * 0.5)} color={fg} strokeWidth={2} />
    </View>
  );
};

export const LinkButton: React.FC<{ title: string; onPress: () => void; disabled?: boolean; color?: string }> = ({ title, onPress, disabled, color: color0 }) => {
  const th = useTheme(); const color = color0 ?? th.c.primary;
  return (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" hitSlop={TOUCH.hitSlop} style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
    <AppText variant="label" color={disabled ? th.c.mutedForeground : color}>
      {title}
    </AppText>
  </Pressable>
  );
};

/** شارة حالة بشكل كبسولة: نقطة ملونة ونص قصير */
export const StatusPill: React.FC<{ label: string; tone?: "success" | "primary" | "muted"; style?: StyleProp<ViewStyle> }> = ({ label, tone = "success", style }) => {
  const th = useTheme();
  const c = tone === "success" ? { bg: th.c.successTint, fg: th.c.success } : tone === "primary" ? { bg: th.c.primaryTint, fg: th.c.primary } : { bg: th.c.muted, fg: th.c.mutedForeground };
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }, style]}>
      <View style={[styles.pillDot, { backgroundColor: c.fg }]} />
      <AppText variant="micro" weight="semibold" color={c.fg}>
        {label}
      </AppText>
    </View>
  );
};

/** عنوان قسم في الصفحة مع وصف اختياري */
export const SectionHeader: React.FC<{ title: string; caption?: string; style?: StyleProp<ViewStyle> }> = ({ title, caption, style }) => {
  const th = useTheme();
  return (
  <View style={[styles.sectionHead, style]}>
    <AppText variant="headline" accessibilityRole="header">
      {title}
    </AppText>
    {caption ? (
      <AppText variant="caption" color={th.c.mutedForeground}>
        {caption}
      </AppText>
    ) : null}
  </View>
  );
};

export const Divider: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => <View style={[styles.divider, { backgroundColor: useTheme().c.border }, style]} />;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  btn: {
    minHeight: TOUCH.min + 4,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  btnOff: { opacity: 0.5 },
  btnInner: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  btnText: { fontFamily: FONTS.bold, fontSize: 16, lineHeight: 24, textAlign: "center" },
  field: { gap: SPACING.xs + 2 },
  input: {
    minHeight: TOUCH.min + 4,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.inputBg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    fontFamily: FONTS.medium,
    fontSize: 17,
    color: COLORS.foreground,
  },
  inputLarge: { minHeight: 60, fontSize: 26, letterSpacing: 0, fontFamily: FONTS.bold, textAlign: "center" },
  inputDisabled: { backgroundColor: COLORS.muted, color: COLORS.mutedForeground },
  ltr: { writingDirection: "ltr" },
  rtl: { writingDirection: "rtl" },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
  },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.md,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  noticeIcon: { marginTop: 2 },
  segment: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  segmentItem: {
    flex: 1,
    minHeight: 76,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
    gap: 2,
  },
  segmentOn: { backgroundColor: COLORS.primary, borderColor: COLORS.primary, ...SHADOWS.raised },
  segmentText: { fontSize: 13, lineHeight: 20, textAlign: "center" },
  iconTile: { borderRadius: RADIUS.md, alignItems: "center", justifyContent: "center" },
  link: { minHeight: TOUCH.min, justifyContent: "center", paddingHorizontal: SPACING.sm },
  pill: { flexDirection: "row", alignItems: "center", gap: SPACING.xs + 2, alignSelf: "flex-start", borderRadius: RADIUS.full, paddingHorizontal: SPACING.md, paddingVertical: SPACING.xxs + 1 },
  pillDot: { width: 7, height: 7, borderRadius: 4 },
  sectionHead: { gap: SPACING.xxs, paddingHorizontal: SPACING.xs },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: COLORS.border },
});
