/**
 * مستندات الموظفين (HR).
 * مصدر الويب: hr_.documents.tsx + components/hr/documents.tsx
 * مفاتيح الصلاحية: hr_documents.view | sensitive | upload | review | download | export | settings (+ types_admin) من hr_doc_caps.
 */
import React, { useEffect, useState } from "react";
import { Linking } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { FileText } from "../../../lib/icons";
import { SChips, SSearch, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrCan } from "../../../lib/staffCaps.hr-a";
import { docCaps, docFileUrl, docGet, docList, docReview, docTypeSave, docTypes, docUpload, hrEmployees, type DocCaps, type DocRow, type DocType, type DocVersion } from "../../../api/staff-hr-a";
import { EventLog, FormCard, HrGate, Hint, PickField, SaveCancel, Tiles, Toggle, ViewOnly, ltr, day, ShareText } from "./kit";

export const D_STATUS: Record<string, string> = { missing: "مطلوب — لم يُرفع", required: "مطلوب", under_review: "تحت المراجعة", accepted: "مقبول", rejected: "مرفوض — يلزم إعادة الرفع", expired: "منتهٍ" };
const DV_STATUS: Record<string, string> = { under_review: "تحت المراجعة", accepted: "مقبولة", rejected: "مرفوضة", superseded: "سابقة (استُبدلت)" };
const D_EVENT: Record<string, string> = { upload: "رفع نسخة", "review:accept": "قبول", "review:reject": "رفض", download: "فتح الملف" };
const KIND: Record<string, string> = { fixed: "محدد المدة", open: "غير محدد المدة", part_time: "دوام جزئي", temporary: "مؤقت" };
const TONE: Record<string, StaffTone> = { accepted: "mint", under_review: "amber", missing: "danger", rejected: "danger", expired: "danger" };

type Mode = { t: "list" } | { t: "types" } | { t: "up" } | { t: "one"; id: string };

export const StaffHrDocuments: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active, perms } = useAuth();
  const org = active?.orgId ?? "";
  const caps = useLoad(() => docCaps(org), [org]);
  const [mode, setMode] = useState<Mode>({ t: "list" });
  const k = caps.data;
  const can = (a: keyof DocCaps["caps"]) => hrCan(k?.caps[a], perms, "hr_documents", a);
  const title = mode.t === "types" ? "أنواع المستندات ومتطلباتها" : mode.t === "up" ? "رفع مستند لموظف" : mode.t === "one" ? "تفاصيل المستند" : "مستندات الموظفين";
  return (
    <SSubPage title={title} subtitle={mode.t === "list" ? "لا تُقبل نسخة إلا من مراجع غير رافعها وغير الموظف نفسه" : undefined} onBack={mode.t === "list" ? onBack : () => setMode({ t: "list" })} refreshing={caps.loading} onRefresh={caps.reload}>
      <HrGate loading={caps.loading && !k} missing={!caps.loading && !k} error={caps.error} onRetry={caps.reload} locked={!!k && !k.enabled} forbidden={!!k && k.enabled && !(can("view") || k.types_admin)}>
        {k ? (
          mode.t === "types" ? <TypesEditor org={org} /> :
          mode.t === "up" ? <NewUpload org={org} onClose={() => setMode({ t: "list" })} /> :
          mode.t === "one" ? <Detail id={mode.id} org={org} /> :
          <Workspace org={org} k={k} canView={can("view")} canUpload={can("upload")} onOpen={(id) => setMode({ t: "one", id })} onTypes={() => setMode({ t: "types" })} onUp={() => setMode({ t: "up" })} />
        ) : null}
      </HrGate>
    </SSubPage>
  );
};

