// نواتج التعلم. مصدر الويب: src/components/supervision/{lo,lo-measure,lo-actions,lo-model,act-model}.tsx
// الصلاحيات: sv5_* على الخادم (can_edit, can_review, can_progress, can_impact, can_link, can_cancel, can_publish) + sv_me لإنشاء مقياس أو مستويات.
// غير مبني: استيراد ملفات Excel (xlsx يحتاج مكتبة؛ المدعوم هنا ملف CSV بالأعمدة نفسها)، تنزيل قالب Excel فارغ (يُشارك كنص).
import React, { useState } from "react";
import { View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { BarChart3, Layers, Trophy } from "../../../../lib/icons";
import { SChips, SSearch, SSection } from "../../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../../components/ui";
import { DateField } from "../../../../components/DateField";
import { SelectField } from "../../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../../components/staff/StaffKit";
import { rpc } from "../../../../api/staff-eval";
import { useLoad } from "../../../../hooks/useLoad";
import { ltr, shareTable } from "../kit";
import { opts, Tog } from "./ui";
import { riyadhText, type SvMe } from "./model";
import * as L from "./lomodel";
import * as A from "./actmodel";
import type { Analysis, Compare, Field, Item, Mastery, Measure, MeasureDetail as MD, Preview, Refs } from "./lomodel";
import type { Action, ActionDetail as AD, Indicator } from "./actmodel";
import { useT } from "../../../../i18n";
import { useTheme, useThemedStyles, type Theme } from "../../../../theme/ThemeProvider";
import { lkMap, pk } from "../lazyT";

const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const NOTE = "wp4.lo.1";

export function LearningOutcomes({ org, me, initialView, initialId }: { org: string; me: SvMe; initialView?: L.LoView; initialId?: string }) { const tr = useT(); const th = useTheme();
  const [view, setView] = useState<L.LoView>(initialView ?? "measures"); const [id, setId] = useState<string | undefined>(initialId);
  const list = useLoad(() => rpc<Measure[]>("sv5_measure_list", { _org: org }), [org]);
  const acts = useLoad(() => (view === "actions" ? rpc<Action[]>("sv5_act_list", { _org: org }) : Promise.resolve([] as Action[])), [org, view]);
  const go = (v: L.LoView, i?: string) => { setView(v); setId(i); };
  return (
    <>
      <SChips items={(Object.keys(L.LO_VIEWS) as L.LoView[]).map((k) => ({ key: k, label: L.LO_VIEWS[k] }))} value={view} onChange={(v) => go(v as L.LoView)} label={tr("wp4.sup.8")} />
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr(NOTE)}</AppText>
      {list.error ? <Notice tone="error">{tr("wp4.lo.235")}</Notice> : list.loading ? <Notice tone="info">{tr("wp4.evl.122")}</Notice> : <>
        {view === "measures" ? (id ? <MeasureDetail id={id} org={org} onBack={() => { setId(undefined); list.reload(); }} onAction={(a) => go("actions", a)} /> : <Measures org={org} me={me} list={list.data ?? []} open={setId} reload={list.reload} />) : null}
        {view === "compare" ? <CompareView list={list.data ?? []} /> : null}
        {view === "mastery" ? <MasteryView org={org} me={me} /> : null}
        {view === "actions" ? (acts.loading ? <Notice tone="info">{tr("wp4.evl.122")}</Notice> : <ActionsView me={me} list={acts.data ?? []} id={id} open={setId} reload={acts.reload} />) : null}
      </>}
    </>
  );
}

function Measures({ org, me, list, open, reload }: { org: string; me: SvMe; list: Measure[]; open: (id: string) => void; reload: () => void }) { const tr = useT();
  const [mode, setMode] = useState<"" | "file" | "test">(""); const [f, setF] = useState({ school: "", kind: "", q: "" });
  const canCreate = me.owner || me.schools.some((s) => s.principal) || me.live.length > 0;
  const rows = list.filter((m) => (!f.school || m.school_id === f.school) && (!f.kind || m.kind === f.kind) && (!f.q || `${m.title} ${m.subject} ${m.grade} ${m.teacher ?? ""}`.includes(f.q)));
  const done = (id?: string) => { setMode(""); reload(); if (id) open(id); };
  return (
    <>
      {canCreate && !mode ? <StaffActions><Button title={tr("wp4.lo.2")} onPress={() => setMode("file")} /><Button title={tr("wp4.lo.3")} variant="secondary" onPress={() => setMode("test")} /></StaffActions> : null}
      {mode === "file" ? <MeasureForm org={org} onDone={done} /> : null}
      {mode === "test" ? <FromTest org={org} onDone={done} /> : null}
      <SelectField label={tr("wp4.evl.21")} value={f.school} options={[{ value: "", label: tr("wp4.lo.4") }, ...me.schools.map((s) => ({ value: s.id, label: s.name }))]} onChange={(v) => setF({ ...f, school: v })} />
      <SelectField label={tr("wp4.lo.5")} value={f.kind} options={opts(L.LO_KIND, tr("wp4.lo.6"))} onChange={(v) => setF({ ...f, kind: v })} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder={tr("wp4.lo.7")} label={tr("wp4.lo.8")} />
      {!rows.length ? <Notice tone="info">{tr("wp4.lo.236")}</Notice> : rows.map((m) => (
        <StaffRow key={m.id} icon={BarChart3} title={m.title} onPress={() => open(m.id)} chips={[{ label: L.LO_KIND[m.kind] ?? m.kind, tone: "blue" }]}
          lines={[`${m.school} · ${m.subject} · ${m.grade}${m.sections.length ? ` (${m.sections.join(tr("wp4.sup.41"))})` : ""} · ${m.period_label} · ${m.measured_on}`, tr("wp4.lo.9", { n1: L.ORIGIN[m.origin], n2: m.scale_max }), tr("wp4.lo.10", { n1: m.counts.targeted, n2: m.counts.present, n3: m.counts.absent, n4: m.counts.exempt, n5: m.counts.missing })]} />
      ))}
    </>
  );
}

