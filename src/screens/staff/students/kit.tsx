import React, { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check, X } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffActions, StaffBtn } from "../../../components/staff/StaffKit";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { TAG_COLORS, type Opt, type Tag } from "../../../api/staff-students";

import { tr } from "../../../i18n/tr";
/** عزل الأرقام داخل النص العربي (LTR). */
export const ltr = (v: unknown) => `\u2066${v ?? "—"}\u2069`;

/** ورقة سفلية عامة لنماذج الأقسام (بدل نوافذ النظام). */
export const Sheet: React.FC<{ visible: boolean; title: string; subtitle?: string; onClose: () => void; children: React.ReactNode; tall?: boolean }> = ({ visible, title, subtitle, onClose, children, tall }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr("wp5.students-kit.1")}>
        <Pressable style={[st.sheet, tall && { height: "92%" }]} onPress={() => undefined}>
          <View style={st.grab} />
          <View style={st.head}>
            <View style={{ flex: 1 }}>
              <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16, lineHeight: 24 }}>{title}</AppText>
              {subtitle ? <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{subtitle}</AppText> : null}
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={tr("wp5.students-kit.1")} hitSlop={10} style={st.x}><X size={18} color={dk(th, "#4E6760", "fg")} /></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  </Modal>
); };

/** صف تبديل (مربع اختيار) بنص عربي. */
export const Toggle: React.FC<{ label: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }> = ({ label, on, onChange, disabled }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled }} disabled={disabled} onPress={() => onChange(!on)} style={[st.toggle, on && st.toggleOn]}>
    <View style={[st.box, on && st.boxOn]}>{on ? <Check size={14} color={dk(th, "#FFFFFF", "fg")} /> : null}</View>
    <AppText weight={on ? "bold" : "medium"} color={on ? th.x.link : th.s.ink} style={{ fontSize: 13.5, flex: 1 }}>{label}</AppText>
  </Pressable>
); };

/** ترقيم الصفحات (السابق/التالي) كما في crud-page. */
export const Pager: React.FC<{ page: number; count: number; size: number; onPage: (p: number) => void }> = ({ page, count, size, onPage }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const pages = Math.max(1, Math.ceil(count / size));
  if (pages <= 1) return null;
  return (
    <View style={st.pager}>
      <StaffBtn title={tr("wp5.students-kit.2")} variant="secondary" disabled={page === 0} onPress={() => onPage(page - 1)} />
      <AppText weight="bold" color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.students-kit.3", { v0: page + 1, pages })}</AppText>
      <StaffBtn title={tr("wp5.students-kit.4")} variant="secondary" disabled={page >= pages - 1} onPress={() => onPage(page + 1)} />
    </View>
  );
};

const HEX = Object.fromEntries(TAG_COLORS.map((c) => [c.key, c.hex]));
/** شريحة وسم بلون نقطة الوسم. */
export const TagChip: React.FC<{ tag: Pick<Tag, "name" | "color">; onRemove?: () => void }> = ({ tag, onRemove }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <Pressable disabled={!onRemove} onPress={onRemove} accessibilityRole={onRemove ? "button" : undefined} accessibilityLabel={onRemove ? tr("wp5.students-kit.5", { name: tag.name }) : tag.name} style={st.tag}>
    <View style={[st.dot, { backgroundColor: HEX[tag.color] ?? dk(th, "#64748B", "bg") }]} />
    <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 12 }}>{tag.name}</AppText>
    {onRemove ? <X size={12} color={th.x.subtitle} /> : null}
  </Pressable>
); };
export const TagRow: React.FC<{ tags: Pick<Tag, "name" | "color">[] }> = ({ tags }) => { const st = useThemedStyles(mk_st); return (tags.length ? <View style={st.tagRow}>{tags.map((t, i) => <TagChip key={`${t.name}${i}`} tag={t} />)}</View> : null); };

