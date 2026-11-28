jest.mock("../../api/client", () => ({ supabase: {} }));
import { kindFilterItems, matchKind } from "../convKinds";
import type { Conversation } from "../../api/family";

const c = (kind: string) => ({ id: kind, kind } as unknown as Conversation);

describe("convKinds", () => {
  it("hides the filter when there is a single kind", () => {
    expect(kindFilterItems([c("family"), c("family")])).toEqual([]);
  });
  it("lists all plus each kind present once", () => {
    const items = kindFilterItems([c("family"), c("direct"), c("family")]);
    expect(items.map((i) => i.key)).toEqual(["all", "family", "direct"]);
  });
  it("matches by kind", () => {
    expect(matchKind(c("direct"), "all")).toBe(true);
    expect(matchKind(c("direct"), "family")).toBe(false);
  });
});
