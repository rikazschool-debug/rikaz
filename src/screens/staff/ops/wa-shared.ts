// Ops (ws/14): WhatsApp inbox shared labels — verbatim from web support/whatsapp.tsx + whatsapp-actions.tsx + whatsapp-transfer.tsx.
import { t, localeOf } from "../../../i18n";

/** تنسيق وقت واتساب الموحد (wa-time.ts في الويب): ميلادي، آسيا/الرياض، بلا «Invalid Date». */
export const waWhen = (ts?: string | null): string => {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime()) || d.getFullYear() > 2100) return "—";
  return d.toLocaleString(localeOf(undefined, true), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Riyadh" });
};
const tg = <T extends Record<string, string>>(m: T, prefix: string): T => {
  const o = {} as T;
  for (const k of Object.keys(m)) Object.defineProperty(o, k, { get: () => t(`${prefix}${k}`), enumerable: true });
  return o;
};
export const WA_ST: Record<string, string> = tg({ sending: "", accepted: "", sent: "", delivered: "", read: "", replied: "", failed: "", unknown: "", received: "" }, "wa.st.");
export const WA_KIND: Record<string, string> = tg({ image: "", document: "", video: "", audio: "", voice: "", sticker: "" }, "wa.kind.");
export const WA_ACT_ST: Record<string, string> = tg({ pending: "", accepted: "", failed: "", unknown: "" }, "wa.act.");
export const WA_TR_ST: Record<string, string> = tg({ done: "", failed: "", unknown: "", pending: "" }, "wa.tr.");
