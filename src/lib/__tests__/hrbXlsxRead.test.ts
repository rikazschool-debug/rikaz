jest.mock("expo-document-picker", () => ({}));
jest.mock("expo-file-system", () => ({}));
jest.mock("expo-sharing", () => ({}));
jest.mock("expo-print", () => ({}));
import { parseCsv, parseXlsx } from "../../screens/staff/hr-b/xlsxRead";
import { buildXlsx } from "../exportFile";

describe("xlsxRead", () => {
  it("round-trips an xlsx built by buildXlsx", () => {
    const rows = parseXlsx(buildXlsx("Sheet1", [["رقم", "الاسم"], ["12", "أحمد"], ["7", "x & y"]]));
    expect(rows).toEqual([["رقم", "الاسم"], ["12", "أحمد"], ["7", "x & y"]]);
  });
  it("parses csv with quotes", () => {
    expect(parseCsv('a,b\n1,"x,y"\n')).toEqual([["a", "b"], ["1", "x,y"]]);
  });
});
