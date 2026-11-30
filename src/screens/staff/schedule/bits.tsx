import React from "react";
import { Modal, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SBadge, SCard } from "../../../components/student/SKit";
import { AppText } from "../../../components/ui";
import { T } from "../../../theme/teacher";
import { StaffBtn, StaffActions } from "../../../components/staff/StaffKit";
import { DAY_NAMES, slotLabel, type Row } from "../../../api/staff-schedule";

import { tr } from "../../../i18n/tr";
export const LTR = (s: string | number) => `\u2066${s}\u2069`;
export const hm = (t: unknown) => String(t ?? "").slice(0, 5);
export const timeRange = (p: Row) => `${hm(p["start_time"])}–${hm(p["end_time"])}`;

/** عنوان فرعي صغير داخل الصفحة. */
export const Hint: React.FC<{ children: React.ReactNode }> = ({ children }) => <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{children}</AppText>;
export const Title: React.FC<{ children: React.ReactNode }> = ({ children }) => <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{children}</AppText>;

/** ورقة سفلية للنماذج (بديل نوافذ النظام): عنوان + محتوى قابل للتمرير. محلية مؤقتا: انظر FORMSHEET_NOTE.md لترقيتها إلى StaffKit. */
export const FormSheet: React.FC<{ open: boolean; title: string; onClose: () => void; children: React.ReactNode }> = ({ open, title, onClose, children }) => (
  <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={st.fill}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr("wp5.schedule-bits.1")}>
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24 }}>{title}</AppText>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  </Modal>
);

/** بطاقة حصة (SlotCard في الويب): المادة، الشعبة/المعلم/القاعة، التثبيت، البديل، المشكلة. */
export const SlotCard: React.FC<{ s: Row; show: ("teacher" | "section")[]; sub?: Row | undefined; problem?: string | undefined; children?: React.ReactNode }> = ({ s, show, sub, problem, children }) => {
  const l = slotLabel(s);
  return (
    <View style={[st.slot, problem ? st.slotBad : null, s["pinned"] ? st.slotPin : null]}>
      <AppText weight="bold" color={T.ink} style={st.slotT}>{s["pinned"] ? "📌 " : ""}{l.subject}</AppText>
      {problem ? <AppText weight="bold" color={T.danger} style={st.slotL}>⚠ {problem}</AppText> : null}
      {show.includes("section") ? <AppText color={T.text2} style={st.slotL}>{l.section}</AppText> : null}
      {show.includes("teacher") ? <AppText color={T.text2} style={[st.slotL, sub ? { textDecorationLine: "line-through", opacity: 0.6 } : null]}>{l.teacher}</AppText> : null}
      {sub ? <AppText weight="bold" color={T.primary} style={st.slotL}>{tr("wp5.schedule-bits.2")}{sub["teachers"]?.full_name ?? s["_names"]?.get(sub["substitute_teacher_id"]) ?? tr("wp5.schedule-bits.3")}</AppText> : null}
      {l.room ? <AppText color="#6B7F79" style={st.slotL}>{l.room}</AppText> : null}
      {children}
    </View>
  );
};

/** شبكة اليوم (WeekGrid في وضع الجوال): شرائح الأيام ثم صف لكل حصة/فسحة. */
export const DayGrid: React.FC<{ days: number[]; periods: Row[]; day: number; onDay: (d: number) => void; cell: (day: number, p: Row) => React.ReactNode }> = ({ days, periods, day, onDay, cell }) => (
  <View style={{ gap: 10 }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {days.map((d) => (
        <Pressable key={d} accessibilityRole="tab" accessibilityState={{ selected: d === day }} onPress={() => onDay(d)} style={[st.dayChip, d === day && st.dayChipOn]}>
          <AppText weight={d === day ? "bold" : "medium"} color={d === day ? "#FFFFFF" : "#4E6760"} style={{ fontSize: 13, lineHeight: 20 }}>{DAY_NAMES[d]}</AppText>
        </Pressable>
      ))}
    </ScrollView>
    {periods.map((p) => (
      <SCard key={p["id"]} style={p["kind"] === "break" ? { backgroundColor: "#F1F5F9" } : undefined}>
        <View style={st.prow}>
          <View style={st.ptime}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{p["name"]}</AppText>
            <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 17 }}>{LTR(timeRange(p))}</AppText>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            {p["kind"] === "break" ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp5.schedule-bits.4")}</AppText> : cell(day, p)}
          </View>
        </View>
      </SCard>
    ))}
  </View>
);

/** صف خيارات اختيار-واحد كشرائح (للفلاتر القصيرة). */
export const ChipPick: React.FC<{ items: { key: string; label: string }[]; value: string; onChange: (v: string) => void; label: string }> = ({ items, value, onChange, label }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} accessibilityLabel={label}>
    {items.map((it) => (
      <Pressable key={it.key} accessibilityRole="button" accessibilityState={{ selected: it.key === value }} onPress={() => onChange(it.key)} style={[st.dayChip, it.key === value && st.dayChipOn]}>
        <AppText weight={it.key === value ? "bold" : "medium"} color={it.key === value ? "#FFFFFF" : "#4E6760"} style={{ fontSize: 12.5, lineHeight: 19 }}>{it.label}</AppText>
      </Pressable>
    ))}
  </ScrollView>
);

export const Banner: React.FC<{ tone?: "danger" | "ok"; children: React.ReactNode }> = ({ tone = "danger", children }) => (
  <View style={[st.banner, tone === "danger" ? st.bannerBad : st.bannerOk]}>
    <AppText weight="bold" color={tone === "danger" ? T.danger : T.primary} style={{ fontSize: 12.5, lineHeight: 20 }}>{children}</AppText>
  </View>
);

export { SBadge, StaffBtn, StaffActions };

const st = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12, maxHeight: "88%" },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD" },
  slot: { borderRadius: 14, padding: 10, backgroundColor: "#E8F5F1", gap: 1 },
  slotBad: { backgroundColor: "#FFF1F2", borderWidth: 1, borderColor: "#E11D48" },
  slotPin: { borderStartWidth: 4, borderStartColor: "#0F5145" },
  slotT: { fontSize: 13.5, lineHeight: 21 },
  slotL: { fontSize: 12, lineHeight: 18 },
  dayChip: { paddingHorizontal: 14, height: 36, borderRadius: 999, backgroundColor: "#E6F3EE", alignItems: "center", justifyContent: "center" },
  dayChipOn: { backgroundColor: "#0F5145" },
  prow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  ptime: { width: 84 },
  banner: { borderRadius: 16, padding: 12 },
  bannerBad: { backgroundColor: "#FFF1F2", borderWidth: 1, borderColor: "#FFE4E6" },
  bannerOk: { backgroundColor: "#E8F5F1" },
});
