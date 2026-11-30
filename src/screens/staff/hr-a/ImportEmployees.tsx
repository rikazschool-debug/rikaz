/**
 * استيراد موظفين من Excel (ويب: components/hr/import.tsx).
 * ملف xlsx/csv ← ورقة وصف العناوين ← ربط الأعمدة ← معاينة لكل صف ← حفظ صفًا صفًا عبر hr_employee_save + hr_employee_profile_save.
 * مع «إنشاء حسابات الدخول» يُنشأ الحساب (دالة الحافة) أو يُربط بحساب موجود بعد التأكيد؛ الخطة لكل صف من hr_login_plan.
 */
import { useTheme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import { Upload } from "../../../lib/icons";
import { TextField } from "../../../components/ui";
import { StaffActions, StaffBtn as Button, StaffRow, useRunner, type StaffTone } from "../../../components/staff/StaffKit";
import { useLoad, errorText } from "../../../hooks/useLoad";
import { shareXlsx } from "../../../lib/exportFile";
import { ROLE_LABELS } from "../../../api/types";
import { CENTRAL, TPL_LABELS, hrCats, hrCreateLogin, hrEmployees, hrOwners, rpc, type HrEmp, type HrMe } from "../../../api/staff-hr-a";
import { CAL_LABEL, HR_FIELDS, TEMPLATE_SECTIONS, cleanValue, fieldForHeader, norm, type Cal, type HrField } from "./importFields";
import { readWorkbook, type Sheet } from "./xlsxRead";
import { FormCard, Hint, PickField, Toggle, ltr } from "./kit";
import { t as tr } from "../../../i18n";

type State = "review" | "new" | "dup" | "fill" | "same" | "conflict" | "bad" | "ok" | "filled" | "fail";
type Plan = { action: "create" | "link" | "link_guardian" | "review"; children?: number; why?: string; user_id?: string; name?: string; roles?: string[]; schools?: string[] | null };
type Login = { role: string; act: "wait" | "create" | "link" | "link_guardian" | "review"; why?: string | undefined; pl?: Plan | undefined };
type Row = { mgr?: string | undefined; mgrAuto?: string | undefined; mgrErr?: string | undefined; mgrFail?: boolean; i: number; p: Record<string, string>; cal: Record<string, Cal | null>; errs: string[]; state: State; match?: string | undefined; gaps: string[]; msg?: string | undefined; schoolName: string; login?: Login | undefined };
type Prof = Record<string, string | null> & { manager_no?: string | null; department?: string | null };
type MgrOpt = { v: string; name: string; role: string; branch: string; no: string; emp?: string | undefined; batch?: number | undefined };

const roleLabel = (r: string) => (r.startsWith("tpl:") ? TPL_LABELS[r.slice(4)] ?? r.slice(4) : (ROLE_LABELS as Record<string, string>)[r] ?? r);
const tnorm = (t: unknown) => String(t ?? "").trim().toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ");
const pkey = (p: Record<string, string>) => `${p["national_id"] ?? ""}|${p["phone"] ?? ""}`;
const MAX_BYTES = 5 * 1024 * 1024;
const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? "'" + v : v);
function importKey(p: Record<string, string>) {
  const s = ["full_name", "school_id", "employee_no", "national_id", "phone", "email"].map((k) => norm(p[k])).join("|");
  let h1 = 0x811c9dc5, h2 = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; }
  return "x" + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}
const LBL: Record<State, string> = { get review() { return tr("wp9.71"); }, get new() { return tr("wp9.72"); }, get fill() { return tr("wp9.73"); }, get dup() { return tr("wp9.74"); }, get same() { return tr("wp9.75"); }, get conflict() { return tr("wp9.45"); }, get bad() { return tr("wp9.76"); }, get ok() { return tr("wp9.77"); }, get filled() { return tr("wp9.78"); }, get fail() { return tr("wp9.79"); } };
const TONE: Record<State, StaffTone> = { review: "amber", new: "blue", fill: "mint", dup: "muted", same: "muted", conflict: "danger", bad: "danger", ok: "mint", filled: "mint", fail: "danger" };
const dateCols = (map: Record<string, number>) => new Set(HR_FIELDS.filter((f) => f.kind === "date" || f.kind === "docdate").map((f) => map[f.key]).filter((k): k is number => k != null));

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  let e: unknown = null;
  for (let t = 0; t < 3; t++) { try { return await rpc<T>(fn, args); } catch (x) { e = x; if (!/fetch|network|Failed/i.test(String((x as Error)?.message ?? x))) break; await new Promise((s) => setTimeout(s, 800 * (t + 1))); } }
  throw e;
}

