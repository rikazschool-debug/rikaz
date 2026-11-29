// محرر تعريف النموذج (مسودة). مصدر الويب: src/components/supervision/form-editor.tsx
// الصلاحيات: يظهر لمن يعيد الخادم f.can_edit له (مالك/مفوّض النماذج، أو مدير الفرع لاقتراح تخصيص). الحفظ عبر sv_form_save، والخادم يتحقق من المواصفة (private._sv_spec_ok).
import React, { useState } from "react";
import { View } from "react-native";
import { SSection } from "../../../../components/student/SKit";
import { AppText, TextField } from "../../../../components/ui";
import { SelectField } from "../../../../components/SelectField";
import { StaffBtn as Button, StaffActions, useRunner, useStaffAsk } from "../../../../components/staff/StaffKit";
import { rpc } from "../../../../api/staff-eval";
import { T } from "../../../../theme/teacher";
import { Tog } from "./ui";
import { fieldType } from "./forms";
import type { FieldType, SvField, SvForm, SvSpec } from "./model";

const TYPES: FieldType[] = ["text", "textarea", "date", "datetime", "number", "select", "list", "indicators", "goals", "actions", "recs"];
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const mv = <X,>(a: X[], i: number, d: number) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return b; [b[i], b[j]] = [b[j]!, b[i]!]; return b; };
function newKey(spec: SvSpec) { const used = new Set(spec.sections.flatMap((s) => s.fields.map((f) => f.key))); let i = 1; while (used.has(`f${i}`)) i++; return `f${i}`; }

