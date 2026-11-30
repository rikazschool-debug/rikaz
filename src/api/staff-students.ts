import { supabase } from "./client";

import { tr } from "../i18n/tr";
import { lazy } from "../i18n/lazyobj";
/** واجهة بيانات قسم الطلاب وأولياء الأمور والوسوم وطلبات ولي الأمر (الإدارة).
 *  مصدر الويب: students.tsx, guardians.tsx, tags.tsx, family-requests.tsx + crud-page, person-card, bulk-bar, guardian-link-panel, guardian-quick-add, placement-history.
 *  كل استعلام مطابق لاستعلام الويب؛ الخادم (RLS/RPC) هو الحكم. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
export const PAGE = 25;
const NIL = "00000000-0000-0000-0000-000000000000";
const clean = (s: string) => s.replace(/[,()*%\\]/g, " ").trim();
const pgQuote = (v: string) => `"${v.replace(/["\\]/g, "\\$&")}"`;
const ok = async <T>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> => { const { data, error } = await p; if (error) throw error; return data as T; };
const rpc = <T>(fn: string, args: Record<string, unknown>) => ok<T>(db.rpc(fn, args));

export const REL: Record<string, string> = lazy(() => ({ father: tr("wp5b.staff-students.1"), mother: tr("wp5b.staff-students.2"), brother: tr("wp5b.staff-students.3"), sister: tr("wp5b.staff-students.4"), other: tr("wp5b.staff-students.5") }));
export const STUDENT_STATUS = lazy(() => ([{ value: "active", label: tr("wp5b.staff-students.6") }, { value: "transferred", label: tr("wp5b.staff-students.7") }, { value: "graduated", label: tr("wp5b.staff-students.8") }, { value: "withdrawn", label: tr("wp5b.staff-students.9") }]));
/** تجميع عرض فقط للحالة الأكاديمية (student-presence.ts)، وليس حضورا يوميا. */
export const studentPresence = (s: unknown) => (s === "active" ? tr("wp5b.staff-students.10") : typeof s === "string" && ["transferred", "graduated", "withdrawn"].includes(s) ? tr("wp5b.staff-students.11") : "—");
/** جاهزية الدخول (people-import.ts). */
export const studentReadiness = (r: Row) => { const m: string[] = []; if (!r["national_id"]) m.push(tr("wp5b.staff-students.12")); if (!r["csmart_no"]) m.push(tr("wp5b.staff-students.13")); if (r["status"] && r["status"] !== "active") m.push(tr("wp5b.staff-students.14")); return m; };
export const guardianReadiness = (r: Row) => { const m: string[] = []; if (!r["national_id"]) m.push(tr("wp5b.staff-students.12")); if (!r["phone"]) m.push(tr("wp5b.staff-students.15")); return m; };
export const maskTail = (s: string) => (s.length <= 3 ? s : "\u2022".repeat(s.length - 3) + s.slice(-3));
const latin = (p: unknown) => String(p ?? "").replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)));
export function normPhone(p: unknown): string | null {
  let d = latin(p).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (/^9665\d{8}$/.test(d)) return d;
  if (/^05\d{8}$/.test(d)) return "966" + d.slice(1);
  if (/^5\d{8}$/.test(d)) return "966" + d;
  return null;
}
export const localPhone = (p: string | null | undefined) => (p && /^9665\d{8}$/.test(p) ? "0" + p.slice(3) : p ?? "");

// ---------- صلاحيات الاطلاع على الأشخاص
/** staff_view: قراءة السجلات لمن لا يملكها بدوره (usePeopleRead في الويب). */
export const fetchPeopleRead = async (school: string) => (await rpc<boolean>("staff_view", { _school: school })) === true;
export const fetchCanPlace = async (school: string) => !!(await rpc<boolean>("can_place_students", { _school: school }));
export const fetchSchoolOrg = async (school: string) => ((await ok<Row | null>(db.from("schools").select("org_id").eq("id", school).maybeSingle()))?.["org_id"] ?? null) as string | null;

