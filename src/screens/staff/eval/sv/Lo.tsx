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
import { T } from "../../../../theme/teacher";
import { ltr, shareTable } from "../kit";
import { opts, Tog } from "./ui";
import { riyadhText, type SvMe } from "./model";
import * as L from "./lomodel";
import * as A from "./actmodel";
import type { Analysis, Compare, Field, Item, Mastery, Measure, MeasureDetail as MD, Preview, Refs } from "./lomodel";
import type { Action, ActionDetail as AD, Indicator } from "./actmodel";

const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const NOTE = "النتائج من اختبارات ركاز المنشورة أو من ملفات موثقة تُدخل يدويًا (لا ربط رسمي مع نافس أو قياس). الغياب وعدم وجود نتيجة ليسا صفرًا، ولا ترتيب للمعلمين أو المدارس ولا تقييم وظيفي.";

export function LearningOutcomes({ org, me, initialView, initialId }: { org: string; me: SvMe; initialView?: L.LoView; initialId?: string }) {
  const [view, setView] = useState<L.LoView>(initialView ?? "measures"); const [id, setId] = useState<string | undefined>(initialId);
  const list = useLoad(() => rpc<Measure[]>("sv5_measure_list", { _org: org }), [org]);
  const acts = useLoad(() => (view === "actions" ? rpc<Action[]>("sv5_act_list", { _org: org }) : Promise.resolve([] as Action[])), [org, view]);
  const go = (v: L.LoView, i?: string) => { setView(v); setId(i); };
  return (
    <>
      <SChips items={(Object.keys(L.LO_VIEWS) as L.LoView[]).map((k) => ({ key: k, label: L.LO_VIEWS[k] }))} value={view} onChange={(v) => go(v as L.LoView)} label="نواتج التعلم" />
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{NOTE}</AppText>
      {list.error ? <Notice tone="error">تعذر تحميل المقاييس ضمن نطاقك</Notice> : list.loading ? <Notice tone="info">جارٍ التحميل…</Notice> : <>
        {view === "measures" ? (id ? <MeasureDetail id={id} org={org} onBack={() => { setId(undefined); list.reload(); }} onAction={(a) => go("actions", a)} /> : <Measures org={org} me={me} list={list.data ?? []} open={setId} reload={list.reload} />) : null}
        {view === "compare" ? <CompareView list={list.data ?? []} /> : null}
        {view === "mastery" ? <MasteryView org={org} me={me} /> : null}
        {view === "actions" ? (acts.loading ? <Notice tone="info">جارٍ التحميل…</Notice> : <ActionsView me={me} list={acts.data ?? []} id={id} open={setId} reload={acts.reload} />) : null}
      </>}
    </>
  );
}

function Measures({ org, me, list, open, reload }: { org: string; me: SvMe; list: Measure[]; open: (id: string) => void; reload: () => void }) {
  const [mode, setMode] = useState<"" | "file" | "test">(""); const [f, setF] = useState({ school: "", kind: "", q: "" });
  const canCreate = me.owner || me.schools.some((s) => s.principal) || me.live.length > 0;
  const rows = list.filter((m) => (!f.school || m.school_id === f.school) && (!f.kind || m.kind === f.kind) && (!f.q || `${m.title} ${m.subject} ${m.grade} ${m.teacher ?? ""}`.includes(f.q)));
  const done = (id?: string) => { setMode(""); reload(); if (id) open(id); };
  return (
    <>
      {canCreate && !mode ? <StaffActions><Button title="مقياس بنتائج من ملف" onPress={() => setMode("file")} /><Button title="تحليل اختبار في ركاز" variant="secondary" onPress={() => setMode("test")} /></StaffActions> : null}
      {mode === "file" ? <MeasureForm org={org} onDone={done} /> : null}
      {mode === "test" ? <FromTest org={org} onDone={done} /> : null}
      <SelectField label="الفرع" value={f.school} options={[{ value: "", label: "كل الفروع المتاحة" }, ...me.schools.map((s) => ({ value: s.id, label: s.name }))]} onChange={(v) => setF({ ...f, school: v })} />
      <SelectField label="نوع القياس" value={f.kind} options={opts(L.LO_KIND, "كل الأنواع")} onChange={(v) => setF({ ...f, kind: v })} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder="بحث بالعنوان أو المادة أو الصف" label="بحث المقاييس" />
      {!rows.length ? <Notice tone="info">لا مقاييس في نطاقك. أضف مقياسًا من ملف موثق أو حلّل اختبارًا منشورًا في ركاز.</Notice> : rows.map((m) => (
        <StaffRow key={m.id} icon={BarChart3} title={m.title} onPress={() => open(m.id)} chips={[{ label: L.LO_KIND[m.kind] ?? m.kind, tone: "blue" }]}
          lines={[`${m.school} · ${m.subject} · ${m.grade}${m.sections.length ? ` (${m.sections.join("، ")})` : ""} · ${m.period_label} · ${m.measured_on}`, `${L.ORIGIN[m.origin]} · الدرجة العظمى ${m.scale_max}`, `المستهدفون ${m.counts.targeted} · لهم نتيجة ${m.counts.present} · غائب ${m.counts.absent} · معفى ${m.counts.exempt} · بلا نتيجة ${m.counts.missing}`]} />
      ))}
    </>
  );
}