export function FormEditor({ f, branch, onSaved }: { f: SvForm; branch: boolean; onSaved: () => void }) {
  const [title, setTitle] = useState(f.title); const [purpose, setPurpose] = useState(f.purpose); const [acc, setAcc] = useState(f.acceptance);
  const [spec, setSpec] = useState<SvSpec>(f.spec); const [open, setOpen] = useState<string | null>(null);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const secs = spec.sections;
  const setSecs = (s: SvSpec["sections"]) => setSpec({ ...spec, sections: s });
  const setField = (si: number, fi: number, patch: { [K in keyof SvField]?: SvField[K] | undefined }) => setSecs(secs.map((s, i) => (i !== si ? s : { ...s, fields: s.fields.map((x, j) => { if (j !== fi) return x; const n = { ...x, ...patch } as SvField & Record<string, unknown>; for (const k of Object.keys(patch)) if ((patch as Record<string, unknown>)[k] === undefined) delete n[k]; return n; }) })));
  const earlier = (si: number, fi: number) => secs.flatMap((s, i) => s.fields.filter((_, j) => i < si || (i === si && j < fi)));
  const save = () => run(() => rpc("sv_form_save", { _id: f.id, _rev: f.rev, _p: { title, purpose, acceptance: acc, spec } }), "حُفظت المسودة", onSaved);
  return (
    <View style={{ gap: 10 }}><SSection title={`تحرير المسودة${branch ? " — اقتراح تخصيص للفرع" : ""}`} />
      {node}{ask.node}
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 20 }}>{branch ? "لا يُنفّذ قبل اعتماد المالك أو مفوَّضه. " : ""}لا يمكن إضافة درجات أو أوزان. «لم يُلاحظ» و«لا ينطبق» تُضافان تلقائيًا للمؤشرات. الإعدادات هنا لا تمنح صلاحيات ولا تلغي منع الاعتماد الذاتي أو عزل الفروع أو انتهاء الإسناد.</AppText>
      <TextField label="العنوان" value={title} onChangeText={setTitle} />
      <TextField label="الغرض" value={purpose} onChangeText={setPurpose} multiline />
      <TextField label="معيار القبول" value={acc} onChangeText={setAcc} multiline />
      <Tog label="التعبئة بخطوات (قسم في كل صفحة)" on={!!spec.steps} set={(v) => setSpec({ ...spec, steps: v })} />
      <Tog label="كل قسم في صفحة مطبوعة" on={!!spec.print?.section_breaks} set={(v) => setSpec({ ...spec, print: { ...spec.print, section_breaks: v } })} />
      {secs.map((s, si) => (
        <View key={si} style={{ gap: 8, borderWidth: 1, borderColor: "#D6ECE3", borderRadius: 16, padding: 10 }}>
          <TextField label={`عنوان القسم ${si + 1}`} value={s.title} onChangeText={(v) => setSecs(secs.map((x, i) => (i === si ? { ...x, title: v } : x)))} />
          <StaffActions>
            <Button title="للأعلى" variant="ghost" disabled={si === 0} onPress={() => setSecs(mv(secs, si, -1))} />
            <Button title="للأسفل" variant="ghost" disabled={si === secs.length - 1} onPress={() => setSecs(mv(secs, si, 1))} />
            <Button title="حذف القسم" variant="ghost" disabled={secs.length < 2} onPress={async () => { if (await ask.confirm(`حذف القسم «${s.title}» وحقوله من المسودة؟`, "السجلات السابقة لا تتأثر.", "حذف")) setSecs(secs.filter((_, i) => i !== si)); }} />
          </StaffActions>
          {s.fields.map((x, fi) => {
            const id = `${si}-${x.key}`; const isOpen = open === id; const prev = earlier(si, fi);
            return (
              <View key={x.key} style={{ gap: 6, backgroundColor: "#F4FAF7", borderRadius: 12, padding: 8 }}>
                <TextField label="تسمية الحقل" value={x.label} onChangeText={(v) => setField(si, fi, { label: v })} />
                <AppText color={T.text2} style={{ fontSize: 12 }}>{fieldType(x.type)}{x.required ? " · إلزامي" : ""}{x.when ? " · مشروط" : ""}{x.private ? " · داخلي" : ""}</AppText>
                <StaffActions>
                  <Button title="للأعلى" variant="ghost" disabled={fi === 0} onPress={() => setSecs(secs.map((y, i) => (i === si ? { ...y, fields: mv(y.fields, fi, -1) } : y)))} />
                  <Button title="للأسفل" variant="ghost" disabled={fi === s.fields.length - 1} onPress={() => setSecs(secs.map((y, i) => (i === si ? { ...y, fields: mv(y.fields, fi, 1) } : y)))} />
                  <Button title={isOpen ? "إغلاق" : "إعدادات"} variant="secondary" onPress={() => setOpen(isOpen ? null : id)} />
                  <Button title="حذف" variant="ghost" onPress={() => setSecs(secs.map((y, i) => (i === si ? { ...y, fields: y.fields.filter((_, j) => j !== fi) } : y)))} />
                </StaffActions>
                {isOpen ? (
                  <View style={{ gap: 8 }}>
                    <SelectField label="النوع" value={x.type} options={TYPES.map((t) => ({ value: t, label: fieldType(t) }))} onChange={(v) => setField(si, fi, { type: v as FieldType })} />
                    <Tog label="إلزامي عند الإرسال" on={!!x.required} set={(v) => setField(si, fi, { required: v })} />
                    <Tog label="داخلي (لا يظهر في نسخة المعلم)" on={!!x.private} set={(v) => setField(si, fi, { private: v || undefined })} />
                    <TextField label="التعليمات" value={x.help ?? ""} onChangeText={(v) => setField(si, fi, { help: v || undefined })} />
                    <TextField label="مثال إرشادي" value={x.example ?? ""} onChangeText={(v) => setField(si, fi, { example: v || undefined })} />
                    <SelectField label="يظهر عندما" value={x.when?.field ?? ""} options={[{ value: "", label: "دائمًا" }, ...prev.map((p) => ({ value: p.key, label: p.label }))]} onChange={(v) => setField(si, fi, { when: v ? { field: v, eq: x.when?.eq ?? "" } : undefined })} />
                    {x.when ? <TextField label="تساوي الإجابة (افصل القيم بـ «،»)" value={x.when.in ? x.when.in.join("، ") : (x.when.eq ?? "")} onChangeText={(t) => { const v = t.split("،").map((z) => z.trim()).filter(Boolean); setField(si, fi, { when: v.length > 1 ? { field: x.when!.field, in: v } : { field: x.when!.field, eq: v[0] ?? "" } }); }} /> : null}
                    {x.type === "select" ? <TextField label="الخيارات (خيار في كل سطر)" value={(x.options ?? []).join("\n")} onChangeText={(v) => setField(si, fi, { options: lines(v) })} multiline /> : null}
                    {x.type === "indicators" ? (<>
                      <TextField label="مستويات السلّم الوصفي (مستوى في كل سطر)" value={(x.levels ?? []).join("\n")} onChangeText={(v) => setField(si, fi, { levels: lines(v) })} multiline />
                      <SelectField label="الشاهد لكل بند" value={x.evidence ?? ""} options={[{ value: "", label: "لا يُطلب" }, { value: "optional", label: "اختياري" }, { value: "required", label: "مطلوب عند اختيار مستوى" }]} onChange={(v) => setField(si, fi, { evidence: (v || undefined) as SvField["evidence"] })} />
                      <TextField label="وصف المستويات (المستوى: الوصف، سطر لكل مستوى)" value={Object.entries(x.level_desc ?? {}).map(([k, v]) => `${k}: ${v}`).join("\n")} onChangeText={(t) => { const o: Record<string, string> = {}; for (const l of lines(t)) { const i = l.indexOf(":"); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } setField(si, fi, { level_desc: Object.keys(o).length ? o : undefined }); }} multiline />
                      <TextField label="البنود (الرمز | النص | ما يُلاحظ، سطر لكل بند)" value={(x.items ?? []).map((i) => [i.code, i.label, i.look_for ?? ""].join(" | ")).join("\n")} onChangeText={(t) => setField(si, fi, { items: lines(t).map((l) => { const [code = "", label = "", look = ""] = l.split("|").map((z) => z.trim()); return look ? { code, label, look_for: look } : { code, label }; }) })} multiline />
                    </>) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
          <Button title="إضافة حقل" variant="secondary" onPress={() => { const key = newKey(spec); setSecs(secs.map((y, i) => (i === si ? { ...y, fields: [...y.fields, { key, label: "حقل جديد", type: "text" }] } : y))); setOpen(`${si}-${key}`); }} />
        </View>
      ))}
      <StaffActions>
        <Button title="إضافة قسم" variant="secondary" onPress={() => setSecs([...secs, { title: "قسم جديد", fields: [{ key: newKey(spec), label: "حقل جديد", type: "text" }] }])} />
        <Button title="حفظ المسودة" disabled={busy} onPress={save} />
      </StaffActions>
    </View>
  );
}
