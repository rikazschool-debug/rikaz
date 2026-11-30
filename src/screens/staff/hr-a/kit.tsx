import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import React, { useMemo } from "react";
import { useExport } from "../../../components/staff/useExport";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { SBadge, SCard } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { AppText, Notice } from "../../../components/ui";
import { ChevronDown } from "../../../lib/icons";
import { StaffActions, StaffBtn } from "../../../components/staff/StaffKit";
import { t as tr, localeOf } from "../../../i18n";

/** عزل الأرقام والجوال والهوية داخل نص عربي. */
export const ltr = (s: string | number | null | undefined) => (s === null || s === undefined || s === "" ? "—" : `\u2066${s}\u2069`);
export const day = (s?: string | null) => (s ? s.slice(0, 10) : "");
export const stamp = (s?: string | null) => (s ? s.slice(0, 16).replace("T", " ") : "");
export const ridayh = (s: string) => new Intl.DateTimeFormat(localeOf(), { timeZone: "Asia/Riyadh", dateStyle: "short", timeStyle: "short" }).format(new Date(s));

/** حقل اختيار بورقة سفلية (بدل القوائم المنسدلة). */
export function PickField({ label, value, options, onChange, placeholder }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; placeholder?: string }) {
  const th = useTheme(); const st = use_st(th);
  const [choose, node] = useChoose();
  const cur = options.find((o) => o.value === value);
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" color={dk(th, "#0F2A25", "fg")}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={tr("wp9.999", { p0: label, p1: cur?.label ?? tr("wp9.406") })} onPress={() => choose(label, options.map((o) => o.value), onChange, labelOf, value)} style={st.pick}>
        <AppText weight="semibold" color={cur ? dk(th, "#0F2A25", "fg") : dk(th, "#8A9697", "fg")} style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>{cur?.label ?? placeholder ?? tr("wp9.406")}</AppText>
        <ChevronDown size={18} color={dk(th, "#0F5145", "fg")} />
      </Pressable>
      {node}
    </View>
  );
}

/** مفتاح تشغيل بعنوان. */
export const Toggle: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }> = ({ label, value, onChange, disabled }) => { const th = useTheme(); const st = use_st(th); return (
  <View style={st.toggle}>
    <AppText weight="medium" color={dk(th, "#0F2A25", "fg")} style={{ flex: 1, fontSize: 13.5, lineHeight: 21 }}>{label}</AppText>
    <Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={label} trackColor={{ true: dk(th, "#0F5145", "fg"), false: dk(th, "#D6E3DD", "fg") }} />
  </View>
); };

/** بطاقات أرقام قابلة للضغط للتصفية. */
export const Tiles: React.FC<{ items: { key: string; label: string; n: number; warn?: boolean }[]; value?: string; onPick: (k: string) => void }> = ({ items, value, onPick }) => { const th = useTheme(); const st = use_st(th); return (
  <View style={st.tiles}>
    {items.map((x) => (
      <Pressable key={x.key} accessibilityRole="button" accessibilityLabel={`${x.label}: ${x.n}`} onPress={() => onPick(x.key)} style={[st.tile, value === x.key && st.tileOn]}>
        <AppText weight="extrabold" color={x.warn && x.n ? dk(th, "#9A5B0A", "fg") : th.s.ink} style={{ fontSize: 20, lineHeight: 26 }}>{String(x.n)}</AppText>
        <AppText color={th.s.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{x.label}</AppText>
      </Pressable>
    ))}
  </View>
); };

/** حالات الوحدة قبل العرض: تحميل، خطأ، غير مفعّلة، لا صلاحية. */
export function HrGate({ loading, error, onRetry, locked, forbidden, lockedHint, missing, children }: { loading: boolean; error: boolean; onRetry: () => void; missing?: boolean; locked?: boolean; forbidden?: boolean; lockedHint?: string; children: React.ReactNode }) {
  if (loading) return <DataState loading />;
  if (error || missing) return <DataState error onRetry={onRetry} />;
  if (locked) return <DataState empty emptyTitle={tr("wp9.1000")} emptyHint={lockedHint ?? tr("wp9.682")} />;
  if (forbidden) return <DataState empty emptyTitle={tr("wp9.683")} emptyHint={tr("wp9.684")} />;
  return <>{children}</>;
}

export const ViewOnly: React.FC = () => <Notice tone="info">{tr("wp9.1189")}</Notice>;

/** بطاقة نموذج: عنوان وحقول وأزرار. */
export const FormCard: React.FC<{ title: string; hint?: string; children: React.ReactNode; actions?: React.ReactNode }> = ({ title, hint, children, actions }) => { const th = useTheme(); const st = use_st(th); return (
  <SCard>
    <View style={{ gap: 12 }}>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 15, lineHeight: 23 }}>{title}</AppText>
      {hint ? <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{hint}</AppText> : null}
      {children}
      {actions ? <View style={st.actions}>{actions}</View> : null}
    </View>
  </SCard>
); };

