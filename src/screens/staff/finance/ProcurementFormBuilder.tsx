import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { BarChart3 } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { pcForms, pcFormSave, pcFormPublish, pcFormDiscard, type Row } from "../../../api/staff-finance";
import { Callout } from "./ui";

const TYPES: Record<string, string> = { text: "نص قصير", longtext: "نص طويل", number: "رقم", date: "تاريخ", choice: "قائمة اختيار", file: "مرفق" };
const move = <T,>(a: T[], i: number, d: number) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return a; [b[i], b[j]] = [b[j]!, b[i]!]; return b; };

/** نموذج إدخال الفواتير: مسودة (ترتيب، تسمية، وصف، إلزامي، حقول إضافية) ثم نشر بسبب. الحقول المالية محمية في الخادم؛ التعديل لمن يملك settings=org. */
export const FormBuilder: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => pcForms(org), [org]);
  if (!q.data) return <AppText color="#6B7F79">جارٍ التحميل…</AppText>;
  return <Editor key={q.data.versions.map((v) => v["id"]).join()} org={org} data={q.data} reload={q.reload} />;
};

const Editor: React.FC<{ org: string; data: { default_core: Row[]; can_edit: boolean; versions: Row[] }; reload: () => void }> = ({ org, data, reload }) => {
  const draft = data.versions.find((v) => v["status"] === "draft"); const pub = data.versions.find((v) => v["status"] === "published");
  const base = draft ?? pub;
  const [core, setCore] = useState<Row[]>((base?.["core"] as Row[]) ?? data.default_core);
  const [fields, setFields] = useState<Row[]>(((base?.["fields"] as Row[]) ?? []).map((f) => ({ ...f, optionsText: ((f["options"] as string[]) ?? []).join("، ") })));
  const [preview, setPreview] = useState(false);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const ro = !data.can_edit;
  const body = () => fields.map((f) => ({ key: f["key"], label: f["label"], help: f["help"], type: f["type"], required: f["required"], options: f["type"] === "choice" ? String(f["optionsText"] ?? "").split(/[،,]/).map((x) => x.trim()).filter(Boolean) : [] }));
  const setC = (i: number, p: Row) => setCore(core.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const setF = (i: number, p: Row) => setFields(fields.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const publish = async () => {
    const why = await ask.askText({ title: "سبب النشر (يُحفظ في السجل). يؤثر في الفواتير الجديدة فقط.", label: "السبب", required: true }); if (!why) return;
    await run(async () => { await pcFormSave(org, core, body()); await pcFormPublish(org, why); }, "نُشر الإصدار الجديد", reload);
  };
  return (
    <>
      {ask.node}{node}
      <SSection title="نموذج إدخال الفواتير" />
      <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 20 }}>{pub ? `المنشور: الإصدار ${pub["version"]}${pub["published_by"] ? ` — ${pub["published_by"]}` : ""}` : "لا يوجد إصدار منشور، يُستخدم النموذج الافتراضي"}{draft ? ` · مسودة الإصدار ${draft["version"]}` : ""}</AppText>
      <Callout>الحقول المالية (البيان، المورد، تاريخ الشراء، البنود، الضريبة، الفرع المستفيد) محمية: تسمية وترتيب ووصف فقط. يمكن حذف باقي الحقول من النموذج أو إعادتها وإضافة حقول جديدة. النموذج لا يمنح صلاحيات ولا يتجاوز الاعتماد.{ro ? " عرض فقط: التعديل لمن يملك صلاحية الإعدادات على المؤسسة." : ""}</Callout>
      <SSection title="الحقول الأساسية" />
      {core.map((c, i) => (
        <StaffRow key={String(c["key"])} icon={BarChart3} tone={c["hidden"] ? "muted" : "mint"} title={String(c["label"] ?? c["key"])} lines={[`${c["protected"] ? "محمي · " : ""}${c["hidden"] ? "محذوف من النموذج" : c["required"] ? "إلزامي" : "اختياري"}`]}>
          {ro ? null : <View style={{ gap: 6 }}>
            <TextField label="التسمية" value={String(c["label"] ?? "")} onChangeText={(v) => setC(i, { label: v })} />
            <TextField label="وصف مساعد" value={String(c["help"] ?? "")} onChangeText={(v) => setC(i, { help: v })} />
            <StaffActions>
              <Button title="↑" variant="ghost" onPress={() => setCore(move(core, i, -1))} /><Button title="↓" variant="ghost" onPress={() => setCore(move(core, i, 1))} />
              {c["protected"] ? null : <>{c["hidden"] ? null : <Button title={c["required"] ? "✓ إلزامي" : "إلزامي"} variant="secondary" onPress={() => setC(i, { required: !c["required"] })} />}
                <Button title={c["hidden"] ? "إعادة الحقل" : "حذف من النموذج"} variant="ghost" onPress={() => setC(i, { hidden: !c["hidden"], required: false })} /></>}
            </StaffActions>
          </View>}
        </StaffRow>
      ))}
      <SSection title="حقول إضافية" />
      {fields.map((f, i) => (
        <View key={i} style={{ gap: 6 }}>
          <TextField label={`اسم الحقل ${i + 1}`} value={String(f["label"] ?? "")} onChangeText={(v) => setF(i, { label: v })} editable={!ro} />
          <SelectField label="النوع" value={String(f["type"])} onChange={(v) => setF(i, { type: v })} options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} />
          {f["type"] === "choice" ? <TextField label="الخيارات مفصولة بفاصلة" value={String(f["optionsText"] ?? "")} onChangeText={(v) => setF(i, { optionsText: v })} editable={!ro} /> : null}
          <TextField label="وصف مساعد" value={String(f["help"] ?? "")} onChangeText={(v) => setF(i, { help: v })} editable={!ro} />
          {ro ? null : <StaffActions>
            <Button title="↑" variant="ghost" onPress={() => setFields(move(fields, i, -1))} /><Button title="↓" variant="ghost" onPress={() => setFields(move(fields, i, 1))} />
            <Button title={f["required"] ? "✓ إلزامي" : "إلزامي"} variant="secondary" onPress={() => setF(i, { required: !f["required"] })} />
            <Button title="حذف الحقل" variant="ghost" onPress={() => setFields(fields.filter((_, j) => j !== i))} />
          </StaffActions>}
        </View>
      ))}
      {!ro && fields.length < 20 ? <StaffActions><Button title="إضافة حقل" variant="secondary" onPress={() => setFields([...fields, { label: "", type: "text", required: false, help: "" }])} /></StaffActions> : null}
      <StaffActions>
        <Button title={preview ? "إخفاء المعاينة" : "معاينة"} variant="ghost" onPress={() => setPreview(!preview)} />
        {ro ? null : <>
          <Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => void run(() => pcFormSave(org, core, body()), "حُفظت المسودة", reload)} />
          <Button title="نشر" disabled={busy} onPress={() => void publish()} />
          {draft ? <Button title="حذف المسودة" variant="ghost" onPress={async () => { if (await ask.confirm("حذف المسودة؟", "الإصدار المنشور لا يتأثر.")) await run(() => pcFormDiscard(org), "حُذفت المسودة", reload); }} /> : null}
        </>}
      </StaffActions>
      {preview ? <Callout>{`معاينة (كما يراها مسجّل الفاتورة): ${[...core.filter((c) => !c["hidden"]).map((c) => `${c["label"]}${c["required"] && !c["protected"] ? " *" : ""}`), ...fields.map((f) => `${f["label"] || "—"}${f["required"] ? " *" : ""} (${TYPES[String(f["type"])]})`)].join(" · ")}`}</Callout> : null}
      {data.versions.filter((v) => v["status"] !== "draft").length ? <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>{`الإصدارات: ${data.versions.filter((v) => v["status"] !== "draft").map((v) => `${v["version"]} ${v["status"] === "published" ? "منشور" : "مؤرشف"}`).join(" · ")}`}</AppText> : null}
    </>
  );
};
