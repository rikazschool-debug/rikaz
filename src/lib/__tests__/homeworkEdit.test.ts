import { fromIso, hwEventText, hwFormFromRow, hwPayload } from "../homeworkRules";

const row = { course_id: "c1", title: "ت", instructions: null, grading_notes: "م", submission_types: ["file", "link"], available_from: "2026-11-30T05:00:00Z", due_at: "2026-12-01T20:30:00Z", late_policy: "until", late_until: "2026-12-03T20:00:00Z", max_score: 10, criteria: [{ label: "أ", max: 10 }], allow_resubmit: true, max_attempts: 3, audience: "selected", selected_students: ["s1"], remind_hours: 24, file_max_bytes: 5242880 };

describe("edit draft", () => {
  it("converts ISO to Riyadh day and time", () => expect(fromIso("2026-12-01T20:30:00Z")).toEqual({ d: "2026-12-01", t: "23:30" }));
  it("round-trips the saved row through the payload without losing hidden fields", () => {
    const p = hwPayload(hwFormFromRow(row));
    expect(p).toMatchObject({ grading_notes: "م", remind_hours: "24", file_max_bytes: 5242880, audience: "selected", students: ["s1"], max_attempts: 3, submission_types: ["file", "link"], due_at: "2026-12-01T20:30:00.000Z" });
    expect(p.criteria).toEqual([{ label: "أ", max: 10 }]);
  });
  it("labels activity events like the web", () => {
    expect(hwEventText({ action: "revised", details: { reason: "س" } }, false)).toBe("تعديل بعد النشر: س");
    expect(hwEventText({ action: "legacy_revealed", details: null }, true)).toBe("نشر النتيجة");
    expect(hwEventText({ action: "unknown_x", details: null }, false)).toBe("unknown_x");
  });
});
