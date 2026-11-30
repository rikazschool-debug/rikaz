import { ChevronNext, ChevronPrev } from "../i18n/rtl";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Check, ChevronRight, Plus, School } from "../lib/icons";
import { AppText, Button, Notice } from "../components/ui";
import { E, EntryScreen, GradButton } from "../components/entry/EntryKit";
import { useAuth } from "../hooks/useAuth";
import { AppContext } from "../api/types";
import { ACCOUNT_KIND_LABEL, accountKind, contextLabel } from "../lib/contexts";
import { formatAuthFailure } from "../lib/authDiagnostics";
import { TOUCH } from "../theme/tokens";
import { t as tr } from "../i18n";
import { useTheme, ThemedStatusBar, type Theme } from "../theme/ThemeProvider";
import { dk } from "../theme/dk";

interface Group {
  key: string;
  schoolName: string;
  orgName: string;
  items: AppContext[];
}

/** اختيار المدرسة والصفة: يظهر بعد الدخول لمن لديه أكثر من دور، ومن الرئيسية للتبديل */
export const ChooseContextScreen: React.FC<{ onClose?: () => void; onBack?: () => void }> = ({ onClose, onBack }) => {
  const th = useTheme(); const styles = use_styles(th);
  const insets = useSafeAreaInsets();
  const { fullName, contexts, active, chooseContext, contextsLoading, contextsError, contextFailure, reloadContexts, signOut } = useAuth();
  const [pending, setPending] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, Group>();
    for (const c of contexts) {
      const k = c.schoolId ?? `org:${c.orgId ?? c.key}`;
      const g = map.get(k) ?? { key: k, schoolName: c.schoolName, orgName: c.orgName, items: [] };
      g.items.push(c);
      map.set(k, g);
    }
    return [...map.values()];
  }, [contexts]);

  async function pick(c: AppContext) {
    setPending(c.key);
    try {
      await chooseContext(c.key);
      onClose?.();
    } finally {
      setPending(null);
    }
  }

  async function performSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutFailed(false);
    const succeeded = await signOut();
    if (!succeeded) setSignOutFailed(true);
    setSigningOut(false);
  }

  const selKey = sel ?? active?.key ?? contexts[0]?.key ?? null;
  const selCtx = contexts.find((c) => c.key === selKey) ?? null;
  const personName = fullName?.trim() || "";
  const nameOf = (c: AppContext) => c.personName || personName || contextLabel(c);

  return (
    <EntryScreen>
      <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
        <ThemedStatusBar />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 16 }]} showsVerticalScrollIndicator={false}>
          <View style={styles.titleRow}>
            {onClose || onBack ? (
              <Pressable onPress={onClose ?? onBack} accessibilityRole="button" accessibilityLabel={tr("wp10.ChooseContextScreen.1")} hitSlop={TOUCH.hitSlop} style={styles.backBtn}>
                <ChevronPrev size={22} color={dk(th, "#0F2A25", "fg")} />
              </Pressable>
            ) : null}
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={styles.title}>{tr("wp10.ChooseContextScreen.2")}</AppText>
          </View>
          <AppText color={dk(th, "#6B7F79", "fg")} style={styles.lead}>
            {onClose ? tr("wp10.ChooseContextScreen.3") : tr("wp10.ChooseContextScreen.4")}
          </AppText>
          {signOutFailed ? <Notice tone="error" title={tr("wp10.ChooseContextScreen.5")}>{tr("wp10.ChooseContextScreen.6")}</Notice> : null}

          <View style={styles.secRow}>
            <View style={styles.secBar} />
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={styles.secTitle}>{tr("wp10.ChooseContextScreen.7")}</AppText>
          </View>

          {contextsLoading && contexts.length === 0 ? (
            <ActivityIndicator color={th.isDark ? th.x.link : th.s.primary} style={{ marginTop: 32 }} />
          ) : contextsError ? (
            <View style={styles.stack}>
              <Notice tone="error" title={tr("wp10.ChooseContextScreen.8")}>
                {contextFailure ? formatAuthFailure(contextFailure) : tr("wp10.ChooseContextScreen.9")}
              </Notice>
              <Button title={tr("wp10.ChooseContextScreen.10")} variant="secondary" onPress={() => void reloadContexts()} />
              <Button title={tr("wp10.ChooseContextScreen.11")} variant="destructive" loading={signingOut} disabled={signingOut} onPress={() => void performSignOut()} />
            </View>
          ) : contexts.length === 0 ? (
            <View style={styles.stack}>
              <Notice tone="warning" title={tr("wp10.ChooseContextScreen.12")}>{tr("wp10.ChooseContextScreen.13")}</Notice>
              <Button title={tr("wp10.ChooseContextScreen.11")} variant="secondary" loading={signingOut} disabled={signingOut} onPress={() => void performSignOut()} />
            </View>
          ) : (
            contexts.map((c) => {
              const kind = accountKind(c.role);
              const tone = TONES_f(th)[kind];
              const on = c.key === selKey;
              const current = active?.key === c.key;
              const nm = nameOf(c);
              return (
                <Pressable
                  key={c.key}
                  onPress={() => setSel(c.key)}
                  disabled={pending !== null}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={tr("wp10.ChooseContextScreen.14", { p0: nm, p1: ACCOUNT_KIND_LABEL[kind], p2: c.schoolName })}
                  style={[styles.card, on && styles.cardOn]}
                >
                  <View style={[styles.avatar, { backgroundColor: tone.bg }]}>
                    <AppText weight="extrabold" color={tone.fg} style={styles.avatarText}>{nm.trim().charAt(0) || tr("wp10.ChooseContextScreen.15")}</AppText>
                  </View>
                  <View style={styles.cardBody}>
                    <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} numberOfLines={1} style={styles.name}>{nm}</AppText>
                    <View style={styles.pills}>
                      <View style={[styles.pill, { backgroundColor: kind === "staff" ? dk(th, "#FFEBD3", "bg") : tone.bg }]}><AppText weight="bold" color={kind === "staff" ? dk(th, "#C2570C", "fg") : tone.fg} style={styles.pillText}>{kind === "staff" ? contextLabel(c) : kind === "student" && c.title ? c.title : ACCOUNT_KIND_LABEL[kind]}</AppText></View>
                      {current ? <View style={[styles.pill, { backgroundColor: dk(th, "#EEF1F0", "bg") }]}><AppText weight="bold" color={dk(th, "#6B7F79", "fg")} style={styles.pillText}>{tr("wp10.ChooseContextScreen.16")}</AppText></View> : null}
                    </View>
                    <View style={styles.schoolRow}>
                      <School size={16} color={dk(th, "#6B7F79", "fg")} />
                      <AppText color={dk(th, "#6B7F79", "fg")} numberOfLines={1} style={styles.school}>{c.schoolName || c.orgName || tr("wp10.ChooseContextScreen.17")}</AppText>
                    </View>
                  </View>
                  {on ? (
                    <View style={styles.check}><Check size={18} color="#FFFFFF" strokeWidth={3} /></View>
                  ) : (
                    <View style={styles.radio} />
                  )}
                </Pressable>
              );
            })
          )}

          {!onClose && contexts.length > 0 ? (
            <Pressable onPress={() => void performSignOut()} disabled={signingOut} accessibilityRole="button" accessibilityLabel={tr("wp10.ChooseContextScreen.18")} style={styles.addCard}>
              <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={styles.addText}>{signingOut ? tr("wp10.ChooseContextScreen.19") : tr("wp10.ChooseContextScreen.18")}</AppText>
              <Plus size={22} color={dk(th, "#0F2A25", "fg")} />
            </Pressable>
          ) : null}
        </ScrollView>
        {selCtx ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom - 4, 30) }]}>
            <GradButton title={pending ? tr("wp10.ChooseContextScreen.20") : tr("wp10.ChooseContextScreen.21", { p0: nameOf(selCtx) })} onPress={() => void pick(selCtx)} loading={pending !== null} />
          </View>
        ) : null}
      </View>
    </EntryScreen>
  );
};

