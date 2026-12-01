import { useTheme, type Theme, type ThemeMode } from "../../theme/ThemeProvider";
import React from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";
import Constants from "expo-constants";
import { LogOut, Moon, ShieldCheck, Smartphone, Sun, Trash2, type LucideIcon } from "../../lib/icons";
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
  const t = useTheme(); const s = use_s0(t);
 const reduced = useReducedMotion();
 const body = <><SWell icon={icon} size={46} tone={danger ? "danger" : tone ?? "mint"}/><View style={s.flex}><AppText variant="bodyStrong" weight="bold" color={danger ? t.s.danger : t.s.ink}>{title}</AppText>{subtitle ? <AppText variant="caption" color={t.s.text2}>{subtitle}</AppText> : null}</View>{children}{onPress ? <ChevronNext size={18} color={t.s.muted}/> : null}</>;
 return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({pressed})=>[s.row,!first&&s.border,pressed&&s.pressed,{transform:[{scale:pressScale(pressed,reduced)}]}]}>{body}</Pressable> : <View style={[s.row,!first&&s.border]}>{body}</View>;
}
const s0=(t: Theme)=>StyleSheet.create({flex:{flex:1},row:{flexDirection:"row",alignItems:"center",gap:SPACING.md,paddingVertical:SPACING.lg,minHeight:84},border:{borderTopWidth:1,borderTopColor:t.s.border},pressed:{backgroundColor:t.s.mint}});
const use_s0=(t: Theme)=>React.useMemo(()=>s0(t),[t]);

/** بطاقة الملف الزمردية في «حسابي»: صورة حرفية واسم ووصف وشارة اختيارية وبلاطات إحصاء. نفسها للمعلم والطالب وولي الأمر. */
export const ProfileHero: React.FC<{ name: string; subtitle: string; badge?: React.ReactNode; stats?: { icon?: LucideIcon; label: string; value: string }[] }> = ({ name, subtitle, badge, stats }) =>{
  const t = useTheme(); const k = use_k(t);
  return (
  <View style={k.hero}>
    <View pointerEvents="none" style={k.circA} />
    <View pointerEvents="none" style={k.circB} />
    <View style={k.heroTop}>
      <View style={k.avatar}><Avatar name={name} size={84} bg={t.s.surface} fg={t.s.primary} fontSize={44} editable /></View>
      <View style={k.flex}>
        <AppText variant="title" weight="bold" color={t.s.onPrimary} numberOfLines={2}>{name}</AppText>
        <AppText variant="caption" color={G.onPrimaryMuted} numberOfLines={2}>{subtitle}</AppText>
        {badge ? <View style={k.badge}>{badge}</View> : null}
      </View>
    </View>
    <View style={k.stats}>
      {(stats ?? []).map((it0) => {
        const Icon = it0.icon;
        return (
          <View key={it0.label} style={[k.stat, !Icon && k.statCenter]} accessible accessibilityLabel={`${it0.label}: ${it0.value}`}>
            {Icon ? <View style={k.statChip}><Icon size={20} color={t.s.mintStrong} /></View> : null}
            <AppText variant="micro" color={G.onPrimaryMuted} numberOfLines={2} align={Icon ? undefined : "center"}>{it0.label}</AppText>
            <AppText variant="bodyStrong" weight="bold" color={t.s.onPrimary} numberOfLines={2} align={Icon ? undefined : "center"} style={Icon ? undefined : k.statValueBig}>{it0.value}</AppText>
          </View>
        );
      })}
    </View>
  </View>
  );
};

