import { ChevronNext, ChevronPrev } from "../i18n/rtl";
import React, { useState } from "react";
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppearanceRows } from "../components/guardian/GKit";
import { useTheme, ThemedStatusBar } from "../theme/ThemeProvider";
import { ArrowLeftRight, ChevronLeft, ExternalLink, LogOut, UserRound } from "../lib/icons";
import { AppText, Button, Card, Divider, IconTile, Notice, SectionHeader, StatusPill } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { ACCOUNT_KIND_LABEL, accountKind, contextLabel } from "../lib/contexts";
import { displayableEmail } from "../lib/identity";
import { Avatar } from "../components/Avatar";
import { CONFIG } from "../config";
import { confirmAccountDeletion } from "../lib/deletionPrompt";
import { COLORS, RADIUS, SHADOWS, SPACING } from "../theme/tokens";
import type { LucideIcon } from "../lib/icons";
import { t as tr } from "../i18n";
import type { Theme } from "../theme/ThemeProvider";

const Row: React.FC<{ icon: LucideIcon; title: string; subtitle?: string; onPress: () => void }> = ({ icon, title, subtitle, onPress }) => {
  const th = useTheme(); const styles = use_styles(th);
  return (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} android_ripple={{ color: th.c.primaryTint }} style={({ pressed }) => [styles.row, pressed && { backgroundColor: th.c.muted }]}>
    <IconTile icon={icon} tone="primary" size={44} />
    <View style={styles.flex}>
      <AppText variant="bodyStrong">{title}</AppText>
      {subtitle ? (
        <AppText variant="caption" color={th.c.mutedForeground} numberOfLines={2}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
    <ChevronNext size={20} color={th.c.mutedForeground} />
  </Pressable>
);
};

export const AccountScreen: React.FC<{ onSwitch: () => void }> = ({ onSwitch }) => {
  const th = useTheme();
  const styles = use_styles(th);
  const insets = useSafeAreaInsets();
  const { session, fullName, active, contexts, signOut } = useAuth();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const email = displayableEmail(session?.user?.email);
  const kind = active ? accountKind(active.role) : null;

  async function performSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutFailed(false);
    const succeeded = await signOut();
    if (!succeeded) setSignOutFailed(true);
    setSigningOut(false);
  }

  function confirmSignOut() {
    setSignOutFailed(false);
    if (Platform.OS === "web") {
      setConfirmingSignOut(true);
      return;
    }
    Alert.alert(tr("wp10.AccountScreen.1"), tr("wp10.AccountScreen.2"), [
      { text: tr("wp10.AccountScreen.3"), style: "cancel" },
      { text: tr("wp10.AccountScreen.1"), style: "destructive", onPress: () => void performSignOut() },
    ]);
  }

  return (
    <ScrollView style={[styles.screen, { backgroundColor: th.c.background }]} contentContainerStyle={[styles.content, { paddingTop: insets.top + SPACING.xl }]}>
      <ThemedStatusBar />
      <AppText variant="title">{tr("wp10.AccountScreen.4")}</AppText>

      <Card raised style={styles.profile}>
        <Avatar name={fullName ?? ""} size={64} radius={RADIUS.lg} bg={th.c.primaryTint} fg={th.c.primary} fontSize={24} weight="bold" editable />
        <View style={styles.flex}>
          <AppText variant="headline" numberOfLines={2}>
            {fullName || tr("wp10.AccountScreen.5")}
          </AppText>
          {email ? (
            <AppText variant="caption" color={th.c.mutedForeground} style={styles.ltr} numberOfLines={1}>
              {email}
            </AppText>
          ) : null}
          {kind ? <StatusPill label={ACCOUNT_KIND_LABEL[kind]} tone="primary" style={styles.kindPill} /> : null}
        </View>
      </Card>

      <AppearanceRows />

      <SectionHeader title={tr("wp10.AccountScreen.6")} style={styles.listHead} />
      <View style={[styles.list, { backgroundColor: th.c.card, borderColor: th.c.border }]}>
        {active ? (
          <Row
            icon={ArrowLeftRight}
            title={tr("wp10.AccountScreen.7")}
            subtitle={`${contextLabel(active)} — ${active.schoolName || tr("wp10.AccountScreen.8")}${contexts.length > 1 ? tr("wp10.AccountScreen.9", { p0: contexts.length }) : ""}`}
            onPress={onSwitch}
          />
        ) : null}
        <Divider />
        <Row icon={ExternalLink} title={tr("wp10.AccountScreen.10")} subtitle={tr("wp10.AccountScreen.11")} onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/app/profile`)} />
        <Divider />
        <Row icon={ExternalLink} title={tr("wp10.AccountScreen.12")} onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/privacy`)} />
        <Divider />
        <Row icon={UserRound} title={tr("wp10.AccountScreen.13")} subtitle={tr("wp10.AccountScreen.14")} onPress={() => confirmAccountDeletion(active?.schoolId)} />
      </View>

      {signOutFailed ? (
        <Notice tone="error" title={tr("wp10.AccountScreen.15")}>
          {tr("wp10.AccountScreen.16")}
        </Notice>
      ) : null}
      {Platform.OS === "web" && confirmingSignOut ? (
        <Card style={styles.signOutConfirm}>
          <AppText variant="label">{tr("wp10.AccountScreen.17")}</AppText>
          <AppText variant="caption" color={th.c.mutedForeground}>
            {tr("wp10.AccountScreen.18")}
          </AppText>
          <View style={styles.confirmActions}>
            <Button
              title={tr("wp10.AccountScreen.3")}
              variant="secondary"
              disabled={signingOut}
              onPress={() => setConfirmingSignOut(false)}
            />
            <Button
              title={tr("wp10.AccountScreen.19")}
              variant="destructive"
              loading={signingOut}
              onPress={() => void performSignOut()}
            />
          </View>
        </Card>
      ) : (
        <Button
          title={tr("wp10.AccountScreen.1")}
          variant="destructive"
          icon={LogOut}
          onPress={confirmSignOut}
          loading={signingOut}
          disabled={signingOut}
          style={{ marginTop: SPACING.sm }}
        />
      )}
    </ScrollView>
  );
};

const mk_styles = (th: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: th.c.background },
  content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxxl, gap: SPACING.lg },
  profile: { flexDirection: "row", alignItems: "center", gap: SPACING.lg },
  kindPill: { marginTop: SPACING.xs },
  listHead: { marginBottom: -SPACING.sm },
  avatar: { width: 64, height: 64, borderRadius: RADIUS.lg, backgroundColor: th.c.primaryTint, alignItems: "center", justifyContent: "center" },
  ltr: { writingDirection: "ltr" },
  list: { backgroundColor: th.c.card, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: th.c.border, overflow: "hidden", ...SHADOWS.card },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, minHeight: 68 },
  signOutConfirm: { gap: SPACING.md },
  confirmActions: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
});
const use_styles = (th: Theme) => React.useMemo(() => mk_styles(th), [th]);
