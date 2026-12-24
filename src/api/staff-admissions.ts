import { supabase } from "./client";
import "../i18n/dict";
import { translate as t } from "../i18n/core";
import { uploadWithRetry } from "./upload";

/**
 * واجهة بيانات مسار القبول والوثائق والخريطة المدرسية للكادر الإداري.
 * المصدر (ويب): src/components/admissions/*, src/components/org-docs/*, src/components/school-map/*
 * كل استدعاء هو نفس RPC/الجدول الذي يستعمله الويب؛ الخادم هو الحكم النهائي على الصلاحيات.
 */
const rpc = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};
export type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** معرّف عشوائي لمفتاح عدم التكرار (_key) كما يفعل الويب بـ crypto.randomUUID. */
export function uuid(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => { const r = (Math.random() * 16) | 0; return (ch === "x" ? r : (r & 3) | 8).toString(16); });
}

/* ------------------------------------------------------------------ القبول والتسجيل (ad_*) */
export type Sch = { id: string; name: string };
export type AdCaps = Record<"view" | "view_branch" | "create" | "edit" | "contact" | "assign" | "transfer" | "decide" | "export" | "link" | "students" | "settings", Sch[]>;
export type AdMe = { enabled: boolean; owner?: boolean; org_level?: boolean; caps?: AdCaps };
export const fetchAdMe = (org: string) => rpc<AdMe>("ad_me", { _org: org });
export const adSummary = (org: string, school: string | null) => rpc<Row>("ad_summary", { _org: org, _school: school });
export const adList = (org: string, f: Row, limit: number, offset: number) => rpc<{ total: number; rows: Row[] }>("ad_list", { _org: org, _f: f, _limit: limit, _offset: offset });
export const adGet = (id: string) => rpc<Row>("ad_get", { _id: id });
export const adAct = (id: string, rev: unknown, action: string, p: Row) => rpc<Row>("ad_act", { _id: id, _rev: rev, _action: action, _p: p, _key: uuid() });
export const adCreate = (org: string, school: string, d: Row, key: string) => rpc<string>("ad_create", { _org: org, _school: school, _d: d, _key: key });
export const adLinkCandidates = (id: string, q: string) => rpc<Row[]>("ad_link_candidates", { _id: id, _q: q });
export const adSettingsGet = (org: string) => rpc<Row>("ad_settings_get", { _org: org });
export const adSettingsSave = (org: string, defaults: Row, schoolMap: Row | null, year: string | null) => rpc<unknown>("ad_settings_save", { _org: org, _defaults: defaults, _school_map: schoolMap, _stage_map: null, _year: year });
export const adSourceList = (org: string) => rpc<Row[]>("ad_source_list", { _org: org });
export const adSourceCreate = (org: string, name: string) => rpc<{ id: string; secret: string }>("ad_source_create", { _org: org, _name: name });
export const adSourceRotate = (id: string) => rpc<{ id: string; secret: string }>("ad_source_rotate", { _id: id });
export const adSourceSetActive = (id: string, active: boolean) => rpc<unknown>("ad_source_set_active", { _id: id, _active: active });

/** المراحل والصفوف والأعوام المتاحة في الهيكل الأكاديمي للفرع (نفس استعلامات الويب في «طلب جديد»). */
export async function fetchAdAcademic(school: string): Promise<{ stages: Row[]; grades: Row[]; currentYear: string | null }> {
  const [st, gr, yr] = await Promise.all([
    supabase.from("stages" as never).select("id, name" as never).eq("school_id" as never, school as never).eq("available" as never, true as never).order("sort_order" as never),
    supabase.from("grades" as never).select("id, name, stage_id" as never).eq("school_id" as never, school as never).eq("available" as never, true as never).order("sort_order" as never),
    supabase.from("academic_years" as never).select("name, is_current, start_date" as never).eq("school_id" as never, school as never).order("start_date" as never, { ascending: false } as never),
  ]);
  if (st.error) throw st.error; if (gr.error) throw gr.error; if (yr.error) throw yr.error;
  const years = (yr.data ?? []) as unknown as { name: string; is_current: boolean | null }[];
  const cur = years.find((y) => y.is_current) ?? years[0];
  return { stages: (st.data ?? []) as unknown as Row[], grades: (gr.data ?? []) as unknown as Row[], currentYear: cur?.name ?? null };
}

/** تنسيق العام الدراسي: «1448/1449 هـ» أو «2026/2027 م» (نفس lib/academic-year في الويب). */
export function formatAcademicYear(name: string | null | undefined): string {
  const raw = String(name ?? "").trim();
  const nums = raw.match(/\d{4}/g)?.map(Number) ?? [];
  const first = nums[0];
  if (first == null) return raw;
  const hijri = first < 1700;
  const second = nums[1] != null && nums[1] === first + 1 ? nums[1] : first + 1;
  return `${first}/${second} ${hijri ? "هـ" : "م"}`;
}
export function academicYearOptions(current: string | null | undefined, following = 2): string[] {
  const base = formatAcademicYear(current);
  const m = base.match(/^(\d{4})\/\d{4} (هـ|م)$/);
  if (!m) return base ? [base] : [];
  const y = Number(m[1]);
  return Array.from({ length: following + 1 }, (_, i) => `${y + i}/${y + i + 1} ${m[2]}`);
}

