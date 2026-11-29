import React from "react";
import { StyleSheet, View } from "react-native";
import type { LucideIcon } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { SWell } from "../../../components/student/SKit";
import { T, TR, TSHADOW } from "../../../theme/teacher";
import { SPACING } from "../../../theme/tokens";

/** أدوات عرض مشتركة لشاشات «ملفي الوظيفي»، بنفس لغة شاشات المعلم المعتمدة. */

export const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export const monthLabel = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
export const dayMonth = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const money = (n: number | null | undefined) => (n ?? 0).toLocaleString("en-US");
export const t12 = (t: string | null | undefined) => {
  if (!t) return "";
  const s = t.includes("T") ? t.split("T")[1] : t;
  const h = Number.parseInt(s, 10);
  if (Number.isNaN(h)) return t;
  return `${h % 12 || 12}:${s.slice(3, 5)} ${h < 12 ? "ص" : "م"}`;
};

export type Tone = "mint" | "amber" | "blue" | "violet" | "danger" | "muted";

/** عنوان قسم: شريط زمردي صغير ثم عنوان عريض، مع ملاحظة اختيارية في الطرف الآخر. */
export const HrSection: React.FC<{ title: string; note?: string }> = ({ title, note }) => (
  <View style={s.secRow}>
    <View style={s.secBar} />
    <AppText weight="extrabold" color="#0F2A25" style={s.secTitle}>{title}</AppText>
    {note ? <AppText color={T.text2} style={s.secNote}>{note}</AppText> : null}
  </View>
);

/** صف عنصر: أيقونة في بئر ملون، عنوان وسطر ثانٍ، ومحتوى طرفي (شارة أو زر). */
export const HrRow: React.FC<{ icon: LucideIcon; tone: Tone; title: string; sub?: string; end?: React.ReactNode; onPress?: () => void; label?: string; subLines?: number }> = ({ icon, tone, title, sub, end, subLines = 2 }) => (
  <View style={s.row}>
    <SWell icon={icon} tone={tone} size={44} />
    <View style={s.flex}>
      <AppText weight="bold" color={T.ink} numberOfLines={2} style={s.rowTitle}>{title}</AppText>
      {sub ? <AppText color={T.text2} numberOfLines={subLines} style={s.rowSub}>{sub}</AppText> : null}
    </View>
    {end}
  </View>
);

/** بطاقة قائمة بيضاء تضم صفوف HrRow بفواصل شعرية. */
export const HrCard: React.FC<{ children: React.ReactNode; style?: object }> = ({ children, style }) => (
  <View style={[s.card, style]}>{children}</View>
);
export const HrDivider = () => <View style={s.divider} />;

/** خانة إحصائية صغيرة بخلفية هادئة. */
export const HrStat: React.FC<{ label: string; value: string; tone?: Tone }> = ({ label, value, tone = "muted" }) => (
  <View style={[s.stat, { backgroundColor: tone === "mint" ? T.mint : tone === "amber" ? T.amberWash : tone === "violet" ? "#F1ECFE" : tone === "blue" ? "#E8F0FE" : T.well }]}>
    <AppText variant="micro" color={T.text2} numberOfLines={2}>{label}</AppText>
    <AppText variant="bodyStrong" weight="extrabold" color={tone === "amber" ? T.amberText : T.ink} numberOfLines={2}>{value}</AppText>
  </View>
);

/** شارة حالة (قيد المراجعة/مقبولة/...). */
export const HrBadge: React.FC<{ label: string; tone?: Tone }> = ({ label, tone = "muted" }) => {
  const c = tone === "mint" ? { bg: "#E3F2EC", fg: "#0F5145" } : tone === "amber" ? { bg: "#FFF1DC", fg: "#B45309" } : tone === "danger" ? { bg: "#FCE4E6", fg: "#C0283A" } : tone === "blue" ? { bg: "#E4ECFD", fg: "#2F55C8" } : tone === "violet" ? { bg: "#EFE7FD", fg: "#6D3FD1" } : { bg: "#EEF1F0", fg: "#6B7F79" };
  return <View style={[s.badge, { backgroundColor: c.bg }]}><AppText weight="bold" color={c.fg} style={s.badgeText}>{label}</AppText></View>;
};

/** شريط تقدم. */
export const HrProgress: React.FC<{ ratio: number; color?: string }> = ({ ratio, color }) => (
  <View style={s.track}><View style={[s.fill, { width: `${Math.max(0.03, Math.min(1, ratio)) * 100}%`, backgroundColor: color ?? T.primary }]} /></View>
);

const s = StyleSheet.create({
  secRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, paddingHorizontal: 2 },
  secBar: { width: 4, height: 20, borderRadius: 2, backgroundColor: T.primary },
  secTitle: { fontSize: 17, lineHeight: 24 },
  secNote: { marginStart: "auto", fontSize: 11.5, lineHeight: 17 },
  card: { backgroundColor: T.surface, borderRadius: TR.card, borderWidth: 1, borderColor: T.hairline, overflow: "hidden", ...TSHADOW.l1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingHorizontal: SPACING.lg, paddingVertical: 12 },
  flex: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 15, lineHeight: 22 },
  rowSub: { fontSize: 12, lineHeight: 18 },
  divider: { height: 1, backgroundColor: T.hairline, marginHorizontal: SPACING.lg },
  stat: { flex: 1, borderRadius: TR.tile, padding: 10, gap: 2, minWidth: 0 },
  badge: { borderRadius: TR.chip, paddingHorizontal: 12, paddingVertical: 4, alignSelf: "flex-start" },
  badgeText: { fontSize: 12, lineHeight: 18 },
  track: { height: 12, borderRadius: 6, backgroundColor: T.well, overflow: "hidden" },
  fill: { height: 12, borderRadius: 6 },
});
