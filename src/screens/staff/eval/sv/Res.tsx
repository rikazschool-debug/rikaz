// الموارد والتقارير + الملف المهني + لوحة المؤشرات. مصدر الويب: src/components/supervision/{res,res-model,pf,pf-model,dash,dash-model}.tsx
// الصلاحيات: كلها من الخادم: sv5_res_* (can_edit/can_publish/can_version/can_retire + sv5_res_scopes)، sv5_pf_* (can_edit/can_review/can_open + sv_me.schools[].teacher)، sv5_dash (نطاق المستخدم).
// فروقات: تصدير الجداول عبر مشاركة النظام (نص) بدل Excel/PDF؛ لا طباعة.
import React, { useState } from "react";
import { Linking, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { BookOpen, Briefcase, FileText, Inbox, Layers } from "../../../../lib/icons";
import { SChips, SSearch, SSection } from "../../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../../components/ui";
import { DateField } from "../../../../components/DateField";
import { SelectField } from "../../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../../components/staff/StaffKit";
import { rpc } from "../../../../api/staff-eval";
import { supabase } from "../../../../api/client";
import { useLoad } from "../../../../hooks/useLoad";
import { ltr, shareTable } from "../kit";
import { opts, Tog } from "./ui";
import { riyadhText, type SvMe } from "./model";
import * as R from "./resmodel";
import * as P from "./pfmodel";
import * as D from "./dashmodel";
import { useT } from "../../../../i18n";
import { useTheme, useThemedStyles, type Theme } from "../../../../theme/ThemeProvider";
import { uploadWithRetry } from "../../../../api/upload";

type Go = (l: P.SvSearch) => void;
const uniq = (xs: string[]) => [...new Set(xs)].filter(Boolean).sort((a, b) => a.localeCompare(b, "ar"));
const mp = (m: Record<string, string>) => Object.entries(m).map(([value, label]) => ({ value, label }));
const dayStr = (d: Date) => new Date(d.getTime() + 3 * 3600e3).toISOString().slice(0, 10);
const ALL = (l: string, xs: string[]) => [{ value: "", label: l }, ...xs.map((x) => ({ value: x, label: x }))];

export function ResourcesTab({ org, me, go, initialView, initialId }: { org: string; me: SvMe; go: Go; initialView?: R.ResView; initialId?: string }) { const tr = useT(); const th = useTheme();
  const [view, setView] = useState<R.ResView>(initialView ?? "library"); const [id, setId] = useState<string | undefined>(initialId);
  const list = useLoad(() => rpc<R.Resource[]>("sv5_res_list", { _org: org }), [org]);
  const scopes = useLoad(() => rpc<{ id: string | null; name: string }[]>("sv5_res_scopes", { _org: org }), [org]);
  const canWrite = (scopes.data ?? []).length > 0; const lead = me.owner || me.schools.some((s) => s.principal);
  const items = [{ key: "library", label: tr("wp4.res.1") }, ...(canWrite || lead ? [{ key: "manage", label: tr("wp4.res.2") }] : []), { key: "portfolio", label: tr("wp4.res.3") }, { key: "dashboard", label: tr("wp4.res.4") }];
  return (
    <>
      <SChips items={items} value={view} onChange={(v) => { setView(v as R.ResView); setId(undefined); }} label={tr("wp4.sup.9")} />
      {view === "portfolio" ? <Portfolio org={org} me={me} go={go} /> : view === "dashboard" ? <Dashboard org={org} go={go} /> : (<>
        <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.res.124", { n1: R.internalNote() })}</AppText>
        {list.error ? <Notice tone="error">{tr("wp4.res.125")}</Notice> : list.loading ? <Notice tone="info">{tr("wp4.evl.122")}</Notice> :
          id ? <ResourceDetailView id={id} onBack={() => { setId(undefined); list.reload(); }} onOpen={setId} /> :
          view === "library" ? <Library list={(list.data ?? []).filter((r) => r.status === "published")} open={setId} /> :
          <Manage org={org} list={(list.data ?? []).filter((r) => r.status === "draft" || r.status === "review")} scopes={scopes.data ?? []} open={setId} reload={list.reload} />}
      </>)}
    </>
  );
}

function ResCards({ rows, open }: { rows: R.Resource[]; open: (id: string) => void }) { const tr = useT();
  return (<>{rows.map((r) => (
    <StaffRow key={r.id} icon={BookOpen} title={r.title} onPress={() => open(r.id)} chips={[{ label: R.RES_KIND[r.kind] ?? r.kind, tone: "blue" as StaffTone }, { label: R.RES_STATUS[r.status] ?? r.status, tone: (r.status === "published" ? "mint" : "muted") as StaffTone }]}
      lines={[r.summary || "—", `${r.domain || tr("wp4.res.5")}${r.subjects.length ? ` · ${r.subjects.join(tr("wp4.sup.41"))}` : ""}${r.stages.length ? ` · ${r.stages.join(tr("wp4.sup.41"))}` : ""} · ${r.scope}`, tr("wp4.res.7", { n1: r.version, n2: r.files ? tr("wp4.res.6", { n1: r.files }) : "" }), ...(r.status === "draft" && r.review_note ? [tr("wp4.sup.232", { n1: r.review_note })] : [])]} />
  ))}</>);
}

function Library({ list, open }: { list: R.Resource[]; open: (id: string) => void }) { const tr = useT();
  const [f, setF] = useState({ kind: "", domain: "", subject: "", stage: "", q: "" });
  const rows = R.filterRes(list, f);
  return (<>
    <SSearch value={f.q} onChange={(q) => setF({ ...f, q })} placeholder={tr("wp4.res.8")} label={tr("wp4.res.9")} />
    <SelectField label={tr("wp4.res.10")} value={f.kind} options={[{ value: "", label: tr("wp4.lo.6") }, ...mp(R.RES_KIND)]} onChange={(v) => setF({ ...f, kind: v })} />
    <SelectField label={tr("wp4.sup.124")} value={f.domain} options={ALL(tr("wp4.res.11"), uniq(list.map((r) => r.domain)))} onChange={(v) => setF({ ...f, domain: v })} />
    <SelectField label={tr("wp4.lo.20")} value={f.subject} options={ALL(tr("wp4.res.12"), uniq(list.flatMap((r) => r.subjects)))} onChange={(v) => setF({ ...f, subject: v })} />
    <SelectField label={tr("wp4.rpt.138")} value={f.stage} options={ALL(tr("wp4.res.13"), uniq(list.flatMap((r) => r.stages)))} onChange={(v) => setF({ ...f, stage: v })} />
    {rows.length ? <ResCards rows={rows} open={open} /> : <Notice tone="info">{list.length ? tr("wp4.res.14") : tr("wp4.res.15")}</Notice>}
  </>);
}

function Manage({ org, list, scopes, open, reload }: { org: string; list: R.Resource[]; scopes: { id: string | null; name: string }[]; open: (id: string) => void; reload: () => void }) { const tr = useT(); const th = useTheme();
  const [creating, setCreating] = useState(false);
  const review = list.filter((r) => r.can_publish); const mine = list.filter((r) => !r.can_publish);
  return (<>
    {scopes.length && !creating ? <StaffActions><Button title={tr("wp4.res.16")} onPress={() => setCreating(true)} /></StaffActions> : null}
    {creating ? <ResForm org={org} scopes={scopes} onDone={(id) => { setCreating(false); reload(); if (id) open(id); }} /> : null}
    <SSection title={tr("wp4.res.17", { n1: review.length })} />
    {review.length ? <ResCards rows={review} open={open} /> : <AppText color={th.s.text2}>{tr("wp4.res.126")}</AppText>}
    <SSection title={tr("wp4.res.18", { n1: mine.length })} />
    {mine.length ? <ResCards rows={mine} open={open} /> : <AppText color={th.s.text2}>{tr("wp4.res.127")}</AppText>}
  </>);
}

function ResForm({ org, scopes, r, onDone }: { org: string; scopes?: { id: string | null; name: string }[]; r?: R.ResourceDetail; onDone: (id?: string) => void }) { const tr = useT(); const th = useTheme();
  const { busy, run, node } = useRunner();
  const [p, setP] = useState(() => ({ school_id: r ? r.school_id ?? "" : (scopes?.[0]?.id ?? ""), kind: r?.kind ?? "bulletin", title: r?.title ?? "", summary: r?.summary ?? "", body: r?.body ?? "", domain: r?.domain ?? "",
    subjects: r?.subjects.join(tr("wp4.sup.41")) ?? "", stages: r?.stages.join(tr("wp4.sup.41")) ?? "", keywords: r?.keywords.join(tr("wp4.sup.41")) ?? "", source: r?.source ?? "", usage_rights: r?.usage_rights ?? "", no_personal_data: r?.no_personal_data ?? false }));
  const set = (k: keyof typeof p) => (v: string) => setP((x) => ({ ...x, [k]: v }));
  const claim = R.OFFICIAL_CLAIM.test(`${p.title} ${p.summary}`);
  const miss = R.resMissing({ ...p, files: r?.file_list.length ?? 0 });
  const save = () => run(async () => { const id = await rpc<string>("sv5_res_save", { _id: r?.id ?? null, _rev: r?.rev ?? null, _p: { ...p, org_id: org, school_id: p.school_id || null, subjects: R.splitList(p.subjects), stages: R.splitList(p.stages), keywords: R.splitList(p.keywords) } }); onDone(id); }, tr("wp4.evl.83"));
  return (<>
    {node}
    <SSection title={r ? tr("wp4.res.19", { n1: ltr(r.version) }) : tr("wp4.res.16")} />
    {!r && scopes ? <SelectField label={tr("wp4.res.20")} value={p.school_id} options={scopes.map((s) => ({ value: s.id ?? "", label: s.name }))} onChange={set("school_id")} /> : null}
    <SelectField label={tr("wp4.res.10")} value={p.kind} options={mp(R.RES_KIND)} onChange={set("kind")} />
    <TextField label={tr("wp4.rpt.92")} value={p.title} onChangeText={set("title")} />
    <TextField label={tr("wp4.res.21")} value={p.domain} onChangeText={set("domain")} />
    <TextField label={tr("wp4.res.22")} value={p.subjects} onChangeText={set("subjects")} />
    <TextField label={tr("wp4.res.23")} value={p.stages} onChangeText={set("stages")} />
    <TextField label={tr("wp4.res.8")} value={p.keywords} onChangeText={set("keywords")} />
    <TextField label={tr("wp4.res.24")} value={p.source} onChangeText={set("source")} />
    <TextField label={tr("wp4.res.25")} value={p.usage_rights} onChangeText={set("usage_rights")} />
    <TextField label={tr("wp4.res.26")} value={p.summary} onChangeText={set("summary")} multiline />
    <TextField label={tr("wp4.res.27")} value={p.body} onChangeText={set("body")} multiline />
    <Tog label={tr("wp4.res.28")} on={p.no_personal_data} set={(v) => setP({ ...p, no_personal_data: v })} />
    {claim ? <Notice tone="error">{tr("wp4.res.128")}</Notice> : null}
    {miss.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.res.129", { n1: miss.join(tr("wp4.sup.41")) })}</AppText> : null}
    <StaffActions><Button title={tr("wp4.lo.58")} disabled={busy || p.title.trim().length < 3 || claim} onPress={save} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => onDone()} /></StaffActions>
  </>);
}

function ResourceDetailView({ id, onBack, onOpen }: { id: string; onBack: () => void; onOpen: (id: string) => void }) { const tr = useT(); const th = useTheme();
  const q = useLoad(() => rpc<R.ResourceDetail>("sv5_res_get", { _id: id }), [id]);
  const [edit, setEdit] = useState(false); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  if (q.loading) return <Notice tone="info">{tr("wp4.evl.122")}</Notice>;
  if (q.error || !q.data) return <Notice tone="error">{tr("wp4.res.130")}</Notice>;
  const r = q.data; const reload = () => q.reload();
  const withNote = async (fn: string, args: Record<string, unknown>, label: string, msg: string) => { const n = await ask.askText({ title: label, label, required: true, text: true }); if (n !== null) await run(() => rpc(fn, { ...args, _note: n }), msg, reload); };
  const view = async (f: R.ResourceDetail["file_list"][number]) => { const { data } = await supabase.storage.from("rikaz-files").createSignedUrl(f.storage_path, 60, { download: f.name }); if (data?.signedUrl) void Linking.openURL(data.signedUrl); };
  const attach = () => run(async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ["text/*", "image/*", "application/pdf"], copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0]; const mime = a.mimeType ?? "application/octet-stream";
    const rec = await rpc<{ id: string; storage_path: string }>("sv5_res_add_file", { _res: r.id, _name: a.name, _mime: mime, _size: a.size ?? 0 });
    try {
      const buf = await (await fetch(a.uri)).arrayBuffer();
      const up = await uploadWithRetry("rikaz-files", rec.storage_path, buf, { contentType: mime });
      if (up.error) throw up.error;
    } catch (e) { await rpc("sv5_res_remove_file", { _res: r.id, _file: rec.id }).catch(() => undefined); throw e; }
  }, tr("wp4.res.29"), reload);
  const share = () => shareTable(`${R.RES_KIND[r.kind]}: ${r.title}`, [tr("wp4.res.30", { n1: r.version, n2: R.RES_STATUS[r.status] }), tr("wp4.res.31", { n1: r.domain, n2: r.source, n3: r.usage_rights }), R.internalNote()], [tr("wp4.res.32"), tr("wp4.res.33")], [[tr("wp4.res.26"), r.summary], [tr("wp4.res.34"), r.body], ...r.file_list.map((f) => [tr("wp4.res.35"), f.name])]);
  return (<>
    {node}{ask.node}
    <StaffActions><Button title={tr("wp4.evl.40")} variant="ghost" onPress={onBack} /><Button title={tr("wp4.pd.118")} variant="secondary" onPress={() => void share()} /></StaffActions>
    <SSection title={r.title} />
    <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.res.131", { n1: R.RES_KIND[r.kind], n2: R.RES_STATUS[r.status], n3: ltr(r.version) })}</AppText>
    <Notice tone="info">{R.internalNote()}</Notice>
    {([[tr("wp4.res.20"), r.scope], [tr("wp4.sup.124"), r.domain || "—"], [tr("wp4.res.36"), r.subjects.join(tr("wp4.sup.41")) || "—"], [tr("wp4.res.37"), r.stages.join(tr("wp4.sup.41")) || "—"], [tr("wp4.res.8"), r.keywords.join(tr("wp4.sup.41")) || "—"], [tr("wp4.pd.35"), r.source || "—"], [tr("wp4.res.25"), r.usage_rights || "—"], [tr("wp4.res.38"), r.creator], [tr("wp4.res.39"), r.publisher ? `${r.publisher} — ${riyadhText(r.published_at)}` : tr("wp4.res.40")]] as const).map(([k, v]) => <AppText key={k} color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 22 }}>{k}: {v}</AppText>)}
    {r.review_note ? <Notice tone="info">{tr("wp4.pd.50", { n1: r.review_note })}</Notice> : null}
    <StaffActions>
      {r.can_edit && !edit ? <Button title={tr("wp4.sup.105")} variant="secondary" onPress={() => setEdit(true)} /> : null}
      {r.can_edit ? <Button title={tr("wp4.sup.72")} disabled={busy || !!r.missing.length} onPress={() => run(() => rpc("sv5_res_submit", { _id: r.id, _rev: r.rev }), tr("wp4.sup.47"), reload)} /> : null}
      {r.can_publish ? <Button title={tr("wp4.evl.127")} disabled={busy} onPress={() => run(() => rpc("sv5_res_review", { _id: r.id, _rev: r.rev, _decision: "publish", _note: "" }), tr("wp4.res.41"), reload)} /> : null}
      {r.can_publish ? <Button title={tr("wp4.res.42")} variant="secondary" disabled={busy} onPress={() => void withNote("sv5_res_review", { _id: r.id, _rev: r.rev, _decision: "return" }, tr("wp4.sup.158"), tr("wp4.res.43"))} /> : null}
      {r.can_version ? <Button title={tr("wp4.lo.67")} variant="secondary" disabled={busy} onPress={() => run(async () => { const nid = await rpc<string>("sv5_res_new_version", { _id: r.id }); if (nid) onOpen(nid); }, tr("wp4.sup.148"))} /> : null}
      {r.can_retire ? <Button title={tr("wp4.res.44")} variant="ghost" disabled={busy} onPress={() => void withNote("sv5_res_retire", { _id: r.id, _rev: r.rev }, tr("wp4.res.45"), tr("wp4.res.46"))} /> : null}
    </StaffActions>
    {r.can_edit && r.missing.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.270", { n1: r.missing.join(tr("wp4.sup.41")) })}</AppText> : null}
    {edit ? <ResForm org={r.org_id} r={r} onDone={() => { setEdit(false); reload(); }} /> : null}
    <SSection title={tr("wp4.res.26")} /><AppText color={th.s.ink} style={{ lineHeight: 24 }}>{r.summary || "—"}</AppText>
    {r.body ? <><SSection title={tr("wp4.res.34")} /><AppText color={th.s.ink} style={{ lineHeight: 26 }}>{r.body}</AppText></> : null}
    <SSection title={tr("wp4.res.47", { n1: r.file_list.length })} />
    {r.file_list.map((f) => (
      <StaffRow key={f.id} icon={FileText} title={f.name} lines={[tr("wp4.res.48", { n1: f.mime_type, n2: ltr(Math.max(1, Math.round(f.size_bytes / 1024))) })]} onPress={() => void view(f)}>
        {r.can_edit ? <Button title={tr("wp4.evl.142")} variant="ghost" disabled={busy} onPress={() => run(() => rpc("sv5_res_remove_file", { _res: r.id, _file: f.id }), tr("wp4.res.49"), reload)} /> : null}
      </StaffRow>
    ))}
    {r.can_edit ? <StaffActions><Button title={tr("wp4.res.50")} variant="secondary" disabled={busy} onPress={attach} /></StaffActions> : null}
    {r.version > 1 && r.can_edit ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.res.132")}</AppText> : null}
    {r.versions.length > 1 ? <><SSection title={tr("wp4.res.51")} /><SChips items={r.versions.map((v) => ({ key: v.id, label: tr("wp4.res.52", { n1: v.version, n2: R.RES_STATUS[v.status] }) }))} value={r.id} onChange={onOpen} label={tr("wp4.res.51")} /></> : null}
    <SSection title={tr("wp4.res.53", { n1: r.log.length })} />
    {r.log.map((g, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{riyadhText(g.at)} · {g.by}: {R.RES_LOG[g.action] ?? g.action}{g.note ? ` — ${g.note}` : ""}</AppText>)}
  </>);
}

// ───────────── الملف المهني ─────────────
function Portfolio({ org, me, go }: { org: string; me: SvMe; go: Go }) { const tr = useT(); const th = useTheme();
  const list = useLoad(() => rpc<P.PfItem[]>("sv5_pf_list", { _org: org }), [org]);
  const [f, setF] = useState<P.PfFilter>({ teacher: "", year: "", term: "", domain: "", status: "" }); const [adding, setAdding] = useState(false);
  const mySchools = me.schools.filter((s) => s.teacher);
  if (list.loading) return <Notice tone="info">{tr("wp4.evl.122")}</Notice>;
  if (list.error) return <Notice tone="error">{tr("wp4.res.133")}</Notice>;
  const all = list.data ?? []; const rows = P.filterPf(all, f); const pending = all.filter((x) => x.can_review);
  const teachers = [...new Map(all.map((x) => [x.teacher_id, x.teacher])).entries()].sort((a, b) => a[1].localeCompare(b[1], "ar"));
  const exp = () => shareTable(tr("wp4.res.3"), [f.teacher && tr("wp4.pd.80", { n1: teachers.find((t) => t[0] === f.teacher)?.[1] ?? "" }), f.year && tr("wp4.res.54", { n1: f.year }), f.term && tr("wp4.lo.128", { n1: f.term }), f.domain && tr("wp4.res.55", { n1: P.PF_DOMAIN[f.domain] }), f.status && tr("wp4.res.56", { n1: P.PF_STATUS[f.status] }), P.pfNote()].filter(Boolean) as string[], P.PF_HEADERS, P.pfRows(rows));
  return (<>
    <Notice tone="info">{tr("wp4.res.134", { n1: P.pfNote() })}</Notice>
    <StaffActions>
      {mySchools.length && !adding ? <Button title={tr("wp4.res.57")} onPress={() => setAdding(true)} /> : null}
      {rows.length ? <Button title={tr("wp4.res.58")} variant="secondary" onPress={() => void exp()} /> : null}
    </StaffActions>
    {teachers.length > 1 ? <SelectField label={tr("wp4.evl.20")} value={f.teacher} options={[{ value: "", label: tr("wp4.evl.30") }, ...teachers.map(([v, l]) => ({ value: v, label: l }))]} onChange={(v) => setF({ ...f, teacher: v })} /> : null}
    <SelectField label={tr("wp4.res.59")} value={f.year} options={ALL(tr("wp4.res.60"), uniq(all.map((x) => x.year ?? P.noYear())))} onChange={(v) => setF({ ...f, year: v })} />
    <SelectField label={tr("wp4.lo.136")} value={f.term} options={ALL(tr("wp4.lo.129"), uniq(all.map((x) => x.term ?? P.noTerm())))} onChange={(v) => setF({ ...f, term: v })} />
    <SelectField label={tr("wp4.sup.124")} value={f.domain} options={[{ value: "", label: tr("wp4.res.11") }, ...mp(P.PF_DOMAIN)]} onChange={(v) => setF({ ...f, domain: v })} />
    <SelectField label={tr("wp4.evl.88")} value={f.status} options={[{ value: "", label: tr("wp4.res.61") }, ...mp(P.PF_STATUS)]} onChange={(v) => setF({ ...f, status: v })} />
    {adding ? <Candidates schools={mySchools} onDone={() => { setAdding(false); list.reload(); }} /> : null}
    {pending.length ? <><SSection title={tr("wp4.res.62", { n1: pending.length })} />{pending.map((x) => <ItemCard key={x.id} x={x} go={go} showTeacher reload={list.reload} />)}</> : null}
    {!rows.length ? <Notice tone="info">{all.length ? tr("wp4.res.63") : mySchools.length ? tr("wp4.res.64") : tr("wp4.res.65")}</Notice> :
      P.groupPf(rows).map((g) => (<View key={g.year} style={{ gap: 8 }}>
        <SSection title={tr("wp4.res.66", { n1: g.year })} />
        {g.terms.map((t) => (<View key={t.term} style={{ gap: 6 }}>
          <AppText color={th.s.ink} style={{ fontWeight: "700" }}>{tr("wp4.lo.128", { n1: t.term })}</AppText>
          {t.domains.map((d) => (<View key={d.domain} style={{ gap: 6 }}>
            <AppText color={th.s.text2} style={{ fontWeight: "700", fontSize: 13 }}>{P.PF_DOMAIN[d.domain] ?? d.domain} ({ltr(d.items.length)})</AppText>
            {d.items.map((x) => <ItemCard key={x.id} x={x} go={go} showTeacher={teachers.length > 1} reload={list.reload} />)}
          </View>))}
        </View>))}
      </View>))}
  </>);
}

function Candidates({ schools, onDone }: { schools: { id: string; name: string }[]; onDone: () => void }) { const tr = useT(); const th = useTheme();
  const [school, setSchool] = useState(schools[0]?.id ?? ""); const [pick, setPick] = useState<P.PfCandidate | null>(null);
  const c = useLoad(() => (school ? rpc<P.PfCandidate[]>("sv5_pf_candidates", { _school: school }) : Promise.resolve([] as P.PfCandidate[])), [school]);
  return (<>
    <SSection title={tr("wp4.res.67")} />
    {schools.length > 1 ? <SelectField label={tr("wp4.evl.21")} value={school} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => { setSchool(v); setPick(null); }} /> : null}
    <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr("wp4.res.135")}</AppText>
    {c.loading ? <Notice tone="info">{tr("wp4.evl.122")}</Notice> : c.error ? <Notice tone="error">{tr("wp4.res.136")}</Notice> : !(c.data ?? []).length ? <AppText color={th.s.text2}>{tr("wp4.res.137")}</AppText> :
      pick ? <ProposeForm school={school} c={pick} onDone={(saved) => { setPick(null); if (saved) onDone(); }} /> :
      (c.data ?? []).map((x) => <StaffRow key={x.kind + x.id} icon={Layers} title={x.source.title} lines={[`${P.PF_SOURCE[x.kind]} · ${x.source.detail} · ${x.source.date}${x.year ? ` · ${x.year}${x.term ? ` / ${x.term}` : ""}` : ""}`]} onPress={() => setPick(x)} />)}
    <StaffActions><Button title={tr("wp4.lo.76")} variant="ghost" onPress={onDone} /></StaffActions>
  </>);
}

