import { linkDest } from "../linkDest";

describe("linkDest", () => {
  it("maps platform paths to in-app screens", () => {
    expect(linkDest("/app/admin/tasks/abc")).toBe("tasks");
    expect(linkDest("/app/communication?tab=groups")).toBe("chat");
    expect(linkDest("/app/hr/leave")).toBe("hr:leaves");
    expect(linkDest("/app/my-employment?tab=docs")).toBe("hr");
    expect(linkDest("https://app.kalmalki.com/app/admin/meetings/1")).toBe("meetings");
  });
  it("returns null for pages without a mobile screen", () => {
    expect(linkDest("/app/finance")).toBeNull();
    expect(linkDest("/app/attendance-station")).toBeNull();
    expect(linkDest("https://example.com/app/homework")).toBeNull();
    expect(linkDest(null)).toBeNull();
  });
});
