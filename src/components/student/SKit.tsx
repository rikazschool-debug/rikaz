import { ScaledTextInput } from "../Scaled";
import React from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { Bell, ChevronRight, GraduationCap, Search, UserRound, X, type LucideIcon } from "../../lib/icons";
import { AppText } from "../ui";
import { AvatarIcon } from "../Avatar";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { pressScale } from "../../lib/motion";
import { useFontSet } from "../../theme/fontSet";
import { R, S, SHADOW } from "../../theme/student";
import { FONT_SCALE, SPACING, TOUCH } from "../../theme/tokens";
import { t } from "../../i18n";
import { useIsRTL } from "../../i18n/rtl";

/** حاوية تمرير صفحات الطالب الرئيسية (الشريط العلوي يعالج المنطقة الآمنة). */
export const SScreen: React.FC<{ children: React.ReactNode; topInset?: boolean; refresh?: React.ReactElement }> = ({ children, topInset, refresh }) => {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={s.screen} keyboardShouldPersistTaps="handled" refreshControl={refresh as never}
      contentContainerStyle={[s.content, { paddingTop: (topInset ? insets.top : 0) + 10, paddingBottom: SPACING.xxxl + SPACING.lg }]}>
      <StatusBar style="dark" />
      {children}
    </ScrollView>
  );
};

/** الشريط العلوي الثابت: دائرة الحساب يمينًا، العنوان وسطره الفرعي، وزر الإشعارات يسارًا (نقطة حمراء عند وجود غير مقروء). */
export const STopBar: React.FC<{ title: string; subtitle?: string; unread?: boolean; action?: React.ReactNode; onBell: () => void; onAccount: () => void; accountActive?: boolean; hideAvatar?: boolean }> = ({ title, subtitle, unread, action, onBell, onAccount, accountActive, hideAvatar }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.topbar, { paddingTop: insets.top + 14 }]}>
      {hideAvatar ? null : <Pressable onPress={onAccount} accessibilityRole="button" accessibilityLabel={t("tabs.account")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
        <LinearGradient colors={["#176B5D", "#0F5145"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.me, accountActive && s.meOn]}>
          <AvatarIcon size={44} icon={UserRound} iconSize={22} color={S.onPrimary} />
        </LinearGradient>
      </Pressable>}
      <View style={s.topTitles}>
        <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} accessibilityRole="header" style={s.topTitle} adjustsFontSizeToFit minimumFontScale={0.7}>{title}</AppText>
        {subtitle ? <AppText color="#6B7F79" numberOfLines={1} style={s.topSub}>{subtitle}</AppText> : null}
      </View>
      {action ?? (
      <Pressable onPress={onBell} accessibilityRole="button" accessibilityLabel={unread ? t("common.notificationsUnread") : t("common.notifications")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.bell, pressed && s.pressed]}>
        <Bell size={22} color="#0F5145" />
        {unread ? <View style={s.bellDot} /> : null}
      </Pressable>
      )}
    </View>
  );
};

/** عنوان الصفحة: سطر تعريفي بنقطة/خط كهرماني ثم عنوان كبير، وزر دائري اختياري. */
export const SHeader: React.FC<{ eyebrow?: string; title?: string; action?: React.ReactNode; card?: boolean }> = ({ eyebrow, title, action, card }) => {
  const { unread, onBell } = React.useContext(SubChromeContext);
  if (card) return (
    <View style={s.headerCard}>
      {action}
      <View style={s.flex}>
        {title ? <AppText weight="extrabold" color={S.ink} style={s.titleCard} accessibilityRole="header">{title}</AppText> : null}
        {eyebrow ? <AppText variant="caption" color={S.text2}>{eyebrow}</AppText> : null}
      </View>
      {onBell ? (
        <Pressable onPress={onBell} accessibilityRole="button" accessibilityLabel={unread ? t("common.notificationsUnread") : t("common.notifications")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.bell, s.bellFlat, pressed && s.pressed]}>
          <Bell size={22} color="#0F5145" />
          {unread ? <View style={s.bellDot} /> : null}
        </Pressable>
      ) : null}
    </View>
  );
  return (
    <View style={s.header}>
      <View style={s.flex}>
        {eyebrow ? (
          <View style={s.eyebrow}>
            <View style={s.eyebrowMark} />
            <AppText variant="caption" color={S.text2}>{eyebrow}</AppText>
          </View>
        ) : null}
        {title ? <AppText weight="bold" color={S.ink} style={s.title} accessibilityRole="header">{title}</AppText> : null}
      </View>
      {action}
    </View>
  );
};