function MeasureForm({ org, m, onDone }: { org: string; m?: Measure | undefined; onDone: (id?: string) => void }) { const tr = useT(); const th = useTheme();
  const refs = useLoad(() => rpc<Refs>("sv5_refs", { _org: org }), [org]); const { busy, run, node } = useRunner();
  const [p, setP] = useState(() => ({ school_id: m?.school_id ?? "", kind: m?.kind ?? "", title: m?.title ?? "", source_note: m?.source_note ?? "", measured_on: m?.measured_on ?? "", year_id: m?.year_id ?? "", term_id: m?.term_id ?? "", period_label: m?.period_label ?? "", grade_id: m?.grade_id ?? "", section_ids: m?.section_ids ?? ([] as string[]), subject_id: m?.subject_id ?? "", course_id: m?.course_id ?? "", scale_max: m ? String(m.scale_max) : "", scale_note: m?.scale_note ?? "" }));
  if (!refs.data) return <Notice tone={refs.error ? "error" : "info"}>{refs.error ? tr("wp4.lo.11") : tr("wp4.evl.122")}</Notice>;
  const r = refs.data; const sch = p.school_id || (r.schools.length === 1 ? r.schools[0]!.id : ""); const by = <X extends { school_id: string }>(xs: X[]) => xs.filter((x) => x.school_id === sch);
  const set = (k: keyof typeof p, v: unknown) => setP((x) => ({ ...x, [k]: v }));
  const secs = by(r.sections).filter((s) => s.grade_id === p.grade_id && s.year_id === p.year_id);
  const courses = by(r.courses).filter((c) => c.subject_id === p.subject_id && (!p.section_ids.length || p.section_ids.includes(c.section_id)));
  const locked = !!m && m.counts.present + m.counts.absent + m.counts.exempt > 0;
  return (
    <View style={{ gap: 8 }}>
      <SSection title={m ? tr("wp4.lo.12") : tr("wp4.lo.13")} />
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr("wp4.lo.237")}</AppText>
      {node}
      {!m ? <SelectField label={tr("wp4.evl.21")} value={sch} options={r.schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => setP({ ...p, school_id: v, grade_id: "", section_ids: [], subject_id: "", course_id: "", year_id: "", term_id: "" })} placeholder={tr("wp4.lo.14")} /> : null}
      <SelectField label={tr("wp4.lo.5")} value={p.kind} options={opts(L.LO_KIND)} onChange={(v) => set("kind", v)} placeholder={tr("wp4.lo.14")} />
      <TextField label={tr("wp4.rpt.92")} value={p.title} onChangeText={(v) => set("title", v)} />
      <TextField label={tr("wp4.lo.15")} value={p.source_note} onChangeText={(v) => set("source_note", v)} />
      <DateField label={tr("wp4.lo.16")} value={p.measured_on} onChange={(v) => set("measured_on", v)} />
      <SelectField label={tr("wp4.lo.17")} value={p.year_id} options={by(r.years).map((y) => ({ value: y.id, label: y.name }))} onChange={(v) => setP({ ...p, year_id: v, term_id: "", section_ids: [] })} placeholder={tr("wp4.lo.14")} />
      <SelectField label={tr("wp4.lo.18")} value={p.term_id} options={[{ value: "", label: "—" }, ...by(r.terms).filter((t) => t.year_id === p.year_id).map((t) => ({ value: t.id, label: t.name }))]} onChange={(v) => set("term_id", v)} />
      <TextField label={tr("wp4.lo.19")} value={p.period_label} onChangeText={(v) => set("period_label", v)} />
      <SelectField label={tr("wp4.rpt.104")} value={p.grade_id} options={by(r.grades).map((g) => ({ value: g.id, label: `${g.stage} — ${g.name}` }))} onChange={(v) => setP({ ...p, grade_id: v, section_ids: [] })} placeholder={tr("wp4.lo.14")} />
      <SelectField label={tr("wp4.lo.20")} value={p.subject_id} options={by(r.subjects).map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => setP({ ...p, subject_id: v, course_id: "" })} placeholder={tr("wp4.lo.14")} />
      <SelectField label={tr("wp4.lo.21")} value={p.course_id} options={[{ value: "", label: tr("wp4.lo.22") }, ...courses.map((c) => ({ value: c.id, label: `${secs.find((s) => s.id === c.section_id)?.name ?? tr("wp4.lo.23")} — ${c.teacher ?? tr("wp4.lo.24")}` }))]} onChange={(v) => set("course_id", v)} />
      <TextField label={tr("wp4.lo.25")} value={p.scale_max} onChangeText={(v) => set("scale_max", v)} keyboardType="decimal-pad" editable={!locked} />
      <TextField label={tr("wp4.lo.26")} value={p.scale_note} onChangeText={(v) => set("scale_note", v)} />
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.238")}</AppText>
      {secs.length ? secs.map((s) => <Tog key={s.id} label={s.name} on={p.section_ids.includes(s.id)} yes={tr("wp4.lo.27")} no={tr("wp4.rpt.141")} set={(on) => set("section_ids", on ? [...p.section_ids, s.id] : p.section_ids.filter((x) => x !== s.id))} />) : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.239")}</AppText>}
      <StaffActions><Button title={tr("wp4.lo.28")} disabled={busy} onPress={() => run(async () => { const id = await rpc<string>("sv5_measure_save", { _id: m?.id ?? null, _rev: m?.rev ?? null, _p: { ...p, school_id: sch } }); onDone(id); }, tr("wp4.lo.29"))} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => onDone()} /></StaffActions>
    </View>
  );
}

function FromTest({ org, onDone }: { org: string; onDone: (id?: string) => void }) { const tr = useT(); const th = useTheme();
  const refs = useLoad(() => rpc<Refs>("sv5_refs", { _org: org }), [org]); const [p, setP] = useState({ hw: "", kind: "school", period: "" }); const { busy, run, node } = useRunner();
  const tests = (refs.data?.tests ?? []).filter((t) => !t.used);
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.lo.30")} />
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr("wp4.lo.240")}</AppText>{node}
      {!tests.length ? <Notice tone="info">{tr("wp4.lo.241")}</Notice> : <>
        <SelectField label={tr("wp4.lo.31")} value={p.hw} options={tests.map((t) => ({ value: t.id, label: tr("wp4.lo.32", { n1: t.title, n2: t.max_score }) }))} onChange={(v) => setP({ ...p, hw: v })} placeholder={tr("wp4.lo.33")} />
        <SelectField label={tr("wp4.lo.34")} value={p.kind} options={["school", "diagnostic", "formative", "final"].map((k) => ({ value: k, label: L.LO_KIND[k]! }))} onChange={(v) => setP({ ...p, kind: v })} />
        <TextField label={tr("wp4.lo.35")} value={p.period} onChangeText={(v) => setP({ ...p, period: v })} /></>}
      <StaffActions><Button title={tr("wp4.lo.36")} disabled={busy || !p.hw} onPress={() => run(async () => { const id = await rpc<string>("sv5_measure_from_test", { _homework: p.hw, _kind: p.kind, _period: p.period }); onDone(id); }, tr("wp4.lo.37"))} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => onDone()} /></StaffActions>
    </View>
  );
}

