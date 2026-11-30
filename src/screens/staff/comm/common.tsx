import React, { useCallback, useMemo, useState } from "react";
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, ChevronDown, X } from "../../../lib/icons";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn } from "../../../components/staff/StaffKit";
import { errorText } from "../../../hooks/useLoad";
import { SCard } from "../../../components/student/SKit";
import { T } from "../../../theme/teacher";
import { t as tt } from "../../../i18n";
import { getLang, localeOf } from "../../../i18n/core";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { useStartAlign } from "../../../i18n/rtl";
/** تاريخ ووقت بتوقيت الرياض بأرقام لاتينية (نفس ar-SA-u-nu-latn المستعمل في hub.tsx). */
/** تاريخ ووقت بتوقيت الرياض بأرقام لاتينية (نفس ar-SA-u-nu-latn المستعمل في hub.tsx). */
export const dt = (s: string | null | undefined) => (s ? new Date(s).toLocaleString(localeOf(getLang()), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) : "—");
export const dOnly = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString(localeOf(getLang()), { timeZone: "Asia/Riyadh" }) : "");
/** عزل الأرقام داخل النص العربي. */
/** عزل الأرقام داخل النص العربي. */
export const ltr = (s: string | number | null | undefined) => `\u2066${s ?? ""}\u2069`;

export const VIEW_ONLY = tt("ccommon.1");
export const ViewOnly: React.FC<{ text?: string }> = ({ text }) => <Notice tone="info">{text ? `${VIEW_ONLY}: ${text}` : VIEW_ONLY}</Notice>;

/** بطاقة قسم بعنوان (بديل fieldset في الويب). */
/** بطاقة قسم بعنوان (بديل fieldset في الويب). */
export const Block: React.FC<{ title?: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => { const th = useTheme(); const T = th.s; return (
  <SCard>
    <View style={{ gap: 10 }}>
      {title ? <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{title}</AppText> : null}
      {hint ? <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{hint}</AppText> : null}
      {children}
    </View>
  </SCard>
); };

export const Hint: React.FC<{ children: React.ReactNode }> = ({ children }) => { const th = useTheme(); return <AppText color={(th.isDark ? th.x.subtitle : "#6B7F79")} style={{ fontSize: 12, lineHeight: 18 }}>{children}</AppText>; };

/** مفتاح تبديل (بديل مربع الاختيار): صف بنص ومربع علامة. */
/** مفتاح تبديل (بديل مربع الاختيار): صف بنص ومربع علامة. */
export const ToggleRow: React.FC<{ label: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean; radio?: boolean }> = ({ label, on, onChange, disabled, radio }) => { const th = useTheme(); const sa = useStartAlign(); const T = th.s; const st = React.useMemo(() => mk_st(th), [th]); return (
  <Pressable accessibilityRole={radio ? "radio" : "checkbox"} accessibilityState={{ checked: on, disabled: !!disabled }} accessibilityLabel={label} disabled={disabled} onPress={() => onChange(!on)} style={[st.toggle, disabled && { opacity: 0.5 }]}>
    <View style={[st.box, radio && { borderRadius: 11 }, on && st.boxOn]}>{on ? <Check size={14} color={dk(th, "#FFFFFF", "fg")} /> : null}</View>
    <AppText color={T.ink} style={{ flex: 1, fontSize: 13.5, lineHeight: 21, textAlign: sa }}>{label}</AppText>
  </Pressable>
); };

/** شارات اختيار متعدد قصيرة (للخيارات القليلة مثل الأدوار). */
/** شارات اختيار متعدد قصيرة (للخيارات القليلة مثل الأدوار). */
export const CheckChips: React.FC<{ items: { key: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; disabled?: boolean }> = ({ items, value, onChange, disabled }) => { const th = useTheme(); const T = th.s; const st = React.useMemo(() => mk_st(th), [th]); return (
  <View style={st.chips}>
    {items.map((i) => {
      const on = value.includes(i.key);
      return (
        <Pressable key={i.key} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: !!disabled }} accessibilityLabel={i.label} disabled={disabled} onPress={() => onChange(on ? value.filter((x) => x !== i.key) : [...value, i.key])} style={[st.chip, on && st.chipOn, disabled && { opacity: 0.5 }]}>
          <AppText weight={on ? "bold" : "medium"} color={on ? dk(th, "#FFFFFF", "fg") : T.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{i.label}</AppText>
        </Pressable>
      );
    })}
  </View>
); };

/** ورقة سفلية عامة بدل النوافذ المنبثقة. */
/** ورقة سفلية عامة بدل النوافذ المنبثقة. */
export const Sheet: React.FC<{ visible: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }> = ({ visible, title, onClose, children, footer }) => { const th = useTheme(); const sa = useStartAlign(); const T = th.s; const st = React.useMemo(() => mk_st(th), [th]); return (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tt("ccommon.2")}>
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <View style={st.sheetHead}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24, flex: 1, textAlign: sa }}>{title}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={tt("ccommon.2")} onPress={onClose} style={st.x}><X size={18} color={T.text2} /></Pressable>
          </View>
          <ScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {footer}
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  </Modal>
); };

