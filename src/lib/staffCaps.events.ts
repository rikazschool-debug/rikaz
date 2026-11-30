import type { Answers, AdmCalRow, CalRow, EvtCaps, Field, GvCaps, GvVisit, Kind } from "../api/staff-events";
import { tl, lazyObj } from "../i18n/lib";

/**
 * ws/07: دوال صرفة تطابق الويب (src/components/events/shared.tsx و family-visits/shared.tsx).
 * الصلاحيات تأتي من الخادم: evt_caps (evt_trips/evt_general/evt_courses.* + التفويض) وgv_caps (guardian_visits.view|manage|settings|reception).
 */

export const KIND = lazyObj<Record<Kind, string>>(() => ({ trip: tl("رحلة مدرسية"), general: tl("فعالية عامة"), course: tl("دورة") }));
export const KIND_PLURAL = lazyObj<Record<Kind, string>>(() => ({ trip: tl("الرحلات المدرسية"), general: tl("الفعاليات العامة"), course: tl("الدورات") }));
export const ITEM_STATUS = lazyObj<Record<string, [string, "muted" | "amber" | "mint" | "danger"]>>(() => ({
  draft: [tl("مسودة"), "muted"], published: [tl("منشورة"), "mint"], cancelled: [tl("ملغاة"), "danger"], completed: [tl("مكتملة"), "muted"], archived: [tl("مؤرشفة"), "muted"],
}));
export const REG_STATE = lazyObj<Record<string, string>>(() => ({
  open: tl("التسجيل مفتوح"), closed: tl("التسجيل مغلق"), not_yet: tl("لم يبدأ التسجيل"), ended: tl("انتهى التسجيل"), no_form: tl("بانتظار نشر النموذج"), draft: tl("مسودة"), cancelled: tl("ملغاة"),
}));
export const APP_STATUS = lazyObj<Record<string, [string, "muted" | "amber" | "mint" | "danger"]>>(() => ({
  new: [tl("جديد"), "amber"], review: [tl("قيد المراجعة"), "amber"], info_needed: [tl("مطلوب استكمال"), "amber"], accepted: [tl("مقبول"), "mint"], rejected: [tl("مرفوض"), "danger"], cancelled: [tl("ملغى"), "muted"],
}));
export const AUDIENCE = lazyObj<Record<string, string>>(() => ({ internal: tl("طلاب المدارس"), external: tl("طلاب خارجيون"), both: tl("طلاب المدارس والخارجيون") }));
export const MODE = lazyObj<Record<string, string>>(() => ({ in_person: tl("حضوري"), online: tl("عن بعد"), hybrid: tl("مدمج") }));
export const ATT = lazyObj<Record<string, string>>(() => ({ present: tl("حاضر"), late: tl("متأخر"), absent: tl("غائب"), excused: tl("معتذر") }));
export const CATEGORY = lazyObj<Record<string, string>>(() => ({ internal: tl("داخلي"), external: tl("خارجي") }));
export const SOURCE = lazyObj<Record<string, string>>(() => ({ link: tl("رابط التسجيل"), account: tl("حساب ركاز"), target: tl("جمهور الفعالية") }));
export const FIELD_KIND = lazyObj<Record<Field["kind"], string>>(() => ({
  section: tl("قسم (عنوان)"), text: tl("نص قصير"), textarea: tl("نص طويل"), number: tl("رقم"), date: tl("تاريخ"), phone: tl("جوال"), email: tl("بريد إلكتروني"), select: tl("قائمة اختيار"), multi: tl("اختيار متعدد"), checkbox: tl("مربع موافقة"), file: tl("مرفق"),
}));
export const ROLE = lazyObj<Record<string, string>>(() => ({ name: tl("اسم المشارك"), phone: tl("جوال التواصل"), email: tl("البريد للتواصل"), birth_date: tl("تاريخ الميلاد"), guardian_name: tl("اسم ولي الأمر") }));
export const STAFF_CAPS = lazyObj<Record<string, string>>(() => ({ edit: tl("إدارة الدورة والنموذج والرابط"), apps: tl("عرض الطلبات ومراجعتها"), decide: tl("القبول والرفض"), attend: tl("تسجيل الحضور") }));
export const ACCEPT = lazyObj<Record<string, string>>(() => ({ pdf: "PDF", image: tl("صورة"), doc: "Word", sheet: "Excel" }));
export const LOG = lazyObj<Record<string, string>>(() => ({
  create: tl("إنشاء"), edit: tl("تعديل البيانات"), publish: tl("نشر"), open_reg: tl("فتح التسجيل"), close_reg: tl("إغلاق التسجيل"), cancel: tl("إلغاء"), complete: tl("إكمال"), archive: tl("أرشفة"),
  link_enable: tl("تفعيل الرابط"), link_disable: tl("إيقاف الرابط"), link_renew: tl("تجديد الرابط"), staff_set: tl("تفويض موظف"), staff_remove: tl("سحب تفويض"),
  form_publish: tl("نشر إصدار النموذج"), form_copy: tl("نسخ نموذج"), consent: tl("رد ولي أمر"), attend: tl("تعديل الحضور"),
  submit: tl("استلام الطلب"), review: tl("بدء المراجعة"), info: tl("طلب استكمال"), accept: tl("قبول"), reject: tl("رفض"), reconsider: tl("إعادة نظر"), reason: tl("سبب داخلي"),
  notify: tl("إشعار"), withdraw: tl("سحب المتقدم طلبه"), complete_info: tl("استكمل المتقدم بياناته"), file: tl("إضافة مرفق"), file_remove: tl("حذف مرفق"), consent_reset: tl("تجديد الموافقات بعد تعديل جوهري"), form_from_tpl: tl("تطبيق نموذج طلبات التسجيل"), tpl_update: tl("تحديث نموذج العنصر"),
}));
export const TPL_KIND = lazyObj<Record<string, [string, string]>>(() => ({
  trip: [tl("نموذج الرحلات المدرسية"), tl("يضبط حقول إنشاء رحلة مدرسية جديدة.")],
  general: [tl("نموذج الفعاليات العامة"), tl("يضبط حقول إنشاء فعالية عامة جديدة.")],
  course: [tl("نموذج الدورات"), tl("يضبط حقول إنشاء دورة جديدة.")],
  apply: [tl("نموذج طلبات التسجيل"), tl("يضبط الحقول التي يعبئها المتقدم عند التسجيل، بما يشمل نموذج التسجيل الخارجي.")],
}));
export const TPL_SOURCE = lazyObj<Record<string, string>>(() => ({ group: tl("نموذج المجموعة"), school: tl("تخصيص المدرسة"), default: tl("النموذج الافتراضي") }));
export const TPL_LOG = lazyObj<Record<string, string>>(() => ({ draft: tl("حفظ مسودة"), publish: tl("نشر التعديلات"), use_school: tl("تفعيل تخصيص المدرسة"), use_group: tl("العودة لنموذج المجموعة") }));
export const SUGGESTED = lazyObj<Field[]>(() => [
  { id: "participant_name", kind: "text", label: tl("اسم المشارك الرباعي"), required: true, role: "name", audience: "all" },
  { id: "birth_date", kind: "date", label: tl("تاريخ الميلاد"), required: true, role: "birth_date", audience: "all" },
  { id: "age", kind: "number", label: tl("العمر"), min: 3, max: 25, audience: "all" },
  { id: "school_name", kind: "text", label: tl("المدرسة الحالية"), audience: "external" },
  { id: "grade", kind: "select", label: tl("الصف"), options: [tl("الأول"), tl("الثاني"), tl("الثالث"), tl("الرابع"), tl("الخامس"), tl("السادس")], audience: "all" },
  { id: "guardian_name", kind: "text", label: tl("اسم ولي الأمر"), required: true, role: "guardian_name", audience: "external" },
  { id: "guardian_phone", kind: "phone", label: tl("جوال ولي الأمر"), required: true, role: "phone", audience: "external" },
  { id: "contact_email", kind: "email", label: tl("البريد الإلكتروني"), role: "email", audience: "all" },
  { id: "contact_way", kind: "select", label: tl("وسيلة التواصل المفضلة"), options: [tl("اتصال"), tl("واتساب"), tl("بريد إلكتروني")], audience: "all" },
  { id: "notes", kind: "textarea", label: tl("ملاحظات التسجيل"), audience: "all" },
  { id: "agree_terms", kind: "checkbox", label: tl("أقر بالاطلاع على شروط الدورة"), required: true, audience: "all" },
]);
export const CAL_KIND = lazyObj<Record<string, { label: string; tone: "mint" | "amber" | "blue" | "violet" | "danger" | "muted" }>>(() => ({
  trip: { label: tl("رحلة"), tone: "mint" }, general: { label: tl("فعالية"), tone: "amber" }, course: { label: tl("دورة"), tone: "blue" },
  task: { label: tl("تكليف"), tone: "amber" }, decision: { label: tl("قرار"), tone: "danger" }, duty: { label: tl("مناوبة"), tone: "mint" }, meeting: { label: tl("اجتماع"), tone: "violet" },
}));
const EVT_KINDS = ["trip", "general", "course"];

