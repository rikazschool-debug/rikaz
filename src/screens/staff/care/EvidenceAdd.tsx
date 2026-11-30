/**
 * إضافة دليل لخطة علاجية (رفع صور/PDF أو ربط اختبار/واجب).
 * مصدر الويب: components/education/plan-evidence.tsx (EvidenceTab) · RPC: edu_evidence_add, edu_evidence_links
 * مفتاح الصلاحية: can_edit للسجل من edu_find (الخادم هو الحكم).
 * الفرق عن الويب: لا تدوير ولا إعادة ترتيب للصفحات؛ تُرفع بترتيب الاختيار.
 */
/**
 * إضافة دليل لخطة علاجية (رفع صور/PDF أو ربط اختبار/واجب).
 * مصدر الويب: components/education/plan-evidence.tsx (EvidenceTab) · RPC: edu_evidence_add, edu_evidence_links
 * مفتاح الصلاحية: can_edit للسجل من edu_find (الخادم هو الحكم).
 * الفرق عن الويب: لا تدوير ولا إعادة ترتيب للصفحات؛ تُرفع بترتيب الاختيار.
 */
import React, { useState } from "react";
import { StaffActions, StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { careRpc as rpc, uploadStored } from "../../../api/staff-care";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { pickDocuments, pickImages } from "../../shared/ChatMedia";
import { Fld, FormBox, Note, Pick, PickList, ltr } from "./careKit";
import { t as tt } from "../../../i18n";

type Picked = { key: string; uri: string; name: string; mime: string; size: number };
let editSeq = 0;
/** صورة واحدة مع محرّر النظام (قص وتدوير)، والتدوير بعد الاختيار يتم بـ rotatePage. */
/** صورة واحدة مع محرّر النظام (قص وتدوير)، والتدوير بعد الاختيار يتم بـ rotatePage. */
export async function pickEdited(camera: boolean): Promise<Picked[] | "denied"> {
  const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return "denied";
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7, allowsEditing: true };
  const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (r.canceled) return [];
  return r.assets.map((a) => ({ key: `e${++editSeq}-${Date.now()}`, uri: a.uri, name: tt("evAdd.1", { v0: Date.now() }), mime: a.mimeType || "image/jpeg", size: a.fileSize ?? 0 }));
}
/** قائمة الصفحات قبل الرفع: ترتيب (أعلى/أسفل) وإزالة. */
/** قائمة الصفحات قبل الرفع: ترتيب (أعلى/أسفل) وإزالة. */
export const PageList: React.FC<{ pages: Picked[]; setPages: (f: (x: Picked[]) => Picked[]) => void }> = ({ pages, setPages }) => {
  const move = (i: number, d: number) => setPages((ps) => { const n = [...ps]; const j = i + d; if (j < 0 || j >= n.length) return ps; [n[i], n[j]] = [n[j]!, n[i]!]; return n; });
  return (
    <>
      {pages.map((p, i) => (
        <FormBox key={p.key}>
          <Note>{`${ltr(i + 1)}. ${p.name}`}</Note>
          <StaffActions>
            <Button title={tt("evAdd.2")} variant="secondary" disabled={i === 0} onPress={() => move(i, -1)} />
            <Button title={tt("evAdd.3")} variant="secondary" disabled={i === pages.length - 1} onPress={() => move(i, 1)} />
            <RotateButtons page={p} onRotated={async (d) => { try { const r = await rotatePage(p, d); setPages((x) => x.map((y) => (y.key === p.key ? r : y))); } catch { /* تعذّر التدوير */ } }} />
            <Button title={tt("evAdd.4")} variant="secondary" onPress={() => setPages((x) => x.filter((y) => y.key !== p.key))} />
          </StaffActions>
        </FormBox>
      ))}
    </>
  );
};
/** تدوير صفحة (صورة) 90° مع الحفاظ على موضعها؛ ملفات PDF لا تُدوَّر. */
/** تدوير صفحة (صورة) 90° مع الحفاظ على موضعها؛ ملفات PDF لا تُدوَّر. */
export async function rotatePage<T extends { uri: string; name: string; mime: string }>(p: T, deg: number): Promise<T> {
  const ctx = ImageManipulator.manipulate(p.uri); ctx.rotate(deg);
  const img = await ctx.renderAsync(); const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return { ...p, uri: out.uri, mime: "image/jpeg", name: p.name.replace(/\.[^.]+$/, "") + ".jpg" };
}
export const RotateButtons: React.FC<{ page: { uri: string; mime: string }; onRotated: (deg: number) => Promise<void> }> = ({ page, onRotated }) =>
  page.mime.startsWith("image/") ? (
    <>
      <Button title={tt("evAdd.5")} variant="secondary" onPress={() => void onRotated(90)} />
      <Button title={tt("evAdd.6")} variant="secondary" onPress={() => void onRotated(-90)} />
    </>
  ) : null;
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const EvidenceAdd: React.FC<{ id: string; goals: string[]; sessions: { id: string; label: string }[]; busy: boolean; run: (fn: () => Promise<unknown>, ok: string) => Promise<unknown> }> = ({ id, goals, sessions, busy, run }) => {
  const [mode, setMode] = useState("upload");
  const [v, setV] = useState({ title: "", goal: "", session: "", note: "", link: "" });
  const [pages, setPages] = useState<Picked[]>([]); const [msg, setMsg] = useState("");
  const links = useLoad(() => (mode === "link" ? rpc<{ id: string; title: string; type: string }[]>("edu_evidence_links", { _id: id }) : Promise.resolve([])), [id, mode]);
  const add = (r: Picked[] | "denied") => { if (r === "denied") { setMsg(tt("evAdd.7")); return; } const ok = r.filter((f) => TYPES.includes(f.mime)); setMsg(ok.length < r.length ? tt("evAdd.8") : ""); setPages((x) => [...x, ...ok].slice(0, 20)); };
  const ready = v.title.trim().length >= 2 && (mode === "upload" ? pages.length > 0 : !!v.link);
  const save = () => run(async () => {
    const base = { title: v.title, note: v.note, goal_index: v.goal === "" ? null : Number(v.goal), session_id: v.session || null };
    const p = mode === "upload" ? { ...base, kind: "upload", files: pages.map((x) => ({ name: x.name, mime: x.mime, size: x.size })) } : { ...base, kind: "link", link_type: (links.data ?? []).find((l) => l.id === v.link)?.type, link_id: v.link };
    const res = await rpc<{ id: string; files: { id: string; path: string }[] }>("edu_evidence_add", { _id: id, _p: p });
    let failed = 0;
    for (const [i, f] of res.files.entries()) { try { await uploadStored(f.path, pages[i]!.uri, pages[i]!.mime); } catch { failed += 1; } }
    setPages([]); setV({ title: "", goal: v.goal, session: "", note: "", link: "" });
    if (failed) throw new Error(tt("evAdd.9", { failed }));
  }, tt("evAdd.10"));
  return (
    <FormBox title={tt("evAdd.11")}>
      <Pick label={tt("evAdd.12")} value={mode} options={{ upload: tt("evAdd.13"), link: tt("evAdd.14") }} onChange={setMode} />
      <Fld label={tt("evAdd.15")} value={v.title} onChange={(t) => setV({ ...v, title: t })} placeholder={tt("evAdd.16")} />
      <Pick label={tt("evAdd.17")} value={v.goal} options={Object.fromEntries(goals.map((g, i) => [String(i), tt("evAdd.18", { v0: i + 1, g })]))} empty={tt("evAdd.19")} onChange={(g) => setV({ ...v, goal: g })} />
      <PickList label={tt("evAdd.20")} value={v.session} items={sessions.map((s) => ({ id: s.id, name: s.label }))} empty={tt("evAdd.21")} onChange={(s) => setV({ ...v, session: s })} />
      {mode === "upload" ? (
        <>
          {msg ? <Note tone="amber">{msg}</Note> : null}
          <StaffActions>
            <Button title={tt("evAdd.22")} variant="secondary" onPress={() => void pickImages(true).then(add)} />
            <Button title={tt("evAdd.23")} variant="secondary" onPress={() => void pickImages(false).then(add)} />
            <Button title={tt("evAdd.24")} variant="secondary" onPress={() => void pickDocuments().then((r) => add(r as Picked[]))} />
            <Button title={tt("evAdd.25")} variant="secondary" onPress={() => void pickEdited(true).then(add)} />
          </StaffActions>
          <PageList pages={pages} setPages={setPages} />
        </>
      ) : (
        <PickList label={tt("evAdd.26")} value={v.link} items={(links.data ?? []).map((l) => ({ id: l.id, name: `${l.type === "exam" ? tt("evAdd.27") : tt("evAdd.28")}: ${l.title}` }))} empty={links.loading ? tt("evAdd.29") : tt("evAdd.30")} onChange={(l) => setV({ ...v, link: l })} />
      )}
      <Fld label={tt("evAdd.31")} value={v.note} onChange={(n) => setV({ ...v, note: n })} multi />
      <Button title={tt("evAdd.32")} disabled={busy || !ready} onPress={() => void save()} />
      <Note>{tt("evAdd.33")}</Note>
    </FormBox>
  );
};

