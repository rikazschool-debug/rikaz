/**
 * أدوات واجهة مشتركة لمسار ws/09 (care): تُبنى فوق StaffKit والنظام الحالي فقط.
 * منتقي اختيار بورقة سفلية (بدل select)، مفتاح تبديل، حقل نص، ورقة سفلية للتفاصيل، شبكة حقائق، عدّاد، شريط تقدم.
 */
import React from "react";
import { Linking, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check as CheckIcon, type LucideIcon } from "../../../lib/icons";
import { SCard, SWell, SPillTabs, SChips } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { useChoose } from "../../../components/ChoiceSheet";
import { DateField } from "../../../components/DateField";
import { StaffBtn } from "../../../components/staff/StaffKit";
import { useExport, type ExportOpts } from "../../../components/staff/useExport";
import { T } from "../../../theme/teacher";

import { t as tt, useLang } from "../../../i18n";
import { ChevronNext } from "../../../i18n/rtl";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
export { DateField };

/** حقل اختيار من قائمة ثابتة (مفتاح ← تسمية) بورقة سفلية. */
export const Pick: React.FC<{ label: string; value: string; options: Record<string, string>; onChange: (v: string) => void; empty?: string }> = ({ label, value, options, onChange, empty }) => { const th = useTheme(); const T = th.s; const st = React.useMemo(() => mk_st(th), [th]); 
  const [choose, node] = useChoose();
  const keys = [...(empty !== undefined ? [""] : []), ...Object.keys(options)];
  const fmt = (k: string) => (k === "" ? (empty ?? "") : options[k] ?? k);
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" color={T.ink}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => choose(label, keys, onChange, fmt, value)} style={st.pick}>
        <AppText color={value || empty === undefined ? T.ink : T.muted} style={{ fontSize: 14, flex: 1 }} numberOfLines={1}>{value ? fmt(value) : empty ?? tt("common.choose")}</AppText>
        <ChevronNext size={16} color={T.muted} />
      </Pressable>
      {node}
    </View>
  );
};

/** اختيار من قائمة ديناميكية {id,name}. */
export const PickList: React.FC<{ label: string; value: string; items: { id: string; name: string }[]; onChange: (v: string) => void; empty?: string }> = ({ label, value, items, onChange, empty }) => {
  const map: Record<string, string> = {};
  items.forEach((i) => { map[i.id] = i.name; });
  return <Pick label={label} value={value} options={map} onChange={onChange} {...(empty !== undefined ? { empty } : {})} />;
};

/** مفتاح تبديل بنص (مثل خانة اختيار الويب). */
export const Toggle: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }> = ({ label, value, onChange, disabled }) => { const th = useTheme(); const T = th.s; const st = React.useMemo(() => mk_st(th), [th]); return (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value, disabled: !!disabled }} disabled={disabled} onPress={() => onChange(!value)} style={[st.toggle, disabled && { opacity: 0.5 }]}>
    <View style={[st.box, value && st.boxOn]}>{value ? <CheckIcon size={14} color={dk(th, "#FFFFFF", "fg")} /> : null}</View>
    <AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 21, flex: 1 }}>{label}</AppText>
  </Pressable>
); };

/** حقل نص (متعدد الأسطر عند الحاجة). */
export const Fld: React.FC<{ label: string; value: string; onChange: (v: string) => void; multi?: boolean; ltr?: boolean; numeric?: boolean; max?: number; placeholder?: string; hint?: string }> = ({ label, value, onChange, multi, ltr, numeric, max, placeholder, hint }) => (
  <TextField label={label} value={value} onChangeText={onChange} multiline={!!multi} ltr={!!ltr} keyboardType={numeric ? "decimal-pad" : "default"} {...(max ? { maxLength: max } : {})} {...(placeholder ? { placeholder } : {})} {...(hint ? { hint } : {})} />
);

/** بطاقة نموذج داخل الصفحة. */
export const FormBox: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => { const th = useTheme(); const T = th.s; return (
  <SCard>
    <View style={{ gap: 12 }}>
      {title ? <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{title}</AppText> : null}
      {children}
    </View>
  </SCard>
); };

/** عنوان فرعي صغير داخل بطاقة. */
export const Sub: React.FC<{ children: string }> = ({ children }) => { const th = useTheme(); const T = th.s; return <AppText weight="bold" color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{children}</AppText>; };
export const Note: React.FC<{ children: React.ReactNode; tone?: "muted" | "danger" | "amber" }> = ({ children, tone = "muted" }) => { const th = useTheme(); const T = th.s; return (
  <AppText color={tone === "danger" ? T.danger : tone === "amber" ? T.amberText : dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 19 }}>{children}</AppText>
); };

/** شبكة حقائق: تسمية صغيرة وقيمة، تُخفي الفارغ. */
export const Facts: React.FC<{ rows: ([string, string | null | undefined] | false | null)[] }> = ({ rows }) => { const th = useTheme(); const T = th.s; 
  const list = rows.filter((r): r is [string, string | null | undefined] => !!r && !!r[1]);
  if (!list.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {list.map(([k, v]) => (
        <View key={k}>
          <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 11.5, lineHeight: 17 }}>{k}</AppText>
          <AppText color={T.ink} weight="medium" style={{ fontSize: 13.5, lineHeight: 21 }}>{v}</AppText>
        </View>
      ))}
    </View>
  );
};

