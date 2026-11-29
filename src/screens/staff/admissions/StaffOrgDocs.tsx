/**
 * الوثائق والعقود (للكادر الإداري).
 * مصدر الويب: src/components/org-docs/org-docs.tsx (+ archive-model.ts, form-options.ts).
 * مفاتيح الصلاحية (لكل مدرسة وللمجموعة، من od_caps): org_docs.view (عرض) · create (إضافة) · edit (تعديل ونقل للأرشيف) · download (تنزيل المرفقات).
 * عرض فقط: بلا أزرار إضافة/تعديل/حذف. الخادم هو الحكم.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Linking, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Archive, FileText, HeartHandshake } from "../../../lib/icons";
import { SChips, SPillTabs, SSearch, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { fetchOdCaps, odArchive, odArchiveList, odList, odSaveContractor, odSaveDoc, orgFileUrl, uploadOdDraft, type ArchiveRecord, type Con, type Doc, type OdCaps, type PickedDoc } from "../../../api/staff-admissions";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { odCan, odCanAll, odCanAny, odCanCreate, odCanView } from "./caps";
import { CheckRow, FormSheet, KV, ltr, PickField, TogglePill } from "./kit";

const STATUS: Record<string, [string, StaffTone]> = { valid: ["سارية", "mint"], expiring: ["تنتهي خلال 30 يومًا", "amber"], expired: ["منتهية", "danger"], none: ["بلا تاريخ انتهاء", "muted"] };
const DOCUMENT_TYPES = ["السجل التجاري", "الرمز الموحد", "الترخيص التعليمي", "شهادة الدفاع المدني", "رخصة البلدية", "شهادة الزكاة والضريبة", "وثيقة تأمين", "هوية رقمية", "أخرى"];
const SERVICE_TYPES = ["المقصف", "الزي المدرسي", "النظافة", "الحراسة", "النقل", "الصيانة", "أخرى"];
const ACCEPT = ["application/pdf", "image/png", "image/jpeg"];
const withSaved = (opts: readonly string[], saved?: string) => (saved && !opts.includes(saved) ? [saved, ...opts] : [...opts]);
const stat = (s: string): [string, StaffTone] => STATUS[s] ?? STATUS["none"]!;
type Tab = "docs" | "contractors" | "archive";

async function openFile(id: string): Promise<string | null> {
  const u = await orgFileUrl(id);
  if (!u) return "لا تملك صلاحية تنزيل هذا الملف";
  await Linking.openURL(u);
  return null;
}
async function pickFiles(multiple: boolean): Promise<PickedDoc[]> {
  const r = await DocumentPicker.getDocumentAsync({ multiple, type: ACCEPT, copyToCacheDirectory: true });
  if (r.canceled) return [];
  return r.assets.map((a) => ({ uri: a.uri, name: a.name, mime: a.mimeType || "application/octet-stream", size: a.size ?? 0 }));
}

export const StaffOrgDocs: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const caps = useLoad(() => fetchOdCaps(org), [org]);
  const [tab, setTab] = useState<Tab>("docs");
  const c = caps.data;
  const body = !org ? <DataState empty emptyTitle="اختر المجموعة أولًا" />
    : caps.loading && !c ? <DataState loading />
    : caps.error || !c ? <DataState error onRetry={caps.reload} />
    : !odCanView(c) ? <Notice tone="info" title="ليست لديك صلاحية لهذه الصفحة في السياق الحالي.">بدّل الدور أو المدرسة من حسابي.</Notice>
    : (
      <>
        <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>وثائق المنشأة وعقود المتعهدين. ما تراه وما تستطيع تنزيله أو تعديله محدد بصلاحياتك لكل مدرسة.</AppText>
        <SPillTabs label="أقسام الوثائق" value={tab} onChange={setTab} items={[{ key: "docs", label: "وثائق المنشأة" }, { key: "contractors", label: "المتعهدون" }, { key: "archive", label: "الأرشيف" }]} />
        {tab === "docs" ? <Docs org={org} caps={c} /> : tab === "contractors" ? <Contractors org={org} caps={c} /> : <ArchivePane org={org} />}
      </>
    );
  return <SSubPage title="الوثائق والعقود" subtitle="الملفات الرسمية" onBack={onBack} refreshing={caps.loading} onRefresh={caps.reload}>{body}</SSubPage>;
};

/** بحث + مدرسة + حالة (Filters في الويب). */
const Filters: React.FC<{ caps: OdCaps; q: string; setQ: (v: string) => void; school: string; setSchool: (v: string) => void; status: string; setStatus: (v: string) => void }> = ({ caps, q, setQ, school, setSchool, status, setStatus }) => (
  <>
    <SSearch value={q} onChange={setQ} placeholder="بحث بالاسم أو النوع أو الرقم" label="بحث" />
    <PickField label="المدرسة" value={school} onChange={setSchool} options={[{ value: "", label: "كل المدارس" }, ...caps.schools.filter((s) => s.view).map((s) => ({ value: s.id, label: s.name }))]} />
    <SChips label="الحالة" value={status || "all"} onChange={(v) => setStatus(v === "all" ? "" : v)} items={[{ key: "all", label: "كل الحالات" }, ...Object.entries(STATUS).map(([k, [l]]) => ({ key: k, label: l }))]} />
  </>
);
const useDebounced = (v: string) => { const [d, setD] = useState(v); useEffect(() => { const t = setTimeout(() => setD(v), 300); return () => clearTimeout(t); }, [v]); return d; };

