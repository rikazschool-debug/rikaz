import "../../i18n/dict";
import { ar } from "../../i18n/ar";
import { en } from "../../i18n/en";
import { fmtDate, fmtNumber, isRtlLang, isolate, localeOf, setLangMemory, teacherLabel, translate } from "../../i18n/core";

afterEach(() => setLangMemory("ar"));

describe("i18n dictionaries", () => {
  it("ar and en have identical keys", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ar).sort());
  });
  it("placeholders match between languages", () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
    for (const k of Object.keys(ar)) expect([k, ph(en[k]!)]).toEqual([k, ph(ar[k]!)]);
  });
  it("no empty values", () => {
    for (const d of [ar, en]) for (const [k, v] of Object.entries(d)) expect([k, v.trim().length > 0]).toEqual([k, true]);
  });
});

describe("translate", () => {
  it("uses the current language and interpolates", () => {
    expect(translate("home.hello", { name: "سارة" })).toBe("أهلاً، سارة");
    setLangMemory("en");
    expect(translate("home.hello", { name: "سارة" })).toBe("Hello, سارة");
    expect(translate("tabs.account")).toBe("Account");
  });
  it("falls back to Arabic then to the key", () => {
    setLangMemory("en");
    expect(translate("no.such.key")).toBe("no.such.key");
  });
  it("direction follows language", () => {
    expect(isRtlLang("ar")).toBe(true);
    expect(isRtlLang("en")).toBe(false);
  });
});

describe("formatting", () => {
  it("dates use Riyadh time and Latin digits in both languages", () => {
    const d = new Date("2026-11-30T21:30:00Z"); // 00:30 on Dec 1 in Riyadh
    expect(fmtDate(d, { day: "numeric", month: "long" }, "en")).toBe("1 December");
    expect(fmtDate(d, { day: "numeric" }, "ar")).toMatch(/^1$/);
  });
  it("numbers", () => {
    expect(fmtNumber(1234.5, undefined, "en")).toBe("1,234.5");
    expect(localeOf("en")).toBe("en-GB");
  });
  it("isolate and teacher label", () => {
    expect(isolate("0551234567")).toBe("\u20660551234567\u2069");
    expect(teacherLabel("نورة", "ar")).toBe("أ. نورة");
    expect(teacherLabel("أ. نورة", "ar")).toBe("أ. نورة");
    expect(teacherLabel("نورة", "en")).toBe("نورة");
  });
});
