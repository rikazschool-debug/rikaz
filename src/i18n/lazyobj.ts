import { getLang } from "./core";

/**
 * قيمة على مستوى الملف (كائن أو مصفوفة) تحتوي نصوصًا مترجمة. تُحسب عند أول وصول بعد تحديد اللغة
 * وتُخزَّن لكل لغة، فلا تتجمد على العربية لحظة تحميل الوحدة. تُستعمل كأي كائن أو مصفوفة عادية.
 */
export function lazy<T extends object>(make: () => T): T {
  let cache: T | undefined;
  let lang: string | undefined;
  const get = (): T => {
    const l = getLang();
    if (cache === undefined || lang !== l) { cache = make(); lang = l; }
    return cache;
  };
  const shape = make();
  return new Proxy((Array.isArray(shape) ? [] : {}) as T, {
    get: (_t, k) => Reflect.get(get(), k),
    set: (_t, k, v) => Reflect.set(get(), k, v),
    has: (_t, k) => Reflect.has(get(), k),
    ownKeys: () => Array.from(new Set([...Reflect.ownKeys(get()), ...(Array.isArray(shape) ? ["length"] : [])])),
    getOwnPropertyDescriptor: (t, k) => {
      const d = Reflect.getOwnPropertyDescriptor(get(), k);
      if (!d) return undefined;
      const own = Reflect.getOwnPropertyDescriptor(t, k);
      return own && !own.configurable ? own : { ...d, configurable: true };
    },
    getPrototypeOf: () => Reflect.getPrototypeOf(get()),
  });
}
