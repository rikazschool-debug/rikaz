import { applyServerNav, eventsFromCaps, myHrFromResult, NO_SERVER_NAV } from "../staffCaps.serverNav";
import { staffKeys } from "../staffNav";

const base = staffKeys("counselor", null);
describe("server nav caps, fail-open", () => {
  it("unknown (slow or failed) never changes the menu", () => {
    expect(applyServerNav(base, NO_SERVER_NAV).sort()).toEqual([...base].sort());
    expect(applyServerNav(staffKeys("principal", null), NO_SERVER_NAV)).toContain("my_hr");
  });
  it("evt_caps adds events only on a positive answer", () => {
    const k = ["health"] as never[];
    expect(applyServerNav(k, { ...NO_SERVER_NAV, events: true })).toContain("events");
    expect(applyServerNav(k, { ...NO_SERVER_NAV, events: false })).not.toContain("events");
    const keep = staffKeys("principal", null);
    expect(applyServerNav(keep, { ...NO_SERVER_NAV, events: false })).toContain("events");
  });
  it("hasEvents: schools or delegated courses", () => {
    expect(eventsFromCaps(null)).toBeNull();
    expect(eventsFromCaps({ schools: [], delegated: 0 } as never)).toBe(false);
    expect(eventsFromCaps({ schools: [], delegated: 1 } as never)).toBe(true);
  });
  it("staff_view adds students and guardians, false removes nothing", () => {
    const k = ["health"] as never[];
    expect(applyServerNav(k, { ...NO_SERVER_NAV, people: true })).toEqual(expect.arrayContaining(["students", "guardians"]));
    expect(applyServerNav(staffKeys("principal", null), { ...NO_SERVER_NAV, people: false })).toEqual(expect.arrayContaining(["students", "guardians"]));
  });
  it("my_hr hides only when the server answered no file or pending", () => {
    expect(myHrFromResult(null)).toBe(false);
    expect(myHrFromResult({ pending: true })).toBe(false);
    expect(myHrFromResult({ employee: { id: "e" } })).toBe(true);
    expect(applyServerNav(base, { ...NO_SERVER_NAV, myHr: false })).not.toContain("my_hr");
    expect(applyServerNav(base, { ...NO_SERVER_NAV, myHr: true })).toContain("my_hr");
  });
});
