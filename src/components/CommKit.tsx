import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Plus } from "lucide-react-native";
import { AppText } from "./ui";
import type { Conversation } from "../api/family";
import { shortWhen } from "../lib/studentDay";
import { S } from "../theme/student";
import { SPACING } from "../theme/tokens";

/** رأس صفحة التواصل كما في التصميم المعتمد: عنوان كبير، سطر غير المقروء، وزر + أخضر. */
export const CommHeader: React.FC<{ title: string; unread: number; onNew: () => void }> = ({ title, unread, onNew }) => (
  <View style={k.header}>
    <View style={k.flex}>
      <AppText weight="bold" color={S.ink} style={k.title} accessibilityRole="header">{title}</AppText>
      <AppText variant="caption" color={S.text2}>{unread ? `${unread} رسائل غير مقروءة` : "لا رسائل غير مقروءة"}</AppText>
    </View>
    <Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel="محادثة جديدة" style={({ pressed }) => [k.fab, pressed && { opacity: 0.85 }]}>
      <Plus size={28} color="#FFFFFF" strokeWidth={2.4} />
    </Pressable>
  </View>
);

const TINTS = [
  { bg: "#E3F2EC", fg: S.primary }, { bg: "#FFEBD3", fg: "#B45309" }, { bg: "#EFE7FD", fg: "#6D3FD1" },
  { bg: "#E4ECFD", fg: "#2F55C8" }, { bg: "#FCE4E6", fg: "#C0283A" },
];
const hash = (t: string) => [...t].reduce((a, c) => (a + c.charCodeAt(0)) % 997, 0);

/** قائمة المحادثات: بطاقة بيضاء واحدة، صفوف بفواصل خفيفة، صورة حرفية ملونة، الوقت وعدّاد غير المقروء. */
export const ConvRows: React.FC<{ rows: Conversation[]; onOpen: (c: Conversation) => void }> = ({ rows, onOpen }) => (
  <View style={k.card}>
    {rows.map((c, i) => {
      const title = c.title ?? "محادثة";
      const a = TINTS[hash(title) % TINTS.length];
      const unread = c.unread ?? 0;
      const sub = c.student_name ? `${title} (${c.student_name})` : title;
      return (
        <Pressable key={c.id} onPress={() => onOpen(c)} accessibilityRole="button" accessibilityLabel={`${title}${unread ? `، ${unread} غير مقروءة` : ""}`}
          style={({ pressed }) => [k.row, i > 0 && k.sep, pressed && { backgroundColor: S.mint }]}>
          <View style={[k.avatar, { backgroundColor: a.bg }]}>
            <AppText weight="bold" color={a.fg} style={k.initial}>{title.replace(/^أ\.\s*/, "").trim().charAt(0) || "؟"}</AppText>
          </View>
          <View style={k.flex}>
            <AppText variant="bodyStrong" weight="bold" color={S.ink} numberOfLines={1}>{c.student_name ? sub : title}</AppText>
            <AppText variant="caption" color={S.text2} numberOfLines={1}>{c.last_body ?? "لا رسائل بعد"}</AppText>
          </View>
          <View style={k.meta}>
            {c.last_at ? <AppText variant="micro" weight={unread ? "bold" : "regular"} color={unread ? S.primary : S.muted}>{shortWhen(c.last_at)}</AppText> : null}
            {unread ? <View style={k.count}><AppText variant="micro" weight="bold" color="#FFFFFF">{String(unread)}</AppText></View> : <View style={k.countGap} />}
          </View>
        </Pressable>
      );
    })}
  </View>
);

const k = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  title: { fontSize: 32, lineHeight: 46 },
  fab: { width: 60, height: 60, borderRadius: 20, backgroundColor: S.primary, alignItems: "center", justifyContent: "center", shadowColor: S.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 14, elevation: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 28, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.xs, overflow: "hidden", shadowColor: "#0F172A", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 14, elevation: 3 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md },
  sep: { borderTopWidth: 1, borderTopColor: "#E8EEF0" },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 24, lineHeight: 34 },
  meta: { alignItems: "flex-start", gap: 6, minWidth: 44 },
  count: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: S.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  countGap: { height: 24 },
});