/** اختيار متعدد في ورقة سفلية (فلاتر المرحلة/الصف/الشعبة/الوسوم). */
export const MultiPick: React.FC<{ label: string; options: Opt[]; value: string[]; onChange: (v: string[]) => void; empty?: string }> = ({ label, options, value, onChange, empty }) => { const th = useTheme(); const st = useThemedStyles(mk_st); 
  const [open, setOpen] = useState(false);
  const names = value.map((v) => options.find((o) => o.value === v)?.label ?? v);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${names.join(tr("wp5.students-kit.9")) || tr("wp5.students-kit.10")}`} onPress={() => setOpen(true)} style={[st.pick, value.length > 0 && st.pickOn]}>
        <AppText weight="semibold" color={value.length ? th.x.link : dk(th, "#4E6760", "fg")} numberOfLines={1} style={{ fontSize: 12.5 }}>{value.length ? tr("wp5.students-kit.7", { label, v1: names.length > 1 ? tr("wp5.students-kit.6", { length: names.length }) : names[0] }) : tr("wp5.students-kit.8", { label })}</AppText>
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        {options.length === 0 ? <AppText color={th.s.text2} style={{ fontSize: 13 }}>{empty ?? tr("wp5.students-kit.11")}</AppText> : options.map((o) => (
          <Toggle key={o.value} label={o.label} on={value.includes(o.value)} onChange={(on) => onChange(on ? [...value, o.value] : value.filter((x) => x !== o.value))} />
        ))}
        <StaffActions>
          <StaffBtn title={tr("wp5.students-kit.12")} onPress={() => setOpen(false)} />
          {value.length ? <StaffBtn title={tr("wp5.students-kit.13")} variant="secondary" onPress={() => onChange([])} /> : null}
        </StaffActions>
      </Sheet>
    </>
  );
};

/** نص صغير للقيمة مع عنوانها (حقل في بطاقة). */
export const KV: React.FC<{ k: string; v: unknown; isLtr?: boolean }> = ({ k, v, isLtr }) => { const th = useTheme(); return (
  <View style={{ minWidth: "46%", flexGrow: 1 }}>
    <AppText color={th.x.subtitle} style={{ fontSize: 11.5, lineHeight: 17 }}>{k}</AppText>
    <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13, lineHeight: 19 }}>{v ? (isLtr ? ltr(v) : String(v)) : "—"}</AppText>
  </View>
); };
export const Panel: React.FC<{ title?: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => { const th = useTheme(); const st = useThemedStyles(mk_st); return (
  <View style={st.panel}>
    {title ? <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14, lineHeight: 21 }}>{title}{hint ? <AppText color={th.x.subtitle} style={{ fontSize: 11.5 }}>{`  ${hint}`}</AppText> : null}</AppText> : null}
    {children}
  </View>
); };
export const Flags: React.FC<{ items: { label: string; tone?: "mint" | "muted" | "danger" | "amber" | "blue" }[] }> = ({ items }) => { const st = useThemedStyles(mk_st); return (<View style={st.tagRow}>{items.map((i) => <SBadge key={i.label} label={i.label} tone={i.tone ?? "muted"} />)}</View>); };

const mk_st = (th: Theme) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: (th.isDark ? th.c.overlay : "rgba(15,42,37,0.45)"), justifyContent: "flex-end" },
  sheet: { backgroundColor: th.s.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, maxHeight: "92%", gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: dk(th, "#D6E3DD", "bg") },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  x: { width: 34, height: 34, borderRadius: 17, backgroundColor: th.s.canvas, alignItems: "center", justifyContent: "center" },
  toggle: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: th.s.canvas },
  toggleOn: { backgroundColor: dk(th, "#DDF1EB", "bg") },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: dk(th, "#B9CEC6", "line"), alignItems: "center", justifyContent: "center", backgroundColor: th.s.surface },
  boxOn: { backgroundColor: th.s.primary, borderColor: th.s.primary },
  pager: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  tag: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, height: 28, borderRadius: 14, backgroundColor: th.s.canvas },
  dot: { width: 8, height: 8, borderRadius: 4 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pick: { height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: th.s.canvas, justifyContent: "center", maxWidth: 220 },
  pickOn: { backgroundColor: dk(th, "#DDF1EB", "bg") },
  panel: { backgroundColor: dk(th, "#F8FBFA", "bg"), borderRadius: 20, padding: 14, gap: 10 },
});

export const studentPresenceL = (s: unknown) => (s === "active" ? tr("wp5.students.x.present") : typeof s === "string" && ["transferred", "graduated", "withdrawn"].includes(s) ? tr("wp5.students.x.absent") : "—");
export const studentReadinessL = (r: Record<string, unknown>) => { const m: string[] = []; if (!r["national_id"]) m.push(tr("wp5.students.x.natId")); if (!r["csmart_no"]) m.push(tr("wp5.students.x.csmart")); if (r["status"] && r["status"] !== "active") m.push(tr("wp5.students.x.statusIrr")); return m; };
export const studentStatusOpts = (): { value: string; label: string }[] => [{ value: "active", label: tr("wp5.students.x.stActive") }, { value: "transferred", label: tr("wp5.students.x.stTransferred") }, { value: "graduated", label: tr("wp5.students.x.stGraduated") }, { value: "withdrawn", label: tr("wp5.students.x.stWithdrawn") }];
