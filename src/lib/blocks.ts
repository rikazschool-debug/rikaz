/** حالة الحظر بيني وبين طرف محادثة فردية، من قوائم الخادم my_blocks. */
export type BlockLists = { i_blocked: string[]; blocked_me: string[] };
export type BlockRel = "none" | "blocked" | "blockedBy";

/**
 * blocked: أنا حظرت الطرف. blockedBy: الطرف حظرني. none: لا حظر أو محادثة جماعية.
 * القوائم غائبة (خادم قديم بلا my_blocks) ⇒ none دائمًا (انفتاح آمن كسائر التطبيق).
 */
export function blockState(blocks: BlockLists | null, peerId: string | null | undefined, isGroup: boolean): BlockRel {
  if (!blocks || !peerId || isGroup) return "none";
  if (blocks.i_blocked.includes(peerId)) return "blocked";
  if (blocks.blocked_me.includes(peerId)) return "blockedBy";
  return "none";
}