export type PickItem = { id: string; label: string; sub?: string };
/** حقل اختيار متعدد/فردي بورقة سفلية وبحث: يعرض ملخص المحدد. */
/** حقل اختيار متعدد/فردي بورقة سفلية وبحث: يعرض ملخص المحدد. */
export const MultiPick: React.FC<{ label: string; items: PickItem[]; value: string[]; onChange: (v: string[]) => void; single?: boolean; emptyText?: string; searchable?: boolean; disabled?: boolean; onSearch?: (q: string) => void; loading?: boolean }> = ({ label, items, value, onChange, single, emptyText = tt("ccommon.3"), searchable = true, disabled, onSearch, loading }) => { const th = useTheme(); const sa = useStartAlign(); const T = th.s; const st = React.useMemo(() => mk_st(th), [th]); 
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const shown = useMemo(() => (onSearch || !q.trim() ? items : items.filter((i) => `${i.label} ${i.sub ?? ""}`.includes(q.trim()))), [items, q, onSearch]);
  const names = value.map((v) => items.find((i) => i.id === v)?.label).filter(Boolean) as string[];
  const toggle = (id: string) => { if (single) { onChange([id]); setOpen(false); } else onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]); };
  const summary = value.length === 0 ? tt("ccommon.4") : names.length === value.length && names.length <= 2 ? names.join(tt("ccommon.5")) : tt("ccommon.6", { length: value.length });
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label">{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${summary}`} disabled={disabled} onPress={() => setOpen(true)} style={[st.field, disabled && { opacity: 0.5 }]}>
        <AppText weight="semibold" color={value.length ? T.ink : dk(th, "#8A9697", "fg")} style={{ flex: 1, fontSize: 14, textAlign: sa }} numberOfLines={1}>{summary}</AppText>
        <ChevronDown size={18} color={(th.isDark ? th.x.link : "#0F5145")} />
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)} footer={!single ? (
        <View style={st.foot}>
          <StaffBtn title={tt("ccommon.7", { length: value.length })} onPress={() => setOpen(false)} />
          {value.length ? <StaffBtn title={tt("ccommon.8")} variant="ghost" onPress={() => onChange([])} /> : null}
          {shown.length > 1 && !onSearch ? <StaffBtn title={tt("ccommon.9", { length: shown.length })} variant="secondary" onPress={() => onChange([...new Set([...value, ...shown.map((i) => i.id)])])} /> : null}
        </View>
      ) : undefined}>
        {searchable ? (
          <View style={st.search}>
            <TextField label={tt("ccommon.10")} value={q} onChangeText={(t) => { setQ(t); onSearch?.(t); }} placeholder={tt("ccommon.11")} />
          </View>
        ) : null}
        {loading ? <AppText color={T.text2} style={{ padding: 12, textAlign: "center", fontSize: 13 }}>{tt("ccommon.12")}</AppText> : !shown.length ? <AppText color={T.text2} style={{ padding: 12, textAlign: "center", fontSize: 13 }}>{emptyText}</AppText> : shown.map((i) => {
          const on = value.includes(i.id);
          return (
            <Pressable key={i.id} accessibilityRole={single ? "radio" : "checkbox"} accessibilityState={{ checked: on }} accessibilityLabel={i.label} onPress={() => toggle(i.id)} style={[st.pickRow, on && { backgroundColor: dk(th, "#EAF6F1", "bg") }]}>
              <View style={[st.box, single && { borderRadius: 11 }, on && st.boxOn]}>{on ? <Check size={14} color={dk(th, "#FFFFFF", "fg")} /> : null}</View>
              <View style={{ flex: 1 }}>
                <AppText weight={on ? "bold" : "medium"} color={T.ink} style={{ fontSize: 13.5, lineHeight: 21, textAlign: sa }}>{i.label}</AppText>
                {i.sub ? <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17, textAlign: sa }}>{i.sub}</AppText> : null}
              </View>
            </Pressable>
          );
        })}
      </Sheet>
    </View>
  );
};

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;
/** نص المستخدم بأمان: لا يُفسَّر HTML، وروابط http(s) فقط تصير قابلة للضغط (مثل SafeText في الويب). */
/** نص المستخدم بأمان: لا يُفسَّر HTML، وروابط http(s) فقط تصير قابلة للضغط (مثل SafeText في الويب). */
export const SafeText: React.FC<{ text: string }> = ({ text }) => { const th = useTheme(); const sa = useStartAlign(); const T = th.s; return (
  <AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 23, textAlign: sa }} selectable>
    {text.split(URL_RE).map((p, i) => (i % 2 === 1
      ? <Text key={i} style={{ color: (th.isDark ? th.x.link : "#0F5145"), textDecorationLine: "underline" }} onPress={() => void Linking.openURL(p)}>{`\u2066${p}\u2069`}</Text>
      : <Text key={i}>{p}</Text>))}
  </AppText>
); };

