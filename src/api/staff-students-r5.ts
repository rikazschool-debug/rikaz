import { supabase } from "./client";

/** مطابقة للويب: guardian-import-dialog.tsx, contract-match.tsx, academic-allocation.tsx. الخادم (RPC/RLS) هو الحكم. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type R5Row = Record<string, any>;
const ok = async <T>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> => { const { data, error } = await p; if (error) throw error; return data as T; };
const cnt = async (p: PromiseLike<{ count: number | null; error: unknown }>) => { const { count, error } = await p; if (error) throw error; return count ?? 0; };

/* ---- استيراد أولياء الأمور ---- */
export type GOutcome = { action: "create" | "link" | "exists" | "conflict" | "error" | "skipped"; reason: string };
export const guardianImportRow = (school: string, row: Record<string, string>, dry: boolean) => ok<GOutcome>(db.rpc("import_guardian_row", { _school: school, _row: row, _dry: dry }));
export const fetchSchoolName = async (school: string) => String((await ok<R5Row>(db.from("schools").select("name").eq("id", school).single()))?.["name"] ?? "");
export async function guardianCounts(school: string) {
  const [guardians, links] = await Promise.all([
    cnt(db.from("guardians").select("id", { count: "exact", head: true }).eq("school_id", school)),
    cnt(db.from("student_guardians").select("id", { count: "exact", head: true }).eq("school_id", school)),
  ]);
  return { guardians, links };
}

/* ---- مطابقة العقود ---- */
export const fetchCtCan = async (school: string) => !!(await ok<unknown>(db.rpc("ct_can", { _school: school })));
export type CtSide = { year: string | null; status: string | null; type: string | null };
export type CtPlan = {
  year: string; empty: boolean; year_mismatch: string[]; no_id_rows: number; active_without_id: number;
  problems: { line: string; nid: string; why: string }[]; unknown: { line: string; nid: string }[];
  matched: { id: string; name: string; nid: string; old: CtSide; new: CtSide; changed: boolean; newer: boolean }[];
  missing: { id: string; name: string; nid: string; old: CtSide; changed: boolean; newer: boolean }[];
};
export type CtRow = { line: string; nid: string; status: string; type: string; year: string };
export const fetchCtSchool = async (school: string) => {
  const [s, y] = await Promise.all([
    ok<R5Row>(db.from("schools").select("name").eq("id", school).single()),
    ok<R5Row[]>(db.from("academic_years").select("id, name, is_current, start_date").eq("school_id", school).order("start_date", { ascending: false })),
  ]);
  return { name: String(s?.["name"] ?? ""), years: (y ?? []) as { id: string; name: string; is_current: boolean }[] };
};
export const ctPreview = (school: string, year: string, rows: CtRow[]) => ok<CtPlan>(db.rpc("ct_preview", { _school: school, _year: year, _rows: rows }));
export const ctApply = (school: string, year: string, rows: CtRow[], hash: string, full: boolean) =>
  ok<{ already?: boolean; matched: number; missing: number }>(db.rpc("ct_apply", { _school: school, _year: year, _rows: rows, _hash: hash, _full_confirmed: full }));

/* ---- تخصيص محددات المؤسسة للفرع + القوائم الموحّدة ---- */
export async function fetchCatalog(org: string): Promise<R5Row[]> {
  const [base, own] = await Promise.all([
    ok<R5Row[]>(db.from("academic_catalog").select("*").order("sort_order")),
    ok<R5Row[]>(db.from("org_academic_catalog").select("*").eq("org_id", org).order("sort_order")),
  ]);
  return [...base, ...own];
}
export async function fetchCatalogSplit(org: string) {
  const [base, own] = await Promise.all([
    ok<R5Row[]>(db.from("academic_catalog").select("*").order("sort_order")),
    ok<R5Row[]>(db.from("org_academic_catalog").select("*").eq("org_id", org).order("sort_order")),
  ]);
  return { base, own };
}
export const fetchAllocParents = async (school: string, kind: string): Promise<R5Row[]> => {
  if (kind !== "grade" && kind !== "term") return [];
  return ok<R5Row[]>(db.from(kind === "grade" ? "stages" : "academic_years").select("id,name").eq("school_id", school).eq("available", true));
};
export const academicAllocate = (school: string, a: { kind: string; name: string; start: string; end: string; parent: string }) =>
  ok<unknown>(db.rpc("academic_allocate", { _school: school, _kind: a.kind, _name: a.name, _start: a.start || null, _end: a.end || null, _parent: a.parent || null }));
export const saveOrgCatalog = (org: string, editing: R5Row | null, kind: string, v: { name: string; stage: string | null }) =>
  ok<unknown>(editing ? db.from("org_academic_catalog").update(v).eq("id", editing["id"]) : db.from("org_academic_catalog").insert({ org_id: org, kind, ...v }));
export const deleteOrgCatalog = (id: string) => ok<unknown>(db.from("org_academic_catalog").delete().eq("id", id));
