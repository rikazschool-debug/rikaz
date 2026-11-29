import * as DocumentPicker from "expo-document-picker";
import { readWorkbook, type Sheet } from "../hr-a/xlsxRead";

export const MAX_BYTES = 5 * 1024 * 1024;
/** اختيار ملف Excel وقراءته (xlsx؛ الصيغة القديمة xls غير مدعومة في التطبيق). null = أُلغي الاختيار. */
export async function pickWorkbook(): Promise<{ name: string; sheets: Sheet[] } | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel", "*/*"], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  if (!/\.xlsx$/i.test(a.name)) throw new Error(/\.xls$/i.test(a.name) ? "صيغة xls القديمة غير مدعومة في التطبيق — احفظ الملف بصيغة xlsx" : "ارفع ملف Excel بصيغة xlsx");
  if ((a.size ?? 0) > MAX_BYTES) throw new Error("الملف أكبر من 5 ميجابايت");
  let sheets: Sheet[];
  try { sheets = readWorkbook(a.name, new Uint8Array(await (await fetch(a.uri)).arrayBuffer())); } catch { throw new Error("تعذّرت قراءة الملف — تأكد أنه Excel صالح"); }
  if (!sheets.length) throw new Error("الملف فارغ");
  return { name: a.name, sheets };
}
