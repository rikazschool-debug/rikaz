// الموارد والتقارير + الملف المهني + لوحة المؤشرات. مصدر الويب: src/components/supervision/{res,res-model,pf,pf-model,dash,dash-model}.tsx
// الصلاحيات: كلها من الخادم: sv5_res_* (can_edit/can_publish/can_version/can_retire + sv5_res_scopes)، sv5_pf_* (can_edit/can_review/can_open + sv_me.schools[].teacher)، sv5_dash (نطاق المستخدم).
// فروقات: فتح مصدر عنصر في الملف المهني أو سجل مؤشر ينقل إلى تبويبه دون فتح السجل نفسه؛ تصدير الجداول عبر مشاركة النظام (نص) بدل Excel/PDF؛ لا طباعة.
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
import { T } from "../../../../theme/teacher";
import { ltr, shareTable } from "../kit";
import { opts, Tog } from "./ui";
import { riyadhText, type SvMe } from "./model";
import * as R from "./resmodel";
import * as P from "./pfmodel";
import * as D from "./dashmodel";

type Go = (tab: string) => void;
const uniq = (xs: string[]) => [...new Set(xs)].filter(Boolean).sort((a, b) => a.localeCompare(b, "ar"));
const mp = (m: Record<string, string>) => Object.entries(m).map(([value, label]) => ({ value, label }));
const dayStr = (d: Date) => new Date(d.getTime() + 3 * 3600e3).toISOString().slice(0, 10);
const ALL = (l: string, xs: string[]) => [{ value: "", label: l }, ...xs.map((x) => ({ value: x, label: x }))];

export function ResourcesTab({ org, me, go, initialView, initialId }: { org: string; me: SvMe; go: Go; initialView?: R.ResView; initialId?: string }) {
  const [view, setView] = useState<R.ResView>(initialView ?? "library"); const [id, setId] = useState<string | undefined>(initialId);
  const list = useLoad(() => rpc<R.Resource[]>("sv5_res_list", { _org: org }), [org]);
  const scopes = useLoad(() => rpc<{ id: string | null; name: string }[]>("sv5_res_scopes", { _org: org }), [org]);
  const canWrite = (scopes.data ?? []).length > 0; const lead = me.owner || me.schools.some((s) => s.principal);
  const items = [{ key: "library", label: "النشرات والموارد المنشورة" }, ...(canWrite || lead ? [{ key: "manage", label: "المسودات والمراجعة" }] : []), { key: "portfolio", label: "الملف المهني" }, { key: "dashboard", label: "لوحة المؤشرات" }];
  return (
    <>
      <SChips items={items} value={view} onChange={(v) => { setView(v as R.ResView); setId(undefined); }} label="الموارد والتقارير" />
      {view === "portfolio" ? <Portfolio org={org} me={me} go={go} /> : view === "dashboard" ? <Dashboard org={org} go={go} /> : (<>
        <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{R.INTERNAL_NOTE} يُكتب المصدر وحقوق الاستخدام لكل مورد، ولا تُنشر الشواهد أو بيانات الطلاب تلقائيًا.</AppText>
        {list.error ? <Notice tone="error">تعذر تحميل الموارد</Notice> : list.loading ? <Notice tone="info">جارٍ التحميل…</Notice> :
          id ? <ResourceDetailView id={id} onBack={() => { setId(undefined); list.reload(); }} onOpen={setId} /> :
          view === "library" ? <Library list={(list.data ?? []).filter((r) => r.status === "published")} open={setId} /> :
          <Manage org={org} list={(list.data ?? []).filter((r) => r.status === "draft" || r.status === "review")} scopes={scopes.data ?? []} open={setId} reload={list.reload} />}
      </>)}
    </>
  );
}

