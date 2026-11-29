/** حالات harness لمجموعة ws/07 (الفعاليات). تُدمج في Preview محليًا: Object.assign(CASE_DATA, EVENTS_DATA) و eventsCase(name, sauth). */
import React from "react";
import { StaffEvents } from "../screens/staff/events/StaffEvents";
import { ItemDetail, ItemForm } from "../screens/staff/events/EventItem";
import { SectionForms } from "../screens/staff/events/EventForms";
import { EventFamily } from "../screens/staff/events/EventFamily";
import { StaffFamilyVisits } from "../screens/staff/family-visits/StaffFamilyVisits";
import { StaffCollaboration } from "../screens/staff/collaboration/StaffCollaboration";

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

export const EVENTS_DATA: Record<string, { NOW?: number | null; MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {
  "e-main": { MOCKS: { evt_caps: CAPS, evt_list: LIST, evt_calendar: CAL, adm_calendar: ADM } },
  "e-view": { MOCKS: { evt_caps: VIEW, evt_list: LIST, evt_calendar: CAL, adm_calendar: ADM } },
  "e-course": { MOCKS: { evt_caps: CAPS, evt_list: LIST.filter((r) => r.kind === "course"), evt_files: [] } },
  "e-course-view": { MOCKS: { evt_caps: VIEW, evt_list: LIST.filter((r) => r.kind === "course") } },
  "e-detail": { MOCKS: { evt_get: ITEM(all), evt_files: [] } },
  "e-detail-view": { MOCKS: { evt_get: ITEM({ view: true }), evt_files: [] } },
  "e-form": { MOCKS: { evt_tpl_effective: { version_id: "v1", version: 1, source: "group", body: { fields: [], core: {} }, core_defs: [] } } },
  "e-tpl": { MOCKS: { evt_tpl_overview: TPL } },
  "e-family": { MOCKS: { evt_family: FAM, evt_files: [] } },
  "e-fv": { MOCKS: {} },
  "e-co": { MOCKS: {} },
};

export const eventsCase = (name: string, sauth: (n: React.ReactNode, perms?: Record<string, boolean> | null) => React.ReactElement): React.ReactElement | null => {
  const noop = () => undefined;
  switch (name) {
    case "e-main": case "e-view": return sauth(<StaffEvents onBack={noop} />);
    case "e-course": return sauth(<StaffEvents onBack={noop} initialTab="course" />);
    case "e-course-view": return sauth(<StaffEvents onBack={noop} initialTab="course" />);
    case "e-detail": case "e-detail-view": return sauth(<ItemDetail id="e1" onChanged={noop} onClose={noop} />);
    case "e-form": return sauth(<ItemForm kind="course" school="1" onDone={noop} onClose={noop} />);
    case "e-tpl": return sauth(<SectionForms org="o" />);
    case "e-family": return sauth(<EventFamily />);
    case "e-fv": return sauth(<StaffFamilyVisits onBack={noop} />);
    case "e-co": return sauth(<StaffCollaboration onBack={noop} />);
    default: return null;
  }
};