/** نفس عرض الويب: توقيت الرياض. */
const AR = "ar-SA-u-ca-gregory-nu-latn";
export const fmtDT = (d?: string | null) => (d ? new Date(d).toLocaleString(AR, { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) : "—");
export const fmtD = (d?: string | null) => (d ? new Date(d).toLocaleDateString(AR, { timeZone: "Asia/Riyadh", dateStyle: "medium" }) : "—");
/** ISO ↔ "YYYY-MM-DDTHH:mm" بتوقيت الرياض (نفس toLocal/fromLocal في الويب). */
export const toLocal = (iso?: string | null) => (iso ? new Date(Date.parse(iso) + 3 * 3600e3).toISOString().slice(0, 16) : "");
export const fromLocal = (v: string) => (v ? new Date(Date.parse(v + ":00Z") - 3 * 3600e3).toISOString() : null);
export const splitLocal = (v: string): { d: string; t: string } => ({ d: v.slice(0, 10), t: v.slice(11, 16) });
export const joinLocal = (d: string, t: string) => (d ? `${d}T${t || "00:00"}` : "");
export const num = (s: string) => `\u2066${s}\u2069`;

/** حقول المتقدم حسب فئته (نفس تصفية الخادم). */
export const visibleFields = (fields: Field[], cat: "internal" | "external") => fields.filter((f) => !f.audience || f.audience === "all" || f.audience === cat);
export function answerText(f: Field, v: unknown): string {
  if (v === undefined || v === null || v === "") return "—";
  if (f.kind === "checkbox") return v === true ? tl("نعم") : tl("لا");
  if (f.kind === "file") return Array.isArray(v) && v.length ? `${v.length} ${tl("ملف")}` : "—";
  if (Array.isArray(v)) return v.join(tl("، "));
  return String(v);
}
/** فحص خفيف للإلزامي فقط؛ الخادم هو الحكم. */
export function missingRequired(fields: Field[], v: Answers): string | null {
  for (const f of fields) {
    if (f.kind === "section" || !f.required) continue;
    const x = v[f.id];
    if (f.kind === "checkbox" ? x !== true : Array.isArray(x) ? x.length === 0 : !String(x ?? "").trim()) return f.label;
  }
  return null;
}
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 36) || "field";
export const newClientKey = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); });

