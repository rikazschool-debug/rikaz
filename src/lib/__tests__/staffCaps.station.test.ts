import { canStationApprove, canStationScan, canStationTab, stationTabs } from "../staffCaps.station";

describe("staffCaps.station (mirrors web attTabsWith / canScanWith / canApproveAttendanceWith)", () => {
  it("security default (perms not loaded) gets the full station, scan first", () => {
    expect(stationTabs("security", null)).toEqual(["scan", "gate", "calls", "guide"]);
    expect(canStationScan("security", null)).toBe(true);
  });
  it("principal and student_affairs default to gate+calls without scanning", () => {
    expect(stationTabs("principal", null)).toEqual(["gate", "calls"]);
    expect(stationTabs("student_affairs", null)).toEqual(["gate", "calls"]);
  });
  it("org_owner ignores loaded perms and keeps the base tabs", () => {
    expect(stationTabs("org_owner", {})).toEqual(["gate", "calls"]);
    expect(canStationScan("org_owner", { "gate.scan": true })).toBe(false);
  });
  it("roles without a base gate stay closed without the grant", () => {
    for (const r of ["teacher", "counselor", "vice_principal", "nurse", "dept_head", "supervisor"] as const) {
      expect(stationTabs(r, null)).toEqual([]);
    }
  });
  it("gate.operate grant opens gate+calls; gate.scan adds scan+guide in order", () => {
    expect(stationTabs("nurse", { "gate.operate": true })).toEqual(["gate", "calls"]);
    expect(stationTabs("nurse", { "gate.operate": true, "gate.scan": true })).toEqual(["scan", "gate", "calls", "guide"]);
  });
  it("loaded perms are authoritative: security without gate.operate loses the station", () => {
    expect(stationTabs("security", {})).toEqual([]);
    expect(canStationTab("security", { "gate.scan": true })).toBe(false);
  });
  it("scan needs gate.scan once perms are loaded, even for security", () => {
    expect(canStationScan("security", { "gate.operate": true })).toBe(false);
    expect(canStationScan("security", { "gate.operate": true, "gate.scan": true })).toBe(true);
  });
  it("manual entry follows attendance.approve", () => {
    expect(canStationApprove("principal", null)).toBe(true);
    expect(canStationApprove("vice_principal", null)).toBe(true);
    expect(canStationApprove("student_affairs", null)).toBe(true);
    expect(canStationApprove("security", null)).toBe(false);
    expect(canStationApprove("vice_principal", {})).toBe(false);
    expect(canStationApprove("nurse", { "attendance.approve": true })).toBe(true);
  });
});
