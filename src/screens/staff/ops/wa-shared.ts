
import { translate as tx } from "../../../i18n/core";/** تنسيق وقت واتساب الموحد (wa-time.ts في الويب): ميلادي، آسيا/الرياض، بلا «Invalid Date». */// Ops (ws/14): WhatsApp inbox shared labels — verbatim from web support/whatsapp.tsx + whatsapp-actions.tsx + whatsapp-transfer.tsx.
/** تنسيق وقت واتساب الموحد (wa-time.ts في الويب): ميلادي، آسيا/الرياض، بلا «Invalid Date». */
export const waWhen = (t?: string | null): string => {
  if (!t) return "";
  const d = new Date(t);
  if (Number.isNaN(d.getTime()) || d.getFullYear() > 2100) return "—";
  return d.toLocaleString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Riyadh" });
};
export const WA_ST: Record<string, string> = { get sending() { return tx("ops8.144"); }, get accepted() { return tx("ops8.145"); }, get sent() { return tx("ops8.146"); }, get delivered() { return tx("ops8.147"); }, get read() { return tx("ops8.148"); }, get replied() { return tx("ops8.149"); }, get failed() { return tx("ops8.150"); }, get unknown() { return tx("ops8.151"); }, received: "" };
export const WA_KIND: Record<string, string> = { get image() { return tx("ops8.152"); }, get document() { return tx("ops8.153"); }, get video() { return tx("ops8.154"); }, get audio() { return tx("ops8.155"); }, get voice() { return tx("ops8.156"); }, get sticker() { return tx("ops8.157"); } };
export const WA_ACT_ST: Record<string, string> = { get pending() { return tx("ops8.13"); }, get accepted() { return tx("ops8.145"); }, get failed() { return tx("ops8.158"); }, get unknown() { return tx("ops8.159"); } };
export const WA_TR_ST: Record<string, string> = { get done() { return tx("ops8.160"); }, get failed() { return tx("ops8.158"); }, get unknown() { return tx("ops8.161"); }, get pending() { return tx("ops8.13"); } };
