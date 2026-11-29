/** حالات harness لمجموعة ws/07 (الفعاليات). تُدمج في Preview محليًا: Object.assign(CASE_DATA, EVENTS_DATA) و eventsCase(name, sauth). */
import React from "react";
import { StaffEvents } from "../screens/staff/events/StaffEvents";
import { ItemDetail, ItemForm } from "../screens/staff/events/EventItem";
import { SectionForms, TplEditor, FieldSheet } from "../screens/staff/events/EventForms";
import { AppDetail } from "../screens/staff/events/EventApps";
import { EventFamily, ApplyForm, FamilyEvent } from "../screens/staff/events/EventFamily";
import { StaffFamilyVisits, ListTab, ReceptionTab, Detail as GvDetailView, CallForm, RequestForm, SettingsTab } from "../screens/staff/family-visits/StaffFamilyVisits";
import { StaffCollaboration, Editor } from "../screens/staff/collaboration/StaffCollaboration";

const all = { view: true, create: true, edit: true, publish: true, export: true, apps: true, link: true, consents: true, attend: true };
const CAPS = { owner: false, delegated: 0, family: false, tpl_view: true, schools: [{ id: "1", name: "مدرسة الاختبار", trip: all, general: all, course: all }] };
const VIEW = { ...CAPS, tpl_view: false, schools: [{ id: "1", name: "مدرسة الاختبار", trip: { view: true }, general: { view: true }, course: { view: true } }] };
const apps = { total: 14, new: 3, review: 2, info_needed: 1, accepted: 6, rejected: 1, cancelled: 1 };
const ROW = (id: string, kind: string, title: string, status: string) => ({ id, rev: 1, kind, title, school_id: "1", school: "مدرسة الاختبار", category: "مهارات", status, reg_open: true, reg_state: "open", audience: "both", capacity: 30, location: "قاعة الأنشطة", mode: "in_person", first_at: "2026-12-03T06:00:00Z", last_at: null, sessions: 2, apps, consents: kind === "trip" ? { approved: 12, declined: 2 } : null, updated_at: "2026-11-28T06:00:00Z" });
const LIST = [ROW("e1", "course", "دورة الذكاء الاصطناعي للطلاب", "published"), ROW("e2", "trip", "رحلة إلى متحف العلوم", "draft"), ROW("e3", "general", "معرض العلوم السنوي", "published")];
const ITEM = (caps: Record<string, boolean>) => ({ ...LIST[0], org_id: "o", description: "دورة تعريفية بأساسيات الذكاء الاصطناعي.", trainer: "أ. ماجد العتيبي", target: { all: true }, reg_opens: "2026-11-25T06:00:00Z", reg_closes: "2026-12-01T06:00:00Z",
  conditions: "إحضار جهاز محمول.", cancel_reason: null, consent_required: false, consent_deadline: null, need_emergency: false, need_medical: false, link_active: true, token: "tok123", published_at: "2026-11-24T06:00:00Z", created_by: "عبدالله الراشد", created_at: "2026-11-20T06:00:00Z",
  caps, form_version: 2, targets: null, session_list: [{ id: "s1", title: "الجلسة الأولى", starts_at: "2026-12-03T06:00:00Z", ends_at: "2026-12-03T08:00:00Z", location: null }], staff: [{ user_id: "u1", name: "نورة العتيبي", caps: ["apps"] }], log: [{ action: "publish", at: "2026-11-24T06:00:00Z", by: "عبدالله الراشد", details: {} }],
  extra: {}, extra_fields: [], core_labels: {}, tpl: { version: 1, latest: 2, source: "group", outdated: true }, apply_tpl: { version: 2, latest: 2, source: "group", outdated: false } });
