import { useEffect, useState } from "react";
import { AppState } from "react-native";

export const CAPS_REFRESH_MS = 45_000;
/** عدّاد يزيد كل 45 ثانية وعند عودة التطبيق للواجهة؛ الويب يعيد جلب القدرات كل 30-60 ثانية وعند التركيز. */
export function useRefreshTick(ms = CAPS_REFRESH_MS): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => { if (AppState.currentState === "active") setN((v) => v + 1); }, ms);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") setN((v) => v + 1); });
    return () => { clearInterval(t); sub.remove(); };
  }, [ms]);
  return n;
}
