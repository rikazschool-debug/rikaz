import type { Answers, AdmCalRow, CalRow, EvtCaps, Field, GvCaps, GvVisit, Kind } from "../api/staff-events";

/**
 * ws/07: دوال صرفة تطابق الويب (src/components/events/shared.tsx و family-visits/shared.tsx).
 * الصلاحيات تأتي من الخادم: evt_caps (evt_trips/evt_general/evt_courses.* + التفويض) وgv_caps (guardian_visits.view|manage|settings|reception).
 */

export const KIND: Record<Kind, string> = { trip: "رحلة مدرسية", general: "فعالية عامة", course: "دورة" };
export const KIND_PLURAL: Record<Kind, string> = { trip: "الرحلات المدرسية", general: "الفعاليات العامة", course: "الدورات" };
export const ITEM_STATUS: Record<string, [string, "muted" | "amber" | "mint" | "danger"]> = {
  draft: ["مسودة", "muted"], published: ["منشورة", "mint"], cancelled: ["ملغاة", "danger"], completed: ["مكتملة", "muted"], archived: ["مؤرشفة", "muted"],
};
export const REG_STATE: Record<string, string> = {
  open: "التسجيل مفتوح", closed: "التسجيل مغلق", not_yet: "لم يبدأ التسجيل", ended: "انتهى التسجيل", no_form: "بانتظار نشر النموذج", draft: "مسودة", cancelled: "ملغاة",
};
export const APP_STATUS: Record<string, [string, "muted" | "amber" | "mint" | "danger"]> = {
  new: ["جديد", "amber"], review: ["قيد المراجعة", "amber"], info_needed: ["مطلوب استكمال", "amber"], accepted: ["مقبول", "mint"], rejected: ["مرفوض", "danger"], cancelled: ["ملغى", "muted"],
};
export const AUDIENCE: Record<string, string> = { internal: "طلاب المدارس", external: "طلاب خارجيون", both: "طلاب المدارس والخارجيون" };
export const MODE: Record<string, string> = { in_person: "حضوري", online: "عن بعد", hybrid: "مدمج" };
export const ATT: Record<string, string> = { present: "حاضر", late: "متأخر", absent: "غائب", excused: "معتذر" };
export const CATEGORY: Record<string, string> = { internal: "داخلي", external: "خارجي" };
export const SOURCE: Record<string, string> = { link: "رابط التسجيل", account: "حساب ركاز", target: "جمهور الفعالية" };
export const FIELD_KIND: Record<Field["kind"], string> = {
  section: "قسم (عنوان)", text: "نص قصير", textarea: "نص طويل", number: "رقم", date: "تاريخ", phone: "جوال", email: "بريد إلكتروني", select: "قائمة اختيار", multi: "اختيار متعدد", checkbox: "مربع موافقة", file: "مرفق",
};
export const ROLE: Record<string, string> = { name: "اسم المشارك", phone: "جوال التواصل", email: "البريد للتواصل", birth_date: "تاريخ الميلاد", guardian_name: "اسم ولي الأمر" };
export const STAFF_CAPS: Record<string, string> = { edit: "إدارة الدورة والنموذج والرابط", apps: "عرض الطلبات ومراجعتها", decide: "القبول والرفض", attend: "تسجيل الحضور" };
export const ACCEPT: Record<string, string> = { pdf: "PDF", image: "صورة", doc: "Word", sheet: "Excel" };
export const LOG: Record<string, string> = {
  create: "إنشاء", edit: "تعديل البيانات", publish: "نشر", open_reg: "فتح التسجيل", close_reg: "إغلاق التسجيل", cancel: "إلغاء", complete: "إكمال", archive: "أرشفة",
  link_enable: "تفعيل الرابط", link_disable: "إيقاف الرابط", link_renew: "تجديد الرابط", staff_set: "تفويض موظف", staff_remove: "سحب تفويض",
  form_publish: "نشر إصدار النموذج", form_copy: "نسخ نموذج", consent: "رد ولي أمر", attend: "تعديل الحضور",
  submit: "استلام الطلب", review: "بدء المراجعة", info: "طلب استكمال", accept: "قبول", reject: "رفض", reconsider: "إعادة نظر", reason: "سبب داخلي",
  notify: "إشعار", withdraw: "سحب المتقدم طلبه", complete_info: "استكمل المتقدم بياناته", file: "إضافة مرفق", file_remove: "حذف مرفق", consent_reset: "تجديد الموافقات بعد تعديل جوهري", form_from_tpl: "تطبيق نموذج طلبات التسجيل", tpl_update: "تحديث نموذج العنصر",
};
export const TPL_KIND: Record<string, [string, string]> = {
  trip: ["نموذج الرحلات المدرسية", "يضبط حقول إنشاء رحلة مدرسية جديدة."],
  general: ["نموذج الفعاليات العامة", "يضبط حقول إنشاء فعالية عامة جديدة."],
  course: ["نموذج الدورات", "يضبط حقول إنشاء دورة جديدة."],
  apply: ["نموذج طلبات التسجيل", "يضبط الحقول التي يعبئها المتقدم عند التسجيل، بما يشمل نموذج التسجيل الخارجي."],
};
export const TPL_SOURCE: Record<string, string> = { group: "نموذج المجموعة", school: "تخصيص المدرسة", default: "النموذج الافتراضي" };
export const TPL_LOG: Record<string, string> = { draft: "حفظ مسودة", publish: "نشر التعديلات", use_school: "تفعيل تخصيص المدرسة", use_group: "العودة لنموذج المجموعة" };
export const SUGGESTED: Field[] = [
  { id: "participant_name", kind: "text", label: "اسم المشارك الرباعي", required: true, role: "name", audience: "all" },
  { id: "birth_date", kind: "date", label: "تاريخ الميلاد", required: true, role: "birth_date", audience: "all" },
  { id: "age", kind: "number", label: "العمر", min: 3, max: 25, audience: "all" },
  { id: "school_name", kind: "text", label: "المدرسة الحالية", audience: "external" },
  { id: "grade", kind: "select", label: "الصف", options: ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"], audience: "all" },
  { id: "guardian_name", kind: "text", label: "اسم ولي الأمر", required: true, role: "guardian_name", audience: "external" },
  { id: "guardian_phone", kind: "phone", label: "جوال ولي الأمر", required: true, role: "phone", audience: "external" },
  { id: "contact_email", kind: "email", label: "البريد الإلكتروني", role: "email", audience: "all" },
  { id: "contact_way", kind: "select", label: "وسيلة التواصل المفضلة", options: ["اتصال", "واتساب", "بريد إلكتروني"], audience: "all" },
  { id: "notes", kind: "textarea", label: "ملاحظات التسجيل", audience: "all" },
  { id: "agree_terms", kind: "checkbox", label: "أقر بالاطلاع على شروط الدورة", required: true, audience: "all" },
];
export const CAL_KIND: Record<string, { label: string; tone: "mint" | "amber" | "blue" | "violet" | "danger" | "muted" }> = {
  trip: { label: "رحلة", tone: "mint" }, general: { label: "فعالية", tone: "amber" }, course: { label: "دورة", tone: "blue" },
  task: { label: "تكليف", tone: "amber" }, decision: { label: "قرار", tone: "danger" }, duty: { label: "مناوبة", tone: "mint" }, meeting: { label: "اجتماع", tone: "violet" },
};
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
  if (f.kind === "checkbox") return v === true ? "نعم" : "لا";
  if (f.kind === "file") return Array.isArray(v) && v.length ? `${v.length} ملف` : "—";
  if (Array.isArray(v)) return v.join("، ");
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
export const EVT_TAB_LABELS: Record<EvtTab, string> = { summary: "تقويم الأنشطة", trip: "الرحلات المدرسية", general: "الفعاليات العامة", course: "الدورات", apps: "طلبات المشاركة", forms: "إعدادات النماذج", reports: "التقارير", family: "فعاليات أبنائي" };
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
export const GV_STATUS: Record<string, [string, "muted" | "amber" | "mint" | "danger"]> = {
  pending: ["بانتظار التأكيد", "amber"], proposed: ["مقترح تعديل", "amber"], confirmed: ["مؤكدة", "mint"], rejected: ["مرفوضة", "danger"],
  cancelled: ["ملغاة", "danger"], arrived: ["حضر", "mint"], no_show: ["لم يحضر", "danger"], completed: ["مكتملة", "muted"], expired: ["انقضى الموعد", "muted"],
};
export const GV_REASONS: Record<string, string> = { academic: "أكاديمي", behavior: "سلوكي", attendance: "الحضور والغياب", health: "صحي", admin: "إداري", other: "أخرى" };
export const GV_SOURCE: Record<string, string> = { school: "استدعاء من المدرسة", guardian: "طلب من ولي الأمر" };
export const GV_EVENT: Record<string, string> = {
  create: "أُنشئت الزيارة", confirm: "تأكيد الموعد", propose: "اقتراح موعد بديل", keep: "رفض التعديل والإبقاء على الموعد المؤكد", decline: "رفض / اعتذار",
  cancel: "إلغاء", arrive: "تسجيل الوصول", no_show: "لم يحضر", depart: "تسجيل المغادرة", note: "ملاحظة داخلية", host: "تغيير المسؤول", expired: "انقضى الموعد دون تأكيد", proposal_expired: "انقضى الموعد المقترح وبقي الموعد المؤكد",
};
export const GV_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
export type GvTab = "calendar" | "mine" | "school" | "reception" | "settings";
export function gvTabs(c: GvCaps, guardian: boolean): [GvTab, string][] {
  return [["calendar", "تقويمي"], ["mine", guardian ? "زياراتي" : "زياراتي ومقابلاتي"],
    ...(c.view ? [["school", "زيارات المدرسة"] as [GvTab, string]] : []), ...(c.reception ? [["reception", "استقبال اليوم"] as [GvTab, string]] : []),
    ...(c.settings ? [["settings", "المواعيد والإغلاق"] as [GvTab, string]] : [])];
}
export function awaitingText(v: Pick<GvVisit, "status" | "awaiting">, mySide: "guardian" | "school" | null) {
  if (!["pending", "proposed"].includes(v.status) || !v.awaiting) return null;
  if (mySide && v.awaiting === mySide) return "بانتظار ردك";
  return v.awaiting === "guardian" ? "بانتظار رد ولي الأمر" : "بانتظار رد المدرسة";
}
/** الشريط: أيام فيها خانة حرة → عدد الخانات (نفس CalendarSlotPicker في الويب). */
export function freeByDay(rows: { day: string; free: boolean }[]) {
  const m = new Map<string, number>();
  for (const r of rows) if (r.free) m.set(r.day, (m.get(r.day) ?? 0) + 1);
  return m;
}

/* ---------------- التعاون ---------------- */
const ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"];
export function standardGrades(stage: string): string[] {
  if (stage.includes("رياض") || stage.includes("طفول")) return ["المستوى الأول (KG1)", "المستوى الثاني (KG2)", "المستوى الثالث (KG3)"];
  if (stage.includes("ابتدائ")) return ORD.map((o) => `${o} الابتدائي`);
  if (stage.includes("متوسط")) return ORD.slice(0, 3).map((o) => `${o} المتوسط`);
  if (stage.includes("ثانو")) return ORD.slice(0, 3).map((o) => `${o} الثانوي`);
  return [];
}
export const CO_ROLE: Record<string, string> = { org_owner: "مالك المجموعة", principal: "مدير المدرسة", vice_principal: "الوكيل", dept_head: "رئيس القسم", supervisor: "المشرف التربوي", student_affairs: "شؤون الطلاب والقبول", teacher: "المعلم", counselor: "المرشد الطلابي", nurse: "التوجيه الصحي", security: "الأمن والاستقبال" };
export const RES_KIND: Record<string, string> = { bulletin: "نشرة إشرافية", guide: "دليل", strategy: "استراتيجية تدريس", assessment_tool: "أداة تقويم", template: "قالب", training: "مادة تدريبية" };
export const RES_INTERNAL_NOTE = "نموذج داخلي — إعداد المؤسسة وليس اعتمادًا رسميًا من الوزارة أو أي جهة.";
/** حذف المادة: كاتبها أو مالك المجموعة (كما في الويب)؛ الخادم يعيد التحقق. */
export const canDeleteMaterial = (author: string, me: string, role: string) => author === me || role === "org_owner";

/* تواريخ (YYYY-MM-DD) مطابقة لـ admin/shared بالويب */
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const weekStartOf = (d: string) => addDays(d, -new Date(d + "T00:00:00Z").getUTCDay());
export const dayName = (d: string) => GV_DAYS[new Date(d + "T00:00:00Z").getUTCDay()]!;

export const TASK_STATUS: Record<string, string> = { new: "جديد", in_progress: "قيد التنفيذ", awaiting_confirmation: "بانتظار التأكيد", done: "منجز", returned: "معاد للاستكمال", cancelled: "ملغى" };
export const EXEC_STATUS: Record<string, string> = { pending: "لم يوثق", done: "نُفذت", not_done: "تعذر التنفيذ" };
export const MEETING_STATUS: Record<string, string> = { draft: "مسودة", scheduled: "مجدول", cancelled: "ملغى", held: "منعقد" };
export const EVT_STATUS_TXT: Record<string, string> = { draft: "مسودة", published: "منشورة", completed: "مكتملة", cancelled: "ملغاة" };
export const calStatusLabel = (kind: string, status: string) =>
  (kind === "duty" ? EXEC_STATUS[status] : kind === "meeting" ? MEETING_STATUS[status] : ["task", "decision"].includes(kind) ? TASK_STATUS[status] : EVT_STATUS_TXT[status]) ?? status;
export const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} ك.ب`;
