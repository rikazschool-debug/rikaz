/**
 * محرر نموذج التسجيل للدورة + «إعدادات النماذج» (قوالب الأقسام) + تحديث نموذج العنصر.
 * المصدر في الويب: components/events/form-editor.tsx و section-forms.tsx.
 * الصلاحيات: evt_courses.edit (محرر نموذج الدورة: FormData.can_edit)، evt_tpl.view/edit/publish من الخادم (TplData.can_edit/can_publish)،
 * تحديث نموذج العنصر: caps.edit للعنصر أو caps.forms لنموذج التسجيل. من لا يملك التعديل يرى «عرض فقط» بلا أزرار.
 */
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { SBadge, SCard } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import {
  evtFormGet, evtFormPublish, evtFormSave, evtGet, evtItemTplPreview, evtItemTplUpdate, evtTplGet, evtTplOverview, evtTplPublish, evtTplSave, evtTplUse,
  type EvtItem, type Field, type FieldKind, type TplBody, type TplDiff, type TplKind,
} from "../../../api/staff-events";
import { useLoad } from "../../../hooks/useLoad";
import { ACCEPT, FIELD_KIND, ROLE, SUGGESTED, TPL_KIND, TPL_LOG, TPL_SOURCE, fmtDT, num, slug, visibleFields } from "../../../lib/staffCaps.events";
import { FormFields, Group, PickField, Sheet, Toggle } from "./shared";
import { T } from "../../../theme/teacher";

export const diffText = (d: TplDiff) => [d.added?.length ? `أُضيف: ${d.added.join("، ")}` : "", d.removed?.length ? `حُذف: ${d.removed.join("، ")}` : "", d.changed?.length ? `عُدّل: ${d.changed.join("، ")}` : "",
  d.core?.length ? `تسميات أساسية: ${num(String(d.core.length))}` : "", d.reordered ? "تغيير الترتيب" : ""].filter(Boolean).join(" · ");

const newField = (k: FieldKind): Field => ({ id: k, kind: k, label: FIELD_KIND[k], required: false, audience: "all", ...(k === "select" || k === "multi" ? { options: ["خيار 1", "خيار 2"] } : {}), ...(k === "file" ? { accept: ["pdf", "image"] as Field["accept"], max_mb: 5, max_files: 1 } : {}) });

