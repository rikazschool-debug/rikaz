import { wpx2Ar } from "../../i18n/wpx2.ar";
import { wpx2En } from "../../i18n/wpx2.en";
import { setLangMemory, translate } from "../../i18n/core";
import "../../i18n/dict";

const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
afterEach(() => setLangMemory("ar"));

describe("WPX2 dictionaries", () => {
  it("ar and en have the same keys and placeholders", () => {
    expect(Object.keys(wpx2Ar).sort()).toEqual(Object.keys(wpx2En).sort());
    for (const k of Object.keys(wpx2Ar)) expect(ph(wpx2En[k]!)).toBe(ph(wpx2Ar[k]!));
  });
  it("keys resolve in both languages", () => {
    expect(translate("wpx2.notif.15")).toBe("الإشعارات");
    setLangMemory("en");
    expect(translate("wpx2.notif.15")).toBe("Notifications");
    expect(translate("wpx2.conv.13", { title: "x", n: 2 })).toBe("x, 2 unread");
    expect(translate("wpx2.pickup.kindQuick")).toBe("Quick pickup");
    expect(translate("wpx2.conv.roleTeacher")).toBe("Teacher");
  });
});
