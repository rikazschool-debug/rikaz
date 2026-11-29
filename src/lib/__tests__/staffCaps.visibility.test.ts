import { applyCapKeys } from "../staffCaps.visibility";
import type { StaffKey } from "../staffNav";

const sch = [{ id: "s", name: "م" }];
const base: StaffKey[] = ["teachers", "admissions"];
describe("applyCapKeys", () => {
  it("fails open: no capability results keeps the list", () => {
    expect(applyCapKeys(base, "principal", "o", {})).toEqual(base);
    expect(applyCapKeys(base, "principal", "o", { ad: null, pc: null, mt: null, au: null, mq: null })).toEqual(base);
  });
  it("not applied to non-staff roles or without org", () => {
    expect(applyCapKeys(base, "guardian", "o", { ad: { enabled: false } })).toEqual(base);
    expect(applyCapKeys(base, "principal", null, { ad: { enabled: false } })).toEqual(base);
  });
  it("admissions follows ad_me when it arrives", () => {
    expect(applyCapKeys(base, "principal", "o", { ad: { enabled: true, caps: { view: [], view_branch: sch } } })).toContain("admissions");
    expect(applyCapKeys(base, "principal", "o", { ad: { enabled: true, caps: { view: [], view_branch: [] } } })).not.toContain("admissions");
    expect(applyCapKeys(["teachers"], "dept_head", "o", { ad: { enabled: true, org_level: true, caps: { view: [] } } })).toContain("admissions");
  });
  it("procurement: view cap or principal", () => {
    expect(applyCapKeys([], "dept_head", "o", { pc: { enabled: true, caps: { view: "branch" } } })).toContain("procurement");
    expect(applyCapKeys([], "dept_head", "o", { pc: { enabled: true, caps: { view: null } } })).not.toContain("procurement");
    expect(applyCapKeys([], "principal", "o", { pc: { enabled: true, caps: { view: null } } })).toContain("procurement");
    expect(applyCapKeys([], "principal", "o", { pc: { enabled: false, caps: null } })).not.toContain("procurement");
  });
  it("maintenance and buses from mt_me", () => {
    const e: never[] = [];
    const caps = (school: unknown[], bus: unknown[], fleet: unknown[]) => ({ enabled: true, caps: { school: { request: e, execute: school, follow: e, view: e, fleet: e }, bus: { request: e, execute: bus, follow: e, view: e, fleet } } }) as never;
    expect(applyCapKeys([], "supervisor", "o", { mt: caps(sch, [], []) }).sort()).toEqual(["maintenance"]);
    expect(applyCapKeys([], "supervisor", "o", { mt: caps([], [], sch) })).toEqual(["bus_maintenance"]);
    expect(applyCapKeys([], "supervisor", "o", { mt: caps([], sch, []) })).toEqual(["bus_maintenance"]);
  });
  it("automation and calls", () => {
    expect(applyCapKeys([], "vice_principal", "o", { au: { owner: false, full: false, perms: { "au_view.center": true }, separate_approver: false, delegations: [] } })).toEqual(["automation"]);
    expect(applyCapKeys(["automation"], "vice_principal", "o", { au: { owner: false, full: false, perms: {}, separate_approver: false, delegations: [] } })).toEqual([]);
    expect(applyCapKeys([], "supervisor", "o", { mq: { enabled: true } })).toEqual(["calls"]);
    expect(applyCapKeys([], "supervisor", "o", { mq: { enabled: false } })).toEqual([]);
  });
});
