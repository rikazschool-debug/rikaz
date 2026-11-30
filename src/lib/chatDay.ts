import { t as tg } from "../i18n/pure";
/** عنوان اليوم في المحادثة: «اليوم» أو «أمس» أو التاريخ. */
export function schoolDay(iso: string): string {
  const f = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
  const d = new Date(iso); const now = new Date();
  if (f(d) === f(now)) return tg("common.today");
  if (f(d) === f(new Date(now.getTime() - 86400000))) return tg("time.yesterday");
  return f(d).replace(/-/g, "/");
}

