import { classGroupReadOnly, isClassGroup } from "../classGroups";

describe("class groups", () => {
  it("treats section, class and course groups as class groups", () => {
    expect(isClassGroup("group", "section")).toBe(true);
    expect(isClassGroup("group", "class")).toBe(true);
    expect(isClassGroup("group", "course")).toBe(true);
  });

  it("does not treat direct, family or custom groups as class groups", () => {
    expect(isClassGroup("direct", "section")).toBe(false);
    expect(isClassGroup("group", "custom")).toBe(false);
    expect(isClassGroup("group", null)).toBe(false);
    expect(isClassGroup(null, "section")).toBe(false);
  });

  it("keeps a student read-only in class groups", () => {
    expect(classGroupReadOnly("student", "group", "class")).toBe(true);
    expect(classGroupReadOnly("student", "group", "section")).toBe(true);
    expect(classGroupReadOnly("student", "group", "course")).toBe(true);
  });

  it("lets guardians and staff post in class groups", () => {
    expect(classGroupReadOnly("guardian", "group", "class")).toBe(false);
    expect(classGroupReadOnly("teacher", "group", "class")).toBe(false);
    expect(classGroupReadOnly("principal", "group", "class")).toBe(false);
  });

  it("leaves other groups alone for students", () => {
    expect(classGroupReadOnly("student", "group", "custom")).toBe(false);
    expect(classGroupReadOnly("student", "student", null)).toBe(false);
    expect(classGroupReadOnly(null, "group", "class")).toBe(false);
  });
});
