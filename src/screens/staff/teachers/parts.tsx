import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check, ChevronDown } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { fetchPresence, type Presence } from "../../../api/staff-teachers";
import { lastSeenText } from "../../../hooks/usePresence";
import type { StaffTone } from "../../../components/staff/StaffKit";
import { t as tr } from "../../../i18n";

/** ورقة سفلية عامة للنماذج (بدل النوافذ المنبثقة للنظام). */
export const FormSheet: React.FC<{ visible: boolean; title: string; onClose: () => void; children: React.ReactNode }> = ({ visible, title, onClose, children }) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={st.fill}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr("w11.3")}>
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color="#0F2A25" style={st.title}>{title}</AppText>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingBottom: 4 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  </Modal>
);

export type FilterOpt = { value: string; label: string };
/** زر فلتر يفتح ورقة اختيار (متعدد أو مفرد) مع «الكل»/«مسح». */
export const FilterButton: React.FC<{ label: string; options: FilterOpt[]; value: string[]; multi?: boolean; onChange: (v: string[]) => void }> = ({ label, options, value, multi, onChange }) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(value);
  useEffect(() => { if (open) setDraft(value); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = value.length > 0;
  const names = options.filter((o) => value.includes(o.value)).map((o) => o.label);
  const toggle = (v: string) => { if (!multi) { onChange([v]); setOpen(false); return; } setDraft((d) => (d.includes(v) ? d.filter((x) => x !== v) : [...d, v])); };
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}${on ? `: ${names.join("، ")}` : ""}`} onPress={() => setOpen(true)} style={[st.fbtn, on && st.fbtnOn]}>
        <ChevronDown size={14} color={on ? "#0F5145" : "#4E6760"} />
        <AppText weight="bold" color={on ? "#0F5145" : "#4E6760"} numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 18, maxWidth: 160 }}>{label}{on ? ` · ${multi && names.length > 1 ? `${names.length}` : names[0]}` : ""}</AppText>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel={tr("w11.3")}>
          <Pressable style={[st.sheet, { maxHeight: "75%" }]} onPress={() => undefined}>
            <View style={st.grab} />
            <AppText weight="extrabold" color="#0F2A25" style={st.title}>{label}</AppText>
            <ScrollView style={{ flexGrow: 0 }}>
              {options.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13, paddingVertical: 10 }}>{tr("w11.1248")}</AppText> : null}
              {options.map((o) => {
                const sel = (multi ? draft : value).includes(o.value);
                return (
                  <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: sel }} onPress={() => toggle(o.value)} style={[st.row, sel && st.rowOn]}>
                    <AppText weight={sel ? "bold" : "medium"} color={sel ? "#0F5145" : "#0F2A25"} style={{ fontSize: 14.5, flex: 1, textAlign: "right" }}>{o.label}</AppText>
                    {sel ? <Check size={18} color="#0F5145" /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={st.actions}>
              {multi ? <Pressable accessibilityRole="button" onPress={() => { onChange(draft); setOpen(false); }} style={[st.btn, { backgroundColor: "#0F5145" }]}><AppText weight="bold" color="#FFFFFF" style={st.btnT}>{tr("w11.1143")}</AppText></Pressable> : null}
              <Pressable accessibilityRole="button" onPress={() => { onChange([]); setOpen(false); }} style={[st.btn, { backgroundColor: "#E6F3EE" }]}><AppText weight="bold" color="#0F5145" style={st.btnT}>{tr("w11.1249")}</AppText></Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

/** شارات حالة الاتصال (edu_staff_presence): الخادم يحدد الاتصال. */
export function presenceChips(p: Presence | undefined): { label: string; tone: StaffTone }[] {
  if (!p) return [{ label: tr("w11.1250"), tone: "muted" }];
  return p.online ? [{ label: tr("w11.570"), tone: "mint" }] : [{ label: tr("w11.1251"), tone: "muted" }, { label: lastSeenText(p.last_seen), tone: "muted" }];
}

/** حالة الاتصال تُحدَّث كل 30 ثانية كما في الويب. */
export function usePresenceMap(school: string): Map<string, Presence> | null {
  const [m, setM] = useState<Map<string, Presence> | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => fetchPresence(school).then((x) => alive && setM(x)).catch(() => undefined);
    load();
    const t = setInterval(load, 30000);
    return () => { alive = false; clearInterval(t); };
  }, [school]);
  return m;
}

/** عزل الأرقام داخل النص العربي. */
export const ltr = (v: string | null | undefined) => (v ? `\u2066${v}\u2069` : "—");
/** localPhone في الويب: 9665XXXXXXXX ← 05XXXXXXXX. */
export const localPhone = (p: string | null | undefined) => (p && /^9665\d{8}$/.test(p) ? "0" + p.slice(3) : p ?? "");


const st = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD" },
  title: { fontSize: 16, lineHeight: 24, textAlign: "right" },
  row: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, borderRadius: 16, marginBottom: 6, backgroundColor: "#F3F9F6" },
  rowOn: { backgroundColor: "#DDF1EB" },
  fbtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D6E3DD" },
  fbtnOn: { backgroundColor: "#DDF1EB", borderColor: "#0F5145" },
  actions: { flexDirection: "row", gap: 8 },
  btn: { minHeight: 40, paddingHorizontal: 18, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  btnT: { fontSize: 13, lineHeight: 20 },
});
