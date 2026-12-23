import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { CONFIG } from "../config";
import { clearActiveKey } from "../lib/storage";
import { digitsOnly, isValidNationalId, isValidOtp } from "../lib/identity";
import {
  authDiagnosticDetails,
  authFailureSummary,
  formatAuthFailure,
  logAuthDiagnostic,
  type AuthFailureSummary,
} from "../lib/authDiagnostics";
import { serverLoginMessage } from "../lib/loginMessages";
import { fetchWithTimeout, NET_TIMEOUT_MS } from "../lib/net";

/**
 * طرق الدخول المعتمدة في المنصة (src/routes/auth.tsx):
 * - الطالب: رقم الهوية/الإقامة + رقم الطالب في C-Smart، بلا رمز.
 * - ولي الأمر، والإدارة والموظفون: رقم الهوية/الإقامة ثم رمز من 6 أرقام على واتساب للجوال المسجل.
 * الدخول بكلمة المرور للموظفين غير متاح في المنصة إلا للدعوات، فلا يُعرض هنا.
 */

export class LoginError extends Error {
  constructor(
    message: string,
    readonly failure?: AuthFailureSummary,
  ) {
    super(message);
    this.name = "LoginError";
  }
}

const MSG = {
  get invalidId() { return t("auth.invalidId"); },
  get invalidCode() { return t("auth.invalidCode"); },
  get studentMissing() { return t("auth.studentMissing"); },
  get network() { return t("auth.network"); },
  get unavailable() { return t("auth.unavailable"); },
  get server() { return t("auth.server"); },
  get badCredentials() { return t("auth.badCredentials"); },
  get rateLimited() { return t("auth.rateLimited"); },
};

type IdResponse = { error?: string; challenge?: string; masked?: string; token?: string };
type IdAuthResult = { body: IdResponse; status: number };

/** نداء نقاط الدخول العامة في المنصة. الخادم يعيد رسائل عربية عامة لا تكشف أي سجل ناقص. */
type IdAuthPath = "student-login" | "request-code" | "verify-code";

async function callPlatform(path: IdAuthPath, body: Record<string, string>): Promise<IdAuthResult> {
  if (!CONFIG.idLoginEnabled) throw new LoginError(MSG.unavailable, { stage: path });
  let res: Response;
  logAuthDiagnostic(path, "request-started");
  try {
    res = await fetchWithTimeout(`${CONFIG.authUrl}/api/public/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    }, NET_TIMEOUT_MS.api);
  } catch {
    logAuthDiagnostic(path, "network-error");
    throw new LoginError(MSG.network, { stage: path });
  }
  if (res.status === 404 || res.status === 503) {
    logAuthDiagnostic(path, "http-error", { status: res.status });
    throw new LoginError(MSG.unavailable, { stage: path, status: res.status });
  }
  if (res.status === 429) {
    logAuthDiagnostic(path, "http-error", { status: res.status });
    throw new LoginError(MSG.rateLimited, { stage: path, status: res.status });
  }
  let json: IdResponse;
  try {
    json = (await res.json()) as IdResponse;
  } catch {
    logAuthDiagnostic(path, "invalid-json", { status: res.status });
    throw new LoginError(MSG.server, { stage: path, status: res.status });
  }
  if (json.error) {
    logAuthDiagnostic(path, "api-error", { status: res.status });
    // رسائل الخادم العامة (رقم غير مسجل، بوابة خاطئة، رمز خاطئ) تُعرض كما هي بلا رمز تقني.
    const shown = serverLoginMessage(res.status, json.error);
    if (shown) throw new LoginError(shown);
    throw new LoginError(MSG.server, { stage: path, status: res.status });
  }
  if (!res.ok) {
    logAuthDiagnostic(path, "http-error", { status: res.status });
    throw new LoginError(MSG.server, { stage: path, status: res.status });
  }
  logAuthDiagnostic(path, "http-success", { status: res.status });
  return { body: json, status: res.status };
}

/** فتح الحساب برمز مؤقت مع الحفاظ على تفضيل السياق المحلي أثناء اختبار القراءة فقط */
async function openWithToken(token: string) {
  await supabase.auth.signOut({ scope: "local" });
  if (!CONFIG.readOnlyLoginTest) await clearActiveKey();
  let session;
  try {
    const result = await supabase.auth.verifyOtp({ token_hash: token, type: "magiclink" });
    if (result.error) throw result.error;
    session = result.data.session;
  } catch (error) {
    logAuthDiagnostic("session", "failure", authDiagnosticDetails(error));
    throw new LoginError(MSG.server, authFailureSummary(error, "session"));
  }
  if (!session) {
    logAuthDiagnostic("session", "failure");
    throw new LoginError(MSG.server, { stage: "session" });
  }
  logAuthDiagnostic("session", "success");
}

export async function studentSignIn(nidInput: string, csmartInput: string) {
  if (!CONFIG.studentLoginEnabled) throw new LoginError(MSG.unavailable);
  const nid = digitsOnly(nidInput);
  const csmart = csmartInput.trim().slice(0, 40);
  if (!nid || !csmart) throw new LoginError(MSG.studentMissing);
  if (!isValidNationalId(nid)) throw new LoginError(MSG.invalidId);
  const result = await callPlatform("student-login", { nid, csmart });
  if (!result.body.token) {
    throw new LoginError(MSG.server, { stage: "student-login", status: result.status });
  }
  await openWithToken(result.body.token);
}

export async function requestIdCode(nidInput: string, portal: "guardian" | "staff") {
  const nid = digitsOnly(nidInput);
  if (!isValidNationalId(nid)) throw new LoginError(MSG.invalidId);
  const result = await callPlatform("request-code", { nid, portal });
  if (!result.body.challenge) {
    throw new LoginError(MSG.server, { stage: "request-code", status: result.status });
  }
  return { challenge: result.body.challenge, masked: result.body.masked ?? "" };
}

export async function verifyIdCode(challenge: string, codeInput: string, portal: "guardian" | "staff") {
  const code = digitsOnly(codeInput, 6);
  if (!isValidOtp(code)) throw new LoginError(MSG.invalidCode);
  const result = await callPlatform("verify-code", { challenge, code, portal });
  if (!result.body.token) {
    throw new LoginError(MSG.server, { stage: "verify-code", status: result.status });
  }
  await openWithToken(result.body.token);
}


export function loginErrorMessage(e: unknown): string {
  if (!(e instanceof LoginError)) return MSG.server;
  return e.failure ? `${e.message}\n${formatAuthFailure(e.failure)}` : e.message;
}
