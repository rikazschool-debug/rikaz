import React from "react";
import { StyleSheet, View } from "react-native";
import type { LucideIcon } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { SWell } from "../../../components/student/SKit";
import { T, TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";
import { t as tr, fmtNumber } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

/** أدوات عرض مشتركة لشاشات «ملفي الوظيفي»، بنفس لغة شاشات المعلم المعتمدة. */

const months = () => Array.from({ length: 12 }, (_, i) => tr(`wp10.TeacherCalendar.${i + 23}`));
export const monthLabel = (iso: string) => `${months()[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
export const dayMonth = (iso: string) => `${Number(iso.slice(8, 10))} ${months()[Number(iso.slice(5, 7)) - 1]}`;
export const money = (n: number | null | undefined) => fmtNumber(n ?? 0);
export const t12 = (t: string | null | undefined) => {
  if (!t) return "";
  const s = t.includes("T") ? t.split("T")[1] : t;
  const h = Number.parseInt(s, 10);
  if (Number.isNaN(h)) return t;
  return `${h % 12 || 12}:${s.slice(3, 5)} ${h < 12 ? tr("wp10.HrKit.1") : tr("wp10.HrKit.2")}`;
};

export type Tone = "mint" | "amber" | "blue" | "violet" | "danger" | "muted";

/** عنوان قسم: شريط زمردي صغير ثم عنوان عريض، مع ملاحظة اختيارية في الطرف الآخر. */
export const HrSection: React.FC<{ title: string; note?: string }> = ({ title, note }) => {
  const th = useTheme(); const s = use_s(th);
  return (
  <View style={s.secRow}>
    <View style={s.secBar} />
    <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={s.secTitle}>{title}</AppText>
    {note ? <AppText color={th.s.text2} style={s.secNote}>{note}</AppText> : null}
  </View>
);
};

/** صف عنصر: أيقونة في بئر ملون، عنوان وسطر ثانٍ، ومحتوى طرفي (شارة أو زر). */
export const HrRow: React.FC<{ icon: LucideIcon; tone: Tone; title: string; sub?: string; end?: React.ReactNode; onPress?: () => void; label?: string; subLines?: number }> = ({ icon, tone, title, sub, end, subLines = 2 }) => {
  const th = useTheme(); const s = use_s(th);
  return (
  <View style={s.row}>
    <SWell icon={icon} tone={tone} size={44} />
    <View style={s.flex}>
      <AppText weight="bold" color={th.s.ink} numberOfLines={2} style={s.rowTitle}>{title}</AppText>
      {sub ? <AppText color={th.s.text2} numberOfLines={subLines} style={s.rowSub}>{sub}</AppText> : null}
    </View>
    {end}
  </View>
);
};

/** بطاقة قائمة بيضاء تضم صفوف HrRow بفواصل شعرية. */
export const HrCard: React.FC<{ children: React.ReactNode; style?: object }> = ({ children, style }) => {
  const th = useTheme(); const s = use_s(th);
  return (
  <View style={[s.card, style]}>{children}</View>
);
};
export const HrDivider = () => {
  const th = useTheme(); const s = use_s(th);
  return <View style={s.divider} />;
};

/** خانة إحصائية صغيرة بخلفية هادئة. */
export const HrStat: React.FC<{ label: string; value: string; tone?: Tone }> = ({ label, value, tone = "muted" }) => {
  const th = useTheme(); const s = use_s(th);
  return (
  <View style={[s.stat, { backgroundColor: tone === "mint" ? th.s.mint : tone === "amber" ? th.s.amberWash : tone === "violet" ? dk(th, "#F1ECFE", "bg") : tone === "blue" ? dk(th, "#E8F0FE", "bg") : th.s.well }]}>
    <AppText variant="micro" color={th.s.text2} numberOfLines={2}>{label}</AppText>
    <AppText variant="bodyStrong" weight="extrabold" color={tone === "amber" ? th.s.amberText : th.s.ink} numberOfLines={2}>{value}</AppText>
  </View>
);
};

/** شارة حالة (قيد المراجعة/مقبولة/...). */
export const HrBadge: React.FC<{ label: string; tone?: Tone }> = ({ label, tone = "muted" }) => {
  const th = useTheme(); const s = use_s(th);
  const c = tone === "mint" ? { bg: dk(th, "#E3F2EC", "bg"), fg: th.isDark ? th.x.link : th.s.primary } : tone === "amber" ? { bg: dk(th, "#FFF1DC", "bg"), fg: th.s.amberText } : tone === "danger" ? { bg: dk(th, "#FCE4E6", "bg"), fg: dk(th, "#C0283A", "fg") } : tone === "blue" ? { bg: dk(th, "#E4ECFD", "bg"), fg: dk(th, "#2F55C8", "fg") } : tone === "violet" ? { bg: dk(th, "#EFE7FD", "bg"), fg: dk(th, "#6D3FD1", "fg") } : { bg: dk(th, "#EEF1F0", "bg"), fg: dk(th, "#6B7F79", "fg") };
  return <View style={[s.badge, { backgroundColor: c.bg }]}><AppText weight="bold" color={c.fg} style={s.badgeText}>{label}</AppText></View>;
};

/** شريط تقدم. */
export const HrProgress: React.FC<{ ratio: number; color?: string }> = ({ ratio, color }) => {
  const th = useTheme(); const s = use_s(th);
  return (
  <View style={s.track}><View style={[s.fill, { width: `${Math.max(0.03, Math.min(1, ratio)) * 100}%`, backgroundColor: color ?? th.s.primary }]} /></View>
);
};

const mk_s = (th: Theme) => StyleSheet.create({
  secRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, paddingHorizontal: 2 },
  secBar: { width: 4, height: 20, borderRadius: 2, backgroundColor: th.s.primary },
  secTitle: { fontSize: 17, lineHeight: 24 },
  secNote: { marginStart: "auto", fontSize: 11.5, lineHeight: 17 },
  card: { backgroundColor: th.s.surface, borderRadius: TR.card, borderWidth: 1, borderColor: th.s.hairline, overflow: "hidden", ...TSHADOW.l1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingHorizontal: SPACING.lg, paddingVertical: 12 },
  flex: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 15, lineHeight: 22 },
  rowSub: { fontSize: 12, lineHeight: 18 },
  divider: { height: 1, backgroundColor: th.s.hairline, marginHorizontal: SPACING.lg },
  stat: { flex: 1, borderRadius: TR.tile, padding: 10, gap: 2, minWidth: 0 },
  badge: { borderRadius: TR.chip, paddingHorizontal: 12, paddingVertical: 4, alignSelf: "flex-start" },
  badgeText: { fontSize: 12, lineHeight: 18 },
  track: { height: 12, borderRadius: 6, backgroundColor: th.s.well, overflow: "hidden" },
  fill: { height: 12, borderRadius: 6 },
});
const use_s = (th: Theme) => React.useMemo(() => mk_s(th), [th]);