/** عدّاد رقمي صغير (يمكن أن يكون قابلا للضغط). */
export const Kpi: React.FC<{ icon: LucideIcon; label: string; value: string | number; tone?: "mint" | "amber" | "blue" | "violet" | "danger" | "muted"; onPress?: () => void; hint?: string }> = ({ icon, label, value, tone = "mint", onPress, hint }) => { const th = useTheme(); const T = th.s; const st = React.useMemo(() => mk_st(th), [th]); return (
  <View style={st.kpi}>
    <SCard {...(onPress ? { onPress } : {})} label={`${label}: ${value}`}>
      <View style={{ gap: 6 }}>
        <SWell icon={icon} tone={tone} size={40} />
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 22, lineHeight: 28 }}>{String(value)}</AppText>
        <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{label}</AppText>
        {hint ? <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 11, lineHeight: 16 }}>{hint}</AppText> : null}
      </View>
    </SCard>
  </View>
); };
export const KpiGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => { const th = useTheme(); const st = React.useMemo(() => mk_st(th), [th]); return <View style={st.kpiGrid}>{children}</View>; };

/** شريط تقدم. */
export const Bar: React.FC<{ ratio: number; label: string }> = ({ ratio, label }) => { const th = useTheme(); const st = React.useMemo(() => mk_st(th), [th]); return (
  <View accessibilityLabel={label} style={st.barBg}><View style={[st.barFill, { width: `${Math.max(0, Math.min(1, ratio)) * 100}%` }]} /></View>
); };

/** ورقة سفلية بمحتوى حر. */
export const Sheet: React.FC<{ visible: boolean; title: string; onClose: () => void; children: React.ReactNode }> = ({ visible, title, onClose, children }) => { const th = useTheme(); const T = th.s; const st = React.useMemo(() => mk_st(th), [th]); return (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tt("common.close")}>
      <Pressable style={st.sheet} onPress={() => undefined}>
        <View style={st.grab} />
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24 }}>{title}</AppText>
        <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>{children}</ScrollView>
        <StaffBtn title={tt("common.close")} variant="secondary" onPress={onClose} />
      </Pressable>
    </Pressable>
  </Modal>
); };

export const openLink = (url: string) => { if (/^https?:\/\//i.test(url)) void Linking.openURL(url); };
export const ltr = (s: string | number | null | undefined) => (s === null || s === undefined || s === "" ? "—" : `\u2066${s}\u2069`);
export const fmtDateTime = (iso: string) => { try { return new Date(iso).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" }); } catch { return iso; } };
export const fmtDay = (iso: string) => { try { return new Date(iso).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "medium", timeZone: "Asia/Riyadh" }); } catch { return iso; } };

/** حالة «عرض فقط» الموحدة. */
export const VIEW_ONLY = "عرض فقط";
export const viewOnly = () => tt("wp6.1170");

/** تبويبات care: شرائح في الإنجليزية عند كثرة العناصر، وحبوب في العربية. */
export function CareTabs<K extends string>(props: { items: { key: K; label: string; dot?: boolean }[]; value: K; onChange: (v: K) => void; label: string }) {
  const lang = useLang();
  return lang === "en" && props.items.length > 4 ? <SChips {...props} /> : <SPillTabs {...props} />;
}

const mk_st = (th: Theme) => { const T = th.s;  return StyleSheet.create({
  pick: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: dk(th, "#E2E8F0", "line"), backgroundColor: dk(th, "#FFFFFF", "bg"), flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: dk(th, "#B9CBC4", "line"), alignItems: "center", justifyContent: "center", backgroundColor: dk(th, "#FFFFFF", "bg") },
  boxOn: { backgroundColor: dk(th, "#0F5145", "bg"), borderColor: dk(th, "#0F5145", "line") },
  kpi: { width: "48%", flexGrow: 1 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  barBg: { height: 8, borderRadius: 4, backgroundColor: dk(th, "#E6F3EE", "bg"), overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4, backgroundColor: dk(th, "#0F5145", "bg") },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: dk(th, "#FFFFFF", "bg"), borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: dk(th, "#D6E3DD", "bg") },
}); };

/** تصدير جدول عبر ورقة اختيار الصيغة (Excel / PDF / CSV)؛ نفس الأعمدة والصفوف كالويب. */
export function useCareExport(): { shareTable: (title: string, filters: string[], headers: string[], rows: (string | number | null | undefined)[][], note?: string, opts?: ExportOpts) => Promise<void>; node: React.ReactNode } {
  const { exportTable, node } = useExport();
  return { node, shareTable: (title, filters, headers, rows, note, opts) => exportTable(title, headers, rows.map((r) => r.map((c) => c ?? "")), [filters.filter(Boolean).join(" · "), note ?? ""], opts) };
}
