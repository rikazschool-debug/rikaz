import { addDays, awaitingText, canAny, evtTabs, hasEvents, mergeCalendar, missingRequired, num, slug, tableText, toLocal, fromLocal, weekStartOf } from "../staffCaps.events";
import type { EvtCaps } from "../../api/staff-events";

const base = { owner: false, delegated: 0, family: false, tpl_view: false, schools: [] as EvtCaps["schools"] };
const sch = (course: Record<string, boolean>, trip: Record<string, boolean> = {}): EvtCaps["schools"][number] => ({ id: "s1", name: "م", trip, general: {}, course });

describe("events caps", () => {
  it("hasEvents / canAny follow the server caps", () => {
    expect(hasEvents(base)).toBe(false);
    expect(hasEvents({ ...base, delegated: 1 })).toBe(true);
    expect(canAny({ ...base, schools: [sch({ view: true })] }, "course", "view")).toBe(true);
    expect(canAny({ ...base, schools: [sch({ view: true })] }, "course", "create")).toBe(false);
  });
  it("tabs: guardian sees family only, view-only staff gets no forms/reports", () => {
    expect(evtTabs({ ...base, family: true }, "guardian", true)).toEqual(["family"]);
    expect(evtTabs({ ...base, schools: [sch({ view: true })] }, "principal", true)).toEqual(["summary", "course"]);
    const full = evtTabs({ ...base, tpl_view: true, family: true, schools: [sch({ view: true, apps: true, export: true })] }, "principal", true);
    expect(full).toEqual(["summary", "course", "apps", "forms", "reports", "family"]);
  });
  it("personal-only staff get the calendar", () => {
    expect(evtTabs(base, "teacher", true)).toEqual(["summary"]);
    expect(evtTabs(base, "teacher", false)).toEqual([]);
  });
});

describe("helpers", () => {
  it("wraps digits for bidi", () => { expect(num("12")).toBe("\u206612\u2069"); });
  it("riyadh local conversion round-trips", () => {
    const iso = "2026-11-29T05:00:00.000Z";
    expect(toLocal(iso)).toBe("2026-11-29T08:00");
    expect(fromLocal("2026-11-29T08:00")).toBe(iso);
  });
  it("dates", () => { expect(addDays("2026-11-29", 3)).toBe("2026-12-02"); expect(weekStartOf("2026-11-29")).toBe("2026-11-29"); });
  it("merge calendar dedupes and sorts", () => {
    const r = mergeCalendar(
      [{ kind: "course", item_id: "a", title: "د", session: null, starts_at: "2026-11-30T06:00:00Z", ends_at: null, status: "published", school: null }, { kind: "course", item_id: "a", title: "د", session: null, starts_at: "2026-11-30T06:00:00Z", ends_at: null, status: "published", school: null }],
      [{ kind: "task", id: "t", title: "ت", day: "2026-11-29", start_time: null, end_time: null, status: "new" }],
    );
    expect(r.map((x) => x.id)).toEqual(["t", "a"]);
  });
  it("required fields and slug", () => {
    expect(missingRequired([{ id: "a", kind: "text", label: "الاسم", required: true }], {})).toBe("الاسم");
    expect(missingRequired([{ id: "a", kind: "text", label: "الاسم", required: true }], { a: "x" })).toBeNull();
    expect(slug("Hello World!")).toBe("hello_world_");
  });
  it("tsv export and awaiting text", () => {
    expect(tableText("T", ["a", "b"], [[1, "x"]])).toBe("T\na\tb\n1\tx");
    expect(awaitingText({ status: "requested", awaiting: "school" } as never, "school")).toBeDefined();
  });
});
