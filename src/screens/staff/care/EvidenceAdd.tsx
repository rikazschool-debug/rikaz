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

type Picked = { key: string; uri: string; name: string; mime: string; size: number };
let editSeq = 0;
/** صورة واحدة مع محرّر النظام (قص وتدوير)، والتدوير بعد الاختيار يتم بـ rotatePage. */
export async function pickEdited(camera: boolean): Promise<Picked[] | "denied"> {
  const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return "denied";
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7, allowsEditing: true };
  const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (r.canceled) return [];
  return r.assets.map((a) => ({ key: `e${++editSeq}-${Date.now()}`, uri: a.uri, name: `صورة-${Date.now()}.jpg`, mime: a.mimeType || "image/jpeg", size: a.fileSize ?? 0 }));
}
/** قائمة الصفحات قبل الرفع: ترتيب (أعلى/أسفل) وإزالة. */
export const PageList: React.FC<{ pages: Picked[]; setPages: (f: (x: Picked[]) => Picked[]) => void }> = ({ pages, setPages }) => {
  const move = (i: number, d: number) => setPages((ps) => { const n = [...ps]; const j = i + d; if (j < 0 || j >= n.length) return ps; [n[i], n[j]] = [n[j]!, n[i]!]; return n; });
  return (
    <>
      {pages.map((p, i) => (
        <FormBox key={p.key}>
          <Note>{`${ltr(i + 1)}. ${p.name}`}</Note>
          <StaffActions>
            <Button title="أعلى" variant="secondary" disabled={i === 0} onPress={() => move(i, -1)} />
            <Button title="أسفل" variant="secondary" disabled={i === pages.length - 1} onPress={() => move(i, 1)} />
            <RotateButtons page={p} onRotated={async (d) => { try { const r = await rotatePage(p, d); setPages((x) => x.map((y) => (y.key === p.key ? r : y))); } catch { /* تعذّر التدوير */ } }} />
            <Button title="إزالة" variant="secondary" onPress={() => setPages((x) => x.filter((y) => y.key !== p.key))} />
          </StaffActions>
        </FormBox>
      ))}
    </>
  );
};
/** تدوير صفحة (صورة) 90° مع الحفاظ على موضعها؛ ملفات PDF لا تُدوَّر. */
export async function rotatePage<T extends { uri: string; name: string; mime: string }>(p: T, deg: number): Promise<T> {
  const ctx = ImageManipulator.manipulate(p.uri); ctx.rotate(deg);
  const img = await ctx.renderAsync(); const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return { ...p, uri: out.uri, mime: "image/jpeg", name: p.name.replace(/\.[^.]+$/, "") + ".jpg" };
}
export const RotateButtons: React.FC<{ page: { uri: string; mime: string }; onRotated: (deg: number) => Promise<void> }> = ({ page, onRotated }) =>
  page.mime.startsWith("image/") ? (
    <>
      <Button title="تدوير يمينًا" variant="secondary" onPress={() => void onRotated(90)} />
      <Button title="تدوير يسارًا" variant="secondary" onPress={() => void onRotated(-90)} />
    </>
  ) : null;
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const EvidenceAdd: React.FC<{ id: string; goals: string[]; sessions: { id: string; label: string }[]; busy: boolean; run: (fn: () => Promise<unknown>, ok: string) => Promise<unknown> }> = ({ id, goals, sessions, busy, run }) => {
  const [mode, setMode] = useState("upload");
  const [v, setV] = useState({ title: "", goal: "", session: "", note: "", link: "" });
  const [pages, setPages] = useState<Picked[]>([]); const [msg, setMsg] = useState("");
  const links = useLoad(() => (mode === "link" ? rpc<{ id: string; title: string; type: string }[]>("edu_evidence_links", { _id: id }) : Promise.resolve([])), [id, mode]);
  const add = (r: Picked[] | "denied") => { if (r === "denied") { setMsg("لم يُمنح إذن الكاميرا أو الصور"); return; } const ok = r.filter((f) => TYPES.includes(f.mime)); setMsg(ok.length < r.length ? "يُقبل الصور وملفات PDF فقط" : ""); setPages((x) => [...x, ...ok].slice(0, 20)); };
  const ready = v.title.trim().length >= 2 && (mode === "upload" ? pages.length > 0 : !!v.link);
  const save = () => run(async () => {
    const base = { title: v.title, note: v.note, goal_index: v.goal === "" ? null : Number(v.goal), session_id: v.session || null };
    const p = mode === "upload" ? { ...base, kind: "upload", files: pages.map((x) => ({ name: x.name, mime: x.mime, size: x.size })) } : { ...base, kind: "link", link_type: (links.data ?? []).find((l) => l.id === v.link)?.type, link_id: v.link };
    const res = await rpc<{ id: string; files: { id: string; path: string }[] }>("edu_evidence_add", { _id: id, _p: p });
    let failed = 0;
    for (const [i, f] of res.files.entries()) { try { await uploadStored(f.path, pages[i]!.uri, pages[i]!.mime); } catch { failed += 1; } }
    setPages([]); setV({ title: "", goal: v.goal, session: "", note: "", link: "" });
    if (failed) throw new Error(`تعذر رفع ${failed} صفحة؛ أضف الدليل مرة أخرى`);
  }, "أُضيف الدليل");
  return (
    <FormBox title="إضافة دليل جديد">
      <Pick label="الطريقة" value={mode} options={{ upload: "تصوير أو رفع", link: "ربط اختبار أو واجب" }} onChange={setMode} />
      <Fld label="عنوان الدليل" value={v.title} onChange={(t) => setV({ ...v, title: t })} placeholder="مثال: ورقة الاختبار القصير" />
      <Pick label="الهدف" value={v.goal} options={Object.fromEntries(goals.map((g, i) => [String(i), `الهدف ${i + 1}: ${g}`]))} empty="الخطة عامة" onChange={(g) => setV({ ...v, goal: g })} />
      <PickList label="الجلسة (اختياري)" value={v.session} items={sessions.map((s) => ({ id: s.id, name: s.label }))} empty="بدون جلسة" onChange={(s) => setV({ ...v, session: s })} />
      {mode === "upload" ? (
        <>
          {msg ? <Note tone="amber">{msg}</Note> : null}
          <StaffActions>
            <Button title="تصوير بالكاميرا" variant="secondary" onPress={() => void pickImages(true).then(add)} />
            <Button title="اختيار صور" variant="secondary" onPress={() => void pickImages(false).then(add)} />
            <Button title="ملف PDF" variant="secondary" onPress={() => void pickDocuments().then((r) => add(r as Picked[]))} />
            <Button title="تصوير وتحرير (تدوير/قص)" variant="secondary" onPress={() => void pickEdited(true).then(add)} />
          </StaffActions>
          <PageList pages={pages} setPages={setPages} />
        </>
      ) : (
        <PickList label="الواجب أو الاختبار" value={v.link} items={(links.data ?? []).map((l) => ({ id: l.id, name: `${l.type === "exam" ? "اختبار" : "واجب"}: ${l.title}` }))} empty={links.loading ? "جارٍ التحميل…" : "اختر"} onChange={(l) => setV({ ...v, link: l })} />
      )}
      <Fld label="ملاحظة (اختياري)" value={v.note} onChange={(n) => setV({ ...v, note: n })} multi />
      <Button title="حفظ الدليل" disabled={busy || !ready} onPress={() => void save()} />
      <Note>تُحفظ الملفات في تخزين خاص، ولا تُفتح إلا لمن يملك صلاحية الخطة عبر رابط مؤقت.</Note>
    </FormBox>
  );
};

