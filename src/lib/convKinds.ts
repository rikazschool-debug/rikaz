import { KIND_LABEL, type Conversation } from "../api/family";
import { t as tg } from "../i18n/pure";

/** أزرار تصفية المحادثات حسب النوع؛ لا تظهر إلا إذا وُجد أكثر من نوع. */
export function kindFilterItems(rows: Conversation[], labels?: Record<string, string>): { key: string; label: string }[] {
  const name = (k: string) => labels?.[k] ?? KIND_LABEL[k];
  const kinds = [...new Set(rows.map((c) => c.kind).filter((k): k is string => !!k && !!name(k)))];
  if (kinds.length < 2) return [];
  return [{ key: "all", label: tg("common.all") }, ...kinds.map((k) => ({ key: k, label: name(k)! }))];
}

export const matchKind = (c: Conversation, kind: string): boolean => kind === "all" || c.kind === kind;