function MeasureForm({ org, m, onDone }: { org: string; m?: Measure | undefined; onDone: (id?: string) => void }) {
  const refs = useLoad(() => rpc<Refs>("sv5_refs", { _org: org }), [org]); const { busy, run, node } = useRunner();
  const [p, setP] = useState(() => ({ school_id: m?.school_id ?? "", kind: m?.kind ?? "", title: m?.title ?? "", source_note: m?.source_note ?? "", measured_on: m?.measured_on ?? "", year_id: m?.year_id ?? "", term_id: m?.term_id ?? "", period_label: m?.period_label ?? "", grade_id: m?.grade_id ?? "", section_ids: m?.section_ids ?? ([] as string[]), subject_id: m?.subject_id ?? "", course_id: m?.course_id ?? "", scale_max: m ? String(m.scale_max) : "", scale_note: m?.scale_note ?? "" }));
  if (!refs.data) return <Notice tone={refs.error ? "error" : "info"}>{refs.error ? "تعذر تحميل المراجع" : "جارٍ التحميل…"}</Notice>;
  const r = refs.data; const sch = p.school_id || (r.schools.length === 1 ? r.schools[0]!.id : ""); const by = <X extends { school_id: string }>(xs: X[]) => xs.filter((x) => x.school_id === sch);
  const set = (k: keyof typeof p, v: unknown) => setP((x) => ({ ...x, [k]: v }));
  const secs = by(r.sections).filter((s) => s.grade_id === p.grade_id && s.year_id === p.year_id);
  const courses = by(r.courses).filter((c) => c.subject_id === p.subject_id && (!p.section_ids.length || p.section_ids.includes(c.section_id)));
  const locked = !!m && m.counts.present + m.counts.absent + m.counts.exempt > 0;
  return (
    <View style={{ gap: 8 }}>
      <SSection title={m ? "تعديل بيانات المقياس" : "مقياس جديد بنتائج من ملف موثق"} />
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>المقياس على مستوى الصف كله لمدير الفرع أو المالك أو مشرف أُسندت إليه المادة؛ المشرف المسند إليه معلمون يختار مقرر المعلم.</AppText>
      {node}
      {!m ? <SelectField label="الفرع" value={sch} options={r.schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => setP({ ...p, school_id: v, grade_id: "", section_ids: [], subject_id: "", course_id: "", year_id: "", term_id: "" })} placeholder="اختر" /> : null}
      <SelectField label="نوع القياس" value={p.kind} options={opts(L.LO_KIND)} onChange={(v) => set("kind", v)} placeholder="اختر" />
      <TextField label="العنوان" value={p.title} onChangeText={(v) => set("title", v)} />
      <TextField label="مصدر البيانات (الملف أو الجهة)" value={p.source_note} onChangeText={(v) => set("source_note", v)} />
      <DateField label="تاريخ القياس" value={p.measured_on} onChange={(v) => set("measured_on", v)} />
      <SelectField label="العام الدراسي" value={p.year_id} options={by(r.years).map((y) => ({ value: y.id, label: y.name }))} onChange={(v) => setP({ ...p, year_id: v, term_id: "", section_ids: [] })} placeholder="اختر" />
      <SelectField label="الفصل الدراسي (اختياري)" value={p.term_id} options={[{ value: "", label: "—" }, ...by(r.terms).filter((t) => t.year_id === p.year_id).map((t) => ({ value: t.id, label: t.name }))]} onChange={(v) => set("term_id", v)} />
      <TextField label="الفترة (مثال: بداية الفصل)" value={p.period_label} onChangeText={(v) => set("period_label", v)} />
      <SelectField label="الصف" value={p.grade_id} options={by(r.grades).map((g) => ({ value: g.id, label: `${g.stage} — ${g.name}` }))} onChange={(v) => setP({ ...p, grade_id: v, section_ids: [] })} placeholder="اختر" />
      <SelectField label="المادة" value={p.subject_id} options={by(r.subjects).map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => setP({ ...p, subject_id: v, course_id: "" })} placeholder="اختر" />
      <SelectField label="المقرر والمعلم (اختياري)" value={p.course_id} options={[{ value: "", label: "على مستوى الصف" }, ...courses.map((c) => ({ value: c.id, label: `${secs.find((s) => s.id === c.section_id)?.name ?? "فصل"} — ${c.teacher ?? "بلا معلم"}` }))]} onChange={(v) => set("course_id", v)} />
      <TextField label="الدرجة العظمى لسلم القياس" value={p.scale_max} onChangeText={(v) => set("scale_max", v)} keyboardType="decimal-pad" editable={!locked} />
      <TextField label="ملاحظة على السلم (اختياري)" value={p.scale_note} onChangeText={(v) => set("scale_note", v)} />
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>الفصول (اتركها كلها غير محددة لكل فصول الصف)</AppText>
      {secs.length ? secs.map((s) => <Tog key={s.id} label={s.name} on={p.section_ids.includes(s.id)} yes="محدد" no="غير محدد" set={(on) => set("section_ids", on ? [...p.section_ids, s.id] : p.section_ids.filter((x) => x !== s.id))} />) : <AppText color={T.text2} style={{ fontSize: 12.5 }}>اختر العام والصف أولًا</AppText>}
      <StaffActions><Button title="حفظ" disabled={busy} onPress={() => run(async () => { const id = await rpc<string>("sv5_measure_save", { _id: m?.id ?? null, _rev: m?.rev ?? null, _p: { ...p, school_id: sch } }); onDone(id); }, "حُفظ المقياس")} /><Button title="إلغاء" variant="ghost" onPress={() => onDone()} /></StaffActions>
    </View>
  );
}

function FromTest({ org, onDone }: { org: string; onDone: (id?: string) => void }) {
  const refs = useLoad(() => rpc<Refs>("sv5_refs", { _org: org }), [org]); const [p, setP] = useState({ hw: "", kind: "school", period: "" }); const { busy, run, node } = useRunner();
  const tests = (refs.data?.tests ?? []).filter((t) => !t.used);
  return (
    <View style={{ gap: 8 }}>
      <SSection title="تحليل اختبار منشور في ركاز" />
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>تُقرأ الدرجات المنشورة من الاختبار نفسه ولا تُنسخ؛ لا سجل درجات موازٍ.</AppText>{node}
      {!tests.length ? <Notice tone="info">لا اختبارات منشورة متاحة في نطاقك</Notice> : <>
        <SelectField label="الاختبار" value={p.hw} options={tests.map((t) => ({ value: t.id, label: `${t.title} (من ${t.max_score})` }))} onChange={(v) => setP({ ...p, hw: v })} placeholder="اختر الاختبار" />
        <SelectField label="نوع الاختبار" value={p.kind} options={["school", "diagnostic", "formative", "final"].map((k) => ({ value: k, label: L.LO_KIND[k]! }))} onChange={(v) => setP({ ...p, kind: v })} />
        <TextField label="الفترة" value={p.period} onChangeText={(v) => setP({ ...p, period: v })} /></>}
      <StaffActions><Button title="إضافة" disabled={busy || !p.hw} onPress={() => run(async () => { const id = await rpc<string>("sv5_measure_from_test", { _homework: p.hw, _kind: p.kind, _period: p.period }); onDone(id); }, "أضيف الاختبار للتحليل")} /><Button title="إلغاء" variant="ghost" onPress={() => onDone()} /></StaffActions>
    </View>
  );
}

function CompareView({ list }: { list: Measure[] }) {
  const [a, setA] = useState(""); const [b, setB] = useState(""); const [res, setRes] = useState<Compare | null>(null); const { busy, run, node } = useRunner();
  const o = list.map((m) => ({ value: m.id, label: `${m.title} — ${L.LO_KIND[m.kind]} — ${m.measured_on}` }));
  return (
    <>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>تُرفض المقارنة إذا اختلفت المادة أو سلم الدرجات أو نوع الاختبار المعياري. الفرق بالدرجات والتغير النسبي يُعرضان منفصلين، مع فروق المشاركين.</AppText>
      {node}
      <SelectField label="القياس الأول (الأقدم)" value={a} options={o} onChange={setA} placeholder="اختر" /><SelectField label="القياس الثاني" value={b} options={o} onChange={setB} placeholder="اختر" />
      <StaffActions><Button title="قارن" disabled={!a || !b || busy} onPress={() => run(async () => setRes(await rpc<Compare>("sv5_compare", { _a: a, _b: b })), "تمت المقارنة")} /></StaffActions>
      {res ? (
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={res.comparable ? T.ink : "#B91C1C"} style={{ fontSize: 14 }}>{res.comparable ? "القياسان قابلان للمقارنة مع التحفظات أدناه" : "لا تصح المقارنة بين هذين القياسين"}</AppText>
          {res.reasons.map((x) => <AppText key={x} color={T.ink} style={{ fontSize: 13 }}>• {x}</AppText>)}
          {([["النوع", L.LO_KIND[res.a.kind], L.LO_KIND[res.b.kind]], ["التاريخ والفترة", `${res.a.measured_on} · ${res.a.period}`, `${res.b.measured_on} · ${res.b.period}`], ["الدرجة العظمى", res.a.scale_max, res.b.scale_max], ["عدد من لهم نتيجة", res.a.present, res.b.present], ["المتوسط", res.a.mean ?? "لم يُقس", res.b.mean ?? "لم يُقس"]] as const).map(([l, x, y]) => <AppText key={l} color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{l}: {res.a.title} ← {ltr(String(x))} · {res.b.title} ← {ltr(String(y))}</AppText>)}
          {res.comparable ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>الفرق بالدرجات (الثاني − الأول): {ltr(res.point_diff)} درجة{"\n"}التغير النسبي في المتوسط: {ltr(L.pctChangeText(res))}{"\n"}الطلاب المشتركون في القياسين: {ltr(res.paired)}{res.paired_point_diff !== null ? ` — متوسط فرقهم ${ltr(res.paired_point_diff)} درجة` : ""}</AppText> : null}
          {res.warnings.length ? <Notice tone="info">{`تحفظات:\n${res.warnings.join("\n")}`}</Notice> : null}
        </View>
      ) : null}
    </>
  );
}