const TONES_f = (th: Theme) => ({
  guardian: { bg: dk(th, "#DFF0EA", "bg"), fg: dk(th, "#176B5D", "fg") },
  student: { bg: dk(th, "#E6EAFB", "bg"), fg: dk(th, "#3447C9", "fg") },
  staff: { bg: dk(th, "#EDE4FA", "bg"), fg: dk(th, "#6B2FD0", "fg") },
} as const);

const mk_styles = (th: Theme) => StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 13 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: dk(th, "#DCE8E2", "line") },
  title: { fontSize: 22, lineHeight: 32, flex: 1 },
  lead: { fontSize: 14, lineHeight: 26, marginTop: -2, maxWidth: 310 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, marginBottom: 2 },
  secBar: { width: 5, height: 22, borderRadius: 3, backgroundColor: dk(th, "#176B5D", "bg") },
  secTitle: { fontSize: 19.5, lineHeight: 26 },
  stack: { gap: 12 },
  card: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: th.s.surface, borderRadius: 26, borderWidth: 1, borderColor: dk(th, "#DCE8E2", "line"), paddingVertical: 20, paddingHorizontal: 14, minHeight: 127, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  cardOn: { borderWidth: 2, borderColor: dk(th, "#176B5D", "line") },
  avatar: { width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 24, lineHeight: 34 },
  cardBody: { flex: 1, gap: 8, alignItems: "flex-start" },
  name: { fontSize: 17, lineHeight: 24 },
  pills: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pill: { paddingHorizontal: 12, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  pillText: { fontSize: 13.5, lineHeight: 18 },
  schoolRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  school: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  check: { width: 26, height: 26, borderRadius: 13, backgroundColor: dk(th, "#176B5D", "bg"), alignItems: "center", justifyContent: "center" },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: dk(th, "#CFE0D9", "line") },
  addCard: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 64, borderRadius: 26, borderWidth: 2, borderStyle: "dashed", borderColor: dk(th, "#D4E5DE", "line"), backgroundColor: dk(th, "#F8FBFA", "bg") },
  addText: { fontSize: 15, lineHeight: 22 },
  footer: { paddingHorizontal: 20, paddingTop: 8 },
});
const use_styles = (th: Theme) => React.useMemo(() => mk_styles(th), [th]);