// ---------- الوسوم
export type PersonKind = "teacher" | "employee" | "student" | "guardian";
export const KIND_LABEL: Record<PersonKind, string> = lazy(() => ({ teacher: tr("wp5b.staff-students.16"), employee: tr("wp5b.staff-students.17"), student: tr("wp5b.staff-students.18"), guardian: tr("wp5b.staff-students.19") }));
export const KIND_ONE: Record<PersonKind, string> = lazy(() => ({ teacher: tr("wp5b.staff-students.20"), employee: tr("wp5b.staff-students.21"), student: tr("wp5b.staff-students.22"), guardian: tr("wp5b.staff-students.23") }));
export const TAG_COLORS = lazy(() => ([{ key: "slate", label: tr("wp5b.staff-students.24"), hex: "#64748B" }, { key: "red", label: tr("wp5b.staff-students.25"), hex: "#DC2626" }, { key: "amber", label: tr("wp5b.staff-students.26"), hex: "#D97706" }, { key: "green", label: tr("wp5b.staff-students.27"), hex: "#16A34A" }, { key: "teal", label: tr("wp5b.staff-students.28"), hex: "#0D9488" }, { key: "blue", label: tr("wp5b.staff-students.29"), hex: "#2563EB" }, { key: "violet", label: tr("wp5b.staff-students.30"), hex: "#7C3AED" }, { key: "pink", label: tr("wp5b.staff-students.31"), hex: "#DB2777" }]));
export type Tag = { id: string; name: string; color: string; kinds: PersonKind[]; active: boolean; uses?: number };
export type PpCaps = { view: boolean; bulk: boolean; export: boolean; tags_assign: boolean; accounts: boolean; tags_manage: boolean };
export const fetchPpCaps = (school: string) => rpc<PpCaps>("pp_caps", { _school: school });
export const fetchTags = (org: string) => rpc<Tag[]>("pp_tag_list", { _org: org });
export const saveTag = (org: string, t: { id: string | null; name: string; color: string; kinds: PersonKind[]; active: boolean }) => rpc<unknown>("pp_tag_save", { _org: org, _id: t.id, _name: t.name, _color: t.color, _kinds: t.kinds, _active: t.active });
export const setPersonTag = (kind: PersonKind, id: string, tag: string, on: boolean) => rpc<unknown>("pp_tag_set", { _kind: kind, _id: id, _tag: tag, _on: on });
/** معرّفات السجلات التي تحمل وسما (pp_tag_ids). */
export const fetchTagIds = (school: string, kind: PersonKind, tag: string) => rpc<string[] | null>("pp_tag_ids", { _school: school, _kind: kind, _tag: tag }).then((r) => r ?? []);
export async function fetchRowTags(school: string, kind: PersonKind, tags: Tag[]): Promise<Record<string, Tag[]>> {
  const m: Record<string, Tag[]> = {};
  for (const t of tags) for (const id of await fetchTagIds(school, kind, t.id)) (m[id] ??= []).push(t);
  return m;
}

