import React from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedStatusBar } from "../theme/ThemeProvider";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowLeftRight, Briefcase, Building2, GraduationCap, Users } from "../lib/icons";
import { AppText, Card, Notice, SectionHeader, StatusPill } from "../components/ui";
import { RikazLogo } from "../components/RikazLogo";
import { useAuth } from "../hooks/useAuth";
import { ACCOUNT_KIND_LABEL, accountKind, contextLabel } from "../lib/contexts";
import { RoleSections } from "../components/RoleSections";
import { Avatar } from "../components/Avatar";
import { CONFIG } from "../config";
import { COLORS, RADIUS, SHADOWS, SPACING, TOUCH } from "../theme/tokens";
import { formatAuthFailure } from "../lib/authDiagnostics";
import { t as tr } from "../i18n";
import { useTheme, type Theme } from "../theme/ThemeProvider";

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? tr("wp10.HomeScreen.1") : tr("wp10.HomeScreen.2");
}

function initial(name: string | null | undefined): string {
  return name?.trim().charAt(0) || tr("wp10.HomeScreen.3");
}

/** الرئيسية بتخطيط المرجع: ترحيب، بطاقة الحساب، بطاقة الصفة النشطة، ثم أقسام الدور */
export const HomeScreen: React.FC<{ onSwitch: () => void }> = ({ onSwitch }) => {
  const th = useTheme(); const styles = use_styles(th);
  const insets = useSafeAreaInsets();
  const { active, fullName, contexts, switching, contextsLoading, contextFailure, reloadContexts, perms } = useAuth();
  const firstName = fullName?.trim().split(/\s+/)[0];
  const kind = active ? accountKind(active.role) : "staff";
  const KindIcon = kind === "guardian" ? Users : kind === "student" ? GraduationCap : Briefcase;
  const canSwitch = contexts.length > 1;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + SPACING.lg }]}
      refreshControl={<RefreshControl refreshing={contextsLoading} onRefresh={() => void reloadContexts()} tintColor={th.c.primary} colors={[th.c.primary]} />}
    >
      <ThemedStatusBar />

      <View style={styles.topBar}>
        <View style={styles.logoTile}>
          <RikazLogo size={30} />
        </View>
        <View style={styles.flex}>
          <AppText variant="caption" color={th.c.mutedForeground}>
            {greeting()}
          </AppText>
          <AppText variant="title" numberOfLines={1}>
            {firstName ? tr("wp10.HomeScreen.4", { p0: firstName }) : tr("wp10.HomeScreen.5")}
          </AppText>
        </View>
        {canSwitch ? (
          <Pressable onPress={onSwitch} accessibilityRole="button" accessibilityLabel={tr("wp10.HomeScreen.6")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
            <ArrowLeftRight size={20} color={th.isDark ? th.x.link : th.s.primary} />
          </Pressable>
        ) : null}
      </View>

      <Card raised style={styles.profile}>
        <Avatar name={fullName ?? ""} size={56} radius={RADIUS.lg} bg={th.c.primaryTint} fg={th.c.primary} fontSize={22} weight="bold" />
        <View style={styles.flex}>
          <AppText variant="headline" numberOfLines={2}>
            {fullName || tr("wp10.HomeScreen.7")}
          </AppText>
          {active ? (
            <AppText variant="caption" color={th.c.mutedForeground} numberOfLines={2}>
              {contextLabel(active)}
            </AppText>
          ) : null}
        </View>
        <StatusPill label={tr("wp10.HomeScreen.8")} />
      </Card>

      {active ? (
        <LinearGradient colors={[th.c.primary, th.c.primaryPressed]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={styles.feature}>
          <View style={styles.featureTop}>
            <View style={styles.featureChip}>
              <KindIcon size={14} color={th.c.primaryForeground} />
              <AppText variant="micro" color={th.c.primaryForeground}>
                {ACCOUNT_KIND_LABEL[kind]}
              </AppText>
            </View>
            {switching ? <ActivityIndicator color={th.c.primaryForeground} /> : null}
          </View>
          <View style={styles.featureRow}>
            <View style={styles.flex}>
              <AppText variant="title" color={th.c.primaryForeground} numberOfLines={2}>
                {active.schoolName || tr("wp10.HomeScreen.9")}
              </AppText>
              {active.orgName ? (
                <AppText variant="caption" color={th.c.onPrimaryMuted} numberOfLines={1}>
                  {active.orgName}
                </AppText>
              ) : null}
            </View>
            <View style={styles.featureIcon}>
              <Building2 size={26} color={th.c.primaryForeground} />
            </View>
          </View>
          {canSwitch ? (
            <Pressable onPress={onSwitch} accessibilityRole="button" accessibilityLabel={tr("wp10.HomeScreen.6")} style={({ pressed }) => [styles.featureAction, pressed && styles.pressed]}>
              <ArrowLeftRight size={16} color={th.isDark ? th.x.link : th.s.primary} />
              <AppText variant="label" color={th.isDark ? th.x.link : th.s.primary}>
                {tr("wp10.HomeScreen.6")}
              </AppText>
            </Pressable>
          ) : null}
        </LinearGradient>
      ) : (
        <ActivityIndicator color={th.isDark ? th.x.link : th.s.primary} />
      )}

      {contextFailure ? (
        <Notice tone="error" title={tr("wp10.HomeScreen.10")}>
          {formatAuthFailure(contextFailure)}
        </Notice>
      ) : null}
      {active && CONFIG.readOnlyLoginTest ? (
        <Notice tone="warning" title={tr("wp10.HomeScreen.11")}>
          {tr("wp10.HomeScreen.12")}
        </Notice>
      ) : null}
      {active ? (
        <View style={styles.sections}>
          <SectionHeader title={tr("wp10.HomeScreen.13")} caption={tr("wp10.HomeScreen.14")} />
          <RoleSections role={active.role} perms={perms} loading={switching} />
        </View>
      ) : null}
    </ScrollView>
  );
};

const mk_styles = (th: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: th.c.background },
  content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxxl, gap: SPACING.lg, width: "100%", maxWidth: 720, alignSelf: "center" },
  topBar: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  logoTile: { width: 48, height: 48, borderRadius: RADIUS.md, backgroundColor: th.c.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: th.c.border, ...SHADOWS.card },
  iconBtn: { width: TOUCH.min, height: TOUCH.min, borderRadius: TOUCH.min / 2, backgroundColor: th.c.primaryTint, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.75 },
  profile: { flexDirection: "row", alignItems: "center", gap: SPACING.md, padding: SPACING.lg },
  avatar: { width: 56, height: 56, borderRadius: RADIUS.lg, backgroundColor: th.c.primaryTint, alignItems: "center", justifyContent: "center" },
  feature: { borderRadius: RADIUS.xl, padding: SPACING.xl, gap: SPACING.lg, ...SHADOWS.raised },
  featureTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  featureChip: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, backgroundColor: th.c.onPrimarySubtle, borderRadius: RADIUS.full, paddingHorizontal: SPACING.md, paddingVertical: SPACING.xxs + 1 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  featureIcon: { width: 56, height: 56, borderRadius: RADIUS.lg, backgroundColor: th.c.onPrimarySubtle, alignItems: "center", justifyContent: "center" },
  featureAction: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, minHeight: TOUCH.min, borderRadius: RADIUS.md, backgroundColor: th.c.primaryForeground },
  sections: { gap: SPACING.md, marginTop: SPACING.xs },
});
const use_styles = (th: Theme) => React.useMemo(() => mk_styles(th), [th]);