function ProposeForm({ school, c, item, onDone }: { school?: string; c?: P.PfCandidate; item?: P.PfItem; onDone: (saved: boolean) => void }) { const tr = useT(); const th = useTheme();
  const { busy, run, node } = useRunner();
  const [p, setP] = useState({ domain: item?.domain ?? "", title: item?.title ?? c?.source.title ?? "", reflection: item?.reflection ?? "" });
  const save = () => run(async () => { await rpc("sv5_pf_save", { _id: item?.id ?? null, _rev: item?.rev ?? null, _p: item ? p : { ...p, school_id: school, source_kind: c!.kind, source_id: c!.id } }); onDone(true); }, item ? tr("wp4.res.68") : tr("wp4.res.69"));
  return (<>
    {node}
    {c ? <AppText color={th.s.ink}>{tr("wp4.res.138", { n1: c.source.title, n2: c.source.detail, n3: c.source.date })}</AppText> : null}
    <SelectField label={tr("wp4.sup.124")} value={p.domain} options={[{ value: "", label: tr("wp4.res.70") }, ...mp(P.PF_DOMAIN)]} onChange={(v) => setP({ ...p, domain: v })} />
    <TextField label={tr("wp4.rpt.92")} value={p.title} onChangeText={(v) => setP({ ...p, title: v })} />
    <TextField label={tr("wp4.res.71")} value={p.reflection} onChangeText={(v) => setP({ ...p, reflection: v })} multiline />
    <StaffActions><Button title={item ? tr("wp4.res.72") : tr("wp4.res.73")} disabled={busy || !p.domain || p.title.trim().length < 3} onPress={save} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => onDone(false)} /></StaffActions>
  </>);
}