export function ImportEmployees({ org, m, onClose, onDone, initial }: { org: string; m: HrMe; onClose: () => void; onDone: () => void; /** harness فقط: ملف محمّل مسبقًا */ initial?: { name: string; sheets: Sheet[] } }) {
  const th = useTheme();
  const existingQ = useLoad(() => hrEmployees(org, null, null, null), [org]);
  const existing: HrEmp[] = existingQ.data ?? [];
  const { node: runNode, msg: runMsg, setMsg } = useRunner();
  const [wb, setWb] = useState<{ name: string; sheets: Sheet[] } | null>(null);
  const [sheet, setSheet] = useState(""), [hdr, setHdr] = useState(1);
  const [map, setMap] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<"new" | "fill">("new");
  const [pick, setPick] = useState<Record<number, string>>({});
  const [profs, setProfs] = useState<Record<string, Prof>>({});
  const [busy, setBusy] = useState(false), [res, setRes] = useState<Row[] | null>(null);
  const schools = m.schools.filter((s) => s.create || m.caps.create);
  const sens = m.caps.sensitive;
  const fields = [...TEMPLATE_SECTIONS.flatMap((s) => s.fields), ...HR_FIELDS.filter((f) => !TEMPLATE_SECTIONS.some((s) => s.fields.includes(f)))].filter((f) => f.key !== "iqama_profession" && (!f.sensitive || sens));
  const cats = (useLoad(() => hrCats(org).catch(() => []), [org]).data ?? []).filter((c) => c.is_active);
  const [withLogin, setWithLogin] = useState(sens);
  const [rolePick, setRolePick] = useState<Record<number, string>>({});
  const [linkOk, setLinkOk] = useState<Record<number, boolean>>({});
  const [plan, setPlan] = useState<Record<string, Plan>>({});
  const [allowed, setAllowed] = useState<Record<string, string[]>>({});
  const [mgrPick, setMgrPick] = useState<Record<number, string>>({});
  const [mgrQ, setMgrQ] = useState<Record<number, string>>({});
  const owners = useLoad(() => hrOwners(org).catch(() => []), [org]).data ?? [];
  const titles = useLoad(() => (withLogin ? rpc<{ title: string; norm: string; base: string }[]>("hr_title_role_list", { _org: org }).catch(() => []) : Promise.resolve([])), [org, withLogin]);
  const tmap = useMemo(() => new Map((titles.data ?? []).map((t) => [t.norm, t.base])), [titles.data]);
  const [msg, setLocalMsg] = useState<{ tone: "success" | "error"; t: string } | null>(null);
  const say = (tone: "success" | "error", t: string) => setLocalMsg({ tone, t });

  const template = async () => {
    const secs = TEMPLATE_SECTIONS.map((s) => ({ ...s, fields: s.fields.filter((f) => fields.some((x) => x.key === f.key)) })).filter((s) => s.fields.length);
    const top: string[] = [""], head: string[] = ["#"], hkeys: string[] = [""];
    for (const s of secs) { top.push(s.label, ...s.fields.slice(1).map(() => "")); head.push(...s.fields.map((f) => f.label)); hkeys.push(...s.fields.map((f) => f.key)); }
    const sample = head.map((_h, k) => (k === 0 ? 1 : hkeys[k] === "school" ? schools[0]?.name ?? "" : hkeys[k] === "gender" ? tr("wp9.82") : ""));
    try { await shareXlsx(tr("wp9.83"), [top, head, sample]); } catch (e) { say("error", errorText(e)); }
  };

  const sh = wb?.sheets.find((s) => s.name === sheet);
  const autoMap = (head: string[]) => { const mp: Record<string, number> = {}; head.forEach((h, k) => { const f = fieldForHeader(h); if (f && mp[f] == null && fields.some((x) => x.key === f)) mp[f] = k; }); return mp; };
  const pickSheet = (sheets: Sheet[], name: string) => {
    setSheet(name); setPick({}); setRes(null);
    const a = sheets.find((s) => s.name === name)?.txt ?? [];
    let best = 0, bestN = -1;
    for (let r = 0; r < Math.min(15, a.length); r++) { const c = (a[r] ?? []).filter((h) => fieldForHeader(h)).length; if (c > bestN) { bestN = c; best = r; } }
    setHdr(best + 1); setMap(autoMap((a[best] ?? []).map((h) => String(h).trim())));
  };
  const load = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "text/csv", "text/comma-separated-values", "application/vnd.ms-excel", "*/*"], copyToCacheDirectory: true });
    if (r.canceled || !r.assets?.[0]) return;
    const a = r.assets[0];
    if (!/\.(xlsx|xls|csv)$/i.test(a.name)) return say("error", tr("wp9.84"));
    if ((a.size ?? 0) > MAX_BYTES) return say("error", tr("wp9.85"));
    let sheets: Sheet[];
    try { const buf = new Uint8Array(await (await fetch(a.uri)).arrayBuffer()); sheets = readWorkbook(a.name, buf); } catch (e) { return say("error", e instanceof Error && /xls/.test(e.message) ? e.message : tr("wp9.86")); }
    if (!sheets.length) return say("error", tr("wp9.87"));
    setLocalMsg(null); setWb({ name: a.name, sheets });
    pickSheet(sheets, sheets.find((s) => !/عقود|عقد|contract/i.test(s.name))?.name ?? sheets[0]!.name);
  };
  const head = useMemo(() => (sh?.txt[hdr - 1] ?? []).map((h) => String(h).trim()), [sh, hdr]);
  const data = useMemo(() => {
    if (!sh) return [];
    const dc = dateCols(map);
    const out: { i: number; cells: unknown[] }[] = [];
    for (let r = hdr; r < sh.raw.length; r++) {
      const raw = sh.raw[r] ?? [], txt = sh.txt[r] ?? [];
      if (!raw.some((c) => String(c ?? "").trim() !== "")) continue;
      out.push({ i: r + 1, cells: raw.map((c, k) => (typeof c === "number" ? (dc.has(k) ? c : txt[k] ?? c) : c)) });
    }
    return out;
  }, [sh, hdr, map]);

  const byNo = useMemo(() => new Map(existing.filter((e) => e.employee_no).map((e) => [norm(e.employee_no), e])), [existing]);
  const byId = useMemo(() => new Map(existing.filter((e) => e.sensitive && e.national_id).map((e) => [e.national_id!, e])), [existing]);

  const base = useMemo<Row[]>(() => {
    const fileNos = new Map<string, string>(), fileRow = new Map<string, number>();
    for (const d of data) { const k = map["employee_no"]; if (k != null) { const v = norm(d.cells[k]); if (v) { fileNos.set(v, String(d.cells[map["full_name"] ?? -1] ?? "")); if (!fileRow.has(v)) fileRow.set(v, d.i); } } }
    const seenNo = new Set<string>(), seenId = new Set<string>();
    return data.map(({ i, cells }) => {
      const p: Record<string, string> = {}, cal: Record<string, Cal | null> = {}, errs: string[] = [];
      for (const f of fields) {
        if (map[f.key] == null || ["school", "category"].includes(f.key)) continue;
        const c = cleanValue(f, cells[map[f.key]!]); p[f.key] = c.v; if (c.err) errs.push(c.err); if (f.kind === "docdate") cal[f.key] = c.cal ?? null;
      }
      if (!p["full_name"]) errs.push(tr("wp9.88"));
      const sName = String(cells[map["school"] ?? -1] ?? "").trim();
      const sch = pick[i] ?? (m.owner && /^(ال)?ادار[هة] (ال)?مركزي[هة]/.test(norm(sName)) ? CENTRAL : schools.find((s) => norm(s.name) === norm(sName))?.id);
      if (sch) p["school_id"] = sch; else errs.push(sName ? tr("wp9.89", { p0: sName }) : tr("wp9.90"));
      const cn = norm(cells[map["category"] ?? -1]); if (cn) { const c = cats.find((x) => norm(x.name) === cn); if (!c) errs.push(tr("wp9.91")); else p["category_id"] = c.id; }
      if ((p["display_name"] ?? "").length > 80) errs.push(tr("wp9.92"));
      const no = norm(p["employee_no"]), nid = p["national_id"] ?? "";
      if (no) { if (seenNo.has(no)) errs.push(tr("wp9.93")); seenNo.add(no); }
      if (nid) { if (seenId.has(nid)) errs.push(tr("wp9.94")); seenId.add(nid); }
      const a = no ? byNo.get(no) : undefined, b = nid ? byId.get(nid) : undefined;
      const mno = norm(p["manager_no"]);
      let mgrAuto: string | undefined, mgrErr: string | undefined;
      if (mno) {
        const ex = byNo.get(mno); const inFile = fileNos.get(mno);
        if (mno === no) mgrErr = tr("wp9.95");
        else if (ex) { const ow = owners.find((o) => o.employee_id === ex.id); mgrAuto = ow ? `o:${ow.user_id}` : `e:${ex.id}`; }
        else if (inFile != null) mgrAuto = `b:${fileRow.get(mno)}`;
        else mgrErr = tr("wp9.96");
        if (mgrAuto && p["manager_name"]) {
          const names = ex ? [ex.full_name, ex.display_name ?? ""] : [inFile ?? ""];
          if (!names.some((x) => x && (norm(x).includes(norm(p["manager_name"])) || norm(p["manager_name"]).includes(norm(x))))) mgrErr = tr("wp9.97");
        }
      }
      const rowBase = { i, p, cal, errs, gaps: [] as string[], schoolName: sName, mgrAuto, mgrErr };
      if (a && b && a.id !== b.id) return { ...rowBase, state: "conflict" as const, msg: tr("wp9.98") };
      const match = a ?? b;
      if (a && !b && nid && a.sensitive && a.national_id && a.national_id !== nid) return { ...rowBase, state: "conflict" as const, msg: tr("wp9.99") };
      if (match) return { ...rowBase, match: match.id, state: "dup" as const, msg: a ? tr("wp9.100") : tr("wp9.101"), errs: errs.filter((e) => !e.startsWith(tr("wp9.80"))) };
      p["import_key"] = importKey(p);
      return { ...rowBase, state: errs.length ? "bad" as const : "new" as const };
    });
  }, [data, map, pick, cats, byNo, byId, owners]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!withLogin || mode !== "new") return;
    const need = base.filter((r) => r.state === "new" && !(pkey(r.p) in plan));
    const sch = [...new Set(base.filter((r) => r.state === "new" && r.p["school_id"] && !allowed[r.p["school_id"]]).map((r) => r.p["school_id"]!))];
    let off = false;
    (async () => {
      if (need.length) { try { const got = await rpc<Record<string, Plan>>("hr_login_plan", { _org: org, _rows: [...new Map(need.map((r) => [pkey(r.p), { k: pkey(r.p), nid: r.p["national_id"] ?? "", phone: r.p["phone"] ?? "" }])).values()] }); if (!off) setPlan((x) => ({ ...x, ...got })); } catch (e) { say("error", errorText(e)); } }
      for (const id of sch) { try { const a = id === CENTRAL ? await rpc<string[]>("hr_login_central_roles", { _org: org }) : await rpc<string[]>("hr_login_roles", { _org: org, _school: id }); if (!off) setAllowed((x) => ({ ...x, [id]: a ?? [] })); } catch { /* shown as review */ } }
    })();
    return () => { off = true; };
  }, [withLogin, mode, base]); // eslint-disable-line react-hooks/exhaustive-deps

  const mgrOpts = useMemo<MgrOpt[]>(() => {
    const ownEmp = new Set(owners.map((o) => o.employee_id).filter(Boolean));
    const branch = (e: HrEmp) => (e.assignments ?? []).find((a) => a.is_primary && a.active)?.school ?? (e.assignments ?? [])[0]?.school ?? "";
    return [
      ...owners.map((o) => ({ v: `o:${o.user_id}`, name: o.name, role: tr("wp9.102"), branch: "", no: existing.find((e) => e.id === o.employee_id)?.employee_no ?? "", emp: o.employee_id ?? undefined })),
      ...existing.filter((e) => e.status === "active" && !ownEmp.has(e.id)).map((e) => ({ v: `e:${e.id}`, name: e.full_name, role: e.job_title ?? "", branch: branch(e), no: e.employee_no, emp: e.id })),
      ...base.filter((r) => r.state === "new" || r.state === "bad").map((r) => ({ v: `b:${r.i}`, name: r.p["full_name"] ?? "", role: r.p["job_title"] ?? "", branch: r.p["school_id"] === CENTRAL ? tr("wp9.103") : schools.find((x) => x.id === r.p["school_id"])?.name ?? r.schoolName, no: r.p["employee_no"] ?? "", batch: r.i })),
    ];
  }, [owners, existing, base]); // eslint-disable-line react-hooks/exhaustive-deps
  const optFor = (r: Row) => mgrOpts.filter((o) => o.batch !== r.i && (!r.match || o.emp !== r.match));
  // بحث المسؤول (ويب manager-pick): بالاسم أو الرقم الوظيفي أو المسمى، مع إبقاء الاختيار الحالي ظاهرًا وسقف 60 نتيجة.
  const optShown = (r: Row, cur: string) => {
    const all = optFor(r), q = norm(mgrQ[r.i] ?? "");
    if (!q) return all.length > 60 ? all.filter((o, k) => k < 60 || o.v === cur) : all;
    return all.filter((o) => o.v === cur || norm(o.name).includes(q) || norm(o.no).includes(q) || norm(o.role).includes(q)).slice(0, 60);
  };
  const withMgr = (r: Row): Row => {
    if (r.state !== "new" && r.state !== "bad" && !(r.state === "dup" && mode === "fill")) return r;
    const chosen = mgrPick[r.i];
    const mgr = chosen ?? r.mgrAuto ?? (r.p["manager_no"] ? undefined : "hr");
    let mgrErr = chosen ? undefined : r.mgrErr;
    if (mgr === `b:${r.i}` || (r.match && mgr === `e:${r.match}`)) mgrErr = tr("wp9.95");
    else if (mgr?.startsWith("b:")) { const t = base.find((x) => x.i === +mgr.slice(2)); if (!t || (t.state !== "new" && t.state !== "bad")) mgrErr = tr("wp9.104", { p0: mgr.slice(2) }); else if (t.errs.length) mgrErr = tr("wp9.105", { p0: t.i }); }
    else if (mgr && mgr !== "hr" && !mgrOpts.some((o) => o.v === mgr)) mgrErr = tr("wp9.106");
    const out: Row = { ...r, mgr, mgrErr };
    if (r.state === "bad" && !r.errs.length && !mgrErr) return { ...out, state: "new" };
    if (r.state === "new" && mgrErr) return { ...out, state: "bad" };
    return out;
  };
  const mgrPayload = (v: string | undefined, ids: Map<number, string>): Record<string, string> | null | string => {
    if (!v || v === "hr") return null;
    if (v.startsWith("e:")) return { manager_id: v.slice(2) };
    if (v.startsWith("o:")) return { manager_owner: v.slice(2) };
    const id = ids.get(+v.slice(2)); return id ? { manager_id: id } : tr("wp9.107", { p0: v.slice(2) });
  };

  useEffect(() => {
    if (mode !== "fill") return;
    const ids = [...new Set(base.filter((r) => r.match && !profs[r.match]).map((r) => r.match!))];
    if (!ids.length) return;
    let off = false;
    (async () => { const got: Record<string, Prof> = {}; for (const id of ids) { try { got[id] = await rpc<Prof>("hr_employee_profile_get", { _emp: id }); } catch { got[id] = {}; } } if (!off) setProfs((x) => ({ ...x, ...got })); })();
    return () => { off = true; };
  }, [mode, base]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo<Row[]>(() => base.map((r0) => {
    const r = withMgr(r0);
    if (r.state === "new" && mode === "new" && withLogin) {
      const al = allowed[r.p["school_id"]!], t = tmap.get(tnorm(r.p["job_title"]));
      const pick0 = rolePick[r.i];
      const role = pick0 && al?.includes(pick0) ? pick0 : t && al?.includes(t) ? t : "";
      const pl = plan[pkey(r.p)];
      const lg: Login = !pl || !al ? { role, act: "wait", why: tr("wp9.108") }
        : pl.action === "review" ? { role, act: "review", why: pl.why, pl }
        : pl.action === "link_guardian" && !role ? { role, act: "review", why: tr("wp9.109"), pl }
        : pl.action === "create" && !role ? { role, act: "review", why: r.p["job_title"] ? (t ? tr("wp9.110", { p0: r.p["job_title"] }) : tr("wp9.111", { p0: r.p["job_title"] })) : tr("wp9.112"), pl }
        : { role, act: pl.action, pl };
      return lg.act === "review" ? { ...r, login: lg, state: "review", msg: lg.why } : { ...r, login: lg };
    }
    if (r.state !== "dup" || mode !== "fill") return r;
    if (r.errs.length) return { ...r, state: "bad" };
    const e = existing.find((x) => x.id === r.match)!, pr = profs[r.match!]; if (!pr) return { ...r, msg: tr("wp9.113") };
    const cur = (f: HrField) => f.where === "base" ? (e as unknown as Record<string, unknown>)[f.key] : f.key === "manager_no" ? pr.manager_no : f.key === "department" ? pr.department : pr[f.key];
    const gaps = fields.filter((f) => !["school", "category", "manager_name", "full_name", "employee_no", "display_name"].includes(f.key) && r.p[f.key] && (cur(f) == null || cur(f) === "")).map((f) => f.key);
    return gaps.length ? { ...r, state: "fill", gaps, msg: undefined } : { ...r, state: "same", msg: tr("wp9.114") };
  }), [base, mode, profs, existing, withLogin, allowed, tmap, rolePick, plan, mgrPick]); // eslint-disable-line react-hooks/exhaustive-deps

  const missing = HR_FIELDS.filter((f) => f.required && map[f.key] == null && !(f.key === "school" && Object.keys(pick).length));
  const ready = rows.filter((r) => r.state === "fill" || (r.state === "new" && (!r.login || r.login.act === "create" || ((r.login.act === "link" || r.login.act === "link_guardian") && linkOk[r.i]))));
  const readyIds = new Set(ready.map((r) => r.i));
  const unmappedTitles = withLogin && m.owner ? [...new Map(rows.filter((r) => r.p["job_title"] && !tmap.has(tnorm(r.p["job_title"]))).map((r) => [tnorm(r.p["job_title"]), r.p["job_title"]!])).values()] : [];
  const ownerRoles = allowed[Object.keys(allowed)[0] ?? ""] ?? [];
  const setTitle = async (title: string, b: string) => { try { await rpc("hr_title_role_set", { _org: org, _title: title, _base: b }); titles.reload(); say("success", tr("wp9.115", { p0: title, p1: roleLabel(b) })); } catch (e) { say("error", errorText(e)); } };
  const lock = useRef(false);
  const profPayload = (r: Row, only?: string[]) => {
    const o: Record<string, string> = {};
    for (const f of fields) if ((f.where === "prof" || f.key === "department" || (only && f.where === "base")) && r.p[f.key] && (!only || only.includes(f.key))) { o[f.key] = r.p[f.key]!; if (f.kind === "docdate" && r.cal[f.key]) o[`${f.key}_cal`] = r.cal[f.key]!; }
    return o;
  };
  const run = async () => {
    if (lock.current) return; lock.current = true; setBusy(true);
    const out = new Map<number, Row>(rows.map((r) => [r.i, r]));
    const why = tr("wp9.116", { p0: wb!.name });
    const ids = new Map<number, string>();
    for (const r of rows) {
      if (r.state === "new" && readyIds.has(r.i)) {
        const p: Record<string, string> = { import_key: r.p["import_key"]! };
        for (const f of fields) if ((f.where === "base" || f.key === "department") && r.p[f.key]) p[f.key] = r.p[f.key]!;
        if (r.p["school_id"] === CENTRAL) p["central"] = "true"; else p["school_id"] = r.p["school_id"]!; if (r.p["category_id"]) p["category_id"] = r.p["category_id"];
        let id: string | null = null, dup = false;
        const rsn = tr("wp9.117", { p0: why, p1: r.i });
        if (r.login?.act === "create") {
          try { const x = await hrCreateLogin(org, r.login.role, p, rsn); if (x.conflicts?.length) { out.set(r.i, { ...r, state: "fail", msg: tr("wp9.118") }); continue; } id = x.employeeId ?? null; if (!id) throw new Error(tr("wp9.119")); }
          catch (x) { out.set(r.i, { ...r, state: "fail", msg: tr("wp9.120", { p0: errorText(x) }) }); continue; }
        } else if (r.login?.act === "link") {
          try { id = await call<string>("hr_employee_link_login", { _org: org, _uid: r.login.pl!.user_id, _p: p, _reason: rsn }); }
          catch (x) { out.set(r.i, { ...r, state: "fail", msg: tr("wp9.121", { p0: errorText(x) }) }); continue; }
        } else if (r.login?.act === "link_guardian") {
          try { id = await call<string>("hr_employee_link_guardian", { _org: org, _uid: r.login.pl!.user_id, _base: r.login.role, _p: p, _reason: rsn }); }
          catch (x) { out.set(r.i, { ...r, state: "fail", msg: tr("wp9.122", { p0: errorText(x) }) }); continue; }
        } else {
          try { id = await call<string>("hr_employee_save", { _org: org, _id: null, _p: p, _reason: rsn }); }
          catch (x) { const em = String((x as Error)?.message ?? x); const k = em.match(/IMPORTED:([0-9a-f-]{36})/); if (k) { id = k[1]!; dup = true; } else { out.set(r.i, { ...r, state: "fail", msg: errorText(x) }); continue; } }
        }
        ids.set(r.i, id!);
        try { await call("hr_employee_profile_save", { _org: org, _emp: id, _p: profPayload(r), _mode: "fill", _reason: why }); out.set(r.i, { ...r, state: dup ? "dup" : "ok", msg: dup ? tr("wp9.123") : r.login?.act === "create" ? tr("wp9.124", { p0: roleLabel(r.login.role) }) : r.login?.act === "link" ? tr("wp9.125") : r.login?.act === "link_guardian" ? tr("wp9.126", { p0: roleLabel(r.login.role) }) : undefined }); }
        catch (x) { out.set(r.i, { ...r, state: "fail", msg: tr("wp9.127", { p0: errorText(x) }) }); }
      } else if (r.state === "fill") {
        try { const mp0 = r.gaps.includes("manager_no") ? mgrPayload(r.mgr, ids) : null; await call("hr_employee_profile_save", { _org: org, _emp: r.match, _p: { ...profPayload(r, r.gaps), ...(mp0 && typeof mp0 === "object" ? mp0 : {}) }, _mode: "fill", _reason: tr("wp9.128", { p0: why, p1: r.i }) }); out.set(r.i, { ...r, state: "filled" }); }
        catch (x) { out.set(r.i, { ...r, state: "fail", msg: errorText(x) }); }
      }
    }
    for (const r of rows) {
      const id = ids.get(r.i); if (!id || out.get(r.i)?.state === "fail") continue;
      const mp = mgrPayload(r.mgr, ids); if (mp === null) continue;
      if (typeof mp === "string") { out.set(r.i, { ...out.get(r.i)!, mgrFail: true, msg: tr("wp9.129", { p0: mp }) }); continue; }
      try { await call("hr_employee_profile_save", { _org: org, _emp: id, _p: mp, _mode: "fill", _reason: tr("wp9.130", { p0: why, p1: r.i }) }); }
      catch (x) { out.set(r.i, { ...out.get(r.i)!, mgrFail: true, msg: tr("wp9.131", { p0: errorText(x) }) }); }
    }
    const list = [...out.values()].map((x) => ({ ...x, match: x.match ?? ids.get(x.i) }));
    setRes(list); setBusy(false); lock.current = false; onDone(); existingQ.reload();
    const c = (s: State) => list.filter((x) => x.state === s).length;
    say("success", tr("wp9.132", { p0: c("ok"), p1: c("filled"), p2: c("dup") + c("same"), p3: c("bad") + c("conflict") + c("fail"), p4: c("review") }));
  };
  const fixMgr = async (r: Row) => {
    const ids = new Map(res!.filter((x) => x.match).map((x) => [x.i, x.match!]));
    const v = mgrPick[r.i] ?? r.mgr; const mp = mgrPayload(v, ids);
    if (!r.match || mp === null || typeof mp === "string") return say("error", typeof mp === "string" ? mp : tr("wp9.133"));
    try { await call("hr_employee_profile_save", { _org: org, _emp: r.match, _p: mp, _mode: "fill", _reason: tr("wp9.134", { p0: r.i }) });
      setRes((l) => l!.map((x) => (x.i === r.i ? { ...x, mgr: v, mgrFail: false, msg: tr("wp9.135") } : x))); say("success", tr("wp9.136")); onDone(); }
    catch (x) { say("error", errorText(x)); }
  };
  const report = async () => {
    try { await shareXlsx(tr("wp9.137"), [[tr("wp9.138"), tr("wp9.139"), tr("wp9.140"), tr("wp9.141"), tr("wp9.142"), tr("wp9.143")], ...res!.map((r) => [r.i, safe(r.p["full_name"] ?? ""), safe(r.p["employee_no"] ?? ""), safe(schools.find((s) => s.id === r.p["school_id"])?.name ?? r.schoolName), LBL[r.state], safe([...r.errs, r.msg].filter(Boolean).join(tr("wp9.144")))])]); }
    catch (e) { say("error", errorText(e)); }
  };
  const shown = res ?? rows;
  const unmapped = head.map((h, k) => ({ h, k })).filter(({ h, k }) => h && h !== "#" && !Object.values(map).includes(k));
  const fLabel = (k: string) => HR_FIELDS.find((f) => f.key === k)?.label ?? k;
  const showVal = (r: Row, k: string) => { const f = HR_FIELDS.find((x) => x.key === k)!; const v = r.p[k] ?? ""; return f.kind === "docdate" && r.cal[k] ? `${v} (${CAL_LABEL[r.cal[k]!]})` : f.kind === "gender" ? (v === "male" ? tr("wp9.82") : tr("wp9.145")) : v; };
  const mgrLabel = (o: MgrOpt) => tr("wp9.146", { p0: o.name, p1: o.role ? ` — ${o.role}` : "", p2: o.batch != null ? tr("wp9.1202") : "" });
  useEffect(() => { if (initial) { setWb(initial); pickSheet(initial.sheets, initial.sheets[0]!.name); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [mapPref, setMapOpen] = useState<boolean | null>(null);
  const mapOpen = mapPref ?? Object.keys(map).length < 3;
  const [openRow, setOpenRow] = useState<number | null>(null);
  const [limit, setLimit] = useState(30);
  void runMsg; void setMsg; void runNode;

  return (
    <FormCard title={tr("wp9.147")}>
      {msg ? <Hint tone={msg.tone === "error" ? "danger" : undefined}>{msg.t}</Hint> : null}
      <Hint>{withLogin ? tr("wp9.148") : tr("wp9.149")} {tr("wp9.1096")}</Hint>
      <StaffActions>
        <Button title={tr("wp9.150")} variant="secondary" onPress={template} />
        <Button title={tr("wp9.151")} onPress={load} />
        <Button title={tr("wp9.33")} variant="ghost" onPress={onClose} />
      </StaffActions>
      {wb ? <Hint>{wb.name} — {data.length} {tr("wp9.1097")}</Hint> : <Hint><Upload size={14} color={dk(th, "#6B7F79", "fg")} /> {tr("wp9.1098")}</Hint>}
      {wb && !res ? (
        <>
          <PickField label={tr("wp9.152")} value={sheet} onChange={(v) => pickSheet(wb.sheets, v)} options={wb.sheets.map((s) => ({ value: s.name, label: s.name }))} />
          <TextField label={tr("wp9.153")} value={String(hdr)} keyboardType="number-pad" ltr onChangeText={(t) => { const v = Math.min(30, Math.max(1, parseInt(t.replace(/\D/g, ""), 10) || 1)); setHdr(v); setMap(autoMap((sh?.txt[v - 1] ?? []).map((h) => String(h).trim()))); }} />
          <PickField label={tr("wp9.154")} value={mode} onChange={(v) => setMode(v as "new" | "fill")} options={[{ value: "new", label: tr("wp9.155") }, { value: "fill", label: tr("wp9.156") }]} />
          {mode === "new" ? <Toggle label={tr("wp9.157", { p0: sens ? "" : tr("wp9.1203") })} value={withLogin} disabled={!sens} onChange={setWithLogin} /> : <Hint>{tr("wp9.1099")}</Hint>}
          {unmappedTitles.length > 0 && ownerRoles.length > 0 ? (
            <>
              <Hint tone="danger">{tr("wp9.1100")}</Hint>
              {unmappedTitles.map((t) => <PickField key={t} label={tr("wp9.158", { p0: t })} value="" onChange={(v) => v && setTitle(t, v)} placeholder={tr("wp9.159")} options={ownerRoles.map((b) => ({ value: b, label: roleLabel(b) }))} />)}
            </>
          ) : null}
          <StaffActions><Button title={tr("wp9.160", { p0: Object.keys(map).length, p1: unmapped.length ? tr("wp9.1204", { p0: unmapped.length }) : "" })} variant="secondary" onPress={() => setMapOpen(!mapOpen)} /></StaffActions>
          {mapOpen ? (
            <>
              {TEMPLATE_SECTIONS.map((sec, n) => { const list = fields.filter((f) => f.group === sec.key); return list.length ? (
                <React.Fragment key={sec.key}>
                  <Hint>{n + 1}. {sec.label}</Hint>
                  {list.map((f) => <PickField key={f.key} label={`${f.label}${f.required ? " *" : ""}`} value={map[f.key] != null ? String(map[f.key]) : ""} onChange={(v) => setMap((x) => { const y = { ...x }; if (v === "") delete y[f.key]; else y[f.key] = +v; return y; })} options={[{ value: "", label: tr("wp9.161") }, ...head.map((h, k) => ({ value: String(k), label: h || tr("wp9.162", { p0: k + 1 }) }))]} />)}
                </React.Fragment>) : null; })}
              {unmapped.length > 0 ? <Hint>{tr("wp9.1101")} {unmapped.map((u) => u.h).join(tr("wp9.144"))}</Hint> : null}
            </>
          ) : null}
        </>
      ) : null}
      {wb && missing.length > 0 ? <Hint tone="danger">{tr("wp9.1102")} {missing.map((f) => f.label).join(tr("wp9.144"))}</Hint> : null}
      {wb && missing.filter((f) => f.key !== "school").length === 0 ? (
        <>
          <Hint>{(Object.keys(LBL) as State[]).map((s) => { const c = shown.filter((r) => r.state === s).length; return c ? `${LBL[s]}: ${c}` : null; }).filter(Boolean).join(" · ") || tr("wp9.163")}</Hint>
          {shown.slice(0, limit).map((r) => {
            const sOpts = [{ value: "", label: r.schoolName ? tr("wp9.164", { p0: r.schoolName }) : tr("wp9.165") }, ...schools.map((s) => ({ value: s.id, label: s.name })), ...(m.owner ? [{ value: CENTRAL, label: tr("wp9.166") }] : [])];
            const needSchool = !res && (r.p["school_id"] !== CENTRAL || pick[r.i]) && !schools.some((s) => norm(s.name) === norm(r.schoolName)) && !["dup", "fill", "same"].includes(r.state);
            const canMgr = (!res && ["new", "bad", "review", "fill"].includes(r.state)) || (res && r.mgrFail);
            const mv = res ? mgrPick[r.i] ?? r.mgr : r.mgr;
            return (
              <StaffRow key={r.i} icon={Upload} tone={TONE[r.state]} title={tr("wp9.167", { p0: r.i, p1: r.p["full_name"] || "—" })}
                chips={[{ label: LBL[r.state], tone: TONE[r.state] }]}
                lines={[tr("wp9.168", { p0: r.p["employee_no"] ? ltr(r.p["employee_no"]) : tr("wp9.1205"), p1: r.p["school_id"] === CENTRAL ? tr("wp9.103") : schools.find((s) => s.id === r.p["school_id"])?.name ?? (r.schoolName || "—") }), [...r.errs, r.mgrErr, r.msg].filter(Boolean).join(tr("wp9.144")) || null, ...(withLogin && mode === "new" ? [tr("wp9.169", { p0: r.p["phone"] ? ltr(r.p["phone"]) : "—" })] : [])]}>
                {needSchool ? <PickField label={tr("wp9.141")} value={pick[r.i] ?? ""} onChange={(v) => setPick((x) => ({ ...x, [r.i]: v }))} options={sOpts} /> : null}
                {r.p["school_id"] === CENTRAL ? <Hint>{tr("wp9.1103")}</Hint> : null}
                {canMgr ? (
                  <>
                    {r.p["manager_no"] ? <Hint>{tr("wp9.1104", { p0: ltr(r.p["manager_no"]) })}{r.p["manager_name"] ? ` — ${r.p["manager_name"]}` : ""}</Hint> : null}
                    {optFor(r).length > 8 ? <TextField label={tr("wp9.170")} value={mgrQ[r.i] ?? ""} onChangeText={(v) => setMgrQ((x) => ({ ...x, [r.i]: v }))} placeholder={tr("wp9.171")} /> : null}
                    <PickField label={tr("wp9.172")} value={mv ?? ""} onChange={(v) => setMgrPick((x) => ({ ...x, [r.i]: v }))} placeholder={tr("wp9.133")} options={[{ value: "hr", label: tr("wp9.173") }, ...optShown(r, mv ?? "").map((o) => ({ value: o.v, label: mgrLabel(o) }))]} />
                    {res && r.mgrFail ? <StaffActions><Button title={tr("wp9.174")} variant="secondary" disabled={!mv || mv === "hr" || (mv.startsWith("b:") && !res.some((x) => x.i === +mv.slice(2) && x.match))} onPress={() => fixMgr(r)} /></StaffActions> : null}
                  </>
                ) : <Hint>{tr("wp9.1105")} {mv && mv !== "hr" ? mgrOpts.find((o) => o.v === mv)?.name ?? "—" : r.p["manager_no"] ? ltr(r.p["manager_no"]) : tr("wp9.173")}</Hint>}
                {withLogin && mode === "new" && r.login ? (
                  <>
                    {r.login.act === "link" ? <Hint>{tr("wp9.1106", { p0: (r.login.pl?.roles ?? []).map(roleLabel).join(tr("wp9.144")) })}</Hint>
                      : !res && (r.state === "new" || r.state === "review") ? <PickField label={tr("wp9.175")} value={r.login.role} onChange={(v) => setRolePick((x) => ({ ...x, [r.i]: v }))} placeholder={tr("wp9.176")} options={(allowed[r.p["school_id"] ?? ""] ?? []).map((b) => ({ value: b, label: roleLabel(b) }))} />
                      : r.login.role ? <Hint>{tr("wp9.1107", { p0: roleLabel(r.login.role) })}</Hint> : null}
                    {r.login.act === "create" ? <Hint>{tr("wp9.1108")}</Hint> : null}
                    {r.login.act === "link" ? <Toggle label={tr("wp9.177", { p0: r.login.pl?.name ?? "", p1: (r.login.pl?.schools ?? []).join(tr("wp9.144")) })} value={!!linkOk[r.i]} disabled={!!res} onChange={(v) => setLinkOk((x) => ({ ...x, [r.i]: v }))} /> : null}
                    {r.login.act === "link_guardian" ? <Toggle label={tr("wp9.178", { p0: r.login.pl?.name ?? "", p1: r.login.pl?.children ? tr("wp9.1206", { p0: r.login.pl.children }) : "" })} value={!!linkOk[r.i]} disabled={!!res} onChange={(v) => setLinkOk((x) => ({ ...x, [r.i]: v }))} /> : null}
                    {r.login.act === "review" ? <Hint tone="danger">{tr("wp9.71")}</Hint> : null}
                  </>
                ) : null}
                {r.state === "fill" ? r.gaps.map((k) => <Hint key={k}>{fLabel(k)}: {showVal(r, k)}</Hint>) : null}
                {r.state === "new" && !res ? (
                  <>
                    <StaffActions><Button title={openRow === r.i ? tr("wp9.179") : tr("wp9.180")} variant="ghost" onPress={() => setOpenRow(openRow === r.i ? null : r.i)} /></StaffActions>
                    {openRow === r.i ? fields.filter((f) => r.p[f.key]).map((f) => <Hint key={f.key}>{f.label}: {showVal(r, f.key)}</Hint>) : null}
                  </>
                ) : null}
              </StaffRow>
            );
          })}
          {shown.length > limit ? <StaffActions><Button title={tr("wp9.181", { p0: shown.length - limit })} variant="ghost" onPress={() => setLimit(limit + 30)} /></StaffActions> : null}
          <StaffActions>
            {!res ? <Button title={busy ? tr("wp9.182") : mode === "new" ? tr("wp9.183", { p0: ready.length }) : tr("wp9.184", { p0: ready.length })} disabled={busy || ready.length === 0} onPress={run} /> : <Button title={tr("wp9.185")} variant="secondary" onPress={report} />}
          </StaffActions>
        </>
      ) : null}
    </FormCard>
  );
}
