import React from "react";
import { ScrollView } from "react-native";
import { StaffAdmissions, PREVIEW_PARTS as AP } from "../screens/staff/admissions/StaffAdmissions";
import { AdmissionsSettings } from "../screens/staff/admissions/AdmissionsSettings";
import { AdmissionsDetail } from "../screens/staff/admissions/AdmissionsDetail";
import { StaffOrgDocs, PREVIEW_PARTS as OP } from "../screens/staff/admissions/StaffOrgDocs";
import { StaffSchoolMap, PREVIEW_PARTS as MP } from "../screens/staff/admissions/StaffSchoolMap";

const noop = () => {};
const S = [{ id: "1", name: "مدرسة الاختبار" }];
const fullCaps = { view: S, view_branch: [], create: S, edit: S, contact: S, assign: S, transfer: S, decide: S, export: S, link: S, students: S, settings: S };
const viewCaps = { view: S, view_branch: [], create: [], edit: [], contact: [], assign: [], transfer: [], decide: [], export: [], link: [], students: [], settings: [] };
const row = (i: number, st: string, name: string) => ({ id: `a${i}`, ref: `ADM-26-00${i}`, status: st, student_name: name, guardian_name: "خالد المطيري", guardian_phone: "0551234567", school_name: "مدرسة الاختبار", stage: "الابتدائية", assignee_name: i % 2 ? "سارة العتيبي" : null, next_follow: "2026-11-30", overdue: i === 2, student_id: null });
const list = { total: 3, rows: [row(1, "new", "فهد عبدالله الزهراني"), row(2, "following", "ريان سعد القحطاني"), row(3, "accepted", "لين محمد الدوسري")] };
const summary = { new: 4, unassigned: 2, mine: 1, following: 3, incomplete: 1, evaluating: 2, waitlist: 1, accepted: 6, rejected: 1, due: 2, overdue: 1, linked: 3, pending_branch: 0, by_branch: [{ name: "مدرسة الاختبار", n: 18 }], by_stage: [{ name: "الابتدائية", n: 12 }, { name: "المتوسطة", n: 6 }], by_source: [{ name: "wordpress", n: 14 }, { name: "manual", n: 4 }], avg_take_h: 3.5, avg_contact_h: 6, avg_decide_d: 9, students: { total: 420, enrolled: 400, capacity: 450, missing_capacity: 0 } };
const app = { ...row(2, "following", "ريان سعد القحطاني"), rev: 3, guardian_phone: "0551234567", email: "g@example.com", raw_school: null, school_id: "1", grade: "الثالث", year_label: "2026-2027", source: "wordpress", submitted_at: "2026-11-25T08:00:00Z", received_at: "2026-11-25T09:00:00Z", assignee: "u1", student_label: null, notes: "يرغب بزيارة المدرسة", missing: "شهادة الميلاد" };
const detail = (caps: Record<string, boolean>) => ({ app, caps, events: [{ id: "e1", action: "receive", created_at: "2026-11-25T09:00:00Z" }], students: [] });
const settings = { org_level: true, settings: { defaults: { "1": "u1" }, school_map: { "المالكي": "1" }, year_label: "2026-2027" }, schools: [{ id: "1", name: "مدرسة الاختبار", editable: true, staff: [{ id: "u1", name: "سارة العتيبي" }, { id: "u2", name: "ماجد الحربي" }] }] };
const sources = [{ id: "s1", name: "موقع المالكي", is_active: true, secret_hint: "••••a41f", last_seen_at: "2026-11-28T10:00:00Z", received: 14, last_error: null }];
const cons = [{ id: "c1", name: "شركة النظافة المتقدمة", service: "نظافة", contact_name: "علي سالم", phone: "0551112233", email: null, school_ids: ["1"], schools: ["مدرسة الاختبار"], starts_on: "2026-01-01", ends_on: "2026-12-31", status: "valid", notes: null, community_partner: false, files: [] }];
const arch = [{ record_type: "docs", archived_at: "2026-10-01T00:00:00Z", can_download: true, id: "d9", school_id: "1", school: "مدرسة الاختبار", kind: "ترخيص", name: "ترخيص قديم", doc_no: "L-9", issuer: "وزارة التعليم", issued_on: "2020-01-01", expires_on: "2024-01-01", status: "expired", file_id: null, file_name: null }];
const D = new Date("2026-11-29T00:00:00Z").toISOString();
const odCaps = (all: boolean) => ({ owner: false, schools: [{ id: "1", name: "مدرسة الاختبار", view: true, create: all, edit: all, download: all }], group: { view: true, create: false, edit: false, download: false } });
const docs = [{ id: "d1", school_id: "1", school: "مدرسة الاختبار", kind: "ترخيص", name: "ترخيص المدرسة", doc_no: "L-1042", issuer: "وزارة التعليم", issued_on: "2025-01-10", expires_on: "2027-01-10", status: "valid", file_id: null, file_name: null }];
const fm = (all: boolean) => ({ owner: false, schools: [{ id: "1", name: "مدرسة الاختبار", view: true, create: all, edit: all }] });
const rooms = [{ id: "r1", building_id: "b1", category: "classroom", name: "الصف 3/أ", code: "A-101", floor: 1, capacity: 28, area: 54, status: "ready", resp_user: null, resp_name: null, resp_roles: [], resp_title: null, resp_phone: null, resp_notes: null, equipment: "سبورة ذكية", notes: null, updated_at: D }, { id: "r2", building_id: "b1", category: "lab", name: "معمل العلوم", code: "A-201", floor: 2, capacity: 24, area: 70, status: "maintenance", resp_user: "u1", resp_name: "أحمد الغامدي", resp_roles: ["teacher"], resp_title: "معلم", resp_phone: null, resp_notes: null, equipment: null, notes: null, updated_at: D }];
const map = { buildings: [{ id: "b1", name: "المبنى الرئيسي", floors: 3, has_basement: false, notes: null, image_file_id: null, image_name: null, image_mime: null, updated_at: D }], rooms };