/* ------------------------------------------------------------------ الوثائق والعقود (od_*) */
export type OdCaps = { owner: boolean; schools: { id: string; name: string; view: boolean; create: boolean; edit: boolean; download: boolean }[]; group: { view: boolean; create: boolean; edit: boolean; download: boolean } };
export type Doc = { id: string; school_id: string | null; school: string | null; kind: string; name: string; doc_no: string | null; issuer: string | null; issued_on: string | null; expires_on: string | null; status: string; file_id: string | null; file_name: string | null; responsible_user?: string | null; responsible?: string | null };
export type Con = { id: string; name: string; service: string; contact_name: string | null; phone: string | null; email: string | null; school_ids: string[]; schools: string[]; starts_on: string | null; ends_on: string | null; status: string; notes: string | null; community_partner: boolean; files: { id: string; name: string }[] };
type Archived = { archived_at: string; can_download: boolean };
export type ArchiveRecord = Archived & ((Doc & { record_type: "docs" }) | (Con & { record_type: "contractors" }));
export const fetchOdCaps = (org: string) => rpc<OdCaps>("od_caps", { _org: org });
export const odList = <T extends Doc | Con>(org: string, what: "docs" | "contractors", q: string, school: string, status: string) =>
  rpc<T[]>("od_list", { _org: org, _what: what, _q: q || null, _school: school || null, _status: status || null });
export const odArchiveList = (org: string) => rpc<ArchiveRecord[]>("od_archive_list", { _org: org });
export const odArchive = (org: string, what: "docs" | "contractors", id: string) => rpc<unknown>("od_archive", { _org: org, _what: what, _id: id });
export const odSaveDoc = (org: string, p: Row) => rpc<unknown>("od_save_doc", { _org: org, _p: p });
export const odSaveContractor = (org: string, p: Row) => rpc<unknown>("od_save_contractor", { _org: org, _p: p });
export type PickedDoc = { uri: string; name: string; mime: string; size: number };
/** مسودة ملف ثم رفعه إلى التخزين (od_draft_file)، كما في uploadDraft بالويب. */
export async function uploadOdDraft(org: string, school: string | null, f: PickedDoc): Promise<string> {
  const d = await rpc<{ id: string; storage_path: string }[]>("od_draft_file", { _org: org, _school: school, _name: f.name, _mime: f.mime, _size: f.size });
  const rec = d[0]!;
  const buf = await (await fetch(f.uri)).arrayBuffer();
  const up = await uploadWithRetry("rikaz-files", rec.storage_path, buf, { contentType: f.mime });
  if (up.error) throw new Error(t("adm.uploadFailed"));
  return rec.id;
}
/** رابط تنزيل موقّع لملف وثيقة (null إن لم يملك صلاحية التنزيل). */
export async function orgFileUrl(id: string): Promise<string | null> {
  const { data: f } = await supabase.from("files" as never).select("storage_path,name" as never).eq("id" as never, id as never).maybeSingle();
  const row = f as unknown as { storage_path: string; name: string } | null;
  if (!row) return null;
  const { data, error } = await supabase.storage.from("rikaz-files").createSignedUrl(row.storage_path, 60, { download: row.name });
  return error || !data ? null : data.signedUrl;
}

/* ------------------------------------------------------------------ الخريطة المدرسية (fm_*) */
export type RoomCat = "classroom" | "lab" | "workshop" | "hall" | "library" | "office" | "staff" | "clinic" | "prayer" | "sports" | "canteen" | "storage" | "restroom" | "other";
export type Building = { id: string; name: string; floors: number; has_basement: boolean; notes: string | null; image_file_id: string | null; image_name: string | null; image_mime: string | null; updated_at: string };
export type Room = {
  id: string; building_id: string; category: RoomCat; name: string; code: string | null; floor: number; capacity: number | null; area: number | null; status: string;
  resp_user: string | null; resp_name: string | null; resp_roles: string[]; resp_title: string | null; resp_phone: string | null; resp_notes: string | null;
  equipment: string | null; notes: string | null; updated_at: string;
};
export type MapData = { buildings: Building[]; rooms: Room[] };
export type FmCaps = { owner: boolean; schools: { id: string; name: string; view: boolean; create: boolean; edit: boolean }[] };
export type Person = { user_id: string; full_name: string; roles: string[]; school_id: string; school_name: string; job_title?: string | null };
export const fetchFmCaps = (org: string) => rpc<FmCaps>("fm_caps", { _org: org });
export const fmGet = (org: string, school: string) => rpc<MapData>("fm_get", { _org: org, _school: school });
export const fmSaveBuilding = (org: string, p: Row) => rpc<string>("fm_save_building", { _org: org, _p: p });
export const fmSaveRoom = (org: string, p: Row) => rpc<unknown>("fm_save_room", { _org: org, _p: p });
export const fmDelete = (org: string, kind: "building" | "room", id: string) => rpc<unknown>("fm_delete", { _org: org, _kind: kind, _id: id });
/** منسوبو الفرع المخوَّلون كمسؤولين عن الغرف (people_pick بغرض facility_resp). */
export const pickFacilityPeople = (school: string, org: string | null, q: string) =>
  rpc<Person[]>("people_pick", { _purpose: "facility_resp", _school: school, _org: org, _post: null, _q: q || null, _role: null, _dept: null, _branch: null, _limit: 50 });
export const facilityPeopleByIds = (school: string, org: string | null, ids: string[]) =>
  rpc<Person[]>("people_pick", { _purpose: "facility_resp", _school: school, _org: org, _post: null, _ids: ids, _limit: 500 });