function Workspace({ org, k, canView, canUpload, onOpen, onTypes, onUp }: { org: string; k: DocCaps; canView: boolean; canUpload: boolean; onOpen: (id: string) => void; onTypes: () => void; onUp: () => void }) {
  const [f, setF] = useState({ q: "", school: "", type: "", status: "", expiring: "" });
  const [qd, setQd] = useState("");
  useEffect(() => { const t = setTimeout(() => setQd(f.q.trim()), 350); return () => clearTimeout(t); }, [f.q]);
  const set = (key: keyof typeof f, v: string) => setF((x) => ({ ...x, [key]: v }));
  const types = useLoad(() => docTypes(org), [org]);
  const list = useLoad(() => (canView ? docList(org, { ...f, q: qd }) : Promise.resolve([] as DocRow[])), [org, qd, f.school, f.type, f.status, f.expiring, canView]);
  const rows = list.data ?? [];
  const kpi = (s: string) => rows.filter((r) => r.status === s).length;
  const [upRow, setUpRow] = useState<DocRow | null>(null);
  return (
    <>
      {!canUpload && !k.types_admin ? <ViewOnly /> : null}
      <StaffActions>
        {k.types_admin ? <Button title="الأنواع والمتطلبات" variant="secondary" onPress={onTypes} /> : null}
        {canUpload ? <Button title="رفع مستند" onPress={onUp} /> : null}
      </StaffActions>
      {canView ? (
        <>
          <SSearch value={f.q} onChange={(v) => set("q", v)} placeholder="بحث بالاسم أو الرقم الوظيفي" label="بحث في المستندات" />
          <PickField label="المدرسة" value={f.school} onChange={(v) => set("school", v)} options={[{ value: "", label: "كل المدارس" }, ...k.schools.map((s) => ({ value: s.id, label: s.name }))]} />
          <PickField label="النوع" value={f.type} onChange={(v) => set("type", v)} options={[{ value: "", label: "كل الأنواع" }, ...(types.data ?? []).map((s) => ({ value: s.id, label: s.name }))]} />
          <SChips label="الحالة" value={f.status} onChange={(v) => set("status", v)} items={[{ key: "", label: "كل الحالات" }, ...["missing", "under_review", "accepted", "rejected", "expired"].map((s) => ({ key: s, label: D_STATUS[s]! }))]} />
          <SChips label="قرب الانتهاء" value={f.expiring} onChange={(v) => set("expiring", v)} items={[{ key: "", label: "كل التواريخ" }, { key: "30", label: "خلال 30 يومًا" }, { key: "60", label: "خلال 60 يومًا" }, { key: "90", label: "خلال 90 يومًا" }]} />
          {rows.length ? <Tiles value={f.status} onPick={(s) => set("status", f.status === s ? "" : s)} items={(["missing", "under_review", "rejected", "expired"] as const).map((s) => ({ key: s, label: D_STATUS[s]!, n: kpi(s), warn: true }))} /> : null}
          {upRow ? (
            <UploadForm org={org} type={(types.data ?? []).find((t) => t.id === upRow.type_id)} employeeId={upRow.employee_id} onDone={() => { setUpRow(null); list.reload(); }} onCancel={() => setUpRow(null)} />
          ) : null}
          {k.caps.export ? <ShareText title="مستندات الموظفين" header={["الموظف", "الرقم", "النوع", "الحالة"]} rows={rows.map((r) => [r.employee, r.employee_no, r.type, r.status])} /> : null}
          <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="لا توجد مستندات مطابقة" onRetry={list.reload} render={(r) => (
            <StaffRow key={(r.id ?? "m") + r.employee_id + r.type_id} icon={FileText} tone={TONE[r.status] ?? "muted"} title={r.employee} onPress={r.id ? () => onOpen(r.id!) : undefined}
              chips={[{ label: D_STATUS[r.status] ?? r.status, tone: TONE[r.status] }, ...(r.confidential ? [{ label: "سري", tone: "violet" as StaffTone }] : [])]}
              lines={[`${ltr(r.employee_no)}${r.school ? ` · ${r.school}` : ""} · ${r.type}`, r.current?.expires_on ? `ينتهي ${ltr(r.current.expires_on)}` : null]}>
              {!r.id && canUpload ? <StaffActions><Button title="رفع" variant="secondary" onPress={() => setUpRow(r)} /></StaffActions> : null}
            </StaffRow>
          )} />
        </>
      ) : null}
    </>
  );
}

