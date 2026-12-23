/**
 * حدود الشبكة المشتركة: مهلة قصوى لكل طلب، وإعادة محاولة واحدة للقراءات الآمنة فقط.
 * القاعدة: لا يُعاد أي طلب قد يكتب شيئًا (رسالة، مسح حضور، سداد) حتى لا يتكرر أثره على الخادم.
 */

/** مهل الطلبات بالمللي ثانية: واجهة البيانات، رفع الملفات (أطول)، ودوال الخادم. */
export const NET_TIMEOUT_MS = { api: 20000, upload: 180000, fn: 30000 } as const;

/** مهلة طلب الرمز القصير العمر: أقصر حتى تنتهي المحاولات قبل انتهاء صلاحية الرمز. */
export const NET_TOKEN_TIMEOUT_MS = 8000;

/** انتظار قصير قبل إعادة المحاولة الواحدة. */
export const NET_RETRY_DELAY_MS = 700;

/** حالات الخادم المؤقتة التي تستحق محاولة أخرى. */
export function isTransientStatus(status: number): boolean {
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

/** مسار الطلب بلا استعلام، من عنوان مطلق أو نسبي. */
export function pathOf(url: string): string {
  try {
    return new URL(url, "https://local.invalid").pathname;
  } catch {
    const cut = url.split("?")[0] ?? url;
    return cut.startsWith("/") ? cut : `/${cut}`;
  }
}

/**
 * مهلة الطلب: رفع الملفات يأخذ وقتًا أطول على شبكة الجوال، وباقي الطلبات حد ثابت.
 * إنشاء الروابط الموقّعة (object/sign) ليس رفعًا، فيبقى على المهلة القصيرة.
 */
export function timeoutForRequest(url: string, method: string): number {
  const m = (method || "GET").toUpperCase();
  const path = pathOf(url);
  if (path.includes("/storage/v1/object/") && !path.includes("/storage/v1/object/sign/") && (m === "POST" || m === "PUT" || m === "PATCH")) {
    return NET_TIMEOUT_MS.upload;
  }
  if (path.includes("/functions/v1/")) return NET_TIMEOUT_MS.fn;
  return NET_TIMEOUT_MS.api;
}

/**
 * دوال القراءة الآمنة للتكرار: كل واحدة مستخدمة في التطبيق لجلب بيانات فقط
 * (دوال fetch و list و get في src/api)، ولا تكتب صفًا ولا تغيّر حالة.
 * أي دالة جديدة تُضاف هنا بعد التأكد من أنها قراءة فقط؛ الافتراضي ألا يُعاد الطلب.
 */
export const READ_ONLY_RPCS: ReadonlySet<string> = new Set([
  "acct_outbox_state", "ad_me", "adm_decision_list", "adm_duty_coverage", "adm_duty_list", "adm_live_roster",
  "adm_meeting_list", "adm_party_names", "adm_summary", "att_day_rows", "att_roster", "att_search_students",
  "attendance_alerts", "attendance_board", "attendance_compare", "au_report_get", "au_reports_list",
  "conv_messages", "cs_conv_limits", "current_timetable", "ev_forms_list", "ev_m_get", "ev_me", "ev_settings_get",
  "ev_summary", "exam_get", "family_attendance_range", "family_contacts", "family_request_detail",
  "family_request_find", "gb_corrections_report", "guardian_contacts", "homework_list", "homework_people",
  "hr_leave_preview", "hr_my_documents", "hr_my_employment", "hw_state", "la_get", "my_membership_titles",
  "my_profile", "org_year_list", "pc_me", "pickup_queue", "pp_tag_list", "preview_circular_audience",
  "schedule_teacher_names", "school_staff_directory_details", "search_messages", "section_room_get",
  "section_rooms_list", "staff_directory_tools", "staff_scope_list", "student_contacts", "student_homework",
  "workspace_teacher_accounts", "workspace_teacher_options",
]);

/** هل يجوز إعادة هذا الطلب دون أثر مزدوج على الخادم؟ */
export function isRetryableRequest(url: string, method: string): boolean {
  const m = (method || "GET").toUpperCase();
  const path = pathOf(url);
  if (m === "GET" && path.startsWith("/rest/v1/")) return true;
  if (m === "GET" && path.includes("/storage/v1/object/")) return true;
  const rpc = /^\/rest\/v1\/rpc\/([A-Za-z0-9_]+)$/.exec(path);
  if (m === "POST" && rpc) return READ_ONLY_RPCS.has(rpc[1] ?? "");
  return false;
}

/** خطأ انتهاء المهلة: يعرضه errorText كخطأ شبكة عربي. */
export class NetworkTimeoutError extends Error {
  constructor(readonly timeoutMs: number) {
    super(`request timed out after ${timeoutMs}ms`);
    this.name = "NetworkTimeoutError";
  }
}

type FetchArgs = Parameters<typeof fetch>;

function describe(input: FetchArgs[0], init?: FetchArgs[1]): { url: string; method: string; signal: AbortSignal | null } {
  if (typeof input === "string") {
    return { url: input, method: (init?.method ?? "GET").toUpperCase(), signal: init?.signal ?? null };
  }
  const req = input as { url?: string; method?: string; signal?: AbortSignal | null };
  return {
    url: String(req.url ?? ""),
    method: String(init?.method ?? req.method ?? "GET").toUpperCase(),
    signal: init?.signal ?? req.signal ?? null,
  };
}

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** fetch بمهلة: يقطع الطلب المعلّق بدل أن تبقى الشاشة في حالة تحميل. */
export function fetchWithTimeout(input: FetchArgs[0], init?: FetchArgs[1], timeoutMs?: number): Promise<Response> {
  const { url, method, signal } = describe(input, init);
  const ms = timeoutMs ?? timeoutForRequest(url, method);
  if (!(ms > 0)) return fetch(input, init);
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, ms);
  const relay = () => controller.abort();
  signal?.addEventListener?.("abort", relay);
  return fetch(input, { ...init, signal: controller.signal })
    .catch((error: unknown) => {
      throw timedOut ? new NetworkTimeoutError(ms) : error;
    })
    .finally(() => {
      clearTimeout(timer);
      signal?.removeEventListener?.("abort", relay);
    });
}

