import { statementLines } from "../../screens/staff/finance/sfStatement";
const bal = { gross: 9000 };
const fin = {
  student: { name: "منى" },
  obligations: [{ id: "o1", status: "open", term: 1, kind: "tuition", original: 9000, balance: bal, created_at: "2026-09-01" }],
  discounts: [], credit_moves: [],
  previous: [{ year: "1447", carried_at: "2026-09-01", carried_amount: 500, direction: "credit", obligation: { id: "op", term: 2, kind: "tuition" } }],
  collections: [{ id: "c1", status: "active", paid_at: "2026-09-10", created_at: "2026-09-10T08:00:00Z", ref: "T1", allocations: [{ obligation_id: "o1", amount: 4000 }] }],
};
test("credit lines reduce the running balance", () => {
  const s = statementLines([fin as never]);
  expect(s.lines.map((l) => [l.debit, l.credit, l.balance])).toEqual([[9000, 0, 9000], [0, 500, 8500], [0, 4000, 4500]]);
  expect(s.closing).toBe(4500);
});
test("from filter moves earlier lines into opening", () => {
  const s = statementLines([fin as never], { from: "2026-09-05" });
  expect(s.opening).toBe(8500); expect(s.closing).toBe(4500);
});
