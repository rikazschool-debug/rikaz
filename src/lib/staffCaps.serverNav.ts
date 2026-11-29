import type { StaffKey } from "./staffNav";
import type { HrEmployment } from "../api/hr";
import { hasEvents } from "./staffCaps.events";
import type { EvtCaps } from "../api/staff-events";

/**
 * قدرات الخادم التي تضيف/تخفي أقسامًا في القائمة، كما في Shell بالويب (routes/app/route.tsx):
 *  - events: evt_caps ← hasEvents (مدارس بها صلاحية أو تفويض دورة)؛ تضيف القسم لغير الأدوار الأساسية فقط، ولا تُخفيه عن أحد.
 *  - people: staff_view ← true تضيف «الطلاب» و«أولياء الأمور».
 *  - myHr: hr_my_employment ← null (لا ملف/القسم موقوف) أو {pending:true} يُخفي «ملفي الوظيفي»؛ ملف نشط يُظهره.
 * قاعدة الفشل المفتوح: null = لم يصل الرد أو فشل الاستدعاء، ولا يُخفي أبدًا قسمًا عن أحد. الإخفاء فقط عند رد ناجح صريح.
 */
export type ServerNav = { events: boolean | null; people: boolean | null; myHr: boolean | null };
export const NO_SERVER_NAV: ServerNav = { events: null, people: null, myHr: null };

export const eventsFromCaps = (c: EvtCaps | null | undefined): boolean | null => (c ? hasEvents(c) : null);
/** hr_my_employment: null أو بانتظار التفعيل ← لا قسم (الويب يخفيه)؛ ملف نشط ← يظهر. */
export const myHrFromResult = (r: HrEmployment | null | undefined): boolean => !!r && !("pending" in r && r.pending === true);

export function applyServerNav(keys: StaffKey[], s: ServerNav): StaffKey[] {
  const out = new Set<StaffKey>(keys);
  if (s.events === true) out.add("events");
  if (s.people === true) { out.add("students"); out.add("guardians"); }
  if (s.myHr === false) out.delete("my_hr");
  return [...out];
}