function ResCards({ rows, open }: { rows: R.Resource[]; open: (id: string) => void }) {
  return (<>{rows.map((r) => (
    <StaffRow key={r.id} icon={BookOpen} title={r.title} onPress={() => open(r.id)} chips={[{ label: R.RES_KIND[r.kind] ?? r.kind, tone: "blue" as StaffTone }, { label: R.RES_STATUS[r.status] ?? r.status, tone: (r.status === "published" ? "mint" : "muted") as StaffTone }]}
      lines={[r.summary || "—", `${r.domain || "بلا مجال"}${r.subjects.length ? ` · ${r.subjects.join("، ")}` : ""}${r.stages.length ? ` · ${r.stages.join("، ")}` : ""} · ${r.scope}`, `إصدار ${r.version}${r.files ? ` · ${r.files} ملف` : ""} · نموذج داخلي`, ...(r.status === "draft" && r.review_note ? [`أُعيد: ${r.review_note}`] : [])]} />
  ))}</>);
}

function Library({ list, open }: { list: R.Resource[]; open: (id: string) => void }) {
  const [f, setF] = useState({ kind: "", domain: "", subject: "", stage: "", q: "" });
  const rows = R.filterRes(list, f);
  return (<>
    <SSearch value={f.q} onChange={(q) => setF({ ...f, q })} placeholder="كلمات مفتاحية" label="بحث في الموارد" />
    <SelectField label="نوع المورد" value={f.kind} options={[{ value: "", label: "كل الأنواع" }, ...mp(R.RES_KIND)]} onChange={(v) => setF({ ...f, kind: v })} />
    <SelectField label="المجال" value={f.domain} options={ALL("كل المجالات", uniq(list.map((r) => r.domain)))} onChange={(v) => setF({ ...f, domain: v })} />
    <SelectField label="المادة" value={f.subject} options={ALL("كل المواد", uniq(list.flatMap((r) => r.subjects)))} onChange={(v) => setF({ ...f, subject: v })} />
    <SelectField label="المرحلة" value={f.stage} options={ALL("كل المراحل", uniq(list.flatMap((r) => r.stages)))} onChange={(v) => setF({ ...f, stage: v })} />
    {rows.length ? <ResCards rows={rows} open={open} /> : <Notice tone="info">{list.length ? "لا موارد تطابق البحث" : "لا موارد منشورة بعد"}</Notice>}
  </>);
}

function Manage({ org, list, scopes, open, reload }: { org: string; list: R.Resource[]; scopes: { id: string | null; name: string }[]; open: (id: string) => void; reload: () => void }) {
  const [creating, setCreating] = useState(false);
  const review = list.filter((r) => r.can_publish); const mine = list.filter((r) => !r.can_publish);
  return (<>
    {scopes.length && !creating ? <StaffActions><Button title="مورد جديد" onPress={() => setCreating(true)} /></StaffActions> : null}
    {creating ? <ResForm org={org} scopes={scopes} onDone={(id) => { setCreating(false); reload(); if (id) open(id); }} /> : null}
    <SSection title={`بانتظار مراجعتك (${review.length})`} />
    {review.length ? <ResCards rows={review} open={open} /> : <AppText color={T.text2}>لا شيء بانتظار مراجعتك.</AppText>}
    <SSection title={`المسودات والمرسلة (${mine.length})`} />
    {mine.length ? <ResCards rows={mine} open={open} /> : <AppText color={T.text2}>لا مسودات.</AppText>}
  </>);
}

