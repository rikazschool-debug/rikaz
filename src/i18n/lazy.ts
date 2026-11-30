import { t } from "./pure";

/** سجل ثوابت يترجم عند كل قراءة: نفس واجهة Record<string,string> القديمة (MARK_LABEL[x] وObject.entries) لكنه يتبع اللغة الحالية. المفاتيح في القاموس بالشكل prefix.key. */
export function lazyRecord<K extends string = string>(prefix: string, keys: readonly K[]): Record<K, string> {
  const target = Object.fromEntries(keys.map((k) => [k, ""])) as Record<K, string>;
  return new Proxy(target, { get: (o, p) => (typeof p === "string" && p in o ? t(`${prefix}.${p}`) : undefined) });
}

/** قائمة ثوابت تترجم عند كل قراءة (للأشهر وأسماء الأيام): lazyList((i) => `month.${i + 1}`, 12). */
export function lazyList(keyOf: (i: number) => string, n: number): string[] {
  const target = Array.from({ length: n }, () => "");
  return new Proxy(target, { get: (o, p, r) => (typeof p === "string" && /^\d+$/.test(p) && Number(p) < n ? t(keyOf(Number(p))) : Reflect.get(o, p, r)) });
}