// ---------- الطلاب
export type StudentFilters = { stage: string[]; grade: string[]; section: string[]; contract: string[] };
export const emptyFilters: StudentFilters = { stage: [], grade: [], section: [], contract: [] };
const STUDENT_SELECT = "*, enrollments(status, sections(name, grades(name))), student_guardians(id)";
/** صفحة طلاب بنفس استعلام crud-page (بحث + فلاتر مرحلة/صف/شعبة/نوع العقد + وسوم). */
export async function fetchStudents(school: string, o: { search: string; f: StudentFilters; tagIds: string[] | null; page: number }): Promise<{ rows: Row[]; count: number }> {
  let sel = STUDENT_SELECT;
  const inner: string[] = [];
  if (o.f.stage.length) inner.push("enrollments", "sections", "grades");
  if (o.f.grade.length) inner.push("enrollments", "sections");
  if (o.f.section.length) inner.push("enrollments");
  for (const inn of new Set(inner)) sel = sel.replace(new RegExp(`\\b${inn}\\(`), `${inn}!inner(`);
  let q = db.from("students").select(sel, { count: "exact" }).eq("school_id", school);
  const multi = (col: string, vals: string[]) => { q = q.in(col, vals); };
  if (o.f.stage.length) { multi("enrollments.sections.grades.stage_id", o.f.stage); q = q.eq("enrollments.status", "active"); }
  if (o.f.grade.length) { multi("enrollments.sections.grade_id", o.f.grade); q = q.eq("enrollments.status", "active"); }
  if (o.f.section.length) { multi("enrollments.section_id", o.f.section); q = q.eq("enrollments.status", "active"); }
  if (o.f.contract.length) {
    const rest = o.f.contract.filter((v) => v !== "__none");
    const col = "contract_type";
    q = o.f.contract.includes("__none") ? q.or([`${col}.is.null`, `${col}.eq.لا يوجد`, ...(rest.length ? [`${col}.in.(${rest.map(pgQuote).join(",")})`] : [])].join(",")) : q.in(col, rest);
  }
  const s = clean(o.search);
  if (s) q = q.or(["full_name", "display_name", "national_id"].map((k) => `${k}.ilike.*${s}*`).join(","));
  if (o.tagIds) q = q.in("id", o.tagIds.length ? o.tagIds : [NIL]);
  const { data, error, count } = await q.order("full_name", { ascending: true }).order("id").range(o.page * PAGE, o.page * PAGE + PAGE - 1);
  if (error) throw error;
  return { rows: (data ?? []) as Row[], count: (count ?? 0) as number };
}
export const fetchStudentTotal = async (school: string) => { const { count } = await db.from("students").select("id", { count: "exact", head: true }).eq("school_id", school); return (count ?? 0) as number; };
export type Opt = { value: string; label: string };
/** خيارات فلتر مرحلة/صف/شعبة (useOptions)، مع الارتباط بالأب. */
export async function fetchOptions(table: "stages" | "grades" | "sections", school: string, parent?: { column: string; values: string[] }): Promise<Opt[]> {
  let q = db.from(table).select("id, name").eq("school_id", school);
  if (parent?.values.length) q = q.in(parent.column, parent.values);
  const data = await ok<Row[]>(q.order(table === "stages" || table === "grades" ? "sort_order" : "name"));
  return data.map((r) => ({ value: r["id"], label: String(r["name"]) }));
}
export async function fetchContractTypes(school: string): Promise<Opt[]> {
  const data = await ok<Row[] | null>(db.from("students").select("contract_type").eq("school_id", school).limit(5000));
  const vals = [...new Set((data ?? []).map((r) => r["contract_type"]).filter((x) => x && x !== "لا يوجد"))].sort() as string[];
  return [{ value: "__none", label: tr("wp5b.staff-students.33") }, ...vals.map((x) => ({ value: x, label: x }))];
}
export type StudentForm = { full_name: string; display_name: string; national_id: string; csmart_no: string; birth_date: string; gender: string; email: string; status: string };
const nul = (v: string) => (v.trim() === "" ? null : v.trim());
export const saveStudent = (id: string, f: StudentForm) => ok<unknown>(db.from("students").update({ full_name: nul(f.full_name), display_name: nul(f.display_name), national_id: nul(f.national_id), csmart_no: nul(f.csmart_no), birth_date: nul(f.birth_date), gender: nul(f.gender), email: nul(f.email), status: nul(f.status) }).eq("id", id));
export const deleteRecord = (table: "students" | "guardians", id: string) => ok<unknown>(db.from(table).delete().eq("id", id));

export type Placement = { id: string; status: string; start_date: string | null; end_date: string | null; created_at: string; sections?: { name?: string; grades?: { name?: string; stages?: { name?: string } } }; academic_years?: { name?: string } };
export const fetchPlacements = (student: string) => ok<Placement[]>(db.from("enrollments").select("id, status, start_date, end_date, created_at, sections(name, grades(name, stages(name))), academic_years(name)").eq("student_id", student).order("created_at", { ascending: false }));
export type SectionOpt = { id: string; name: string; grade: string };
export const fetchSectionOptions = async (school: string): Promise<(SectionOpt & { year: string })[]> => (await ok<Row[]>(db.from("sections").select("id, name, grades(name), academic_years(name)").eq("school_id", school).order("name"))).map((s) => ({ id: s["id"], name: s["name"], grade: s["grades"]?.name ?? "", year: s["academic_years"]?.name ?? "" }));
export const fetchActiveEnrollment = (student: string) => ok<Row | null>(db.from("enrollments").select("section_id, sections(name, grades(name))").eq("student_id", student).eq("status", "active").maybeSingle());
export const placeStudent = (student: string, section: string) => rpc<unknown>("student_place", { _student: student, _section: section });

