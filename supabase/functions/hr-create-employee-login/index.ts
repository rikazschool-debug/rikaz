// @ts-nocheck (Deno edge function; excluded from the app typecheck)
// Supabase Edge Function (Deno): hr-create-employee-login
// Native equivalent of the web server function createHrEmployeeLogin (smart-school-management src/lib/accounts.functions.ts).
// HR adds an employee with a new ID + OTP login. The auth user is created locked (banned) and recorded in hr_login_pending;
// hr_employee_create_login (run with the CALLER's permissions) writes the file + membership (+ teacher) in one transaction;
// only then is the login unlocked. Retries reuse the same pending account, so nothing is duplicated.
// NOT DEPLOYED. Needs env: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (all provided by the platform).
// Errors are returned as HTTP 200 {error: "<arabic message>"} so the app can show them verbatim.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const STAFF_DOMAIN = "staff.rikaz.app";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HR_DIRECTOR = "tpl:مدير إدارة الموارد البشرية";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200, headers: { ...CORS, "content-type": "application/json" } });

type Input = { orgId: string; base: string; p: Record<string, string>; reason?: string | null };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    if (!auth.startsWith("Bearer ")) return json({ error: "غير مصرح" });
    const url = Deno.env.get("SUPABASE_URL")!;
    const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: u, error: ue } = await caller.auth.getUser();
    if (ue || !u.user) return json({ error: "غير مصرح" });
    const userId = u.user.id;

    const d = (await req.json()) as Input;
    if (!UUID.test(d?.orgId ?? "")) return json({ error: "مؤسسة غير صالحة" });
    if (!d.p || typeof d.p !== "object" || typeof d.base !== "string") return json({ error: "بيانات غير صالحة" });
    const nid = (d.p["national_id"] ?? "").replace(/\D/g, "");
    if (!/^[12]\d{9}$/.test(nid)) return json({ error: "رقم الهوية/الإقامة غير صحيح" });
    // only the HR director may be created in the central administration (no school); the server re-checks
    if (!UUID.test(d.p["school_id"] ?? "") && !(d.base === HR_DIRECTOR && !d.p["school_id"])) return json({ error: "اختر المدرسة" });

    const { data: allowed } = d.p["school_id"]
      ? await caller.rpc("hr_login_roles", { _org: d.orgId, _school: d.p["school_id"] })
      : await caller.rpc("hr_login_central_roles", { _org: d.orgId });
    if (!((allowed as string[] | null) ?? []).includes(d.base)) return json({ error: "لا يمكنك منح هذا الدور" });

    const { data: pre, error: preErr } = await caller.rpc("hr_login_precheck", { _org: d.orgId, _nid: nid, _phone: d.p["phone"] ?? "" });
    if (preErr) return json({ error: preErr.message });
    if (((pre as unknown[]) ?? []).length) return json({ conflicts: pre });

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: pend } = await admin.from("hr_login_pending").select("user_id").eq("org_id", d.orgId).eq("actor", userId).eq("national_id", nid).maybeSingle();
    let uid: string | null = (pend as { user_id: string } | null)?.user_id ?? null;
    if (!uid) {
      const email = `id-${crypto.randomUUID().slice(0, 12)}@${STAFF_DOMAIN}`;
      const c = await admin.auth.admin.createUser({ email, email_confirm: true, ban_duration: "876000h", user_metadata: { full_name: (d.p["full_name"] ?? "").trim() } });
      if (c.error || !c.data.user) return json({ error: "تعذّر إنشاء حساب الدخول" });
      uid = c.data.user.id;
      const ins = await admin.from("hr_login_pending").insert({ user_id: uid, org_id: d.orgId, actor: userId, national_id: nid });
      if (ins.error) { await admin.auth.admin.deleteUser(uid).catch(() => undefined); return json({ error: "تعذّر حجز حساب الدخول؛ أعد المحاولة" }); }
    }
    const { data: empId, error } = await caller.rpc("hr_employee_create_login", { _org: d.orgId, _uid: uid, _base: d.base, _p: d.p, _reason: d.reason ?? null });
    if (error) {
      const m = /CONFLICT:(.*)$/.exec(error.message);
      if (m) return json({ conflicts: JSON.parse(m[1]!) });
      return json({ error: error.message }); // login stays locked + pending; a retry reuses it
    }
    const ub = await admin.auth.admin.updateUserById(uid, { ban_duration: "none" });
    if (ub.error) return json({ error: "حُفظ الملف لكن تعذّر تفعيل الدخول؛ أعد المحاولة لإكماله" });
    return json({ employeeId: empId as string, userId: uid });
  } catch (_e) {
    return json({ error: "تعذّر إنشاء حساب الدخول" });
  }
});
