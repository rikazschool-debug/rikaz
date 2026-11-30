import { getLang } from "./core";
import { DAY_NAMES, MONTHS } from "../lib/studentData";

const en = (o: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o }).format(d);
/** اسم الشهر (0-11): العربية كما في studentData، والإنجليزية من Intl. */
export const monthName = (m: number): string => (getLang() === "ar" ? MONTHS[m]! : en({ month: "long" }, new Date(Date.UTC(2023, m, 1))));
/** اسم اليوم (0=الأحد). */
export const dayName = (d: number): string => (getLang() === "ar" ? DAY_NAMES[d]! : en({ weekday: "long" }, new Date(Date.UTC(2023, 0, 1 + d))));
