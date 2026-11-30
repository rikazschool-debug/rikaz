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
import { useTheme } from "../../../theme/ThemeProvider";
import { t, useT } from "../../../i18n";

export const diffText = (d: TplDiff) => [d.added?.length ? t("efo.diff.added", { v: d.added.join(t("efo.listSep")) }) : "", d.removed?.length ? t("efo.diff.removed", { v: d.removed.join(t("efo.listSep")) }) : "", d.changed?.length ? t("efo.diff.changed", { v: d.changed.join(t("efo.listSep")) }) : "",
  d.core?.length ? t("efo.diff.core", { n: num(String(d.core.length)) }) : "", d.reordered ? t("efo.diff.reordered") : ""].filter(Boolean).join(" · ");

const newField = (k: FieldKind): Field => ({ id: k, kind: k, label: FIELD_KIND[k], required: false, audience: "all", ...(k === "select" || k === "multi" ? { options: [t("efo.opt1"), t("efo.opt2")] } : {}), ...(k === "file" ? { accept: ["pdf", "image"] as Field["accept"], max_mb: 5, max_files: 1 } : {}) });

/** خصائص حقل واحد (FieldProps بالويب). */
export const FieldSheet: React.FC<{ f: Field; all: Field[]; itemMode?: boolean; onChange: (p: Partial<Field>) => void; onClose: () => void }> = ({ f, all, itemMode, onChange, onClose }) => {
  const tr = useT();
  const th = useTheme();
  const [opts, setOpts] = useState((f.options ?? []).join("\n"));
  const roleFor: Partial<Record<FieldKind, string[]>> = { text: ["name", "guardian_name"], phone: ["phone"], email: ["email"], date: ["birth_date"] };
  const roles = itemMode ? [] : (roleFor[f.kind] ?? []).filter((r) => r === f.role || !all.some((x) => x.role === r));
  const numOrU = (v: string) => (v === "" ? undefined : Number(v.replace(/[^\d.-]/g, "")));
  return (
    <Sheet visible title={f.label || tr("efo.fieldFallback")} onClose={onClose} footer={<StaffBtn title={tr("eva.done")} onPress={onClose} />}>
      <TextField label={f.kind === "section" ? tr("efo.sectionTitle") : tr("efo.fieldName")} value={f.label} onChangeText={(v) => onChange({ label: v })} maxLength={200} />
      <TextField label={tr("efo.desc")} value={f.help ?? ""} onChangeText={(v) => onChange({ help: v })} maxLength={500} />
      {f.kind !== "section" ? (
        <>
          <TextField label={tr("efo.identifier")} value={f.id} onChangeText={(v) => onChange({ id: slug(v) })} maxLength={40} ltr autoCapitalize="none" />
          {["text", "textarea", "number", "phone", "email"].includes(f.kind) ? <TextField label={tr("efo.placeholder")} value={f.placeholder ?? ""} onChangeText={(v) => onChange({ placeholder: v })} maxLength={120} /> : null}
          <Toggle label={tr("efo.required")} value={!!f.required} onChange={(v) => onChange({ required: v })} />
          {!itemMode ? <PickField label={tr("efo.visibleTo")} value={f.audience ?? "all"} options={["all", "internal", "external"]} fmt={(v) => (v === "all" ? tr("efo.all") : v === "internal" ? tr("efo.internalOnly") : tr("efo.externalOnly"))} onChange={(v) => onChange({ audience: v as Field["audience"] })} /> : null}
          {roles.length ? <PickField label={tr("efo.roleLink")} value={f.role ?? ""} options={["", ...roles]} placeholder={tr("efo.noLink")} fmt={(r) => (r ? ROLE[r] ?? r : tr("efo.noLink"))} onChange={(v) => onChange({ role: (v || undefined) as Field["role"] })} /> : null}
          {f.kind === "select" || f.kind === "multi" ? <TextField label={tr("efo.options")} value={opts} multiline onChangeText={(v) => { setOpts(v); onChange({ options: v.split("\n").map((x) => x.trim()).filter(Boolean) }); }} /> : null}
          {f.kind === "number" ? (<><TextField label={tr("efo.min")} value={f.min == null ? "" : String(f.min)} keyboardType="decimal-pad" ltr onChangeText={(v) => onChange({ min: numOrU(v) })} /><TextField label={tr("efo.max")} value={f.max == null ? "" : String(f.max)} keyboardType="decimal-pad" ltr onChangeText={(v) => onChange({ max: numOrU(v) })} /></>) : null}
          {f.kind === "file" ? (
            <>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("efo.allowedTypes")}</AppText>
              {(["pdf", "image", "doc", "sheet"] as const).map((a) => {
                const cur = f.accept ?? ["pdf", "image"];
                return <Toggle key={a} label={ACCEPT[a] ?? a} value={cur.includes(a)} onChange={(on) => onChange({ accept: on ? [...cur, a] : cur.filter((x) => x !== a) })} />;
              })}
              <TextField label={tr("efo.maxMb")} value={String(f.max_mb ?? 5)} keyboardType="number-pad" ltr onChangeText={(v) => onChange({ max_mb: Math.min(20, Number(v.replace(/\D/g, "")) || 5) })} />
              <TextField label={tr("efo.maxFiles")} value={String(f.max_files ?? 1)} keyboardType="number-pad" ltr onChangeText={(v) => onChange({ max_files: Math.min(5, Number(v.replace(/\D/g, "")) || 1) })} />
            </>
          ) : null}
          {f.kind === "text" || f.kind === "textarea" ? <TextField label={tr("efo.maxLen")} value={f.maxlen == null ? "" : String(f.maxlen)} keyboardType="number-pad" ltr onChangeText={(v) => onChange({ maxlen: numOrU(v) })} /> : null}
        </>
      ) : null}
    </Sheet>
  );
};