// ---------- الربط بين الطالب وولي الأمر
export type StudentLink = { id: string; guardian_id: string; relationship: string; can_follow: boolean; can_pickup: boolean; verified?: boolean; guardians?: { full_name?: string; national_id?: string | null; user_id?: string | null; phone?: string | null } };
export const fetchStudentLinks = (student: string) => ok<StudentLink[]>(db.from("student_guardians").select("id, guardian_id, relationship, can_follow, can_pickup, verified, guardians(full_name, national_id, user_id, phone)").eq("student_id", student));
export const searchGuardians = (school: string, term: string) => { const t = clean(term); return ok<Row[]>(db.from("guardians").select("id, full_name, national_id, phone").eq("school_id", school).or(`full_name.ilike.*${t}*,national_id.ilike.${t}*`).order("full_name").limit(15)); };
export const searchStudents = (school: string, term: string) => { const t = clean(term); return ok<Row[]>(db.from("students").select("id, full_name, national_id").eq("school_id", school).or(`full_name.ilike.*${t}*,national_id.ilike.${t}*`).order("full_name").limit(15)); };
export const linkGuardian = (school: string, student: string, guardian: string, relationship: string, follow: boolean, pickup: boolean) => ok<unknown>(db.from("student_guardians").insert({ student_id: student, guardian_id: guardian, school_id: school, relationship, can_follow: follow, can_pickup: pickup }));
export const verifyLink = (id: string) => rpc<unknown>("verify_guardian_link", { _id: id });
export const rejectLink = (id: string) => ok<unknown>(db.from("student_guardians").delete().eq("id", id));
export const quickAddGuardian = (student: string, name: string, phone: string, nid: string, rel: string) => rpc<unknown>("upsert_student_guardian", { _student: student, _name: name, _phone: phone, _national_id: nid, _relationship: rel });

// ---------- أولياء الأمور
export const GUARDIAN_SELECT = "*, student_guardians(id, verified)";
export async function fetchGuardians(school: string, o: { search: string; kids: string; tagIds?: string[] | null; page: number }): Promise<{ rows: Row[]; count: number }> {
  let q = db.from("guardians").select(GUARDIAN_SELECT, { count: "exact" }).eq("school_id", school);
  if (o.kids) {
    const all = await ok<Row[]>(db.from("guardians").select("id, student_guardians(id)").eq("school_id", school).limit(10000));
    const n = Number(o.kids);
    const ids = all.filter((g) => { const c = (g["student_guardians"] as Row[] | null)?.length ?? 0; return n >= 4 ? c >= 4 : c === n; }).map((g) => g["id"] as string);
    q = q.in("id", ids.length ? ids : [NIL]);
  }
  const s = clean(o.search);
  if (s) q = q.or(["full_name", "display_name", "phone", "email", "national_id"].map((k) => `${k}.ilike.*${s}*`).join(","));
  if (o.tagIds) q = q.in("id", o.tagIds.length ? o.tagIds : [NIL]);
  const { data, error, count } = await q.order("full_name", { ascending: true }).order("id").range(o.page * PAGE, o.page * PAGE + PAGE - 1);
  if (error) throw error;
  return { rows: (data ?? []) as Row[], count: (count ?? 0) as number };
}
export const fetchGuardianTotal = async (school: string) => { const { count } = await db.from("guardians").select("id", { count: "exact", head: true }).eq("school_id", school); return (count ?? 0) as number; };
export const MSG_STATE: Record<string, string> = lazy(() => ({ queued: tr("wp5b.staff-students.34"), sending: tr("wp5b.staff-students.34"), waiting_template: tr("wp5b.staff-students.35"), accepted: tr("wp5b.staff-students.36"), failed: tr("wp5b.staff-students.37"), unknown: tr("wp5b.staff-students.38"), skipped: tr("wp5b.staff-students.39") }));
export async function fetchOutbox(school: string): Promise<Record<string, string>> {
  try { const d = await rpc<{ guardian_id: string; status: string }[] | null>("acct_outbox_state", { _school: school }); return Object.fromEntries((d ?? []).map((m) => [m.guardian_id, m.status])); } catch { return {}; }
}
export type GuardianForm = { full_name: string; display_name: string; national_id: string; phone: string; email: string };
export const saveGuardian = async (school: string, id: string | null, f: GuardianForm) => {
  const v = { full_name: nul(f.full_name), display_name: nul(f.display_name), national_id: nul(f.national_id), phone: nul(f.phone), email: nul(f.email) };
  return id ? ok<unknown>(db.from("guardians").update(v).eq("id", id)) : ok<unknown>(db.from("guardians").insert({ ...v, school_id: school }));
};
export const fetchGuardianKids = (g: string) => ok<Row[]>(db.from("student_guardians").select("id, relationship, verified, can_follow, students(full_name, csmart_no)").eq("guardian_id", g));
export const fetchPhoneLog = (g: string) => ok<Row[]>(db.from("guardian_phone_log").select("old_phone, new_phone, created_at").eq("guardian_id", g).order("created_at", { ascending: false }).limit(20));
export const fetchHrCandidates = (school: string, q: string) => rpc<Row[]>("hr_guardian_candidates", { _school: school, _q: q });
export const guardianFromEmployee = (school: string, emp: string) => rpc<{ id: string; state: string }>("hr_guardian_from_employee", { _school: school, _emp: emp });

