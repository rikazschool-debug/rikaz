import "./dict";
import { getLang } from "./core";
import { LIB_EN } from "./wp1.lib.en";

/** نص عربي ثابت في lib: يبقى كما هو بالعربية ويُترجم من جدول LIB_EN في الإنجليزية (يُقرأ عند كل استدعاء). */
export const tl = (ar: string): string => (getLang() === "ar" ? ar : LIB_EN[ar] ?? ar);

/** ثابت مركّب (سجل/قائمة) يُعاد بناؤه عند تغيّر اللغة فقط، بنفس واجهة الكائن الأصلي. */
export function lazyObj<T extends object>(make: () => T): T {
  let lang = getLang();
  let cur = make();
  const get = (): T => { const l = getLang(); if (l !== lang) { lang = l; cur = make(); } return cur; };
  return new Proxy((Array.isArray(cur) ? [] : {}) as T, {
    get: (_o, p) => Reflect.get(get(), p),
    has: (_o, p) => Reflect.has(get(), p),
    ownKeys: () => Reflect.ownKeys(get()),
    getOwnPropertyDescriptor: (_o, p) => { const d = Reflect.getOwnPropertyDescriptor(get(), p); return d && p !== "length" ? { ...d, configurable: true } : d; },
    getPrototypeOf: () => Reflect.getPrototypeOf(get()),
  });
}
