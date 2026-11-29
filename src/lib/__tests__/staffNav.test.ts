import { grantKeys, staffKeys } from "../staffNav";
import { canApproveAttendance, canOperateGate } from "../staffCaps";

describe("staffKeys follows role + grants − stopped tools", () => {
  it("adds grant-derived sections and always my_hr", () => {
    const k = staffKeys("counselor", { "health.view": true, "hr_leave.view": true });
    expect(k).toContain("health"); expect(k).toContain("hr_training"); expect(k).toContain("my_hr");
  });
  it("hides a role tool the owner stopped, unless a grant re-adds it", () => {
    expect(staffKeys("supervisor", { "bt_classroom.view": false })).not.toContain("classrooms");
    expect(staffKeys("supervisor", { "bt_classroom.view": true })).toContain("classrooms");
  });
  it("maps grants like the web workspacePages", () => {
    expect(grantKeys({ "gate.operate": true })).toEqual(expect.arrayContaining(["attendance", "station"]));
    expect(grantKeys({ "academic_years.view": true })).toContain("academic");
    expect(grantKeys(null)).toEqual([]);
  });
});
describe("attendance caps split view vs approve", () => {
  it("defaults by role when no grants loaded; grants decide otherwise", () => {
    expect(canApproveAttendance("principal", null)).toBe(true);
    expect(canApproveAttendance("counselor", null)).toBe(false);
    expect(canApproveAttendance("principal", { "attendance.view": true })).toBe(false);
    expect(canOperateGate("security", null)).toBe(true);
    expect(canOperateGate("counselor", { "gate.operate": true })).toBe(true);
  });
});