function UploadForm({ org, type, employeeId, documentId, initial, onDone, onCancel }: { org: string; type?: Pick<DocType, "id" | "name" | "needs_number" | "needs_expiry">; employeeId: string; documentId?: string | null; initial?: DocVersion | null; onDone: () => void; onCancel: () => void }) {
  const [v, setV] = useState({ title: initial?.title ?? "", doc_no: initial?.doc_no ?? "", issuer: initial?.issuer ?? "", issued_on: initial?.issued_on ?? "", expires_on: "" });
  const [file, setFile] = useState<{ uri: string; name: string; mime: string; size: number } | null>(null);
  const { busy, run, node } = useRunner();
  if (!type) return null;
  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], copyToCacheDirectory: true });
    const a = r.canceled ? null : r.assets?.[0];
    if (a) setFile({ uri: a.uri, name: a.name, mime: a.mimeType ?? "application/octet-stream", size: a.size ?? 0 });
  };
  const ready = !!file && (!type.needs_number || !!v.doc_no.trim()) && (!type.needs_expiry || !!v.expires_on);
  return (
    <>
      {node}
      <FormCard title={`رفع ${type.name}`} hint="يُحفظ الملف بشكل خاص. لا تستبدل النسخة الجديدة النسخة المقبولة إلا بعد قبولها من مراجع آخر." actions={<SaveCancel onSave={() => run(() => docUpload(org, { ...v, type_id: type.id, employee_id: employeeId, document_id: documentId ?? "" }, file!), "رُفع المستند وأُرسل للمراجعة", onDone)} onCancel={onCancel} busy={busy} saveLabel={busy ? "جارٍ الرفع…" : "رفع وإرسال للمراجعة"} disabled={!ready} />}>
        <TextField label="العنوان (اختياري)" value={v.title} onChangeText={(x) => setV({ ...v, title: x })} />
        <TextField label={`رقم المستند${type.needs_number ? " *" : ""}`} value={v.doc_no} onChangeText={(x) => setV({ ...v, doc_no: x })} ltr />
        <TextField label="جهة الإصدار" value={v.issuer} onChangeText={(x) => setV({ ...v, issuer: x })} />
        <DateField label="تاريخ الإصدار" value={v.issued_on} onChange={(x) => setV({ ...v, issued_on: x })} />
        <DateField label={`تاريخ الانتهاء${type.needs_expiry ? " *" : ""}`} value={v.expires_on} onChange={(x) => setV({ ...v, expires_on: x })} />
        <StaffActions><Button title={file ? `الملف: ${file.name}` : "اختيار الملف (PDF أو صورة أو Word)"} variant="secondary" onPress={pick} /></StaffActions>
      </FormCard>
    </>
  );
}

function NewUpload({ org, onClose }: { org: string; onClose: () => void }) {
  const types = useLoad(() => docTypes(org), [org]);
  const emps = useLoad(() => hrEmployees(org, null, null, "active"), [org]);
  const [emp, setEmp] = useState("");
  const [type, setType] = useState("");
  const act = (types.data ?? []).filter((t) => t.is_active);
  const t = act.find((x) => x.id === type);
  return (
    <FormCard title="رفع مستند لموظف" actions={emp && t ? undefined : <Button title="إغلاق" variant="secondary" onPress={onClose} />}>
      {emps.error ? <Hint>لا تملك عرض قائمة الموظفين؛ ارفع من بطاقة المستند المطلوب.</Hint> : <PickField label="الموظف" value={emp} onChange={setEmp} placeholder="اختر" options={(emps.data ?? []).map((e) => ({ value: e.id, label: `${e.full_name} — ${e.employee_no}` }))} />}
      <PickField label="نوع المستند" value={type} onChange={setType} placeholder="اختر" options={act.map((x) => ({ value: x.id, label: x.name }))} />
      {emp && t ? <UploadForm org={org} type={t} employeeId={emp} onDone={onClose} onCancel={onClose} /> : null}
    </FormCard>
  );
}