/* ---------------- صلاحيات الفعاليات (من evt_caps) ---------------- */
export const canAny = (c: EvtCaps | undefined | null, kind: Kind, action: string) => !!c?.schools.some((s) => s[kind]?.[action]);
export const hasEvents = (c: EvtCaps | undefined | null) => !!c && (c.schools.length > 0 || c.delegated > 0);
export type EvtTab = "summary" | "trip" | "general" | "course" | "apps" | "forms" | "reports" | "family";
export const EVT_TAB_LABELS = lazyObj<Record<EvtTab, string>>(() => ({ summary: tl("تقويم الأنشطة"), trip: tl("الرحلات المدرسية"), general: tl("الفعاليات العامة"), course: tl("الدورات"), apps: tl("طلبات المشاركة"), forms: tl("إعدادات النماذج"), reports: tl("التقارير"), family: tl("فعاليات أبنائي") }));
/** التبويبات الظاهرة لهذا المستخدم، كما في صفحة الويب. */
export function evtTabs(c: EvtCaps, role: string, hasSchool: boolean): EvtTab[] {
  const staff = hasEvents(c);
  const familyRole = role === "guardian" || role === "student";
  const personalOnly = !staff && !familyRole && hasSchool;
  if (personalOnly) return ["summary", ...(c.family ? (["family"] as EvtTab[]) : [])];
  if (familyRole && !staff) return ["family"];
  if (!staff && !c.family) return [];
  if (!staff) return ["family"];
  return [
    "summary",
    ...((["general", "trip", "course"] as Kind[]).filter((k) => canAny(c, k, "view") || (k === "course" && c.delegated > 0)) as EvtTab[]),
    ...(canAny(c, "course", "apps") || c.delegated > 0 ? (["apps"] as EvtTab[]) : []),
    ...(c.tpl_view ? (["forms"] as EvtTab[]) : []),
    ...(c.schools.some((s) => s.trip["export"] || s.general["export"] || s.course["export"]) ? (["reports"] as EvtTab[]) : []),
    ...(c.family ? (["family"] as EvtTab[]) : []),
  ];
}