function ResForm({ org, scopes, r, onDone }: { org: string; scopes?: { id: string | null; name: string }[]; r?: R.ResourceDetail; onDone: (id?: string) => void }) {
  const { busy, run, node } = useRunner();
  const [p, setP] = useState(() => ({ school_id: r ? r.school_id ?? "" : (scopes?.[0]?.id ?? ""), kind: r?.kind ?? "bulletin", title: r?.title ?? "", summary: r?.summary ?? "", body: r?.body ?? "", domain: r?.domain ?? "",
    subjects: r?.subjects.join("، ") ?? "", stages: r?.stages.join("، ") ?? "", keywords: r?.keywords.join("، ") ?? "", source: r?.source ?? "", usage_rights: r?.usage_rights ?? "", no_personal_data: r?.no_personal_data ?? false }));
  const set = (k: keyof typeof p) => (v: string) => setP((x) => ({ ...x, [k]: v }));
  const claim = R.OFFICIAL_CLAIM.test(`${p.title} ${p.summary}`);
  const miss = R.resMissing({ ...p, files: r?.file_list.length ?? 0 });
  const save = () => run(async () => { const id = await rpc<string>("sv5_res_save", { _id: r?.id ?? null, _rev: r?.rev ?? null, _p: { ...p, org_id: org, school_id: p.school_id || null, subjects: R.splitList(p.subjects), stages: R.splitList(p.stages), keywords: R.splitList(p.keywords) } }); onDone(id); }, "حُفظت المسودة");
  return (<>
    {node}
    <SSection title={r ? `تعديل المسودة — إصدار ${ltr(r.version)}` : "مورد جديد"} />
    {!r && scopes ? <SelectField label="النطاق" value={p.school_id} options={scopes.map((s) => ({ value: s.id ?? "", label: s.name }))} onChange={set("school_id")} /> : null}
    <SelectField label="نوع المورد" value={p.kind} options={mp(R.RES_KIND)} onChange={set("kind")} />
    <TextField label="العنوان" value={p.title} onChangeText={set("title")} />
    <TextField label="المجال (مثال: التدريس، التقويم)" value={p.domain} onChangeText={set("domain")} />
    <TextField label="المواد (يفصلها فاصلة)" value={p.subjects} onChangeText={set("subjects")} />
    <TextField label="المراحل (يفصلها فاصلة)" value={p.stages} onChangeText={set("stages")} />
    <TextField label="كلمات مفتاحية" value={p.keywords} onChangeText={set("keywords")} />
    <TextField label="المصدر (إعداد داخلي، أو مرجع منشور مع رابطه)" value={p.source} onChangeText={set("source")} />
    <TextField label="حقوق الاستخدام" value={p.usage_rights} onChangeText={set("usage_rights")} />
    <TextField label="الملخص" value={p.summary} onChangeText={set("summary")} multiline />
    <TextField label="المحتوى (نص)" value={p.body} onChangeText={set("body")} multiline />
    <Tog label="أؤكد خلو المورد ومرفقاته من بيانات الطلاب والشواهد والأسماء دون إذن" on={p.no_personal_data} set={(v) => setP({ ...p, no_personal_data: v })} />
    {claim ? <Notice tone="error">لا يوصف المحتوى الداخلي بأنه معتمد رسميًا؛ سيرفض الحفظ.</Notice> : null}
    {miss.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>يمكن حفظ المسودة؛ قبل الإرسال أكمل: {miss.join("، ")}</AppText> : null}
    <StaffActions><Button title="حفظ المسودة" disabled={busy || p.title.trim().length < 3 || claim} onPress={save} /><Button title="إلغاء" variant="ghost" onPress={() => onDone()} /></StaffActions>
  </>);
}

