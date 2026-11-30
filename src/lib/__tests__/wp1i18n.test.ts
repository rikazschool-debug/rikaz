import fs from "fs";
import path from "path";
import { wp1Ar } from "../../i18n/wp1.ar";
import { wp1En } from "../../i18n/wp1.en";
import { LIB_EN } from "../../i18n/wp1.lib.en";
import { setLangMemory } from "../../i18n/core";
import { tl } from "../../i18n/lib";
import { GRADE_STATUS } from "../homeworkRules";

const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
afterEach(() => setLangMemory("ar"));

describe("WP1 dictionaries", () => {
  it("ar and en have the same keys and placeholders", () => {
    expect(Object.keys(wp1Ar).sort()).toEqual(Object.keys(wp1En).sort());
    for (const k of Object.keys(wp1Ar)) expect(ph(wp1En[k]!)).toBe(ph(wp1Ar[k]!));
  });
  it("every tl() literal in lib has an English entry", () => {
    const dir = path.join(__dirname, "..");
    const missing: string[] = [];
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      for (const m of src.matchAll(/\btl\(("(?:[^"\\]|\\.)*")\)/g)) { const v = JSON.parse(m[1]!) as string; if (!LIB_EN[v]) missing.push(`${f}: ${v}`); }
    }
    expect(missing).toEqual([]);
  });
  it("lazy constants follow the language", () => {
    expect(GRADE_STATUS.graded).toBe("مصحح");
    setLangMemory("en");
    expect(GRADE_STATUS.graded).toBe("Graded");
    expect(tl("غير موجود")).toBe("غير موجود");
  });
});