/** خصائص حقل واحد (FieldProps بالويب). */
export const FieldSheet: React.FC<{ f: Field; all: Field[]; itemMode?: boolean; onChange: (p: Partial<Field>) => void; onClose: () => void }> = ({ f, all, itemMode, onChange, onClose }) => {
  const [opts, setOpts] = useState((f.options ?? []).join("\n"));
  const roleFor: Partial<Record<FieldKind, string[]>> = { text: ["name", "guardian_name"], phone: ["phone"], email: ["email"], date: ["birth_date"] };
  const roles = itemMode ? [] : (roleFor[f.kind] ?? []).filter((r) => r === f.role || !all.some((x) => x.role === r));
  const numOrU = (v: string) => (v === "" ? undefined : Number(v.replace(/[^\d.-]/g, "")));
  return (
    <Sheet visible title={f.label || "حقل"} onClose={onClose} footer={<StaffBtn title="تم" onPress={onClose} />}>
      <TextField label={f.kind === "section" ? "عنوان القسم" : "اسم الحقل"} value={f.label} onChangeText={(v) => onChange({ label: v })} maxLength={200} />
      <TextField label="الوصف" value={f.help ?? ""} onChangeText={(v) => onChange({ help: v })} maxLength={500} />
      {f.kind !== "section" ? (
        <>
          <TextField label="المعرّف (بالإنجليزية)" value={f.id} onChangeText={(v) => onChange({ id: slug(v) })} maxLength={40} ltr autoCapitalize="none" />
          {["text", "textarea", "number", "phone", "email"].includes(f.kind) ? <TextField label="النص الإرشادي" value={f.placeholder ?? ""} onChangeText={(v) => onChange({ placeholder: v })} maxLength={120} /> : null}
          <Toggle label="حقل إلزامي" value={!!f.required} onChange={(v) => onChange({ required: v })} />
          {!itemMode ? <PickField label="يظهر لـ" value={f.audience ?? "all"} options={["all", "internal", "external"]} fmt={(v) => (v === "all" ? "الجميع" : v === "internal" ? "طلاب المدارس فقط" : "الخارجيين فقط")} onChange={(v) => onChange({ audience: v as Field["audience"] })} /> : null}
          {roles.length ? <PickField label="ربط ببيانات المشارك" value={f.role ?? ""} options={["", ...roles]} placeholder="بلا ربط" fmt={(r) => (r ? ROLE[r] ?? r : "بلا ربط")} onChange={(v) => onChange({ role: (v || undefined) as Field["role"] })} /> : null}
          {f.kind === "select" || f.kind === "multi" ? <TextField label="الخيارات (خيار في كل سطر)" value={opts} multiline onChangeText={(v) => { setOpts(v); onChange({ options: v.split("\n").map((x) => x.trim()).filter(Boolean) }); }} /> : null}
          {f.kind === "number" ? (<><TextField label="أقل قيمة" value={f.min == null ? "" : String(f.min)} keyboardType="decimal-pad" ltr onChangeText={(v) => onChange({ min: numOrU(v) })} /><TextField label="أعلى قيمة" value={f.max == null ? "" : String(f.max)} keyboardType="decimal-pad" ltr onChangeText={(v) => onChange({ max: numOrU(v) })} /></>) : null}
          {f.kind === "file" ? (
            <>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>الأنواع المسموحة</AppText>
              {(["pdf", "image", "doc", "sheet"] as const).map((a) => {
                const cur = f.accept ?? ["pdf", "image"];
                return <Toggle key={a} label={ACCEPT[a] ?? a} value={cur.includes(a)} onChange={(on) => onChange({ accept: on ? [...cur, a] : cur.filter((x) => x !== a) })} />;
              })}
              <TextField label="أقصى حجم للملف (ميغابايت، حتى 20)" value={String(f.max_mb ?? 5)} keyboardType="number-pad" ltr onChangeText={(v) => onChange({ max_mb: Math.min(20, Number(v.replace(/\D/g, "")) || 5) })} />
              <TextField label="أقصى عدد ملفات (حتى 5)" value={String(f.max_files ?? 1)} keyboardType="number-pad" ltr onChangeText={(v) => onChange({ max_files: Math.min(5, Number(v.replace(/\D/g, "")) || 1) })} />
            </>
          ) : null}
          {f.kind === "text" || f.kind === "textarea" ? <TextField label="أقصى عدد أحرف" value={f.maxlen == null ? "" : String(f.maxlen)} keyboardType="number-pad" ltr onChangeText={(v) => onChange({ maxlen: numOrU(v) })} /> : null}
        </>
      ) : null}
    </Sheet>
  );
};

