import React from "react";
import { StyleSheet, View } from "react-native";
import { Check, Clock } from "../../lib/icons";
import { AppText } from "../ui";
import { subjectStyle } from "../../lib/subjectStyle";
import type { LessonState } from "../../lib/studentDay";
import { teacherLabel, useLang, useT } from "../../i18n";

/** بطاقة حصة كما في التصاميم: أيقونة المادة يمينًا، الاسم والمعلم، والوقت وحالة الحصة يسارًا. */
export const LessonCard: React.FC<{ subject: string; teacher?: string | null; time: string; state: LessonState }> = ({ subject, teacher, time, state }) => {
  const t = useT();
  const lang = useLang();
  const sty = subjectStyle(subject);
  const Icon = sty.icon;
  const done = state === "done";
  const now = state === "now";
  return (
    <View style={[st.card, now && st.cardNow, done && st.cardDone]} accessibilityLabel={`${subject}${teacher ? `, ${teacher}` : ""}, ${time}${done ? `, ${t("lesson.done")}` : now ? `, ${t("lesson.now")}` : ""}`}>
      <View style={[st.chip, { backgroundColor: now ? "#E0F1EB" : sty.bg }]}><Icon size={22} color={now ? "#0F5145" : sty.fg} strokeWidth={2} /></View>
      <View style={st.body}>
        <AppText weight="extrabold" color={done ? "#4F6B63" : "#0F2A25"} numberOfLines={1} style={st.name}>{subject}</AppText>
        {teacher ? <AppText color="#6B7F79" numberOfLines={1} style={st.teacher}>{teacherLabel(teacher, lang)}</AppText> : null}
      </View>
      <View style={st.side}>
        <AppText weight="bold" color={done ? "#6B7F79" : "#0F2A25"} style={st.time}>{time}</AppText>
        {done ? (
          <View style={[st.pill, { backgroundColor: "#EEF1F0" }]}><AppText weight="bold" color="#6B7F79" style={st.pillText}>{t("lesson.done")}</AppText><Check size={14} color="#6B7F79" /></View>
        ) : now ? (
          <View style={[st.pill, { backgroundColor: "#DFF0EA" }]}><AppText weight="bold" color="#0F5145" style={st.pillText}>{t("lesson.now")}</AppText><Clock size={14} color="#0F5145" /></View>
        ) : null}
      </View>
    </View>
  );
};

const st = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#FFFFFF", borderRadius: 22, borderWidth: 1, borderColor: "#E6EFEA", paddingVertical: 10, paddingHorizontal: 12, minHeight: 72, shadowColor: "#0F5145", shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  cardNow: { borderWidth: 2, borderColor: "#0F5145" },
  cardDone: { backgroundColor: "#FAFCFB" },
  chip: { width: 48, height: 48, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, alignItems: "flex-start", gap: 2 },
  name: { fontSize: 15, lineHeight: 22 },
  teacher: { fontSize: 12, lineHeight: 18 },
  side: { alignItems: "flex-start", gap: 6 },
  time: { fontSize: 12, lineHeight: 18 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, height: 24, paddingHorizontal: 10, borderRadius: 12 },
  pillText: { fontSize: 11.5, lineHeight: 16 },
});
