import { ScaledTextInput } from "../Scaled";
import React, { forwardRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { LucideIcon } from "../../lib/icons";
import { AppText } from "../ui";
import { useFontSet } from "../../theme/fontSet";
import { useStartAlign } from "../../i18n/rtl";
import { t as tg } from "../../i18n";

/** مفاتيح الهوية البصرية لشاشات الدخول (من التصاميم المعتمدة). */
export const E = {
  canvas: "#F3F9F6",
  ink: "#0F2A25",
  text2: "#6B7F79",
  muted: "#8A9A94",
  primary: "#0F5145",
  gradA: "#176B5D",
  gradB: "#0F5145",
  track: "#E6EFEA",
  border: "#DCE8E2",
  card: "#FFFFFF",
  amber: "#B45309",
  amberWash: "#FFEBD3",
};

/** خلفية الشاشة: لون فاتح مع تدرج خفيف في الأعلى. */
export const EntryScreen: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <LinearGradient colors={["#F3F9F6", "#EEF6F2"]} style={s.flex}>{children}</LinearGradient>
);

/** بطاقة الترحيب: تدرج أبيض إلى نعناعي مع دائرتين زخرفيتين. */
export const HeroCard: React.FC<{ children: React.ReactNode; align?: "start" | "center" }> = ({ children, align = "start" }) => (
  <View style={s.hero}>
    <View pointerEvents="none" style={s.circA} />
    <View pointerEvents="none" style={s.circB} />
    <View style={[s.heroBody, align === "center" && { alignItems: "center" }]}>{children}</View>
  </View>
);

/** مربع أيقونة متدرج أخضر. */
export const GradTile: React.FC<{ icon: LucideIcon; size?: number; radius?: number }> = ({ icon: Icon, size = 64, radius = 22 }) => (
  <LinearGradient colors={[E.gradA, E.gradB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.tile, { width: size, height: size, borderRadius: radius }]}>
    <Icon size={Math.round(size * 0.44)} color="#FFFFFF" strokeWidth={2} />
  </LinearGradient>
);

/** زر رئيسي كبسولي بتدرج أخضر. */
export const GradButton: React.FC<{ title: string; icon?: LucideIcon; onPress: () => void; loading?: boolean; disabled?: boolean }> = ({ title, icon: Icon, onPress, loading, disabled }) => {
  const F = useFontSet();
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled, busy: !!loading }} style={({ pressed }) => [s.btnWrap, (disabled || loading) && { opacity: 0.55 }, pressed && { opacity: 0.9 }]}>
      <LinearGradient colors={[E.gradA, E.gradB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.btn}>
        {loading ? <ActivityIndicator color="#FFFFFF" /> : (
          <>
            {Icon ? <Icon size={22} color="#FFFFFF" strokeWidth={2} /> : null}
            <AppText weight="bold" color="#FFFFFF" style={[s.btnText, { fontFamily: F.bold }]}>{title}</AppText>
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
};

/** تبويبات نوع الحساب: شريط رمادي مخضر، والمحدد كبسولة زمردية. */
export function RoleTabs<K extends string>({ items, value, onChange }: { items: { key: K; label: string; icon: LucideIcon }[]; value: K; onChange: (k: K) => void }) {
  const F = useFontSet();
  return (
    <View style={s.tabs} accessibilityRole="tablist" accessibilityLabel={tg("entry.accountType")}>
      {items.map((it) => {
        const on = it.key === value;
        const Icon = it.icon;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.label} style={[s.tab, on && s.tabOn]}>
            <Icon size={18} color={on ? "#FFFFFF" : E.text2} strokeWidth={2} />
            <AppText weight="bold" color={on ? "#FFFFFF" : E.text2} numberOfLines={1} style={{ fontSize: 14.5, lineHeight: 22, fontFamily: on ? F.bold : F.semibold }}>{it.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** حقل إدخال كبسولي: أيقونة في الطرف، وإطار أخضر عند التركيز. */
export const EntryField = forwardRef<TextInput, TextInputProps & { label: string; icon: LucideIcon; hint?: string; hintIcon?: LucideIcon; error?: string | null }>(
  ({ label, icon: Icon, hint, hintIcon: HintIcon, error, ...rest }, ref) => {
    const F = useFontSet();
    const align = useStartAlign();
    const [focus, setFocus] = useState(false);
    return (
      <View style={s.fieldBox}>
        <AppText weight="bold" color={E.ink} style={s.fieldLabel}>{label}</AppText>
        <View style={[s.halo, focus && s.haloOn]}>
          <View style={[s.input, focus && s.inputOn]}>
            <Icon size={22} color={E.primary} strokeWidth={2} />
            <ScaledTextInput
              ref={ref}
              {...rest}
              onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
              onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
              placeholderTextColor={E.muted}
              accessibilityLabel={label}
              style={[s.inputText, { fontFamily: F.semibold, textAlign: align }]}
            />
          </View>
        </View>
        {error ? <AppText variant="caption" color="#B42318">{error}</AppText> : hint ? (
          <View style={s.hintRow}>
            {HintIcon ? <HintIcon size={16} color={E.text2} /> : null}
            <AppText variant="caption" color={E.text2}>{hint}</AppText>
          </View>
        ) : null}
      </View>
    );
  },
);
EntryField.displayName = "EntryField";

const s = StyleSheet.create({
  flex: { flex: 1 },
  hero: { borderRadius: 28, backgroundColor: "#F7FBF9", borderWidth: 1, borderColor: "#DDEAE4", overflow: "hidden", shadowColor: "#0F5145", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.07, shadowRadius: 18, elevation: 3 },
  circA: { position: "absolute", top: -45, start: -50, width: 150, height: 150, borderRadius: 75, backgroundColor: "#DBE9E3" },
  circB: { position: "absolute", bottom: -75, start: "28%", width: 110, height: 110, borderRadius: 55, backgroundColor: "#E7F0EC" },
  heroBody: { padding: 22, gap: 6 },
  tile: { alignItems: "center", justifyContent: "center", shadowColor: "#0F5145", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 14, elevation: 6 },
  btnWrap: { borderRadius: 28, shadowColor: "#0F5145", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.22, shadowRadius: 16, elevation: 8 },
  btn: { height: 54, borderRadius: 28, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  btnText: { fontSize: 17, lineHeight: 26 },
  tabs: { flexDirection: "row", backgroundColor: E.track, borderRadius: 26, padding: 5, gap: 4 },
  tab: { flex: 1, height: 44, borderRadius: 21, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  tabOn: { backgroundColor: E.primary, shadowColor: "#0F5145", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 4 },
  fieldBox: { gap: 8 },
  fieldLabel: { fontSize: 15, lineHeight: 24 },
  halo: { borderRadius: 32, padding: 3, backgroundColor: "transparent" },
  haloOn: { backgroundColor: "#E9F1ED" },
  input: { height: 54, borderRadius: 28, borderWidth: 1.5, borderColor: E.border, backgroundColor: "#F6FAF8", flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 18 },
  inputOn: { borderColor: E.primary, backgroundColor: "#FFFFFF" },
  inputText: { flex: 1, fontSize: 18, color: E.ink, textAlign: "right", letterSpacing: 2, paddingVertical: 0 },
  hintRow: { flexDirection: "row", alignItems: "center", gap: 8 },
});