/** قائمة حقول قابلة للتحرير: ترتيب، حذف، إضافة، مقترحة. */
const FieldList: React.FC<{ fields: Field[]; setFields: (fn: (f: Field[]) => Field[]) => void; edit: boolean; kinds: FieldKind[]; suggested?: boolean; itemMode?: boolean; locked?: (f: Field) => boolean; reserved?: string[]; warnRole?: boolean }> = ({ fields, setFields, edit, kinds, suggested, itemMode, locked, reserved = [], warnRole }) => {
  const [sel, setSel] = useState<number | null>(null);
  const ask = useStaffAsk();
  const upd = (i: number, p: Partial<Field>) => setFields((fs) => fs.map((f, j) => (j === i ? { ...f, ...p } : f)));
  const add = (f: Field) => {
    let id = f.id; let n = 2;
    while (fields.some((x) => x.id === id) || reserved.includes(id)) id = `${f.id}_${n++}`;
    const role = f.role && !itemMode && !fields.some((x) => x.role === f.role) ? f.role : undefined;
    const clean: Field = { ...f, id, role };
    if (itemMode) { clean.audience = "all"; delete clean.role; }
    setFields((fs) => [...fs, clean]); setSel(fields.length);
  };
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= fields.length) return; setFields((fs) => { const c = [...fs]; [c[i], c[j]] = [c[j]!, c[i]!]; return c; }); };
  const remove = async (i: number) => {
    const f = fields[i]!;
    const msg = warnRole && f.role ? `هذا الحقل مربوط بـ«${ROLE[f.role]}». حذفه يؤثر على التعرف على المتقدم والإشعارات. حذف؟` : `حذف «${f.label}» من النموذج؟ العناصر والطلبات السابقة تحتفظ بإجاباتها.`;
    if (!(await ask.confirm("حذف الحقل", msg, "حذف"))) return;
    setFields((fs) => fs.filter((_, j) => j !== i)); setSel(null);
  };
  return (
    <View style={{ gap: 10 }}>
      {!fields.length ? <DataState empty emptyTitle="لا توجد حقول" /> : fields.map((f, i) => {
        const lk = !!locked?.(f);
        return (
          <SCard key={f.id + i} onPress={edit ? () => setSel(i) : undefined} label={f.label}>
            <AppText weight={f.kind === "section" ? "extrabold" : "bold"} color={f.kind === "section" ? "#0F5145" : T.ink} style={{ fontSize: 14, lineHeight: 22 }}>{f.label || "بلا اسم"}</AppText>
            <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`${FIELD_KIND[f.kind]}${f.required ? " · إلزامي" : ""}${f.audience && f.audience !== "all" ? ` · ${f.audience === "internal" ? "للداخليين" : "للخارجيين"}` : ""}${f.role ? ` · ${ROLE[f.role]}` : ""}`}</AppText>
            {lk ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>محمي: يُستخدم للتعرف على المتقدم والتواصل معه</AppText> : null}
            {edit ? <StaffActions><StaffBtn title="تعديل" variant="secondary" onPress={() => setSel(i)} /><StaffBtn title="أعلى" variant="ghost" onPress={() => move(i, -1)} /><StaffBtn title="أسفل" variant="ghost" onPress={() => move(i, 1)} />{!lk ? <StaffBtn title="حذف" variant="ghost" onPress={() => void remove(i)} /> : null}</StaffActions> : null}
          </SCard>
        );
      })}
      {edit ? (
        <>
          <Group title="إضافة حقل"><StaffActions>{kinds.map((k) => <StaffBtn key={k} title={`+ ${FIELD_KIND[k]}`} variant="secondary" onPress={() => add(newField(k))} />)}</StaffActions></Group>
          {suggested ? <Group title="حقول مقترحة"><StaffActions>{SUGGESTED.map((f) => <StaffBtn key={f.id} title={f.label} variant="ghost" onPress={() => add(f)} />)}</StaffActions></Group> : null}
        </>
      ) : null}
      {sel !== null && fields[sel] ? (
        <FieldSheet f={fields[sel]!} all={fields} {...(itemMode ? { itemMode } : {})} onClose={() => setSel(null)}
          onChange={(p) => { const f = fields[sel]!; upd(sel, locked?.(f) ? { ...p, role: f.role, ...(f.role === "phone" ? { required: true } : {}) } : p); }} />
      ) : null}
      {ask.node}
    </View>
  );
};

