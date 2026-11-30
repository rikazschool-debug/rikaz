import { DARK_C, DARK_S, DARK_X, LIGHT_C, LIGHT_S, LIGHT_X, tintPair } from "../../theme/palettes";

describe("theme palettes", () => {
  it("dark sets have the same keys as light sets", () => {
    expect(Object.keys(DARK_C).sort()).toEqual(Object.keys(LIGHT_C).sort());
    expect(Object.keys(DARK_S).sort()).toEqual(Object.keys(LIGHT_S).sort());
    expect(Object.keys(DARK_X).sort()).toEqual(Object.keys(LIGHT_X).sort());
  });
  it("tintPair leaves light colours unchanged", () => {
    expect(tintPair(false, "#E0F1EB", "#0F5145")).toEqual({ bg: "#E0F1EB", fg: "#0F5145" });
  });
});
