import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { fetchMyProfile } from "./profile";
import { uploadWithRetry } from "./upload";

const BUCKET = "avatars";

/** رابط موقّع للصورة (نفس مصدر الويب: my_profile.avatar_path ثم bucket avatars). */
export async function fetchMyAvatar(schoolId: string | null | undefined): Promise<{ path: string | null; url: string | null }> {
  const p = (await fetchMyProfile(schoolId)) as { avatar_path?: string | null } | null;
  const path = p?.avatar_path ?? null;
  if (!path) return { path: null, url: null };
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return { path, url: data?.signedUrl ?? null };
}

/** رابط موقّع لصورة طرف آخر في محادثة (avatar_path القادم من my_conversations). يفشل بأمان: أي خطأ أو رفض من التخزين = بلا صورة، وتبقى الحروف الاحتياطية. */
const peerCache = new Map<string, { url: string | null; exp: number }>();
export async function fetchPeerAvatarUrl(path: string): Promise<string | null> {
  const hit = peerCache.get(path);
  if (hit && hit.exp > Date.now()) return hit.url;
  let url: string | null = null;
  try {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
    url = error ? null : data?.signedUrl ?? null;
  } catch { url = null; }
  peerCache.set(path, { url, exp: Date.now() + 55 * 60 * 1000 });
  return url;
}

/** رفع صورة جديدة لمسار المستخدم نفسه ثم set_my_avatar وحذف القديمة (كما في الويب). */
export async function uploadMyAvatar(file: { uri: string; mime: string }, oldPath: string | null): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error(t("avatar.loginRequired"));
  const ext = file.mime === "image/png" ? "png" : "jpg";
  const path = `${uid}/avatar-${Date.now()}.${ext}`;
  const buf = await (await fetch(file.uri)).arrayBuffer();
  const up = await uploadWithRetry(BUCKET, path, buf, { contentType: file.mime });
  if (up.error) throw new Error(t("avatar.uploadFailed"));
  const { error } = await supabase.rpc("set_my_avatar" as never, { _path: path } as never);
  if (error) { await supabase.storage.from(BUCKET).remove([path]); throw new Error(t("avatar.saveFailed")); }
  if (oldPath) await supabase.storage.from(BUCKET).remove([oldPath]);
}