const CAL = [{ kind: "course", item_id: "e1", title: "دورة الذكاء الاصطناعي", session: "الجلسة الأولى", starts_at: "2026-11-30T06:00:00Z", ends_at: "2026-11-30T08:00:00Z", status: "published", school: "مدرسة الاختبار" }, { kind: "trip", item_id: "e2", title: "رحلة إلى متحف العلوم", session: null, starts_at: "2026-12-03T05:00:00Z", ends_at: null, status: "draft", school: "مدرسة الاختبار" }];
const ADM = [{ kind: "task", id: "t1", title: "إعداد تقرير الأنشطة", day: "2026-11-29", start_time: null, end_time: null, status: "in_progress" }];
const FAM = { guardian: true, children: [{ id: "k1", name: "سارة", school: "مدرسة الاختبار" }], events: [{ id: "e2", kind: "trip", title: "رحلة إلى متحف العلوم", description: "رحلة ميدانية.", status: "published", location: "المتحف", school: "مدرسة الاختبار", student_id: "k1", student: "سارة", cancel_reason: null, conditions: null, consent_required: true, consent_deadline: "2026-12-10T06:00:00Z", need_emergency: true, need_medical: true, sessions: [{ starts_at: "2026-12-12T05:00:00Z", ends_at: null, title: null }], consent: null }],
  courses: [{ id: "e1", title: "دورة الذكاء الاصطناعي", description: "أساسيات.", school: "مدرسة الاختبار", category: "مهارات", location: null, mode: "online", trainer: "أ. ماجد", conditions: null, reg_closes: "2026-12-01T06:00:00Z", capacity: 30, sessions: [{ starts_at: "2026-12-03T06:00:00Z" }] }], apps: [{ id: "a1", ref: "EV-1042", item: "دورة الروبوت", student: "سارة", status: "accepted", message: "تم قبولك", created_at: "2026-11-20T06:00:00Z" }] };
const TPL = { kinds: ["trip", "general", "course", "apply"].map((kind, i) => ({ kind, version: i, published_at: i ? "2026-11-20T06:00:00Z" : null, draft_pending: i === 2, fields: i * 2, custom_schools: 0 })), group_edit: true, group_publish: true, schools: [{ id: "1", name: "مدرسة الاختبار" }] };


const GVC = { view: true, manage: true, settings: true, reception: true, host: true, guardian: false, configured: true };
const GVV = { view: true, manage: false, settings: false, reception: false, host: false, guardian: false, configured: true };
const gv = (id: string, status: string, source: string, extra: Record<string, unknown> = {}) => ({ id, rev: 1, school_id: "1", school: "مدرسة الاختبار", student_id: "k1", student: "سارة أحمد", section: "الثالث / أ", guardian: "أحمد السيد", host_id: "h1", host: "أ. نورة العتيبي", slot_date: "2026-11-30", slot_time: "09:00:00", status, source, arrived_at: null, left_at: null, reason_cat: "academic", details: "مناقشة مستوى الطالبة", awaiting: status === "pending" ? "guardian" : null, guardian_phone: "0551234567", guardian_id_tail: "4821", created_at: "2026-11-27T06:00:00Z", ...extra });
const GVL = [gv("v1", "pending", "school", { day: "2026-11-30", at: "09:00", role: "school" }), gv("v2", "confirmed", "guardian", { slot_date: "2026-12-01", slot_time: "10:30:00", day: "2026-12-01", at: "10:30", role: "school" }), gv("v3", "arrived", "school", { slot_date: "2026-11-29", arrived_at: "2026-11-29T06:10:00Z", day: "2026-11-29", at: "09:00", role: "school" })];
const GVD = (level: string) => ({ ...GVL[0], level, side: "school", reception: true, can_note: level === "full", events: [{ action: "create", at: "2026-11-27T06:00:00Z", by: "عبدالله الراشد", details: {}, internal: false }] });
const SLOTS = ["2026-11-30", "2026-12-01"].flatMap((d) => ["08:00", "08:30", "09:00", "09:30"].map((t, i) => ({ day: d, at: `${d}T${t}:00`, free: i !== 2 })));
const MATS = [{ id: "m1", title: "ورقة عمل: الكسور العشرية", description: "ورقة تدريب للصف الخامس مع الإجابات.", category: "activities", author: "u9", author_name: "ريم القحطاني", author_role: "teacher", author_branch: "مدرسة الاختبار", created_at: "2026-11-25T06:00:00Z", stage_name: "الابتدائية", grade_name: "الخامس", co_reactions: [{ user_id: "u2", emoji: "👍" }, { user_id: "u3", emoji: "❤️" }] }, { id: "m2", title: "خطة درس تفاعلي في العلوم", description: null, category: "activities", author: "u8", author_name: "فيصل الحربي", author_role: "teacher", author_branch: "فرع الشمال", created_at: "2026-11-20T06:00:00Z", stage_name: null, grade_name: null, co_reactions: [] }];