const Docs: React.FC<{ org: string; caps: OdCaps }> = ({ org, caps }) => {
  const [q, setQ] = useState(""); const [school, setSchool] = useState(""); const [status, setStatus] = useState("");
  const dq = useDebounced(q);
  const [edit, setEdit] = useState<Partial<Doc> | null>(null);
  const list = useLoad(() => odList<Doc>(org, "docs", dq, school, status), [org, dq, school, status]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const err = useRunner();
  return (
    <>
      {node}{err.node}
      {odCanCreate(caps) ? <StaffActions><Button title="إضافة وثيقة" onPress={() => setEdit({})} /></StaffActions> : null}
      <Filters {...{ caps, q, setQ, school, setSchool, status, setStatus }} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد وثائق" onRetry={list.reload} render={(d) => {
        const [sl, stn] = stat(d.status);
        return (
          <StaffRow key={d.id} icon={FileText} tone={stn} title={d.name} chips={[{ label: sl, tone: stn }]}
            lines={[`${d.kind}${d.doc_no ? ` · رقم ${ltr(d.doc_no)}` : ""}`, `جهة الإصدار: ${d.issuer ?? "—"} · النطاق: ${d.school ?? "المجموعة"}`, `الإصدار: ${ltr(d.issued_on ?? "—")} · الانتهاء: ${ltr(d.expires_on ?? "—")}`, d.responsible ? `المسؤول: ${d.responsible}` : null]}>
            <StaffActions>
              {d.file_id && odCan(caps, "download", d.school_id) ? <Button title="تنزيل الملف" variant="secondary" disabled={busy} onPress={async () => { const m = await openFile(d.file_id!); if (m) err.setMsg({ tone: "error", t: m }); }} /> : null}
              {odCan(caps, "edit", d.school_id) ? <Button title="تعديل" variant="secondary" onPress={() => setEdit(d)} /> : null}
              {odCan(caps, "edit", d.school_id) ? <Button title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(`نقل «${d.name}» إلى الأرشيف؟`, undefined, "نقل للأرشيف")) await run(() => odArchive(org, "docs", d.id), "نُقل السجل إلى الأرشيف", list.reload); }} /> : null}
            </StaffActions>
          </StaffRow>
        );
      }} />
      {edit ? <DocForm org={org} caps={caps} init={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); list.reload(); }} /> : null}
      {ask.node}
    </>
  );
};

