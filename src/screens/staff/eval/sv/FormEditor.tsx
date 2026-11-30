// محرر تعريف النموذج (مسودة). مصدر الويب: src/components/supervision/form-editor.tsx
// الصلاحيات: يظهر لمن يعيد الخادم f.can_edit له (مالك/مفوّض النماذج، أو مدير الفرع لاقتراح تخصيص). الحفظ عبر sv_form_save، والخادم يتحقق من المواصفة (private._sv_spec_ok).
import React, { useState } from "react";
import { View } from "react-native";
import { SSection } from "../../../../components/student/SKit";
import { AppText, TextField } from "../../../../components/ui";
import { SelectField } from "../../../../components/SelectField";
import { StaffBtn as Button, StaffActions, useRunner, useStaffAsk } from "../../../../components/staff/StaffKit";
import { rpc } from "../../../../api/staff-eval";
import { useTheme, useThemedStyles, type Theme } from "../../../../theme/ThemeProvider";
import { dk } from "../../../../theme/dk";
import { Tog } from "./ui";
import { fieldType } from "./forms";
import type { FieldType, SvField, SvForm, SvSpec } from "./model";

import { tr } from "../../../../i18n/tr";
const TYPES: FieldType[] = ["text", "textarea", "date", "datetime", "number", "select", "list", "indicators", "goals", "actions", "recs"];
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const mv = <X,>(a: X[], i: number, d: number) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return b; [b[i], b[j]] = [b[j]!, b[i]!]; return b; };
function newKey(spec: SvSpec) { const used = new Set(spec.sections.flatMap((s) => s.fields.map((f) => f.key))); let i = 1; while (used.has(`f${i}`)) i++; return `f${i}`; }