const FLD = [{ id: "f1", kind: "text", label: "اسم الطالب", required: true, role: "name", audience: "all" }, { id: "f2", kind: "phone", label: "رقم الجوال", required: true, role: "phone", audience: "all" }, { id: "f3", kind: "select", label: "المستوى", required: false, options: ["مبتدئ", "متوسط"], audience: "external" }, { id: "f4", kind: "file", label: "صورة الهوية", required: false, accept: ["image", "pdf"], max_mb: 5, max_files: 1, audience: "all" }];
const APPS = { total: 2, rows: [{ id: "a1", rev: 1, ref: "R-1042", item_id: "e1", item: "دورة الذكاء الاصطناعي للطلاب", school: "مدرسة الاختبار", category: "internal", source: "student", name: "سارة خالد", phone: "0501234567", status: "new", created_at: "2026-11-27T06:00:00Z", form_version: 2 }, { id: "a2", rev: 1, ref: "R-1043", item_id: "e1", item: "دورة الذكاء الاصطناعي للطلاب", school: "مدرسة الاختبار", category: "external", source: "link", name: "ليلى العمري", phone: "0559876543", status: "info_needed", created_at: "2026-11-28T06:00:00Z", form_version: 2 }] };
const APPF = (decide: boolean) => ({ id: "a1", rev: 1, ref: "R-1042", status: "review", category: "internal", source: "student", form_version: 2, current_version: 2, fields: FLD, answers: { f1: "سارة خالد", f2: "0501234567", f3: "مبتدئ" }, name: "سارة خالد", phone: "0501234567", email: null, birth_date: null, guardian_name: "خالد العمري", student: "سارة خالد / الخامس أ", reason_internal: null, applicant_message: null, created_at: "2026-11-27T06:00:00Z", decided_by: null, decided_at: null, item: { id: "e1", title: "دورة الذكاء الاصطناعي للطلاب", school: "مدرسة الاختبار", capacity: 30, status: "published", accepted: 12 }, caps: { review: true, decide }, notes: [{ body: "تم التواصل مع ولي الأمر.", by: "نورة العتيبي", at: "2026-11-28T06:00:00Z" }], log: [{ action: "create", at: "2026-11-27T06:00:00Z", by: null, details: {}, internal: false }] });
const ROSTER = { can_mark: true, sessions: [{ id: "s1", seq: 1, title: "الجلسة الأولى", starts_at: "2026-12-03T06:00:00Z" }, { id: "s2", seq: 2, title: null, starts_at: "2026-12-10T06:00:00Z" }], people: [{ app_id: "a1", student_id: "k1", name: "سارة خالد", category: "internal", source: "student", extra: "الخامس أ" }, { app_id: "a3", student_id: null, name: "ليلى العمري", category: "external", source: "link", extra: "0559876543" }], marks: [{ session_id: "s1", app_id: "a1", student_id: "k1", status: "present" }] };
const CONS = [{ student_id: "k1", student: "سارة خالد", section: "الخامس / أ", decision: "approved", at: "2026-11-28T06:00:00Z", by: "خالد العمري", emergency_name: "خالد العمري", emergency_phone: "0501234567", medical_ack: true, medical_note: "حساسية فول سوداني" }, { student_id: "k2", student: "أحمد سالم", section: "الخامس / ب", decision: "declined", at: "2026-11-28T08:00:00Z", by: "سالم أحمد", emergency_name: null, emergency_phone: null, medical_ack: null, medical_note: null }, { student_id: "k3", student: "ريان علي", section: "الخامس / ب", decision: null, at: null, by: null, emergency_name: null, emergency_phone: null, medical_ack: null, medical_note: null }];
const FORMD = { draft: FLD, draft_rev: 3, version: 2, can_edit: true, audience: "both", published: FLD.slice(0, 3), versions: [{ version: 2, at: "2026-11-24T06:00:00Z", by: "عبدالله الراشد", apps: 12 }, { version: 1, at: "2026-11-20T06:00:00Z", by: "عبدالله الراشد", apps: 0 }], library: [{ item_id: "e9", title: "دورة الروبوت", school: "مدرسة الاختبار", version: 1 }] };
const TPLD = { kind: "course", draft: { fields: FLD.slice(0, 3), core: {} }, draft_rev: 2, version: 1, published: { fields: FLD.slice(0, 2), core: {} }, group_published: null, use_custom: false, has_draft: true, core: [{ id: "name", label: "الاسم", why: "مطلوب للتواصل" }], can_edit: true, can_publish: true, effective: { version: 1, source: "group" }, versions: [{ version: 1, at: "2026-11-20T06:00:00Z", by: "عبدالله الراشد", items: 3 }], log: [{ action: "publish", at: "2026-11-20T06:00:00Z", by: "عبدالله الراشد", details: {} }] };
const TRIP = { ...ITEM(all), id: "e2", kind: "trip", title: "رحلة إلى متحف العلوم", status: "published", consent_required: true, consent_deadline: "2026-12-10T06:00:00Z", need_emergency: true, need_medical: true };
const DET = (m: Record<string, unknown> = {}) => ({ MOCKS: { evt_get: ITEM(all), evt_files: [], evt_apps: APPS, evt_app_get: APPF(true), evt_roster: ROSTER, evt_consents: CONS, evt_form_get: FORMD, evt_tpl_get: TPLD, evt_apply_form: { version: 2, fields: FLD }, evt_report: [], ...m } });
const MATS2 = [{ ...MATS[0], id: "m9", title: "مادتي: اختبار قصير", author: "u1", author_name: "أنا", author_role: "teacher" }, MATS[0]];
export const EVENTS_DATA: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {
  "e-d-apps": DET(), "e-d-people": DET(), "e-d-form": DET(), "e-d-set": DET(), "e-d-log": DET(),
  "e-d-cons": DET({ evt_get: TRIP }), "e-app": DET(), "e-app-view": DET({ evt_app_get: APPF(false) }), "e-field": DET(), "e-tpled": DET(),
  "e-consent": { MOCKS: { evt_family: FAM, evt_files: [] } }, "e-apply": DET(),
  "e-fv-act": { MOCKS: { gv_caps: GVC, gv_get: { ...GVD("full"), status: "confirmed", slot_date: "2026-11-30" }, gv_slots: SLOTS } },
  "e-co-comm": { MOCKS: { _co_ok: true } },
  "e-co-sup": { MOCKS: { _co_ok: true, sv5_res_list: [{ id: "r1", kind: "guide", title: "دليل الملاحظة الصفية", summary: "إطار الملاحظة وأدواتها.", domain: "الإشراف", subjects: ["العلوم"], stages: ["الابتدائية"], scope: "group", status: "published", version: 2, files: 1 }] }, TBL: { co_files: [] } },
  "e-ed-own": { MOCKS: { _co_ok: true }, TBL: { stages: [{ id: "s1", name: "الابتدائية" }], grades: [{ name: "الخامس", stage_id: "s1" }], co_files: [] } },
  "e-ed-other": { MOCKS: { _co_ok: true }, TBL: { stages: [{ id: "s1", name: "الابتدائية" }], grades: [{ name: "الخامس", stage_id: "s1" }], co_files: [] } },
  "e-co-own": { MOCKS: { _co_ok: true }, TBL: { co_materials: MATS2, co_files: [], stages: [], grades: [] } },
  "e-fv-pend": { MOCKS: { gv_caps: GVC, gv_slots: SLOTS, gv_get: { ...GVD("full"), status: "pending", ...{"awaiting": "school"} } } },
  "e-fv-comp": { MOCKS: { gv_caps: GVC, gv_slots: SLOTS, gv_get: { ...GVD("full"), status: "completed", ...{"arrived_at": "2026-11-29T06:10:00Z", "left_at": "2026-11-29T06:50:00Z"} } } },
  "e-fv-canc": { MOCKS: { gv_caps: GVC, gv_slots: SLOTS, gv_get: { ...GVD("full"), status: "cancelled", ...{"cancel_reason": "اعتذر ولي الأمر"} } } },
  "e-fv-prop": { MOCKS: { gv_caps: GVC, gv_slots: SLOTS, gv_get: { ...GVD("full"), status: "proposed", ...{"conf_date": "2026-11-30", "conf_time": "09:00:00", "slot_date": "2026-12-02", "slot_time": "11:00:00", "awaiting": "school"} } } },
  "e-main": { MOCKS: { evt_caps: CAPS, evt_list: LIST, evt_calendar: CAL, adm_calendar: ADM } },
  "e-view": { MOCKS: { evt_caps: VIEW, evt_list: LIST, evt_calendar: CAL, adm_calendar: ADM } },
  "e-course": { MOCKS: { evt_caps: CAPS, evt_list: LIST.filter((r) => r.kind === "course"), evt_files: [] } },
  "e-course-view": { MOCKS: { evt_caps: VIEW, evt_list: LIST.filter((r) => r.kind === "course") } },
  "e-detail": { MOCKS: { evt_get: ITEM(all), evt_files: [] } },
  "e-detail-view": { MOCKS: { evt_get: ITEM({ view: true }), evt_files: [] } },
  "e-form": { MOCKS: { evt_tpl_effective: { version_id: "v1", version: 1, source: "group", body: { fields: [], core: {} }, core_defs: [] } } },
  "e-tpl": { MOCKS: { evt_tpl_overview: TPL } },
  "e-family": { MOCKS: { evt_family: FAM, evt_files: [] } },
  "e-fv": { MOCKS: { gv_caps: GVC, gv_list: GVL, gv_expire_due: null, gv_get: GVD("full"), gv_slots: SLOTS, gv_settings_get: { configured: true, enabled: true, days: [0, 1, 2, 3, 4], start_time: "08:00", end_time: "13:00", slot_minutes: 30, closures: [{ id: "c1", on_date: "2026-12-10", reason: "إجازة" }] }, gv_students: [{ id: "k1", name: "سارة أحمد", section: "الثالث / أ" }], gv_guardians: [{ id: "g1", name: "أحمد السيد", relationship: "الأب", phone: "0551234567", has_account: true }], gv_my_children: [] } },
  "e-fv-list": { MOCKS: { gv_caps: GVC, gv_list: GVL, gv_expire_due: null, gv_get: GVD("full"), gv_slots: SLOTS, gv_settings_get: { configured: true, enabled: true, days: [0, 1, 2, 3, 4], start_time: "08:00", end_time: "13:00", slot_minutes: 30, closures: [{ id: "c1", on_date: "2026-12-10", reason: "إجازة" }] }, gv_students: [{ id: "k1", name: "سارة أحمد", section: "الثالث / أ" }], gv_guardians: [{ id: "g1", name: "أحمد السيد", relationship: "الأب", phone: "0551234567", has_account: true }], gv_my_children: [{ student_id: "k1", student: "سارة", school_id: "1", school: "مدرسة الاختبار" }] } },
  "e-fv-rec": { MOCKS: { gv_caps: GVC, gv_list: GVL, gv_expire_due: null, gv_get: GVD("full"), gv_slots: SLOTS, gv_settings_get: { configured: true, enabled: true, days: [0, 1, 2, 3, 4], start_time: "08:00", end_time: "13:00", slot_minutes: 30, closures: [{ id: "c1", on_date: "2026-12-10", reason: "إجازة" }] }, gv_students: [{ id: "k1", name: "سارة أحمد", section: "الثالث / أ" }], gv_guardians: [{ id: "g1", name: "أحمد السيد", relationship: "الأب", phone: "0551234567", has_account: true }], gv_my_children: [{ student_id: "k1", student: "سارة", school_id: "1", school: "مدرسة الاختبار" }] } },
  "e-fv-detail": { MOCKS: { gv_caps: GVC, gv_list: GVL, gv_expire_due: null, gv_get: GVD("full"), gv_slots: SLOTS, gv_settings_get: { configured: true, enabled: true, days: [0, 1, 2, 3, 4], start_time: "08:00", end_time: "13:00", slot_minutes: 30, closures: [{ id: "c1", on_date: "2026-12-10", reason: "إجازة" }] }, gv_students: [{ id: "k1", name: "سارة أحمد", section: "الثالث / أ" }], gv_guardians: [{ id: "g1", name: "أحمد السيد", relationship: "الأب", phone: "0551234567", has_account: true }], gv_my_children: [{ student_id: "k1", student: "سارة", school_id: "1", school: "مدرسة الاختبار" }] } },
  "e-fv-call": { MOCKS: { gv_caps: GVC, gv_list: GVL, gv_expire_due: null, gv_get: GVD("full"), gv_slots: SLOTS, gv_settings_get: { configured: true, enabled: true, days: [0, 1, 2, 3, 4], start_time: "08:00", end_time: "13:00", slot_minutes: 30, closures: [{ id: "c1", on_date: "2026-12-10", reason: "إجازة" }] }, gv_students: [{ id: "k1", name: "سارة أحمد", section: "الثالث / أ" }], gv_guardians: [{ id: "g1", name: "أحمد السيد", relationship: "الأب", phone: "0551234567", has_account: true }], gv_my_children: [{ student_id: "k1", student: "سارة", school_id: "1", school: "مدرسة الاختبار" }] } },
  "e-fv-req": { MOCKS: { gv_caps: GVC, gv_list: GVL, gv_expire_due: null, gv_get: GVD("full"), gv_slots: SLOTS, gv_settings_get: { configured: true, enabled: true, days: [0, 1, 2, 3, 4], start_time: "08:00", end_time: "13:00", slot_minutes: 30, closures: [{ id: "c1", on_date: "2026-12-10", reason: "إجازة" }] }, gv_students: [{ id: "k1", name: "سارة أحمد", section: "الثالث / أ" }], gv_guardians: [{ id: "g1", name: "أحمد السيد", relationship: "الأب", phone: "0551234567", has_account: true }], gv_my_children: [{ student_id: "k1", student: "سارة", school_id: "1", school: "مدرسة الاختبار" }] } },
  "e-fv-set": { MOCKS: { gv_caps: GVC, gv_list: GVL, gv_expire_due: null, gv_get: GVD("full"), gv_slots: SLOTS, gv_settings_get: { configured: true, enabled: true, days: [0, 1, 2, 3, 4], start_time: "08:00", end_time: "13:00", slot_minutes: 30, closures: [{ id: "c1", on_date: "2026-12-10", reason: "إجازة" }] }, gv_students: [{ id: "k1", name: "سارة أحمد", section: "الثالث / أ" }], gv_guardians: [{ id: "g1", name: "أحمد السيد", relationship: "الأب", phone: "0551234567", has_account: true }], gv_my_children: [{ student_id: "k1", student: "سارة", school_id: "1", school: "مدرسة الاختبار" }] } },
  "e-fv-view": { MOCKS: { gv_caps: GVV, gv_list: GVL, gv_expire_due: null, gv_get: GVD("family") } },
  "e-co-lib": { MOCKS: { _co_ok: true }, TBL: { co_materials: MATS, co_files: [] } },
  "e-co-edit": { MOCKS: { _co_ok: true }, TBL: { stages: [{ id: "s1", name: "الابتدائية" }], grades: [{ name: "الخامس", stage_id: "s1" }] } },
  "e-co": { MOCKS: { _co_ok: true }, TBL: { co_materials: MATS, co_files: [], stages: [{ id: "s1", name: "الابتدائية" }], grades: [{ name: "الخامس", stage_id: "s1" }] } },
};