function Detail({ id, org }: { id: string; org: string }) {
  const q = useLoad(() => docGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [up, setUp] = useState(false);
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const x = q.data;
  const pending = x.versions.find((v) => v.status === "under_review");
  const open = async (vid: string) => { try { await Linking.openURL(await docFileUrl(vid)); } catch { /* handled below */ } };
  const decide = (accept: boolean) => async () => {
    if (!pending) return;
    const r = await ask.askText({ title: accept ? `قبول النسخة ${pending.version}؟ ملاحظة اختيارية` : "سبب الرفض (يظهر للموظف)", label: accept ? "ملاحظة" : "السبب", required: !accept, confirm: accept ? "قبول" : "رفض" });
    if (r !== null) await run(() => docReview(pending.id, accept ? "accept" : "reject", r || null), "سُجّل القرار", q.reload);
  };
  return (
    <>
      {node}{ask.node}
      <StaffRow icon={FileText} tone={TONE[x.status] ?? "muted"} title={`${x.type} — ${x.employee}`} chips={[{ label: D_STATUS[x.status] ?? x.status, tone: TONE[x.status] }, ...(x.confidential ? [{ label: "سري", tone: "violet" as StaffTone }] : [])]}
        lines={[`${ltr(x.employee_no)}${x.school ? ` · ${x.school}` : ""}${x.contract_no ? ` · العقد ${ltr(x.contract_no)}` : ""}`]} />
      <StaffActions>
        {x.can.review && pending ? <><Button title={`قبول النسخة ${pending.version}`} disabled={busy} onPress={decide(true)} /><Button title="رفض" variant="secondary" disabled={busy} onPress={decide(false)} /></> : null}
        {x.can.upload && !pending && !up ? <Button title="رفع نسخة جديدة" variant="secondary" onPress={() => setUp(true)} /> : null}
      </StaffActions>
      {pending && !x.can.review ? <Hint>النسخة {pending.version} تنتظر مراجعة شخص آخر.</Hint> : null}
      {up ? <UploadForm org={org} type={{ id: x.type_id, name: x.type, needs_number: !!x.needs_number, needs_expiry: !!x.needs_expiry }} initial={x.latest ?? null} employeeId={x.employee_id} documentId={x.id} onDone={() => { setUp(false); q.reload(); }} onCancel={() => setUp(false)} /> : null}
      {x.versions.map((v) => (
        <StaffRow key={v.id} icon={FileText} tone="muted" title={`النسخة ${v.version}`} chips={[{ label: DV_STATUS[v.status] ?? v.status }]}
          lines={[[v.title, v.doc_no && `رقم ${ltr(v.doc_no)}`, v.issuer, v.issued_on && `صدر ${ltr(v.issued_on)}`, v.expires_on && `ينتهي ${ltr(v.expires_on)}`].filter(Boolean).join(" · "), `رفعها ${v.uploaded_by ?? "—"} · ${ltr(day(v.uploaded_at))}${v.reviewed_by ? ` · قرار ${v.reviewed_by}` : ""}`, v.review_reason ? `${v.status === "rejected" ? "سبب الرفض: " : "ملاحظة: "}${v.review_reason}` : null]}>
          {x.can.download && v.has_file ? <StaffActions><Button title={v.file_name ?? "فتح الملف"} variant="secondary" onPress={() => open(v.id)} /></StaffActions> : null}
        </StaffRow>
      ))}
      <EventLog title="سجل التغييرات" rows={(x.events ?? []).map((e) => ({ at: e.at, label: D_EVENT[e.action] ?? e.action, by: e.by, reason: e.reason }))} />
    </>
  );
}

const blank: DocType = { id: "", name: "", confidential: false, needs_number: false, needs_expiry: false, employee_upload: true, required_all: false, required_kinds: [], alert_days: [], is_active: true };
function TypesEditor({ org }: { org: string }) {
  const list = useLoad(() => docTypes(org), [org]);
  const [e, setE] = useState<DocType | null>(null);
  const [days, setDays] = useState("");
  const { busy, run, node } = useRunner();
  if (!e) {
    return (
      <>
        {node}
        <Hint>المتطلبات يحددها المالك أو المفوض؛ لا توجد أنواع افتراضية. مواعيد التنبيه لكل نوع اختيارية.</Hint>
        <StaffActions><Button title="نوع جديد" onPress={() => { setE(blank); setDays(""); }} /></StaffActions>
        <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد أنواع" onRetry={list.reload} render={(t) => (
          <StaffRow key={t.id} icon={FileText} tone={t.is_active === false ? "muted" : "mint"} title={`${t.name}${t.is_active === false ? " (موقوف)" : ""}`}
            lines={[[t.confidential && "سري", t.required_all ? "مطلوب من الجميع" : t.required_kinds?.length ? `مطلوب لعقود: ${t.required_kinds.map((x) => KIND[x]).join("، ")}` : "اختياري", t.needs_expiry && "له تاريخ انتهاء", t.alert_days?.length ? `تنبيه قبل ${t.alert_days.join("، ")} يومًا` : ""].filter(Boolean).join(" · ")]}>
            <StaffActions><Button title="تعديل" variant="secondary" onPress={() => { setE(t); setDays((t.alert_days ?? []).join(", ")); }} /></StaffActions>
          </StaffRow>
        )} />
      </>
    );
  }
  const sv = () => run(() => docTypeSave(org, e.id || null, { ...e, alert_days: days.split(/[,،\s]+/).filter(Boolean).map(Number) }), "حُفظ النوع", () => { setE(null); list.reload(); });
  const kinds = e.required_kinds ?? [];
  return (
    <>
      {node}
      <FormCard title={e.id ? "تعديل النوع" : "نوع جديد"} actions={<SaveCancel onSave={sv} onCancel={() => setE(null)} busy={busy} disabled={!e.name.trim()} />}>
        <TextField label="اسم النوع" value={e.name} onChangeText={(x) => setE({ ...e, name: x })} />
        <Toggle label="سري (يحتاج صلاحية المستندات السرية)" value={!!e.confidential} onChange={(v) => setE({ ...e, confidential: v })} />
        <Toggle label="رقم المستند مطلوب" value={e.needs_number} onChange={(v) => setE({ ...e, needs_number: v })} />
        <Toggle label="له تاريخ انتهاء" value={e.needs_expiry} onChange={(v) => setE({ ...e, needs_expiry: v })} />
        <Toggle label="يرفعه الموظف من خدماته" value={!!e.employee_upload} onChange={(v) => setE({ ...e, employee_upload: v })} />
        <Toggle label="مطلوب من كل الموظفين" value={!!e.required_all} onChange={(v) => setE({ ...e, required_all: v })} />
        {e.id ? <Toggle label="مفعّل" value={e.is_active !== false} onChange={(v) => setE({ ...e, is_active: v })} /> : null}
        {!e.required_all ? Object.entries(KIND).map(([key, label]) => (
          <Toggle key={key} label={`مطلوب لعقود ${label}`} value={kinds.includes(key)} onChange={(v) => setE({ ...e, required_kinds: v ? [...kinds, key] : kinds.filter((z) => z !== key) })} />
        )) : null}
        {e.needs_expiry ? <TextField label="أيام التنبيه قبل الانتهاء (اختياري، مفصولة بفاصلة)" value={days} onChangeText={setDays} ltr /> : null}
      </FormCard>
    </>
  );
}
