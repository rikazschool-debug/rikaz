import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, type LucideIcon } from "../../lib/icons";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { tintPair } from "../../theme/palettes";
import { t as tg, useT } from "../../i18n";
import { ChevronPrev } from "../../i18n/rtl";
const P = (t: Theme, l: string, d: string) => (t.isDark ? d : l);
import { AppText } from "../ui";
import { SubChromeContext } from "../student/SKit";
import { SPACING, TOUCH } from "../../theme/tokens";

/** لوحة ألوان شاشات ولي الأمر الفرعية كما في التصاميم المعتمدة (53-56). */
export const G = {
  primary: "#0F5145",
  canvas: "#F3F9F6",
  ink: "#0F2A25",
  muted: "#6B7F79",
  faint: "#9AAAA5",
  hairline: "#E4EFEA",
  mintWell: "#DFF0E8",
  bar: "#1FA67A",
} as const;

/** G بألوان تتبع الثيم. link للنص والأيقونات الخضراء، primary للتعبئة. الفاتح مطابق لـ G. */
export const useG = () => {
  const t = useTheme();
  return React.useMemo(() => ({ primary: t.s.primary, link: t.isDark ? t.x.link : G.primary, canvas: t.s.canvas, ink: t.x.title, muted: t.x.subtitle, faint: P(t, G.faint, t.s.muted), hairline: P(t, G.hairline, t.s.hairline), mintWell: P(t, G.mintWell, t.s.mintStrong), bar: t.isDark ? t.x.link : G.bar, surface: t.s.surface }), [t]);
};

export type GTone = { bg: string; fg: string };
export const GTONE: Record<"amber" | "mint" | "danger" | "blue" | "teal" | "violet" | "rose", GTone> = {
  amber: { bg: "#FDEBD3", fg: "#C46A0A" },
  mint: { bg: "#DDF3E8", fg: "#17855E" },
  danger: { bg: "#FBE4E2", fg: "#C93B33" },
  blue: { bg: "#E3ECFF", fg: "#2F5BD3" },
  teal: { bg: "#DFF0E8", fg: "#0F5145" },
  violet: { bg: "#EFE6FD", fg: "#7A4FD0" },
  rose: { bg: "#FCE3E3", fg: "#C2413B" },
};

/** رأس صفحات ولي الأمر كما في التصميم: زر رجوع دائري نعناعي يمينًا، العنوان وسطره، وجرس أبيض يسارًا. */
export const GHeader: React.FC<{ title: string; subtitle?: string; onBack: () => void }> = ({ title, subtitle, onBack }) => {
  const insets = useSafeAreaInsets(); const g = useG(); const st = use_st(useTheme()); const tr = useT();
  const { unread, onBell } = React.useContext(SubChromeContext);
  return (
    <View style={[st.top, { paddingTop: insets.top + SPACING.sm }]}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr("common.back")} hitSlop={TOUCH.hitSlop}
        style={({ pressed }) => [st.back, pressed && { opacity: 0.85 }]}>
        <ChevronPrev size={24} color={g.link} />
      </Pressable>
      <View style={st.titles}>
        <AppText weight="extrabold" color={g.ink} numberOfLines={1} accessibilityRole="header" style={st.title}>{title}</AppText>
        {subtitle ? <AppText color={g.muted} numberOfLines={1} style={st.sub}>{subtitle}</AppText> : null}
      </View>
      <Pressable onPress={onBell} accessibilityRole="button" accessibilityLabel={unread ? tr("common.notificationsUnread") : tr("common.notifications")} hitSlop={TOUCH.hitSlop}
        style={({ pressed }) => [st.bell, pressed && { opacity: 0.9 }]}>
        <Bell size={22} color={g.link} />
        {unread ? <View style={st.dot} /> : null}
      </Pressable>
    </View>
  );
};

/** عنوان قسم: شريط زمردي فاتح + عنوان غامق. */
export const GSection: React.FC<{ title: string }> = ({ title }) => {
  const g = useG(); const st = use_st(useTheme());
  return (
  <View style={st.section}>
    <View style={st.sectionBar} />
    <AppText weight="extrabold" color={g.ink} accessibilityRole="header" style={st.sectionTitle}>{title}</AppText>
  </View>
  );
};

/** زر أخضر كبير بأسفل الشاشة كما في التصميم. */
export const GCta: React.FC<{ title: string; icon: LucideIcon; onPress: () => void; loading?: boolean; disabled?: boolean }> = ({ title, icon: Icon, onPress, loading, disabled }) => {
  const insets = useSafeAreaInsets(); const st = use_st(useTheme()); const tr = useT();
  return (
    <View style={[st.ctaWrap, { paddingBottom: insets.bottom + 12 }]}>
      <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled, busy: !!loading }}
        style={({ pressed }) => [st.cta, (pressed || loading) && { backgroundColor: "#0B4036" }, disabled && { opacity: 0.6 }]}>
        <Icon size={20} color="#FFFFFF" />
        <AppText weight="extrabold" color="#FFFFFF" style={st.ctaText}>{loading ? tr("common.sending") : title}</AppText>
      </Pressable>
    </View>
  );
};

