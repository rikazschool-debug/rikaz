import { reportColumns, toCsv } from "../homeworkReport";

describe("homeworkReport", () => {
  it("orders columns like the web and translates values", () => {
    const rows = [{ "الدرجة": "9.00", "الحالة": "published", "الطالب": "سارة", "عمود": "x" }];
    expect(reportColumns(rows)).toEqual(["الطالب", "الحالة", "الدرجة", "عمود"]);
    expect(toCsv(rows)).toBe("\uFEFFالطالب,الحالة,الدرجة,عمود\r\nسارة,متاح للطلاب,9,x");
  });
  it("guards spreadsheet formulas and quotes commas", () => {
    expect(toCsv([{ a: "=SUM(1)", b: "x,y" }])).toBe("\uFEFFa,b\r\n'=SUM(1),\"x,y\"");
    expect(toCsv([])).toBe("\uFEFF");
  });
});

import { toTable } from "../homeworkReport";
describe("toTable (Excel/PDF)", () => {
  it("orders columns, translates statuses and types numbers like the web", () => {
    const t = toTable([{ "عمود": "x", "الدرجة": "9.50", "الحالة": "submitted", "الطالب": "سارة", "من": null }]);
    expect(t.headers).toEqual(["الطالب", "الحالة", "الدرجة", "من", "عمود"]);
    expect(t.body).toEqual([["سارة", "مسلّم", 9.5, null, "x"]]);
  });
});
