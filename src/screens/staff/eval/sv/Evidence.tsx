// المرفقات والشواهد للخطط والزيارات. مصدر الويب: src/components/supervision/evidence.tsx + src/lib/supervision-files.functions.ts
// الصلاحيات: canWork (can_work من الخادم) أو توصية يملك المستخدم can_update عليها. كل التحقق والرفع والختم في دالة الحافة sv-evidence (supabase/functions/sv-evidence) بعد sv3_file_meta بجلسة المستخدم.
// فرق عن الويب: المعاينة والتنزيل برابط موقّع مدته 60 ثانية يُفتح خارج التطبيق بدل عرض داخلي.
import React, { useState } from "react";
import { Linking } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { FileText } from "../../../../lib/icons";
import { AppText, Notice } from "../../../../components/ui";
import { SelectField } from "../../../../components/SelectField";
import { SChips, SSection } from "../../../../components/student/SKit";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner } from "../../../../components/staff/StaffKit";
import { supabase } from "../../../../api/client";
import { CONFIG } from "../../../../config";
import { rpc } from "../../../../api/staff-eval";
import { useLoad } from "../../../../hooks/useLoad";
import { T } from "../../../../theme/teacher";

const LIMIT = 10485760;
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const OK = ["image/jpeg", "image/png", "image/webp", "application/pdf", DOCX];
type Ev = { id: string; name: string; path: string; mime: string; size: number; teacher_visible: boolean; recommendation_id: string | null };
type RecLite = { id: string; no: number; action: string; can_update: boolean; state: string };

async function call(action: "upload" | "read", id: string, body?: ArrayBuffer, mime?: string): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession(); const token = data.session?.access_token; if (!token) throw new Error("انتهت الجلسة، سجّل الدخول من جديد");
  const res = await fetch(`${CONFIG.supabaseUrl}/functions/v1/sv-evidence?action=${action}&id=${encodeURIComponent(id)}`, { method: "POST", headers: { Authorization: `Bearer ${token}`, apikey: CONFIG.supabaseKey, ...(mime ? { "Content-Type": mime } : {}) }, body });
  const out = (await res.json().catch(() => ({}))) as Record<string, string>;
  if (!res.ok) throw new Error(out["error"] || "تعذر تنفيذ الطلب");
  return out;
}

/** Pick a file (document picker), validate type/size locally (the edge function re-validates), create the pending row with `create`, then upload it. */
export async function pickAndUploadEvidence(create: (f: { name: string; mime: string; size: number }) => Promise<{ id: string }>): Promise<boolean> {
  const r = await DocumentPicker.getDocumentAsync({ type: OK, copyToCacheDirectory: true }); const a = r.assets?.[0]; if (r.canceled || !a) return false;
  const mime = a.mimeType ?? ""; const size = a.size ?? 0;
  if (!OK.includes(mime)) throw new Error("النوع غير مدعوم: JPEG وPNG وWebP وPDF وDOCX فقط");
  if (size > LIMIT) throw new Error("الملف يتجاوز الحد المسموح: 10 ميغابايت");
  const f = await create({ name: a.name, mime, size });
  await call("upload", f.id, await (await fetch(a.uri)).arrayBuffer(), mime);
  return true;
}
export async function openEvidence(id: string): Promise<void> { const r = await call("read", id); if (r["url"]) await Linking.openURL(r["url"]); }

export function EvidencePanel({ plan, visit, canWork, recommendations = [] }: { plan?: string; visit?: string; canWork: boolean; recommendations?: RecLite[] }) {
  const q = useLoad(() => rpc<Ev[]>("sv3_file_list", { _plan: plan ?? null, _visit: visit ?? null }), [plan, visit]);
  const [rec, setRec] = useState(""); const [shared, setShared] = useState(false); const { busy, run, node } = useRunner();
  const own = recommendations.filter((r) => r.can_update && r.state !== "completed");
  const allowed = canWork || (!!rec && own.some((r) => r.id === rec));
  const send = async (uri: string, name: string, mime: string, size: number) => {
    if (!OK.includes(mime)) throw new Error("النوع غير مدعوم: JPEG وPNG وWebP وPDF وDOCX فقط");
    if (size > LIMIT) throw new Error("الملف يتجاوز الحد المسموح: 10 ميغابايت");
    const f = await rpc<{ id: string }>("sv3_file_create", { _p: { plan_id: plan ?? null, visit_id: visit ?? null, recommendation_id: rec || null, name, mime, size, teacher_visible: shared } });
    await call("upload", f.id, await (await fetch(uri)).arrayBuffer(), mime);
  };
  const pick = () => run(async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: OK, copyToCacheDirectory: true }); const a = r.assets?.[0]; if (r.canceled || !a) return;
    await send(a.uri, a.name, a.mimeType ?? "", a.size ?? 0);
  }, "حُفظ الشاهد", q.reload);
  const shoot = () => run(async () => {
    const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) throw new Error("لا إذن للكاميرا");
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.7 }); const a = r.assets?.[0]; if (r.canceled || !a) return;
    await send(a.uri, `شاهد-${Date.now()}.jpg`, "image/jpeg", a.fileSize ?? 0);
  }, "حُفظ الشاهد", q.reload);
  const open = (f: Ev) => run(async () => { const r = await call("read", f.id); if (r["url"]) await Linking.openURL(r["url"]); }, "فُتح الملف");
  return (<>
    <SSection title="المرفقات والشواهد" />
    {node}
    {canWork || own.length ? (<>
      {recommendations.length ? <SelectField label="ربط الشاهد بالتوصية" value={rec} options={[{ value: "", label: "شاهد الزيارة" }, ...(canWork ? recommendations : own).map((r) => ({ value: r.id, label: `التوصية ${r.no}: ${r.action}` }))]} onChange={setRec} /> : null}
      {canWork && !plan ? <SChips items={[{ key: "n", label: "للمراجعة الداخلية" }, { key: "y", label: "يظهر للمعلم المعني" }]} value={shared ? "y" : "n"} onChange={(v) => setShared(v === "y")} label="ظهور الشاهد" /> : null}
      <StaffActions><Button title="إرفاق ملف" variant="secondary" disabled={busy || !allowed} onPress={pick} /><Button title="التقاط صورة" variant="secondary" disabled={busy || !allowed} onPress={shoot} /></StaffActions>
      <AppText color={T.text2} style={{ fontSize: 12 }}>JPEG وPNG وWebP وPDF وDOCX — حتى 10 ميغابايت. {busy ? "جارٍ التنفيذ…" : ""}</AppText>
    </>) : null}
    {q.error ? <Notice tone="error">تعذر تحميل المرفقات</Notice> : null}
    {(q.data ?? []).map((f) => <StaffRow key={f.id} icon={FileText} title={f.name} lines={[f.teacher_visible ? "مشترك مع المعلم" : "للمراجعة الداخلية"]} onPress={() => void open(f)} />)}
    {!q.loading && !(q.data ?? []).length ? <AppText color={T.text2}>لا مرفقات.</AppText> : null}
  </>);
}