export function FormEditor({ f, branch, onSaved }: { f: SvForm; branch: boolean; onSaved: () => void }) { const th = useTheme(); 
  const [title, setTitle] = useState(f.title); const [purpose, setPurpose] = useState(f.purpose); const [acc, setAcc] = useState(f.acceptance);
  const [spec, setSpec] = useState<SvSpec>(f.spec); const [open, setOpen] = useState<string | null>(null);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const secs = spec.sections;
  const setSecs = (s: SvSpec["sections"]) => setSpec({ ...spec, sections: s });
  const setField = (si: number, fi: number, patch: { [K in keyof SvField]?: SvField[K] | undefined }) => setSecs(secs.map((s, i) => (i !== si ? s : { ...s, fields: s.fields.map((x, j) => { if (j !== fi) return x; const n = { ...x, ...patch } as SvField & Record<string, unknown>; for (const k of Object.keys(patch)) if ((patch as Record<string, unknown>)[k] === undefined) delete n[k]; return n; }) })));
  const earlier = (si: number, fi: number) => secs.flatMap((s, i) => s.fields.filter((_, j) => i < si || (i === si && j < fi)));
  const save = () => run(() => rpc("sv_form_save", { _id: f.id, _rev: f.rev, _p: { title, purpose, acceptance: acc, spec } }), tr("wp5.FormEditor.1"), onSaved);
  return (
    <View style={{ gap: 10 }}><SSection title={tr("wp5.FormEditor.3", { v0: branch ? tr("wp5.FormEditor.2") : "" })} />
      {node}{ask.node}
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 20 }}>{branch ? tr("wp5.FormEditor.4") : ""}{tr("wp5.FormEditor.5")}</AppText>
      <TextField label={tr("wp5.FormEditor.6")} value={title} onChangeText={setTitle} />
      <TextField label={tr("wp5.FormEditor.7")} value={purpose} onChangeText={setPurpose} multiline />
      <TextField label={tr("wp5.FormEditor.8")} value={acc} onChangeText={setAcc} multiline />
      <Tog label={tr("wp5.FormEditor.9")} on={!!spec.steps} set={(v) => setSpec({ ...spec, steps: v })} />
      <Tog label={tr("wp5.FormEditor.10")} on={!!spec.print?.section_breaks} set={(v) => setSpec({ ...spec, print: { ...spec.print, section_breaks: v } })} />
      {secs.map((s, si) => (
        <View key={si} style={{ gap: 8, borderWidth: 1, borderColor: dk(th, "#D6ECE3", "line"), borderRadius: 16, padding: 10 }}>
          <TextField label={tr("wp5.FormEditor.11", { v0: si + 1 })} value={s.title} onChangeText={(v) => setSecs(secs.map((x, i) => (i === si ? { ...x, title: v } : x)))} />
          <StaffActions>
            <Button title={tr("wp5.FormEditor.12")} variant="ghost" disabled={si === 0} onPress={() => setSecs(mv(secs, si, -1))} />
            <Button title={tr("wp5.FormEditor.13")} variant="ghost" disabled={si === secs.length - 1} onPress={() => setSecs(mv(secs, si, 1))} />
            <Button title={tr("wp5.FormEditor.14")} variant="ghost" disabled={secs.length < 2} onPress={async () => { if (await ask.confirm(tr("wp5.FormEditor.15", { title: s.title }), tr("wp5.FormEditor.16"), tr("wp5.FormEditor.17"))) setSecs(secs.filter((_, i) => i !== si)); }} />
          </StaffActions>
          {s.fields.map((x, fi) => {
            const id = `${si}-${x.key}`; const isOpen = open === id; const prev = earlier(si, fi);
            return (
              <View key={x.key} style={{ gap: 6, backgroundColor: dk(th, "#F4FAF7", "bg"), borderRadius: 12, padding: 8 }}>
                <TextField label={tr("wp5.FormEditor.18")} value={x.label} onChangeText={(v) => setField(si, fi, { label: v })} />
                <AppText color={th.s.text2} style={{ fontSize: 12 }}>{fieldType(x.type)}{x.required ? tr("wp5.FormEditor.19") : ""}{x.when ? tr("wp5.FormEditor.20") : ""}{x.private ? tr("wp5.FormEditor.21") : ""}</AppText>
                <StaffActions>
                  <Button title={tr("wp5.FormEditor.12")} variant="ghost" disabled={fi === 0} onPress={() => setSecs(secs.map((y, i) => (i === si ? { ...y, fields: mv(y.fields, fi, -1) } : y)))} />
                  <Button title={tr("wp5.FormEditor.13")} variant="ghost" disabled={fi === s.fields.length - 1} onPress={() => setSecs(secs.map((y, i) => (i === si ? { ...y, fields: mv(y.fields, fi, 1) } : y)))} />
                  <Button title={isOpen ? tr("wp5.FormEditor.22") : tr("wp5.FormEditor.23")} variant="secondary" onPress={() => setOpen(isOpen ? null : id)} />
                  <Button title={tr("wp5.FormEditor.17")} variant="ghost" onPress={() => setSecs(secs.map((y, i) => (i === si ? { ...y, fields: y.fields.filter((_, j) => j !== fi) } : y)))} />
                </StaffActions>
                {isOpen ? (
                  <View style={{ gap: 8 }}>
                    <SelectField label={tr("wp5.FormEditor.24")} value={x.type} options={TYPES.map((t) => ({ value: t, label: fieldType(t) }))} onChange={(v) => setField(si, fi, { type: v as FieldType })} />
                    <Tog label={tr("wp5.FormEditor.25")} on={!!x.required} set={(v) => setField(si, fi, { required: v })} />
                    <Tog label={tr("wp5.FormEditor.26")} on={!!x.private} set={(v) => setField(si, fi, { private: v || undefined })} />
                    <TextField label={tr("wp5.FormEditor.27")} value={x.help ?? ""} onChangeText={(v) => setField(si, fi, { help: v || undefined })} />
                    <TextField label={tr("wp5.FormEditor.28")} value={x.example ?? ""} onChangeText={(v) => setField(si, fi, { example: v || undefined })} />
                    <SelectField label={tr("wp5.FormEditor.29")} value={x.when?.field ?? ""} options={[{ value: "", label: tr("wp5.FormEditor.30") }, ...prev.map((p) => ({ value: p.key, label: p.label }))]} onChange={(v) => setField(si, fi, { when: v ? { field: v, eq: x.when?.eq ?? "" } : undefined })} />
                    {x.when ? <TextField label={tr("wp5.FormEditor.31")} value={x.when.in ? x.when.in.join(tr("wp5.FormEditor.32")) : (x.when.eq ?? "")} onChangeText={(t) => { const v = t.split(/[،,]/).map((z) => z.trim()).filter(Boolean); setField(si, fi, { when: v.length > 1 ? { field: x.when!.field, in: v } : { field: x.when!.field, eq: v[0] ?? "" } }); }} /> : null}
                    {x.type === "select" ? <TextField label={tr("wp5.FormEditor.33")} value={(x.options ?? []).join("\n")} onChangeText={(v) => setField(si, fi, { options: lines(v) })} multiline /> : null}
                    {x.type === "indicators" ? (<>
                      <TextField label={tr("wp5.FormEditor.34")} value={(x.levels ?? []).join("\n")} onChangeText={(v) => setField(si, fi, { levels: lines(v) })} multiline />
                      <SelectField label={tr("wp5.FormEditor.35")} value={x.evidence ?? ""} options={[{ value: "", label: tr("wp5.FormEditor.36") }, { value: "optional", label: tr("wp5.FormEditor.37") }, { value: "required", label: tr("wp5.FormEditor.38") }]} onChange={(v) => setField(si, fi, { evidence: (v || undefined) as SvField["evidence"] })} />
                      <TextField label={tr("wp5.FormEditor.39")} value={Object.entries(x.level_desc ?? {}).map(([k, v]) => `${k}: ${v}`).join("\n")} onChangeText={(t) => { const o: Record<string, string> = {}; for (const l of lines(t)) { const i = l.indexOf(":"); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } setField(si, fi, { level_desc: Object.keys(o).length ? o : undefined }); }} multiline />
                      <TextField label={tr("wp5.FormEditor.40")} value={(x.items ?? []).map((i) => [i.code, i.label, i.look_for ?? ""].join(" | ")).join("\n")} onChangeText={(t) => setField(si, fi, { items: lines(t).map((l) => { const [code = "", label = "", look = ""] = l.split("|").map((z) => z.trim()); return look ? { code, label, look_for: look } : { code, label }; }) })} multiline />
                    </>) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
          <Button title={tr("wp5.FormEditor.41")} variant="secondary" onPress={() => { const key = newKey(spec); setSecs(secs.map((y, i) => (i === si ? { ...y, fields: [...y.fields, { key, label: tr("wp5.FormEditor.42"), type: "text" }] } : y))); setOpen(`${si}-${key}`); }} />
        </View>
      ))}
      <StaffActions>
        <Button title={tr("wp5.FormEditor.43")} variant="secondary" onPress={() => setSecs([...secs, { title: tr("wp5.FormEditor.44"), fields: [{ key: newKey(spec), label: tr("wp5.FormEditor.42"), type: "text" }] }])} />
        <Button title={tr("wp5.FormEditor.45")} disabled={busy} onPress={save} />
      </StaffActions>
    </View>
  );
}
