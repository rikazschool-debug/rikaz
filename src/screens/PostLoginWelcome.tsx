import { useDirIcons } from "../i18n/rtl";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeftRight, Check, ChevronLeft, GraduationCap, School, ShieldCheck, Users, type LucideIcon } from "../lib/icons";
import { Pressable } from "react-native";
import { AppText } from "../components/ui";
import { E as _E, mkE, useE, EntryScreen, GradButton, GradTile, HeroCard } from "../components/entry/EntryKit";
import { fetchFamilyChildren, type FamilyChild } from "../api/student";
import { useAuth } from "../hooks/useAuth";
import { ACCOUNT_KIND_LABEL, accountKind, contextLabel } from "../lib/contexts";
import { t as tr, getLang } from "../i18n";
import { useTheme, ThemedStatusBar, type Theme } from "../theme/ThemeProvider";
import { dk } from "../theme/dk";

const Row: React.FC<{ icon: LucideIcon; bg: string; fg: string; label: string; value: string; pill?: { text: string; bg: string; fg: string; icon?: LucideIcon }; last?: boolean }> = ({ icon: Icon, bg, fg, label, value, pill, last }) => {
  const th = useTheme(); const E = useE(); const st = use_st(th);
  return (
  <View style={[st.row, !last && st.rowLine]}>
    <View style={[st.chip, { backgroundColor: bg }]}><Icon size={24} color={fg} strokeWidth={2} /></View>
    <View style={st.rowBody}>
      <AppText color={E.text2} style={[st.rowLabel, st.rowText]}>{label}</AppText>
      <AppText weight="extrabold" color={E.ink} numberOfLines={2} style={[st.rowValue, st.rowText]}>{value}</AppText>
    </View>
    {pill ? (
      <View style={[st.pill, { backgroundColor: pill.bg }]}>
        {pill.icon ? <pill.icon size={16} color={pill.fg} /> : null}
        <AppText weight="bold" color={pill.fg} style={st.pillText}>{pill.text}</AppText>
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
  const roleName = active ? (kind === "staff" ? (active.title ?? tr(`wp10.role.${active.role}`)) : kind === "guardian" ? tr("wp10.PostLoginWelcome.1") : ACCOUNT_KIND_LABEL[kind]) : "";
  return <WelcomeView first={(fullName ?? "").trim().split(/\s+/)[0]} school={active?.schoolName || active?.orgName || "—"} roleName={roleName} guardian={kind === "guardian"} kidNames={kidNames} canSwitch={contexts.length > 1} onStart={onStart} onSwitch={onSwitch} />;
};

export const WelcomeView: React.FC<{ first: string; school: string; roleName: string; guardian: boolean; kidNames: string[]; canSwitch?: boolean; onStart: () => void; onSwitch: () => void }> = ({ first, school, roleName, guardian, kidNames, canSwitch = true, onStart, onSwitch }) => {
  const th = useTheme(); const E = useE(); const st = use_st(th);
  const insets = useSafeAreaInsets();
  const { ChevronForward } = useDirIcons();
  const showKids = guardian && kidNames.length > 0;
  return (
    <EntryScreen>
      <ThemedStatusBar />
      <ScrollView contentContainerStyle={[st.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]} showsVerticalScrollIndicator={false}>
        <HeroCard align="center">
          <View style={st.heroIn}>
            <GradTile icon={Check} size={92} radius={32} />
            <AppText color={E.text2} style={st.kicker}>{tr("wp10.PostLoginWelcome.2")}</AppText>
            <AppText weight="extrabold" color={E.ink} style={st.hello}>{first ? tr("wp10.PostLoginWelcome.3", { p0: first }) : tr("wp10.PostLoginWelcome.4")}</AppText>
            <AppText color={E.text2} style={st.wish}>{tr("wp10.PostLoginWelcome.5")}</AppText>
          </View>
        </HeroCard>
        <View style={st.panel}>
          <Row icon={School} bg={dk(th, "#E6EAFB", "bg")} fg={dk(th, "#3447C9", "fg")} label={tr("wp10.PostLoginWelcome.6")} value={school} />
          <Row icon={Users} bg={dk(th, "#EDE4FA", "bg")} fg={dk(th, "#6B2FD0", "fg")} label={tr("wp10.PostLoginWelcome.7")} value={roleName} pill={showKids ? { text: tr("wp10.PostLoginWelcome.8"), bg: dk(th, "#DFF0EA", "bg"), fg: th.isDark ? th.x.link : th.s.primary, icon: ShieldCheck } : undefined} last={!showKids} />
          {showKids ? <Row icon={GraduationCap} bg={E.amberWash} fg={dk(th, "#C2570C", "fg")} label={tr("wp10.PostLoginWelcome.9")} value={kidNames.join(getLang() === "ar" ? "، " : ", ")} pill={{ text: `${kidNames.length} ${kidNames.length === 1 ? tr("wp10.PostLoginWelcome.10") : tr("wp10.PostLoginWelcome.11")}`, bg: dk(th, "#EEF1F0", "bg"), fg: E.text2 }} last /> : null}
        </View>
        <View style={st.actions}>
          <GradButton title={tr("wp10.PostLoginWelcome.12")} icon={ChevronForward} onPress={onStart} />
          {canSwitch ? <Pressable onPress={onSwitch} accessibilityRole="button" accessibilityLabel={tr("wp10.PostLoginWelcome.13")} style={st.switchBtn}>
            <ArrowLeftRight size={22} color={E.ink} />
            <AppText weight="extrabold" color={E.ink} style={st.switchText}>{tr("wp10.PostLoginWelcome.13")}</AppText>
          </Pressable> : null}
        </View>
      </ScrollView>
    </EntryScreen>
  );
};

const mk_st = (th: Theme, E = mkE(th)) => StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 18 },
  heroIn: { alignItems: "center", gap: 6, paddingVertical: 20, paddingHorizontal: 16 },
  kicker: { fontSize: 15, lineHeight: 24, marginTop: 10 },
  hello: { fontSize: 32, lineHeight: 44 },
  wish: { fontSize: 15, lineHeight: 24 },
  panel: { backgroundColor: E.card, borderRadius: 28, borderWidth: 1, borderColor: th.isDark ? E.border : "#E6EFEA", overflow: "hidden", paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 16 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: th.isDark ? E.border : "#E3EDE8" },
  chip: { width: 56, height: 56, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1, minWidth: 0, gap: 2 },
  rowText: { alignSelf: "stretch" },
  rowLabel: { fontSize: 13.5, lineHeight: 20 },
  rowValue: { fontSize: 18, lineHeight: 26 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, height: 34, paddingHorizontal: 14, borderRadius: 17 },
  pillText: { fontSize: 14, lineHeight: 20 },
  actions: { gap: 12, marginTop: 4 },
  switchBtn: { height: 62, borderRadius: 31, backgroundColor: E.card, borderWidth: 2, borderColor: th.isDark ? E.border : "#CFE3DB", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  switchText: { fontSize: 17, lineHeight: 24 },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
