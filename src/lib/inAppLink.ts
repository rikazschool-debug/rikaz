import { Linking } from "react-native";
import { CONFIG } from "../config";
import { notificationTarget } from "./pushRules";

import { linkDest, type LinkDest } from "./linkDest";
export type { LinkDest };
export { linkDest };

type Handler = (d: LinkDest) => boolean;
let handler: Handler | null = null;
let pending: { d: LinkDest; at: number } | null = null;

/** تسجّل الواجهة الحالية معالجها؛ يُنفَّذ أي ضغط وصل قبل تحميلها (تشغيل بارد). */
export function registerLinkHandler(h: Handler): () => void {
  handler = h;
  if (pending) { const p = pending; pending = null; h(p.d); }
  return () => { if (handler === h) handler = null; };
}

/** يفتح الرابط داخل التطبيق إن وُجد مقابل، وإلا يفتح الويب. */
export function openNotificationLink(link: unknown, platformUrl: string = CONFIG.platformUrl): void {
  const d = linkDest(link);
  if (d) {
    if (handler) { if (handler(d)) return; }
    else {
      // تشغيل بارد: ننتظر تسجيل الواجهة؛ وإن لم تسجّل (دور بلا معالج) يُفتح الويب
      const mine = { d, at: Date.now() };
      pending = mine;
      setTimeout(() => { if (pending === mine) { pending = null; const t = notificationTarget(link, platformUrl); if (t) void Linking.openURL(t); } }, 4000);
      return;
    }
  }
  const target = notificationTarget(link, platformUrl);
  if (target) void Linking.openURL(target);
}