export const SCircleButton: React.FC<{ icon: LucideIcon; label: string; onPress: () => void; size?: number }> = ({ icon: Icon, label, onPress, size = 52 }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={TOUCH.hitSlop}
    style={({ pressed }) => [s.circle, { width: size, height: size, borderRadius: size / 2 }, pressed && s.pressed]}>
    <Icon size={22} color={S.primary} />
  </Pressable>
);

/** عنوان قسم: شريط زمردي صغير + عنوان، ومحتوى اختياري في الطرف الآخر. */
export const SSection: React.FC<{ title: string; icon?: LucideIcon; end?: React.ReactNode }> = ({ title, icon: Icon, end }) => (
  <View style={s.section}>
    <View style={s.sectionStart}>
      {Icon ? <Icon size={20} color={S.primary} /> : <View style={s.sectionBar} />}
      <AppText variant="headline" weight="bold" color={S.ink} accessibilityRole="header">{title}</AppText>
    </View>
    {end}
  </View>
);

type Tone = "mint" | "amber" | "muted" | "danger" | "primary" | "blue" | "violet";
const TONE: Record<Tone, { bg: string; fg: string }> = {
  mint: { bg: S.mint, fg: S.primary },
  amber: { bg: S.amberWash, fg: S.amberText },
  muted: { bg: S.well, fg: S.text2 },
  danger: { bg: S.dangerWash, fg: S.danger },
  primary: { bg: S.primary, fg: S.onPrimary },
  blue: { bg: S.blueWash, fg: S.blue },
  violet: { bg: "#F1EAFE", fg: "#6D3FD1" },
};
export const SBadge: React.FC<{ label: string; tone?: Tone; icon?: LucideIcon }> = ({ label, tone = "mint", icon: Icon }) => {
  const t = TONE[tone];
  return (
    <View style={[s.badge, { backgroundColor: t.bg }]}>
      {Icon ? <Icon size={12} color={t.fg} /> : null}
      <AppText variant="micro" weight="semibold" color={t.fg} numberOfLines={1}>{label}</AppText>
    </View>
  );
};

/** بئر أيقونة بلون هادئ. */
export const SWell: React.FC<{ icon: LucideIcon; tone?: Tone; size?: number; round?: boolean }> = ({ icon: Icon, tone = "mint", size: size0 = 48, round }) => {
  const size = Math.max(36, Math.round(size0 * 0.8));
  const t = TONE[tone === "primary" ? "mint" : tone];
  return (
    <View style={[s.well, { width: size, height: size, borderRadius: round ? size / 2 : size * 0.3, backgroundColor: t.bg }]}>
      <Icon size={Math.round(size * 0.55)} color={t.fg} />
    </View>
  );
};

export const SCard: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string; link?: boolean; hint?: string }> = ({ children, style, onPress, label, link, hint }) => {
  const reduced = useReducedMotion();
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole={link ? "link" : "button"} accessibilityLabel={label} accessibilityHint={hint}
      style={({ pressed }) => [s.card, style, pressed && s.cardPressed, { transform: [{ scale: pressScale(pressed, reduced) }] }]}>
      {children}
    </Pressable>
  );
};