function ResourceDetailView({ id, onBack, onOpen }: { id: string; onBack: () => void; onOpen: (id: string) => void }) {
  const q = useLoad(() => rpc<R.ResourceDetail>("sv5_res_get", { _id: id }), [id]);
  const [edit, setEdit] = useState(false); const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  if (q.loading) return <Notice tone="info">جارٍ التحميل…</Notice>;
  if (q.error || !q.data) return <Notice tone="error">تعذر تحميل المورد</Notice>;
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
      const up = await supabase.storage.from("rikaz-files").upload(rec.storage_path, buf, { contentType: mime });
      if (up.error) throw up.error;
    } catch (e) { await rpc("sv5_res_remove_file", { _res: r.id, _file: rec.id }).catch(() => undefined); throw e; }
  }, "أُرفق الملف", reload);
  const share = () => shareTable(`${R.RES_KIND[r.kind]}: ${r.title}`, [`الإصدار ${r.version} — ${R.RES_STATUS[r.status]}`, `المجال: ${r.domain} · المصدر: ${r.source} · حقوق الاستخدام: ${r.usage_rights}`, R.INTERNAL_NOTE], ["البند", "النص"], [["الملخص", r.summary], ["المحتوى", r.body], ...r.file_list.map((f) => ["مرفق", f.name])]);
  return (<>
    {node}{ask.node}
    <StaffActions><Button title="رجوع" variant="ghost" onPress={onBack} /><Button title="مشاركة" variant="secondary" onPress={() => void share()} /></StaffActions>
    <SSection title={r.title} />
    <AppText color={T.text2} style={{ fontSize: 12.5 }}>{R.RES_KIND[r.kind]} · {R.RES_STATUS[r.status]} · إصدار {ltr(r.version)}</AppText>
    <Notice tone="info">{R.INTERNAL_NOTE}</Notice>
    {([["النطاق", r.scope], ["المجال", r.domain || "—"], ["المواد", r.subjects.join("، ") || "—"], ["المراحل", r.stages.join("، ") || "—"], ["كلمات مفتاحية", r.keywords.join("، ") || "—"], ["المصدر", r.source || "—"], ["حقوق الاستخدام", r.usage_rights || "—"], ["كتبه", r.creator], ["النشر", r.publisher ? `${r.publisher} — ${riyadhText(r.published_at)}` : "لم يُنشر"]] as const).map(([k, v]) => <AppText key={k} color={T.ink} style={{ fontSize: 13.5, lineHeight: 22 }}>{k}: {v}</AppText>)}
    {r.review_note ? <Notice tone="info">ملاحظة المراجعة: {r.review_note}</Notice> : null}
    <StaffActions>
      {r.can_edit && !edit ? <Button title="تعديل" variant="secondary" onPress={() => setEdit(true)} /> : null}
      {r.can_edit ? <Button title="إرسال للمراجعة" disabled={busy || !!r.missing.length} onPress={() => run(() => rpc("sv5_res_submit", { _id: r.id, _rev: r.rev }), "أُرسل للمراجعة", reload)} /> : null}
      {r.can_publish ? <Button title="نشر" disabled={busy} onPress={() => run(() => rpc("sv5_res_review", { _id: r.id, _rev: r.rev, _decision: "publish", _note: "" }), "نُشر المورد", reload)} /> : null}
      {r.can_publish ? <Button title="إعادة للكاتب" variant="secondary" disabled={busy} onPress={() => void withNote("sv5_res_review", { _id: r.id, _rev: r.rev, _decision: "return" }, "سبب الإعادة", "أُعيد للكاتب")} /> : null}
      {r.can_version ? <Button title="إصدار جديد" variant="secondary" disabled={busy} onPress={() => run(async () => { const nid = await rpc<string>("sv5_res_new_version", { _id: r.id }); if (nid) onOpen(nid); }, "أُنشئت مسودة إصدار جديد")} /> : null}
      {r.can_retire ? <Button title="إيقاف النشر" variant="ghost" disabled={busy} onPress={() => void withNote("sv5_res_retire", { _id: r.id, _rev: r.rev }, "سبب الإيقاف", "أُوقف المورد")} /> : null}
    </StaffActions>
    {r.can_edit && r.missing.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>قبل الإرسال أكمل: {r.missing.join("، ")}</AppText> : null}
    {edit ? <ResForm org={r.org_id} r={r} onDone={() => { setEdit(false); reload(); }} /> : null}
    <SSection title="الملخص" /><AppText color={T.ink} style={{ lineHeight: 24 }}>{r.summary || "—"}</AppText>
    {r.body ? <><SSection title="المحتوى" /><AppText color={T.ink} style={{ lineHeight: 26 }}>{r.body}</AppText></> : null}
    <SSection title={`المرفقات (${r.file_list.length})`} />
    {r.file_list.map((f) => (
      <StaffRow key={f.id} icon={FileText} title={f.name} lines={[`${f.mime_type} · ${ltr(Math.max(1, Math.round(f.size_bytes / 1024)))} ك.ب`]} onPress={() => void view(f)}>
        {r.can_edit ? <Button title="حذف" variant="ghost" disabled={busy} onPress={() => run(() => rpc("sv5_res_remove_file", { _res: r.id, _file: f.id }), "حُذف الملف من هذا الإصدار", reload)} /> : null}
      </StaffRow>
    ))}
    {r.can_edit ? <StaffActions><Button title="إرفاق نص أو صورة أو PDF" variant="secondary" disabled={busy} onPress={attach} /></StaffActions> : null}
    {r.version > 1 && r.can_edit ? <AppText color={T.text2} style={{ fontSize: 12 }}>حذف ملف من هذه المسودة لا يحذفه من الإصدار المنشور السابق.</AppText> : null}
    {r.versions.length > 1 ? <><SSection title="الإصدارات" /><SChips items={r.versions.map((v) => ({ key: v.id, label: `إصدار ${v.version} — ${R.RES_STATUS[v.status]}` }))} value={r.id} onChange={onOpen} label="الإصدارات" /></> : null}
    <SSection title={`سجل المورد (${r.log.length})`} />
    {r.log.map((g, i) => <AppText key={i} color={T.text2} style={{ fontSize: 12.5, lineHeight: 20 }}>{riyadhText(g.at)} · {g.by}: {R.RES_LOG[g.action] ?? g.action}{g.note ? ` — ${g.note}` : ""}</AppText>)}
  </>);
}

