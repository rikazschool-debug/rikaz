// قيم ثابتة على مستوى الملف تحتوي نصوصًا مترجمة: تُحسب عند أول استخدام لا عند استيراد الملف (قبل ضبط اللغة).
/** lazy(() => ({ a: t("x") })) يعيد كائنًا/مصفوفة تتبع اللغة الحالية عند كل قراءة. */
export function lazy<T extends object>(make: () => T, isArray = false): T {
  const bind = (v: unknown, o: object) => (typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(o) : v);
  const h: ProxyHandler<object> = {
    get: (_t, p) => { const o = make(); return bind(Reflect.get(o, p), o); },
    has: (_t, p) => Reflect.has(make(), p),
    ownKeys: () => Reflect.ownKeys(make()).filter((k) => k !== "length" || !isArray),
    getOwnPropertyDescriptor: (_t, p) => { const d = Reflect.getOwnPropertyDescriptor(make(), p); return d ? { ...d, configurable: true } : undefined; },
    getPrototypeOf: () => Object.getPrototypeOf(make()),
  };
  return new Proxy(isArray ? [] : {}, h) as T;
}
