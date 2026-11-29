import { supabase } from "./client";
import { fetchMyProfile } from "./profile";

const BUCKET = "avatars";

/** رابط موقّع للصورة (نفس مصدر الويب: my_profile.avatar_path ثم bucket avatars). */
export async function fetchMyAvatar(schoolId: string | null | undefined): Promise<{ path: string | null; url: string | null }> {
  const p = (await fetchMyProfile(schoolId)) as { avatar_path?: string | null } | null;
  const path = p?.avatar_path ?? null;
  if (!path) return { path: null, url: null };
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return { path, url: data?.signedUrl ?? null };
}

/** رفع صورة جديدة لمسار المستخدم نفسه ثم set_my_avatar وحذف القديمة (كما في الويب). */
export async function uploadMyAvatar(file: { uri: string; mime: string }, oldPath: string | null): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error("يجب تسجيل الدخول");
  const ext = file.mime === "image/png" ? "png" : "jpg";
  const path = `${uid}/avatar-${Date.now()}.${ext}`;
  const buf = await (await fetch(file.uri)).arrayBuffer();
  const up = await supabase.storage.from(BUCKET).upload(path, buf, { contentType: file.mime });
  if (up.error) throw new Error("تعذر رفع الصورة؛ أعد المحاولة.");
  const { error } = await supabase.rpc("set_my_avatar" as never, { _path: path } as never);
  if (error) { await supabase.storage.from(BUCKET).remove([path]); throw new Error("تعذر حفظ الصورة؛ أعد المحاولة."); }
  if (oldPath) await supabase.storage.from(BUCKET).remove([oldPath]);
}