/** منفّذ كتابة مثل useRunner لكن رسالة النجاح قد تُبنى من النتيجة (مثل «نُشر إلى N مستلم»). */
/** منفّذ كتابة مثل useRunner لكن رسالة النجاح قد تُبنى من النتيجة (مثل «نُشر إلى N مستلم»). */
export function useRun() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; t: string } | null>(null);
  const run = useCallback(async <R,>(fn: () => Promise<R>, ok: string | ((r: R) => string), after?: (r: R) => void) => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); setMsg({ tone: "success", t: typeof ok === "function" ? ok(r) : ok }); after?.(r); return true; } catch (e) { setMsg({ tone: "error", t: errorText(e) }); return false; } finally { setBusy(false); }
  }, []);
  const node = msg ? <Notice tone={msg.tone}>{msg.t}</Notice> : null;
  return { busy, run, msg, setMsg, node };
}

/** رقم من نص مع إبقاء النص الأصلي (حقل رقمي). */
/** رقم من نص مع إبقاء النص الأصلي (حقل رقمي). */
export const numField = (s: string) => s.replace(/[٠-٩]/g, (c) => String(tt("ccommon.13").indexOf(c))).replace(/[^0-9.]/g, "");

const mk_st = (th: Theme) => { const T = th.s;  return StyleSheet.create({
  toggle: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 36 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: dk(th, "#B7C9C2", "line"), alignItems: "center", justifyContent: "center", backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF") },
  boxOn: { backgroundColor: dk(th, "#0F5145", "bg"), borderColor: dk(th, "#0F5145", "line") },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: dk(th, "#EEF4F1", "bg"), alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: dk(th, "#0F5145", "bg") },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 10, maxHeight: "86%" },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: dk(th, "#D6E3DD", "bg") },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  x: { width: 34, height: 34, borderRadius: 17, backgroundColor: dk(th, "#F1F5F9", "bg"), alignItems: "center", justifyContent: "center" },
  field: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: dk(th, "#E2E8F0", "line"), backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), paddingHorizontal: 12 },
  search: { gap: 4 },
  foot: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 6 },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 46, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12 },
}); };

