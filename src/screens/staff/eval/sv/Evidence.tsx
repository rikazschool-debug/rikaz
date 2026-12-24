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
import { fetchWithTimeout, NET_TIMEOUT_MS } from "../../../../lib/net";
import { rpc } from "../../../../api/staff-eval";
import { useLoad } from "../../../../hooks/useLoad";
import { useTheme, useThemedStyles, type Theme } from "../../../../theme/ThemeProvider";

import { tr } from "../../../../i18n/tr";
const LIMIT = 10485760;
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const OK = ["image/jpeg", "image/png", "image/webp", "application/pdf", DOCX];
type Ev = { id: string; name: string; path: string; mime: string; size: number; teacher_visible: boolean; recommendation_id: string | null };
type RecLite = { id: string; no: number; action: string; can_update: boolean; state: string };

async function call(action: "upload" | "read", id: string, body?: ArrayBuffer, mime?: string): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession(); const token = data.session?.access_token; if (!token) throw new Error(tr("wp5.Evidence.1"));
  // الرفع يمر بدالة الحافة مباشرة، فمهلة الرفع تُمرَّر هنا أيضًا حتى لا يعلّق الملف بلا نهاية.
  const res = await fetchWithTimeout(`${CONFIG.supabaseUrl}/functions/v1/sv-evidence?action=${action}&id=${encodeURIComponent(id)}`, { method: "POST", headers: { Authorization: `Bearer ${token}`, apikey: CONFIG.supabaseKey, ...(mime ? { "Content-Type": mime } : {}) }, body }, NET_TIMEOUT_MS.upload);
  const out = (await res.json().catch(() => ({}))) as Record<string, string>;
  if (!res.ok) throw new Error(out["error"] || tr("wp5.Evidence.2"));
  return out;
}

/** Pick a file (document picker), validate type/size locally (the edge function re-validates), create the pending row with `create`, then upload it. */
export async function pickAndUploadEvidence(create: (f: { name: string; mime: string; size: number }) => Promise<{ id: string }>): Promise<boolean> {
  const r = await DocumentPicker.getDocumentAsync({ type: OK, copyToCacheDirectory: true }); const a = r.assets?.[0]; if (r.canceled || !a) return false;
  const mime = a.mimeType ?? ""; const size = a.size ?? 0;
  if (!OK.includes(mime)) throw new Error(tr("wp5.Evidence.3"));
  if (size > LIMIT) throw new Error(tr("wp5.Evidence.4"));
  const f = await create({ name: a.name, mime, size });
  await call("upload", f.id, await (await fetch(a.uri)).arrayBuffer(), mime);
  return true;
}
export async function openEvidence(id: string): Promise<void> { const r = await call("read", id); if (r["url"]) await Linking.openURL(r["url"]); }

export function EvidencePanel({ plan, visit, canWork, recommendations = [] }: { plan?: string; visit?: string; canWork: boolean; recommendations?: RecLite[] }) { const th = useTheme(); 
  const q = useLoad(() => rpc<Ev[]>("sv3_file_list", { _plan: plan ?? null, _visit: visit ?? null }), [plan, visit]);
  const [rec, setRec] = useState(""); const [shared, setShared] = useState(false); const { busy, run, node } = useRunner();
  const own = recommendations.filter((r) => r.can_update && r.state !== "completed");
  const allowed = canWork || (!!rec && own.some((r) => r.id === rec));
  const send = async (uri: string, name: string, mime: string, size: number) => {
    if (!OK.includes(mime)) throw new Error(tr("wp5.Evidence.3"));
    if (size > LIMIT) throw new Error(tr("wp5.Evidence.4"));
    const f = await rpc<{ id: string }>("sv3_file_create", { _p: { plan_id: plan ?? null, visit_id: visit ?? null, recommendation_id: rec || null, name, mime, size, teacher_visible: shared } });
    await call("upload", f.id, await (await fetch(uri)).arrayBuffer(), mime);
  };
  const pick = () => run(async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: OK, copyToCacheDirectory: true }); const a = r.assets?.[0]; if (r.canceled || !a) return;
    await send(a.uri, a.name, a.mimeType ?? "", a.size ?? 0);
  }, tr("wp5.Evidence.5"), q.reload);
  const shoot = () => run(async () => {
    const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) throw new Error(tr("wp5.Evidence.6"));
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.7 }); const a = r.assets?.[0]; if (r.canceled || !a) return;
    await send(a.uri, tr("wp5.Evidence.7", { v0: Date.now() }), "image/jpeg", a.fileSize ?? 0);
  }, tr("wp5.Evidence.5"), q.reload);
  const open = (f: Ev) => run(async () => { const r = await call("read", f.id); if (r["url"]) await Linking.openURL(r["url"]); }, tr("wp5.Evidence.8"));
  return (<>
    <SSection title={tr("wp5.Evidence.9")} />
    {node}
    {canWork || own.length ? (<>
      {recommendations.length ? <SelectField label={tr("wp5.Evidence.10")} value={rec} options={[{ value: "", label: tr("wp5.Evidence.11") }, ...(canWork ? recommendations : own).map((r) => ({ value: r.id, label: tr("wp5.Evidence.12", { no: r.no, action: r.action }) }))]} onChange={setRec} /> : null}
      {canWork && !plan ? <SChips items={[{ key: "n", label: tr("wp5.Evidence.13") }, { key: "y", label: tr("wp5.Evidence.14") }]} value={shared ? "y" : "n"} onChange={(v) => setShared(v === "y")} label={tr("wp5.Evidence.15")} /> : null}
      <StaffActions><Button title={tr("wp5.Evidence.16")} variant="secondary" disabled={busy || !allowed} onPress={pick} /><Button title={tr("wp5.Evidence.17")} variant="secondary" disabled={busy || !allowed} onPress={shoot} /></StaffActions>
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp5.Evidence.18")}{busy ? tr("wp5.Evidence.19") : ""}</AppText>
    </>) : null}
    {q.error ? <Notice tone="error">{tr("wp5.Evidence.20")}</Notice> : null}
    {(q.data ?? []).map((f) => <StaffRow key={f.id} icon={FileText} title={f.name} lines={[f.teacher_visible ? tr("wp5.Evidence.21") : tr("wp5.Evidence.13")]} onPress={() => void open(f)} />)}
    {!q.loading && !(q.data ?? []).length ? <AppText color={th.s.text2}>{tr("wp5.Evidence.22")}</AppText> : null}
  </>);
}
