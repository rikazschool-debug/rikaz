import { tintPair } from "../../theme/palettes";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Check, Clock } from "../../lib/icons";
import { AppText } from "../ui";
import { subjectStyle } from "../../lib/subjectStyle";
import type { LessonState } from "../../lib/studentDay";
import { teacherLabel, useLang, useT } from "../../i18n";

/** بطاقة حصة كما في التصاميم: أيقونة المادة يمينًا، الاسم والمعلم، والوقت وحالة الحصة يسارًا. */
export const LessonCard: React.FC<{ subject: string; teacher?: string | null; time: string; state: LessonState }> = ({ subject, teacher, time, state }) => {
  const tr = useT();
  const lang = useLang();
  const t = useTheme(); const st = use_st(t);
  const sty = tintPair(t.isDark, subjectStyle(subject).bg, subjectStyle(subject).fg); const Icon0 = subjectStyle(subject).icon;
  const Icon = Icon0;
  const done = state === "done";
  const now = state === "now";
  return (
    <View style={[st.card, now && st.cardNow, done && st.cardDone]} accessibilityLabel={`${subject}${teacher ? `, ${teacher}` : ""}, ${time}${done ? `, ${tr("lesson.done")}` : now ? `, ${tr("lesson.now")}` : ""}`}>
      <View style={[st.chip, { backgroundColor: now ? (t.isDark ? t.s.mint : "#E0F1EB") : sty.bg }]}><Icon size={22} color={now ? "#0F5145" : sty.fg} strokeWidth={2} /></View>
      <View style={st.body}>
        <AppText weight="extrabold" color={done ? (t.isDark ? t.s.text2 : "#4F6B63") : t.x.title} numberOfLines={1} style={st.name}>{subject}</AppText>
        {teacher ? <AppText color={t.x.subtitle} numberOfLines={1} style={st.teacher}>{teacherLabel(teacher, lang)}</AppText> : null}
      </View>
      <View style={st.side}>
        <AppText weight="bold" color={done ? t.x.subtitle : t.x.title} style={st.time}>{time}</AppText>
        {done ? (
          <View style={[st.pill, { backgroundColor: t.s.well }]}><AppText weight="bold" color={t.x.subtitle} style={st.pillText}>{tr("lesson.done")}</AppText><Check size={14} color={t.x.subtitle} /></View>
        ) : now ? (
          <View style={[st.pill, { backgroundColor: t.isDark ? t.s.mintStrong : "#DFF0EA" }]}><AppText weight="bold" color={t.x.link} style={st.pillText}>{tr("lesson.now")}</AppText><Clock size={14} color={t.x.link} /></View>
        ) : null}
      </View>
    </View>
  );
};

const mk_st = (t: Theme) => StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: t.s.surface, borderRadius: 22, borderWidth: 1, borderColor: t.x.hairlineSoft, paddingVertical: 10, paddingHorizontal: 12, minHeight: 72, shadowColor: "#0F5145", shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  cardNow: { borderWidth: 2, borderColor: "#0F5145" },
  cardDone: { backgroundColor: t.isDark ? t.s.surface : "#FAFCFB" },
  chip: { width: 48, height: 48, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, alignItems: "flex-start", gap: 2 },
  name: { fontSize: 15, lineHeight: 22 },
  teacher: { fontSize: 12, lineHeight: 18 },
  side: { alignItems: "flex-start", gap: 6 },
  time: { fontSize: 12, lineHeight: 18 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, height: 24, paddingHorizontal: 10, borderRadius: 12 },
  pillText: { fontSize: 11.5, lineHeight: 16 },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
