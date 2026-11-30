import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { getLang, t as tg } from "../i18n";
import { fetchPresenceMyConvs, presenceBeat, presenceEnd, type PresenceInfo } from "../api/family";

const BEAT_MS = 30_000;
const TAB = `m${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`; // 8-64 حرفاً كما تشترط الدالة

/** نبضة حضور لهذا الجهاز أثناء فتح التطبيق، وإنهاؤها عند الخلفية/الخروج. الفشل صامت. */
export function usePresenceBeat(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const beat = () => { void presenceBeat(TAB).catch(() => undefined); };
    const start = () => { if (timer) return; beat(); timer = setInterval(beat, BEAT_MS); };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } void presenceEnd(TAB).catch(() => undefined); };
    if (AppState.currentState === "active") start();
    const sub = AppState.addEventListener("change", (s) => (s === "active" ? start() : stop()));
    return () => { sub.remove(); stop(); };
  }, [enabled]);
}

/** حالة الطرف الآخر في المحادثات الخاصة (تتحدث كل 30 ثانية). تبقى فارغة إن لم تتوفر الدالة. */
export function usePresenceMyConvs(school: string, on = true): Map<string, PresenceInfo> {
  const [map, setMap] = useState<Map<string, PresenceInfo>>(new Map());
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    if (!on) return;
    const load = () => { void fetchPresenceMyConvs(school).then((m) => alive.current && setMap(m)).catch(() => undefined); };
    load();
    const t = setInterval(load, BEAT_MS);
    return () => { alive.current = false; clearInterval(t); };
  }, [school, on]);
  return map;
}

const nf = new Intl.NumberFormat("ar-SA");
const num = (n: number) => (getLang() === "ar" ? nf.format(n) : String(n));
export function lastSeenText(iso: string | null, now = Date.now()): string {
  if (!iso) return tg("presence.unavailable");
  const d = new Date(iso), s = Math.max(0, Math.round((now - d.getTime()) / 1000));
  if (s < 60) return tg("presence.moments");
  const m = Math.round(s / 60);
  if (m < 60) return m === 1 ? tg("presence.min1") : m === 2 ? tg("presence.min2") : tg(m <= 10 ? "presence.minFew" : "presence.minMany", { n: num(m) });
  const h = Math.round(m / 60);
  if (h < 24) return h === 1 ? tg("presence.hour1") : h === 2 ? tg("presence.hour2") : tg(h <= 10 ? "presence.hourFew" : "presence.hourMany", { n: num(h) });
  return tg("presence.at", { date: d.toLocaleString(getLang() === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) });
}

/** حضور أعضاء محادثة (presence_conv، تحديث كل 30 ثانية). يبقى فارغًا إن لم تتوفر الدالة. */
export function usePresenceConv(conv: string | null, load: (conv: string) => Promise<Map<string, PresenceInfo>>): Map<string, PresenceInfo> {
  const [map, setMap] = useState<Map<string, PresenceInfo>>(new Map());
  useEffect(() => {
    if (!conv) return;
    let alive = true;
    const go = () => { void load(conv).then((m) => alive && setMap(m)).catch(() => undefined); };
    go();
    const t = setInterval(go, BEAT_MS);
    return () => { alive = false; clearInterval(t); };
  }, [conv]); // eslint-disable-line react-hooks/exhaustive-deps
  return map;
}