const DocForm: React.FC<{ org: string; caps: OdCaps; init: Partial<Doc>; onClose: () => void; onSaved: () => void }> = ({ org, caps, init, onClose, onSaved }) => {
  const action = init.id ? "edit" : "create";
  const scopes = [...(caps.owner || caps.group[action] ? [{ value: "", label: "المجموعة كاملة" }] : []), ...caps.schools.filter((s) => caps.owner || s[action]).map((s) => ({ value: s.id, label: s.name }))];
  const [f, setF] = useState({ kind: init.kind ?? "", name: init.name ?? "", doc_no: init.doc_no ?? "", issuer: init.issuer ?? "", issued_on: init.issued_on ?? "", expires_on: init.expires_on ?? "", school_id: init.id ? (init.school_id ?? "") : (scopes[0]?.value ?? "") });
  const [file, setFile] = useState<PickedDoc | null>(null);
  const [tried, setTried] = useState(false);
  const { busy, run, node } = useRunner();
  const problems = [...(!f.kind ? ["اختر نوع الوثيقة"] : []), ...(f.name.trim().length < 2 ? ["اكتب اسم الوثيقة"] : [])];
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const save = () => { setTried(true); if (problems.length) return; void run(async () => {
    const fid = file ? await uploadOdDraft(org, f.school_id || null, file) : null;
    await odSaveDoc(org, { ...f, id: init.id ?? null, file_id: fid ?? init.file_id ?? null, issued_on: f.issued_on || null, expires_on: f.expires_on || null });
  }, "حُفظت الوثيقة", onSaved); };
  return (
    <FormSheet visible title={init.id ? "تعديل وثيقة" : "وثيقة جديدة"} onClose={onClose}>
      {node}
      <PickField label="نوع الوثيقة" value={f.kind} onChange={set("kind")} placeholder="اختر نوع الوثيقة" options={withSaved(DOCUMENT_TYPES, init.kind).map((k) => ({ value: k, label: k }))} />
      <TextField label="اسم الوثيقة" value={f.name} onChangeText={set("name")} />
      <TextField label="رقم الوثيقة (اختياري)" value={f.doc_no} onChangeText={set("doc_no")} ltr />
      <TextField label="جهة الإصدار (اختيارية)" value={f.issuer} onChangeText={set("issuer")} />
      <DateField label="تاريخ الإصدار" value={f.issued_on} onChange={set("issued_on")} />
      <DateField label="تاريخ الانتهاء" value={f.expires_on} onChange={set("expires_on")} />
      <PickField label="النطاق" value={f.school_id} onChange={set("school_id")} options={scopes} />
      <View style={{ gap: 6 }}>
        <AppText weight="bold" style={{ fontSize: 13 }}>المرفق (PDF أو صورة)</AppText>
        <StaffActions>
          <Button title={file ? "تغيير الملف" : "اختيار ملف"} variant="secondary" onPress={async () => { const r = await pickFiles(false); if (r[0]) setFile(r[0]); }} />
          {file ? <Button title="إزالة" variant="ghost" onPress={() => setFile(null)} /> : null}
        </StaffActions>
        <AppText color="#6B7F79" style={{ fontSize: 12 }}>{file ? file.name : init.file_name ? `محفوظ: ${init.file_name}` : "لم يُختر ملف"}</AppText>
      </View>
      {tried && problems.length ? <Notice tone="error">{problems.join("، ")}</Notice> : null}
      <StaffActions><Button title={busy ? "جارٍ الحفظ…" : "حفظ"} disabled={busy} onPress={save} /><Button title="إلغاء" variant="secondary" onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

const Contractors: React.FC<{ org: string; caps: OdCaps }> = ({ org, caps }) => {
  const [q, setQ] = useState(""); const [school, setSchool] = useState(""); const [status, setStatus] = useState("");
  const dq = useDebounced(q);
  const [edit, setEdit] = useState<Partial<Con> | null>(null);
  const list = useLoad(() => odList<Con>(org, "contractors", dq, school, status), [org, dq, school, status]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const err = useRunner();
  return (
    <>
      {node}{err.node}
      {odCanCreate(caps) && !edit ? <StaffActions><Button title="إضافة متعهد" onPress={() => setEdit({})} /></StaffActions> : null}
      <Filters {...{ caps, q, setQ, school, setSchool, status, setStatus }} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا يوجد متعهدون" onRetry={list.reload} render={(c) => {
        const [sl, stn] = stat(c.status);
        const canEdit = odCanAll(caps, "edit", c.school_ids);
        return (
          <StaffRow key={c.id} icon={HeartHandshake} tone={stn} title={c.name} chips={[{ label: sl, tone: stn }, ...(c.community_partner ? [{ label: "شراكات مجتمعية", tone: "violet" as StaffTone }] : [])]}
            lines={[c.service, c.contact_name ? `المسؤول: ${c.contact_name}` : null, c.phone ? `الجوال: ${ltr(c.phone)}` : null, c.email ? `البريد: ${ltr(c.email)}` : null, `السريان: ${ltr(c.starts_on ?? "—")} ← ${ltr(c.ends_on ?? "—")}`, `المدارس: ${c.schools.join("، ") || "—"}`]}>
            {c.files.length > 0 || canEdit ? (
              <StaffActions>
                {odCanAny(caps, "download", c.school_ids) ? c.files.map((f) => <Button key={f.id} title={f.name} variant="secondary" onPress={async () => { const m = await openFile(f.id); if (m) err.setMsg({ tone: "error", t: m }); }} />) : null}
                {canEdit ? <Button title="تعديل" variant="secondary" onPress={() => setEdit(c)} /> : null}
                {canEdit ? <Button title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(`نقل «${c.name}» إلى الأرشيف؟`, undefined, "نقل للأرشيف")) await run(() => odArchive(org, "contractors", c.id), "نُقل السجل إلى الأرشيف", list.reload); }} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        );
      }} />
      {edit ? <ConForm org={org} caps={caps} init={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); list.reload(); }} /> : null}
      {ask.node}
    </>
  );
};

