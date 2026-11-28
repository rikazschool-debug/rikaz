import { KIND_LABEL, type Conversation } from "../api/family";

/** أزرار تصفية المحادثات حسب النوع؛ لا تظهر إلا إذا وُجد أكثر من نوع. */
export function kindFilterItems(rows: Conversation[]): { key: string; label: string }[] {
  const kinds = [...new Set(rows.map((c) => c.kind).filter((k): k is string => !!k && !!KIND_LABEL[k]))];
  if (kinds.length < 2) return [];
  return [{ key: "all", label: "الكل" }, ...kinds.map((k) => ({ key: k, label: KIND_LABEL[k]! }))];
}

export const matchKind = (c: Conversation, kind: string): boolean => kind === "all" || c.kind === kind;
