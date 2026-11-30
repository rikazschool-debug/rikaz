import { tintPair } from "../theme/palettes";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Plus } from "../lib/icons";
import { AppText } from "./ui";
import type { Conversation } from "../api/family";
import { shortWhen } from "../lib/studentDay";
import { S } from "../theme/student";
import { SPACING } from "../theme/tokens";
import { getLang, useT } from "../i18n";

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const arDigits = (v: string) => v.replace(/\d/g, (d) => AR_DIGITS[+d]!);

/** رأس صفحة التواصل كما في التصميم المعتمد: عنوان كبير، سطر غير المقروء، وزر + أخضر. */
export const CommHeader: React.FC<{ title: string; unread: number; onNew: () => void; western?: boolean }> = ({ title, unread, onNew, western }) => {
  const tr = useT();
  const t = useTheme(); const k = use_k(t);
  return (
  <View style={k.header}>
    <View style={k.flex}>
      <AppText weight="extrabold" color={t.s.ink} style={k.title} accessibilityRole="header">{title}</AppText>
      <AppText variant="caption" color={t.s.text2}>{unread ? tr("comm.unread", { n: western || getLang() !== "ar" ? String(unread) : arDigits(String(unread)) }) : tr("comm.unreadNone")}</AppText>
    </View>
    <Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel={tr("comm.newChat")} style={({ pressed }) => [k.fab, pressed && { opacity: 0.85 }]}>
      <Plus size={26} color="#FFFFFF" strokeWidth={2.4} />
    </Pressable>
  </View>
  );
};

const TINT_RAW: [string, string][] = [["#E3F1EB", "#0F5145"], ["#FDF0DC", "#C2620C"], ["#EEE7FC", "#7B3FE0"], ["#E6EEFD", "#2B50D6"], ["#DDF1EE", "#0E766E"], ["#FCE7F1", "#C0307A"]];

/** قائمة المحادثات: بطاقة بيضاء واحدة، صفوف بفواصل خفيفة، صورة حرفية ملونة، الوقت وعدّاد غير المقروء. */
export const ConvRows: React.FC<{ rows: Conversation[]; onOpen: (c: Conversation) => void }> = ({ rows, onOpen }) => {
  const tr = useT();
  const t = useTheme(); const k = use_k(t);
  return (
  <View style={k.card}>
    {rows.map((c, i) => {
      const title = c.title ?? tr("comm.chat");
      const raw = TINT_RAW[i % TINT_RAW.length]!; const a = tintPair(t.isDark, raw[0], raw[1]);
      const unread = c.unread ?? 0;
      const sub = c.student_name ? `${title} (${c.student_name})` : title;
      return (
        <Pressable key={c.id} onPress={() => onOpen(c)} accessibilityRole="button" accessibilityLabel={`${title}${unread ? `, ${tr("notif.unreadCount", { n: unread })}` : ""}`}
          style={({ pressed }) => [k.row, i > 0 && k.sep, pressed && { backgroundColor: t.s.mint }]}>
          <View style={[k.avatar, { backgroundColor: a.bg }]}>
            <AppText weight="bold" color={a.fg} style={k.initial}>{title.replace(/^أ\.\s*/, "").trim().charAt(0) || tr("wpx3.comm.initialFallback")}</AppText>
          </View>
          <View style={k.flex}>
            <AppText variant="bodyStrong" weight="bold" color={t.x.title} numberOfLines={1}>{c.student_name ? sub : title}</AppText>
            <AppText variant="caption" color={t.x.subtitle} numberOfLines={1}>{c.last_body ?? tr("comm.noMessages")}</AppText>
          </View>
          <View style={k.meta}>
            {c.last_at ? <AppText variant="micro" weight={unread ? "bold" : "regular"} color={unread ? t.s.primary : t.s.muted}>{shortWhen(c.last_at)}</AppText> : null}
            {unread ? <View style={k.count}><AppText variant="micro" weight="bold" color="#FFFFFF">{String(unread)}</AppText></View> : <View style={k.countGap} />}
          </View>
        </Pressable>
      );
    })}
  </View>
  );
};

const mk_k = (t: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  title: { fontSize: 26, lineHeight: 37 },
  fab: { width: 48, height: 48, borderRadius: 16, backgroundColor: t.s.primary, alignItems: "center", justifyContent: "center", shadowColor: t.s.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 14, elevation: 8 },
  card: { backgroundColor: t.s.surface, borderRadius: 28, paddingHorizontal: SPACING.lg, paddingTop: 0, paddingBottom: SPACING.xs, overflow: "hidden", shadowColor: "#0F172A", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 14, elevation: 3 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: 12.5 },
  sep: { borderTopWidth: 1, borderTopColor: t.s.hairline },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 24, lineHeight: 34 },
  meta: { alignItems: "flex-start", gap: 6, minWidth: 44 },
  count: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: t.s.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  countGap: { height: 24 },
});
const use_k = (t: Theme) => React.useMemo(() => mk_k(t), [t]);