function MasteryView({ org, me }: { org: string; me: SvMe }) {
  const q = useLoad(() => rpc<Mastery[]>("sv5_mastery_list", { _org: org }), [org]); const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<{ id?: string; rev?: number; from?: string; title: string; note: string; levels: { label: string; min_pct: string }[] } | null>(null);
  const canDraft = me.owner || me.schools.some((s) => s.principal);
  return (
    <>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>حدود الإتقان تعتمدها المؤسسة: يقترحها المالك أو مدير فرع، وينشرها المالك (لا ينشر أحد ما كتبه). المنشور لا يُعدّل، وأي تغيير إصدار جديد مؤرخ، والتقارير السابقة تبقى على إصدارها. لا أوزان.</AppText>
      {node}
      {canDraft && !edit ? <StaffActions><Button title="مسودة مستويات" onPress={() => setEdit({ title: "", note: "", levels: [{ label: "متقن", min_pct: "" }, { label: "", min_pct: "0" }] })} /></StaffActions> : null}
      {edit ? (
        <View style={{ gap: 8 }}>
          <TextField label="العنوان" value={edit.title} onChangeText={(v) => setEdit({ ...edit, title: v })} />
          {edit.levels.map((l, i) => (
            <View key={i} style={{ gap: 6 }}>
              <TextField label={`اسم المستوى ${ltr(i + 1)}`} value={l.label} onChangeText={(v) => setEdit({ ...edit, levels: edit.levels.map((x, j) => (j === i ? { ...x, label: v } : x)) })} />
              <TextField label={`الحد الأدنى ٪ للمستوى ${ltr(i + 1)}`} value={l.min_pct} keyboardType="decimal-pad" onChangeText={(v) => setEdit({ ...edit, levels: edit.levels.map((x, j) => (j === i ? { ...x, min_pct: v } : x)) })} />
              {edit.levels.length > 2 ? <StaffActions><Button title="حذف المستوى" variant="ghost" onPress={() => setEdit({ ...edit, levels: edit.levels.filter((_, j) => j !== i) })} /></StaffActions> : null}
            </View>
          ))}
          {edit.levels.length < 6 ? <StaffActions><Button title="إضافة مستوى" variant="secondary" onPress={() => setEdit({ ...edit, levels: [...edit.levels, { label: "", min_pct: "" }] })} /></StaffActions> : null}
          <TextField label="مرجع القرار أو ملاحظة" value={edit.note} onChangeText={(v) => setEdit({ ...edit, note: v })} />
          <StaffActions><Button title="حفظ المسودة" disabled={busy} onPress={() => run(() => rpc("sv5_mastery_save", { _org: org, _id: edit.id ?? null, _rev: edit.rev ?? null, _title: edit.title, _note: edit.note, _from: edit.from ?? null, _levels: edit.levels.map((l) => ({ label: l.label, min_pct: Number(l.min_pct) })) }), "حُفظت المسودة", () => { setEdit(null); q.reload(); })} /><Button title="إلغاء" variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
        </View>
      ) : null}
      {!(q.data ?? []).length ? <Notice tone="info">لا مستويات إتقان بعد. بدونها يُعرض التوزيع فقط دون تصنيف إتقان.</Notice> : (q.data ?? []).map((x) => (
        <StaffRow key={x.id} icon={Layers} tone={x.status === "published" ? "mint" : "muted"} title={x.title} chips={[{ label: x.status === "published" ? `منشور — إصدار ${x.version}` : x.status === "retired" ? `إصدار سابق ${x.version}` : `مسودة — إصدار ${x.version}`, tone: x.status === "published" ? "mint" : "muted" }]}
          lines={[...x.levels.map((l) => `${l.label}: من ${l.min_pct}٪`), `كتبها ${x.creator}${x.publisher ? ` · نشرها ${x.publisher} في ${x.published_at?.slice(0, 10)}` : ""}`]}>
          <StaffActions>
            {x.status === "draft" && canDraft ? <Button title="تعديل" variant="secondary" onPress={() => setEdit({ id: x.id, rev: x.rev!, title: x.title, note: x.note ?? "", levels: x.levels.map((l) => ({ label: l.label, min_pct: String(l.min_pct) })) })} /> : null}
            {x.can_publish ? <Button title="نشر للمؤسسة" disabled={busy} onPress={() => run(() => rpc("sv5_mastery_publish", { _id: x.id, _rev: x.rev }), "نُشرت مستويات الإتقان", q.reload)} /> : null}
            {x.status === "published" && canDraft ? <Button title="إصدار جديد" variant="secondary" onPress={() => setEdit({ from: x.id, title: x.title, note: "", levels: x.levels.map((l) => ({ label: l.label, min_pct: String(l.min_pct) })) })} /> : null}
          </StaffActions>
        </StaffRow>
      ))}
    </>
  );
}

function MeasureDetail({ id, org, onBack, onAction }: { id: string; org: string; onBack: () => void; onAction: (id: string) => void }) {
  const q = useLoad(() => rpc<MD>("sv5_measure_get", { _id: id }), [id]); const [editing, setEditing] = useState(false);
  const back = <StaffActions><Button title="كل المقاييس" variant="ghost" onPress={onBack} /></StaffActions>;
  if (!q.data) return <View style={{ gap: 8 }}>{back}<Notice tone={q.error ? "error" : "info"}>{q.error ? "تعذر فتح المقياس ضمن نطاقك" : "جارٍ التحميل…"}</Notice></View>;
  const m = q.data;
  return (
    <View style={{ gap: 10 }}>
      {back}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17 }}>{m.title} · {L.LO_KIND[m.kind]}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 21 }}>الفرع: {m.school}{"\n"}المصدر: {L.ORIGIN[m.origin]} — {m.source_note}{"\n"}التاريخ: {ltr(m.measured_on)} · العام والفصل: {m.year}{m.term ? ` · ${m.term}` : ""} · الفترة: {m.period_label}{"\n"}المرحلة والصف: {m.stage ?? ""} — {m.grade} · الفصول: {m.sections.length ? m.sections.join("، ") : "كل فصول الصف"}{"\n"}المادة: {m.subject} · المعلم: {m.teacher ?? "على مستوى الصف"}{"\n"}سلم القياس: من {ltr(m.scale_max)}{m.scale_note ? ` (${m.scale_note})` : ""} · أنشأه {m.creator}</AppText>
      {m.can_edit && m.origin === "external" && !editing ? <StaffActions><Button title="تعديل البيانات" variant="secondary" onPress={() => setEditing(true)} /></StaffActions> : null}
      {editing ? <MeasureForm org={org} m={m} onDone={() => { setEditing(false); q.reload(); }} /> : null}
      {m.origin === "external" && m.can_edit ? <ItemsEditor m={m} reload={q.reload} /> : null}
      {m.origin === "external" && m.can_edit ? <ImportPanel m={m} reload={q.reload} /> : null}
      <AnalysisPanel m={m} org={org} onAction={onAction} />
      <ResultsPanel m={m} />
      {m.imports.length ? <View style={{ gap: 3 }}><SSection title={`سجل الاستيراد (${ltr(m.imports.length)})`} />{m.imports.map((x, i) => <AppText key={i} color={T.text2} style={{ fontSize: 12 }}>{x.at.slice(0, 16).replace("T", " ")} · {x.file} · {x.by}: {x.total} صف، أضيف {x.imported}، استُبدل {x.replaced}، رُفض {x.failed} (منها مكرر {x.duplicates})، موجود مسبقًا {x.existing}</AppText>)}</View> : null}
    </View>
  );
}

