import { blockState, type BlockLists } from "../blocks";

const lists: BlockLists = { i_blocked: ["u1"], blocked_me: ["u2"] };

describe("blockState", () => {
  it("none without lists (old server)", () => expect(blockState(null, "u1", false)).toBe("none"));
  it("none without peer", () => expect(blockState(lists, null, false)).toBe("none"));
  it("none for groups", () => expect(blockState(lists, "u1", true)).toBe("none"));
  it("blocked when I blocked the peer", () => expect(blockState(lists, "u1", false)).toBe("blocked"));
  it("blockedBy when the peer blocked me", () => expect(blockState(lists, "u2", false)).toBe("blockedBy"));
  it("none for unrelated peer", () => expect(blockState(lists, "u3", false)).toBe("none"));
});
