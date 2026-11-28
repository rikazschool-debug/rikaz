import { isExpoPushToken, isMissingRpc, notificationTarget } from "../pushRules";

const PLATFORM = "https://app.example.test";

describe("notificationTarget", () => {
  it("keeps http(s) links", () => {
    expect(notificationTarget("https://a.test/x", PLATFORM)).toBe("https://a.test/x");
  });
  it("prefixes platform paths", () => {
    expect(notificationTarget("/messages/1", PLATFORM)).toBe(`${PLATFORM}/messages/1`);
  });
  it("rejects other schemes, protocol-relative and empty values", () => {
    expect(notificationTarget("javascript:alert(1)", PLATFORM)).toBeNull();
    expect(notificationTarget("//evil.test", PLATFORM)).toBeNull();
    expect(notificationTarget("  ", PLATFORM)).toBeNull();
    expect(notificationTarget(undefined, PLATFORM)).toBeNull();
    expect(notificationTarget(5, PLATFORM)).toBeNull();
  });
});

describe("isMissingRpc", () => {
  it("detects an unpublished function", () => {
    expect(isMissingRpc({ code: "PGRST202", message: "x" })).toBe(true);
    expect(isMissingRpc({ code: "42883", message: "x" })).toBe(true);
    expect(isMissingRpc({ message: "Could not find the function public.register_push_token" })).toBe(true);
  });
  it("does not hide other errors", () => {
    expect(isMissingRpc({ code: "42501", message: "permission denied" })).toBe(false);
    expect(isMissingRpc(null)).toBe(false);
  });
});

describe("isExpoPushToken", () => {
  it("accepts the Expo token shape only", () => {
    expect(isExpoPushToken("ExponentPushToken[abc-123]")).toBe(true);
    expect(isExpoPushToken("ExpoPushToken[abc]")).toBe(true);
    expect(isExpoPushToken("fcm-raw-token")).toBe(false);
    expect(isExpoPushToken("ExponentPushToken[]")).toBe(false);
    expect(isExpoPushToken(undefined)).toBe(false);
  });
});