// ---------- بطاقة الشخص (pp_card)
export type Note = { id: string; body: string; school: string | null; by: string; at: string; edited: boolean; updated_at: string; can_edit: boolean };
export type Ev = { at: string; type: string; title: string; by: string; status: string; link?: string };
export type Card = {
  kind: PersonKind; id: string; full_name: string; display_name: string | null; status: string | null; schools: { id: string; name: string }[]; has_login: boolean;
  account: { school: string; role: string; active: boolean }[] | null; categories: { school: string; title: string | null; category: string | null }[] | null;
  tags: { id: string; name: string; color: string }[]; notes: Note[] | null; events: Ev[];
  caps: { notes_view: boolean; notes_add: boolean; note_schools: { id: string; name: string }[]; tags_assign: boolean };
};
export const fetchCard = (kind: PersonKind, id: string) => rpc<Card>("pp_card", { _kind: kind, _id: id });
export const addNote = (kind: PersonKind, id: string, school: string | null, body: string) => rpc<unknown>("pp_note_add", { _kind: kind, _id: id, _school: school, _body: body });
export const editNote = (note: string, body: string) => rpc<unknown>("pp_note_edit", { _note: note, _body: body });
export const removeNote = (note: string, reason: string) => rpc<unknown>("pp_note_edit", { _note: note, _body: null, _remove: true, _reason: reason });
export const fetchStudy = (id: string) => ok<Row | null>(db.from("enrollments").select("status, start_date, academic_years(name), sections(name, grades(name, stages(name)))").eq("student_id", id).order("status", { ascending: true }).order("start_date", { ascending: false }).limit(1).maybeSingle());
export async function fetchRelations(kind: "guardian" | "student", id: string): Promise<Row[]> {
  const g = kind === "guardian";
  const sel = g ? "id, relationship, can_follow, can_pickup, verified, students(id, full_name, national_id, csmart_no, status, gender, enrollments(status, sections(name, grades(name, stages(name)))))" : "id, relationship, can_follow, can_pickup, verified, guardians(id, full_name, national_id, phone, email, user_id)";
  return ok<Row[]>(db.from("student_guardians").select(sel).eq(g ? "guardian_id" : "student_id", id));
}

