import { ChevronNext, ChevronPrev } from "../i18n/rtl";
import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BarChart3, ChevronLeft, ClipboardList, Clock, GraduationCap, Lock, UserRound, type LucideIcon } from "../lib/icons";
import { RikazLogo } from "../components/RikazLogo";
import { FadeIn } from "../components/FadeIn";
import { AppText } from "../components/ui";
import type { AccountEntry } from "../components/AccountEntrySelector";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { pressScale } from "../lib/motion";
import { COLORS, LOGIN_COLORS, RADIUS, SHADOWS, SPACING, TOUCH } from "../theme/tokens";
import { t as tr } from "../i18n";
import { useTheme, ThemedStatusBar, type Theme } from "../theme/ThemeProvider";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const STUDENT_PHOTO = require("../../assets/welcome-student.jpg");

const ROLES_f = (): { key: AccountEntry; title: string; hint: string; icon: LucideIcon }[] => ([
  { key: "student", title: tr("wp10.WelcomeScreen.1"), hint: tr("wp10.WelcomeScreen.2"), icon: GraduationCap },
  { key: "guardian", title: tr("wp10.WelcomeScreen.3"), hint: tr("wp10.WelcomeScreen.4"), icon: UserRound },
  { key: "staff", title: tr("wp10.WelcomeScreen.5"), hint: tr("wp10.WelcomeScreen.6"), icon: ClipboardList },
]);

const FEATURES_f = (): { label: string; icon: LucideIcon }[] => ([
  { label: tr("wp10.WelcomeScreen.7"), icon: Lock },
  { label: tr("wp10.WelcomeScreen.8"), icon: Clock },
  { label: tr("wp10.WelcomeScreen.9"), icon: BarChart3 },
]);

