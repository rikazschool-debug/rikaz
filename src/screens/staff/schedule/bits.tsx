import { DAYS_AR as DAY_NAMES } from "./ttModel";
import React from "react";
import { Modal, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SBadge, SCard } from "../../../components/student/SKit";
import { AppText } from "../../../components/ui";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { StaffBtn, StaffActions } from "../../../components/staff/StaffKit";
import { slotLabel, type Row } from "../../../api/staff-schedule";

import { tr } from "../../../i18n/tr";
export const LTR = (s: string | number) => `\u2066${s}\u2069`;
export const hm = (t: unknown) => String(t ?? "").slice(0, 5);
export const timeRange = (p: Row) => `${hm(p["start_time"])}–${hm(p["end_time"])}`;

/** عنوان فرعي صغير داخل الصفحة. */
export const Hint: React.FC<{ children: React.ReactNode }> = ({ children }) => { const th = useTheme(); return (<AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{children}</AppText>); };
export const Title: React.FC<{ children: React.ReactNode }> = ({ children }) => { const th = useTheme(); return (<AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{children}</AppText>); };

/** ورقة سفلية للنماذج (بديل نوافذ النظام): عنوان + محتوى قابل للتمرير. محلية مؤقتا: انظر FORMSHEET_NOTE.md لترقيتها إلى StaffKit. */
export const FormSheet: React.FC<{ open: boolean; title: string; onClose: () => void; children: React.ReactNode }> = ({ open, title, onClose, children }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={st.fill}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr("wp5.schedule-bits.1")}>
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16, lineHeight: 24 }}>{title}</AppText>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  </Modal>
); };

/** بطاقة حصة (SlotCard في الويب): المادة، الشعبة/المعلم/القاعة، التثبيت، البديل، المشكلة. */
export const SlotCard: React.FC<{ s: Row; show: ("teacher" | "section")[]; sub?: Row | undefined; problem?: string | undefined; children?: React.ReactNode }> = ({ s, show, sub, problem, children }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const l = slotLabel(s);
  return (
    <View style={[st.slot, problem ? st.slotBad : null, s["pinned"] ? st.slotPin : null]}>
      <AppText weight="bold" color={th.s.ink} style={st.slotT}>{s["pinned"] ? "📌 " : ""}{l.subject}</AppText>
      {problem ? <AppText weight="bold" color={th.s.danger} style={st.slotL}>⚠ {problem}</AppText> : null}
      {show.includes("section") ? <AppText color={th.s.text2} style={st.slotL}>{l.section}</AppText> : null}
      {show.includes("teacher") ? <AppText color={th.s.text2} style={[st.slotL, sub ? { textDecorationLine: "line-through", opacity: 0.6 } : null]}>{l.teacher}</AppText> : null}
      {sub ? <AppText weight="bold" color={th.s.primary} style={st.slotL}>{tr("wp5.schedule-bits.2")}{sub["teachers"]?.full_name ?? s["_names"]?.get(sub["substitute_teacher_id"]) ?? tr("wp5.schedule-bits.3")}</AppText> : null}
      {l.room ? <AppText color={th.x.subtitle} style={st.slotL}>{l.room}</AppText> : null}
      {children}
    </View>
  );
};

/** شبكة اليوم (WeekGrid في وضع الجوال): شرائح الأيام ثم صف لكل حصة/فسحة. */
export const DayGrid: React.FC<{ days: number[]; periods: Row[]; day: number; onDay: (d: number) => void; cell: (day: number, p: Row) => React.ReactNode }> = ({ days, periods, day, onDay, cell }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <View style={{ gap: 10 }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {days.map((d) => (
        <Pressable key={d} accessibilityRole="tab" accessibilityState={{ selected: d === day }} onPress={() => onDay(d)} style={[st.dayChip, d === day && st.dayChipOn]}>
          <AppText weight={d === day ? "bold" : "medium"} color={d === day ? dk(th, "#FFFFFF", "fg") : dk(th, "#4E6760", "fg")} style={{ fontSize: 13, lineHeight: 20 }}>{DAY_NAMES[d]}</AppText>
        </Pressable>
      ))}
    </ScrollView>
    {periods.map((p) => (
      <SCard key={p["id"]} style={p["kind"] === "break" ? { backgroundColor: th.s.well } : undefined}>
        <View style={st.prow}>
          <View style={st.ptime}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{p["name"]}</AppText>
            <AppText color={th.x.subtitle} style={{ fontSize: 11.5, lineHeight: 17 }}>{LTR(timeRange(p))}</AppText>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            {p["kind"] === "break" ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp5.schedule-bits.4")}</AppText> : cell(day, p)}
          </View>
        </View>
      </SCard>
    ))}
  </View>
); };

/** صف خيارات اختيار-واحد كشرائح (للفلاتر القصيرة). */
export const ChipPick: React.FC<{ items: { key: string; label: string }[]; value: string; onChange: (v: string) => void; label: string }> = ({ items, value, onChange, label }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} accessibilityLabel={label}>
    {items.map((it) => (
      <Pressable key={it.key} accessibilityRole="button" accessibilityState={{ selected: it.key === value }} onPress={() => onChange(it.key)} style={[st.dayChip, it.key === value && st.dayChipOn]}>
        <AppText weight={it.key === value ? "bold" : "medium"} color={it.key === value ? dk(th, "#FFFFFF", "fg") : dk(th, "#4E6760", "fg")} style={{ fontSize: 12.5, lineHeight: 19 }}>{it.label}</AppText>
      </Pressable>
    ))}
  </ScrollView>
); };

export const Banner: React.FC<{ tone?: "danger" | "ok"; children: React.ReactNode }> = ({ tone = "danger", children }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <View style={[st.banner, tone === "danger" ? st.bannerBad : st.bannerOk]}>
    <AppText weight="bold" color={tone === "danger" ? th.s.danger : th.s.primary} style={{ fontSize: 12.5, lineHeight: 20 }}>{children}</AppText>
  </View>
); };

export { SBadge, StaffBtn, StaffActions };

const mk_st = (th: Theme) => StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: (th.isDark ? th.c.overlay : "rgba(15,42,37,0.45)"), justifyContent: "flex-end" },
  sheet: { backgroundColor: th.s.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12, maxHeight: "88%" },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: dk(th, "#D6E3DD", "bg") },
  slot: { borderRadius: 14, padding: 10, backgroundColor: th.s.mint, gap: 1 },
  slotBad: { backgroundColor: th.s.dangerWash, borderWidth: 1, borderColor: dk(th, "#E11D48", "line") },
  slotPin: { borderStartWidth: 4, borderStartColor: th.s.primary },
  slotT: { fontSize: 13.5, lineHeight: 21 },
  slotL: { fontSize: 12, lineHeight: 18 },
  dayChip: { paddingHorizontal: 14, height: 36, borderRadius: 999, backgroundColor: dk(th, "#E6F3EE", "bg"), alignItems: "center", justifyContent: "center" },
  dayChipOn: { backgroundColor: th.s.primary },
  prow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  ptime: { width: 84 },
  banner: { borderRadius: 16, padding: 12 },
  bannerBad: { backgroundColor: th.s.dangerWash, borderWidth: 1, borderColor: dk(th, "#FFE4E6", "line") },
  bannerOk: { backgroundColor: th.s.mint },
});