/** شرائح اختيار الابن: المختارة زمردية داكنة بأفاتار، وغير المختارة بيضاء. */
export const GKids: React.FC<{ kids: { id: string; name: string }[]; value: string; onChange: (id: string) => void }> = ({ kids, value, onChange }) => {
  const g = useG(); const st = use_st(useTheme());
  return (
  <View style={st.kids}>
    {kids.map((k) => {
      const on = k.id === value;
      const first = k.name.trim().split(/\s+/)[0] ?? k.name;
      return (
        <Pressable key={k.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(k.id)}
          style={[st.kid, on ? st.kidOn : st.kidOff]}>
          <View style={[st.kidAv, on ? st.kidAvOn : st.kidAvOff]}>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : g.link} style={st.kidAvT}>{first.slice(0, 1)}</AppText>
          </View>
          <AppText weight="extrabold" color={on ? "#FFFFFF" : g.ink} style={st.kidT}>{first}</AppText>
        </Pressable>
      );
    })}
  </View>
  );
};

/** شارة حالة صغيرة بألوان التصميم. */
export const GPill: React.FC<{ label: string; tone: GTone }> = ({ label, tone: tone0 }) => {
  const th = useTheme(); const st = use_st(th); const tone = tintPair(th.isDark, tone0.bg, tone0.fg);
  return (
  <View style={[st.pill, { backgroundColor: tone.bg }]}>
    <AppText weight="bold" color={tone.fg} style={st.pillT}>{label}</AppText>
  </View>
  );
};

/** بئر أيقونة ملوّن. */
export const GWell: React.FC<{ icon: LucideIcon; tone: GTone; size?: number; round?: boolean }> = ({ icon: Icon, tone: tone0, size = 52, round }) => {
  const tone = tintPair(useTheme().isDark, tone0.bg, tone0.fg);
  return (
  <View style={{ width: size, height: size, borderRadius: round ? size / 2 : size * 0.32, backgroundColor: tone.bg, alignItems: "center", justifyContent: "center" }}>
    <Icon size={Math.round(size * 0.44)} color={tone.fg} />
  </View>
  );
};

/** أفاتار دائري بحرف. */
export const GAvatar: React.FC<{ letter: string; tone: GTone; size?: number }> = ({ letter, tone: tone0, size = 56 }) => {
  const tone = tintPair(useTheme().isDark, tone0.bg, tone0.fg);
  return (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tone.bg, alignItems: "center", justifyContent: "center" }}>
    <AppText weight="extrabold" color={tone.fg} style={{ fontSize: size * 0.38 }}>{letter}</AppText>
  </View>
  );
};

const mk_st = (t: Theme) => StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 12 },
  back: { width: 52, height: 52, borderRadius: 26, backgroundColor: P(t, G.mintWell, t.s.mintStrong), alignItems: "center", justifyContent: "center" },
  titles: { flex: 1, alignItems: "flex-start", gap: 1 },
  title: { fontSize: 20, lineHeight: 28 },
  sub: { fontSize: 12.5, lineHeight: 18 },
  bell: { width: 52, height: 52, borderRadius: 18, backgroundColor: t.s.surface, alignItems: "center", justifyContent: "center", shadowColor: "#0F5145", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  dot: { position: "absolute", top: 13, end: 15, width: 9, height: 9, borderRadius: 5, backgroundColor: "#E5483E", borderWidth: 1.5, borderColor: t.s.surface },
  section: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 4 },
  sectionBar: { width: 4, height: 24, borderRadius: 2, backgroundColor: t.isDark ? t.x.link : G.bar },
  sectionTitle: { fontSize: 20, lineHeight: 28 },
  ctaWrap: { paddingHorizontal: 16, paddingTop: 10, backgroundColor: "transparent" },
  cta: { minHeight: 62, borderRadius: 31, backgroundColor: t.s.primary, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, shadowColor: "#0F5145", shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  ctaText: { fontSize: 16, lineHeight: 22 },
  kids: { flexDirection: "row", gap: 10 },
  kid: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12, minHeight: 52 },
  kidOn: { backgroundColor: t.s.primary },
  kidOff: { backgroundColor: t.s.surface, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  kidAv: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  kidAvOn: { backgroundColor: "rgba(255,255,255,0.22)" },
  kidAvOff: { backgroundColor: P(t, G.mintWell, t.s.mintStrong) },
  kidAvT: { fontSize: 15 },
  kidT: { fontSize: 14 },
  pill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, alignSelf: "flex-start" },
  pillT: { fontSize: 11.5, lineHeight: 16 },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
