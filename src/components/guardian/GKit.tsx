import React from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";
import Constants from "expo-constants";
import { LogOut, ShieldCheck, Trash2, type LucideIcon } from "../../lib/icons";
import { AppText } from "../ui";
import { Avatar } from "../Avatar";
import { SSection, SWell } from "../student/SKit";
import { CONFIG } from "../../config";
import { confirmAccountDeletion } from "../../lib/deletionPrompt";
import { G, GR, GSHADOW } from "../../theme/guardian";
import { SPACING } from "../../theme/tokens";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { pressScale } from "../../lib/motion";
import { useT } from "../../i18n";
import { LanguageRow } from "../../i18n/LanguageRow";
import { ChevronNext } from "../../i18n/rtl";
export function GRow({ icon, title, subtitle, onPress, first, danger, tone, children }: { icon: LucideIcon; title: string; subtitle?: string; onPress?: () => void; first?: boolean; danger?: boolean; tone?: "mint" | "amber" | "muted" | "danger" | "primary" | "blue" | "violet"; children?: React.ReactNode }) {
 const reduced = useReducedMotion();
 const body = <><SWell icon={icon} size={46} tone={danger ? "danger" : tone ?? "mint"}/><View style={s.flex}><AppText variant="bodyStrong" weight="bold" color={danger ? G.danger : G.ink}>{title}</AppText>{subtitle ? <AppText variant="caption" color={G.text2}>{subtitle}</AppText> : null}</View>{children}{onPress ? <ChevronNext size={18} color={G.muted}/> : null}</>;
 return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({pressed})=>[s.row,!first&&s.border,pressed&&s.pressed,{transform:[{scale:pressScale(pressed,reduced)}]}]}>{body}</Pressable> : <View style={[s.row,!first&&s.border]}>{body}</View>;
}
const s=StyleSheet.create({flex:{flex:1},row:{flexDirection:"row",alignItems:"center",gap:SPACING.md,paddingVertical:SPACING.lg,minHeight:84},border:{borderTopWidth:1,borderTopColor:G.border},pressed:{backgroundColor:G.mint}});

/** بطاقة الملف الزمردية في «حسابي»: صورة حرفية واسم ووصف وشارة اختيارية وبلاطات إحصاء. نفسها للمعلم والطالب وولي الأمر. */
export const ProfileHero: React.FC<{ name: string; subtitle: string; badge?: React.ReactNode; stats?: { icon?: LucideIcon; label: string; value: string }[] }> = ({ name, subtitle, badge, stats }) => (
  <View style={k.hero}>
    <View pointerEvents="none" style={k.circA} />
    <View pointerEvents="none" style={k.circB} />
    <View style={k.heroTop}>
      <View style={k.avatar}><Avatar name={name} size={84} bg={G.surface} fg={G.primary} fontSize={44} editable /></View>
      <View style={k.flex}>
        <AppText variant="title" weight="bold" color={G.onPrimary} numberOfLines={2}>{name}</AppText>
        <AppText variant="caption" color={G.onPrimaryMuted} numberOfLines={2}>{subtitle}</AppText>
        {badge ? <View style={k.badge}>{badge}</View> : null}
      </View>
    </View>
    <View style={k.stats}>
      {(stats ?? []).map((t) => {
        const Icon = t.icon;
        return (
          <View key={t.label} style={[k.stat, !Icon && k.statCenter]} accessible accessibilityLabel={`${t.label}: ${t.value}`}>
            {Icon ? <View style={k.statChip}><Icon size={20} color={G.mintStrong} /></View> : null}
            <AppText variant="micro" color={G.onPrimaryMuted} numberOfLines={2} align={Icon ? undefined : "center"}>{t.label}</AppText>
            <AppText variant="bodyStrong" weight="bold" color={G.onPrimary} numberOfLines={2} align={Icon ? undefined : "center"} style={Icon ? undefined : k.statValueBig}>{t.value}</AppText>
          </View>
        );
      })}
    </View>
  </View>
);