function ItemsEditor({ m, reload }: { m: MD; reload: () => void }) {
  const [open, setOpen] = useState(false); const [src, setSrc] = useState(m.items_source ?? ""); const { busy, run, node } = useRunner();
  const [items, setItems] = useState<(Item & { opts: string })[]>(() => m.item_list.map((i) => ({ ...i, opts: i.options.join("،") })));
  return (
    <View style={{ gap: 8 }}>
      <SSection title="ربط الأسئلة بالمهارات" />
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{m.items_source ? `المصدر: ${m.items_source}` : "لا ربط موثق؛ لن يُعرض تحليل مهارات أو أسئلة. لا تُستنتج المهارات من عنوان الاختبار."}</AppText>
      <StaffActions><Button title={open ? "إغلاق" : m.items ? `تعديل (${m.items} سؤال)` : "إضافة ربط موثق"} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? <>
        {node}
        <TextField label="مصدر الربط الموثق (جدول المواصفات أو دليل الاختبار)" value={src} onChangeText={setSrc} />
        {items.map((it, i) => {
          const up = (p: Partial<typeof it>) => setItems(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
          return (
            <View key={i} style={{ gap: 6 }}>
              <TextField label="رمز السؤال" value={it.code} onChangeText={(v) => up({ code: v })} /><TextField label="المهارة/ناتج التعلم" value={it.skill} onChangeText={(v) => up({ skill: v })} />
              <TextField label="درجة السؤال" value={String(it.max_score)} keyboardType="decimal-pad" onChangeText={(v) => up({ max_score: Number(v) || 0 })} />
              <Tog label="اختيار من متعدد" on={it.mcq} set={(v) => up({ mcq: v })} />
              {it.mcq ? <><TextField label="الخيارات (أ،ب،ج،د)" value={it.opts} onChangeText={(v) => up({ opts: v })} /><TextField label="الإجابة الصحيحة" value={it.answer_key ?? ""} onChangeText={(v) => up({ answer_key: v })} /></> : null}
              <StaffActions><Button title="حذف السؤال" variant="ghost" onPress={() => setItems(items.filter((_, j) => j !== i))} /></StaffActions>
            </View>
          );
        })}
        <StaffActions><Button title="سؤال" variant="secondary" onPress={() => setItems([...items, { code: "", skill: "", max_score: 1, mcq: false, options: [], answer_key: null, opts: "" }])} /><Button title="حفظ الربط" disabled={busy} onPress={() => run(() => rpc("sv5_items_save", { _measure: m.id, _rev: m.rev, _source: src, _items: items.map((i) => ({ ...i, options: i.mcq ? i.opts.split(/[،,]/).map((x) => x.trim()).filter(Boolean) : [] })) }), "حُفظ ربط الأسئلة", () => { setOpen(false); reload(); })} /></StaffActions></> : null}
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

function ImportPanel({ m, reload }: { m: MD; reload: () => void }) {
  const codes = m.item_list.map((i) => i.code);
  const [sheet, setSheet] = useState<{ name: string; data: string[][] } | null>(null); const [map, setMap] = useState<Field[]>([]); const [replace, setReplace] = useState(false);
  const [pv, setPv] = useState<Preview | null>(null); const [done, setDone] = useState<string | null>(null); const { busy, run, node } = useRunner();
  const head = sheet?.data[0] ?? []; const rows = sheet ? L.buildRows(sheet.data, 0, map) : []; const probs = sheet ? L.mapProblems(map) : [];
  const pick = () => run(async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel"], copyToCacheDirectory: true });
    if (r.canceled || !r.assets?.[0]) return;
    const a = r.assets[0]; if (/\.xlsx?$/i.test(a.name)) throw new Error("ملفات Excel تحتاج مكتبة غير متاحة في التطبيق؛ احفظ الملف بصيغة CSV ثم اخترْه.");
    const data = parseCsv(await (await fetch(a.uri)).text()); if (!data.length) throw new Error("الملف فارغ");
    setSheet({ name: a.name, data }); setMap((data[0] ?? []).map((h) => L.guessField(String(h), codes))); setPv(null); setDone(null);
  }, "قُرئ الملف");
  return (
    <View style={{ gap: 8 }}>
      <SSection title="استيراد النتائج من ملف CSV" />
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>يُطابق الطالب برقم الهوية أو رقم سي سمارت فقط (الاسم للتحقق). الغائب يُكتب «غائب» بلا درجة، والخلية الفارغة تبقى «لم يُقس» وليست صفرًا. لا يُكتب شيء قبل المعاينة والتأكيد. للتجربة استخدم بيانات اصطناعية فقط. صيغة Excel (xlsx) غير مدعومة في التطبيق.</AppText>
      {node}
      <StaffActions><Button title="اختيار ملف CSV" disabled={busy} onPress={pick} /><Button title="قالب الأعمدة" variant="secondary" onPress={() => void shareTable(`قالب-نتائج-${m.title}`, [], [...L.TEMPLATE_HEAD, ...codes], [])} /></StaffActions>
      {sheet ? <>
        <AppText color={T.ink} style={{ fontSize: 13 }}>{sheet.name}: {ltr(rows.length)} صف بيانات</AppText>
        {head.map((h, i) => <SelectField key={i} label={`دور العمود: ${String(h) || `عمود ${i + 1}`}`} value={map[i] ?? "skip"} options={[...Object.entries(L.FIELD_LABEL).map(([value, label]) => ({ value, label })), ...codes.map((c) => ({ value: `item:${c}`, label: `السؤال ${c}` }))]} onChange={(v) => { setMap(map.map((x, j) => (j === i ? (v as Field) : x))); setPv(null); }} />)}
        {probs.length ? <Notice tone="error">{probs.join("\n")}</Notice> : null}
        <Tog label="استبدال النتائج الموجودة مسبقًا (يُحفظ السابق في السجل)" on={replace} set={(v) => { setReplace(v); setPv(null); }} yes="استبدال" no="إبقاء" />
        <StaffActions><Button title="معاينة وفحص الصفوف" disabled={busy || !!probs.length || !rows.length} onPress={() => run(async () => setPv(await rpc<Preview>("sv5_import_preview", { _measure: m.id, _rows: rows, _replace: replace })), "تمت المعاينة")} /></StaffActions>
      </> : null}
      {pv ? (
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>المعاينة: {ltr(pv.summary.total)} صف — سيُضاف {ltr(pv.summary.insert)}، سيُستبدل {ltr(pv.summary.replace)}، موجود ويبقى {ltr(pv.summary.keep)}، بلا نتيجة {ltr(pv.summary.skip)}، مرفوض {ltr(pv.summary.reject)} (مكرر {ltr(pv.summary.duplicates)})، تنبيهات {ltr(pv.summary.warnings)}</AppText>
          {pv.rows.slice(0, 60).map((r) => <AppText key={r.row} color={r.action === "reject" ? "#B91C1C" : T.text2} style={{ fontSize: 12, lineHeight: 19 }}>صف {ltr(r.row)} · {r.student ?? "—"} · {r.status ? L.RES_STATUS[r.status] ?? r.status : "—"} · {r.score ?? "—"}{r.existing ? ` (السابق: ${r.existing_score ?? L.RES_STATUS[r.existing_status ?? ""] ?? "—"})` : ""} · {L.ACTION[r.action]}{r.error ?? r.warning ? ` · ${r.error ?? r.warning}` : ""}</AppText>)}
          {pv.rows.length > 60 ? <AppText color={T.text2} style={{ fontSize: 12 }}>تُعرض أول 60 صفًا؛ الأرقام أعلاه تشمل الكل.</AppText> : null}
          <StaffActions><Button title={`تأكيد استيراد الصفوف الصالحة (${pv.summary.insert + pv.summary.replace})`} disabled={busy || pv.summary.insert + pv.summary.replace === 0} onPress={() => run(async () => { const r = await rpc<{ inserted: number; replaced: number }>("sv5_import_confirm", { _measure: m.id, _rows: rows, _replace: replace, _fp: pv.fp, _file: sheet!.name }); setDone(`اكتمل الاستيراد: أضيف ${r.inserted}، استُبدل ${r.replaced}. الصفوف المرفوضة لم تُكتب.`); setPv(null); reload(); }, "اكتمل الاستيراد")} /><Button title="تصحيح الربط" variant="ghost" onPress={() => setPv(null)} /></StaffActions>
        </View>
      ) : null}
      {done ? <Notice tone="success">{done}</Notice> : null}
    </View>
  );
}

function AnalysisPanel({ m, org, onAction }: { m: MD; org: string; onAction: (id: string) => void }) {
  const [act, setAct] = useState(false); const [ms, setMs] = useState(""); const [sec, setSec] = useState("");
  const refs = useLoad(() => rpc<Refs>("sv5_refs", { _org: org }), [org]);
  const q = useLoad(() => rpc<Analysis>("sv5_analysis", { _measure: m.id, _mastery: ms || null, _section: sec || null }), [m.id, m.rev, ms, sec]);
  const secOpts = (refs.data?.sections ?? []).filter((s) => (m.section_ids.length ? m.section_ids.includes(s.id) : s.grade_id === m.grade_id && s.year_id === m.year_id));
  const a = q.data; const Tx = (n: number) => L.countText(n, a?.targeted ?? 0);
  const share = () => {
    const x = a!; const rows: (string | number)[][] = [["المستهدفون", Tx(x.targeted)], ["لهم نتيجة", Tx(x.present)], ["غائب", Tx(x.absent)], ["معفى", Tx(x.exempt)], ["بلا نتيجة (لم يُقس)", Tx(x.missing)], ["المتوسط", L.meanText(x)], ["الوسيط", x.median ?? "لم يُقس"], ["أدنى/أعلى", x.present ? `${x.min} / ${x.max}` : "لم يُقس"],
      ...x.distribution.map((d) => [`النسبة ${d.from}–${Math.floor(d.to)}٪`, d.n] as (string | number)[]), ...(x.mastery ? x.mastery.levels.map((l) => [`${l.label} (من ${l.min_pct}٪)`, l.n] as (string | number)[]) : [["مستويات الإتقان", "لم تُختر مستويات منشورة"] as (string | number)[]]),
      ...(x.skills ? x.skills.map((s) => [`مهارة: ${s.skill}`, s.mean_pct === null ? "لم يُقس" : `${s.mean_pct}٪ (${s.students} طالب، ${s.items} سؤال)`] as (string | number)[]) : [["المهارات", "لا ربط موثق للأسئلة"] as (string | number)[]])];
    return shareTable(`تحليل نتائج: ${m.title}`, [`النوع: ${L.LO_KIND[m.kind]}`, `المادة: ${m.subject}`, `الصف: ${m.grade}`, sec ? `الفصل: ${secOpts.find((s) => s.id === sec)?.name ?? ""}` : "كل الفصول", `الفترة: ${m.period_label}`, `التاريخ: ${m.measured_on}`, `سلم الدرجات من ${m.scale_max}`], ["المؤشر", "القيمة"], rows);
  };
  return (
    <View style={{ gap: 8 }}>
      <SSection title="التحليل" />
      <SelectField label="الفصل" value={sec} options={[{ value: "", label: "كل الفصول" }, ...secOpts.map((s) => ({ value: s.id, label: s.name }))]} onChange={setSec} />
      <SelectField label="مستويات الإتقان" value={ms} options={[{ value: "", label: "بلا مستويات إتقان" }, ...(refs.data?.mastery ?? []).map((x) => ({ value: x.id, label: `${x.title} (إصدار ${x.version})` }))]} onChange={setMs} />
      {a ? <StaffActions><Button title="مشاركة التحليل" variant="secondary" onPress={() => void share()} />{m.can_edit && a.present > 0 && !act ? <Button title="إجراء تحسين من هذه النتيجة" onPress={() => setAct(true)} /> : null}</StaffActions> : null}
      {act && a ? <ActionForm measureId={m.id} analysis={a} mastery={ms} section={sec} onDone={(id) => { setAct(false); if (id) onAction(id); }} /> : null}
      {q.loading ? <Notice tone="info">جارٍ التحليل…</Notice> : q.error || !a ? <Notice tone="error">تعذر تحميل التحليل</Notice> : (
        <View style={{ gap: 8 }}>
          <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 22 }}>المستهدفون: {ltr(Tx(a.targeted))} · لهم نتيجة: {ltr(Tx(a.present))} · غائب: {ltr(Tx(a.absent))} · معفى: {ltr(Tx(a.exempt))} · لم يُقس: {ltr(Tx(a.missing))}{"\n"}المتوسط: {ltr(L.meanText(a))}</AppText>
          {a.small_sample && a.present > 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>عينة صغيرة ({ltr(a.present)} أقل من 30): تُقرأ النسب بحذر، ولا يُحسب مؤشر التمييز للأسئلة.</AppText> : null}
          {a.outside > 0 ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{ltr(a.outside)} نتيجة لطلاب لم يعودوا ضمن فصول المقياس (محفوظة ومحسوبة).</AppText> : null}
          {a.present > 0 ? <View style={{ gap: 4 }}><AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>توزيع النسب المئوية</AppText>{a.distribution.map((d) => (
            <View key={d.from} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><AppText color={T.text2} style={{ fontSize: 12, width: 74 }}>{ltr(`${d.from}–${Math.floor(d.to)}`)}٪</AppText><View style={{ height: 10, borderRadius: 5, backgroundColor: "#0F766E", width: `${Math.max(d.n ? 2 : 0, (d.n / a.present) * 70)}%` }} /><AppText color={T.ink} style={{ fontSize: 12 }}>{ltr(d.n)}</AppText></View>))}</View> : null}
          {a.mastery ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>مستويات الإتقان: {a.mastery.title} — إصدار {ltr(a.mastery.version)} منشور {ltr(a.mastery.published_at.slice(0, 10))}{"\n"}{a.mastery.levels.map((l) => `${l.label} (من ${l.min_pct}٪): ${l.n}`).join("\n")}</AppText> : <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا مستويات إتقان مختارة؛ يُعرض التوزيع فقط.</AppText>}
          {a.by_section.length > 1 ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>حسب الفصل:{"\n"}{a.by_section.map((s) => `${s.section}: مستهدفون ${s.targeted}، لهم نتيجة ${s.present}، المتوسط ${s.mean_pct === null ? "لم يُقس" : `${s.mean_pct}٪`}`).join("\n")}</AppText> : null}
          {a.skills ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>المهارات (حسب الربط الموثق: {a.mapping}):{"\n"}{a.skills.map((s) => `${s.skill}: ${s.mean_pct === null ? "لم يُقس" : `${s.mean_pct}٪`} — ${s.students} طالب أجابوا، ${s.items} سؤال`).join("\n")}</AppText> : <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا تحليل مهارات: لا يوجد ربط موثق للأسئلة.</AppText>}
          {a.items ? <AppText color={T.ink} style={{ fontSize: 12.5, lineHeight: 20 }}>تحليل الأسئلة:{"\n"}{a.items.map((i) => `${i.code} · ${i.skill} · أجاب ${i.answered} · ${i.p === null ? "لم يُقس" : `${Math.round(i.p * 100)}٪`} · التمييز: ${i.discrimination ?? "العينة لا تكفي"}${i.options ? ` · ${Object.entries(i.options).map(([o, n]) => `${o}${o === i.key ? "✓" : ""}: ${n}`).join(" ")}` : ""}`).join("\n")}</AppText> : null}
        </View>
      )}
    </View>
  );
}

