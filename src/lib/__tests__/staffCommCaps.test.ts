import { canAddGroupMembers, canCreateGroup, canOpenChatSettings, canPublishCircular, isAdminGroup } from "../../screens/staff/comm/caps";

describe("comm caps (mirror of web roles.ts)", () => {
  it("circular publish: owner always; defaults before perms load; keys after", () => {
    expect(canPublishCircular("org_owner", { "circulars.publish": false })).toBe(true);
    expect(canPublishCircular("principal", null)).toBe(true);
    expect(canPublishCircular("teacher", null)).toBe(false);
    expect(canPublishCircular("principal", {})).toBe(false);
    expect(canPublishCircular("teacher", { "circulars.publish": true })).toBe(true);
  });
  it("group create", () => {
    expect(canCreateGroup("principal", null)).toBe(true);
    expect(canCreateGroup("vice_principal", null)).toBe(false);
    expect(canCreateGroup("vice_principal", { "groups.create": true })).toBe(true);
    expect(canCreateGroup("principal", { "groups.create": false })).toBe(false);
  });
  it("add members: owner of org or principal of the school only", () => {
    const a = { orgId: "o", schoolId: "s" };
    expect(canAddGroupMembers("org_owner", a, { org_id: "o" })).toBe(true);
    expect(canAddGroupMembers("org_owner", a, { org_id: "x" })).toBe(false);
    expect(canAddGroupMembers("principal", a, { school_id: "s" })).toBe(true);
    expect(canAddGroupMembers("principal", a, { school_id: null })).toBe(false);
    expect(canAddGroupMembers("vice_principal", a, { school_id: "s" })).toBe(false);
  });
  it("chat settings opens with any chat_settings key", () => {
    expect(canOpenChatSettings({ "chat_settings.media": true })).toBe(true);
    expect(canOpenChatSettings({})).toBe(false);
    expect(canOpenChatSettings(null)).toBe(false);
  });
  it("admin groups hide course/section/class", () => {
    expect(isAdminGroup({ kind: "group", group_type: "committee" })).toBe(true);
    expect(isAdminGroup({ kind: "group", group_type: "class" })).toBe(false);
    expect(isAdminGroup({ kind: "family" })).toBe(false);
  });
});
