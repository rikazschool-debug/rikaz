// @ts-nocheck  (Deno runtime; excluded from the app type check)
// Edge function: supervision evidence upload and read for the native app (workstream 08).
// Web source of truth: smart-school-management src/lib/supervision-files.functions.ts + supervision-file-validation.ts.
// NOT DEPLOYED by this change. Needs secrets SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (provided by the platform).
//
// Contract (same rules as the web server functions):
//   POST ?action=upload&id=<file id>   body = raw file bytes, Content-Type = file mime, Authorization = user JWT
//        1. sv3_file_meta(_file,_write:true) under the caller's JWT authorizes this exact pending file
//        2. size, mime and content are validated (no active content, 10 MB max)
//        3. upload to rikaz-files at meta.path with the service role (upsert:false)
//        4. sv3_file_meta again (permission still valid), SHA-256, _sv3_file_seal(service role)
//        -> { id }
//   POST ?action=read&id=<file id>     Authorization = user JWT
//        1. sv3_file_meta(_file,_write:false) under the caller's JWT
//        2. download with the service role, re-check meta, verify size and SHA-256 against the sealed hash
//        3. return a 60 second signed URL -> { url, mime, name }
// The service role is only used after the caller's own RPC call has authorized the exact file.
import { createClient } from "npm:@supabase/supabase-js@2";
import { unzipSync } from "npm:fflate@0.8.2";

const LIMIT = 10485760;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
type Meta = { id: string; path: string; name: string; mime: string; size: number; hash: string | null };
const ext: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx" };

function validate(bytes: Uint8Array, mime: string, name: string) {
  if (!bytes.length || bytes.length > LIMIT) throw Error("الملف يتجاوز الحد المسموح: 10 ميغابايت");
  const e = name.toLowerCase().split(".").at(-1);
  if (mime === "application/msword") throw Error("مستند Word القديم غير مدعوم للرفع الآمن؛ احفظه بصيغة DOCX أو PDF");
  if (!ext[mime] || (e !== ext[mime] && !(mime === "image/jpeg" && e === "jpeg"))) throw Error("نوع الملف وامتداده غير متطابقين");
  const at = (o: number, sig: number[]) => sig.every((v, i) => bytes[o + i] === v);
  const text = new TextDecoder("latin1").decode(bytes);
  let ok = false;
  if (mime === "image/png") ok = at(0, [137, 80, 78, 71, 13, 10, 26, 10]) && text.includes("IHDR") && text.includes("IEND");
  if (mime === "image/jpeg") ok = at(0, [255, 216, 255]) && at(bytes.length - 2, [255, 217]);
  if (mime === "image/webp") ok = text.startsWith("RIFF") && text.slice(8, 12) === "WEBP" && bytes.length >= 20;
  if (mime === "application/pdf") ok = text.startsWith("%PDF-") && text.slice(-1024).includes("%%EOF") && !/\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia)\b/.test(text);
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    let expanded = 0;
    for (let i = 0; i + 46 <= bytes.length; i++) if (at(i, [80, 75, 1, 2])) {
      const v = new DataView(bytes.buffer, bytes.byteOffset + i, 46);
      expanded += v.getUint32(24, true);
      if (expanded > 30 * 1024 * 1024 || (v.getUint16(8, true) & 1)) throw Error("مستند مضغوط كبير أو مشفر غير مدعوم");
    }
    if (!expanded) throw Error("بنية المستند غير صالحة");
    const entries = unzipSync(bytes);
    ok = !!entries["[Content_Types].xml"] && !!entries["word/document.xml"] && !Object.keys(entries).some((n) => /vba|embeddings|\.exe$|\.bin$|\.\.\//i.test(n)) && !Object.entries(entries).some(([n, b]) => n.endsWith(".rels") && /TargetMode\s*=\s*["']External/i.test(new TextDecoder().decode(b)));
  }
  if (!ok) throw Error("محتوى الملف لا يطابق نوعه أو يتضمن محتوى نشطًا غير مسموح");
}
const sha256 = async (b: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)), (x) => x.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "طريقة غير مدعومة" }, 405);
  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "غير مصرح" }, 401);
    const url = new URL(req.url); const action = url.searchParams.get("action"); const id = url.searchParams.get("id");
    if (!id || !/^[0-9a-f-]{36}$/i.test(id) || (action !== "upload" && action !== "read")) return json({ error: "طلب غير صالح" }, 400);
    const user = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const who = await user.auth.getUser(); if (who.error || !who.data.user) return json({ error: "غير مصرح" }, 401);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

    if (action === "upload") {
      const m = await user.rpc("sv3_file_meta", { _file: id, _write: true }); if (m.error) return json({ error: m.error.message }, 403);
      const meta = m.data as Meta;
      const declared = Number(req.headers.get("content-length") ?? 0); if (declared > LIMIT + 1024) return json({ error: "الملف يتجاوز الحد المسموح: 10 ميغابايت" }, 413);
      const bytes = new Uint8Array(await req.arrayBuffer());
      validate(bytes, meta.mime, meta.name);
      if (bytes.length !== meta.size || (req.headers.get("content-type") ?? "").split(";")[0].trim() !== meta.mime) return json({ error: "حجم الملف أو نوعه لا يطابق طلب الرفع" }, 400);
      const up = await admin.storage.from("rikaz-files").upload(meta.path, bytes, { contentType: meta.mime, upsert: false }); if (up.error) return json({ error: "تعذر حفظ الملف" }, 500);
      const again = await user.rpc("sv3_file_meta", { _file: id, _write: true });
      if (again.error) { await admin.storage.from("rikaz-files").remove([meta.path]); return json({ error: "انتهت صلاحية الرفع؛ لم يعتمد الملف" }, 403); }
      const seal = await admin.rpc("_sv3_file_seal", { _file: id, _hash: await sha256(bytes) }); if (seal.error) return json({ error: "تعذر اعتماد الملف" }, 500);
      return json({ id });
    }

    const m = await user.rpc("sv3_file_meta", { _file: id, _write: false }); if (m.error) return json({ error: "الملف غير متاح ضمن صلاحيتك الحالية" }, 403);
    const meta = m.data as Meta;
    const dl = await admin.storage.from("rikaz-files").download(meta.path); if (dl.error || !dl.data) return json({ error: "تعذر قراءة الملف" }, 500);
    const again = await user.rpc("sv3_file_meta", { _file: id, _write: false }); if (again.error) return json({ error: "انتهت صلاحية الاطلاع" }, 403);
    const bytes = new Uint8Array(await dl.data.arrayBuffer());
    if (bytes.length !== meta.size || (await sha256(bytes)) !== meta.hash) return json({ error: "تعذر التحقق من سلامة الملف" }, 500);
    const signed = await admin.storage.from("rikaz-files").createSignedUrl(meta.path, 60, { download: meta.name }); if (signed.error || !signed.data) return json({ error: "تعذر تجهيز الملف" }, 500);
    return json({ url: signed.data.signedUrl, mime: meta.mime, name: meta.name });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "تعذر تنفيذ الطلب" }, 400);
  }
});