/* ---------------- محرر نموذج الدورة ---------------- */
export const FormEditor: React.FC<{ item: string; onChanged?: () => void }> = ({ item, onChanged }) => {
  const q = useLoad(() => evtFormGet(item), [item]);
  const [fields, setFieldsRaw] = useState<Field[]>([]);
  const [rev, setRev] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [cat, setCat] = useState<"internal" | "external">("external");
  const [pv, setPv] = useState<Record<string, string | boolean | string[]>>({});
  const { busy, run, node } = useRunner();
  useEffect(() => { if (q.data && !dirty) { setFieldsRaw(q.data.draft ?? []); setRev(q.data.draft_rev); } }, [q.data, dirty]);
  const setFields = (fn: (f: Field[]) => Field[]) => { setFieldsRaw(fn); setDirty(true); };
  const after = () => { setDirty(false); q.reload(); onChanged?.(); };
  const warnings = useMemo(() => {
    const out: string[] = [];
    const roles = new Set(fields.map((f) => f.role).filter(Boolean));
    if (!roles.has("name") && q.data?.audience !== "internal") out.push("لا يوجد حقل مربوط بـ«اسم المشارك» — مطلوب للتعرف على المتقدم الخارجي.");
    if (q.data?.audience !== "internal" && !fields.some((f) => f.role === "phone" && f.required)) out.push("لا يوجد حقل جوال إلزامي مربوط بـ«جوال التواصل» — مطلوب للتواصل ومنع التكرار.");
    for (const f of q.data?.published ?? []) if (f.role && !roles.has(f.role)) out.push(`حذف ربط «${ROLE[f.role]}» يغيّر طريقة التعرف على المتقدمين الجدد.`);
    return out;
  }, [fields, q.data]);
  if (!q.data) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const d = q.data;
  return (
    <View style={{ gap: 12 }}>
      <TplLink item={item} />
      <SCard>
        <AppText color={T.ink} style={{ fontSize: 13 }}>{`الإصدار المنشور: ${d.version ? num(String(d.version)) : "لا يوجد"}${dirty ? " · تغييرات غير محفوظة" : ""}`}</AppText>
        <StaffActions>
          <StaffBtn title={preview ? "إخفاء المعاينة" : "معاينة"} variant="secondary" onPress={() => setPreview(!preview)} />
          {d.can_edit ? <StaffBtn title="حفظ مسودة" variant="secondary" disabled={!dirty || busy} onPress={() => void run(async () => { const r = await evtFormSave(item, rev, fields); setRev(r.draft_rev); setFieldsRaw(r.draft); }, "حُفظت المسودة", after)} /> : null}
          {d.can_edit ? <StaffBtn title="نشر إصدار جديد" disabled={busy || !fields.length} onPress={() => void run(async () => { let r = rev; if (dirty) { r = (await evtFormSave(item, rev, fields)).draft_rev; setRev(r); } const p = await evtFormPublish(item, r); setDirty(false); return p; }, "نُشر إصدار جديد؛ يسري على الطلبات الجديدة فقط", after)} /> : null}
        </StaffActions>
      </SCard>
      {node}
      {!d.can_edit ? <Notice tone="info">عرض فقط — ليست لديك صلاحية تعديل النموذج.</Notice> : null}
      {warnings.map((w) => <Notice key={w} tone="warning">{w}</Notice>)}
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>بيانات النظام (رقم الطلب، الدورة، وقت الإرسال، الحالة) محمية وتُحفظ تلقائيًا ولا تظهر كحقول. نشر إصدار جديد لا يغيّر الطلبات السابقة.</AppText>
      {preview ? (
        <Group title="معاينة كما يراها المتقدم">
          <PickField label="فئة المتقدم" value={cat} options={["external", "internal"]} fmt={(v) => (v === "external" ? "متقدم خارجي" : "طالب من المدارس")} onChange={(v) => setCat(v as "internal" | "external")} />
          <FormFields fields={visibleFields(fields, cat)} cat={cat} value={pv} onChange={setPv} />
        </Group>
      ) : null}
      <FieldList fields={fields} setFields={setFields} edit={d.can_edit} kinds={Object.keys(FIELD_KIND) as FieldKind[]} suggested warnRole />
      {d.versions.length ? (
        <SCard><AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>الإصدارات المنشورة</AppText>
          {d.versions.map((v) => <AppText key={v.version} color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{`الإصدار ${num(String(v.version))} · ${fmtDT(v.at)} · ${v.by} · ${num(String(v.apps))} طلب`}</AppText>)}</SCard>
      ) : null}
    </View>
  );
};