/** مرفقات الحالة الإرشادية (edu_case_attach). مصدر الويب: components/guidance/case-run.tsx (CaseFiles). */
/** مرفقات الحالة الإرشادية (edu_case_attach). مصدر الويب: components/guidance/case-run.tsx (CaseFiles). */
export const CaseAttach: React.FC<{ id: string; sessions: { id: string; label: string }[]; docTypes: Record<string, string>; busy: boolean; run: (fn: () => Promise<unknown>, ok: string) => Promise<unknown> }> = ({ id, sessions, docTypes, busy, run }) => {
  const [v, setV] = useState({ title: "", doc_type: "observation", note: "", session_id: "" });
  const [pages, setPages] = useState<Picked[]>([]); const [msg, setMsg] = useState("");
  const add = (r: Picked[] | "denied") => { if (r === "denied") { setMsg(tt("evAdd.7")); return; } const ok = r.filter((f) => TYPES.includes(f.mime)); setMsg(ok.length < r.length ? tt("evAdd.8") : ""); setPages((x) => [...x, ...ok].slice(0, 20)); };
  return (
    <FormBox title={tt("evAdd.34")}>
      <Fld label={tt("evAdd.35")} value={v.title} onChange={(t) => setV({ ...v, title: t })} />
      <Pick label={tt("evAdd.36")} value={v.doc_type} options={docTypes} onChange={(d) => setV({ ...v, doc_type: d })} />
      <PickList label={tt("evAdd.20")} value={v.session_id} items={sessions.map((s) => ({ id: s.id, name: s.label }))} empty={tt("evAdd.21")} onChange={(s) => setV({ ...v, session_id: s })} />
      <Fld label={tt("evAdd.31")} value={v.note} onChange={(n) => setV({ ...v, note: n })} multi />
      {msg ? <Note tone="amber">{msg}</Note> : null}
      <StaffActions>
        <Button title={tt("evAdd.22")} variant="secondary" onPress={() => void pickImages(true).then(add)} />
        <Button title={tt("evAdd.23")} variant="secondary" onPress={() => void pickImages(false).then(add)} />
        <Button title={tt("evAdd.24")} variant="secondary" onPress={() => void pickDocuments().then((r) => add(r as Picked[]))} />
            <Button title={tt("evAdd.25")} variant="secondary" onPress={() => void pickEdited(true).then(add)} />
      </StaffActions>
      <PageList pages={pages} setPages={setPages} />
      <Button title={tt("evAdd.37")} disabled={busy || v.title.trim().length < 2 || !pages.length} onPress={() => void run(async () => {
        const res = await rpc<{ files: { path: string }[] }>("edu_case_attach", { _id: id, _p: { ...v, session_id: v.session_id || null, files: pages.map((x) => ({ name: x.name, mime: x.mime, size: x.size })) } });
        let failed = 0;
        for (const [i, f] of res.files.entries()) { try { await uploadStored(f.path, pages[i]!.uri, pages[i]!.mime); } catch { failed += 1; } }
        setPages([]); setV({ ...v, title: "", note: "" });
        if (failed) throw new Error(tt("evAdd.38", { failed }));
      }, tt("evAdd.39"))} />
    </FormBox>
  );
};