function ResultsPanel({ m }: { m: MD }) {
  const [open, setOpen] = useState(false);
  const q = useLoad(() => (open ? rpc<{ student: string; section: string | null; status: string; score: number | null }[]>("sv5_result_list", { _measure: m.id }) : Promise.resolve(null)), [open, m.id, m.rev]);
  return (
    <View style={{ gap: 6 }}>
      <SSection title={`نتائج الطلاب (${ltr(m.counts.targeted)})`} />
      <StaffActions><Button title={open ? "إخفاء النتائج" : "عرض النتائج"} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? (!q.data?.length ? <Notice tone="info">{q.loading ? "جارٍ التحميل…" : "لا طلاب مستهدفون"}</Notice> : q.data.map((r, i) => <AppText key={i} color={T.ink} style={{ fontSize: 12.5 }}>{r.student} · {r.section ?? "خارج الفصول الحالية"} · {L.RES_STATUS[r.status]} · {r.score ?? (r.status === "missing" ? "لم يُقس" : "—")}</AppText>)) : null}
    </View>
  );
}

type Pool = { students: { id: string; name: string; section_id: string | null; section: string | null; status: string; pct: number | null }[]; people: { user_id: string; name: string; role: string }[] };
const ROLE: Record<string, string> = { principal: "مدير الفرع", supervisor: "مشرف", teacher: "معلم المقرر", owner: "المالك" };

