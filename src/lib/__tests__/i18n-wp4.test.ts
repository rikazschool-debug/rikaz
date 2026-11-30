import { wp4ar } from "../../i18n/wp4.ar";
import { wp4en } from "../../i18n/wp4.en";

const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

describe("wp4 dictionaries (supervision and evaluation)", () => {
  it("ar and en have the same keys", () => {
    expect(Object.keys(wp4en).sort()).toEqual(Object.keys(wp4ar).sort());
  });
  it("placeholders match between ar and en", () => {
    const bad = Object.keys(wp4ar).filter((k) => ph(wp4ar[k]) !== ph(wp4en[k]));
    expect(bad).toEqual([]);
  });
  it("english entries contain no Arabic letters", () => {
    const bad = Object.keys(wp4en).filter((k) => /[\u0600-\u06FF]/.test(wp4en[k]));
    expect(bad).toEqual([]);
  });
});
