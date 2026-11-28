import { lessonProgress, shortDay, timeState, upcoming, weekDate, weekLoad, withBreaks } from "../teacherDay";

test("إنجاز اليوم يحسب الحصص المعتمدة فقط", () => {
  expect(lessonProgress([{ status: "approved" }, { status: "draft" }, { status: null }, { status: "approved" }])).toEqual({ done: 2, total: 4, ratio: 0.5 });
  expect(lessonProgress([]).ratio).toBe(0);
});

test("حالة الحصة حسب الوقت", () => {
  const l = { start: "09:00:00", end: "09:45:00" };
  expect(timeState(l, 8 * 60)).toBe("next");
  expect(timeState(l, 9 * 60 + 10)).toBe("now");
  expect(timeState(l, 10 * 60)).toBe("done");
  expect(timeState({ start: "09:00", end: null }, 600)).toBe("none");
});

test("الحصة القادمة هي الجارية وإلا التالية", () => {
  const rows = [{ start: "10:00", end: "10:45", n: 2 }, { start: "07:15", end: "08:00", n: 1 }];
  expect(upcoming(rows, 7 * 60 + 30)?.item.n).toBe(1);
  expect(upcoming(rows, 7 * 60 + 30)?.live).toBe(true);
  expect(upcoming(rows, 9 * 60 + 45)).toEqual({ item: rows[0], live: false, startsIn: 15 });
  expect(upcoming(rows, 11 * 60)).toBeNull();
});

test("تظهر الفسحة عند فجوة ١٥ دقيقة فأكثر فقط", () => {
  const items = withBreaks([{ start: "07:15", end: "08:00" }, { start: "08:05", end: "08:50" }, { start: "09:05", end: "09:50" }]);
  expect(items.map((i) => i.kind)).toEqual(["item", "item", "break", "item"]);
});

test("النصاب الأسبوعي والشعب المسندة", () => {
  const w = weekLoad([{ day: 0, section: "ثاني / أ" }, { day: 0, section: "ثاني / ب" }, { day: 2, section: "ثاني / أ" }, { day: 3, section: " / " }]);
  expect(w).toEqual({ weekly: 4, sections: ["ثاني / أ", "ثاني / ب"], days: 3 });
});

test("تاريخ يوم من الأسبوع الحالي", () => {
  expect(weekDate("2026-11-24", 2, 0)).toBe("2026-11-22");
  expect(weekDate("2026-11-24", 2, 4)).toBe("2026-11-26");
});


describe("shortDay", () => {
  it("drops the leading article so day names fit small phones", () => {
    expect(shortDay("الإثنين")).toBe("إثنين");
    expect(shortDay("الخميس")).toBe("خميس");
    expect(shortDay(undefined)).toBe("");
  });
});
