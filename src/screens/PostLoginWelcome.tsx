import React, { useEffect, useState, useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeftRight, Check, ChevronLeft, GraduationCap, School, ShieldCheck, Users, type LucideIcon } from "../lib/icons";
import { Pressable } from "react-native";
import { AppText } from "../components/ui";
import { useTheme } from "../theme/ThemeProvider";
import { tintPair } from "../theme/palettes";
import { E as _E, mkE, useE, EntryScreen, GradButton, GradTile, HeroCard } from "../components/entry/EntryKit";
import { fetchFamilyChildren, type FamilyChild } from "../api/student";
import { useAuth } from "../hooks/useAuth";
import { ACCOUNT_KIND_LABEL, accountKind, contextLabel } from "../lib/contexts";

const Row: React.FC<{ icon: LucideIcon; bg: string; fg: string; label: string; value: string; pill?: { text: string; bg: string; fg: string; icon?: LucideIcon }; last?: boolean }> = ({ icon: Icon, bg, fg, label, value, pill, last }) => {
  const th = useTheme(); const E = useE(); const st = useMemo(() => mk_st(mkE(th)), [th]);
  const ct = tintPair(th.isDark, bg, fg); const pt = pill ? tintPair(th.isDark, pill.bg, pill.fg) : null;
  return (
  <View style={[st.row, !last && st.rowLine]}>
    <View style={[st.chip, { backgroundColor: ct.bg }]}><Icon size={24} color={ct.fg} strokeWidth={2} /></View>
    <View style={st.rowBody}>
      <AppText color={E.text2} style={[st.rowLabel, st.rowText]}>{label}</AppText>
      <AppText weight="extrabold" color={E.ink} numberOfLines={2} style={[st.rowValue, st.rowText]}>{value}</AppText>
    </View>
    {pill ? (
      <View style={[st.pill, { backgroundColor: pt!.bg }]}>
        {pill.icon ? <pill.icon size={16} color={pt!.fg} /> : null}
        <AppText weight="bold" color={pt!.fg} style={st.pillText}>{pill.text}</AppText>
      </View>
    ) : null}
  </View>

  );
};

/** شاشة الترحيب بعد تسجيل الدخول: ملخص الحساب النشط، ثم البدء أو تبديل الحساب. */
export const PostLoginWelcome: React.FC<{ onStart: () => void; onSwitch: () => void }> = ({ onStart, onSwitch }) => {
  const { fullName, active, contexts } = useAuth();
  const [kids, setKids] = useState<FamilyChild[] | null>(null);
  const kind = active ? accountKind(active.role) : "staff";
  useEffect(() => {
    if (kind !== "guardian") return;
    let alive = true;
    fetchFamilyChildren().then((r) => alive && setKids(r)).catch(() => undefined);
    return () => { alive = false; };
  }, [kind]);
  const kidNames = (kids ?? []).filter((c) => c.verified && c.student && (!active?.schoolId || c.school_id === active.schoolId)).map((c) => (c.student as string).trim().split(/\s+/)[0]);
  const roleName = active ? (kind === "staff" ? contextLabel(active) : kind === "guardian" ? "ولي أمر" : ACCOUNT_KIND_LABEL[kind]) : "";
  return <WelcomeView first={(fullName ?? "").trim().split(/\s+/)[0]} school={active?.schoolName || active?.orgName || "—"} roleName={roleName} guardian={kind === "guardian"} kidNames={kidNames} canSwitch={contexts.length > 1} onStart={onStart} onSwitch={onSwitch} />;
};

export const WelcomeView: React.FC<{ first: string; school: string; roleName: string; guardian: boolean; kidNames: string[]; canSwitch?: boolean; onStart: () => void; onSwitch: () => void }> = ({ first, school, roleName, guardian, kidNames, canSwitch = true, onStart, onSwitch }) => {
  const th = useTheme(); const E = useE(); const st = useMemo(() => mk_st(mkE(th)), [th]);
  const insets = useSafeAreaInsets();
  const showKids = guardian && kidNames.length > 0;
  return (
    <EntryScreen>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={[st.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]} showsVerticalScrollIndicator={false}>
        <HeroCard align="center">
          <View style={st.heroIn}>
            <GradTile icon={Check} size={92} radius={32} />
            <AppText color={E.text2} style={st.kicker}>تم تسجيل الدخول بنجاح</AppText>
            <AppText weight="extrabold" color={E.ink} style={st.hello}>{first ? `أهلاً بك، ${first}` : "أهلاً بك"}</AppText>
            <AppText color={E.text2} style={st.wish}>نتمنى لك يوماً دراسياً موفقاً</AppText>
          </View>
        </HeroCard>
        <View style={st.panel}>
          <Row icon={School} bg="#E6EAFB" fg="#3447C9" label="المدرسة" value={school} />
          <Row icon={Users} bg="#EDE4FA" fg="#6B2FD0" label="الدور" value={roleName} pill={showKids ? { text: "موثّق", bg: "#DFF0EA", fg: "#0F5145", icon: ShieldCheck } : undefined} last={!showKids} />
          {showKids ? <Row icon={GraduationCap} bg="#FFEBD3" fg="#C2570C" label="الأبناء" value={kidNames.join("، ")} pill={{ text: `${kidNames.length} ${kidNames.length === 1 ? "طالب" : "طلاب"}`, bg: "#EEF1F0", fg: E.text2 }} last /> : null}
        </View>
        <View style={st.actions}>
          <GradButton title="ابدأ الآن" icon={ChevronLeft} onPress={onStart} />
          {canSwitch ? <Pressable onPress={onSwitch} accessibilityRole="button" accessibilityLabel="تبديل الحساب" style={st.switchBtn}>
            <ArrowLeftRight size={22} color={E.ink} />
            <AppText weight="extrabold" color={E.ink} style={st.switchText}>تبديل الحساب</AppText>
          </Pressable> : null}
        </View>
      </ScrollView>
    </EntryScreen>
  );
};

const mk_st = (E: ReturnType<typeof mkE>) => StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 18 },
  heroIn: { alignItems: "center", gap: 6, paddingVertical: 20, paddingHorizontal: 16 },
  kicker: { fontSize: 15, lineHeight: 24, marginTop: 10 },
  hello: { fontSize: 32, lineHeight: 44 },
  wish: { fontSize: 15, lineHeight: 24 },
  panel: { backgroundColor: E.card, borderRadius: 28, borderWidth: 1, borderColor: E.border, overflow: "hidden", paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 16 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: E.border },
  chip: { width: 56, height: 56, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1, minWidth: 0, gap: 2 },
  rowText: { alignSelf: "stretch" },
  rowLabel: { fontSize: 13.5, lineHeight: 20 },
  rowValue: { fontSize: 18, lineHeight: 26 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, height: 34, paddingHorizontal: 14, borderRadius: 17 },
  pillText: { fontSize: 14, lineHeight: 20 },
  actions: { gap: 12, marginTop: 4 },
  switchBtn: { height: 62, borderRadius: 31, backgroundColor: E.card, borderWidth: 2, borderColor: E.border, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  switchText: { fontSize: 17, lineHeight: 24 },
});