/** مرفقات الحالة الإرشادية (edu_case_attach). مصدر الويب: components/guidance/case-run.tsx (CaseFiles). */
export const CaseAttach: React.FC<{ id: string; sessions: { id: string; label: string }[]; docTypes: Record<string, string>; busy: boolean; run: (fn: () => Promise<unknown>, ok: string) => Promise<unknown> }> = ({ id, sessions, docTypes, busy, run }) => {
  const [v, setV] = useState({ title: "", doc_type: "observation", note: "", session_id: "" });
  const [pages, setPages] = useState<Picked[]>([]); const [msg, setMsg] = useState("");
  const add = (r: Picked[] | "denied") => { if (r === "denied") { setMsg("لم يُمنح إذن الكاميرا أو الصور"); return; } const ok = r.filter((f) => TYPES.includes(f.mime)); setMsg(ok.length < r.length ? "يُقبل الصور وملفات PDF فقط" : ""); setPages((x) => [...x, ...ok].slice(0, 20)); };
  return (
    <FormBox title="إضافة مرفق (تصوير أو صور أو PDF)">
      <Fld label="عنوان المرفق" value={v.title} onChange={(t) => setV({ ...v, title: t })} />
      <Pick label="نوع المستند" value={v.doc_type} options={docTypes} onChange={(d) => setV({ ...v, doc_type: d })} />
      <PickList label="الجلسة (اختياري)" value={v.session_id} items={sessions.map((s) => ({ id: s.id, name: s.label }))} empty="بدون جلسة" onChange={(s) => setV({ ...v, session_id: s })} />
      <Fld label="ملاحظة (اختياري)" value={v.note} onChange={(n) => setV({ ...v, note: n })} multi />
      {msg ? <Note tone="amber">{msg}</Note> : null}
      <StaffActions>
        <Button title="تصوير بالكاميرا" variant="secondary" onPress={() => void pickImages(true).then(add)} />
        <Button title="اختيار صور" variant="secondary" onPress={() => void pickImages(false).then(add)} />
        <Button title="ملف PDF" variant="secondary" onPress={() => void pickDocuments().then((r) => add(r as Picked[]))} />
            <Button title="تصوير وتحرير (تدوير/قص)" variant="secondary" onPress={() => void pickEdited(true).then(add)} />
      </StaffActions>
      <PageList pages={pages} setPages={setPages} />
      <Button title="حفظ المرفق" disabled={busy || v.title.trim().length < 2 || !pages.length} onPress={() => void run(async () => {
        const res = await rpc<{ files: { path: string }[] }>("edu_case_attach", { _id: id, _p: { ...v, session_id: v.session_id || null, files: pages.map((x) => ({ name: x.name, mime: x.mime, size: x.size })) } });
        let failed = 0;
        for (const [i, f] of res.files.entries()) { try { await uploadStored(f.path, pages[i]!.uri, pages[i]!.mime); } catch { failed += 1; } }
        setPages([]); setV({ ...v, title: "", note: "" });
        if (failed) throw new Error(`تعذر رفع ${failed} صفحة؛ أضف المرفق مرة أخرى`);
      }, "أُضيف المرفق")} />
    </FormBox>
  );
};