const ConForm: React.FC<{ org: string; caps: OdCaps; init: Partial<Con>; onClose: () => void; onSaved: () => void }> = ({ org, caps, init, onClose, onSaved }) => {
  const action = init.id ? "edit" : "create";
  const [f, setF] = useState({ name: init.name ?? "", service: init.service ?? "", contact_name: init.contact_name ?? "", phone: init.phone ?? "", email: init.email ?? "", starts_on: init.starts_on ?? "", ends_on: init.ends_on ?? "", notes: init.notes ?? "" });
  const [partner, setPartner] = useState(!!init.community_partner);
  const [schools, setSchools] = useState<string[]>(init.school_ids ?? []);
  const [files, setFiles] = useState<PickedDoc[]>([]);
  const [tried, setTried] = useState(false);
  const { busy, run, node } = useRunner();
  const problems = [
    ...(f.name.trim().length < 2 ? ["اكتب اسم المتعهد"] : []), ...(f.service.trim().length < 2 ? ["اختر نوع الخدمة"] : []), ...(!schools.length ? ["اختر مدرسة واحدة على الأقل"] : []),
    ...(f.starts_on && f.ends_on && f.ends_on < f.starts_on ? ["نهاية السريان قبل بدايته"] : []),
  ];
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const pickable = caps.schools.filter((s) => caps.owner || s[action]);
  const save = () => { setTried(true); if (problems.length) return; void run(async () => {
    const ids = [...(init.files ?? []).map((x) => x.id)];
    for (const file of files) ids.push(await uploadOdDraft(org, schools[0] ?? null, file));
    await odSaveContractor(org, { ...f, id: init.id ?? null, school_ids: schools, file_ids: ids, community_partner: partner, starts_on: f.starts_on || null, ends_on: f.ends_on || null });
  }, "حُفظ المتعهد", onSaved); };
  return (
    <FormSheet visible title={init.id ? "تعديل متعهد" : "متعهد جديد"} onClose={onClose}>
      {node}
      <AppText color="#6B7F79" style={{ fontSize: 12 }}>بيانات المتعهد وعقده والمدارس التي يخدمها.</AppText>
      <TextField label="اسم المتعهد" value={f.name} onChangeText={set("name")} placeholder="مؤسسة الريان للتغذية" />
      <PickField label="نوع الخدمة" value={f.service} onChange={set("service")} placeholder="اختر نوع الخدمة" options={withSaved(SERVICE_TYPES, init.service).map((k) => ({ value: k, label: k }))} />
      <TextField label="اسم المسؤول" value={f.contact_name} onChangeText={set("contact_name")} />
      <TextField label="الجوال" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" ltr placeholder="05xxxxxxxx" />
      <TextField label="البريد" value={f.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" ltr placeholder="name@example.com" />
      <DateField label="بداية السريان (اختيارية)" value={f.starts_on} onChange={set("starts_on")} />
      <DateField label="نهاية السريان (اختيارية)" value={f.ends_on} onChange={set("ends_on")} min={f.starts_on || undefined} />
      <View style={{ gap: 6 }}>
        <AppText weight="bold" style={{ fontSize: 13 }}>العقد والمرفقات</AppText>
        <StaffActions>
          <Button title="اختيار ملفات PDF أو صور" variant="secondary" onPress={async () => { const r = await pickFiles(true); if (r.length) setFiles(r); }} />
          {files.length ? <Button title="إزالة" variant="ghost" onPress={() => setFiles([])} /> : null}
        </StaffActions>
        <AppText color="#6B7F79" style={{ fontSize: 12 }}>{files.length ? files.map((x) => x.name).join("، ") : "حتى 20 ميجابايت للملف"}</AppText>
        {init.files?.length ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>{`محفوظ: ${init.files.map((x) => x.name).join("، ")}`}</AppText> : null}
      </View>
      <AppText weight="bold" style={{ fontSize: 13 }}>المدارس المرتبطة</AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{pickable.map((s) => <TogglePill key={s.id} label={s.name} on={schools.includes(s.id)} onPress={() => setSchools(schools.includes(s.id) ? schools.filter((x) => x !== s.id) : [...schools, s.id])} />)}</View>
      <TextField label="ملاحظات (اختيارية)" value={f.notes} onChangeText={set("notes")} multiline />
      <CheckRow label="شراكات مجتمعية" on={partner} onChange={setPartner} />
      {tried && problems.length ? <Notice tone="error">{problems.join("، ")}</Notice> : null}
      <StaffActions><Button title={busy ? "جارٍ الحفظ…" : "حفظ"} disabled={busy} onPress={save} /><Button title="إلغاء" variant="secondary" onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

const archDay = (r: ArchiveRecord) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Riyadh", dateStyle: "short" }).format(new Date(r.archived_at));
const archCat = (r: ArchiveRecord) => (r.record_type === "docs" ? r.kind : r.service);
const archType = (r: ArchiveRecord) => (r.record_type === "docs" ? "وثيقة" : "متعهد");
function archDetails(r: ArchiveRecord): [string, string | null][] {
  if (r.record_type === "docs") return [["النطاق", r.school ?? "المجموعة"], ["رقم الوثيقة", r.doc_no], ["جهة الإصدار", r.issuer], ["تاريخ الإصدار", r.issued_on], ["تاريخ الانتهاء", r.expires_on], ["المرفقات", r.file_name]];
  return [["المدارس", r.schools.join("، ")], ["المسؤول", r.contact_name], ["الجوال", r.phone], ["البريد", r.email], ["بداية السريان", r.starts_on], ["نهاية السريان", r.ends_on], ["شراكات مجتمعية", r.community_partner ? "نعم" : "لا"], ["الملاحظات", r.notes], ["المرفقات", r.files.map((f) => f.name).join("، ")]];
}

const ArchivePane: React.FC<{ org: string }> = ({ org }) => {
  const [filters, setFilters] = useState({ type: "", category: "", from: "", to: "" });
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useLoad(() => odArchiveList(org), [org]);
  const err = useRunner();
  const records = list.data ?? [];
  const categories = useMemo(() => [...new Set(records.filter((r) => !filters.type || r.record_type === filters.type).map(archCat))].sort((a, b) => a.localeCompare(b, "ar")), [records, filters.type]);
  const rows = records.filter((r) => (!filters.type || r.record_type === filters.type) && (!filters.category || archCat(r) === filters.category) && (!filters.from || archDay(r) >= filters.from) && (!filters.to || archDay(r) <= filters.to));
  return (
    <>
      {err.node}
      <PickField label="النوع" value={filters.type} onChange={(v) => setFilters({ ...filters, type: v, category: "" })} options={[{ value: "", label: "الكل" }, { value: "docs", label: "الوثائق" }, { value: "contractors", label: "المتعهدون" }]} />
      <PickField label="التصنيف" value={filters.category} onChange={(v) => setFilters({ ...filters, category: v })} options={[{ value: "", label: "كل التصنيفات" }, ...categories.map((c) => ({ value: c, label: c }))]} />
      <DateField label="الأرشفة من" value={filters.from} onChange={(v) => setFilters({ ...filters, from: v })} />
      <DateField label="الأرشفة إلى" value={filters.to} onChange={(v) => setFilters({ ...filters, to: v })} min={filters.from || undefined} />
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={records.length ? "لا توجد سجلات تطابق الفلاتر" : "لا توجد سجلات مؤرشفة"} onRetry={list.reload} render={(r) => {
        const key = `${r.record_type}:${r.id}`;
        const files = r.record_type === "docs" ? (r.file_id ? [{ id: r.file_id, name: r.file_name ?? "الملف" }] : []) : r.files;
        const [sl, stn] = stat(r.status);
        const on = openId === key;
        return (
          <StaffRow key={key} icon={Archive} tone="muted" title={r.name} chips={[{ label: sl, tone: stn }]} lines={[`${archType(r)} · ${archCat(r)} · ${ltr(archDay(r))}`]} onPress={() => setOpenId(on ? null : key)}>
            {on ? (
              <View style={{ gap: 2 }}>
                {archDetails(r).map(([k, v]) => <KV key={k} k={k} v={v || "—"} />)}
                {r.can_download && files.length ? <StaffActions>{files.map((f) => <Button key={f.id} title={f.name} variant="secondary" onPress={async () => { const m = await openFile(f.id); if (m) err.setMsg({ tone: "error", t: m }); }} />)}</StaffActions> : null}
              </View>
            ) : null}
          </StaffRow>
        );
      }} />
    </>
  );
};


/** للمعاينة في harness فقط. */
export const PREVIEW_PARTS = { Contractors, ArchivePane, DocForm, ConForm };