function CompareView({ list }: { list: Measure[] }) { const tr = useT(); const th = useTheme();
  const [a, setA] = useState(""); const [b, setB] = useState(""); const [res, setRes] = useState<Compare | null>(null); const { busy, run, node } = useRunner();
  const o = list.map((m) => ({ value: m.id, label: `${m.title} — ${L.LO_KIND[m.kind]} — ${m.measured_on}` }));
  return (
    <>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.lo.242")}</AppText>
      {node}
      <SelectField label={tr("wp4.lo.38")} value={a} options={o} onChange={setA} placeholder={tr("wp4.lo.14")} /><SelectField label={tr("wp4.lo.39")} value={b} options={o} onChange={setB} placeholder={tr("wp4.lo.14")} />
      <StaffActions><Button title={tr("wp4.lo.40")} disabled={!a || !b || busy} onPress={() => run(async () => setRes(await rpc<Compare>("sv5_compare", { _a: a, _b: b })), tr("wp4.lo.41"))} /></StaffActions>
      {res ? (
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={res.comparable ? th.s.ink : pk(th, "#B91C1C", th.s.danger)} style={{ fontSize: 14 }}>{res.comparable ? tr("wp4.lo.42") : tr("wp4.lo.43")}</AppText>
          {res.reasons.map((x) => <AppText key={x} color={th.s.ink} style={{ fontSize: 13 }}>• {x}</AppText>)}
          {([[tr("wp4.rpt.132"), L.LO_KIND[res.a.kind], L.LO_KIND[res.b.kind]], [tr("wp4.lo.44"), `${res.a.measured_on} · ${res.a.period}`, `${res.b.measured_on} · ${res.b.period}`], [tr("wp4.lo.45"), res.a.scale_max, res.b.scale_max], [tr("wp4.lo.46"), res.a.present, res.b.present], [tr("wp4.lo.47"), res.a.mean ?? tr("wp4.lo.48"), res.b.mean ?? tr("wp4.lo.48")]] as const).map(([l, x, y]) => <AppText key={l} color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{l}: {res.a.title} {tr("wp4.cap.4")} {ltr(String(x))} · {res.b.title} {tr("wp4.cap.4")} {ltr(String(y))}</AppText>)}
          {res.comparable ? <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.lo.243", { n1: ltr(res.point_diff), n2: ltr(L.pctChangeText(res)), n3: ltr(res.paired), n4: res.paired_point_diff !== null ? tr("wp4.lo.49", { n1: ltr(res.paired_point_diff) }) : "" })}</AppText> : null}
          {res.warnings.length ? <Notice tone="info">{tr("wp4.lo.50", { n1: res.warnings.join("\n") })}</Notice> : null}
        </View>
      ) : null}
    </>
  );
}

function MasteryView({ org, me }: { org: string; me: SvMe }) { const tr = useT(); const th = useTheme();
  const q = useLoad(() => rpc<Mastery[]>("sv5_mastery_list", { _org: org }), [org]); const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<{ id?: string; rev?: number; from?: string; title: string; note: string; levels: { label: string; min_pct: string }[] } | null>(null);
  const canDraft = me.owner || me.schools.some((s) => s.principal);
  return (
    <>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.lo.244")}</AppText>
      {node}
      {canDraft && !edit ? <StaffActions><Button title={tr("wp4.lo.51")} onPress={() => setEdit({ title: "", note: "", levels: [{ label: tr("wp4.lo.52"), min_pct: "" }, { label: "", min_pct: "0" }] })} /></StaffActions> : null}
      {edit ? (
        <View style={{ gap: 8 }}>
          <TextField label={tr("wp4.rpt.92")} value={edit.title} onChangeText={(v) => setEdit({ ...edit, title: v })} />
          {edit.levels.map((l, i) => (
            <View key={i} style={{ gap: 6 }}>
              <TextField label={tr("wp4.lo.53", { n1: ltr(i + 1) })} value={l.label} onChangeText={(v) => setEdit({ ...edit, levels: edit.levels.map((x, j) => (j === i ? { ...x, label: v } : x)) })} />
              <TextField label={tr("wp4.lo.54", { n1: ltr(i + 1) })} value={l.min_pct} keyboardType="decimal-pad" onChangeText={(v) => setEdit({ ...edit, levels: edit.levels.map((x, j) => (j === i ? { ...x, min_pct: v } : x)) })} />
              {edit.levels.length > 2 ? <StaffActions><Button title={tr("wp4.lo.55")} variant="ghost" onPress={() => setEdit({ ...edit, levels: edit.levels.filter((_, j) => j !== i) })} /></StaffActions> : null}
            </View>
          ))}
          {edit.levels.length < 6 ? <StaffActions><Button title={tr("wp4.lo.56")} variant="secondary" onPress={() => setEdit({ ...edit, levels: [...edit.levels, { label: "", min_pct: "" }] })} /></StaffActions> : null}
          <TextField label={tr("wp4.lo.57")} value={edit.note} onChangeText={(v) => setEdit({ ...edit, note: v })} />
          <StaffActions><Button title={tr("wp4.lo.58")} disabled={busy} onPress={() => run(() => rpc("sv5_mastery_save", { _org: org, _id: edit.id ?? null, _rev: edit.rev ?? null, _title: edit.title, _note: edit.note, _from: edit.from ?? null, _levels: edit.levels.map((l) => ({ label: l.label, min_pct: Number(l.min_pct) })) }), tr("wp4.evl.83"), () => { setEdit(null); q.reload(); })} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
        </View>
      ) : null}
      {!(q.data ?? []).length ? <Notice tone="info">{tr("wp4.lo.245")}</Notice> : (q.data ?? []).map((x) => (
        <StaffRow key={x.id} icon={Layers} tone={x.status === "published" ? "mint" : "muted"} title={x.title} chips={[{ label: x.status === "published" ? tr("wp4.lo.59", { n1: x.version }) : x.status === "retired" ? tr("wp4.lo.60", { n1: x.version }) : tr("wp4.lo.61", { n1: x.version }), tone: x.status === "published" ? "mint" : "muted" }]}
          lines={[...x.levels.map((l) => tr("wp4.lo.62", { n1: l.label, n2: l.min_pct })), tr("wp4.lo.64", { n1: x.creator ?? "", n2: x.publisher ? tr("wp4.lo.63", { n1: x.publisher, n2: x.published_at?.slice(0, 10) ?? "" }) : "" })]}>
          <StaffActions>
            {x.status === "draft" && canDraft ? <Button title={tr("wp4.sup.105")} variant="secondary" onPress={() => setEdit({ id: x.id, rev: x.rev!, title: x.title, note: x.note ?? "", levels: x.levels.map((l) => ({ label: l.label, min_pct: String(l.min_pct) })) })} /> : null}
            {x.can_publish ? <Button title={tr("wp4.lo.65")} disabled={busy} onPress={() => run(() => rpc("sv5_mastery_publish", { _id: x.id, _rev: x.rev }), tr("wp4.lo.66"), q.reload)} /> : null}
            {x.status === "published" && canDraft ? <Button title={tr("wp4.lo.67")} variant="secondary" onPress={() => setEdit({ from: x.id, title: x.title, note: "", levels: x.levels.map((l) => ({ label: l.label, min_pct: String(l.min_pct) })) })} /> : null}
          </StaffActions>
        </StaffRow>
      ))}
    </>
  );
}

function MeasureDetail({ id, org, onBack, onAction }: { id: string; org: string; onBack: () => void; onAction: (id: string) => void }) { const tr = useT(); const th = useTheme();
  const q = useLoad(() => rpc<MD>("sv5_measure_get", { _id: id }), [id]); const [editing, setEditing] = useState(false);
  const back = <StaffActions><Button title={tr("wp4.lo.68")} variant="ghost" onPress={onBack} /></StaffActions>;
  if (!q.data) return <View style={{ gap: 8 }}>{back}<Notice tone={q.error ? "error" : "info"}>{q.error ? tr("wp4.lo.69") : tr("wp4.evl.122")}</Notice></View>;
  const m = q.data;
  return (
    <View style={{ gap: 10 }}>
      {back}
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{m.title} · {L.LO_KIND[m.kind]}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 21 }}>{tr("wp4.lo.246", { n1: m.school, n2: L.ORIGIN[m.origin], n3: m.source_note, n4: ltr(m.measured_on), n5: m.year, n6: m.term ? ` · ${m.term}` : "", n7: m.period_label, n8: m.stage ?? "", n9: m.grade, n10: m.sections.length ? m.sections.join(tr("wp4.sup.41")) : tr("wp4.lo.70"), n11: m.subject, n12: m.teacher ?? tr("wp4.lo.22"), n13: ltr(m.scale_max), n14: m.scale_note ? ` (${m.scale_note})` : "", n15: m.creator })}</AppText>
      {m.can_edit && m.origin === "external" && !editing ? <StaffActions><Button title={tr("wp4.lo.71")} variant="secondary" onPress={() => setEditing(true)} /></StaffActions> : null}
      {editing ? <MeasureForm org={org} m={m} onDone={() => { setEditing(false); q.reload(); }} /> : null}
      {m.origin === "external" && m.can_edit ? <ItemsEditor m={m} reload={q.reload} /> : null}
      {m.origin === "external" && m.can_edit ? <ImportPanel m={m} reload={q.reload} /> : null}
      <AnalysisPanel m={m} org={org} onAction={onAction} />
      <ResultsPanel m={m} />
      {m.imports.length ? <View style={{ gap: 3 }}><SSection title={tr("wp4.lo.72", { n1: ltr(m.imports.length) })} />{m.imports.map((x, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.lo.247", { n1: x.at.slice(0, 16).replace("T", " "), n2: x.file, n3: x.by, n4: x.total, n5: x.imported, n6: x.replaced, n7: x.failed, n8: x.duplicates, n9: x.existing })}</AppText>)}</View> : null}
    </View>
  );
}

function ItemsEditor({ m, reload }: { m: MD; reload: () => void }) { const tr = useT(); const th = useTheme();
  const [open, setOpen] = useState(false); const [src, setSrc] = useState(m.items_source ?? ""); const { busy, run, node } = useRunner();
  const [items, setItems] = useState<(Item & { opts: string })[]>(() => m.item_list.map((i) => ({ ...i, opts: i.options.join(tr("wp4.lo.73")) })));
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.lo.74")} />
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{m.items_source ? tr("wp4.sup.130", { n1: m.items_source }) : tr("wp4.lo.75")}</AppText>
      <StaffActions><Button title={open ? tr("wp4.lo.76") : m.items ? tr("wp4.lo.77", { n1: m.items }) : tr("wp4.lo.78")} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? <>
        {node}
        <TextField label={tr("wp4.lo.79")} value={src} onChangeText={setSrc} />
        {items.map((it, i) => {
          const up = (p: Partial<typeof it>) => setItems(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
          return (
            <View key={i} style={{ gap: 6 }}>
              <TextField label={tr("wp4.lo.80")} value={it.code} onChangeText={(v) => up({ code: v })} /><TextField label={tr("wp4.lo.81")} value={it.skill} onChangeText={(v) => up({ skill: v })} />
              <TextField label={tr("wp4.lo.82")} value={String(it.max_score)} keyboardType="decimal-pad" onChangeText={(v) => up({ max_score: Number(v) || 0 })} />
              <Tog label={tr("wp4.lo.83")} on={it.mcq} set={(v) => up({ mcq: v })} />
              {it.mcq ? <><TextField label={tr("wp4.lo.84")} value={it.opts} onChangeText={(v) => up({ opts: v })} /><TextField label={tr("wp4.lo.85")} value={it.answer_key ?? ""} onChangeText={(v) => up({ answer_key: v })} /></> : null}
              <StaffActions><Button title={tr("wp4.lo.86")} variant="ghost" onPress={() => setItems(items.filter((_, j) => j !== i))} /></StaffActions>
            </View>
          );
        })}
        <StaffActions><Button title={tr("wp4.lo.87")} variant="secondary" onPress={() => setItems([...items, { code: "", skill: "", max_score: 1, mcq: false, options: [], answer_key: null, opts: "" }])} /><Button title={tr("wp4.lo.88")} disabled={busy} onPress={() => run(() => rpc("sv5_items_save", { _measure: m.id, _rev: m.rev, _source: src, _items: items.map((i) => ({ ...i, options: i.mcq ? i.opts.split(/[،,]/).map((x) => x.trim()).filter(Boolean) : [] })) }), tr("wp4.lo.89"), () => { setOpen(false); reload(); })} /></StaffActions></> : null}
    </View>
  );
}

/** CSV بسيط يدعم علامات الاقتباس. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  const t = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === "," || c === ";" || c === "\t") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; } else cur += c;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

function ImportPanel({ m, reload }: { m: MD; reload: () => void }) { const tr = useT(); const th = useTheme();
  const codes = m.item_list.map((i) => i.code);
  const [sheet, setSheet] = useState<{ name: string; data: string[][] } | null>(null); const [map, setMap] = useState<Field[]>([]); const [replace, setReplace] = useState(false);
  const [pv, setPv] = useState<Preview | null>(null); const [done, setDone] = useState<string | null>(null); const { busy, run, node } = useRunner();
  const head = sheet?.data[0] ?? []; const rows = sheet ? L.buildRows(sheet.data, 0, map) : []; const probs = sheet ? L.mapProblems(map) : [];
  const pick = () => run(async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel"], copyToCacheDirectory: true });
    if (r.canceled || !r.assets?.[0]) return;
    const a = r.assets[0]; if (/\.xlsx?$/i.test(a.name)) throw new Error(tr("wp4.lo.90"));
    const data = parseCsv(await (await fetch(a.uri)).text()); if (!data.length) throw new Error(tr("wp4.lo.91"));
    setSheet({ name: a.name, data }); setMap((data[0] ?? []).map((h) => L.guessField(String(h), codes))); setPv(null); setDone(null);
  }, tr("wp4.lo.92"));
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.lo.93")} />
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.lo.248")}</AppText>
      {node}
      <StaffActions><Button title={tr("wp4.lo.94")} disabled={busy} onPress={pick} /><Button title={tr("wp4.lo.95")} variant="secondary" onPress={() => void shareTable(tr("wp4.lo.96", { n1: m.title }), [], [...L.TEMPLATE_HEAD, ...codes], [])} /></StaffActions>
      {sheet ? <>
        <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.lo.249", { n1: sheet.name, n2: ltr(rows.length) })}</AppText>
        {head.map((h, i) => <SelectField key={i} label={tr("wp4.lo.98", { n1: String(h) || tr("wp4.lo.97", { n1: i + 1 }) })} value={map[i] ?? "skip"} options={[...Object.entries(L.FIELD_LABEL).map(([value, label]) => ({ value, label })), ...codes.map((c) => ({ value: `item:${c}`, label: tr("wp4.lo.99", { n1: c }) }))]} onChange={(v) => { setMap(map.map((x, j) => (j === i ? (v as Field) : x))); setPv(null); }} />)}
        {probs.length ? <Notice tone="error">{probs.join("\n")}</Notice> : null}
        <Tog label={tr("wp4.lo.100")} on={replace} set={(v) => { setReplace(v); setPv(null); }} yes={tr("wp4.lo.101")} no={tr("wp4.lo.102")} />
        <StaffActions><Button title={tr("wp4.lo.103")} disabled={busy || !!probs.length || !rows.length} onPress={() => run(async () => setPv(await rpc<Preview>("sv5_import_preview", { _measure: m.id, _rows: rows, _replace: replace })), tr("wp4.lo.104"))} /></StaffActions>
      </> : null}
      {pv ? (
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.lo.250", { n1: ltr(pv.summary.total), n2: ltr(pv.summary.insert), n3: ltr(pv.summary.replace), n4: ltr(pv.summary.keep), n5: ltr(pv.summary.skip), n6: ltr(pv.summary.reject), n7: ltr(pv.summary.duplicates), n8: ltr(pv.summary.warnings) })}</AppText>
          {pv.rows.slice(0, 60).map((r) => <AppText key={r.row} color={r.action === "reject" ? pk(th, "#B91C1C", th.s.danger) : th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr("wp4.lo.251", { n1: ltr(r.row), n2: r.student ?? "—", n3: r.status ? L.RES_STATUS[r.status] ?? r.status : "—", n4: r.score ?? "—", n5: r.existing ? tr("wp4.lo.105", { n1: r.existing_score ?? L.RES_STATUS[r.existing_status ?? ""] ?? "—" }) : "", n6: L.ACTION[r.action], n7: r.error ?? r.warning ? ` · ${r.error ?? r.warning}` : "" })}</AppText>)}
          {pv.rows.length > 60 ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.lo.252")}</AppText> : null}
          <StaffActions><Button title={tr("wp4.lo.106", { n1: pv.summary.insert + pv.summary.replace })} disabled={busy || pv.summary.insert + pv.summary.replace === 0} onPress={() => run(async () => { const r = await rpc<{ inserted: number; replaced: number }>("sv5_import_confirm", { _measure: m.id, _rows: rows, _replace: replace, _fp: pv.fp, _file: sheet!.name }); setDone(tr("wp4.lo.107", { n1: r.inserted, n2: r.replaced })); setPv(null); reload(); }, tr("wp4.lo.108"))} /><Button title={tr("wp4.lo.109")} variant="ghost" onPress={() => setPv(null)} /></StaffActions>
        </View>
      ) : null}
      {done ? <Notice tone="success">{done}</Notice> : null}
    </View>
  );
}

function AnalysisPanel({ m, org, onAction }: { m: MD; org: string; onAction: (id: string) => void }) { const tr = useT(); const th = useTheme();
  const [act, setAct] = useState(false); const [ms, setMs] = useState(""); const [sec, setSec] = useState("");
  const refs = useLoad(() => rpc<Refs>("sv5_refs", { _org: org }), [org]);
  const q = useLoad(() => rpc<Analysis>("sv5_analysis", { _measure: m.id, _mastery: ms || null, _section: sec || null }), [m.id, m.rev, ms, sec]);
  const secOpts = (refs.data?.sections ?? []).filter((s) => (m.section_ids.length ? m.section_ids.includes(s.id) : s.grade_id === m.grade_id && s.year_id === m.year_id));
  const a = q.data; const Tx = (n: number) => L.countText(n, a?.targeted ?? 0);
  const share = () => {
    const x = a!; const rows: (string | number)[][] = [[tr("wp4.lo.110"), Tx(x.targeted)], [tr("wp4.lo.111"), Tx(x.present)], [tr("wp4.rpt.15"), Tx(x.absent)], [tr("wp4.lo.112"), Tx(x.exempt)], [tr("wp4.lo.113"), Tx(x.missing)], [tr("wp4.lo.47"), L.meanText(x)], [tr("wp4.lo.114"), x.median ?? tr("wp4.lo.48")], [tr("wp4.lo.115"), x.present ? `${x.min} / ${x.max}` : tr("wp4.lo.48")],
      ...x.distribution.map((d) => [tr("wp4.lo.116", { n1: d.from, n2: Math.floor(d.to) }), d.n] as (string | number)[]), ...(x.mastery ? x.mastery.levels.map((l) => [tr("wp4.lo.117", { n1: l.label, n2: l.min_pct }), l.n] as (string | number)[]) : [[tr("wp4.lo.118"), tr("wp4.lo.119")] as (string | number)[]]),
      ...(x.skills ? x.skills.map((s) => [tr("wp4.lo.120", { n1: s.skill }), s.mean_pct === null ? tr("wp4.lo.48") : tr("wp4.lo.121", { n1: s.mean_pct, n2: s.students, n3: s.items })] as (string | number)[]) : [[tr("wp4.lo.122"), tr("wp4.lo.123")] as (string | number)[]])];
    return shareTable(tr("wp4.lo.124", { n1: m.title }), [tr("wp4.lo.125", { n1: L.LO_KIND[m.kind] }), tr("wp4.lo.126", { n1: m.subject }), tr("wp4.lo.127", { n1: m.grade }), sec ? tr("wp4.lo.128", { n1: secOpts.find((s) => s.id === sec)?.name ?? "" }) : tr("wp4.lo.129"), tr("wp4.lo.130", { n1: m.period_label }), tr("wp4.lo.131", { n1: m.measured_on }), tr("wp4.lo.132", { n1: m.scale_max })], [tr("wp4.lo.133"), tr("wp4.lo.134")], rows);
  };
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp4.lo.135")} />
      <SelectField label={tr("wp4.lo.136")} value={sec} options={[{ value: "", label: tr("wp4.lo.129") }, ...secOpts.map((s) => ({ value: s.id, label: s.name }))]} onChange={setSec} />
      <SelectField label={tr("wp4.lo.118")} value={ms} options={[{ value: "", label: tr("wp4.lo.137") }, ...(refs.data?.mastery ?? []).map((x) => ({ value: x.id, label: tr("wp4.lo.138", { n1: x.title, n2: x.version }) }))]} onChange={setMs} />
      {a ? <StaffActions><Button title={tr("wp4.lo.139")} variant="secondary" onPress={() => void share()} />{m.can_edit && a.present > 0 && !act ? <Button title={tr("wp4.lo.140")} onPress={() => setAct(true)} /> : null}</StaffActions> : null}
      {act && a ? <ActionForm measureId={m.id} analysis={a} mastery={ms} section={sec} onDone={(id) => { setAct(false); if (id) onAction(id); }} /> : null}
      {q.loading ? <Notice tone="info">{tr("wp4.lo.253")}</Notice> : q.error || !a ? <Notice tone="error">{tr("wp4.lo.254")}</Notice> : (
        <View style={{ gap: 8 }}>
          <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 22 }}>{tr("wp4.lo.255", { n1: ltr(Tx(a.targeted)), n2: ltr(Tx(a.present)), n3: ltr(Tx(a.absent)), n4: ltr(Tx(a.exempt)), n5: ltr(Tx(a.missing)), n6: ltr(L.meanText(a)) })}</AppText>
          {a.small_sample && a.present > 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.256", { n1: ltr(a.present) })}</AppText> : null}
          {a.outside > 0 ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.257", { n1: ltr(a.outside) })}</AppText> : null}
          {a.present > 0 ? <View style={{ gap: 4 }}><AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.lo.258")}</AppText>{a.distribution.map((d) => (
            <View key={d.from} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><AppText color={th.s.text2} style={{ fontSize: 12, width: 74 }}>{tr("wp4.lo.142", { n1: ltr(`${d.from}–${Math.floor(d.to)}`) })}</AppText><View style={{ height: 10, borderRadius: 5, backgroundColor: pk(th, "#0F766E", th.s.secondary), width: `${Math.max(d.n ? 2 : 0, (d.n / a.present) * 70)}%` }} /><AppText color={th.s.ink} style={{ fontSize: 12 }}>{ltr(d.n)}</AppText></View>))}</View> : null}
          {a.mastery ? <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.lo.259", { n1: a.mastery.title, n2: ltr(a.mastery.version), n3: ltr(a.mastery.published_at.slice(0, 10)) })}{a.mastery.levels.map((l) => tr("wp4.lo.141", { n1: l.label, n2: l.min_pct, n3: l.n })).join("\n")}</AppText> : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.260")}</AppText>}
          {a.by_section.length > 1 ? <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.lo.261")}{a.by_section.map((s) => tr("wp4.lo.143", { n1: s.section, n2: s.targeted, n3: s.present, n4: s.mean_pct === null ? tr("wp4.lo.48") : tr("wp4.lo.142", { n1: s.mean_pct }) })).join("\n")}</AppText> : null}
          {a.skills ? <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.lo.262", { n1: a.mapping ?? "" })}{a.skills.map((s) => tr("wp4.lo.144", { n1: s.skill, n2: s.mean_pct === null ? tr("wp4.lo.48") : tr("wp4.lo.142", { n1: s.mean_pct }), n3: s.students, n4: s.items })).join("\n")}</AppText> : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.263")}</AppText>}
          {a.items ? <AppText color={th.s.ink} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.lo.264")}{a.items.map((i) => tr("wp4.lo.146", { n1: i.code, n2: i.skill, n3: i.answered, n4: i.p === null ? tr("wp4.lo.48") : tr("wp4.lo.142", { n1: Math.round(i.p * 100) }), n5: i.discrimination ?? tr("wp4.lo.145"), n6: i.options ? ` · ${Object.entries(i.options).map(([o, n]) => `${o}${o === i.key ? "✓" : ""}: ${n}`).join(" ")}` : "" })).join("\n")}</AppText> : null}
        </View>
      )}
    </View>
  );
}

function ResultsPanel({ m }: { m: MD }) { const tr = useT(); const th = useTheme();
  const [open, setOpen] = useState(false);
  const q = useLoad(() => (open ? rpc<{ student: string; section: string | null; status: string; score: number | null }[]>("sv5_result_list", { _measure: m.id }) : Promise.resolve(null)), [open, m.id, m.rev]);
  return (
    <View style={{ gap: 6 }}>
      <SSection title={tr("wp4.lo.147", { n1: ltr(m.counts.targeted) })} />
      <StaffActions><Button title={open ? tr("wp4.lo.148") : tr("wp4.lo.149")} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? (!q.data?.length ? <Notice tone="info">{q.loading ? tr("wp4.evl.122") : tr("wp4.lo.150")}</Notice> : q.data.map((r, i) => <AppText key={i} color={th.s.ink} style={{ fontSize: 12.5 }}>{r.student} · {r.section ?? tr("wp4.lo.151")} · {L.RES_STATUS[r.status]} · {r.score ?? (r.status === "missing" ? tr("wp4.lo.48") : "—")}</AppText>)) : null}
    </View>
  );
}

type Pool = { students: { id: string; name: string; section_id: string | null; section: string | null; status: string; pct: number | null }[]; people: { user_id: string; name: string; role: string }[] };
const ROLE: Record<string, string> = lkMap({ principal: "wp4.lo.152", supervisor: "wp4.sup.3", teacher: "wp4.lo.153", owner: "wp4.lo.154" });

function ActionForm({ measureId, analysis, mastery, section, a, onDone }: { measureId: string; analysis?: Analysis; mastery?: string; section?: string; a?: AD; onDone: (id?: string) => void }) { const tr = useT(); const th = useTheme();
  const pool = useLoad(() => rpc<Pool>("sv5_act_students", { _measure: measureId }), [measureId]); const { busy, run, node } = useRunner();
  const [p, setP] = useState(() => ({ title: a?.title ?? "", evidence: a?.evidence ?? (analysis ? A.evidenceText(analysis as never, analysis.scale_max) : ""), target_kind: a?.target_kind ?? "measure", section_ids: a?.section_ids ?? ([] as string[]), student_ids: a?.students.map((s) => s.id) ?? ([] as string[]), goals: a?.goals ?? "", indicators: a?.indicators ?? ([{ label: "", baseline: "", target: "", unit: "" }] as Indicator[]), due_on: a?.due_on ?? "", owner_id: a?.owner_id ?? "" }));
  if (!pool.data) return <Notice tone={pool.error ? "error" : "info"}>{pool.error ? tr("wp4.lo.155") : tr("wp4.evl.122")}</Notice>;
  const secs = [...new Map(pool.data.students.filter((s) => s.section_id).map((s) => [s.section_id!, s.section ?? tr("wp4.lo.23")])).entries()];
  const miss = A.actMissing({ ...p, due_on: p.due_on || null, owner_id: p.owner_id || null });
  const setI = (i: number, k: keyof Indicator, v: string) => setP({ ...p, indicators: p.indicators.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });
  return (
    <View style={{ gap: 8 }}>
      <SSection title={a ? tr("wp4.lo.156") : tr("wp4.lo.140")} />
      {!a ? <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr("wp4.lo.265", { n1: section ? tr("wp4.lo.157") : "" })}</AppText> : null}
      {node}
      <TextField label={tr("wp4.lo.158")} value={p.title} onChangeText={(v) => setP({ ...p, title: v })} />
      <SelectField label={tr("wp4.lo.159")} value={p.owner_id} options={pool.data.people.map((x) => ({ value: x.user_id, label: `${x.name} — ${ROLE[x.role] ?? x.role}` }))} onChange={(v) => setP({ ...p, owner_id: v })} placeholder={tr("wp4.lo.14")} />
      <TextField label={tr("wp4.lo.160")} value={p.evidence} onChangeText={(v) => setP({ ...p, evidence: v })} multiline />
      <SelectField label={tr("wp4.lo.161")} value={p.target_kind} options={opts(A.TARGET)} onChange={(v) => setP({ ...p, target_kind: v })} />
      <DateField label={tr("wp4.lo.162")} value={p.due_on} onChange={(v) => setP({ ...p, due_on: v })} />
      {p.target_kind === "sections" ? secs.map(([sid, n]) => <Tog key={sid} label={n} on={p.section_ids.includes(sid)} yes={tr("wp4.lo.163")} no={tr("wp4.lo.164")} set={(on) => setP({ ...p, section_ids: on ? [...p.section_ids, sid] : p.section_ids.filter((x) => x !== sid) })} />) : null}
      {p.target_kind === "students" ? pool.data.students.map((s) => <Tog key={s.id} label={`${s.name} (${s.section ?? "—"} · ${s.pct === null ? (s.status === "absent" ? tr("wp4.rpt.15") : s.status === "exempt" ? tr("wp4.lo.112") : tr("wp4.lo.48")) : tr("wp4.lo.142", { n1: s.pct })})`} on={p.student_ids.includes(s.id)} yes={tr("wp4.lo.163")} no={tr("wp4.lo.164")} set={(on) => setP({ ...p, student_ids: on ? [...p.student_ids, s.id] : p.student_ids.filter((x) => x !== s.id) })} />) : null}
      <TextField label={tr("wp4.lo.165")} value={p.goals} onChangeText={(v) => setP({ ...p, goals: v })} multiline />
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.266")}</AppText>
      {p.indicators.map((x, i) => (
        <View key={i} style={{ gap: 6 }}>
          <TextField label={tr("wp4.lo.166", { n1: ltr(i + 1) })} value={x.label} onChangeText={(v) => setI(i, "label", v)} /><TextField label={tr("wp4.lo.167", { n1: ltr(i + 1) })} value={x.baseline} onChangeText={(v) => setI(i, "baseline", v)} />
          <TextField label={tr("wp4.lo.168", { n1: ltr(i + 1) })} value={x.target} onChangeText={(v) => setI(i, "target", v)} /><TextField label={tr("wp4.lo.169", { n1: ltr(i + 1) })} value={x.unit ?? ""} onChangeText={(v) => setI(i, "unit", v)} />
          {p.indicators.length > 1 ? <StaffActions><Button title={tr("wp4.lo.170")} variant="ghost" onPress={() => setP({ ...p, indicators: p.indicators.filter((_, j) => j !== i) })} /></StaffActions> : null}
        </View>
      ))}
      {p.indicators.length < 8 ? <StaffActions><Button title={tr("wp4.lo.171")} variant="secondary" onPress={() => setP({ ...p, indicators: [...p.indicators, { label: "", baseline: "", target: "", unit: "" }] })} /></StaffActions> : null}
      {miss.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.267", { n1: miss.join(tr("wp4.sup.41")) })}</AppText> : null}
      <StaffActions><Button title={tr("wp4.lo.58")} disabled={busy || p.title.trim().length < 3} onPress={() => run(async () => { const id = await rpc<string>("sv5_act_save", { _id: a?.id ?? null, _rev: a?.rev ?? null, _p: { ...p, measure_id: measureId, mastery_id: mastery || null, section_id: section || null } }); onDone(id); }, tr("wp4.lo.172"))} /><Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => onDone()} /></StaffActions>
    </View>
  );
}

const atone = (s: string): StaffTone => (s === "approved" || s === "done" ? "mint" : s === "needs_info" || s === "cancelled" ? "danger" : s === "submitted" || s === "running" ? "blue" : "muted");
function ActionsView({ me, list, id, open, reload }: { me: SvMe; list: Action[]; id?: string | undefined; open: (id?: string) => void; reload: () => void }) { const tr = useT(); const th = useTheme();
  const [f, setF] = useState({ status: "", school: "", impact: "", q: "" });
  if (id) return <ActionDetail id={id} onBack={() => { open(); reload(); }} />;
  const t = today();
  const rows = list.filter((a) => (!f.school || a.school_id === f.school) && (!f.status || (f.status === "overdue" ? A.overdue(a, t) : a.status === f.status)) && (!f.impact || a.impact_status === f.impact) && (!f.q || `${a.title} ${a.subject} ${a.owner ?? ""} ${a.measure.title}`.includes(f.q)));
  const filters = [f.school ? tr("wp4.lo.173", { n1: me.schools.find((s) => s.id === f.school)?.name ?? "" }) : tr("wp4.lo.4"), ...(f.status ? [tr("wp4.lo.174", { n1: f.status === "overdue" ? tr("wp4.evl.73") : A.ACT_STATUS[f.status] })] : []), ...(f.impact ? [tr("wp4.lo.175", { n1: A.IMPACT[f.impact] })] : [])];
  return (
    <>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.lo.268")}</AppText>
      <SelectField label={tr("wp4.evl.21")} value={f.school} options={[{ value: "", label: tr("wp4.lo.4") }, ...me.schools.map((s) => ({ value: s.id, label: s.name }))]} onChange={(v) => setF({ ...f, school: v })} />
      <SelectField label={tr("wp4.lo.176")} value={f.status} options={[...opts(A.ACT_STATUS, tr("wp4.lo.177")), { value: "overdue", label: tr("wp4.lo.178") }]} onChange={(v) => setF({ ...f, status: v })} />
      <SelectField label={tr("wp4.lo.179")} value={f.impact} options={opts(A.IMPACT, tr("wp4.lo.180"))} onChange={(v) => setF({ ...f, impact: v })} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder={tr("wp4.lo.181")} label={tr("wp4.lo.182")} />
      {rows.length ? <StaffActions><Button title={tr("wp4.lo.183")} variant="secondary" onPress={() => void shareTable(tr("wp4.lo.184"), filters, [tr("wp4.lo.185"), tr("wp4.evl.21"), tr("wp4.lo.20"), tr("wp4.lo.186"), tr("wp4.rpt.139"), tr("wp4.lo.162"), tr("wp4.lo.187"), tr("wp4.lo.188")], rows.map((a) => [a.title, a.school, a.subject, `${a.measure.title} (${a.measure.measured_on})`, a.owner ?? "—", a.due_on ?? "—", A.ACT_STATUS[a.status] ?? a.status, A.IMPACT[a.impact_status] ?? a.impact_status]))} /></StaffActions> : null}
      {!rows.length ? <Notice tone="info">{list.length ? tr("wp4.lo.189") : tr("wp4.lo.190")}</Notice> : rows.map((a) => (
        <StaffRow key={a.id} icon={Trophy} tone={atone(a.status)} title={a.title} onPress={() => open(a.id)} chips={[{ label: `${A.ACT_STATUS[a.status]}${A.overdue(a, t) ? tr("wp4.lo.191") : ""}`, tone: A.overdue(a, t) ? "danger" : atone(a.status) }]}
          lines={[tr("wp4.lo.192", { n1: a.school, n2: a.subject, n3: a.measure.title, n4: L.LO_KIND[a.measure.kind], n5: a.measure.measured_on }), tr("wp4.lo.194", { n1: a.owner ?? tr("wp4.lo.193"), n2: a.due_on ?? "—", n3: A.IMPACT[a.impact_status] })]} />
      ))}
    </>
  );
}

function ActionDetail({ id, onBack }: { id: string; onBack: () => void }) { const tr = useT(); const th = useTheme();
  const q = useLoad(() => rpc<AD>("sv5_act_get", { _id: id }), [id]); const ask = useStaffAsk(); const { busy, run, node } = useRunner(); const [edit, setEdit] = useState(false);
  const [imp, setImp] = useState({ measure: "", status: "", note: "", values: [] as string[] }); const [links, setLinks] = useState<Record<string, { id: string; title: string | null; status: string }[]> | null>(null);
  const back = <StaffActions><Button title={tr("wp4.lo.195")} variant="ghost" onPress={onBack} /></StaffActions>;
  if (!q.data) return <View style={{ gap: 8 }}>{back}<Notice tone={q.error ? "error" : "info"}>{q.error ? tr("wp4.lo.196") : tr("wp4.evl.122")}</Notice></View>;
  const a = q.data; const s = a.result_snapshot;
  const act = (fn: string, args: Record<string, unknown>, msg: string, after?: () => void) => run(() => rpc(fn, { _id: a.id, _rev: a.rev, ...args }), msg, () => { q.reload(); after?.(); });
  const withNote = async (fn: string, args: Record<string, unknown>, label: string, msg: string) => { const n = await ask.askText({ title: label, label, required: true, text: true }); if (n !== null) await act(fn, { ...args, _note: n }, msg); };
  const c = a.impact_snapshot?.compare;
  return (
    <View style={{ gap: 10 }}>
      {back}
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{a.title}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{tr("wp4.lo.269", { n1: A.ACT_STATUS[a.status], n2: A.overdue(a, today()) ? tr("wp4.lo.197") : "", n3: a.school, n4: a.subject, n5: a.measure.grade, n6: a.teacher ? ` · ${a.teacher}` : "", n7: a.creator, n8: a.owner ?? tr("wp4.lo.193"), n9: ltr(a.due_on ?? "—"), n10: a.review_note ? tr("wp4.lo.198", { n1: a.reviewer ?? "", n2: a.review_note }) : "" })}</AppText>
      {node}
      <StaffActions>
        {a.can_edit && !edit ? <Button title={tr("wp4.sup.105")} variant="secondary" onPress={() => setEdit(true)} /> : null}
        {a.can_edit ? <Button title={tr("wp4.sup.72")} disabled={busy || !!a.missing.length} onPress={() => act("sv5_act_submit", {}, tr("wp4.sup.47"))} /> : null}
        {a.can_review ? <><Button title={tr("wp4.evl.81")} disabled={busy} onPress={() => act("sv5_act_review", { _decision: "approve", _note: "" }, tr("wp4.lo.199"))} /><Button title={tr("wp4.lo.200")} variant="secondary" disabled={busy} onPress={() => withNote("sv5_act_review", { _decision: "return" }, tr("wp4.sup.158"), tr("wp4.lo.201"))} /></> : null}
        {a.can_progress && a.status === "approved" ? <Button title={tr("wp4.lo.202")} disabled={busy} onPress={() => act("sv5_act_progress", { _kind: "start", _note: "" }, tr("wp4.lo.203"))} /> : null}
        {a.can_progress && a.status === "running" ? <><Button title={tr("wp4.lo.204")} variant="secondary" disabled={busy} onPress={() => withNote("sv5_act_progress", { _kind: "followup" }, tr("wp4.lo.205"), tr("wp4.lo.206"))} /><Button title={tr("wp4.lo.207")} disabled={busy} onPress={() => withNote("sv5_act_progress", { _kind: "done" }, tr("wp4.lo.208"), tr("wp4.lo.209"))} /></> : null}
        {a.can_cancel ? <Button title={tr("wp4.lo.210")} variant="ghost" disabled={busy} onPress={() => withNote("sv5_act_progress", { _kind: "cancel" }, tr("wp4.lo.211"), tr("wp4.lo.212"))} /> : null}
      </StaffActions>
      {a.can_edit && a.missing.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.270", { n1: a.missing.join(tr("wp4.sup.41")) })}</AppText> : null}
      {edit ? <ActionForm measureId={a.measure_id} a={a} onDone={() => { setEdit(false); q.reload(); }} /> : null}
      <SSection title={tr("wp4.lo.213")} />
      <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{a.evidence || "—"}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr("wp4.lo.271", { n1: ltr(s.targeted), n2: ltr(s.present), n3: ltr(s.absent), n4: ltr(s.exempt), n5: ltr(s.missing), n6: s.present ? tr("wp4.lo.214", { n1: ltr(s.mean), n2: ltr(a.measure.scale_max) }) : tr("wp4.lo.48"), n7: s.small_sample ? tr("wp4.evl.61") : "", n8: A.TARGET[a.target_kind], n9: a.sections.length ? `: ${a.sections.join(tr("wp4.sup.41"))}` : "" })}{a.students.length ? `\n${a.students.map((x) => `${x.name} (${x.section ?? "—"})`).join(tr("wp4.sup.41"))}` : ""}</AppText>
      <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.lo.272", { n1: a.goals || "—" })}</AppText>
      <SSection title={tr("wp4.lo.215")} />
      {a.indicators.map((i, n) => <AppText key={n} color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.lo.273", { n1: i.label, n2: i.baseline, n3: i.unit ?? "", n4: i.target, n5: i.unit ?? "", n6: a.impact_snapshot?.values[n]?.actual || tr("wp4.lo.48") })}</AppText>)}
      <SSection title={tr("wp4.lo.216", { n1: A.IMPACT[a.impact_status] })} />
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{tr("wp4.lo.274")}</AppText>
      {c ? <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.lo.275", { n1: c.a.title, n2: c.b.title, n3: a.impact_by ?? "", n4: riyadhText(a.impact_at), n5: c.comparable ? tr("wp4.lo.218", { n1: ltr(c.point_diff), n2: c.pct_change === null ? tr("wp4.lo.217") : tr("wp4.lo.142", { n1: ltr(c.pct_change) }), n3: ltr(c.paired) }) : tr("wp4.lo.219", { n1: c.reasons.join(tr("wp4.sup.41")) }), n6: c.warnings.length ? tr("wp4.lo.220", { n1: c.warnings.join(tr("wp4.sup.41")) }) : "", n7: a.impact_note ?? "" })}</AppText> : null}
      {a.can_impact ? (
        <View style={{ gap: 8 }}>
          <SelectField label={tr("wp4.lo.221")} value={imp.measure} options={a.impact_choices.map((m) => ({ value: m.id, label: `${m.title} — ${L.LO_KIND[m.kind]} — ${m.measured_on}` }))} onChange={(v) => setImp({ ...imp, measure: v })} placeholder={tr("wp4.lo.221")} />
          <SelectField label={tr("wp4.lo.179")} value={imp.status} options={["met", "partial", "not_met", "not_comparable"].map((k) => ({ value: k, label: A.IMPACT[k]! }))} onChange={(v) => setImp({ ...imp, status: v })} placeholder={tr("wp4.lo.179")} />
          {a.indicators.map((i, n) => <TextField key={n} label={tr("wp4.lo.222", { n1: i.label })} value={imp.values[n] ?? ""} onChangeText={(v) => { const x = [...imp.values]; x[n] = v; setImp({ ...imp, values: x }); }} />)}
          <TextField label={tr("wp4.lo.223")} value={imp.note} onChangeText={(v) => setImp({ ...imp, note: v })} multiline />
          <StaffActions><Button title={tr("wp4.lo.224")} disabled={busy || !imp.measure || !imp.status} onPress={() => act("sv5_act_impact", { _measure: imp.measure, _status: imp.status, _note: imp.note, _values: imp.values }, tr("wp4.lo.225"), () => setImp({ measure: "", status: "", note: "", values: [] }))} /></StaffActions>
        </View>
      ) : null}
      <SSection title={tr("wp4.lo.226")} />
      {!a.link_list.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.lo.276")}</AppText> : a.link_list.map((l) => (
        <StaffRow key={l.id} icon={Trophy} title={`${A.LINK_KIND[l.kind]}: ${l.title ?? tr("wp4.lo.227")}`} lines={[l.by]}>
          {a.can_link ? <StaffActions><Button title={tr("wp4.lo.228")} variant="ghost" disabled={busy} onPress={() => act("sv5_act_link", { _kind: l.kind, _ref: l.ref_id, _remove: true }, tr("wp4.lo.229"))} /></StaffActions> : null}
        </StaffRow>
      ))}
      {a.can_link ? (links ? Object.keys(A.LINK_KIND).map((k) => <SelectField key={k} label={tr("wp4.lo.230", { n1: A.LINK_KIND[k] })} value="" options={(links[k] ?? []).filter((x) => !a.link_list.some((l) => l.ref_id === x.id)).map((x) => ({ value: x.id, label: x.title ?? "—" }))} onChange={(v) => { if (v) void act("sv5_act_link", { _kind: k, _ref: v, _remove: false }, tr("wp4.lo.231"), () => setLinks(null)); }} placeholder={(links[k] ?? []).length ? tr("wp4.lo.230", { n1: A.LINK_KIND[k] }) : tr("wp4.lo.232", { n1: A.LINK_KIND[k] })} />) : <StaffActions><Button title={tr("wp4.lo.233")} variant="secondary" onPress={() => run(async () => setLinks(await rpc("sv5_act_link_refs", { _id: a.id })), tr("wp4.sup.40"))} /></StaffActions>) : null}
      <SSection title={tr("wp4.lo.234", { n1: ltr(a.log.length) })} />
      {a.log.map((g, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 12 }}>{riyadhText(g.at)} · {g.by}: {A.LOG_KIND[g.kind] ?? g.kind}{g.note && !["link", "unlink"].includes(g.kind) ? ` — ${g.note}` : ""}</AppText>)}
      {ask.node}
    </View>
  );
}
