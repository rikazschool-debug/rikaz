import { translate } from "./core";

const MARK = "\u00a7";
/** يغلّف ثوابت على مستوى الوحدة: أي نص يبدأ بـ § يُترجم عند القراءة (لا عند الاستيراد)، فيتبع اللغة الحالية. */
export function lz<T>(v: T): T {
  if (typeof v === "string") return (v.startsWith(MARK) ? translate(v.slice(1)) : v) as unknown as T;
  if (v === null || typeof v !== "object") return v;
  return new Proxy(v as object, {
    get(target, prop, recv) {
      const x = Reflect.get(target, prop, recv);
      if (typeof x === "string" && x.startsWith(MARK)) return translate(x.slice(1));
      if (x && typeof x === "object" && !(x instanceof Date)) return lz(x);
      return typeof x === "function" && !Array.isArray(target) ? (x as (...a: unknown[]) => unknown).bind(target) : x;
    },
  }) as T;
}
