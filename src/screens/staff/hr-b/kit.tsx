import React, { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check, ChevronDown, Lock } from "../../../lib/icons";
import { SBadge, SCard, SChips, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { StaffBtn, StaffActions, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { useExport } from "../../../components/staff/useExport";
import { T } from "../../../theme/teacher";

export { SBadge, SCard, SSection, StaffBtn, StaffActions, useRunner, useStaffAsk, useLoad, DateField, TimeField, TextField, Notice, AppText };

/** معرّف المؤسسة النشطة (الموارد البشرية على مستوى المؤسسة). */
export const useOrg = (): string | null => useAuth().active?.orgId ?? null;

export type BadgeTone = "mint" | "amber" | "blue" | "violet" | "danger" | "muted";

/** نص مساعد صغير. */
export const Hint: React.FC<{ children: React.ReactNode; tone?: "muted" | "warn" | "danger" }> = ({ children, tone = "muted" }) => (
  <AppText color={tone === "warn" ? "#9A5B0A" : tone === "danger" ? "#B3261E" : "#6B7F79"} style={{ fontSize: 12, lineHeight: 18 }}>{children}</AppText>
);

/** عنوان وسطر وصف لقسم. */
export const Block: React.FC<{ title: string; desc?: string; children?: React.ReactNode }> = ({ title, desc, children }) => (
  <View style={{ gap: 8 }}>
    <SSection title={title} />
    {desc ? <Hint>{desc}</Hint> : null}
    {children}
  </View>
);

/** شريط تبويبات أفقي. */
export function Tabs<K extends string>({ items, value, onChange, label }: { items: { key: K; label: string; count?: number }[]; value: K; onChange: (v: K) => void; label: string }) {
  return <SChips items={items} value={value} onChange={onChange} label={label} />;
}

/** بطاقات عدّادات قابلة للضغط لتصفية الحالة. */
export function Stats({ items, value, onPick }: { items: { key: string; label: string; n: number }[]; value: string; onPick: (k: string) => void }) {
  return (
    <View style={st.stats}>
      {items.map((i) => (
        <Pressable key={i.key} accessibilityRole="button" accessibilityLabel={`${i.label}: ${i.n}`} accessibilityState={{ selected: value === i.key }} onPress={() => onPick(value === i.key ? "" : i.key)} style={[st.stat, value === i.key && st.statOn]}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 20, lineHeight: 26 }}>{String(i.n)}</AppText>
          <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 16 }} numberOfLines={2}>{i.label}</AppText>
        </Pressable>
      ))}
    </View>
  );
}

