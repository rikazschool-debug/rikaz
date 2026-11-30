import { t, type Params } from "./index";

/** صيغة المفرد/الجمع: المفتاح الأساسي له نسختان `.one` و`.other`. العربية تكتب النصين بنفس الصياغة. */
export function tp(key: string, n: number, params?: Params): string {
  return t(`${key}.${Number(n) === 1 ? "one" : "other"}`, params);
}