/** سطر تفصيلي: عنوان صغير وقيمة. */
export const Line: React.FC<{ k: string; v?: React.ReactNode }> = ({ k, v }) => { const th = useTheme(); const st = use_st(th); return (
  <View style={st.line}>
    <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{k}</AppText>
    <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{v === undefined || v === null || v === "" ? "—" : v}</AppText>
  </View>
); };

export const Hint: React.FC<{ children: React.ReactNode; tone?: "warn" | "danger" }> = ({ children, tone }) => { const th = useTheme(); return (
  <AppText color={tone === "danger" ? dk(th, "#B3261E", "fg") : tone === "warn" ? dk(th, "#9A5B0A", "fg") : dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{children}</AppText>
); };

/** سجل الإجراءات: سطر لكل حدث. */
export const EventLog: React.FC<{ title?: string; rows: { at: string; label: string; by?: string | null; reason?: string | null }[] }> = ({ title = tr("wp9.1001"), rows }) => { const th = useTheme(); return rows.length ? (
    <SCard>
      <View style={{ gap: 6 }}>
        <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 13.5 }}>{title}</AppText>
        {rows.map((e, i) => <Hint key={i}>{ltr(stamp(e.at))} · {e.label}{e.by ? ` · ${e.by}` : ""}{e.reason ? ` — ${e.reason}` : ""}</Hint>)}
      </View>
    </SCard>
  ) : null; };

export const Badge = SBadge;
export { StaffBtn };

/** زوج أزرار حفظ/إلغاء. */
export const SaveCancel: React.FC<{ onSave: () => void; onCancel: () => void; busy?: boolean; saveLabel?: string; disabled?: boolean }> = ({ onSave, onCancel, busy, saveLabel = tr("wp9.494"), disabled }) => (
  <>
    <StaffBtn title={saveLabel} onPress={onSave} disabled={busy || disabled} />
    <StaffBtn title={tr("wp9.217")} variant="secondary" onPress={onCancel} disabled={busy} />
  </>
);

const mk_st = (th: Theme) => StyleSheet.create({
  pick: { minHeight: 48, borderRadius: 16, borderWidth: 1, borderColor: dk(th, "#D6E3DD", "line"), backgroundColor: dk(th, "#FFFFFF", "bg"), paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { flexGrow: 1, flexBasis: "30%", minWidth: 96, borderRadius: 18, backgroundColor: dk(th, "#FFFFFF", "bg"), borderWidth: 1, borderColor: dk(th, "#E3EEE9", "line"), paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
  tileOn: { borderColor: dk(th, "#0F5145", "line"), backgroundColor: dk(th, "#F1FAF6", "bg") },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  line: { gap: 1 },
});
const use_st = (th: Theme) => useMemo(() => mk_st(th), [th]);

/** تصدير جدول (Excel / PDF / CSV) عبر ورقة اختيار الصيغة؛ نفس الأعمدة والبيانات كتصدير الويب. */
export const ShareText: React.FC<{ title: string; header: string[]; rows: (string | number | null | undefined)[][]; label?: string }> = ({ title, header, rows, label = tr("wp9.1002") }) => {
  const { exportTable, node } = useExport();
  if (!rows.length) return null;
  const clean = rows.map((r) => r.map((v) => (v === null || v === undefined || v === "" ? "-" : v)));
  return <><StaffActions><StaffBtn title={label} variant="ghost" onPress={() => void exportTable(title, header, clean)} /></StaffActions>{node}</>;
};
