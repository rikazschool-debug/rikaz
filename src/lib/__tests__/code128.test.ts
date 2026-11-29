import { CODE128_PATTERNS, code128Svg, code128Values } from "../code128";

describe("code128", () => {
  it("جدول الأنماط سليم", () => {
    expect(CODE128_PATTERNS).toHaveLength(107);
    expect(new Set(CODE128_PATTERNS).size).toBe(107);
    CODE128_PATTERNS.slice(0, 106).forEach((p) => expect([...p].reduce((a, c) => a + Number(c), 0)).toBe(11));
    expect([...CODE128_PATTERNS[106]!].reduce((a, c) => a + Number(c), 0)).toBe(13);
  });
  it("مجموعة C والمجموع الاختباري", () => {
    expect(code128Values("1234")).toEqual([105, 12, 34, 82, 106]);
  });
  it("مجموعة B لغير الأرقام", () => {
    expect(code128Values("A")[0]).toBe(104);
    expect(code128Values("A")[1]).toBe(33);
  });
  it("يُنتج SVG", () => { expect(code128Svg("0123456789")).toContain("<svg"); });
});