/* ---------------- التقويم الموحد ---------------- */
export type CalItem = { key: string; kind: string; id: string; title: string; day: string; start: string | null; end: string | null; status: string; school?: string | null };
const riyadh = (iso: string) => { const d = new Date(Date.parse(iso) + 3 * 3600e3).toISOString(); return { day: d.slice(0, 10), time: d.slice(11, 16) }; };
export function mergeCalendar(evt: CalRow[], adm: AdmCalRow[]): CalItem[] {
  const out = new Map<string, CalItem>();
  for (const e of evt) {
    const s = riyadh(e.starts_at), en = e.ends_at ? riyadh(e.ends_at) : null;
    const key = `${e.kind}:${e.item_id}:${s.day}:${s.time}`;
    if (!out.has(key)) out.set(key, { key, kind: e.kind, id: e.item_id, title: e.session ? `${e.title} — ${e.session}` : e.title, day: s.day, start: s.time, end: en && en.day === s.day ? en.time : null, status: e.status, school: e.school });
  }
  for (const a of adm) {
    const key = `${a.kind}:${a.id}:${a.day}`;
    if (!out.has(key)) out.set(key, { key, kind: a.kind, id: a.id, title: a.title, day: a.day, start: a.start_time ? a.start_time.slice(0, 5) : null, end: a.end_time ? a.end_time.slice(0, 5) : null, status: a.status });
  }
  return [...out.values()].sort((x, y) => x.day.localeCompare(y.day) || (x.start ?? "").localeCompare(y.start ?? "") || x.title.localeCompare(y.title));
}
export const isEvtKind = (k: string) => EVT_KINDS.includes(k);

/** نص مشاركة جدول (بديل Excel/PDF/طباعة على الجوال: مشاركة نصية بفواصل tab). */
export const tableText = (title: string, head: string[], rows: (string | number)[][]) => [title, head.join("\t"), ...rows.map((r) => r.join("\t"))].join("\n");

/* ---------------- الزيارات ---------------- */
export const GV_STATUS = lazyObj<Record<string, [string, "muted" | "amber" | "mint" | "danger"]>>(() => ({
  pending: [tl("بانتظار التأكيد"), "amber"], proposed: [tl("مقترح تعديل"), "amber"], confirmed: [tl("مؤكدة"), "mint"], rejected: [tl("مرفوضة"), "danger"],
  cancelled: [tl("ملغاة"), "danger"], arrived: [tl("حضر"), "mint"], no_show: [tl("لم يحضر"), "danger"], completed: [tl("مكتملة"), "muted"], expired: [tl("انقضى الموعد"), "muted"],
}));
export const GV_REASONS = lazyObj<Record<string, string>>(() => ({ academic: tl("أكاديمي"), behavior: tl("سلوكي"), attendance: tl("الحضور والغياب"), health: tl("صحي"), admin: tl("إداري"), other: tl("أخرى") }));
export const GV_SOURCE = lazyObj<Record<string, string>>(() => ({ school: tl("استدعاء من المدرسة"), guardian: tl("طلب من ولي الأمر") }));
export const GV_EVENT = lazyObj<Record<string, string>>(() => ({
  create: tl("أُنشئت الزيارة"), confirm: tl("تأكيد الموعد"), propose: tl("اقتراح موعد بديل"), keep: tl("رفض التعديل والإبقاء على الموعد المؤكد"), decline: tl("رفض / اعتذار"),
  cancel: tl("إلغاء"), arrive: tl("تسجيل الوصول"), no_show: tl("لم يحضر"), depart: tl("تسجيل المغادرة"), note: tl("ملاحظة داخلية"), host: tl("تغيير المسؤول"), expired: tl("انقضى الموعد دون تأكيد"), proposal_expired: tl("انقضى الموعد المقترح وبقي الموعد المؤكد"),
}));
export const GV_DAYS = lazyObj(() => [tl("الأحد"), tl("الاثنين"), tl("الثلاثاء"), tl("الأربعاء"), tl("الخميس"), tl("الجمعة"), tl("السبت")]);
export type GvTab = "calendar" | "mine" | "school" | "reception" | "settings";
export function gvTabs(c: GvCaps, guardian: boolean): [GvTab, string][] {
  return [["calendar", tl("تقويمي")], ["mine", guardian ? tl("زياراتي") : tl("زياراتي ومقابلاتي")],
    ...(c.view ? [["school", tl("زيارات المدرسة")] as [GvTab, string]] : []), ...(c.reception ? [["reception", tl("استقبال اليوم")] as [GvTab, string]] : []),
    ...(c.settings ? [["settings", tl("المواعيد والإغلاق")] as [GvTab, string]] : [])];
}
export function awaitingText(v: Pick<GvVisit, "status" | "awaiting">, mySide: "guardian" | "school" | null) {
  if (!["pending", "proposed"].includes(v.status) || !v.awaiting) return null;
  if (mySide && v.awaiting === mySide) return tl("بانتظار ردك");
  return v.awaiting === "guardian" ? tl("بانتظار رد ولي الأمر") : tl("بانتظار رد المدرسة");
}
/** الشريط: أيام فيها خانة حرة → عدد الخانات (نفس CalendarSlotPicker في الويب). */
export function freeByDay(rows: { day: string; free: boolean }[]) {
  const m = new Map<string, number>();
  for (const r of rows) if (r.free) m.set(r.day, (m.get(r.day) ?? 0) + 1);
  return m;
}

