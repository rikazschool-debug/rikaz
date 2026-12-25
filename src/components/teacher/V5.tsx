import React from "react";
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Bell, Search, X, type LucideIcon } from "../../lib/icons";
import { AppText } from "../ui";
import { ScaledTextInput } from "../Scaled";
import { ThemedStatusBar } from "../../theme/ThemeProvider";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { pressScale } from "../../lib/motion";
import { useFontSet } from "../../theme/fontSet";
import { FONT_SCALE, TOUCH } from "../../theme/tokens";
import { TRADIUS, TSPACE, TTYPE, useTeacherTokens, type TeacherPalette, type TeacherTypeName } from "../../theme/teacher";
import { t as tr } from "../../i18n";
import { useIsRTL } from "../../i18n/rtl";

/**
 * عناصر شاشات المعلم الخمس المعتمدة: ترويسة هادئة على خلفية التطبيق، بطاقات بيضاء بزوايا 24–28،
 * آبار أيقونات نعناعية، شريحة كهرمانية للمناوبة، وأرقام غربية. كل القيم من src/theme/teacher.ts.
 */
export const v5 = (v: TeacherTypeName) => ({ weight: TTYPE[v].weight, style: { fontSize: TTYPE[v].size, lineHeight: TTYPE[v].line } });
type Tone = "mint" | "amber" | "blue" | "violet" | "danger" | "muted";
const toneMap = (p: TeacherPalette): Record<Tone, { bg: string; fg: string }> => ({
  mint: { bg: p.mint, fg: p.primary },
  amber: { bg: p.amberWash, fg: p.amberInk },
  blue: { bg: p.blueWash, fg: p.blue },
  violet: { bg: p.violetWash, fg: p.violet },
  danger: { bg: p.dangerWash, fg: p.dangerInk },
  muted: { bg: p.well, fg: p.text2 },
});

/** حاوية صفحة: خلفية التطبيق الفاتحة، تمرير، وشريط حالة داكن. */
export const Page: React.FC<{ children: React.ReactNode; refresh?: React.ReactElement; style?: StyleProp<ViewStyle> }> = ({ children, refresh, style }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  return (
    <ScrollView style={st.page} keyboardShouldPersistTaps="handled" refreshControl={refresh as never} contentContainerStyle={[st.content, style]}>
      <ThemedStatusBar />
      {children}
    </ScrollView>
  );
};

/** ترويسة الصفحة: العنوان وسطره يمينًا، وأزرار دائرية بيضاء يسارًا. */
export const Head: React.FC<{ title: string; subtitle?: string; actions?: React.ReactNode; leading?: React.ReactNode }> = ({ title, subtitle, actions, leading }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  return (
    <View style={st.head}>
      {leading}
      <View style={st.headText}>
        <AppText {...v5("h1")} color={p.ink} numberOfLines={1} accessibilityRole="header" style={st.headTitle}>{title}</AppText>
        {subtitle ? <AppText {...v5("greetSub")} color={p.text2} numberOfLines={1}>{subtitle}</AppText> : null}
      </View>
      {actions ? <View style={st.headActions}>{actions}</View> : null}
    </View>
  );
};

/** زر دائري أبيض (إشعارات، بحث، إضافة). */
export const CircleBtn: React.FC<{ icon: LucideIcon; label: string; onPress: () => void; dot?: boolean; tone?: "surface" | "primary"; size?: number }> = ({ icon: Icon, label, onPress, dot, tone = "surface", size = 46 }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  const on = tone === "primary";
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={TOUCH.hitSlop}
      style={({ pressed }) => [st.circle, { width: size, height: size, borderRadius: Math.round(size * 0.32), backgroundColor: on ? p.primary : p.surface, borderColor: on ? p.primary : p.hairline }, pressed && st.pressed]}>
      <Icon size={20} color={on ? p.onPrimary : p.primary} />
      {dot ? <View style={[st.dot, { backgroundColor: p.amber }]} /> : null}
    </Pressable>
  );
};

export const Card: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string; tone?: "surface" | "amber" | "mint" }> = ({ children, style, onPress, label, tone = "surface" }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  const bg = tone === "amber" ? p.amberWash : tone === "mint" ? p.surfaceTint : p.surface;
  if (!onPress) return <View style={[st.card, { backgroundColor: bg }, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.card, { backgroundColor: bg }, style, pressed && st.pressed]}>{children}</Pressable>
  );
};