// ───────────── الملف المهني ─────────────
function Portfolio({ org, me, go }: { org: string; me: SvMe; go: Go }) {
  const list = useLoad(() => rpc<P.PfItem[]>("sv5_pf_list", { _org: org }), [org]);
  const [f, setF] = useState<P.PfFilter>({ teacher: "", year: "", term: "", domain: "", status: "" }); const [adding, setAdding] = useState(false);
  const mySchools = me.schools.filter((s) => s.teacher);
  if (list.loading) return <Notice tone="info">جارٍ التحميل…</Notice>;
  if (list.error) return <Notice tone="error">تعذر تحميل الملف المهني</Notice>;
  const all = list.data ?? []; const rows = P.filterPf(all, f); const pending = all.filter((x) => x.can_review);
  const teachers = [...new Map(all.map((x) => [x.teacher_id, x.teacher])).entries()].sort((a, b) => a[1].localeCompare(b[1], "ar"));
  const exp = () => shareTable("الملف المهني", [f.teacher && `المعلم: ${teachers.find((t) => t[0] === f.teacher)?.[1] ?? ""}`, f.year && `العام: ${f.year}`, f.term && `الفصل: ${f.term}`, f.domain && `المجال: ${P.PF_DOMAIN[f.domain]}`, f.status && `الحالة: ${P.PF_STATUS[f.status]}`, P.PF_NOTE].filter(Boolean) as string[], P.PF_HEADERS, P.pfRows(rows));
  return (<>
    <Notice tone="info">{P.PF_NOTE} لا تُنسخ ملفات ولا ملاحظات داخلية؛ يُعرض ملخص المصدر ورابطه لمن يملك قراءته.</Notice>
    <StaffActions>
      {mySchools.length && !adding ? <Button title="اقتراح عنصر من عملي" onPress={() => setAdding(true)} /> : null}
      {rows.length ? <Button title="تصدير (مشاركة)" variant="secondary" onPress={() => void exp()} /> : null}
    </StaffActions>
    {teachers.length > 1 ? <SelectField label="المعلم" value={f.teacher} options={[{ value: "", label: "كل المعلمين" }, ...teachers.map(([v, l]) => ({ value: v, label: l }))]} onChange={(v) => setF({ ...f, teacher: v })} /> : null}
    <SelectField label="العام" value={f.year} options={ALL("كل الأعوام", uniq(all.map((x) => x.year ?? P.NO_YEAR)))} onChange={(v) => setF({ ...f, year: v })} />
    <SelectField label="الفصل" value={f.term} options={ALL("كل الفصول", uniq(all.map((x) => x.term ?? P.NO_TERM)))} onChange={(v) => setF({ ...f, term: v })} />
    <SelectField label="المجال" value={f.domain} options={[{ value: "", label: "كل المجالات" }, ...mp(P.PF_DOMAIN)]} onChange={(v) => setF({ ...f, domain: v })} />
    <SelectField label="الحالة" value={f.status} options={[{ value: "", label: "الحالية (دون المسحوب)" }, ...mp(P.PF_STATUS)]} onChange={(v) => setF({ ...f, status: v })} />
    {adding ? <Candidates schools={mySchools} onDone={() => { setAdding(false); list.reload(); }} /> : null}
    {pending.length ? <><SSection title={`بانتظار تحققك (${pending.length})`} />{pending.map((x) => <ItemCard key={x.id} x={x} go={go} showTeacher reload={list.reload} />)}</> : null}
    {!rows.length ? <Notice tone="info">{all.length ? "لا عناصر تطابق التصفية" : mySchools.length ? "لا عناصر في الملف المهني بعد. اقترح عنصرًا من سجلاتك المعتمدة أو حضورك الموثّق أو خطتك المعتمدة." : "لا عناصر في الملف المهني بعد. يقترح المعلم العناصر من عمله، ثم يتحقق منها من يملك نطاقه."}</Notice> :
      P.groupPf(rows).map((g) => (<View key={g.year} style={{ gap: 8 }}>
        <SSection title={`العام ${g.year}`} />
        {g.terms.map((t) => (<View key={t.term} style={{ gap: 6 }}>
          <AppText color={T.ink} style={{ fontWeight: "700" }}>الفصل: {t.term}</AppText>
          {t.domains.map((d) => (<View key={d.domain} style={{ gap: 6 }}>
            <AppText color={T.text2} style={{ fontWeight: "700", fontSize: 13 }}>{P.PF_DOMAIN[d.domain] ?? d.domain} ({ltr(d.items.length)})</AppText>
            {d.items.map((x) => <ItemCard key={x.id} x={x} go={go} showTeacher={teachers.length > 1} reload={list.reload} />)}
          </View>))}
        </View>))}
      </View>))}
  </>);
}

