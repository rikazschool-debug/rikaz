// Ops workstream (ws/14) API: maintenance (mt_*), support (support_*), calls (mq_*), automation (au_*).
// Mirrors the web RPC contracts exactly (rikazschool-debug/smart-school-management); the server is the authority.
import { supabase } from "./client";

const rpc = async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name as never, args as never);
  if (error) throw error;
  return data as unknown as T;
};

/** صف عام كما في الويب (Row). */
export type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

// ---------------------------------------------------------------- files
/** إنشاء سجل مرفق عبر RPC ثم رفع المحتوى إلى rikaz-files؛ عند فشل الرفع يُستدعى release (نفس منطق Uploader في الويب). */
export async function uploadOpsFile(
  file: { uri: string; name: string; mime: string; size: number },
  create: () => Promise<{ id: string; storage_path: string }>,
  release: (id: string) => Promise<unknown>,
): Promise<"ok" | "failed"> {
  let rec: { id: string; storage_path: string };
  try {
    rec = await create();
  } catch (e) {
    throw e;
  }
  try {
    const buf = await (await fetch(file.uri)).arrayBuffer();
    const up = await supabase.storage.from("rikaz-files").upload(rec.storage_path, buf, { contentType: file.mime || "application/octet-stream" });
    if (up.error) {
      await Promise.resolve(release(rec.id)).catch(() => undefined);
      return "failed";
    }
    return "ok";
  } catch {
    await Promise.resolve(release(rec.id)).catch(() => undefined);
    return "failed";
  }
}

/** رابط موقّع قصير لفتح/تنزيل مرفق من rikaz-files. */
export async function opsFileUrl(path: string, name?: string): Promise<string | null> {
  const { data } = await supabase.storage.from("rikaz-files").createSignedUrl(path, 300, name ? { download: name } : undefined);
  return data?.signedUrl ?? null;
}

// ---------------------------------------------------------------- maintenance (mt_*)
// Web source: smart-school-management/src/components/maintenance/{page,requests,need-panel,shared}.tsx
// Permission model: caps come only from mt_me (perm_allows per branch); UI mirrors them.
export type MtKind = "school" | "bus";
export type MtSchool = { id: string; name: string };
export type MtCaps = Record<MtKind, Record<"request" | "execute" | "follow" | "view" | "fleet", MtSchool[]>>;
export type MtMe = { enabled: boolean; owner?: boolean; caps?: MtCaps; reopen_days?: number };

export const mtMe = (org: string) => rpc<MtMe>("mt_me", { _org: org });
export const mtList = (org: string, f: Record<string, unknown>) => rpc<{ rows: Row[]; total: number }>("mt_list", { _org: org, _f: f });
export const mtCategories = (org: string, kind: MtKind) => rpc<Row[]>("mt_categories_list", { _org: org, _kind: kind });
export const mtBuses = (org: string) => rpc<Row[]>("mt_buses_list", { _org: org });
export const mtCreate = (school: string, kind: MtKind, data: Record<string, unknown>, key: string) => rpc<string>("mt_create", { _school: school, _kind: kind, _data: data, _key: key });
export const mtGet = (id: string) => rpc<Row>("mt_get", { _id: id });
export const mtCandidates = (id: string) => rpc<Row[]>("mt_candidates", { _id: id });
export const mtAction = (id: string, rev: number, action: string, data: Record<string, unknown> = {}) => rpc<Row>("mt_action", { _id: id, _rev: rev, _action: action, _data: data });
export const mtFileRemove = (file: string) => rpc<unknown>("mt_file_remove", { _file: file });
export const mtFileCreate = async (id: string, f: { name: string; mime: string; size: number }) => {
  const rows = await rpc<{ id: string; storage_path: string }[]>("create_mt_file", { _id: id, _name: f.name, _mime: f.mime, _size: f.size });
  return rows[0]!;
};
export const mtNeedInfo = (id: string) => rpc<{
  parts: { description: string; qty: number }[]; can_create: boolean; can_suggest: boolean; est_cost: number | null;
  need: { id: string; ref: string; status: string; estimate: number | null; spent: number | null } | null;
}>("mt_need_info", { _id: id });
export const mtPartsSuggest = (id: string, lines: { description: string; qty: string }[]) => rpc<unknown>("mt_parts_suggest", { _id: id, _lines: lines });
export const mtNeedCreate = (id: string, lines: { description: string; qty: string }[], key: string) => rpc<unknown>("mt_need_create", { _id: id, _d: { lines }, _key: key });
export const mtBusSetStatus = (bus: string, status: string, note: string) => rpc<unknown>("mt_bus_set_status", { _bus: bus, _status: status, _note: note });
export const mtBusLog = (bus: string) => rpc<Row[]>("mt_bus_log", { _bus: bus });
export const mtBusSave = (id: string | null, school: string, data: Record<string, unknown>) => rpc<unknown>("mt_bus_save", { _id: id, _school: school, _data: data });
export const mtBusSetResponsible = (bus: string, user: string | null) => rpc<unknown>("mt_bus_set_responsible", { _bus: bus, _user: user });
/** اختيار الأشخاص (people_pick) — يستخدمه «مسؤول المركبة» في الويب (purpose: resp). */
export const peoplePick = (p: { purpose: string; school: string | null; org: string | null; q?: string | null; limit?: number }) =>
  rpc<Row[]>("people_pick", { _purpose: p.purpose, _school: p.school, _org: p.org, _post: null, _q: p.q ?? null, _role: null, _dept: null, _branch: null, _limit: p.limit ?? 50 });