export const eventsCase = (name: string, sauth: (n: React.ReactNode, perms?: Record<string, boolean> | null) => React.ReactElement): React.ReactElement | null => {
  const noop = () => undefined;
  switch (name) {
    case "e-d-apps": return sauth(<ItemDetail id="e1" initialTab="apps" onChanged={noop} onClose={noop} />);
    case "e-d-people": return sauth(<ItemDetail id="e1" initialTab="people" onChanged={noop} onClose={noop} />);
    case "e-d-form": return sauth(<ItemDetail id="e1" initialTab="form" onChanged={noop} onClose={noop} />);
    case "e-d-set": return sauth(<ItemDetail id="e1" initialTab="settings" onChanged={noop} onClose={noop} />);
    case "e-d-log": return sauth(<ItemDetail id="e1" initialTab="log" onChanged={noop} onClose={noop} />);
    case "e-d-cons": return sauth(<ItemDetail id="e2" initialTab="consents" onChanged={noop} onClose={noop} />);
    case "e-app": case "e-app-view": return sauth(<AppDetail id="a1" onClose={noop} onChanged={noop} />);
    case "e-field": return sauth(<FieldSheet f={FLD[2] as never} all={FLD as never} onChange={noop} onClose={noop} />);
    case "e-tpled": return sauth(<TplEditor org="o" school={null} kind="course" onClose={noop} />);
    case "e-consent": return sauth(<FamilyEvent e={FAM.events[0] as never} guardian onDone={noop} startOpen />);
    case "e-apply": return sauth(<ApplyForm item="e1" kids={FAM.children} conditions="إحضار جهاز محمول." onDone={noop} />);
    case "e-fv-act": return sauth(<GvDetailView id="v1" onClose={noop} onChanged={noop} />);
    case "e-co-comm": return sauth(<StaffCollaboration onBack={noop} initialTab="community" />);
    case "e-co-sup": return sauth(<StaffCollaboration onBack={noop} initialTab="library" initialCat="supervision" />);
    case "e-ed-own": return sauth(<Editor row={MATS2[0] as never} org="o" school="1" category="activities" me="u1" existing={[]} onClose={noop} onSaved={noop} />);
    case "e-ed-other": return sauth(<Editor row={MATS2[1] as never} org="o" school="1" category="activities" me="u1" existing={[]} onClose={noop} onSaved={noop} />);
    case "e-co-own": return sauth(<StaffCollaboration onBack={noop} initialTab="library" />);
    case "e-fv-pend": return sauth(<GvDetailView id="v1" onClose={noop} onChanged={noop} />);
    case "e-fv-comp": return sauth(<GvDetailView id="v1" onClose={noop} onChanged={noop} />);
    case "e-fv-canc": return sauth(<GvDetailView id="v1" onClose={noop} onChanged={noop} />);
    case "e-fv-prop": return sauth(<GvDetailView id="v1" onClose={noop} onChanged={noop} />);
    case "e-main": case "e-view": return sauth(<StaffEvents onBack={noop} />);
    case "e-course": return sauth(<StaffEvents onBack={noop} initialTab="course" />);
    case "e-course-view": return sauth(<StaffEvents onBack={noop} initialTab="course" />);
    case "e-detail": case "e-detail-view": return sauth(<ItemDetail id="e1" onChanged={noop} onClose={noop} />);
    case "e-form": return sauth(<ItemForm kind="course" school="1" onDone={noop} onClose={noop} />);
    case "e-tpl": return sauth(<SectionForms org="o" />);
    case "e-family": return sauth(<EventFamily />);
    case "e-fv-list": return sauth(<ListTab view="school" school="1" open={noop} guardian={false} />);
    case "e-fv-rec": return sauth(<ReceptionTab school="1" open={noop} />);
    case "e-fv-detail": return sauth(<GvDetailView id="v1" onClose={noop} onChanged={noop} />);
    case "e-fv-call": return sauth(<CallForm school="1" onClose={noop} onDone={noop} />);
    case "e-fv-req": return sauth(<RequestForm onClose={noop} onDone={noop} />);
    case "e-fv-set": return sauth(<SettingsTab school="1" />);
    case "e-co-lib": return sauth(<StaffCollaboration onBack={noop} initialTab="library" />);
    case "e-co-edit": return sauth(<Editor row={null} org="o" school="1" category="activities" me="u1" existing={[]} onClose={noop} onSaved={noop} />);
    case "e-fv": case "e-fv-view": return sauth(<StaffFamilyVisits onBack={noop} />);
    case "e-co": return sauth(<StaffCollaboration onBack={noop} />);
    default: return null;
  }
};
