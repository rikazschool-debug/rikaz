import { canDraft, canSeeSettings, canSeeSubs, canSettingEdit, isDraftEditor, scheduleTabsFor, scheduleTitle } from "../staffCaps.schedule";

describe("staffCaps.schedule", () => {
  it("principal default (perms not loaded) is the full manager", () => {
    expect(scheduleTabsFor("principal", null)).toEqual(["timetable", "subs", "settings"]);
    expect(isDraftEditor("principal", null)).toBe(true);
    expect(canDraft("principal", null, "publish")).toBe(true);
  });
  it("vice keeps subs but no settings or drafts without grants", () => {
    expect(scheduleTabsFor("vice_principal", null)).toEqual(["timetable", "subs"]);
    expect(isDraftEditor("vice_principal", null)).toBe(false);
    expect(canSeeSubs("student_affairs")).toBe(false);
  });
  it("grants add settings and draft actions one by one", () => {
    const p = { "schedule_day.view": true, "schedule_drafts.view": true, "schedule_drafts.publish": true };
    expect(canSeeSettings("dept_head", p)).toBe(true);
    expect(canSettingEdit("dept_head", p, "schedule_day")).toBe(false);
    expect(isDraftEditor("dept_head", p)).toBe(true);
    expect(canDraft("dept_head", p, "publish")).toBe(true);
    expect(canDraft("dept_head", p, "generate")).toBe(false);
  });
  it("loaded perms override the manager default", () => {
    expect(isDraftEditor("principal", { "bt_schedule.view": true })).toBe(false);
    expect(canSeeSettings("principal", {})).toBe(false);
  });
  it("title", () => {
    expect(scheduleTitle("supervisor", {})).toBe("جدولي");
    expect(scheduleTitle("supervisor", { "school_schedule.view": true })).toBe("الجدول المدرسي");
  });
});