// ---------- الإجراءات الجماعية
export type BulkResult = { id: string; status: "ok" | "refused" | "failed"; reason: string | null };
export type BulkOut = { repeat: boolean; ok: number; refused: number; failed: number; results: BulkResult[] };
export type AccessPreview = { records: number; with_login: number; without_login: number; memberships: number; other_schools: number; other_roles: number };
export const accessPreview = (school: string, kind: PersonKind, ids: string[], action: string) => rpc<AccessPreview>("pp_access_preview", { _school: school, _kind: kind, _ids: ids, _action: action });
const uuid = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); });
export const bulkRun = (school: string, kind: PersonKind, ids: string[], action: string, tag: string | null, reason: string | null) => rpc<BulkOut>("pp_bulk", { _key: uuid(), _school: school, _kind: kind, _ids: ids, _action: action, _tag: tag, _reason: reason });
export const BULK_LABEL: Record<string, string> = lazy(() => ({ tag_add: tr("wp5b.staff-students.40"), tag_remove: tr("wp5b.staff-students.41"), account_off: tr("wp5b.staff-students.42"), account_on: tr("wp5b.staff-students.43"), org_login_off: tr("wp5b.staff-students.44"), org_login_on: tr("wp5b.staff-students.45"), login_create: tr("wp5b.staff-students.46"), place: tr("wp5b.staff-students.47") }));
/** bulk-policy.ts. login_create يحتاج دالة خادم في الويب فلا يُعرض هنا. */
export function bulkActions(kind: PersonKind, caps: Pick<PpCaps, "tags_assign" | "accounts" | "bulk">, hasTags: boolean, canPlace: boolean) {
  return [
    ...(caps.tags_assign && hasTags ? ["tag_add", "tag_remove"] : []),
    ...(kind === "student" && canPlace ? ["place"] : []),
    ...(caps.accounts && kind !== "student" ? ["account_off", "account_on", "org_login_off", "org_login_on"] : []),
  ];
}
export async function placeMany(ids: string[], section: string): Promise<BulkResult[]> {
  const out: BulkResult[] = [];
  for (const id of new Set(ids)) { try { await placeStudent(id, section); out.push({ id, status: "ok", reason: tr("wp5b.staff-students.48") }); } catch (e) { out.push({ id, status: "failed", reason: (e as { message?: string })?.message ?? tr("wp5b.staff-students.49") }); } }
  return out;
}
export async function resolveAllStudentIds(school: string, o: { search: string; f: StudentFilters; tagIds: string[] | null }): Promise<{ id: string; name: string }[]> {
  const out: { id: string; name: string }[] = [];
  // الويب يقرأ كل الصفحات بحجم 1000؛ هنا نكرر نفس الاستعلام على نطاق أكبر.
  for (let p = 0; ; p++) {
    let sel = "id, full_name, display_name";
    const inner: string[] = [];
    if (o.f.stage.length) inner.push("enrollments", "sections", "grades");
    if (o.f.grade.length) inner.push("enrollments", "sections");
    if (o.f.section.length) inner.push("enrollments");
    if (inner.length) sel += ", enrollments(status, sections(name, grades(name)))";
    for (const inn of new Set(inner)) sel = sel.replace(new RegExp(`\\b${inn}\\(`), `${inn}!inner(`);
    let q = db.from("students").select(sel).eq("school_id", school);
    if (o.f.stage.length) q = q.in("enrollments.sections.grades.stage_id", o.f.stage).eq("enrollments.status", "active");
    if (o.f.grade.length) q = q.in("enrollments.sections.grade_id", o.f.grade).eq("enrollments.status", "active");
    if (o.f.section.length) q = q.in("enrollments.section_id", o.f.section).eq("enrollments.status", "active");
    if (o.f.contract.length) { const rest = o.f.contract.filter((v) => v !== "__none"); q = o.f.contract.includes("__none") ? q.or([`contract_type.is.null`, `contract_type.eq.لا يوجد`, ...(rest.length ? [`contract_type.in.(${rest.map(pgQuote).join(",")})`] : [])].join(",")) : q.in("contract_type", rest); }
    const s = clean(o.search);
    if (s) q = q.or(["full_name", "display_name", "national_id"].map((k) => `${k}.ilike.*${s}*`).join(","));
    if (o.tagIds) q = q.in("id", o.tagIds.length ? o.tagIds : [NIL]);
    const { data, error } = await q.order("full_name", { ascending: true }).order("id").range(p * 1000, p * 1000 + 999);
    if (error) throw error;
    for (const r of (data ?? []) as Row[]) out.push({ id: r["id"], name: r["display_name"] || r["full_name"] || "" });
    if (((data ?? []) as Row[]).length < 1000) break;
  }
  return out;
}

