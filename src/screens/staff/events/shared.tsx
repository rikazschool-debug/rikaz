import React, { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { ChevronDown } from "../../../lib/icons";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { useChoose } from "../../../components/ChoiceSheet";
import { SPillTabs } from "../../../components/student/SKit";
import { T } from "../../../theme/teacher";
import { ACCEPT, joinLocal, splitLocal, tableText, visibleFields } from "../../../lib/staffCaps.events";
import { pickPeople, pickFacets, type Answers, type Field, type Person } from "../../../api/staff-events";
import { DataState } from "../../../components/StudentKit";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { pickDocuments, pickImages, type PickedFile } from "../../shared/ChatMedia";

/** مفتاح تبديل (لا يوجد checkbox في StaffKit). */
export const Toggle: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }> = ({ label, value, onChange, hint, disabled }) => (
  <Pressable accessibilityRole="switch" accessibilityState={{ checked: value, disabled: !!disabled }} accessibilityLabel={label} disabled={disabled} onPress={() => onChange(!value)} style={[s.tog, disabled && { opacity: 0.5 }]}>
    <View style={{ flex: 1 }}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{label}</AppText>
      {hint ? <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{hint}</AppText> : null}
    </View>
    <View style={[s.track, value && s.trackOn]}><View style={[s.knob, value && s.knobOn]} /></View>
  </Pressable>
);

/** حقل اختيار من ورقة سفلية. */
export const PickField: React.FC<{ label: string; value: string; options: string[]; onChange: (v: string) => void; fmt?: (v: string) => string; placeholder?: string; disabled?: boolean }> = ({ label, value, options, onChange, fmt, placeholder = "اختر", disabled }) => {
  const [choose, node] = useChoose();
  return (
    <View style={{ gap: 6 }}>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{label}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={() => choose(label, options, onChange, fmt, value)} style={[s.pick, disabled && { opacity: 0.5 }]}>
        <AppText color={value ? T.ink : "#8CA39C"} style={{ flex: 1, fontSize: 14, lineHeight: 22 }}>{value ? (fmt ? fmt(value) : value) : placeholder}</AppText>
        <ChevronDown size={18} color="#6B7F79" />
      </Pressable>
      {node}
    </View>
  );
};

/** تاريخ + وقت بتوقيت الرياض؛ القيمة "YYYY-MM-DDTHH:mm" (كما في toLocal بالويب). */
export const DateTimeField: React.FC<{ label: string; value: string; onChange: (v: string) => void; optional?: boolean }> = ({ label, value, onChange, optional }) => {
  const { d, t } = splitLocal(value);
  return (
    <View style={{ gap: 8 }}>
      <DateField label={label} value={d} onChange={(nd) => onChange(joinLocal(nd, t))} />
      <TimeField label={`وقت ${label}`} value={t} optional={optional} onChange={(nt) => onChange(d ? joinLocal(d, nt) : "")} />
    </View>
  );
};

/** ورقة سفلية بمحتوى حر (نموذج أو تفاصيل). */
export const Sheet: React.FC<{ visible: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }> = ({ visible, title, onClose, children, footer }) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="إغلاق">
        <Pressable style={s.sheet} onPress={() => undefined}>
          <View style={s.grab} />
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24 }}>{title}</AppText>
          <ScrollView style={{ maxHeight: 520 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>{children}</ScrollView>
          {footer ? <View style={s.foot}>{footer}</View> : null}
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  </Modal>
);

export const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={s.group}>
    <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14, lineHeight: 22 }}>{title}</AppText>
    {children}
  </View>
);

export const Tabs = SPillTabs;

export const Row2: React.FC<{ children: React.ReactNode }> = ({ children }) => <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>{children}</View>;