/** قائمة حقول قابلة للتحرير: ترتيب، حذف، إضافة، مقترحة. */
const FieldList: React.FC<{ fields: Field[]; setFields: (fn: (f: Field[]) => Field[]) => void; edit: boolean; kinds: FieldKind[]; suggested?: boolean; itemMode?: boolean; locked?: (f: Field) => boolean; reserved?: string[]; warnRole?: boolean }> = ({ fields, setFields, edit, kinds, suggested, itemMode, locked, reserved = [], warnRole }) => {
  const tr = useT();
  const th = useTheme();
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
    const msg = warnRole && f.role ? tr("efo.removeRoleMsg", { role: ROLE[f.role] }) : tr("efo.removeMsg", { label: f.label });
    if (!(await ask.confirm(tr("efo.removeTitle"), msg, tr("evf.delete")))) return;
    setFields((fs) => fs.filter((_, j) => j !== i)); setSel(null);
  };
  return (
    <View style={{ gap: 10 }}>
      {!fields.length ? <DataState empty emptyTitle={tr("efo.noFields")} /> : fields.map((f, i) => {
        const lk = !!locked?.(f);
        return (
          <SCard key={f.id + i} onPress={edit ? () => setSel(i) : undefined} label={f.label}>
            <AppText weight={f.kind === "section" ? "extrabold" : "bold"} color={f.kind === "section" ? th.s.primary : th.s.ink} style={{ fontSize: 14, lineHeight: 22 }}>{f.label || tr("efo.unnamed")}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`${FIELD_KIND[f.kind]}${f.required ? tr("efo.reqSuffix") : ""}${f.audience && f.audience !== "all" ? ` · ${f.audience === "internal" ? tr("efo.audInternal") : tr("efo.audExternal")}` : ""}${f.role ? ` · ${ROLE[f.role]}` : ""}`}</AppText>
            {lk ? <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{tr("efo.lockedNote")}</AppText> : null}
            {edit ? <StaffActions><StaffBtn title={tr("efo.edit")} variant="secondary" onPress={() => setSel(i)} /><StaffBtn title={tr("efo.up")} variant="ghost" onPress={() => move(i, -1)} /><StaffBtn title={tr("efo.down")} variant="ghost" onPress={() => move(i, 1)} />{!lk ? <StaffBtn title={tr("evf.delete")} variant="ghost" onPress={() => void remove(i)} /> : null}</StaffActions> : null}
          </SCard>
        );
      })}
      {edit ? (
        <>
          <Group title={tr("efo.addField")}><StaffActions>{kinds.map((k) => <StaffBtn key={k} title={`+ ${FIELD_KIND[k]}`} variant="secondary" onPress={() => add(newField(k))} />)}</StaffActions></Group>
          {suggested ? <Group title={tr("efo.suggested")}><StaffActions>{SUGGESTED.map((f) => <StaffBtn key={f.id} title={f.label} variant="ghost" onPress={() => add(f)} />)}</StaffActions></Group> : null}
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
  const tr = useT();
  const th = useTheme();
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
    if (!roles.has("name") && q.data?.audience !== "internal") out.push(tr("efo.warnName"));
    if (q.data?.audience !== "internal" && !fields.some((f) => f.role === "phone" && f.required)) out.push(tr("efo.warnPhone"));
    for (const f of q.data?.published ?? []) if (f.role && !roles.has(f.role)) out.push(tr("efo.warnUnlink", { role: ROLE[f.role] }));
    return out;
  }, [fields, q.data]);
  if (!q.data) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const d = q.data;
  return (
    <View style={{ gap: 12 }}>
      <TplLink item={item} />
      <SCard>
        <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("efo.published", { v: d.version ? num(String(d.version)) : tr("efo.noVersion") }) + (dirty ? tr("efo.dirtySuffix") : "")}</AppText>
        <StaffActions>
          <StaffBtn title={preview ? tr("efo.hidePreview") : tr("efo.preview")} variant="secondary" onPress={() => setPreview(!preview)} />
          {d.can_edit ? <StaffBtn title={tr("efo.saveDraft")} variant="secondary" disabled={!dirty || busy} onPress={() => void run(async () => { const r = await evtFormSave(item, rev, fields); setRev(r.draft_rev); setFieldsRaw(r.draft); }, tr("efo.draftSaved"), after)} /> : null}
          {d.can_edit ? <StaffBtn title={tr("efo.publishNew")} disabled={busy || !fields.length} onPress={() => void run(async () => { let r = rev; if (dirty) { r = (await evtFormSave(item, rev, fields)).draft_rev; setRev(r); } const p = await evtFormPublish(item, r); setDirty(false); return p; }, tr("efo.publishedNew"), after)} /> : null}
        </StaffActions>
      </SCard>
      {node}
      {!d.can_edit ? <Notice tone="info">{tr("efo.viewOnlyForm")}</Notice> : null}
      {warnings.map((w) => <Notice key={w} tone="warning">{w}</Notice>)}
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("efo.systemNote")}</AppText>
      {preview ? (
        <Group title={tr("efo.previewAs")}>
          <PickField label={tr("efo.catLabel")} value={cat} options={["external", "internal"]} fmt={(v) => (v === "external" ? tr("efo.catExternal") : tr("efo.catInternal"))} onChange={(v) => setCat(v as "internal" | "external")} />
          <FormFields fields={visibleFields(fields, cat)} cat={cat} value={pv} onChange={setPv} />
        </Group>
      ) : null}
      <FieldList fields={fields} setFields={setFields} edit={d.can_edit} kinds={Object.keys(FIELD_KIND) as FieldKind[]} suggested warnRole />
      {d.versions.length ? (
        <SCard><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("efo.versionsTitle")}</AppText>
          {d.versions.map((v) => <AppText key={v.version} color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("efo.versionLineApps", { v: num(String(v.version)), at: fmtDT(v.at), by: v.by, n: num(String(v.apps)) })}</AppText>)}</SCard>
      ) : null}
    </View>
  );
};