/** بئر أيقونة مربّع نعناعي. */
export const Well: React.FC<{ icon: LucideIcon; tone?: Tone; size?: number; round?: boolean; solid?: boolean }> = ({ icon: Icon, tone = "mint", size = 46, round, solid }) => {
  const p = useTeacherTokens();
  const t = toneMap(p)[tone];
  return (
    <View style={{ width: size, height: size, borderRadius: round ? size / 2 : Math.round(size * 0.34), backgroundColor: solid ? p.primary : t.bg, alignItems: "center", justifyContent: "center" }}>
      <Icon size={Math.round(size * 0.48)} color={solid ? p.onPrimary : t.fg} />
    </View>
  );
};

export const Chip: React.FC<{ label: string; tone?: Tone; icon?: LucideIcon; dot?: boolean }> = ({ label, tone = "mint", icon: Icon, dot }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  const t = toneMap(p)[tone];
  return (
    <View style={[st.chip, { backgroundColor: t.bg }]}>
      {dot ? <View style={[st.chipDot, { backgroundColor: t.fg }]} /> : null}
      {Icon ? <Icon size={13} color={t.fg} /> : null}
      <AppText {...v5("micro")} color={t.fg} numberOfLines={1}>{label}</AppText>
    </View>
  );
};

export const Section: React.FC<{ title: string; end?: React.ReactNode }> = ({ title, end }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  return (
    <View style={st.section}>
      <AppText {...v5("h2")} color={p.ink} accessibilityRole="header" numberOfLines={1} style={st.shrink}>{title}</AppText>
      {end}
    </View>
  );
};

export const SearchBar: React.FC<{ value: string; onChange: (v: string) => void; placeholder: string; label: string }> = ({ value, onChange, placeholder, label }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  const F = useFontSet();
  const rtl = useIsRTL();
  return (
    <View style={st.search}>
      <Search size={19} color={p.muted} />
      <ScaledTextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={p.muted} accessibilityLabel={label}
        maxFontSizeMultiplier={FONT_SCALE.control} returnKeyType="search" style={[st.searchInput, { fontFamily: F.regular, color: p.ink, textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" }]} />
      {value ? (
        <Pressable onPress={() => onChange("")} accessibilityRole="button" accessibilityLabel={tr("common.clearSearch")} hitSlop={TOUCH.hitSlop}>
          <X size={16} color={p.muted} />
        </Pressable>
      ) : null}
    </View>
  );
};

/** شريط تصفية واحد: المختار قرص زمردي داخله. */
export function SegBar<T extends string>({ items, value, onChange, label }: { items: { key: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  return (
    <View style={st.seg} accessibilityRole="tablist" accessibilityLabel={label}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[st.segItem, on && { backgroundColor: p.primary }]}>
            <AppText {...v5("label")} color={on ? p.onPrimary : p.text2} align="center" numberOfLines={1}>{it.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** مجموعة صفوف في بطاقة واحدة بفواصل شعرية. */
export const RowGroup: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ children, style }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  return <View style={[st.group, style]}>{children}</View>;
};

export const Row: React.FC<{ icon?: LucideIcon; tone?: Tone; title: string; subtitle?: string; value?: string; end?: React.ReactNode; onPress?: () => void; first?: boolean; chevron?: boolean; danger?: boolean }> = ({ icon, tone = "mint", title, subtitle, value, end, onPress, first, chevron, danger }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  const body = (
    <>
      {icon ? <Well icon={icon} tone={tone} size={44} /> : null}
      <View style={st.rowText}>
        <AppText {...v5("label")} color={danger ? p.dangerInk : p.ink} numberOfLines={2}>{title}</AppText>
        {subtitle ? <AppText {...v5("caption")} color={p.text2} numberOfLines={2}>{subtitle}</AppText> : null}
      </View>
      {value ? <AppText {...v5("label")} color={p.ink} style={st.ltr} numberOfLines={2}>{value}</AppText> : null}
      {end}
      {chevron ? <ChevronMark color={p.muted} /> : null}
    </>
  );
  if (!onPress) return <View style={[st.row, !first && st.rowDiv]}>{body}</View>;
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => [st.row, !first && st.rowDiv, pressed && st.pressed]}>{body}</Pressable>;
};

const ChevronMark: React.FC<{ color: string }> = ({ color }) => {
  const rtl = useIsRTL();
  return <AppText color={color} style={{ fontSize: 18 }}>{rtl ? "‹" : "›"}</AppText>;
};

/** زر بإطار للأسفل (المحادثات المؤرشفة). */
export const OutlineBtn: React.FC<{ label: string; icon?: LucideIcon; onPress: () => void }> = ({ label, icon: Icon, onPress }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.outline, { borderColor: p.border }, pressed && st.pressed]}>
      {Icon ? <Icon size={18} color={p.text2} /> : null}
      <AppText {...v5("label")} color={p.text2}>{label}</AppText>
    </Pressable>
  );
};

/** زر نعناعي عريض داخل بطاقة (فتح البوابة، تواصل معنا). */
export const SoftBtn: React.FC<{ label: string; icon?: LucideIcon; onPress: () => void }> = ({ label, icon: Icon, onPress }) => {
  const p = useTeacherTokens();
  const st = React.useMemo(() => mk(p), [p]);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.soft, { backgroundColor: p.mint }, pressed && st.pressed]}>
      {Icon ? <Icon size={17} color={p.primary} /> : null}
      <AppText {...v5("label")} color={p.primary}>{label}</AppText>
    </Pressable>
  );
};

