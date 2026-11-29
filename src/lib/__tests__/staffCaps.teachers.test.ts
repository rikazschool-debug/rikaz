import { canEditIdentity, canEditStaff, canViewIdentity, seesStaffDirectory, staffCounts } from "../staffCaps.teachers";

describe("staffCaps.teachers", () => {
  it("directory: principal/owner by role, others by people_staff.view", () => {
    expect(seesStaffDirectory("principal", null)).toBe(true);
    expect(seesStaffDirectory("dept_head", null)).toBe(false);
    expect(seesStaffDirectory("dept_head", { "people_staff.view": true })).toBe(true);
  });
  it("edit: owner or people_staff.edit only (principal views only)", () => {
    expect(canEditStaff("principal", null)).toBe(false);
    expect(canEditStaff("org_owner", null)).toBe(true);
    expect(canEditStaff("supervisor", { "people_staff.edit": true })).toBe(true);
  });
  it("identity keys", () => {
    expect(canViewIdentity({ "people_identity.view": true })).toBe(true);
    expect(canEditIdentity({ "people_identity.view": true })).toBe(false);
  });
  it("counts split teaching/admin/other", () => {
    expect(staffCounts([{ kind: "تعليمي", department: null, job_title: null }, { kind: "إداري", department: "الخدمات المساندة", job_title: null }, { kind: "إداري", department: "الإدارة", job_title: "سكرتير" }])).toEqual({ "إجمالي الكادر": 3, "تعليمي": 1, "إداري": 1, "أخرى": 1 });
  });
});
