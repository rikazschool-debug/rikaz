import * as fs from "fs";
jest.mock("expo-print", () => ({ printAsync: jest.fn() }));
jest.mock("../../api/client", () => ({ supabase: {}, rpc: jest.fn(), db: {}, ok: jest.fn() }));
import { cardRow, cardsHtml, followupRow, recordRow, RECORD_HEADERS } from "../../screens/staff/attendance/exports";

describe("attendance exports", () => {
  it("صف السجل بعدد الرؤوس وبحالة عربية", () => {
    const r = recordRow({ date: "2026-11-29", student_name: "سارة", section: "أ", status: "late", late_minutes: 12, first_in_at: "2026-11-29T04:12:00Z", source: "scan", note: null });
    expect(r).toHaveLength(RECORD_HEADERS.length);
    expect(r[3]).toBe("متأخر"); expect(r[4]).toBe(12); expect(r[6]).toBe("مسح");
  });
  it("المصدر الافتراضي مراجعة وبلا دقائق", () => { const r = recordRow({ status: "present" }); expect(r[4]).toBe(""); expect(r[6]).toBe("مراجعة"); });
  it("صفوف المتابعة والبطاقات", () => {
    expect(followupRow({ student_name: "س", section: "أ", late: 1, absent: 2, early_out: 3 })).toEqual(["س", "أ", 1, 2, 3]);
    expect(cardRow("س", "أ", undefined)).toEqual(["س", "أ", "لا توجد", ""]);
    expect(cardRow("س", "أ", { issued_at: "2026-09-02T08:00:00Z" })[2]).toBe("صادرة");
  });
  it("HTML البطاقات يتجاوز بلا رمز ويهرّب النص", () => {
    expect(cardsHtml([{ name: "س", section: "أ", id: "abcdefghij", token: null }], "م")).toBe("");
    const html = cardsHtml([{ name: "<b>س</b>", section: "أ", id: "abcdefghij", token: "0123456789" }], "مدرسة");
    expect(html).not.toContain("<b>"); expect(html).toContain("<svg"); expect(html).toContain("ليست تصريح خروج");
    if (process.env["DUMP_CARDS"]) fs.writeFileSync(process.env["DUMP_CARDS"], html);
  });
});