export const mk = (p: TeacherPalette) => StyleSheet.create({
  page: { flex: 1, backgroundColor: p.canvas },
  content: { paddingHorizontal: TSPACE.lg, paddingTop: TSPACE.md, paddingBottom: TSPACE.xxxl + TSPACE.xxl, gap: TSPACE.md },
  shrink: { flexShrink: 1 },
  head: { flexDirection: "row", alignItems: "center", gap: TSPACE.sm, paddingTop: TSPACE.xs, paddingBottom: TSPACE.xs, minHeight: 56 },
  headText: { flex: 1, minWidth: 0, alignItems: "flex-start", gap: 1 },
  headTitle: { fontSize: 24, lineHeight: 34 },
  headActions: { flexDirection: "row", alignItems: "center", gap: TSPACE.sm },
  circle: { alignItems: "center", justifyContent: "center", borderWidth: 1 },
  dot: { position: "absolute", top: 9, start: 9, width: 9, height: 9, borderRadius: 5 },
  pressed: { opacity: 0.86 },
  card: { borderRadius: TRADIUS.hero, borderWidth: 1, borderColor: p.hairline, padding: TSPACE.lg, gap: TSPACE.md },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: TRADIUS.chip, paddingHorizontal: TSPACE.sm, paddingVertical: 3, alignSelf: "flex-start", maxWidth: "100%" },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  section: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: TSPACE.sm, marginTop: TSPACE.xs },
  search: { flexDirection: "row", alignItems: "center", gap: TSPACE.sm, backgroundColor: p.surface, borderRadius: TRADIUS.control, borderWidth: 1, borderColor: p.hairline, paddingHorizontal: TSPACE.md, minHeight: 50 },
  searchInput: { flex: 1, minWidth: 0, fontSize: TTYPE.body.size, paddingVertical: 10 },
  seg: { flexDirection: "row", alignItems: "center", backgroundColor: p.surface, borderRadius: TRADIUS.control, borderWidth: 1, borderColor: p.hairline, padding: 4, gap: 2 },
  segItem: { flex: 1, minWidth: 0, minHeight: 40, borderRadius: TRADIUS.control - 4, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  group: { backgroundColor: p.surface, borderRadius: TRADIUS.hero, borderWidth: 1, borderColor: p.hairline, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, paddingHorizontal: TSPACE.md, paddingVertical: TSPACE.md, minHeight: 64 },
  rowDiv: { borderTopWidth: 1, borderTopColor: p.hairline },
  rowText: { flex: 1, minWidth: 0, gap: 1 },
  ltr: { writingDirection: "ltr" },
  outline: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: TSPACE.sm, minHeight: 50, borderRadius: TRADIUS.control, borderWidth: 1.5, backgroundColor: p.surface },
  soft: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: TSPACE.sm, minHeight: 48, borderRadius: TRADIUS.control },
});