/* ---------------- تحديث نموذج العنصر ---------------- */
export const TplUpdate: React.FC<{ item: EvtItem; which: "item" | "apply"; onDone: () => void }> = ({ item, which, onDone }) => {
  const info = which === "apply" ? item.apply_tpl : item.tpl;
  const [show, setShow] = useState(false);
  const pv = useLoad(() => (show ? evtItemTplPreview(item.id, which) : Promise.resolve(null)), [show, item.id, which, item.rev]);
  const { busy, run, node } = useRunner();
  if (!info) return null;
  const can = which === "apply" ? item.caps["forms"] : item.caps["edit"];
  return (
    <SCard>
      <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{`${which === "apply" ? "نموذج طلبات التسجيل المرتبط" : "نموذج القسم المستخدم"}: ${info.version ? `الإصدار ${num(String(info.version))}` : "الافتراضي"} · المصدر الحالي: ${TPL_SOURCE[info.source] ?? info.source}${info.outdated ? ` · يتوفر إصدار أحدث (${info.latest ? num(String(info.latest)) : "الافتراضي"})` : " · محدّث"}`}</AppText>
      {info.outdated && can && !["cancelled", "archived", "completed"].includes(item.status) ? (
        !show ? <StaffActions><StaffBtn title="معاينة أثر التحديث" variant="secondary" onPress={() => setShow(true)} /></StaffActions> : !pv.data ? <DataState loading /> : (
          <View style={{ gap: 6 }}>
            <AppText color={T.ink} style={{ fontSize: 12.5 }}>{diffText(pv.data.diff) || "لا فروق في الحقول"}</AppText>
            <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{which === "apply" ? `الطلبات السابقة (${num(String(pv.data.apps ?? 0))}) تحتفظ بإصدارها وإجاباتها؛ الطلبات الجديدة فقط تستخدم النموذج المحدَّث.` : "الإجابات الحالية تبقى محفوظة؛ الحقول الجديدة تظهر عند التعديل التالي."}</AppText>
            {node}
            <StaffActions><StaffBtn title="تحديث إلى أحدث إصدار" disabled={busy} onPress={() => void run(() => evtItemTplUpdate(item.id, item.rev, which), "حُدّث النموذج", () => { setShow(false); onDone(); })} /><StaffBtn title="إلغاء" variant="ghost" onPress={() => setShow(false)} /></StaffActions>
          </View>
        )
      ) : null}
    </SCard>
  );
};
const TplLink: React.FC<{ item: string }> = ({ item }) => {
  const q = useLoad(() => evtGet(item), [item]);
  return q.data ? <TplUpdate item={q.data} which="apply" onDone={q.reload} /> : null;
};

/* ---------------- إعدادات النماذج (قوالب الأقسام) ---------------- */
const KINDS: TplKind[] = ["trip", "general", "course", "apply"];
const PROTECTED_ROLES = ["name", "phone"];
export const SectionForms: React.FC<{ org: string }> = ({ org }) => {
  const ov = useLoad(() => evtTplOverview(org), [org]);
  const [open, setOpen] = useState<TplKind | null>(null);
  const [scope, setScope] = useState("");
  if (!ov.data) return ov.error ? <DataState error onRetry={ov.reload} /> : <DataState loading />;
  const d = ov.data;
  return (
    <View style={{ gap: 12 }}>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>لكل قسم نموذج واحد. بعد «نشر التعديلات» يُطبَّق أحدث إصدار تلقائيًا عند إنشاء عنصر جديد، وتبقى العناصر والطلبات السابقة على إصداراتها.</AppText>
      {d.schools.length ? <PickField label="نطاق النموذج" value={scope} options={["", ...d.schools.map((s) => s.id)]} placeholder="نموذج المجموعة (كل المدارس)" fmt={(v) => (v ? `تخصيص: ${d.schools.find((s) => s.id === v)?.name ?? ""}` : "نموذج المجموعة (كل المدارس)")} onChange={setScope} /> : null}
      {KINDS.map((k) => {
        const r = d.kinds.find((x) => x.kind === k);
        return (
          <SCard key={k} onPress={() => setOpen(open === k ? null : k)} label={TPL_KIND[k]![0]}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5 }}>{TPL_KIND[k]![0]}</AppText>
            <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{TPL_KIND[k]![1]}</AppText>
            <AppText color={T.ink} style={{ fontSize: 12, lineHeight: 18 }}>{`${r?.version ? `الإصدار المنشور ${num(String(r.version))} · ${fmtDT(r.published_at)}` : "النموذج الافتراضي (لم يُنشر تعديل بعد)"} · ${num(String(r?.fields ?? 0))} حقل${r?.draft_pending ? " · توجد مسودة غير منشورة" : ""}${r?.custom_schools ? ` · ${num(String(r.custom_schools))} مدرسة بتخصيص` : ""}`}</AppText>
          </SCard>
        );
      })}
      {open ? <TplEditor key={`${open}:${scope}`} org={org} school={scope || null} kind={open} schoolName={d.schools.find((s) => s.id === scope)?.name} onClose={() => setOpen(null)} /> : null}
    </View>
  );
};