/** صفحة الترحيب المعتمدة: صورة الطالب أمام المدرسة، الشعار فقط، ثم اختيار طريقة الدخول. */
export const WelcomeScreen: React.FC<{ onSelect: (entry: AccountEntry) => void }> = ({ onSelect }) => {
  const th = useTheme(); const styles = use_styles(th);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const heroHeight = Math.min(Math.max(width * 1.08, 380), 480);
  const reduced = useReducedMotion();

  return (
    <View style={styles.screen}>
      <ThemedStatusBar />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + SPACING.xl }} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { height: heroHeight }]}>
          <Image source={STUDENT_PHOTO} style={styles.photo} resizeMode="cover" accessibilityIgnoresInvertColors accessible={false} />
          <LinearGradient
            colors={th.isDark ? ["rgba(11,21,18,0.72)", "rgba(11,21,18,0.82)", "rgba(11,21,18,0.96)"] : ["rgba(255,255,255,0)", "rgba(255,255,255,0.55)", "rgba(255,255,255,0.92)"]}
            start={{ x: 0.15, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.heroText, { paddingTop: insets.top + SPACING.xxl }]}>
            <FadeIn style={styles.mark}>
              <View style={styles.logoTile} accessible accessibilityRole="header" accessibilityLabel={tr("wp10.WelcomeScreen.10")}>
                <RikazLogo size={50} />
              </View>
              <View style={styles.chip}>
                <View style={styles.chipDot} />
                <AppText variant="micro" weight="bold" color={th.isDark ? th.x.link : th.s.primary}>
                  {tr("wp10.WelcomeScreen.11")}
                </AppText>
              </View>
            </FadeIn>
            <AppText variant="title" color={th.c.foreground} style={styles.greeting}>
              {tr("wp10.WelcomeScreen.12")}
            </AppText>
            <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={styles.name}>
              {tr("wp10.WelcomeScreen.13")}
            </AppText>
            <AppText variant="caption" color={th.c.foreground}>
              {tr("wp10.WelcomeScreen.14")}
            </AppText>
            <View style={styles.accentLine} />
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.sheetHead}>
            <AppText variant="headline" color={th.c.foreground}>
              {tr("wp10.WelcomeScreen.15")}
            </AppText>
            <AppText variant="micro" color={th.c.mutedForeground}>
              {tr("wp10.WelcomeScreen.16")}
            </AppText>
          </View>

          <View style={styles.cards} accessibilityRole="list">
            {ROLES_f().map((r) => {
              const Icon = r.icon;
              return (
                <FadeIn key={r.key}>
                  <Pressable
                    onPress={() => onSelect(r.key)}
                    accessibilityRole="button"
                    accessibilityLabel={tr("wp10.WelcomeScreen.17", { p0: r.title, p1: r.hint })}
                    style={({ pressed }) => [styles.card, pressed && styles.cardPressed, { transform: [{ scale: pressScale(pressed, reduced) }] }]}
                  >
                    <View style={styles.cardIcon}>
                      <Icon size={22} color={th.isDark ? th.x.link : th.s.primary} />
                    </View>
                    <View style={styles.cardText}>
                      <AppText variant="bodyStrong" color={th.c.foreground}>
                        {r.title}
                      </AppText>
                      <AppText variant="micro" color={th.c.mutedForeground}>
                        {r.hint}
                      </AppText>
                    </View>
                    <View style={styles.chev}>
                      <ChevronNext size={18} color={th.isDark ? th.x.link : th.s.primary} />
                    </View>
                  </Pressable>
                </FadeIn>
              );
            })}
          </View>

          <View style={styles.features}>
            {FEATURES_f().map(({ label, icon: Icon }) => (
              <View key={label} style={styles.feature}>
                <Icon size={15} color={th.isDark ? th.x.link : th.s.primary} />
                <AppText variant="micro" color={th.c.mutedForeground}>
                  {label}
                </AppText>
              </View>
            ))}
          </View>

          <View style={styles.footer}>
            <View style={styles.footerRow}>
              <View style={styles.footerLine} />
              <AppText variant="label" color={th.isDark ? th.x.link : th.s.primary}>
                {tr("wp10.WelcomeScreen.18")}
              </AppText>
              <View style={styles.footerLine} />
            </View>
            <AppText variant="micro" color={th.c.mutedForeground} align="center">
              {tr("wp10.WelcomeScreen.19")}
            </AppText>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const mk_styles = (th: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: th.c.card },
  hero: { width: "100%", overflow: "hidden", backgroundColor: th.c.primaryTint },
  photo: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  heroText: { position: "absolute", top: 0, start: 0, width: "58%", paddingStart: SPACING.xl, alignItems: "flex-start", gap: SPACING.xxs },
  mark: { alignSelf: "center", alignItems: "center", gap: SPACING.sm, marginBottom: SPACING.lg },
  logoTile: { width: 74, height: 74, borderRadius: RADIUS.xl, backgroundColor: th.c.card, alignItems: "center", justifyContent: "center", ...SHADOWS.raised },
  chip: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, paddingHorizontal: SPACING.md, paddingVertical: SPACING.xxs + 1, borderRadius: RADIUS.full, backgroundColor: th.isDark ? th.s.surface : "rgba(255,255,255,0.92)", borderWidth: 1, borderColor: th.c.border },
  chipDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: th.c.accent },
  greeting: { marginTop: SPACING.xs },
  name: { fontSize: 56, lineHeight: 76 },
  accentLine: { width: 44, height: 3, borderRadius: 2, backgroundColor: th.c.accent, marginTop: SPACING.sm },
  sheet: {
    marginTop: -RADIUS.xl - SPACING.sm,
    backgroundColor: th.c.card,
    borderTopLeftRadius: RADIUS.xl + SPACING.sm,
    borderTopRightRadius: RADIUS.xl + SPACING.sm,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    gap: SPACING.lg,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: th.c.border },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cards: { gap: SPACING.md },
  card: {
    minHeight: TOUCH.min + SPACING.xl,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: th.c.card,
    borderWidth: 1,
    borderColor: th.c.border,
    ...SHADOWS.card,
  },
  cardPressed: { backgroundColor: th.c.primaryTint, borderColor: th.c.primary },
  cardIcon: { width: 44, height: 44, borderRadius: RADIUS.md, backgroundColor: th.c.primaryTint, alignItems: "center", justifyContent: "center" },
  cardText: { flex: 1, gap: SPACING.xxs },
  chev: { width: 32, height: 32, borderRadius: 16, backgroundColor: th.c.muted, alignItems: "center", justifyContent: "center" },
  features: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: SPACING.xs },
  feature: { flexDirection: "row", alignItems: "center", gap: SPACING.xs },
  footer: { alignItems: "center", gap: SPACING.xs, marginTop: SPACING.xs },
  footerRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  footerLine: { width: 28, height: 2, borderRadius: 1, backgroundColor: th.c.accent },
});
const use_styles = (th: Theme) => React.useMemo(() => mk_styles(th), [th]);