/** تبويبات كبسولية داخل حاوية رمادية فاتحة. */
export function SPillTabs<T extends string>({ items, value, onChange, label }: { items: { key: T; label: string; dot?: boolean }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <View style={s.pills} accessibilityRole="tablist" accessibilityLabel={label}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.pill, on && s.pillOn]}>
            {on && it.dot ? <View style={s.pillDot} /> : null}
            <AppText variant="label" weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : "#5B6F69"} align="center" numberOfLines={1}>{it.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** شرائح أفقية: المختارة زمردية، وعدّاد كهرماني اختياري. */
export function SChips<T extends string>({ items, value, onChange, label, lg }: { items: { key: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; label: string; lg?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} accessibilityRole="tablist" accessibilityLabel={label}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.chip, lg && s.chipLg, on && s.chipOn]}>
            {it.count ? (
              <View style={s.chipCount}><AppText variant="micro" weight="bold" color="#FFFFFF">{String(it.count)}</AppText></View>
            ) : null}
            <AppText variant="label" weight={on ? "bold" : "medium"} color={on ? S.primary : "#6B7F79"} numberOfLines={1}>{it.label}</AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** شريط بحث دائري؛ الأيقونة يمينًا وزر المسح يسارًا. */
export const SSearch: React.FC<{ value: string; onChange: (v: string) => void; placeholder: string; label: string }> = ({ value, onChange, placeholder, label }) => {
  const F = useFontSet();
  const rtl = useIsRTL();
  return (
    <View style={s.search}>
      <Search size={20} color={S.text2} />
      <ScaledTextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={S.muted} accessibilityLabel={label}
        maxFontSizeMultiplier={FONT_SCALE.control} returnKeyType="search" style={[s.searchInput, { fontFamily: F.regular, textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" }]} />
      {value ? (
        <Pressable onPress={() => onChange("")} accessibilityRole="button" accessibilityLabel={t("common.clearSearch")} hitSlop={TOUCH.hitSlop}>
          <X size={18} color={S.muted} />
        </Pressable>
      ) : null}
    </View>
  );
};

/** تنبيهات الشريط العلوي للصفحات الفرعية (غير مقروء + فتح الإشعارات). */
export const SubChromeContext = React.createContext<{ unread?: boolean; onBell?: () => void }>({});

/** رأس الصفحات الفرعية للطالب: زر رجوع أبيض يمينًا، العنوان وسطره، وجرس الإشعارات يسارًا. */
export const SSubBar: React.FC<{ title: string; subtitle?: string; onBack: () => void; end?: React.ReactNode; extraTop?: number; extraX?: number; card?: boolean }> = ({ title, subtitle, onBack, end, extraTop = 0, extraX = 0, card }) => {
  const insets = useSafeAreaInsets();
  const { unread, onBell } = React.useContext(SubChromeContext);
  return (
    <View style={[s.topbar, card && s.topbarCard, { paddingTop: insets.top + SPACING.sm + extraTop, paddingHorizontal: 16 + extraX }]}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t("common.back")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.bell, pressed && s.pressed]}>
        <ChevronRight size={24} color="#0F2A25" />
      </Pressable>
      <View style={s.topTitles}>
        <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} accessibilityRole="header" style={[s.subBarTitle, card && s.topTitleCard]}>{title}</AppText>
        {subtitle ? <AppText color="#6B7F79" numberOfLines={1} style={s.topSub}>{subtitle}</AppText> : null}
      </View>
      {end ? end : onBell ? (
        <Pressable onPress={onBell} accessibilityRole="button" accessibilityLabel={unread ? t("common.notificationsUnread") : t("common.notifications")} hitSlop={TOUCH.hitSlop} style={({ pressed }) => [s.bell, pressed && s.pressed]}>
          <Bell size={22} color="#0F5145" />
          {unread ? <View style={s.bellDot} /> : null}
        </Pressable>
      ) : null}
    </View>
  );
};

/** صفحة فرعية بالرأس المعتمد (رجوع، عنوان، جرس) وجسم قابل للتمرير. */
export const SSubPage: React.FC<{ title: string; subtitle?: string; onBack: () => void; children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; card?: boolean }> = ({ title, subtitle, onBack, children, refreshing, onRefresh, card }) => (
  <View style={s.flex}>
    <SSubBar card={card} title={title} subtitle={subtitle} onBack={onBack} />
    <ScrollView style={s.flex} keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={S.primary} /> : undefined}
      contentContainerStyle={[s.content, { paddingTop: SPACING.md, paddingBottom: SPACING.xxxl + SPACING.lg, gap: 16 }]}>
      {children}
    </ScrollView>
  </View>
);