function ItemCard({ x, go, showTeacher, reload }: { x: P.PfItem; go: Go; showTeacher?: boolean; reload: () => void }) { const tr = useT(); const th = useTheme();
  const [edit, setEdit] = useState(false); const [log, setLog] = useState(false); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const det = useLoad(() => (log ? rpc<{ log: { action: string; note: string | null; actor: string; at: string }[] }>("sv5_pf_get", { _id: x.id }) : Promise.resolve(null)), [log, x.id, x.rev]);
  const act = (fn: string, args: Record<string, unknown>, msg: string) => run(() => rpc(fn, { _id: x.id, _rev: x.rev, ...args }), msg, reload);
  const link = x.can_open ? P.sourceLink(x) : null;
  const tone: StaffTone = x.status === "verified" ? "mint" : x.status === "returned" ? "danger" : "muted";
  return (
    <View style={{ gap: 6 }}>
      {node}{ask.node}
      <StaffRow icon={Briefcase} title={x.title} chips={[{ label: P.PF_STATUS[x.status] ?? x.status, tone }]}
        lines={[...(showTeacher ? [`${x.teacher} · ${x.school}`] : []), `${P.PF_SOURCE[x.source_kind]}: ${x.source.detail} · ${x.source_date}`, ...(x.reflection ? [x.reflection] : []),
          ...(x.status === "verified" ? [tr("wp4.res.74", { n1: x.verifier ?? "", n2: riyadhText(x.verified_at), n3: x.review_note ? ` · ${x.review_note}` : "" })] : []), ...(x.status === "returned" && x.review_note ? [tr("wp4.vis.42", { n1: x.review_note })] : [])]} />
      {edit ? <ProposeForm item={x} onDone={(s) => { setEdit(false); if (s) reload(); }} /> : (
        <StaffActions>
          {link ? <Button title={tr("wp4.res.75")} variant="ghost" onPress={() => go(link)} /> : null}
          {x.can_edit ? <Button title={tr("wp4.sup.105")} variant="secondary" disabled={busy} onPress={() => setEdit(true)} /> : null}
          {x.can_edit ? <Button title={tr("wp4.res.76")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp4.res.77"), "", tr("wp4.res.76"))) await act("sv5_pf_withdraw", {}, tr("wp4.res.78")); }} /> : null}
          {x.can_review ? <Button title={tr("wp4.pd.201")} disabled={busy} onPress={async () => { const n = await ask.askText({ title: tr("wp4.res.79"), label: tr("wp4.res.80"), text: true, confirm: tr("wp4.pd.201") }); if (n !== null) await act("sv5_pf_review", { _decision: "verify", _note: n }, tr("wp4.pd.202")); }} /> : null}
          {x.can_review ? <Button title={tr("wp4.res.81")} variant="secondary" disabled={busy} onPress={async () => { const n = await ask.askText({ title: tr("wp4.res.82"), label: tr("wp4.sup.80"), required: true, text: true }); if (n) await act("sv5_pf_review", { _decision: "return", _note: n }, tr("wp4.res.83")); }} /> : null}
          <Button title={log ? tr("wp4.res.84") : tr("wp4.sup.38")} variant="ghost" onPress={() => setLog(!log)} />
        </StaffActions>)}
      {log ? (det.data ? det.data.log.map((l, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 12.5 }}>{P.PF_LOG[l.action] ?? l.action} — {l.actor} — {riyadhText(l.at)}{l.note ? ` · ${l.note}` : ""}</AppText>) : <AppText color={th.s.text2}>…</AppText>) : null}
    </View>
  );
}

// ───────────── لوحة المؤشرات ─────────────
const DSTATUS: Record<string, string> = { approved: "wp4.evl.71", submitted: "wp4.res.85", needs_info: "wp4.res.86", executed: "wp4.res.87", scheduled: "wp4.vis.3", missed: "wp4.res.88", present: "wp4.rpt.13", done: "wp4.rpt.74", running: "wp4.rpt.44", not_measured: "wp4.lo.48", met: "wp4.pd.201", partial: "wp4.res.89", not_met: "wp4.res.90", not_comparable: "wp4.res.91", proposed: "wp4.res.92", returned: "wp4.res.93", verified: "wp4.res.94",
  school: "wp4.res.95", diagnostic: "wp4.res.96", formative: "wp4.res.97", final: "wp4.res.98", nafes: "wp4.res.99", qudrat: "wp4.res.100", tahsili: "wp4.res.101", bulletin: "wp4.res.102", guide: "wp4.res.103", strategy: "wp4.res.104", assessment_tool: "wp4.res.105", template: "wp4.sup.178", training: "wp4.res.106" };
const dst = (s: string) => DSTATUS[s] ?? s;

function Dashboard({ org, go }: { org: string; go: Go }) { const tr = useT(); const th = useTheme();
  const [f, setF] = useState(() => { const t = new Date(); return { school: "", from: dayStr(new Date(t.getTime() - 120 * 864e5)), to: dayStr(t) }; });
  const [openKey, setOpenKey] = useState<string | null>(null);
  const q = useLoad(() => rpc<D.Dash>("sv5_dash", { _org: org, _school: f.school || null, _from: f.from, _to: f.to }), [org, f.school, f.from, f.to]);
  const d = q.data; const open = d?.indicators.find((i) => i.key === openKey) ?? null;
  const filt = () => [tr("wp4.res.107", { n1: f.from, n2: f.to }), f.school ? tr("wp4.lo.173", { n1: d?.schools.find((s) => s.id === f.school)?.name ?? "" }) : tr("wp4.res.108"), tr("wp4.res.109", { n1: d?.scope ?? "" }), tr("wp4.res.110", { n1: riyadhText(d?.generated_at) }), D.dashNote()];
  return (<>
    <Notice tone="info">{D.dashNote()}</Notice>
    <DateField label={tr("wp4.sup.208")} value={f.from} onChange={(v) => setF({ ...f, from: v })} />
    <DateField label={tr("wp4.sup.209")} value={f.to} onChange={(v) => setF({ ...f, to: v })} />
    {(d?.schools.length ?? 0) > 1 || f.school ? <SelectField label={tr("wp4.evl.21")} value={f.school} options={[{ value: "", label: tr("wp4.res.108") }, ...(d?.schools ?? []).map((s) => ({ value: s.id, label: s.name }))]} onChange={(v) => { setF({ ...f, school: v }); setOpenKey(null); }} /> : null}
    {d ? <StaffActions><Button title={tr("wp4.res.111")} variant="secondary" onPress={() => void shareTable(tr("wp4.res.112"), filt(), D.SUMMARY_HEADERS, D.summaryRows(d, riyadhText))} /></StaffActions> : null}
    {q.loading ? <Notice tone="info">{tr("wp4.evl.122")}</Notice> : q.error ? <Notice tone="error">{tr("wp4.res.139")}</Notice> : d ? (<>
      <AppText color={th.s.ink}>{tr("wp4.res.140", { n1: d.scope })}</AppText>
      {d.indicators.map((i) => (
        <StaffRow key={i.key} icon={Layers} title={i.label} chips={i.state !== "value" ? [{ label: D.IND_STATE[i.state], tone: "muted" as StaffTone }] : undefined}
          lines={[D.indValue(i), i.definition, tr("wp4.res.114", { n1: i.denominator_def ?? tr("wp4.res.113"), n2: d.from, n3: d.to }), tr("wp4.res.115", { n1: i.last_update ? riyadhText(i.last_update) : "—" })]}
          onPress={i.count ? () => setOpenKey(openKey === i.key ? null : i.key) : undefined} />
      ))}
      {open ? (<>
        <SSection title={tr("wp4.res.116", { n1: open.label, n2: open.count })} />
        <StaffActions><Button title={tr("wp4.res.117")} variant="secondary" onPress={() => void shareTable(tr("wp4.res.118", { n1: open.label }), [...filt(), tr("wp4.res.119", { n1: D.indValue(open) }), tr("wp4.res.120", { n1: open.definition })], D.ROW_HEADERS, D.detailRows(open, dst))} /></StaffActions>
        {open.truncated ? <Notice tone="error">{tr("wp4.res.141")}</Notice> : null}
        {open.rows.map((r) => { const l = D.rowLink(open.key, r); return <StaffRow key={r.id} icon={FileText} title={r.title} lines={[`${r.school} · ${r.date ?? "—"}`, `${dst(r.status)} · ${open.unit === "hours" ? tr("wp4.res.121", { n1: r.hours ?? 0 }) : r.hit ? tr("wp4.res.122") : tr("wp4.res.123")}`]} onPress={l ? () => go(l) : undefined} />; })}
      </>) : null}
    </>) : null}
  </>);
}