const ACAD = { stages: [{ id: "st1", name: "الابتدائية" }], grades: [{ id: "g1", name: "الثالث", stage_id: "st1" }], years: [{ name: "2026-2027", is_current: true, start_date: "2026-08-01" }] };
export const ADMISSIONS_CASE_DATA: Record<string, { MOCKS?: Record<string, unknown>; TBL?: Record<string, unknown> }> = {
  "a-ad-sum": { MOCKS: { ad_summary: summary } },
  "a-ad-new": { MOCKS: {}, TBL: { stages: ACAD.stages, grades: ACAD.grades, academic_years: ACAD.years } },
  "a-ad-set": { MOCKS: { ad_settings_get: settings, ad_source_list: sources } },
  "a-ad-det-view": { MOCKS: { ad_get: detail({ view: true }) } },
  "a-od-con": { MOCKS: { od_caps: odCaps(true), od_list: cons } },
  "a-od-arch": { MOCKS: { od_caps: odCaps(true), od_archive_list: arch } },
  "a-od-form": { MOCKS: { od_caps: odCaps(true) } },
  "a-od-conform": { MOCKS: { od_caps: odCaps(true) } },
  "a-map-bform": { MOCKS: {} },
  "a-map-rform": { MOCKS: {} },
  "a-map-room": { MOCKS: {} },
  "a-ad": { MOCKS: { ad_me: { enabled: true, org_level: false, caps: fullCaps }, ad_list: list, ad_summary: summary } },
  "a-ad-view": { MOCKS: { ad_me: { enabled: true, org_level: false, caps: viewCaps }, ad_list: list, ad_summary: summary } },
  "a-ad-det": { MOCKS: { ad_get: detail({ view: true, contact: true, edit: true, assign: true, transfer: true, decide: true, link: true }) } },
  "a-od": { MOCKS: { od_caps: odCaps(true), od_list: docs, od_archive_list: [] } },
  "a-od-view": { MOCKS: { od_caps: odCaps(false), od_list: docs, od_archive_list: [] } },
  "a-map": { MOCKS: { fm_caps: fm(true), fm_get: map } },
  "a-map-view": { MOCKS: { fm_caps: fm(false), fm_get: map } },
};

export function admissionsCase(name: string, wrap: (n: React.ReactNode) => React.ReactNode): React.ReactNode | null {
  if (name === "a-ad" || name === "a-ad-view") return wrap(<StaffAdmissions onBack={noop} />);
  if (name === "a-ad-det" || name === "a-ad-det-view") return wrap(<AdmissionsDetail id="a2" onBack={noop} />);
  if (name === "a-od" || name === "a-od-view") return wrap(<StaffOrgDocs onBack={noop} />);
  if (name === "a-map" || name === "a-map-view") return wrap(<StaffSchoolMap onBack={noop} />);
  const pad = (n: React.ReactNode) => wrap(<ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>{n}</ScrollView>);
  const odc = odCaps(true);
  if (name === "a-ad-sum") return pad(<AP.Summary org="o" me={{ enabled: true, org_level: true, caps: fullCaps } as never} go={noop} />);
  if (name === "a-ad-new") return pad(<AP.NewApp org="o" schools={S} onClose={noop} onDone={noop} />);
  if (name === "a-ad-set") return pad(<AdmissionsSettings org="o" />);
  if (name === "a-od-con") return pad(<OP.Contractors org="o" caps={odc} />);
  if (name === "a-od-arch") return pad(<OP.ArchivePane org="o" />);
  if (name === "a-od-form") return pad(<OP.DocForm org="o" caps={odc} init={{}} onClose={noop} onSaved={noop} />);
  if (name === "a-od-conform") return pad(<OP.ConForm org="o" caps={odc} init={{}} onClose={noop} onSaved={noop} />);
  if (name === "a-map-bform") return pad(<MP.BuildingSheet org="o" school="1" init={{}} canDelete onClose={noop} onSaved={noop} onDeleted={noop} />);
  if (name === "a-map-rform") return pad(<MP.RoomSheet org="o" school="1" buildings={map.buildings} init={{ building_id: "b1" }} onClose={noop} onSaved={noop} />);
  if (name === "a-map-room") return pad(<MP.RoomView org="o" room={rooms[1] as never} building={map.buildings[0]} canEdit onClose={noop} onEdit={noop} onDeleted={noop} />);
  return null;
}