/**
 * إعادة المحاولة الواحدة: للطلبات المسموح تكرارها فقط (قراءة)، وعند خطأ عابر
 * (انقطاع، مهلة، أو خطأ خادم مؤقت). الكتابة تُمرَّر مرة واحدة بلا تكرار.
 */
export async function fetchWithRetry(input: FetchArgs[0], init?: FetchArgs[1], opts?: { attempts?: number; delayMs?: number }): Promise<Response> {
  const { url, method, signal } = describe(input, init);
  const attempts = Math.max(1, opts?.attempts ?? 2);
  const delayMs = opts?.delayMs ?? NET_RETRY_DELAY_MS;
  const safe = isRetryableRequest(url, method);
  let lastError: unknown = null;
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await sleep(delayMs);
    try {
      const res = await fetchWithTimeout(input, init);
      if (!safe || i === attempts - 1 || !isTransientStatus(res.status)) return res;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (error) {
      lastError = error;
      if (!safe || i === attempts - 1 || signal?.aborted) throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/** إعادة محاولة عامة لدالة غير متزامنة، مع شرط يحدد الأخطاء التي تستحق التكرار. */
export async function withRetry<T>(
  run: () => Promise<T>,
  opts: { attempts?: number; delayMs?: number; retryable?: (error: unknown) => boolean } = {},
): Promise<T> {
  const attempts = Math.max(1, opts.attempts ?? 2);
  const delayMs = opts.delayMs ?? NET_RETRY_DELAY_MS;
  let lastError: unknown = null;
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await sleep(delayMs);
    try {
      return await run();
    } catch (error) {
      lastError = error;
      if (i === attempts - 1 || (opts.retryable && !opts.retryable(error))) break;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/** خطأ رفع عابر (شبكة/مهلة/خادم) يستحق محاولة ثانية. */
export function isTransientUploadError(error: unknown): boolean {
  const e = error as { status?: number | string; message?: string; name?: string } | null;
  const status = typeof e?.status === "number" ? e.status : Number(e?.status);
  if (Number.isFinite(status) && status > 0) return isTransientStatus(status);
  const text = `${e?.name ?? ""} ${e?.message ?? ""}`.toLowerCase();
  return /network|timeout|timed out|abort|failed to fetch|fetch failed|unknown/.test(text);
}

/** المحاولة الثانية وصلت إلى الخادم ووجدت الملف موجودًا: النتيجة نجاح لا خطأ. */
export function isDuplicateUploadError(error: unknown): boolean {
  const e = error as { status?: number | string; message?: string } | null;
  if (Number(e?.status) === 409) return true;
  return /duplicate|already exists|already been uploaded/i.test(String(e?.message ?? ""));
}
