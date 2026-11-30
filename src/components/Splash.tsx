import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Check } from "../lib/icons";
import { AppText } from "./ui";
import { RikazLogo } from "./RikazLogo";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import { useT } from "../i18n";
const P = (t: Theme, l: string, d: string) => (t.isDark ? d : l);

const GREEN = "#0F5145";

/** خلفية الشاشتين: دوائر ناعمة وشريط تقدّم، كما في التصميم المعتمد. */
const Frame: React.FC<{ tr: [number, number, number]; bl: [number, number, number]; children: React.ReactNode; bar: { left: number; width: number; bottom: number }; foot: string; footBottom: number }> = ({ tr, bl, children, bar, foot, footBottom }) => {
  const th = useTheme(); const s = use_s(th);
  return (
  <View style={s.root}>
    <View pointerEvents="none" style={[s.circle, { width: tr[0], height: tr[0], right: tr[1], top: tr[2] }]} />
    <View pointerEvents="none" style={[s.circle, { width: 115, height: 115, left: -45, top: 235 }]} />
    <View pointerEvents="none" style={[s.circle, { width: bl[0], height: bl[0], left: bl[1], bottom: bl[2] }]} />
    {children}
    <View style={[s.track, { left: bar.left, width: bar.width, bottom: bar.bottom }]}><View style={s.fill} /></View>
    <AppText color={P(th, "#8A9C96", th.x.subtitle)} align="center" style={[s.foot, { bottom: footBottom }]}>{foot}</AppText>
  </View>
  );
};

/** شاشة البداية: الشعار والاسم وشريط التقدّم. */
export const SplashScreen: React.FC = () => {
  const th = useTheme(); const s = use_s(th); const tr = useT();
  return (
  <Frame tr={[300, -95, -85]} bl={[240, -85, -70]} bar={{ left: 115, width: 160, bottom: 167 }} foot={tr("splash.version")} footBottom={110}>
    <View style={[s.abs, { top: 295, alignItems: "center" }]}>
      <View style={[s.logoShadow, { borderRadius: 26 }]}><RikazLogo size={108} /></View>
      <AppText color={th.x.subtitle} weight="medium" style={{ fontSize: 16, lineHeight: 24, marginTop: 19 }}>{tr("splash.tagline")}</AppText>
    </View>
  </Frame>
  );
};

const STEPS: [string, "done" | "active" | "todo"][] = [["splash.step1", "done"], ["splash.step2", "active"], ["splash.step3", "todo"]];

/** شاشة التحميل بعد الدخول: تجهيز بيانات الحساب بخطوات واضحة. */
export const LoadingScreen: React.FC = () => {
  const th = useTheme(); const s = use_s(th); const tr = useT();
  return (
  <Frame tr={[290, -90, -90]} bl={[220, -80, -73]} bar={{ left: 95, width: 200, bottom: 151 }} foot={tr("splash.keepOpen")} footBottom={114}>
    <View style={[s.abs, { top: 209, alignItems: "center" }]}>
      <View style={[s.logoShadow, { borderRadius: 18 }]}><RikazLogo size={74} /></View>
      <AppText color={th.x.title} weight="extrabold" style={{ fontSize: 30, lineHeight: 40, marginTop: 8 }}>{tr("splash.loadingTitle")}</AppText>
      <AppText color={th.x.subtitle} style={{ fontSize: 14, lineHeight: 22, marginTop: 6 }}>{tr("splash.welcomeBack")}</AppText>
    </View>
    <View style={s.card}>
      {STEPS.map(([labelKey, st], i) => (
        
        <View key={labelKey} style={[s.row, i > 0 && s.rowBorder]}>
          <View style={[s.dot, st === "done" && s.dotDone, st === "active" && s.dotActive, st === "todo" && s.dotTodo]}>
            {st === "done" ? <Check size={13} color={th.x.link} strokeWidth={2.6} /> : st === "active" ? <ActivityIndicator size="small" color="#FFFFFF" style={{ transform: [{ scale: 0.55 }] }} /> : null}
          </View>
          <AppText weight={st === "todo" ? "medium" : "bold"} color={st === "done" ? th.x.link : st === "active" ? th.x.title : P(th, "#9AAAA5", th.s.muted)} style={{ fontSize: 14, lineHeight: 22 }}>{tr(labelKey)}</AppText>
        </View>
      ))}
    </View>
  </Frame>
  );
};

const mk_s = (t: Theme) => StyleSheet.create({
  root: { flex: 1, backgroundColor: t.s.canvas, overflow: "hidden" },
  circle: { position: "absolute", borderRadius: 999, backgroundColor: P(t, "#E1ECE8", t.s.mint) },
  abs: { position: "absolute", left: 0, right: 0 },
  logoShadow: { backgroundColor: t.s.canvas, overflow: "visible", shadowColor: GREEN, shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  track: { position: "absolute", height: 7, borderRadius: 4, backgroundColor: P(t, "#DDE9E5", t.s.well), overflow: "hidden", flexDirection: "row" },
  fill: { width: "62%", height: 7, borderRadius: 4, backgroundColor: t.s.primary },
  foot: { position: "absolute", left: 0, right: 0, fontSize: 12, lineHeight: 18 },
  card: { position: "absolute", left: 35, right: 35, top: 505, backgroundColor: t.s.surface, borderRadius: 28, paddingHorizontal: 22, paddingVertical: 20, shadowColor: GREEN, shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, height: 39 },
  rowBorder: { borderTopWidth: 1, borderTopColor: P(t, "#E6EFEB", t.x.hairlineSoft) },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  dotDone: { backgroundColor: P(t, "#E1F1EA", t.s.mintStrong) },
  dotActive: { backgroundColor: t.s.primary },
  dotTodo: { borderWidth: 1.5, borderColor: P(t, "#D5E3DD", t.s.border) },
});
const use_s = (t: Theme) => React.useMemo(() => mk_s(t), [t]);