// ---------- طلبات ولي الأمر (إدارة)
export const FAMILY_REQUEST_KINDS: Record<string, string> = lazy(() => ({ mother_account: tr("wp5b.staff-students.51"), withdrawal: tr("wp5b.staff-students.52"), data_change: tr("wp5b.staff-students.53"), other: tr("wp5b.staff-students.5") }));
export const FAMILY_STATES: Record<string, string> = lazy(() => ({ processing: tr("wp5b.staff-students.54"), accepted: tr("wp5b.staff-students.55"), rejected: tr("wp5b.staff-students.56") }));
export type AdSchool = { id: string; name: string };
export type AdMe = { enabled?: boolean; org_level?: boolean; caps?: { view: AdSchool[]; view_branch: AdSchool[]; decide: AdSchool[]; export: AdSchool[] } };
export const fetchAdMe = (org: string) => rpc<AdMe>("ad_me", { _org: org });
export async function fetchFamilyRequests(org: string, o: { search: string; kind: string; school: string; group: "processing" | "previous"; status: string; page: number }): Promise<{ rows: Row[]; count: number }> {
  const term = o.search.trim(); const sel = "*, students(full_name), schools(name)";
  let q = (term ? db.rpc("family_request_find", { _org: org, _q: term }, { count: "exact" }).select(sel) : db.from("family_requests").select(sel, { count: "exact" })).eq("org_id", org);
  if (o.school) q = q.eq("school_id", o.school);
  if (o.kind) q = q.eq("kind", o.kind);
  q = o.group === "processing" ? q.eq("status", "processing") : q.in("status", ["accepted", "rejected"]);
  if (o.status) q = q.eq("status", o.status);
  const { data, error, count } = await q.order("created_at", { ascending: false }).order("id").range(o.page * PAGE, o.page * PAGE + PAGE - 1);
  if (error) throw error;
  return { rows: (data ?? []) as Row[], count: Number(count) };
}
export const fetchFamilyRequestDetail = (id: string) => rpc<Row>("family_request_detail", { _id: id });
export const decideFamilyRequest = (id: string, status: string, response: string, reason: string | null) => rpc<unknown>("family_request_decide", { _id: id, _status: status, _response: response, _reason: status === "rejected" ? reason : null });

export async function resolveAllGuardianIds(school: string, o: { search: string; kids: string; tagIds?: string[] | null }): Promise<{ id: string; name: string }[]> {
  const out: { id: string; name: string }[] = [];
  let ids: string[] | null = null;
  if (o.kids) {
    const all = await ok<Row[]>(db.from("guardians").select("id, student_guardians(id)").eq("school_id", school).limit(10000));
    const n = Number(o.kids);
    ids = all.filter((g) => { const c = (g["student_guardians"] as Row[] | null)?.length ?? 0; return n >= 4 ? c >= 4 : c === n; }).map((g) => g["id"] as string);
  }
  for (let p = 0; ; p++) {
    let q = db.from("guardians").select("id, full_name, display_name").eq("school_id", school);
    if (ids) q = q.in("id", ids.length ? ids : [NIL]);
    const s = clean(o.search);
    if (s) q = q.or(["full_name", "display_name", "phone", "email", "national_id"].map((k) => `${k}.ilike.*${s}*`).join(","));
    if (o.tagIds) q = q.in("id", o.tagIds.length ? o.tagIds : [NIL]);
    const { data, error } = await q.order("full_name", { ascending: true }).order("id").range(p * 1000, p * 1000 + 999);
    if (error) throw error;
    for (const r of (data ?? []) as Row[]) out.push({ id: r["id"], name: r["display_name"] || r["full_name"] || "" });
    if (((data ?? []) as Row[]).length < 1000) break;
  }
  return out;
}