function Candidates({ schools, onDone }: { schools: { id: string; name: string }[]; onDone: () => void }) {
  const [school, setSchool] = useState(schools[0]?.id ?? ""); const [pick, setPick] = useState<P.PfCandidate | null>(null);
  const c = useLoad(() => (school ? rpc<P.PfCandidate[]>("sv5_pf_candidates", { _school: school }) : Promise.resolve([] as P.PfCandidate[])), [school]);
  return (<>
    <SSection title="اقتراح عنصر من عملي المعتمد" />
    {schools.length > 1 ? <SelectField label="الفرع" value={school} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => { setSchool(v); setPick(null); }} /> : null}
    <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 19 }}>تظهر هنا فقط أعمالك المعتمدة أو الموثّقة التي لم تُضف بعد: سجلات إشرافية معتمدة، حضور برامج التطوير، خطط التطوير المعتمدة، إجراءات التحسين المنفّذة التي أنت مسؤولها.</AppText>
    {c.loading ? <Notice tone="info">جارٍ التحميل…</Notice> : c.error ? <Notice tone="error">تعذر التحميل</Notice> : !(c.data ?? []).length ? <AppText color={T.text2}>لا أعمال معتمدة جديدة لإضافتها.</AppText> :
      pick ? <ProposeForm school={school} c={pick} onDone={(saved) => { setPick(null); if (saved) onDone(); }} /> :
      (c.data ?? []).map((x) => <StaffRow key={x.kind + x.id} icon={Layers} title={x.source.title} lines={[`${P.PF_SOURCE[x.kind]} · ${x.source.detail} · ${x.source.date}${x.year ? ` · ${x.year}${x.term ? ` / ${x.term}` : ""}` : ""}`]} onPress={() => setPick(x)} />)}
    <StaffActions><Button title="إغلاق" variant="ghost" onPress={onDone} /></StaffActions>
  </>);
}

