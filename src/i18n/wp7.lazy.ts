import { getLang } from "./core";

/**
 * ثوابت على مستوى الوحدة فيها نصوص مترجمة: تُقيَّم عند أول وصول وتتبع اللغة الحالية
 * (الوحدات تُحمَّل قبل initLanguage، فاستدعاء t() مباشرة هناك يثبّت العربية).
 * يعمل مع الكائنات والمصفوفات ويحافظ على نوع القيمة.
 */
export function lazy<T extends object>(make: () => T): T {
  let lang = "";
  let val: T | undefined;
  const cur = (): T => {
    const l = getLang();
    if (!val || l !== lang) { val = make(); lang = l; }
    return val;
  };
  const shape = make();
  const target = (Array.isArray(shape) ? [] : {}) as T;
  return new Proxy(target, {
    get: (_t, k) => { const c = cur(); const v = Reflect.get(c, k); return typeof v === "function" ? v.bind(c) : v; },
    has: (_t, k) => Reflect.has(cur(), k),
    ownKeys: () => Reflect.ownKeys(cur()),
    getOwnPropertyDescriptor: (t, k) => {
      const d = Reflect.getOwnPropertyDescriptor(cur(), k);
      const td = Reflect.getOwnPropertyDescriptor(t, k);
      if (d && !(td && td.configurable === false)) d.configurable = true;
      return d;
    },
    getPrototypeOf: () => Reflect.getPrototypeOf(cur()),
  });
}