/* ---------------- تحديث نموذج العنصر ---------------- */
export const TplUpdate: React.FC<{ item: EvtItem; which: "item" | "apply"; onDone: () => void }> = ({ item, which, onDone }) => {
  const tr = useT();
  const th = useTheme();
  const info = which === "apply" ? item.apply_tpl : item.tpl;
  const [show, setShow] = useState(false);
  const pv = useLoad(() => (show ? evtItemTplPreview(item.id, which) : Promise.resolve(null)), [show, item.id, which, item.rev]);
  const { busy, run, node } = useRunner();
  if (!info) return null;
  const can = which === "apply" ? item.caps["forms"] : item.caps["edit"];
  return (
    <SCard>
      <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{`${which === "apply" ? tr("efo.tplLinkedApply") : tr("efo.tplLinkedSection")}: ${info.version ? tr("efo.ver", { v: num(String(info.version)) }) : tr("efo.default")} · ${tr("efo.curSource", { s: TPL_SOURCE[info.source] ?? info.source })}${info.outdated ? tr("efo.outdated", { v: info.latest ? num(String(info.latest)) : tr("efo.default") }) : tr("efo.updated")}`}</AppText>
      {info.outdated && can && !["cancelled", "archived", "completed"].includes(item.status) ? (
        !show ? <StaffActions><StaffBtn title={tr("efo.previewUpdate")} variant="secondary" onPress={() => setShow(true)} /></StaffActions> : !pv.data ? <DataState loading /> : (
          <View style={{ gap: 6 }}>
            <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{diffText(pv.data.diff) || tr("efo.noDiff")}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{which === "apply" ? tr("efo.applyNote", { n: num(String(pv.data.apps ?? 0)) }) : tr("efo.sectionNote")}</AppText>
            {node}
            <StaffActions><StaffBtn title={tr("efo.updateNow")} disabled={busy} onPress={() => void run(() => evtItemTplUpdate(item.id, item.rev, which), tr("efo.formUpdated"), () => { setShow(false); onDone(); })} /><StaffBtn title={tr("fam.cancel")} variant="ghost" onPress={() => setShow(false)} /></StaffActions>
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
  const tr = useT();
  const th = useTheme();
  const ov = useLoad(() => evtTplOverview(org), [org]);
  const [open, setOpen] = useState<TplKind | null>(null);
  const [scope, setScope] = useState("");
  if (!ov.data) return ov.error ? <DataState error onRetry={ov.reload} /> : <DataState loading />;
  const d = ov.data;
  return (
    <View style={{ gap: 12 }}>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("efo.onePerSection")}</AppText>
      {d.schools.length ? <PickField label={tr("efo.scope")} value={scope} options={["", ...d.schools.map((s) => s.id)]} placeholder={tr("efo.groupForm")} fmt={(v) => (v ? tr("efo.customPrefix", { name: d.schools.find((s) => s.id === v)?.name ?? "" }) : tr("efo.groupForm"))} onChange={setScope} /> : null}
      {KINDS.map((k) => {
        const r = d.kinds.find((x) => x.kind === k);
        return (
          <SCard key={k} onPress={() => setOpen(open === k ? null : k)} label={TPL_KIND[k]![0]}>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5 }}>{TPL_KIND[k]![0]}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{TPL_KIND[k]![1]}</AppText>
            <AppText color={th.s.ink} style={{ fontSize: 12, lineHeight: 18 }}>{(r?.version ? tr("efo.publishedVer", { v: num(String(r.version)), at: fmtDT(r.published_at) }) : tr("efo.defaultTpl")) + ` · ${tr("efo.fieldCount", { n: num(String(r?.fields ?? 0)) })}` + (r?.draft_pending ? tr("efo.draftPending") : "") + (r?.custom_schools ? tr("efo.customSchools", { n: num(String(r.custom_schools)) }) : "")}</AppText>
          </SCard>
        );
      })}
      {open ? <TplEditor key={`${open}:${scope}`} org={org} school={scope || null} kind={open} schoolName={d.schools.find((s) => s.id === scope)?.name} onClose={() => setOpen(null)} /> : null}
    </View>
  );
};

export const TplEditor: React.FC<{ org: string; school: string | null; kind: TplKind; schoolName?: string | undefined; onClose: () => void }> = ({ org, school, kind, schoolName, onClose }) => {
  const tr = useT();
  const th = useTheme();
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
    <Sheet visible title={`${TPL_KIND[kind]![0]} · ${school ? tr("efo.sheetCustom", { name: schoolName ?? "" }) : tr("efo.groupFormShort")}`} onClose={onClose} footer={<StaffBtn title={tr("fam.close")} variant="secondary" onPress={onClose} />}>
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("efo.published", { v: d.version ? num(String(d.version)) : tr("efo.pubVersionNone") }) + (dirty ? tr("efo.dirtySuffix") : d.has_draft ? tr("efo.draftSavedSuffix") : "") + (d.effective ? tr("efo.effective", { s: TPL_SOURCE[d.effective.source] ?? d.effective.source, v: d.effective.version ? tr("efo.effectiveVer", { v: num(String(d.effective.version)) }) : "" }) : "")}</AppText>
      {!edit ? <Notice tone="info">{tr("efo.viewOnlyTpl")}</Notice> : null}
      {node}
      <StaffActions>
        <StaffBtn title={preview ? tr("efo.hidePreview") : tr("efo.preview")} variant="secondary" onPress={() => setPreview(!preview)} />
        {edit ? <StaffBtn title={tr("efo.saveDraftTpl")} variant="secondary" disabled={!dirty || busy} onPress={() => void run(save, tr("efo.draftSavedTpl"), after)} /> : null}
        {d.can_publish ? <StaffBtn title={tr("efo.publish")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("efo.publish"), tr("efo.publishConfirm"), tr("efo.publishBtn"))) await run(async () => { let r = rev; if (dirty || !d.has_draft) r = (await save()).draft_rev; return evtTplPublish(org, school, kind, r); }, tr("efo.publishedTpl"), after); }} /> : null}
      </StaffActions>
      {school && edit && d.version > 0 ? (
        <Group title={d.use_custom ? tr("efo.useCustom") : tr("efo.useGroup")}>
          <StaffActions><StaffBtn title={d.use_custom ? tr("efo.backToGroup") : tr("efo.enableCustom")} variant="secondary" disabled={busy} onPress={() => void run(() => evtTplUse(school, kind, !d.use_custom), tr("eva.done"), after)} /></StaffActions>
        </Group>
      ) : null}
      {preview ? (
        <Group title={tr("efo.preview")}>
          {!isApply ? d.core.map((c) => <AppText key={c.id} color={th.s.text2} style={{ fontSize: 12.5 }}>{`• ${body.core[c.id]?.label || c.label}${body.core[c.id]?.help ? ` — ${body.core[c.id]!.help}` : ""}`}</AppText>) : null}
          {body.fields.length ? <FormFields fields={isApply ? visibleFields(body.fields, "external") : body.fields} cat="external" value={pv} onChange={setPv} /> : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("efo.noExtra")}</AppText>}
        </Group>
      ) : null}
      {!isApply ? (
        <Group title={tr("efo.coreTitle")}>
          {d.core.map((c) => (
            <View key={c.id} style={{ gap: 6 }}>
              <TextField label={tr("efo.labelOf", { label: c.label })} editable={edit} maxLength={80} placeholder={c.label} value={body.core[c.id]?.label ?? ""} onChangeText={(v) => setCore(c.id, { label: v })} />
              <TextField label={tr("efo.descOf", { label: c.label })} editable={edit} maxLength={300} placeholder={tr("efo.descOptional")} value={body.core[c.id]?.help ?? ""} onChangeText={(v) => setCore(c.id, { help: v })} />
              <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{tr("efo.notDeleted", { why: c.why })}</AppText>
            </View>
          ))}
        </Group>
      ) : null}
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{isApply ? tr("efo.applyFields") : tr("efo.extraFields")}</AppText>
      <FieldList fields={body.fields} setFields={setFields} edit={edit} kinds={kinds} suggested={isApply} itemMode={!isApply} reserved={d.core.map((c) => c.id)} locked={(f) => isApply && !!f.role && PROTECTED_ROLES.includes(f.role)} />
      {d.versions.length ? <><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("efo.versionsTitle")}</AppText>{d.versions.map((v) => <AppText key={v.version} color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("efo.versionLineItems", { v: num(String(v.version)), at: fmtDT(v.at), by: v.by, n: num(String(v.items)) })}</AppText>)}</> : null}
      {d.log.length ? <><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("efo.logTitle")}</AppText>{d.log.map((l, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`${TPL_LOG[l.action] ?? l.action}${l.details.version ? ` ${num(String(l.details.version))}` : ""} · ${l.by} · ${fmtDT(l.at)} — ${diffText(l.details) || tr("efo.noChange")}`}</AppText>)}</> : null}
      {ask.node}
    </Sheet>
  );
};
void SBadge;
