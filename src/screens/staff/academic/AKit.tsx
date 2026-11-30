import React, { useMemo, useEffect, useRef, useState } from "react";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Check, ChevronDown, type LucideIcon } from "../../../lib/icons";
import { SSearch } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { useChoose } from "../../../components/ChoiceSheet";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { COLORS } from "../../../theme/tokens";
import { T } from "../../../theme/teacher";
import { PAGE, type Row } from "../../../api/staff-academic";
import { t as tr } from "../../../i18n";

export type Opt = { value: string; label: string };

/** حقل اختيار: يفتح ورقة سفلية بالخيارات (بدل select الويب). clearable يضيف «بدون» للحقول الاختيارية. */
export function PickField({ label, value, options, onChange, placeholder, disabled, clearable, required }: { label: string; value: string; options: Opt[]; onChange: (v: string) => void; placeholder?: string; disabled?: boolean; clearable?: boolean; required?: boolean }) {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
  const [choose, node] = useChoose();
  const cur = options.find((o) => o.value === value);
  const opts = clearable ? ["", ...options.map((o) => o.value)] : options.map((o) => o.value);
  return (
    <View style={st.field}>
      <AppText variant="label" color={th.c.foreground}>{label}{required ? " *" : ""}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${cur?.label ?? tr("w11.1")}`} accessibilityState={{ disabled: !!disabled }} disabled={disabled}
        onPress={() => choose(label, opts, onChange, (v) => (v === "" ? tr("w11.2") : options.find((o) => o.value === v)?.label ?? v), value)} style={[st.box, disabled && { opacity: 0.55 }]}>
        <AppText weight="semibold" color={cur ? th.c.foreground : (th.isDark ? "#7C938C" : "#8A9697")} style={st.boxText} numberOfLines={1}>{cur?.label ?? placeholder ?? tr("w11.1")}</AppText>
        <ChevronDown size={18} color={th.x.link} />
      </Pressable>
      {node}
    </View>
  );
}

/** مفتاح تفعيل/مربع اختيار بصف كامل (checkbox الويب). */
export function ToggleRow({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value, disabled: !!disabled }} disabled={disabled} onPress={() => onChange(!value)} style={[st.toggle, disabled && { opacity: 0.55 }]}>
      <AppText weight="semibold" color={th.x.title} style={{ flex: 1, fontSize: 13.5, lineHeight: 21 }}>{label}</AppText>
      <View style={[st.check, value && st.checkOn]}>{value ? <Check size={16} color={th.x.fillText} /> : null}</View>
    </Pressable>
  );
}

/** شريحة قابلة للتحديد (أقسام/معلمون/شعب). */
export function SelectChip({ label, on, onPress, disabled }: { label: string; on: boolean; onPress: () => void; disabled?: boolean }) {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on, disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[st.chip, on && st.chipOn, disabled && { opacity: 0.5 }]}>
      <AppText weight={on ? "bold" : "medium"} color={on ? th.x.fillText : th.x.title} style={{ fontSize: 12.5, lineHeight: 19 }}>{label}</AppText>
    </Pressable>
  );
}

/** ورقة سفلية للنماذج. */
export function FormSheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr("w11.3")}>
          <Pressable style={st.sheet} onPress={() => undefined}>
            <View style={st.grab} />
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16, lineHeight: 24 }}>{title}</AppText>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingBottom: 6 }}>{children}</ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export type FieldDef = {
  key: string; label: string; kind?: "text" | "number" | "pick" | "toggle"; required?: boolean; clearable?: boolean;
  options?: (v: Row) => Opt[]; resets?: string[]; transient?: boolean;
  disabled?: (v: Row) => boolean; placeholder?: (v: Row) => string | undefined;
  /** يُستدعى بعد تغيير القيمة ليضيف تعديلات أخرى (مثل ملء الاسم). */
  after?: (val: string, v: Row) => Row;
};

/** نموذج حقول عام: يطابق CrudTable في الويب (تحقق الإلزامي، "" → null، number، checkbox). */
export function FieldsForm({ fields, values, setValues }: { fields: FieldDef[]; values: Row; setValues: (v: Row) => void }) {
  const change = (f: FieldDef, val: unknown) => {
    const resets = Object.fromEntries((f.resets ?? []).map((k) => [k, ""]));
    const extra = f.after ? f.after(String(val ?? ""), values) : {};
    setValues({ ...values, ...resets, [f.key]: val, ...extra });
  };
  return (
    <>
      {fields.map((f) => {
        const v = values[f.key];
        if (f.kind === "toggle") return <ToggleRow key={f.key} label={f.label} value={!!v} onChange={(x) => change(f, x)} />;
        if (f.kind === "pick") return <PickField key={f.key} label={f.label} required={f.required} clearable={!f.required && f.clearable !== false} value={String(v ?? "")} options={f.options?.(values) ?? []} onChange={(x) => change(f, x)} disabled={f.disabled?.(values)} placeholder={f.placeholder?.(values)} />;
        const num = f.kind === "number";
        return <TextField key={f.key} label={`${f.label}${f.required ? " *" : ""}`} value={String(v ?? "")} onChangeText={(x) => change(f, num ? x.replace(/[^\d.]/g, "") : x)} keyboardType={num ? "number-pad" : "default"} ltr={num} />;
      })}
    </>
  );
}

/** يحوّل قيم النموذج إلى حمولة الكتابة كما في الويب. أول خطأ إلزامي يعاد برسالة عربية. */
export function buildPayload(fields: FieldDef[], v: Row): { out: Row } | { error: string } {
  for (const f of fields) if (f.required && (v[f.key] === undefined || v[f.key] === "" || v[f.key] === null)) return { error: tr("w11.4", { label: f.label }) };
  const out: Row = {};
  for (const f of fields) {
    if (f.transient) continue;
    let val: unknown = v[f.key];
    if (val === "" || val === undefined) val = null;
    if (f.kind === "number" && val !== null) val = Number(val);
    if (f.kind === "toggle") val = !!val;
    out[f.key] = val;
  }
  return { out };
}

export type CrudProps = {
  title: string; formTitle?: string; icon: LucideIcon; tone?: StaffTone;
  canCreate: boolean; canEdit: boolean; canDelete: boolean;
  load: (search: string, page: number) => Promise<Row[]>; deps?: unknown[]; searchPlaceholder?: string;
  row: (r: Row) => { title: string; lines: string[]; chips?: { label: string; tone?: StaffTone }[] };
  fields: FieldDef[]; defaults?: Row; initial?: (r: Row) => Row;
  save: (id: string | null, values: Row) => Promise<void>; remove?: (r: Row) => Promise<void>;
  emptyTitle: string; header?: React.ReactNode; extraActions?: (r: Row, reload: () => void) => React.ReactNode;
  hint?: string;
};

/** قسم قائمة + بحث + إضافة/تعديل/حذف بورقة سفلية، بتقسيم الصلاحيات كما في CrudTable (canWrite/canCreate/canDelete). */
export function CrudSection(p: CrudProps) {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
  const [search, setSearch] = useState("");
  const [dq, setDq] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(search), 300); return () => clearTimeout(t); }, [search]);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [more, setMore] = useState(false);
  const [tick, setTick] = useState(0);
  const loadRef = useRef(p.load); loadRef.current = p.load;
  useEffect(() => {
    let alive = true; setLoading(true); setError(false);
    loadRef.current(dq, 0).then((r) => { if (!alive) return; setRows(r); setMore(r.length >= PAGE); setLoading(false); }).catch(() => { if (alive) { setError(true); setLoading(false); } });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq, tick, ...(p.deps ?? [])]);
  const reload = () => setTick((x) => x + 1);
  const loadMore = async () => { try { const r = await loadRef.current(dq, Math.ceil(rows.length / PAGE)); setRows((x) => [...x, ...r]); setMore(r.length >= PAGE); } catch { setError(true); } };
  const { busy, run, node, setMsg } = useRunner();
  const ask = useStaffAsk();
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [values, setValues] = useState<Row>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const openForm = (r: Row | "new") => { setValues(r === "new" ? { ...(p.defaults ?? {}) } : { ...(p.initial ? p.initial(r) : r) }); setFormErr(null); setMsg(null); setEditing(r); };
  const submit = async () => {
    const b = buildPayload(p.fields, values);
    if ("error" in b) return setFormErr(b.error);
    setFormErr(null);
    const id = editing && editing !== "new" ? (editing["id"] as string) : null;
    await run(() => p.save(id, b.out), tr("w11.5"), () => { setEditing(null); reload(); });
  };
  const del = async (r: Row) => {
    if (!p.remove) return;
    if (!(await ask.confirm(tr("w11.6"), tr("w11.7"), tr("w11.8")))) return;
    await run(() => p.remove!(r), tr("w11.9"), reload);
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={st.titleRow}>
        <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 15.5, lineHeight: 24, flex: 1 }}>{p.title}</AppText>
        {p.canCreate ? <StaffBtn title={tr("w11.10")} onPress={() => openForm("new")} /> : null}
      </View>
      {p.hint ? <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{p.hint}</AppText> : null}
      {!p.canEdit && !p.canCreate ? <Notice tone="info">{tr("w11.11")}</Notice> : null}
      {p.header}
      {p.searchPlaceholder ? <SSearch value={search} onChange={setSearch} placeholder={p.searchPlaceholder} label={p.searchPlaceholder} /> : null}
      {editing ? null : node}
      <StaffList loading={loading} error={error} rows={rows} emptyTitle={p.emptyTitle} onRetry={reload} render={(r) => {
        const d = p.row(r);
        return (
          <StaffRow key={String(r["id"])} icon={p.icon} tone={p.tone} title={d.title} lines={d.lines} chips={d.chips}>
            {p.canEdit || p.canDelete || p.extraActions ? (
              <StaffActions>
                {p.extraActions?.(r, reload)}
                {p.canEdit ? <StaffBtn title={tr("w11.12")} variant="secondary" disabled={busy} onPress={() => openForm(r)} /> : null}
                {p.canDelete ? <StaffBtn title={tr("w11.8")} variant="ghost" disabled={busy} onPress={() => void del(r)} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        );
      }} />
      {more && !loading ? <StaffBtn title={tr("w11.13")} variant="secondary" onPress={() => void loadMore()} /> : null}
      <FormSheet visible={!!editing} title={editing === "new" ? tr("w11.14", { p0: p.formTitle ?? p.title }) : tr("w11.15", { p0: p.formTitle ?? p.title })} onClose={() => !busy && setEditing(null)}>
        <FieldsForm fields={p.fields} values={values} setValues={setValues} />
        {formErr ? <Notice tone="error">{formErr}</Notice> : null}
        {node}
        <StaffActions>
          <StaffBtn title={busy ? tr("w11.16") : tr("w11.17")} disabled={busy} onPress={() => void submit()} />
          <StaffBtn title={tr("w11.18")} variant="secondary" disabled={busy} onPress={() => setEditing(null)} />
        </StaffActions>
      </FormSheet>
      {ask.node}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  field: { gap: 6 },
  box: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: th.c.border, backgroundColor: th.c.inputBg, paddingHorizontal: 12 },
  boxText: { flex: 1, fontSize: 14 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, borderRadius: 14, backgroundColor: th.s.well, paddingHorizontal: 14 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: th.s.border, alignItems: "center", justifyContent: "center", backgroundColor: th.s.surface },
  checkOn: { backgroundColor: th.c.primary, borderColor: th.c.primary },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: th.s.border, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: th.c.primary, borderColor: th.c.primary },
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: th.s.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12, maxHeight: "92%" },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: th.s.border },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
});