/** حقل اختيار بورقة سفلية (بديل عن select). */
export function Pick({ label, value, options, onChange, placeholder }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value);
  return (
    <View style={{ gap: 6 }}>
      <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${cur?.label ?? placeholder ?? "اختر"}`} onPress={() => setOpen(true)} style={st.pick}>
        <AppText weight="semibold" color={cur ? T.ink : "#8A9697"} style={{ flex: 1, fontSize: 14, textAlign: "right" }} numberOfLines={1}>{cur?.label ?? placeholder ?? "اختر"}</AppText>
        <ChevronDown size={18} color="#0F5145" />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel="إغلاق">
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.grab} />
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24 }}>{label}</AppText>
            <ScrollView style={{ flexGrow: 0, maxHeight: 420 }}>
              {options.map((o) => {
                const on = o.value === value;
                return (
                  <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { onChange(o.value); setOpen(false); }} style={[st.opt, on && st.optOn]}>
                    <AppText weight={on ? "bold" : "medium"} color={on ? "#0F5145" : T.ink} style={{ flex: 1, fontSize: 14, textAlign: "right" }}>{o.label}</AppText>
                    {on ? <Check size={18} color="#0F5145" /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <StaffBtn title="إغلاق" variant="secondary" onPress={() => setOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/** تبديل ثنائي (نعم/لا) كصف قابل للضغط. */
export const Toggle: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }> = ({ label, value, onChange, disabled }) => (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value, disabled }} disabled={disabled} onPress={() => onChange(!value)} style={[st.toggle, value && st.toggleOn, disabled && { opacity: 0.55 }]}>
    <View style={[st.box, value && st.boxOn]}>{value ? <Check size={14} color="#FFFFFF" /> : null}</View>
    <AppText weight="medium" color={T.ink} style={{ flex: 1, fontSize: 13.5, textAlign: "right" }}>{label}</AppText>
  </Pressable>
);

/** نموذج في ورقة سفلية بدل صفحات/نوافذ النظام. */
export function FormSheet({ open, title, desc, onClose, onSubmit, submitLabel = "حفظ", busy, canSubmit = true, children }: { open: boolean; title: string; desc?: string; onClose: () => void; onSubmit: () => void; submitLabel?: string; busy?: boolean; canSubmit?: boolean; children: React.ReactNode }) {
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel="إغلاق">
          <Pressable style={[st.sheet, { maxHeight: "90%" }]} onPress={() => undefined}>
            <View style={st.grab} />
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24 }}>{title}</AppText>
            {desc ? <Hint>{desc}</Hint> : null}
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingBottom: 4 }}>{children}</ScrollView>
            <StaffActions>
              <StaffBtn title={submitLabel} disabled={busy || !canSubmit} onPress={onSubmit} />
              <StaffBtn title="إلغاء" variant="secondary" onPress={onClose} />
            </StaffActions>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** صفحة قسم HR: تحمّل القدرات من الخادم (نفس RPC الويب) وتعرض حالات غير مفعّل / لا صلاحية / خطأ. */
export function HrPage<C>({ title, subtitle, onBack, load, locked, allowed, children }: { title: string; subtitle?: string; onBack: () => void; load: (org: string) => Promise<C>; locked?: (c: C) => boolean; allowed: (c: C) => boolean; children: (c: C, reload: () => void, org: string) => React.ReactNode }) {
  const org = useOrg();
  const q = useLoad(() => (org ? load(org) : Promise.resolve(null as unknown as C)), [org]);
  const c = q.data;
  return (
    <SSubPage title={title} subtitle={subtitle} onBack={onBack} refreshing={q.loading && !!c} onRefresh={q.reload}>
      {!org ? <DataState empty emptyTitle="لا توجد مؤسسة مرتبطة بحسابك" emptyHint="هذا القسم يعمل على مستوى المؤسسة." />
        : q.loading && !c ? <DataState loading />
        : q.error || !c ? <DataState error onRetry={q.reload} />
        : locked?.(c) ? <Locked title="غير مفعّل لمؤسستك" text="هذا القسم معلّق من مالك المنصة. بياناته محفوظة، ويعود الوصول عند إعادة تفعيله." />
        : !allowed(c) ? <Locked title="ليست لديك صلاحية لهذه الصفحة في السياق الحالي." text="بدّل الدور أو المدرسة من حسابك." />
        : children(c, q.reload, org)}
    </SSubPage>
  );
}

export const Locked: React.FC<{ title: string; text: string }> = ({ title, text }) => (
  <SCard>
    <View style={{ alignItems: "center", gap: 8, paddingVertical: 18 }}>
      <Lock size={28} color="#6B7F79" />
      <AppText weight="extrabold" color={T.ink} align="center" style={{ fontSize: 14.5 }}>{title}</AppText>
      <Hint>{text}</Hint>
    </View>
  </SCard>
);

/** قائمة محمَّلة بنفس حالات StaffList مع إعادة تحميل يدوية. */
export const ReadOnlyNote: React.FC<{ children?: React.ReactNode }> = ({ children }) => <Notice tone="info">{children ?? "عرض فقط."}</Notice>;

export const toneOf = (s: string): BadgeTone => (s === "approved" || s === "active" || s === "paid" || s === "posted" || s === "closed" || s === "present" || s === "available" ? "mint" : s.startsWith("pending") || s === "late" || s === "incomplete" || s === "requested" || s === "draft" || s === "expiring" || s === "finance_review" || s === "assigned" ? "amber" : s === "rejected" || s === "returned" || s === "absent" || s === "lost" || s === "damaged" ? "danger" : "muted");

const st = StyleSheet.create({
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  stat: { minWidth: "30%", flexGrow: 1, flexBasis: "30%", backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1.5, borderColor: "#E6EFEB", padding: 10, gap: 2 },
  statOn: { borderColor: "#0F5145", backgroundColor: "#F3FAF7" },
  pick: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: "#D6E3DD", backgroundColor: "#F7FAF9", paddingHorizontal: 12 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD" },
  opt: { minHeight: 46, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, borderRadius: 12 },
  optOn: { backgroundColor: "#EAF6F1" },
  toggle: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: "#D6E3DD", backgroundColor: "#FFFFFF", paddingHorizontal: 12 },
  toggleOn: { borderColor: "#0F5145", backgroundColor: "#EAF6F1" },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: "#B7C8C1", alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
});

/** تصدير جدول (Excel / PDF / CSV) بنفس أعمدة الويب؛ يظهر فقط عند وجود صلاحية التصدير وصفوف. */
export const ExportBar: React.FC<{ title: string; head: string[]; rows: (string | number | null | undefined)[][]; notes?: string[]; show?: boolean; label?: string }> = ({ title, head, rows, notes, show = true, label = "تصدير" }) => {
  const { exportTable, node } = useExport();
  if (!show || !rows.length) return null;
  return <><StaffActions><StaffBtn title={label} variant="ghost" onPress={() => void exportTable(title, head, rows.map((r) => r.map((v) => (v === null || v === undefined ? "" : v))), notes)} /></StaffActions>{node}</>;
};