/** قسم «المظهر»: اختيار فاتح / داكن / تلقائي (حسب إعداد الجهاز)، يُحفظ على الجهاز. */
export const AppearanceRows: React.FC = () => {
  const t = useTheme();
  const tr = useT();
  const items: { key: ThemeMode; label: string; icon: LucideIcon }[] = [{ key: "light", label: tr("fix.theme.light"), icon: Sun }, { key: "dark", label: tr("fix.theme.dark"), icon: Moon }, { key: "system", label: tr("fix.theme.system"), icon: Smartphone }];
  return (
    <>
      <SSection title={tr("fix.theme.section")} />
      <View style={{ flexDirection: "row", gap: SPACING.sm, backgroundColor: t.s.surface, borderRadius: GR.card, padding: SPACING.sm, borderWidth: 1, borderColor: t.s.hairline }} accessibilityRole="radiogroup" accessibilityLabel={tr("fix.theme.a11y")}>
        {items.map((it) => {
          const on = t.mode === it.key; const Icon = it.icon;
          return (
            <Pressable key={it.key} onPress={() => t.setMode(it.key)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={it.label}
              style={{ flex: 1, minHeight: 64, borderRadius: GR.tile, alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: on ? t.s.primary : "transparent" }}>
              <Icon size={22} color={on ? "#FFFFFF" : t.s.text2} />
              <AppText variant="label" weight={on ? "bold" : "medium"} color={on ? "#FFFFFF" : t.s.text2}>{it.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </>
  );
};

/** قسم «الخصوصية والحساب»: سياسة الخصوصية وطلب حذف الحساب. */
export const PrivacyRows: React.FC<{ schoolId?: string | null }> = ({ schoolId }) => {
  const tr = useT();
  const t = useTheme(); const k = use_k(t);
  return (
  <>
    <LanguageRow />
    <AppearanceRows />
    <SSection title={tr("privacy.title")} />
    <View style={k.list}>
      <GRow first icon={ShieldCheck} title={tr("privacy.policy")} subtitle={tr("privacy.policySub")} onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/privacy`)} />
      <GRow danger icon={Trash2} title={tr("privacy.delete")} subtitle={tr("privacy.deleteSub")} onPress={() => confirmAccountDeletion(schoolId ?? undefined)} />
    </View>
  </>
  );
};

/** زر تسجيل الخروج بخلفية حمراء هادئة. */
export const LogoutButton: React.FC<{ onPress: () => void; busy?: boolean }> = ({ onPress, busy }) => {
  const tr = useT();
  const t = useTheme(); const k = use_k(t);
  return (
  <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={tr("account.signOut")} style={({ pressed }) => [k.logout, pressed && { opacity: 0.85 }]}>
    {busy ? <ActivityIndicator color={t.s.danger} /> : <LogOut size={20} color={t.s.danger} />}
    <AppText variant="bodyStrong" weight="bold" color={t.s.danger}>{tr("account.signOut")}</AppText>
  </Pressable>
  );
};

/** سطر الإصدار أسفل «حسابي». */
export const VersionLine: React.FC = () => {
  const tr = useT();
  const t = useTheme();
  return <AppText variant="caption" color={t.s.muted} align="center">{tr("version", { v: (Constants.expoConfig?.version ?? "1.0").replace(/\.0$/, "") })}</AppText>;
};

const mk_k = (t: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  hero: { backgroundColor: t.s.primary, borderRadius: GR.card + 4, padding: SPACING.xl, gap: SPACING.lg, overflow: "hidden", ...GSHADOW.l2 },
  circA: { position: "absolute", top: -60, start: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.06)" },
  circB: { position: "absolute", bottom: -70, end: 40, width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.05)" },
  heroTop: { flexDirection: "row", alignItems: "center", gap: SPACING.lg },
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: t.s.surface, borderWidth: 4, borderColor: t.s.mintStrong, alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 32, lineHeight: 46 },
  badge: { alignSelf: "flex-start", marginTop: SPACING.xs },
  stats: { flexDirection: "row", gap: SPACING.md },
  stat: { flex: 1, minWidth: 0, minHeight: 100, gap: SPACING.xs, backgroundColor: t.s.onPrimarySubtle, borderRadius: GR.tile + 4, padding: SPACING.md, borderWidth: 1, borderColor: "rgba(255,255,255,0.14)" },
  statCenter: { alignItems: "center", justifyContent: "center", gap: 4 },
  statValueBig: { fontSize: 20, lineHeight: 28 },
  statChip: { width: 40, height: 40, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center", marginBottom: SPACING.xs },
  list: { backgroundColor: t.s.surface, paddingHorizontal: SPACING.lg, borderRadius: GR.card, ...GSHADOW.l1 },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, minHeight: 60, borderRadius: GR.card, backgroundColor: t.s.dangerWash, borderWidth: 1, borderColor: t.s.dangerBorder },
});
const use_k = (t: Theme) => React.useMemo(() => mk_k(t), [t]);

/** شريط اختيار الابن بصورة الحرف الأول كما في موك أب ولي الأمر (49-56). */
export const GKidChips: React.FC<{ label: string; value: string; onChange: (k: string) => void; items: { key: string; label: string }[] }> = ({ label, value, onChange, items }) =>{
  const t = useTheme(); 
  return (
  <View accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
    {items.map((it) => {
      const on = it.key === value;
      const first = (it.label.trim().split(/\s+/)[0]) || it.label;
      return (
        <Pressable key={it.key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(it.key)}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: on ? t.s.primary : t.s.surface, borderWidth: on ? 0 : 1, borderColor: "#E1EDE8" }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: on ? "rgba(255,255,255,0.22)" : t.s.mint, alignItems: "center", justifyContent: "center" }}>
            <AppText weight="extrabold" color={on ? "#FFFFFF" : t.s.primary} style={{ fontSize: 15, lineHeight: 20 }}>{first.charAt(0)}</AppText>
          </View>
          <AppText weight="bold" color={on ? "#FFFFFF" : t.s.ink} style={{ fontSize: 15, lineHeight: 22 }}>{first}</AppText>
        </Pressable>
      );
    })}
  </View>
  );
};