function ProposeForm({ school, c, item, onDone }: { school?: string; c?: P.PfCandidate; item?: P.PfItem; onDone: (saved: boolean) => void }) {
  const { busy, run, node } = useRunner();
  const [p, setP] = useState({ domain: item?.domain ?? "", title: item?.title ?? c?.source.title ?? "", reflection: item?.reflection ?? "" });
  const save = () => run(async () => { await rpc("sv5_pf_save", { _id: item?.id ?? null, _rev: item?.rev ?? null, _p: item ? p : { ...p, school_id: school, source_kind: c!.kind, source_id: c!.id } }); onDone(true); }, item ? "حُفظ العنصر وأُرسل للتحقق" : "اقتُرح العنصر وأُرسل للتحقق");
  return (<>
    {node}
    {c ? <AppText color={T.ink}>المصدر: {c.source.title} — {c.source.detail} ({c.source.date})</AppText> : null}
    <SelectField label="المجال" value={p.domain} options={[{ value: "", label: "اختر المجال" }, ...mp(P.PF_DOMAIN)]} onChange={(v) => setP({ ...p, domain: v })} />
    <TextField label="العنوان" value={p.title} onChangeText={(v) => setP({ ...p, title: v })} />
    <TextField label="تأملي (اختياري): ماذا تعلمت وماذا طبقت؟" value={p.reflection} onChangeText={(v) => setP({ ...p, reflection: v })} multiline />
    <StaffActions><Button title={item ? "حفظ وإرسال للتحقق" : "اقتراح للتحقق"} disabled={busy || !p.domain || p.title.trim().length < 3} onPress={save} /><Button title="إلغاء" variant="ghost" onPress={() => onDone(false)} /></StaffActions>
  </>);
}

function ItemCard({ x, go, showTeacher, reload }: { x: P.PfItem; go: Go; showTeacher?: boolean; reload: () => void }) {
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
          ...(x.status === "verified" ? [`تحقق منه ${x.verifier} — ${riyadhText(x.verified_at)}${x.review_note ? ` · ${x.review_note}` : ""}`] : []), ...(x.status === "returned" && x.review_note ? [`سبب الإعادة: ${x.review_note}`] : [])]} />
      {edit ? <ProposeForm item={x} onDone={(s) => { setEdit(false); if (s) reload(); }} /> : (
        <StaffActions>
          {link ? <Button title="فتح المصدر" variant="ghost" onPress={() => go(link.tab)} /> : null}
          {x.can_edit ? <Button title="تعديل" variant="secondary" disabled={busy} onPress={() => setEdit(true)} /> : null}
          {x.can_edit ? <Button title="سحب" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("سحب العنصر من ملفك المهني؟", "", "سحب")) await act("sv5_pf_withdraw", {}, "سُحب العنصر"); }} /> : null}
          {x.can_review ? <Button title="تحقق" disabled={busy} onPress={async () => { const n = await ask.askText({ title: "ملاحظة التحقق (اختيارية)", label: "الملاحظة", text: true, confirm: "تحقق" }); if (n !== null) await act("sv5_pf_review", { _decision: "verify", _note: n }, "تم التحقق"); }} /> : null}
          {x.can_review ? <Button title="إعادة للمعلم" variant="secondary" disabled={busy} onPress={async () => { const n = await ask.askText({ title: "سبب الإعادة للمعلم", label: "السبب", required: true, text: true }); if (n) await act("sv5_pf_review", { _decision: "return", _note: n }, "أُعيد للمعلم"); }} /> : null}
          <Button title={log ? "إخفاء السجل" : "السجل"} variant="ghost" onPress={() => setLog(!log)} />
        </StaffActions>)}
      {log ? (det.data ? det.data.log.map((l, i) => <AppText key={i} color={T.text2} style={{ fontSize: 12.5 }}>{P.PF_LOG[l.action] ?? l.action} — {l.actor} — {riyadhText(l.at)}{l.note ? ` · ${l.note}` : ""}</AppText>) : <AppText color={T.text2}>…</AppText>) : null}
    </View>
  );
}

// ───────────── لوحة المؤشرات ─────────────
const DSTATUS: Record<string, string> = { approved: "معتمد", submitted: "مرسل", needs_info: "مُعاد للاستكمال", executed: "منفّذة", scheduled: "مجدولة", missed: "لم تُنفّذ", present: "حاضر", done: "منفّذ", running: "قيد التنفيذ", not_measured: "لم يُقس", met: "تحقق", partial: "تحقق جزئيًا", not_met: "لم يتحقق", not_comparable: "غير قابل للمقارنة", proposed: "بانتظار التحقق", returned: "أُعيد", verified: "متحقق منه",
  school: "اختبار مدرسي", diagnostic: "تشخيصي", formative: "تكويني", final: "نهائي", nafes: "نافس", qudrat: "القدرات", tahsili: "التحصيلي", bulletin: "نشرة", guide: "دليل", strategy: "استراتيجية", assessment_tool: "أداة تقويم", template: "قالب", training: "مادة تدريبية" };
