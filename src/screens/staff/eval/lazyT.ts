// Lazy translated tables for WP4 (supervision/evaluation). Module-level constants cannot call t() at import
// (the language is initialised later), so values hold dictionary keys and are translated on each read.
import { t } from "../../../i18n";
import type { Theme } from "../../../theme/ThemeProvider";

const RAW = Symbol("raw");
const has = (o: object, k: PropertyKey) => Object.prototype.hasOwnProperty.call(o, k);

export function lkMap<T extends Record<string, string>>(o: T): T {
  return new Proxy(o, {
    get: (tg, k) => (k === RAW ? tg : typeof k === "string" && has(tg, k) ? t(tg[k]) : undefined),
  });
}
export const rawOf = <T extends Record<string, string>>(o: T): T => ((o as unknown as Record<symbol, T>)[RAW] ?? o);

export function lkList(a: string[]): string[] {
  return new Proxy(a, {
    get: (tg, k, rc) => (typeof k === "string" && /^\d+$/.test(k) ? (tg[Number(k)] === undefined ? undefined : t(tg[Number(k)])) : Reflect.get(tg, k, rc)),
  });
}
/** [code, key] rows: the second item is translated on read. */
export function lkRows(a: [string, string][]): [string, string][] {
  return new Proxy(a, {
    get: (tg, k, rc) => {
      if (typeof k === "string" && /^\d+$/.test(k)) { const r = tg[Number(k)]; return r ? [r[0], t(r[1])] : undefined; }
      return Reflect.get(tg, k, rc);
    },
  });
}
/** Light value stays exactly as it was; dark mode uses the theme token. */
export const pk = (th: Theme, light: string, dark: string): string => (th.isDark ? dark : light);