export const TplEditor: React.FC<{ org: string; school: string | null; kind: TplKind; schoolName?: string | undefined; onClose: () => void }> = ({ org, school, kind, schoolName, onClose }) => {
  const q = useLoad(() => evtTplGet(org, school, kind), [org, school, kind]);
  const [body, setBody] = useState<TplBody>({ fields: [], core: {} });
  const [rev, setRev] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [pv, setPv] = useState<Record<string, string | boolean | string[]>>({});
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  useEffect(() => { if (q.data && !dirty) { setBody({ fields: q.data.draft.fields ?? [], core: q.data.draft.core ?? {} }); setRev(q.data.draft_rev); } }, [q.data, dirty]);
  if (!q.data) return <Sheet visible title={TPL_KIND[kind]![0]} onClose={onClose}>{q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />}</Sheet>;
  const d = q.data; const edit = d.can_edit; const isApply = kind === "apply";
  const setFields = (fn: (f: Field[]) => Field[]) => { setBody((b) => ({ ...b, fields: fn(b.fields) })); setDirty(true); };
  const setCore = (id: string, p: { label?: string; help?: string }) => { setBody((b) => ({ ...b, core: { ...b.core, [id]: { ...b.core[id], ...p } } })); setDirty(true); };
  const after = () => { setDirty(false); q.reload(); };
  const save = async () => { const r = await evtTplSave(org, school, kind, rev, body); setRev(r.draft_rev); return r; };
  const kinds = (Object.keys(FIELD_KIND) as FieldKind[]).filter((k) => isApply || k !== "file");
  return (
    <Sheet visible title={`${TPL_KIND[kind]![0]} · ${school ? `تخصيص ${schoolName ?? ""}` : "نموذج المجموعة"}`} onClose={onClose} footer={<StaffBtn title="إغلاق" variant="secondary" onPress={onClose} />}>
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`الإصدار المنشور: ${d.version ? num(String(d.version)) : "لا يوجد (يُستخدم الافتراضي)"}${dirty ? " · تغييرات غير محفوظة" : d.has_draft ? " · مسودة محفوظة غير منشورة" : ""}${d.effective ? ` · المطبَّق على هذه المدرسة الآن: ${TPL_SOURCE[d.effective.source] ?? d.effective.source}${d.effective.version ? ` (إصدار ${num(String(d.effective.version))})` : ""}` : ""}`}</AppText>
      {!edit ? <Notice tone="info">عرض فقط — ليست لديك صلاحية تعديل هذا النموذج.</Notice> : null}
      {node}
      <StaffActions>
        <StaffBtn title={preview ? "إخفاء المعاينة" : "معاينة"} variant="secondary" onPress={() => setPreview(!preview)} />
        {edit ? <StaffBtn title="حفظ مسودة التعديلات" variant="secondary" disabled={!dirty || busy} onPress={() => void run(save, "حُفظت مسودة التعديلات (لا تسري قبل النشر)", after)} /> : null}
        {d.can_publish ? <StaffBtn title="نشر التعديلات" disabled={busy} onPress={async () => { if (await ask.confirm("نشر التعديلات", "ستُطبَّق تلقائيًا على كل عنصر جديد، ولا تتغير العناصر السابقة.", "نشر")) await run(async () => { let r = rev; if (dirty || !d.has_draft) r = (await save()).draft_rev; return evtTplPublish(org, school, kind, r); }, "نُشر الإصدار؛ يُطبَّق على العناصر الجديدة تلقائيًا", after); }} /> : null}
      </StaffActions>
      {school && edit && d.version > 0 ? (
        <Group title={d.use_custom ? "هذه المدرسة تستخدم تخصيصها." : "هذه المدرسة تستخدم نموذج المجموعة؛ التخصيص المنشور غير مفعّل."}>
          <StaffActions><StaffBtn title={d.use_custom ? "العودة لنموذج المجموعة" : "تفعيل تخصيص المدرسة"} variant="secondary" disabled={busy} onPress={() => void run(() => evtTplUse(school, kind, !d.use_custom), "تم", after)} /></StaffActions>
        </Group>
      ) : null}
      {preview ? (
        <Group title="معاينة">
          {!isApply ? d.core.map((c) => <AppText key={c.id} color={T.text2} style={{ fontSize: 12.5 }}>{`• ${body.core[c.id]?.label || c.label}${body.core[c.id]?.help ? ` — ${body.core[c.id]!.help}` : ""}`}</AppText>) : null}
          {body.fields.length ? <FormFields fields={isApply ? visibleFields(body.fields, "external") : body.fields} cat="external" value={pv} onChange={setPv} /> : <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد حقول إضافية.</AppText>}
        </Group>
      ) : null}
      {!isApply ? (
        <Group title="الحقول الأساسية (محمية)">
          {d.core.map((c) => (
            <View key={c.id} style={{ gap: 6 }}>
              <TextField label={`تسمية ${c.label}`} editable={edit} maxLength={80} placeholder={c.label} value={body.core[c.id]?.label ?? ""} onChangeText={(v) => setCore(c.id, { label: v })} />
              <TextField label={`وصف ${c.label}`} editable={edit} maxLength={300} placeholder="وصف اختياري" value={body.core[c.id]?.help ?? ""} onChangeText={(v) => setCore(c.id, { help: v })} />
              <AppText color={T.text2} style={{ fontSize: 11.5 }}>{`لا يُحذف: ${c.why}`}</AppText>
            </View>
          ))}
        </Group>
      ) : null}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{isApply ? "حقول نموذج التسجيل" : "حقول إضافية"}</AppText>
      <FieldList fields={body.fields} setFields={setFields} edit={edit} kinds={kinds} suggested={isApply} itemMode={!isApply} reserved={d.core.map((c) => c.id)} locked={(f) => isApply && !!f.role && PROTECTED_ROLES.includes(f.role)} />
      {d.versions.length ? <><AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>الإصدارات المنشورة</AppText>{d.versions.map((v) => <AppText key={v.version} color={T.text2} style={{ fontSize: 12.5 }}>{`الإصدار ${num(String(v.version))} · ${fmtDT(v.at)} · ${v.by} · ${num(String(v.items))} عنصر`}</AppText>)}</> : null}
      {d.log.length ? <><AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>سجل التعديلات</AppText>{d.log.map((l, i) => <AppText key={i} color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`${TPL_LOG[l.action] ?? l.action}${l.details.version ? ` ${num(String(l.details.version))}` : ""} · ${l.by} · ${fmtDT(l.at)} — ${diffText(l.details) || "بلا تغيير في الحقول"}`}</AppText>)}</> : null}
      {ask.node}
    </Sheet>
  );
};
void SBadge;