function ActionForm({ measureId, analysis, mastery, section, a, onDone }: { measureId: string; analysis?: Analysis; mastery?: string; section?: string; a?: AD; onDone: (id?: string) => void }) {
  const pool = useLoad(() => rpc<Pool>("sv5_act_students", { _measure: measureId }), [measureId]); const { busy, run, node } = useRunner();
  const [p, setP] = useState(() => ({ title: a?.title ?? "", evidence: a?.evidence ?? (analysis ? A.evidenceText(analysis as never, analysis.scale_max) : ""), target_kind: a?.target_kind ?? "measure", section_ids: a?.section_ids ?? ([] as string[]), student_ids: a?.students.map((s) => s.id) ?? ([] as string[]), goals: a?.goals ?? "", indicators: a?.indicators ?? ([{ label: "", baseline: "", target: "", unit: "" }] as Indicator[]), due_on: a?.due_on ?? "", owner_id: a?.owner_id ?? "" }));
  if (!pool.data) return <Notice tone={pool.error ? "error" : "info"}>{pool.error ? "تعذر تحميل الطلاب والمسؤولين" : "جارٍ التحميل…"}</Notice>;
  const secs = [...new Map(pool.data.students.filter((s) => s.section_id).map((s) => [s.section_id!, s.section ?? "فصل"])).entries()];
  const miss = A.actMissing({ ...p, due_on: p.due_on || null, owner_id: p.owner_id || null });
  const setI = (i: number, k: keyof Indicator, v: string) => setP({ ...p, indicators: p.indicators.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });
  return (
    <View style={{ gap: 8 }}>
      <SSection title={a ? "تعديل إجراء التحسين" : "إجراء تحسين من هذه النتيجة"} />
      {!a ? <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>تُحفظ نسخة ثابتة من التحليل الحالي{section ? " (للفصل المختار)" : ""} دليلًا للإجراء؛ لا تتغير إذا أُضيفت نتائج لاحقًا. الطلاب يُختارون من مستهدفي المقياس فقط.</AppText> : null}
      {node}
      <TextField label="عنوان الإجراء" value={p.title} onChangeText={(v) => setP({ ...p, title: v })} />
      <SelectField label="المسؤول عن التنفيذ" value={p.owner_id} options={pool.data.people.map((x) => ({ value: x.user_id, label: `${x.name} — ${ROLE[x.role] ?? x.role}` }))} onChange={(v) => setP({ ...p, owner_id: v })} placeholder="اختر" />
      <TextField label="الدليل من النتيجة" value={p.evidence} onChangeText={(v) => setP({ ...p, evidence: v })} multiline />
      <SelectField label="الفئة المستهدفة" value={p.target_kind} options={opts(A.TARGET)} onChange={(v) => setP({ ...p, target_kind: v })} />
      <DateField label="الموعد" value={p.due_on} onChange={(v) => setP({ ...p, due_on: v })} />
      {p.target_kind === "sections" ? secs.map(([sid, n]) => <Tog key={sid} label={n} on={p.section_ids.includes(sid)} yes="مستهدف" no="غير مستهدف" set={(on) => setP({ ...p, section_ids: on ? [...p.section_ids, sid] : p.section_ids.filter((x) => x !== sid) })} />) : null}
      {p.target_kind === "students" ? pool.data.students.map((s) => <Tog key={s.id} label={`${s.name} (${s.section ?? "—"} · ${s.pct === null ? (s.status === "absent" ? "غائب" : s.status === "exempt" ? "معفى" : "لم يُقس") : `${s.pct}٪`})`} on={p.student_ids.includes(s.id)} yes="مستهدف" no="غير مستهدف" set={(on) => setP({ ...p, student_ids: on ? [...p.student_ids, s.id] : p.student_ids.filter((x) => x !== s.id) })} />) : null}
      <TextField label="الأهداف" value={p.goals} onChangeText={(v) => setP({ ...p, goals: v })} multiline />
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>المؤشرات (خط الأساس والمستهدف كما تقرره المدرسة، لا أوزان)</AppText>
      {p.indicators.map((x, i) => (
        <View key={i} style={{ gap: 6 }}>
          <TextField label={`المؤشر ${ltr(i + 1)}`} value={x.label} onChangeText={(v) => setI(i, "label", v)} /><TextField label={`خط الأساس ${ltr(i + 1)}`} value={x.baseline} onChangeText={(v) => setI(i, "baseline", v)} />
          <TextField label={`المستهدف ${ltr(i + 1)}`} value={x.target} onChangeText={(v) => setI(i, "target", v)} /><TextField label={`الوحدة ${ltr(i + 1)}`} value={x.unit ?? ""} onChangeText={(v) => setI(i, "unit", v)} />
          {p.indicators.length > 1 ? <StaffActions><Button title="حذف المؤشر" variant="ghost" onPress={() => setP({ ...p, indicators: p.indicators.filter((_, j) => j !== i) })} /></StaffActions> : null}
        </View>
      ))}
      {p.indicators.length < 8 ? <StaffActions><Button title="إضافة مؤشر" variant="secondary" onPress={() => setP({ ...p, indicators: [...p.indicators, { label: "", baseline: "", target: "", unit: "" }] })} /></StaffActions> : null}
      {miss.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>يمكن حفظ المسودة الآن؛ قبل الإرسال أكمل: {miss.join("، ")}</AppText> : null}
      <StaffActions><Button title="حفظ المسودة" disabled={busy || p.title.trim().length < 3} onPress={() => run(async () => { const id = await rpc<string>("sv5_act_save", { _id: a?.id ?? null, _rev: a?.rev ?? null, _p: { ...p, measure_id: measureId, mastery_id: mastery || null, section_id: section || null } }); onDone(id); }, "حُفظت مسودة الإجراء")} /><Button title="إلغاء" variant="ghost" onPress={() => onDone()} /></StaffActions>
    </View>
  );
}