/* ---------------- التعاون ---------------- */
const ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"]; // مفاتيح ترجمة tl
export function standardGrades(stage: string): string[] {
  if (stage.includes("رياض") || stage.includes("طفول")) return [tl("المستوى الأول (KG1)"), tl("المستوى الثاني (KG2)"), tl("المستوى الثالث (KG3)")];
  if (stage.includes("ابتدائ")) return ORD.map((o) => `${tl(o)} ${tl("الابتدائي")}`);
  if (stage.includes("متوسط")) return ORD.slice(0, 3).map((o) => `${tl(o)} ${tl("المتوسط")}`);
  if (stage.includes("ثانو")) return ORD.slice(0, 3).map((o) => `${tl(o)} ${tl("الثانوي")}`);
  return [];
}
export const CO_ROLE = lazyObj<Record<string, string>>(() => ({ org_owner: tl("مالك المجموعة"), principal: tl("مدير المدرسة"), vice_principal: tl("الوكيل"), dept_head: tl("رئيس القسم"), supervisor: tl("المشرف التربوي"), student_affairs: tl("شؤون الطلاب والقبول"), teacher: tl("المعلم"), counselor: tl("المرشد الطلابي"), nurse: tl("التوجيه الصحي"), security: tl("الأمن والاستقبال") }));
export const RES_KIND = lazyObj<Record<string, string>>(() => ({ bulletin: tl("نشرة إشرافية"), guide: tl("دليل"), strategy: tl("استراتيجية تدريس"), assessment_tool: tl("أداة تقويم"), template: tl("قالب"), training: tl("مادة تدريبية") }));
export const RES_INTERNAL_NOTE = tl("نموذج داخلي — إعداد المؤسسة وليس اعتمادًا رسميًا من الوزارة أو أي جهة.");
/** حذف المادة: كاتبها أو مالك المجموعة (كما في الويب)؛ الخادم يعيد التحقق. */
export const canDeleteMaterial = (author: string, me: string, role: string) => author === me || role === "org_owner";

/* تواريخ (YYYY-MM-DD) مطابقة لـ admin/shared بالويب */
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const weekStartOf = (d: string) => addDays(d, -new Date(d + "T00:00:00Z").getUTCDay());
export const dayName = (d: string) => GV_DAYS[new Date(d + "T00:00:00Z").getUTCDay()]!;

export const TASK_STATUS = lazyObj<Record<string, string>>(() => ({ new: tl("جديد"), in_progress: tl("قيد التنفيذ"), awaiting_confirmation: tl("بانتظار التأكيد"), done: tl("منجز"), returned: tl("معاد للاستكمال"), cancelled: tl("ملغى") }));
export const EXEC_STATUS = lazyObj<Record<string, string>>(() => ({ pending: tl("لم يوثق"), done: tl("نُفذت"), not_done: tl("تعذر التنفيذ") }));
export const MEETING_STATUS = lazyObj<Record<string, string>>(() => ({ draft: tl("مسودة"), scheduled: tl("مجدول"), cancelled: tl("ملغى"), held: tl("منعقد") }));
export const EVT_STATUS_TXT = lazyObj<Record<string, string>>(() => ({ draft: tl("مسودة"), published: tl("منشورة"), completed: tl("مكتملة"), cancelled: tl("ملغاة") }));
export const calStatusLabel = (kind: string, status: string) =>
  (kind === "duty" ? EXEC_STATUS[status] : kind === "meeting" ? MEETING_STATUS[status] : ["task", "decision"].includes(kind) ? TASK_STATUS[status] : EVT_STATUS_TXT[status]) ?? status;
export const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} ${tl("ك.ب")}`;
