import { supabase } from "./client";
import { isDuplicateUploadError, isTransientUploadError, NET_RETRY_DELAY_MS } from "../lib/net";

/**
 * رفع ملف إلى التخزين مع محاولة ثانية واحدة عند انقطاع الشبكة أو خطأ خادم مؤقت.
 * لا تكرار لرفع ناجح، والرسالة العربية تبقى عند المستدعي (fam.uploadFailed وأخواتها).
 * إن وصل الرفع الأول ثم ضاع ردّه، تعيد المحاولة خطأ «موجود»؛ وهذا نجاح لا فشل.
 */
export async function uploadWithRetry(
  bucket: string,
  path: string,
  body: ArrayBuffer,
  opts: { contentType: string; upsert?: boolean },
): Promise<{ error: unknown }> {
  const attempt = async (): Promise<{ error: unknown }> => {
    try {
      return await supabase.storage.from(bucket).upload(path, body, opts);
    } catch (error) {
      return { error };
    }
  };
  const first = await attempt();
  if (!first.error || !isTransientUploadError(first.error)) return first;
  await new Promise<void>((done) => setTimeout(done, NET_RETRY_DELAY_MS));
  const second = await attempt();
  if (second.error && !opts.upsert && isDuplicateUploadError(second.error)) return { error: null };
  return second;
}