const atone = (s: string): StaffTone => (s === "approved" || s === "done" ? "mint" : s === "needs_info" || s === "cancelled" ? "danger" : s === "submitted" || s === "running" ? "blue" : "muted");
function ActionsView({ me, list, id, open, reload }: { me: SvMe; list: Action[]; id?: string | undefined; open: (id?: string) => void; reload: () => void }) {
  const [f, setF] = useState({ status: "", school: "", impact: "", q: "" });
  if (id) return <ActionDetail id={id} onBack={() => { open(); reload(); }} />;
  const t = today();
  const rows = list.filter((a) => (!f.school || a.school_id === f.school) && (!f.status || (f.status === "overdue" ? A.overdue(a, t) : a.status === f.status)) && (!f.impact || a.impact_status === f.impact) && (!f.q || `${a.title} ${a.subject} ${a.owner ?? ""} ${a.measure.title}`.includes(f.q)));
  const filters = [f.school ? `الفرع: ${me.schools.find((s) => s.id === f.school)?.name}` : "كل الفروع المتاحة", ...(f.status ? [`التنفيذ: ${f.status === "overdue" ? "متأخر" : A.ACT_STATUS[f.status]}`] : []), ...(f.impact ? [`الأثر: ${A.IMPACT[f.impact]}`] : [])];
  return (
    <>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>يبدأ الإجراء من نتيجة ضعيفة داخل «المقاييس والنتائج» (زر «إجراء تحسين من هذه النتيجة»). يعتمده مدير الفرع أو المالك (لا يعتمد أحد ما كتبه أو ما هو مسؤول عنه)، والتنفيذ منفصل عن قياس الأثر.</AppText>
      <SelectField label="الفرع" value={f.school} options={[{ value: "", label: "كل الفروع المتاحة" }, ...me.schools.map((s) => ({ value: s.id, label: s.name }))]} onChange={(v) => setF({ ...f, school: v })} />
      <SelectField label="حالة التنفيذ" value={f.status} options={[...opts(A.ACT_STATUS, "كل الحالات"), { value: "overdue", label: "متأخر عن موعده" }]} onChange={(v) => setF({ ...f, status: v })} />
      <SelectField label="نتيجة الأثر" value={f.impact} options={opts(A.IMPACT, "كل نتائج الأثر")} onChange={(v) => setF({ ...f, impact: v })} />
      <SSearch value={f.q} onChange={(v) => setF({ ...f, q: v })} placeholder="بحث بالعنوان أو المادة أو المسؤول" label="بحث الإجراءات" />
      {rows.length ? <StaffActions><Button title="مشاركة القائمة" variant="secondary" onPress={() => void shareTable("إجراءات التحسين من نتائج التعلم", filters, ["الإجراء", "الفرع", "المادة", "المقياس", "المسؤول", "الموعد", "التنفيذ", "الأثر"], rows.map((a) => [a.title, a.school, a.subject, `${a.measure.title} (${a.measure.measured_on})`, a.owner ?? "—", a.due_on ?? "—", A.ACT_STATUS[a.status] ?? a.status, A.IMPACT[a.impact_status] ?? a.impact_status]))} /></StaffActions> : null}
      {!rows.length ? <Notice tone="info">{list.length ? "لا إجراءات تطابق التصفية" : "لا إجراءات تحسين في نطاقك. افتح مقياسًا وأنشئ إجراءً من نتيجته."}</Notice> : rows.map((a) => (
        <StaffRow key={a.id} icon={Trophy} tone={atone(a.status)} title={a.title} onPress={() => open(a.id)} chips={[{ label: `${A.ACT_STATUS[a.status]}${A.overdue(a, t) ? " · متأخر" : ""}`, tone: A.overdue(a, t) ? "danger" : atone(a.status) }]}
          lines={[`${a.school} · ${a.subject} · ${a.measure.title} (${L.LO_KIND[a.measure.kind]}، ${a.measure.measured_on})`, `المسؤول: ${a.owner ?? "لم يُحدد"} · الموعد: ${a.due_on ?? "—"} · الأثر: ${A.IMPACT[a.impact_status]}`]} />
      ))}
    </>
  );
}

function ActionDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const q = useLoad(() => rpc<AD>("sv5_act_get", { _id: id }), [id]); const ask = useStaffAsk(); const { busy, run, node } = useRunner(); const [edit, setEdit] = useState(false);
  const [imp, setImp] = useState({ measure: "", status: "", note: "", values: [] as string[] }); const [links, setLinks] = useState<Record<string, { id: string; title: string | null; status: string }[]> | null>(null);
  const back = <StaffActions><Button title="كل الإجراءات" variant="ghost" onPress={onBack} /></StaffActions>;
  if (!q.data) return <View style={{ gap: 8 }}>{back}<Notice tone={q.error ? "error" : "info"}>{q.error ? "تعذر فتح الإجراء ضمن نطاقك" : "جارٍ التحميل…"}</Notice></View>;
  const a = q.data; const s = a.result_snapshot;
  const act = (fn: string, args: Record<string, unknown>, msg: string, after?: () => void) => run(() => rpc(fn, { _id: a.id, _rev: a.rev, ...args }), msg, () => { q.reload(); after?.(); });
  const withNote = async (fn: string, args: Record<string, unknown>, label: string, msg: string) => { const n = await ask.askText({ title: label, label, required: true, text: true }); if (n !== null) await act(fn, { ...args, _note: n }, msg); };
  const c = a.impact_snapshot?.compare;
  return (
    <View style={{ gap: 10 }}>
      {back}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17 }}>{a.title}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{A.ACT_STATUS[a.status]}{A.overdue(a, today()) ? " · متأخر عن موعده" : ""}{"\n"}{a.school} · {a.subject} · {a.measure.grade}{a.teacher ? ` · ${a.teacher}` : ""}{"\n"}كتبه {a.creator} · المسؤول {a.owner ?? "لم يُحدد"} · الموعد {ltr(a.due_on ?? "—")}{a.review_note ? `\nملاحظة المراجعة (${a.reviewer}): ${a.review_note}` : ""}</AppText>
      {node}
      <StaffActions>
        {a.can_edit && !edit ? <Button title="تعديل" variant="secondary" onPress={() => setEdit(true)} /> : null}
        {a.can_edit ? <Button title="إرسال للمراجعة" disabled={busy || !!a.missing.length} onPress={() => act("sv5_act_submit", {}, "أُرسل للمراجعة")} /> : null}
        {a.can_review ? <><Button title="اعتماد" disabled={busy} onPress={() => act("sv5_act_review", { _decision: "approve", _note: "" }, "اعتُمد الإجراء")} /><Button title="إعادة للاستكمال" variant="secondary" disabled={busy} onPress={() => withNote("sv5_act_review", { _decision: "return" }, "سبب الإعادة", "أُعيد للاستكمال")} /></> : null}
        {a.can_progress && a.status === "approved" ? <Button title="بدء التنفيذ" disabled={busy} onPress={() => act("sv5_act_progress", { _kind: "start", _note: "" }, "بدأ التنفيذ")} /> : null}
        {a.can_progress && a.status === "running" ? <><Button title="تسجيل متابعة" variant="secondary" disabled={busy} onPress={() => withNote("sv5_act_progress", { _kind: "followup" }, "ملاحظة المتابعة", "سُجلت المتابعة")} /><Button title="إنهاء التنفيذ" disabled={busy} onPress={() => withNote("sv5_act_progress", { _kind: "done" }, "ما الذي نُفّذ؟", "انتهى التنفيذ")} /></> : null}
        {a.can_cancel ? <Button title="إلغاء الإجراء" variant="ghost" disabled={busy} onPress={() => withNote("sv5_act_progress", { _kind: "cancel" }, "سبب الإلغاء", "أُلغي الإجراء")} /> : null}
      </StaffActions>
      {a.can_edit && a.missing.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>قبل الإرسال أكمل: {a.missing.join("، ")}</AppText> : null}
      {edit ? <ActionForm measureId={a.measure_id} a={a} onDone={() => { setEdit(false); q.reload(); }} /> : null}
      <SSection title="الدليل والفئة" />
      <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{a.evidence || "—"}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>نسخة التحليل وقت الإنشاء: المستهدفون {ltr(s.targeted)} · لهم نتيجة {ltr(s.present)} · غائب {ltr(s.absent)} · معفى {ltr(s.exempt)} · لم يُقس {ltr(s.missing)} · المتوسط {s.present ? `${ltr(s.mean)} من ${ltr(a.measure.scale_max)}` : "لم يُقس"}{s.small_sample ? " · عينة صغيرة" : ""}{"\n"}الفئة المستهدفة: {A.TARGET[a.target_kind]}{a.sections.length ? `: ${a.sections.join("، ")}` : ""}{a.students.length ? `\n${a.students.map((x) => `${x.name} (${x.section ?? "—"})`).join("، ")}` : ""}</AppText>
      <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>الأهداف: {a.goals || "—"}</AppText>
      <SSection title="المؤشرات" />
      {a.indicators.map((i, n) => <AppText key={n} color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{i.label}: الأساس {i.baseline} {i.unit} · المستهدف {i.target} {i.unit} · المتحقق: {a.impact_snapshot?.values[n]?.actual || "لم يُقس"}</AppText>)}
      <SSection title={`قياس الأثر — ${A.IMPACT[a.impact_status]}`} />
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>منفصل عن التنفيذ: يسجله من يملك نطاق المقياس وليس المسؤول عن التنفيذ، مقابل قياس لاحق من المادة نفسها. لا يُسجل تحسن على قياس غير قابل للمقارنة.</AppText>
      {c ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{c.a.title} ← {c.b.title} · سجله {a.impact_by} — {riyadhText(a.impact_at)}{"\n"}{c.comparable ? `الفرق بالدرجات: ${ltr(c.point_diff)} · التغير النسبي: ${c.pct_change === null ? "لا يُحسب" : `${ltr(c.pct_change)}٪`} · المشتركون: ${ltr(c.paired)}` : `غير قابل للمقارنة: ${c.reasons.join("، ")}`}{c.warnings.length ? `\nتحفظات: ${c.warnings.join("، ")}` : ""}{"\n"}الدليل: {a.impact_note}</AppText> : null}
      {a.can_impact ? (
        <View style={{ gap: 8 }}>
          <SelectField label="القياس اللاحق" value={imp.measure} options={a.impact_choices.map((m) => ({ value: m.id, label: `${m.title} — ${L.LO_KIND[m.kind]} — ${m.measured_on}` }))} onChange={(v) => setImp({ ...imp, measure: v })} placeholder="القياس اللاحق" />
          <SelectField label="نتيجة الأثر" value={imp.status} options={["met", "partial", "not_met", "not_comparable"].map((k) => ({ value: k, label: A.IMPACT[k]! }))} onChange={(v) => setImp({ ...imp, status: v })} placeholder="نتيجة الأثر" />
          {a.indicators.map((i, n) => <TextField key={n} label={`المتحقق: ${i.label}`} value={imp.values[n] ?? ""} onChangeText={(v) => { const x = [...imp.values]; x[n] = v; setImp({ ...imp, values: x }); }} />)}
          <TextField label="دليل الأثر" value={imp.note} onChangeText={(v) => setImp({ ...imp, note: v })} multiline />
          <StaffActions><Button title="تسجيل الأثر" disabled={busy || !imp.measure || !imp.status} onPress={() => act("sv5_act_impact", { _measure: imp.measure, _status: imp.status, _note: imp.note, _values: imp.values }, "سُجل قياس الأثر", () => setImp({ measure: "", status: "", note: "", values: [] }))} /></StaffActions>
        </View>
      ) : null}
      <SSection title="مرتبط بـ (دون نسخ)" />
      {!a.link_list.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا روابط.</AppText> : a.link_list.map((l) => (
        <StaffRow key={l.id} icon={Trophy} title={`${A.LINK_KIND[l.kind]}: ${l.title ?? "عنصر خارج صلاحيتك"}`} lines={[l.by]}>
          {a.can_link ? <StaffActions><Button title="إلغاء الربط" variant="ghost" disabled={busy} onPress={() => act("sv5_act_link", { _kind: l.kind, _ref: l.ref_id, _remove: true }, "أُلغي الربط")} /></StaffActions> : null}
        </StaffRow>
      ))}
      {a.can_link ? (links ? Object.keys(A.LINK_KIND).map((k) => <SelectField key={k} label={`ربط ${A.LINK_KIND[k]}`} value="" options={(links[k] ?? []).filter((x) => !a.link_list.some((l) => l.ref_id === x.id)).map((x) => ({ value: x.id, label: x.title ?? "—" }))} onChange={(v) => { if (v) void act("sv5_act_link", { _kind: k, _ref: v, _remove: false }, "رُبط", () => setLinks(null)); }} placeholder={(links[k] ?? []).length ? `ربط ${A.LINK_KIND[k]}` : `لا ${A.LINK_KIND[k]} متاحة`} />) : <StaffActions><Button title="ربط بخطة" variant="secondary" onPress={() => run(async () => setLinks(await rpc("sv5_act_link_refs", { _id: a.id })), "تم")} /></StaffActions>) : null}
      <SSection title={`سجل التغييرات (${ltr(a.log.length)})`} />
      {a.log.map((g, i) => <AppText key={i} color={T.text2} style={{ fontSize: 12 }}>{riyadhText(g.at)} · {g.by}: {A.LOG_KIND[g.kind] ?? g.kind}{g.note && !["link", "unlink"].includes(g.kind) ? ` — ${g.note}` : ""}</AppText>)}
      {ask.node}
    </View>
  );
}
