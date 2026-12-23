import {
  isDuplicateUploadError,
  isRetryableRequest,
  isTransientStatus,
  isTransientUploadError,
  NET_TIMEOUT_MS,
  pathOf,
  timeoutForRequest,
  withRetry,
} from "../net";

const BASE = "https://api.example.com";

describe("مهل الطلبات", () => {
  it("قراءة البيانات تستخدم المهلة القصيرة", () => {
    expect(timeoutForRequest(`${BASE}/rest/v1/students?select=id`, "GET")).toBe(NET_TIMEOUT_MS.api);
    expect(timeoutForRequest(`${BASE}/rest/v1/rpc/my_profile`, "POST")).toBe(NET_TIMEOUT_MS.api);
  });

  it("رفع الملفات يأخذ مهلة أطول", () => {
    expect(timeoutForRequest(`${BASE}/storage/v1/object/rikaz-files/a/b.pdf`, "POST")).toBe(NET_TIMEOUT_MS.upload);
    expect(timeoutForRequest(`${BASE}/storage/v1/object/avatars/u/x.jpg`, "PUT")).toBe(NET_TIMEOUT_MS.upload);
  });

  it("إنشاء رابط موقّع وتنزيله ليس رفعًا", () => {
    expect(timeoutForRequest(`${BASE}/storage/v1/object/sign/rikaz-files/a/b.pdf`, "POST")).toBe(NET_TIMEOUT_MS.api);
    expect(timeoutForRequest(`${BASE}/storage/v1/object/rikaz-files/a/b.pdf`, "GET")).toBe(NET_TIMEOUT_MS.api);
  });

  it("مسار الطلب يُقرأ من عنوان مطلق أو نسبي", () => {
    expect(pathOf(`${BASE}/rest/v1/rpc/homework_list?x=1`)).toBe("/rest/v1/rpc/homework_list");
    expect(pathOf("/rest/v1/students")).toBe("/rest/v1/students");
  });
});

describe("أمان إعادة المحاولة", () => {
  it("قراءة الجداول تُعاد", () => {
    expect(isRetryableRequest(`${BASE}/rest/v1/students?select=id`, "GET")).toBe(true);
    expect(isRetryableRequest(`${BASE}/storage/v1/object/rikaz-files/a/b.pdf`, "GET")).toBe(true);
  });

  it("الكتابة لا تُعاد أبدًا", () => {
    expect(isRetryableRequest(`${BASE}/rest/v1/messages`, "POST")).toBe(false);
    expect(isRetryableRequest(`${BASE}/rest/v1/files?id=eq.1`, "DELETE")).toBe(false);
    expect(isRetryableRequest(`${BASE}/rest/v1/students?id=eq.1`, "PATCH")).toBe(false);
    expect(isRetryableRequest(`${BASE}/rest/v1/rpc/send_message`, "POST")).toBe(false);
    expect(isRetryableRequest(`${BASE}/storage/v1/object/rikaz-files/a/b.pdf`, "POST")).toBe(false);
  });

  it("دوال القراءة المعروفة تُعاد، وغيرها لا", () => {
    expect(isRetryableRequest(`${BASE}/rest/v1/rpc/homework_list`, "POST")).toBe(true);
    expect(isRetryableRequest(`${BASE}/rest/v1/rpc/my_profile`, "POST")).toBe(true);
    expect(isRetryableRequest(`${BASE}/rest/v1/rpc/send_message`, "POST")).toBe(false);
    expect(isRetryableRequest(`${BASE}/rest/v1/rpc/att_scan`, "POST")).toBe(false);
  });

  it("حالات الخادم المؤقتة فقط تستحق محاولة أخرى", () => {
    expect(isTransientStatus(503)).toBe(true);
    expect(isTransientStatus(429)).toBe(true);
    expect(isTransientStatus(400)).toBe(false);
    expect(isTransientStatus(401)).toBe(false);
    expect(isTransientStatus(404)).toBe(false);
  });
});

describe("أخطاء الرفع", () => {
  it("انقطاع الشبكة أو المهلة عابر", () => {
    expect(isTransientUploadError({ name: "StorageUnknownError", message: "TypeError: Network request failed" })).toBe(true);
    expect(isTransientUploadError({ message: "request timed out after 180000ms" })).toBe(true);
    expect(isTransientUploadError({ status: 503, message: "service unavailable" })).toBe(true);
  });

  it("رفض الصلاحية أو الحجم ليس عابرًا", () => {
    expect(isTransientUploadError({ status: 403, message: "new row violates row-level security policy" })).toBe(false);
    expect(isTransientUploadError({ status: 413, message: "The object exceeded the maximum allowed size" })).toBe(false);
  });

  it("وجود الملف بعد محاولة ضاع ردّها يُعد نجاحًا", () => {
    expect(isDuplicateUploadError({ status: 409, message: "Duplicate" })).toBe(true);
    expect(isDuplicateUploadError({ message: "The resource already exists" })).toBe(true);
    expect(isDuplicateUploadError({ status: 403, message: "denied" })).toBe(false);
  });
});

describe("withRetry", () => {
  it("يعيد المحاولة عند خطأ عابر ثم ينجح", async () => {
    let calls = 0;
    const out = await withRetry(async () => {
      calls += 1;
      if (calls === 1) throw new Error("network");
      return "ok";
    }, { attempts: 3, delayMs: 0 });
    expect(out).toBe("ok");
    expect(calls).toBe(2);
  });

  it("يتوقف عند خطأ نهائي", async () => {
    let calls = 0;
    await expect(withRetry(async () => {
      calls += 1;
      throw new Error("denied");
    }, { attempts: 3, delayMs: 0, retryable: () => false })).rejects.toThrow("denied");
    expect(calls).toBe(1);
  });

  it("يرمي آخر خطأ بعد استنفاد المحاولات", async () => {
    let calls = 0;
    await expect(withRetry(async () => {
      calls += 1;
      throw new Error("still down");
    }, { attempts: 3, delayMs: 0 })).rejects.toThrow("still down");
    expect(calls).toBe(3);
  });
});