/** عرض حقول النموذج الديناميكي (نفس FormFields بالويب): الإلزامي، الخيارات، المرفقات تُدار من الأب. */
export const FormFields: React.FC<{ fields: Field[]; cat: "internal" | "external"; value: Answers; onChange: (v: Answers) => void; fileSlot?: (f: Field) => React.ReactNode; disabled?: boolean }> = ({ fields, cat, value, onChange, fileSlot, disabled }) => {
  const set = (id: string, v: string | boolean | string[]) => onChange({ ...value, [id]: v });
  return (
    <View style={{ gap: 12 }}>
      {visibleFields(fields, cat).map((f) => {
        const label = f.required ? `${f.label} *` : f.label;
        if (f.kind === "section") return <AppText key={f.id} weight="extrabold" color="#0F5145" style={{ fontSize: 14, lineHeight: 22, marginTop: 6 }}>{f.label}</AppText>;
        const v = value[f.id];
        if (f.kind === "checkbox") return <Toggle key={f.id} label={label} hint={f.help} value={v === true} onChange={(x) => set(f.id, x)} disabled={disabled} />;
        if (f.kind === "select") return <PickField key={f.id} label={label} value={String(v ?? "")} options={f.options ?? []} onChange={(x) => set(f.id, x)} disabled={disabled} />;
        if (f.kind === "multi") {
          const cur = Array.isArray(v) ? v : [];
          return (
            <View key={f.id} style={{ gap: 6 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{label}</AppText>
              {(f.options ?? []).map((o) => <Toggle key={o} label={o} value={cur.includes(o)} disabled={disabled} onChange={(on) => set(f.id, on ? [...cur, o] : cur.filter((x) => x !== o))} />)}
            </View>
          );
        }
        if (f.kind === "date") return <DateField key={f.id} label={label} value={String(v ?? "")} onChange={(x) => set(f.id, x)} />;
        if (f.kind === "file") return <View key={f.id} style={{ gap: 6 }}><AppText weight="bold" color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{label}</AppText>{fileSlot?.(f)}</View>;
        const numeric = f.kind === "number" || f.kind === "phone";
        return (
          <TextField key={f.id} label={label} hint={f.help} placeholder={f.placeholder} value={String(v ?? "")} onChangeText={(x) => set(f.id, x)} editable={!disabled}
            multiline={f.kind === "textarea"} keyboardType={f.kind === "number" ? "decimal-pad" : f.kind === "phone" ? "phone-pad" : f.kind === "email" ? "email-address" : "default"}
            ltr={numeric || f.kind === "email"} maxLength={f.maxlen ?? (f.kind === "textarea" ? 2000 : 300)} autoCapitalize="none" />
        );
      })}
    </View>
  );
};

/** زر صغير مفرد لصف أدوات. */
export const Mini = StaffBtn;
export const useBoolState = (init = false): [boolean, () => void, () => void] => { const [v, set] = useState(init); return [v, () => set(true), () => set(false)]; };

const s = StyleSheet.create({
  upRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", borderWidth: 1, borderColor: "#E3EEE9", borderRadius: 12, padding: 6 },
  person: { borderWidth: 1, borderColor: "#D6E3DD", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, minHeight: 48 },
  tog: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingVertical: 6 },
  track: { width: 46, height: 28, borderRadius: 14, backgroundColor: "#D6E3DD", padding: 3, justifyContent: "center" },
  trackOn: { backgroundColor: "#0F5145" },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#FFFFFF", alignSelf: "flex-start" },
  knobOn: { alignSelf: "flex-end" },
  pick: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 50, borderRadius: 16, borderWidth: 1, borderColor: "#D6E3DD", backgroundColor: "#FFFFFF", paddingHorizontal: 14 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD" },
  foot: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  group: { gap: 10, padding: 14, borderRadius: 20, backgroundColor: "#F4F9F7" },
});

/** اختيار شخص واحد أو أكثر بالبحث (بديل PeoplePicker بالويب؛ نفس RPCs: people_pick / people_pick_visit_host). */
export const PersonPick: React.FC<{ purpose: "evt_staff" | "visit_host"; school: string; value: string[]; onChange: (v: string[]) => void; single?: boolean; label: string; exclude?: string[]; names?: Record<string, string>; onNames?: (m: Record<string, string>) => void }> = ({ purpose, school, value, onChange, single, label, exclude = [], names = {}, onNames }) => {
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  React.useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const [role, setRole] = useState(""); const [dept, setDept] = useState(""); const [stage, setStage] = useState(""); const [title, setTitle] = useState(""); const [branch, setBranch] = useState("");
  const facets = useLoad(() => pickFacets(purpose, school), [purpose, school]);
  const fr = (facets.data ?? []).filter((f) => f.kind === "role"); const fd = (facets.data ?? []).filter((f) => f.kind === "dept"); const fs = (facets.data ?? []).filter((f) => f.kind === "stage"); const ft = (facets.data ?? []).filter((f) => f.kind === "title"); const fb = (facets.data ?? []).filter((f) => f.kind === "branch");
  const list = useLoad(() => pickPeople(purpose, school, dq, { role, dept, stage, title, branch }), [purpose, school, dq, role, dept, stage, title, branch]);
  const rows = (list.data ?? []).filter((p) => !exclude.includes(p.user_id));
  const toggle = (p: Person) => {
    onNames?.({ ...names, [p.user_id]: p.full_name });
    onChange(single ? [p.user_id] : value.includes(p.user_id) ? value.filter((x) => x !== p.user_id) : [...value, p.user_id]);
  };
  return (
    <View style={{ gap: 8 }}>
      <TextField label={label} placeholder="ابحث بالاسم" value={q} onChangeText={setQ} />
      {fr.length ? <PickField label="الفئة" value={role} placeholder="كل الفئات" options={["", ...fr.map((f) => f.id)]} fmt={(v) => (v ? PERSON_ROLE[v] ?? fr.find((f) => f.id === v)?.label ?? v : "كل الفئات")} onChange={setRole} /> : null}
      {purpose !== "visit_host" && fd.length ? <PickField label="القسم" value={dept} placeholder="كل الأقسام" options={["", ...fd.map((f) => f.id)]} fmt={(v) => (v ? fd.find((f) => f.id === v)?.label ?? v : "كل الأقسام")} onChange={setDept} /> : null}
      {purpose === "visit_host" && fs.length ? <PickField label="المرحلة التعليمية" value={stage} placeholder="كل المراحل" options={["", ...fs.map((f) => f.id)]} fmt={(v) => (v ? fs.find((f) => f.id === v)?.label ?? v : "كل المراحل")} onChange={setStage} /> : null}
      {purpose === "visit_host" && ft.length ? <PickField label="المسمى الوظيفي" value={title} placeholder="كل المسميات" options={["", ...ft.map((f) => f.id)]} fmt={(v) => (v ? ft.find((f) => f.id === v)?.label ?? v : "كل المسميات")} onChange={setTitle} /> : null}
      {purpose !== "visit_host" && fb.length > 1 ? <PickField label="الفرع" value={branch} placeholder="كل الفروع" options={["", ...fb.map((f) => f.id)]} fmt={(v) => (v ? fb.find((f) => f.id === v)?.label ?? v : "كل الفروع")} onChange={setBranch} /> : null}
      {value.length ? <AppText color="#0F5145" weight="bold" style={{ fontSize: 12.5, lineHeight: 19 }}>{`المختار: ${value.map((v) => names[v] ?? rows.find((r) => r.user_id === v)?.full_name ?? "—").join("، ")}`}</AppText> : null}
      {list.loading && !list.data ? <DataState loading /> : list.error ? <DataState error onRetry={list.reload} /> : !rows.length ? <DataState empty emptyTitle="لا يوجد أشخاص مطابقون" /> : (
        <View style={{ gap: 4 }}>
          {rows.slice(0, 30).map((p) => {
            const on = value.includes(p.user_id);
            return (
              <Pressable key={p.user_id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={p.full_name} onPress={() => toggle(p)} style={[s.person, on && { backgroundColor: "#E6F3EE", borderColor: "#0F5145" }]}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{p.full_name}</AppText>
                <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{[p.job_title, p.school_name].filter(Boolean).join(" · ")}</AppText>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

/** سطر «عنوان: قيمة» (نفس Dt بالويب). */
export const Kv: React.FC<{ k: string; v?: string | null; show?: boolean }> = ({ k, v, show = true }) => (show ? (
  <View><AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{k}</AppText><AppText weight="bold" color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{v || "—"}</AppText></View>
) : null);

/** اختيار ملفات من ورقة سفلية (بدل AttachBar الذي يستخدم Alert). */
export function usePickFiles(onPick: (files: PickedFile[]) => void, onError: (m: string) => void): [() => void, React.ReactNode] {
  const [choose, node] = useChoose();
  const pick = () => choose("إضافة ملف", ["ملفات", "صورة من المعرض", "التقاط صورة"], async (v) => {
    try {
      if (v === "ملفات") onPick(await pickDocuments());
      else { const r = await pickImages(v === "التقاط صورة"); if (r === "denied") onError("لا يوجد إذن للوصول إلى الكاميرا أو الصور"); else onPick(r); }
    } catch (e) { onError(errorText(e)); }
  });
  return [pick, node];
}

/** حقل مرفق في نموذج التقديم: كل ملف يُجهَّز ويُرفع فورًا ويمكن إعادة محاولته أو إزالته (مثل FileField بالويب). */
type Up = { key: string; name: string; size: number; id?: string; error?: string; busy?: boolean; file: PickedFile };
export const UploadField: React.FC<{ f: Field; ids: string[]; onIds: (ids: string[]) => void; upload: (field: string, file: PickedFile) => Promise<string>; disabled?: boolean }> = ({ f, ids, onIds, upload, disabled }) => {
  const [ups, setUps] = useState<Up[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const max = f.max_files ?? 1;
  const emit = (l: Up[]) => onIds(l.filter((x) => x.id).map((x) => x.id!));
  const patch = (key: string, p: Partial<Up>) => setUps((l) => { const n = l.map((x) => (x.key === key ? { ...x, ...p } : x)); emit(n); return n; });
  const run = async (u: Up) => {
    patch(u.key, { busy: true, error: undefined });
    try { const id = await upload(f.id, u.file); patch(u.key, { id, busy: false }); } catch (e) { patch(u.key, { busy: false, error: errorText(e) }); }
  };
  const [pick, node] = usePickFiles((files) => {
    for (const file of files.slice(0, Math.max(0, max - ups.filter((x) => !x.error).length))) {
      const u: Up = { key: file.key, name: file.name, size: file.size, file };
      if ((f.max_mb ?? 5) * 1048576 < file.size) { setUps((l) => [...l, { ...u, error: `الحجم أكبر من ${f.max_mb ?? 5} ميغابايت` }]); continue; }
      setUps((l) => [...l, u]); void run(u);
    }
  }, setErr);
  const left = max - ups.filter((x) => !x.error).length - ids.length * 0;
  return (
    <View style={{ gap: 6 }}>
      <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{`المسموح: ${(f.accept ?? ["pdf", "image"]).map((a) => ACCEPT[a]).join("، ")} · حتى ${f.max_mb ?? 5} ميغابايت · ${f.max_files ?? 1} ملف كحد أقصى`}</AppText>
      {ups.map((u) => (
        <View key={u.key} style={s.upRow}>
          <AppText numberOfLines={1} color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{u.name}</AppText>
          <AppText color={u.error ? "#B3261E" : T.text2} style={{ fontSize: 11.5 }}>{u.error ?? (u.id ? "تم الرفع" : "جارٍ الرفع…")}</AppText>
          {u.error && !u.busy && u.file.size <= (f.max_mb ?? 5) * 1048576 ? <StaffBtn title="إعادة" variant="secondary" onPress={() => void run(u)} /> : null}
          <StaffBtn title="إزالة" variant="ghost" disabled={disabled} onPress={() => setUps((l) => { const n = l.filter((x) => x.key !== u.key); emit(n); return n; })} />
        </View>
      ))}
      {left > 0 ? <StaffBtn title="إضافة ملف" variant="secondary" disabled={disabled} onPress={pick} /> : null}
      {err ? <AppText color="#B3261E" style={{ fontSize: 12 }}>{err}</AppText> : null}
      {node}
    </View>
  );
};

/** بديل التصدير: مشاركة الجدول كنص (tab-separated) عبر ورقة المشاركة؛ بدل Excel/PDF/الطباعة بالويب. */
export const shareTable = (title: string, head: string[], rows: (string | number)[][]) => Share.share({ title, message: tableText(title, head, rows) }).then(() => undefined);
export const ExportBtn: React.FC<{ title: string; head: string[]; rows: (string | number)[][]; disabled?: boolean }> = ({ title, head, rows, disabled }) => (
  <StaffBtn title="مشاركة الجدول" variant="secondary" disabled={disabled || !rows.length} onPress={() => void shareTable(title, head, rows).catch(() => undefined)} />
);

const PERSON_ROLE: Record<string, string> = { org_owner: "مالك المؤسسة", principal: "مدير المدرسة", vice_principal: "وكيل", dept_head: "رئيس قسم", supervisor: "مشرف تربوي", student_affairs: "شؤون الطلاب", teacher: "معلم", student: "طالب", guardian: "ولي أمر", counselor: "مرشد", nurse: "التوجيه الصحي", security: "الأمن" };