/** قسم «الخصوصية والحساب»: سياسة الخصوصية وطلب حذف الحساب. */
export const PrivacyRows: React.FC<{ schoolId?: string | null }> = ({ schoolId }) => {
  const t = useT();
  return (
  <>
    <LanguageRow />
    <SSection title={t("privacy.title")} />
    <View style={k.list}>
      <GRow first icon={ShieldCheck} title={t("privacy.policy")} subtitle={t("privacy.policySub")} onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/privacy`)} />
      <GRow danger icon={Trash2} title={t("privacy.delete")} subtitle={t("privacy.deleteSub")} onPress={() => confirmAccountDeletion(schoolId ?? undefined)} />
    </View>
  </>
  );
};

/** زر تسجيل الخروج بخلفية حمراء هادئة. */
export const LogoutButton: React.FC<{ onPress: () => void; busy?: boolean }> = ({ onPress, busy }) => {
  const t = useT();
  return (
  <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={t("account.signOut")} style={({ pressed }) => [k.logout, pressed && { opacity: 0.85 }]}>
    {busy ? <ActivityIndicator color={G.danger} /> : <LogOut size={20} color={G.danger} />}
    <AppText variant="bodyStrong" weight="bold" color={G.danger}>{t("account.signOut")}</AppText>
  </Pressable>
  );
};

/** سطر الإصدار أسفل «حسابي». */
export const VersionLine: React.FC = () => {
  const t = useT();
  return <AppText variant="caption" color={G.muted} align="center">{t("version", { v: (Constants.expoConfig?.version ?? "1.0").replace(/\.0$/, "") })}</AppText>;
};

const k = StyleSheet.create({
  flex: { flex: 1 },
  hero: { backgroundColor: G.primary, borderRadius: GR.card + 4, padding: SPACING.xl, gap: SPACING.lg, overflow: "hidden", ...GSHADOW.l2 },
  circA: { position: "absolute", top: -60, start: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.06)" },
  circB: { position: "absolute", bottom: -70, end: 40, width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.05)" },
  heroTop: { flexDirection: "row", alignItems: "center", gap: SPACING.lg },
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: G.surface, borderWidth: 4, borderColor: G.mintStrong, alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 32, lineHeight: 46 },
  badge: { alignSelf: "flex-start", marginTop: SPACING.xs },
  stats: { flexDirection: "row", gap: SPACING.md },
  stat: { flex: 1, minWidth: 0, minHeight: 100, gap: SPACING.xs, backgroundColor: G.onPrimarySubtle, borderRadius: GR.tile + 4, padding: SPACING.md, borderWidth: 1, borderColor: "rgba(255,255,255,0.14)" },
  statCenter: { alignItems: "center", justifyContent: "center", gap: 4 },
  statValueBig: { fontSize: 20, lineHeight: 28 },
  statChip: { width: 40, height: 40, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center", marginBottom: SPACING.xs },
  list: { backgroundColor: G.surface, paddingHorizontal: SPACING.lg, borderRadius: GR.card, ...GSHADOW.l1 },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, minHeight: 60, borderRadius: GR.card, backgroundColor: G.dangerWash, borderWidth: 1, borderColor: G.dangerBorder },
});

/** شريط اختيار الابن بصورة الحرف الأول كما في موك أب ولي الأمر (49-56). */
export const GKidChips: React.FC<{ label: string; value: string; onChange: (k: string) => void; items: { key: string; label: string }[] }> = ({ label, value, onChange, items }) => (
  <View accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
    {items.map((it) => {
      const on = it.key === value;
      const first = (it.label.trim().split(/\s+/)[0]) || it.label;
      return (
        <Pressable key={it.key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(it.key)}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: on ? G.primary : G.surface, borderWidth: on ? 0 : 1, borderColor: "#E1EDE8" }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: on ? "rgba(255,255,255,0.22)" : G.mint, alignItems: "center", justifyContent: "center" }}>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : G.primary} style={{ fontSize: 15, lineHeight: 20 }}>{first.charAt(0)}</AppText>
          </View>
          <AppText weight="bold" color={on ? "#FFFFFF" : G.ink} style={{ fontSize: 15, lineHeight: 22 }}>{first}</AppText>
        </Pressable>
      );
    })}
  </View>
);
