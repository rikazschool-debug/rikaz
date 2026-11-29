import { createHash } from "crypto";
import { checkGuardianRows, ctHeaderMap, parseGuardianSheets, sha256Hex } from "../../screens/staff/students/importLib";

test("sha256 matches node crypto (incl. Arabic text and long input)", () => {
  for (const s of ["", "abc", JSON.stringify([["1098765432", "ساري", "عقد", "1447/1448"]]), "x".repeat(300)]) expect(sha256Hex(s)).toBe(createHash("sha256").update(s, "utf8").digest("hex"));
});
test("contract header detection", () => {
  const g = [["كشف", "", ""], ["م", "رقم الهوية / الإقامة", "حالة العقد", "نوع العقد"]];
  expect(ctHeaderMap(g)).toEqual({ row: 1, map: { nid: 1, status: 2, type: 3 } });
});
test("guardian sheet parse + checks", () => {
  const sheets = [{ name: "ورقة", txt: [["اسم ولي الأمر", "هوية ولي الأمر", "الجوال المعتمد", "هوية الابن"], ["سعد الحربي", "1098765432", "0555000111", "1087654321"], ["بدون جوال", "1098765433", "", "1087654322"]] }];
  const p = parseGuardianSheets(sheets);
  expect(p.rows).toHaveLength(2);
  const c = checkGuardianRows(p.rows, "مدرسة");
  expect(c[0]!.errors).toEqual([]);
  expect(c[0]!.payload["phone"]).toBe("966555000111");
  expect(c[1]!.errors.join()).toContain("الجوال");
});
