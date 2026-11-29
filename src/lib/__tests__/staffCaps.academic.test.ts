import { academicCaps, courseCaps } from "../staffCaps.academic";

describe("staffCaps.academic", () => {
  it("vice sees sections only and edits them", () => {
    const c = academicCaps("vice_principal", { "academic_stages.view": true });
    expect(c.tabs).toEqual(["sections"]);
    expect(c.edit("academic_sections")).toBe(true);
    expect(c.access("academic_stages")).toBe(false);
  });
  it("principal views central parts but cannot edit them", () => {
    const c = academicCaps("principal", { "academic_subjects.edit": true });
    expect(c.tabs).toEqual(["years", "structure", "subjects"]);
    expect(c.edit("academic_stages")).toBe(false);
    expect(c.edit("academic_subjects")).toBe(true);
    expect(c.edit("academic_sections")).toBe(false);
  });
  it("dept_head with a view grant is read only", () => {
    const c = academicCaps("dept_head", { "academic_departments.view": true });
    expect(c.tabs).toEqual(["subjects"]);
    expect(c.edit("academic_departments")).toBe(false);
  });
  it("course caps follow explicit keys and the view=false override", () => {
    expect(courseCaps({ "course_assignments.assign": true }).assignmentsView).toBe(true);
    expect(courseCaps({ "course_assignments.assign": true, "course_assignments.view": false }).assignmentsView).toBe(false);
    expect(courseCaps(null).coursesView).toBe(false);
    const c = courseCaps({ "course_setup.edit": true, "course_assignments.approve": true });
    expect(c.manage && c.approve && !c.create && !c.assign).toBe(true);
  });
});
