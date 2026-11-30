import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Check, ChevronRight, Plus, School } from "../lib/icons";
import { AppText, Button, Notice } from "../components/ui";
import { tintPair } from "../theme/palettes";
import { useTheme } from "../theme/ThemeProvider";
import { E as _E, mkE, useE, EntryScreen, GradButton } from "../components/entry/EntryKit";
import { useAuth } from "../hooks/useAuth";
import { AppContext } from "../api/types";
import { ACCOUNT_KIND_LABEL, accountKind, contextLabel } from "../lib/contexts";
import { formatAuthFailure } from "../lib/authDiagnostics";
import { TOUCH } from "../theme/tokens";

interface Group {
  key: string;
  schoolName: string;
  orgName: string;
  items: AppContext[];
}

/** اختيار المدرسة والصفة: يظهر بعد الدخول لمن لديه أكثر من دور، ومن الرئيسية للتبديل */
export const ChooseContextScreen: React.FC<{ onClose?: () => void; onBack?: () => void }> = ({ onClose, onBack }) => {
  const th = useTheme(); const E = useE(); const styles = useMemo(() => mk_styles(mkE(th)), [th]);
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
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 16 }]} showsVerticalScrollIndicator={false}>
          <View style={styles.titleRow}>
            {onClose || onBack ? (
              <Pressable onPress={onClose ?? onBack} accessibilityRole="button" accessibilityLabel="رجوع" hitSlop={TOUCH.hitSlop} style={styles.backBtn}>
                <ChevronRight size={22} color={E.ink} />
              </Pressable>
            ) : null}
            <AppText weight="extrabold" color={E.ink} style={styles.title}>اختيار الحساب</AppText>
          </View>
          <AppText color={E.text2} style={styles.lead}>
            {onClose ? "تُعرض بيانات الصفة التي تختارها فقط." : "لديك أكثر من حساب مرتبط برقم الهوية. اختر الحساب والمدرسة للمتابعة."}
          </AppText>
          {signOutFailed ? <Notice tone="error" title="تعذر تسجيل الخروج">تعذّر إنهاء الجلسة على هذا الجهاز. حاول مرة أخرى.</Notice> : null}

          <View style={styles.secRow}>
            <View style={styles.secBar} />
            <AppText weight="extrabold" color={E.ink} style={styles.secTitle}>الحسابات المتاحة</AppText>
          </View>

          {contextsLoading && contexts.length === 0 ? (
            <ActivityIndicator color={E.primary} style={{ marginTop: 32 }} />
          ) : contextsError ? (
            <View style={styles.stack}>
              <Notice tone="error" title="تعذر تحميل سياق الحساب">
                {contextFailure ? formatAuthFailure(contextFailure) : "تعذر تحميل سياق الحساب. أعد المحاولة."}
              </Notice>
              <Button title="إعادة المحاولة" variant="secondary" onPress={() => void reloadContexts()} />
              <Button title="تسجيل الخروج" variant="destructive" loading={signingOut} disabled={signingOut} onPress={() => void performSignOut()} />
            </View>
          ) : contexts.length === 0 ? (
            <View style={styles.stack}>
              <Notice tone="warning" title="لا توجد صفة نشطة">لا يرتبط حسابك حاليًا بأي مدرسة أو دور نشط. تواصل مع إدارة المدرسة.</Notice>
              <Button title="تسجيل الخروج" variant="secondary" loading={signingOut} disabled={signingOut} onPress={() => void performSignOut()} />
            </View>
          ) : (
            contexts.map((c) => {
              const kind = accountKind(c.role);
              const tone = tintPair(th.isDark, TONES[kind].bg, TONES[kind].fg);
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
                  accessibilityLabel={`${nm}، ${ACCOUNT_KIND_LABEL[kind]}، ${c.schoolName}`}
                  style={[styles.card, on && styles.cardOn]}
                >
                  <View style={[styles.avatar, { backgroundColor: tone.bg }]}>
                    <AppText weight="extrabold" color={tone.fg} style={styles.avatarText}>{nm.trim().charAt(0) || "؟"}</AppText>
                  </View>
                  <View style={styles.cardBody}>
                    <AppText weight="extrabold" color={E.ink} numberOfLines={1} style={styles.name}>{nm}</AppText>
                    <View style={styles.pills}>
                      <View style={[styles.pill, { backgroundColor: kind === "staff" ? E.amberWash : tone.bg }]}><AppText weight="bold" color={kind === "staff" ? "#C2570C" : tone.fg} style={styles.pillText}>{kind === "staff" ? contextLabel(c) : kind === "student" && c.title ? c.title : ACCOUNT_KIND_LABEL[kind]}</AppText></View>
                      {current ? <View style={[styles.pill, { backgroundColor: E.track }]}><AppText weight="bold" color={E.text2} style={styles.pillText}>الحالي</AppText></View> : null}
                    </View>
                    <View style={styles.schoolRow}>
                      <School size={16} color={E.text2} />
                      <AppText color={E.text2} numberOfLines={1} style={styles.school}>{c.schoolName || c.orgName || "المدرسة"}</AppText>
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
            <Pressable onPress={() => void performSignOut()} disabled={signingOut} accessibilityRole="button" accessibilityLabel="إضافة حساب آخر" style={styles.addCard}>
              <AppText weight="extrabold" color={E.ink} style={styles.addText}>{signingOut ? "جارٍ تسجيل الخروج…" : "إضافة حساب آخر"}</AppText>
              <Plus size={22} color={E.ink} />
            </Pressable>
          ) : null}
        </ScrollView>
        {selCtx ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom - 4, 30) }]}>
            <GradButton title={pending ? "جارٍ الدخول…" : `متابعة بحساب ${nameOf(selCtx)}`} onPress={() => void pick(selCtx)} loading={pending !== null} />
          </View>
        ) : null}
      </View>
    </EntryScreen>
  );
};

const TONES = {
  guardian: { bg: "#DFF0EA", fg: "#176B5D" },
  student: { bg: "#E6EAFB", fg: "#3447C9" },
  staff: { bg: "#EDE4FA", fg: "#6B2FD0" },
} as const;

const mk_styles = (E: ReturnType<typeof mkE>) => StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 13 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: E.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: E.border },
  title: { fontSize: 22, lineHeight: 32, flex: 1 },
  lead: { fontSize: 14, lineHeight: 26, marginTop: -2, maxWidth: 310 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, marginBottom: 2 },
  secBar: { width: 5, height: 22, borderRadius: 3, backgroundColor: E.gradA },
  secTitle: { fontSize: 19.5, lineHeight: 26 },
  stack: { gap: 12 },
  card: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: E.card, borderRadius: 26, borderWidth: 1, borderColor: E.border, paddingVertical: 20, paddingHorizontal: 14, minHeight: 127, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  cardOn: { borderWidth: 2, borderColor: E.gradA },
  avatar: { width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 24, lineHeight: 34 },
  cardBody: { flex: 1, gap: 8, alignItems: "flex-start" },
  name: { fontSize: 17, lineHeight: 24 },
  pills: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pill: { paddingHorizontal: 12, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  pillText: { fontSize: 13.5, lineHeight: 18 },
  schoolRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  school: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  check: { width: 26, height: 26, borderRadius: 13, backgroundColor: E.gradA, alignItems: "center", justifyContent: "center" },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: "#CFE0D9" },
  addCard: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 64, borderRadius: 26, borderWidth: 2, borderStyle: "dashed", borderColor: "#D4E5DE", backgroundColor: "#F8FBFA" },
  addText: { fontSize: 15, lineHeight: 22 },
  footer: { paddingHorizontal: 20, paddingTop: 8 },
});
