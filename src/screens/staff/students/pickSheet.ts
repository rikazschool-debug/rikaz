import * as DocumentPicker from "expo-document-picker";
import { readWorkbook, type Sheet } from "../hr-a/xlsxRead";

import { tr } from "../../../i18n/tr";
export const MAX_BYTES = 5 * 1024 * 1024;
/** اختيار ملف Excel وقراءته (xlsx؛ الصيغة القديمة xls غير مدعومة في التطبيق). null = أُلغي الاختيار. */
export async function pickWorkbook(): Promise<{ name: string; sheets: Sheet[] } | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel", "*/*"], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  if (!/\.xlsx$/i.test(a.name)) throw new Error(/\.xls$/i.test(a.name) ? tr("wp5.pickSheet.1") : tr("wp5.pickSheet.2"));
  if ((a.size ?? 0) > MAX_BYTES) throw new Error(tr("wp5.pickSheet.3"));
  let sheets: Sheet[];
  try { sheets = readWorkbook(a.name, new Uint8Array(await (await fetch(a.uri)).arrayBuffer())); } catch { throw new Error(tr("wp5.pickSheet.4")); }
  if (!sheets.length) throw new Error(tr("wp5.pickSheet.5"));
  return { name: a.name, sheets };
}