/** أقسام كل فرع محدد مجمّعة بالفرع مع الأشخاص المرتبطين بكل قسم (مثل DeptPicker في الويب، hub_dept_people). */
/** أقسام كل فرع محدد مجمّعة بالفرع مع الأشخاص المرتبطين بكل قسم (مثل DeptPicker في الويب، hub_dept_people). */
export type DeptRow = { id: string; name: string; school_id: string; school_name: string; people: { user_id: string; name: string; role: string }[] };
export const DeptPicker: React.FC<{ rows: DeptRow[] | null; loading?: boolean; value: string[]; onChange: (v: string[]) => void; roleLabel: (r: string) => string }> = ({ rows, loading, value, onChange, roleLabel }) => { const th = useTheme(); const T = th.s; 
  const [open, setOpen] = useState<string[]>([]);
  if (loading) return <AppText variant="micro" color={T.text2}>{tt("ccommon.14")}</AppText>;
  if (!rows || !rows.length) return <AppText variant="micro" color={T.text2}>{tt("ccommon.15")}</AppText>;
  const byBranch = new Map<string, DeptRow[]>();
  for (const d of rows) byBranch.set(d.school_name, [...(byBranch.get(d.school_name) ?? []), d]);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <View style={{ gap: 8 }} accessibilityLabel={tt("ccommon.16")}>
      {[...byBranch.entries()].map(([branch, ds]) => (
        <View key={branch} style={{ borderWidth: 1, borderColor: T.border, borderRadius: 12, padding: 10, gap: 6 }}>
          <AppText weight="bold" color={T.text2} style={{ fontSize: 12 }}>{branch}</AppText>
          {ds.map((d) => {
            const on = value.includes(d.id), exp = open.includes(d.id), people = d.people ?? [];
            return (
              <View key={d.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={tt("ccommon.17", { name: d.name, branch })} onPress={() => toggle(d.id)} hitSlop={8}
                    style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: on ? T.primary : T.border, backgroundColor: on ? T.primary : (th.isDark ? th.s.surface : "#fff"), alignItems: "center", justifyContent: "center" }}>
                    {on ? <Check size={14} color={dk(th, "#fff", "fg")} /> : null}
                  </Pressable>
                  <Pressable onPress={() => setOpen(exp ? open.filter((x) => x !== d.id) : [...open, d.id])} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32 }}>
                    <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{d.name}</AppText>
                    <AppText variant="micro" color={T.text2} style={{ flex: 1 }}>{tt("ccommon.18", { v1: ltr(people.length) })}</AppText>
                    <ChevronDown size={16} color={T.text2} style={exp ? { transform: [{ rotate: "180deg" }] } : undefined} />
                  </Pressable>
                </View>
                {exp ? (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginStart: 32, marginTop: 6 }}>
                    {!people.length ? <AppText variant="micro" color={T.text2}>{tt("ccommon.19")}</AppText>
                      : people.map((p) => <View key={p.user_id} style={{ backgroundColor: dk(th, "#EEF2F0", "bg"), borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 }}><AppText variant="micro" color={T.ink}>{p.name} · {roleLabel(p.role)}</AppText></View>)}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
};

/** نقطة حضور + نص (متصل / آخر ظهور) كما في PresenceBadge بالويب. */
/** نقطة حضور + نص (متصل / آخر ظهور) كما في PresenceBadge بالويب. */
export const PresenceChip: React.FC<{ p?: { online: boolean; last_seen: string | null }; text: (p: { online: boolean; last_seen: string | null }) => string }> = ({ p, text }) => { const th = useTheme(); const T = th.s; 
  if (!p) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }} accessibilityLabel={text(p)}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: p.online ? dk(th, "#18A058", "bg") : dk(th, "#B7C4BF", "bg") }} />
      <AppText variant="micro" color={p.online ? dk(th, "#18A058", "fg") : T.text2} weight={p.online ? "bold" : undefined}>{text(p)}</AppText>
    </View>
  );
};