const dst = (s: string) => DSTATUS[s] ?? s;

function Dashboard({ org, go }: { org: string; go: Go }) {
  const [f, setF] = useState(() => { const t = new Date(); return { school: "", from: dayStr(new Date(t.getTime() - 120 * 864e5)), to: dayStr(t) }; });
  const [openKey, setOpenKey] = useState<string | null>(null);
  const q = useLoad(() => rpc<D.Dash>("sv5_dash", { _org: org, _school: f.school || null, _from: f.from, _to: f.to }), [org, f.school, f.from, f.to]);
  const d = q.data; const open = d?.indicators.find((i) => i.key === openKey) ?? null;
  const filt = () => [`الفترة: ${f.from} إلى ${f.to}`, f.school ? `الفرع: ${d?.schools.find((s) => s.id === f.school)?.name ?? ""}` : "كل الفروع ضمن صلاحيتك", `النطاق: ${d?.scope ?? ""}`, `أُعدّ: ${riyadhText(d?.generated_at)}`, D.DASH_NOTE];
  return (<>
    <Notice tone="info">{D.DASH_NOTE}</Notice>
    <DateField label="من" value={f.from} onChange={(v) => setF({ ...f, from: v })} />
    <DateField label="إلى" value={f.to} onChange={(v) => setF({ ...f, to: v })} />
    {(d?.schools.length ?? 0) > 1 || f.school ? <SelectField label="الفرع" value={f.school} options={[{ value: "", label: "كل الفروع ضمن صلاحيتك" }, ...(d?.schools ?? []).map((s) => ({ value: s.id, label: s.name }))]} onChange={(v) => { setF({ ...f, school: v }); setOpenKey(null); }} /> : null}
    {d ? <StaffActions><Button title="تصدير اللوحة (مشاركة)" variant="secondary" onPress={() => void shareTable("لوحة مؤشرات الإشراف التربوي", filt(), D.SUMMARY_HEADERS, D.summaryRows(d, riyadhText))} /></StaffActions> : null}
    {q.loading ? <Notice tone="info">جارٍ التحميل…</Notice> : q.error ? <Notice tone="error">تعذر تحميل اللوحة</Notice> : d ? (<>
      <AppText color={T.ink}>نطاقك: {d.scope}</AppText>
      {d.indicators.map((i) => (
        <StaffRow key={i.key} icon={Layers} title={i.label} chips={i.state !== "value" ? [{ label: D.IND_STATE[i.state], tone: "muted" as StaffTone }] : undefined}
          lines={[D.indValue(i), i.definition, `المقام: ${i.denominator_def ?? "لا يوجد (عدد مباشر)"} · الفترة: ${d.from} إلى ${d.to}`, `آخر تحديث: ${i.last_update ? riyadhText(i.last_update) : "—"}`]}
          onPress={i.count ? () => setOpenKey(openKey === i.key ? null : i.key) : undefined} />
      ))}
      {open ? (<>
        <SSection title={`سجلات «${open.label}» (${open.count})`} />
        <StaffActions><Button title="تصدير السجلات (مشاركة)" variant="secondary" onPress={() => void shareTable(`مؤشر: ${open.label}`, [...filt(), `القيمة: ${D.indValue(open)}`, `التعريف: ${open.definition}`], D.ROW_HEADERS, D.detailRows(open, dst))} /></StaffActions>
        {open.truncated ? <Notice tone="error">تُعرض أحدث 300 سجل فقط؛ ضيّق الفترة لرؤية البقية. الأرقام أعلاه محسوبة على الكل.</Notice> : null}
        {open.rows.map((r) => { const l = D.rowLink(open.key, r); return <StaffRow key={r.id} icon={FileText} title={r.title} lines={[`${r.school} · ${r.date ?? "—"}`, `${dst(r.status)} · ${open.unit === "hours" ? `${r.hours ?? 0} ساعة` : r.hit ? "محتسب في البسط" : "غير محتسب"}`]} onPress={l ? () => go(l.tab) : undefined} />; })}
      </>) : null}
    </>) : null}
  </>);
}