export const sStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  flex: { flex: 1 },
  grid2: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.md },
});

const s = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: S.canvas },
  content: { paddingHorizontal: SPACING.lg, gap: SPACING.xl, width: "100%", maxWidth: 600, alignSelf: "center" },
  topbar: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingBottom: 10, backgroundColor: "transparent" },
  topbarCard: { marginHorizontal: 16, marginTop: 6, marginBottom: 6, paddingHorizontal: 12, paddingBottom: 0, backgroundColor: "#FFFFFF", borderRadius: 24, paddingVertical: 8, shadowColor: "#0F5145", shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  topStart: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, flexShrink: 1 },
  topEnd: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  capWell: { width: 40, height: 40, borderRadius: 20, backgroundColor: S.mint, alignItems: "center", justifyContent: "center" },
  bell: { width: 44, height: 44, borderRadius: 16, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#0F5145", shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  bellDot: { position: "absolute", top: 12, end: 14, width: 9, height: 9, borderRadius: 5, backgroundColor: "#E5483E", borderWidth: 1.5, borderColor: "#FFFFFF" },
  topTitles: { flex: 1, alignItems: "flex-start" },
  topTitle: { fontSize: 26, lineHeight: 36 },
  subBarTitle: { fontSize: 20, lineHeight: 28 },
  topTitleCard: { fontSize: 17, lineHeight: 24 },
  topSub: { fontSize: 12.5, lineHeight: 18 },
  me: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  meOn: { borderWidth: 3, borderColor: "#BFE3D8" },
  pressed: { backgroundColor: S.well },
  header: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  headerCard: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: "#FFFFFF", borderRadius: 24, paddingHorizontal: 12, paddingVertical: 10, shadowColor: "#0F5145", shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  titleCard: { fontSize: 17, lineHeight: 24 },
  bellFlat: { backgroundColor: "transparent", shadowOpacity: 0, elevation: 0, width: 44, height: 44 },
  eyebrow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  eyebrowMark: { width: 18, height: 4, borderRadius: 2, backgroundColor: S.amber },
  title: { fontSize: 24, lineHeight: 36 },
  circle: { backgroundColor: S.surface, borderWidth: 1, borderColor: S.border, alignItems: "center", justifyContent: "center", ...SHADOW.l1 },
  section: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.md },
  sectionStart: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, flexShrink: 1 },
  sectionBar: { width: 6, height: 22, borderRadius: 3, backgroundColor: S.primary },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: R.chip, paddingHorizontal: SPACING.sm + 2, paddingVertical: 2, alignSelf: "flex-start" },
  well: { alignItems: "center", justifyContent: "center" },
  card: { backgroundColor: S.surface, borderRadius: R.tile + 4, borderWidth: 1, borderColor: S.hairline, padding: SPACING.lg, ...SHADOW.l1 },
  cardPressed: { backgroundColor: S.mint, borderColor: S.mintStrong },
  pills: { flexDirection: "row", backgroundColor: "#FFFFFF", borderRadius: R.chip, padding: 6, gap: 4, shadowColor: "#0F5145", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  pill: { flex: 1, minHeight: 48, borderRadius: R.chip, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6, paddingHorizontal: SPACING.xs },
  pillOn: { backgroundColor: "#0F5145" },
  pillDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: S.primary },
  chips: { gap: SPACING.sm, paddingVertical: 2 },
  chip: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: SPACING.sm, borderWidth: 1.5, borderColor: "transparent", backgroundColor: S.surface, borderRadius: 19, paddingHorizontal: SPACING.lg, ...SHADOW.l1 },
  chipLg: { minHeight: 44, borderRadius: 22 },
  chipOn: { backgroundColor: S.surface, borderColor: S.primary },
  chipCount: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: S.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  search: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 52, borderRadius: R.chip, borderWidth: 1, borderColor: S.border, backgroundColor: S.surface, paddingHorizontal: SPACING.lg, ...SHADOW.l1 },
  searchInput: { flex: 1, fontSize: 15, color: S.ink, textAlign: "right", writingDirection: "rtl", paddingVertical: SPACING.sm },
});
