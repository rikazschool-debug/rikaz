/**
 * مركز الإشعارات (الإشعارات الموجّهة) + عرض الإشعار للمستلم.
 * مصدر الويب: hub.tsx (Notices، Composer، NoticeDetail)، notice.$id.tsx، components/comm/notice-files.tsx.
 * الصلاحيات من الخادم عبر bc_scope: view (القائمة والتفاصيل) / draft (إنشاء مسودة) / send (إرسال)، أي notices.view | notices.draft | notices.send لكل فرع.
 * ملاحظة تكامل: لا يوجد StaffKey لهذه الشاشة في staffNav، فهي مصدّرة (StaffHub، StaffNotice) وغير مسجلة؛ يلزم مفتاح جديد من المسؤول عن staffNav.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Linking, View } from "react-native";
import { Bell, Paperclip } from "../../../lib/icons";
import { SBadge, SCard, SChips, SSearch, SSubPage } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useStaffAsk } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { pickDocuments, PendingList } from "../../shared/ChatMedia";
import { useAuth } from "../../../hooks/useAuth";
import { ROLE_AR, hubDeptPeople } from "../../../api/staff-comm";
import { useLoad } from "../../../hooks/useLoad";
import { bcAddFile, bcCopy, bcDiscard, bcFiles, bcGet, bcList, bcMy, bcPeople, bcPreview, bcRemoveFile, bcSave, bcScope, bcSend, newClientKey, noticeFileUrl, type BcDetail, type BcPerson, type BcPreview, type BcScope, type BcTarget } from "../../../api/staff-comm";
import { Block, DeptPicker, Hint, MultiPick, type DeptRow, SafeText, ToggleRow, ViewOnly, dt, ltr, useRun } from "./common";

const CATS: [string, string][] = [["guardian", "أولياء الأمور"], ["student", "الطلاب"], ["teacher", "المعلمون"], ["staff", "الإداريون"], ["maint_school", "مسؤولو صيانة المدارس"], ["maint_bus", "مسؤولو صيانة الباصات"]];
const LOG: Record<string, string> = { draft: "إنشاء مسودة", edit: "تعديل", send: "إرسال", copy: "نسخ من إشعار سابق", discard: "إلغاء المسودة" };

/** المرفقات: bc_files للقراءة، bc_add_file ثم الرفع للإضافة، bc_remove_file للحذف (حتى 5 ملفات). */
export const StaffNoticeFiles: React.FC<{ id: string; editable: boolean }> = ({ id, editable }) => {
  const files = useLoad(() => bcFiles(id), [id]);
  const { busy, run, node } = useRun();
  const list = files.data ?? [];
  if (!editable && !list.length) return null;
  const open = async (f: { name: string; path: string }) => { const u = await noticeFileUrl(f.path, f.name); if (u) void Linking.openURL(u); };
  return (
    <View style={{ gap: 8 }}>
      <AppText weight="bold" style={{ fontSize: 13.5 }}>{`المرفقات${list.length ? ` (${ltr(list.length)})` : ""}`}</AppText>
      {node}
      {list.map((f) => (
        <StaffRow key={f.id} icon={Paperclip} title={f.name} lines={[`${ltr(Math.max(1, Math.round(f.size / 1024)))} ك.ب${f.uploaded ? "" : " • لم يكتمل الرفع"}`]}>
          <StaffActions>
            {f.uploaded ? <StaffBtn title="فتح" variant="secondary" onPress={() => void open(f)} /> : null}
            {editable ? <StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={() => void run(() => bcRemoveFile(f.id), "حُذف الملف", files.reload)} /> : null}
          </StaffActions>
        </StaffRow>
      ))}
      {editable ? (
        <>
          <StaffActions><StaffBtn title={busy ? "جارٍ الرفع…" : "إرفاق ملف"} variant="secondary" disabled={busy || list.length >= 5} onPress={async () => { const fs = await pickDocuments(); for (const f of fs.slice(0, 5 - list.length)) { if (!(await run(() => bcAddFile(id, f), "أُرفق الملف"))) break; } files.reload(); }} /></StaffActions>
          <Hint>حتى 5 ملفات؛ يتحقق الخادم من النوع والحجم حسب سياسة الفرع.</Hint>
        </>
      ) : null}
    </View>
  );
};

/** عرض الإشعار للمستلم (bc_my: المستلم الفعلي أو من له عرض ضمن النطاق). */
export const StaffNotice: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const q = useLoad(() => bcMy(id), [id]);
  return (
    <SSubPage title={q.data?.title ?? "إشعار"} subtitle={q.data ? `${q.data.ref} • ${q.data.sender} • ${dt(q.data.sent_at)}` : undefined} onBack={onBack}>
      <DataState loading={q.loading} error={q.error} empty={!q.data} emptyTitle="الإشعار غير متاح" onRetry={q.reload}>
        {q.data ? <View style={{ gap: 12 }}><SCard><SafeText text={q.data.body} /></SCard><StaffNoticeFiles id={id} editable={false} /></View> : null}
      </DataState>
    </SSubPage>
  );
};

export const StaffHub: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const scope = useLoad(() => (org ? bcScope(org) : Promise.resolve(null)), [org]);
  const [f, setF] = useState({ q: "", status: "", school: "", category: "", from: "", to: "" });
  const filt = useMemo(() => Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as Record<string, string>, [f]);
  const k = scope.data;
  const list = useLoad(() => (org && k?.any ? bcList(org, filt) : Promise.resolve([])), [org, k?.any, JSON.stringify(filt)]);
  const [edit, setEdit] = useState<{ id: string | null } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  if (k && edit) return <Composer org={org} k={k} id={edit.id} onBack={() => setEdit(null)} onClose={(id) => { setEdit(null); list.reload(); if (id) setOpen(id); }} />;
  if (open) return <NoticeDetail id={open} onBack={() => { setOpen(null); list.reload(); }} onEdit={(id) => { setOpen(null); setEdit({ id }); }} />;
  return (
    <SSubPage title="الإشعارات" subtitle="إشعارات داخل ركاز لفروع وفئات وأشخاص محددين. المعاينة تطابق المستلمين الفعليين وقت الإرسال." onBack={onBack} refreshing={scope.loading} onRefresh={() => { scope.reload(); list.reload(); }}>
      <DataState loading={scope.loading} error={scope.error} empty={!org || !k || !k.any} emptyTitle={org ? "لا تملك صلاحية لهذه الصفحة" : "اختر مدرسة من شريط السياق أولًا"} onRetry={scope.reload}>
        {k ? (
          <View style={{ gap: 12 }}>
            {k.draft.length > 0 ? <StaffActions><StaffBtn title="إشعار جديد" onPress={() => setEdit({ id: null })} /></StaffActions> : <ViewOnly text="لا تملك صلاحية إنشاء مسودات." />}
            <SSearch value={f.q} onChange={(q) => setF({ ...f, q })} placeholder="العنوان أو النص أو الرقم المرجعي" label="بحث في الإشعارات" />
            <SChips label="الحالة" value={f.status} onChange={(status) => setF({ ...f, status })} items={[{ key: "", label: "كل الحالات" }, { key: "draft", label: "مسودة" }, { key: "sent", label: "مرسل" }]} />
            <SelectField label="الفرع" value={f.school} onChange={(school) => setF({ ...f, school })} options={[{ value: "", label: "كل الفروع" }, ...k.schools.map((s) => ({ value: s.id, label: s.name }))]} />
            <SelectField label="الفئة" value={f.category} onChange={(category) => setF({ ...f, category })} options={[{ value: "", label: "كل الفئات" }, ...CATS.map(([value, label]) => ({ value, label }))]} />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}><DateField label="من" value={f.from} onChange={(from) => setF({ ...f, from })} placeholder="اختر التاريخ" /></View>
              <View style={{ flex: 1 }}><DateField label="إلى" value={f.to} onChange={(to) => setF({ ...f, to })} placeholder="اختر التاريخ" /></View>
            </View>
            <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد إشعارات" onRetry={list.reload} render={(n) => (
              <StaffRow key={n.id} icon={Bell} tone={n.status === "sent" ? "mint" : "amber"} title={n.title} chips={[{ label: n.status === "sent" ? "مرسل" : "مسودة", tone: n.status === "sent" ? "mint" : "amber" }]} onPress={() => setOpen(n.id)}
                lines={[`${n.ref ? `${ltr(n.ref)} • ` : ""}${(n.schools ?? []).join("، ")} • ${(n.categories ?? []).join("، ")} • ${n.mode === "pick" ? "أشخاص محددون" : "جميع المطابقين"}`, `${n.sender} • ${dt(n.sent_at ?? n.created_at)}`, n.status === "sent" ? `المستلمون ${ltr(n.recipients ?? 0)} • قرأ ${ltr(n.read)}${n.failed ? ` • تعذّر ${ltr(n.failed)}` : ""}` : null]} />
            )} />
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

export const Composer: React.FC<{ org: string; k: BcScope; id: string | null; onBack: () => void; onClose: (id?: string) => void; init?: { title: string; body: string; t: BcTarget } }> = ({ org, k, id, onBack, onClose, init }) => {
  const existing = useLoad(() => (id ? bcGet(id) : Promise.resolve(null)), [id]);
  const [form, setForm] = useState<{ title: string; body: string; t: BcTarget; rev: number | null; id: string | null } | null>(id ? null : { title: init?.title ?? "", body: init?.body ?? "", t: init?.t ?? { schools: [], categories: [], departments: [], mode: "all", users: [] }, rev: null, id: null });
  useEffect(() => { const e = existing.data; if (id && e && !form) setForm({ title: e.title, body: e.body, t: { ...e.target, departments: e.target.departments ?? [], users: e.target.users ?? [] }, rev: e.rev, id }); }, [existing.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const [client] = useState(() => newClientKey());
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Record<string, BcPerson>>({});
  const [pv, setPv] = useState<BcPreview | null>(null);
  const [people, setPeople] = useState<BcPerson[] | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRun();
  const t = form?.t;
  const tKey = JSON.stringify([t?.schools, t?.categories, t?.departments, t?.mode]);
  useEffect(() => {
    if (!t || t.mode !== "pick" || !t.schools.length || !t.categories.length || (q.trim().length > 0 && q.trim().length < 2)) { setPeople(null); return; }
    let alive = true;
    bcPeople(org, t, q).then((r) => { if (alive) { setPeople(r); setPicked((p) => ({ ...p, ...Object.fromEntries(r.map((x) => [x.user_id, x])) })); } }, () => alive && setPeople([]));
    return () => { alive = false; };
  }, [tKey, q]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (t && t.mode === "pick" && t.users.length && !Object.keys(picked).length) bcPeople(org, t, null, t.users).then((r) => setPicked(Object.fromEntries(r.map((x) => [x.user_id, x]))), () => undefined); }, [form?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const deptSch = form?.t.schools ?? [];
  const deptRows = useLoad(() => (org && deptSch.length ? hubDeptPeople(org, deptSch) : Promise.resolve([])), [org, deptSch.join(",")]);
  if (!form) return <SSubPage title="تعديل المسودة" onBack={onBack}><DataState loading={existing.loading} error={existing.error} empty emptyTitle="المسودة غير متاحة" onRetry={existing.reload}>{null}</DataState></SSubPage>;
  const setT = (p: Partial<BcTarget>) => { setForm({ ...form, t: { ...form.t, ...p } }); setPv(null); };
  const draftSchools = k.schools.filter((s) => k.draft.includes(s.id));
  const canSend = form.t.schools.length > 0 && form.t.schools.every((s) => k.send.includes(s));
  const doSave = () => bcSave(org, form.id, { title: form.title, body: form.body, target: form.t }, form.rev, form.id ? null : client);
  return (
    <SSubPage title={form.id ? "تعديل المسودة" : "إشعار جديد"} onBack={() => onClose(form.id ?? undefined)}>
      {ask.node}{node}
      <Block>
        <TextField label="العنوان" value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} />
        <TextField label="النص" value={form.body} onChangeText={(v) => setForm({ ...form, body: v })} multiline />
        {form.id ? <StaffNoticeFiles id={form.id} editable /> : <Hint>احفظ المسودة أولًا لإرفاق الملفات.</Hint>}
      </Block>
      <Block title="الفروع">
        <ToggleRow label="جميع الفروع المتاحة" on={draftSchools.length > 0 && form.t.schools.length === draftSchools.length} onChange={(v) => setT({ schools: v ? draftSchools.map((s) => s.id) : [], departments: [] })} />
        <MultiPick label="الفروع" items={draftSchools.map((s) => ({ id: s.id, label: s.name }))} value={form.t.schools} onChange={(v) => setT({ schools: v, departments: form.t.departments.filter((d) => { const x = k.departments.find((y) => y.id === d); return !!x && v.includes(x.school_id); }) })} />
      </Block>
      <Block title="الفئات"><MultiPick label="الفئات" items={CATS.map(([id2, label]) => ({ id: id2, label }))} value={form.t.categories} onChange={(v) => setT({ categories: v })} /></Block>
      {form.t.schools.length > 0 ? (
        <Block title="الأقسام والأشخاص المرتبطون بها (اختياري)" hint="للطلاب وأولياء الأمور: حسب التسجيل الحالي في شعب تدرس مواد هذه الأقسام.">
          <DeptPicker rows={deptRows.data as unknown as DeptRow[] | null} loading={deptRows.loading && !deptRows.data} roleLabel={(r) => ROLE_AR[r] ?? r} value={form.t.departments} onChange={(v) => setT({ departments: v })} />
        </Block>
      ) : null}
      <Block title="طريقة الاختيار">
        <ToggleRow radio label="جميع المطابقين" on={form.t.mode === "all"} onChange={() => setT({ mode: "all" })} />
        <ToggleRow radio label="أشخاص محددون" on={form.t.mode === "pick"} onChange={() => setT({ mode: "pick" })} />
        {form.t.mode === "pick" ? (
          <View style={{ gap: 8 }}>
            <MultiPick label="الأشخاص" searchable onSearch={setQ} loading={people === null && !!form.t.schools.length && !!form.t.categories.length} items={(people ?? []).map((p) => ({ id: p.user_id, label: p.name, sub: `${p.category_label ?? ""} • ${p.school ?? ""}` }))} value={form.t.users} onChange={(v) => setT({ users: v })} emptyText="لا يوجد أشخاص بحسابات فعّالة ضمن الفروع والفئات المختارة" />
            {form.t.users.length ? <Hint>{form.t.users.map((u) => picked[u]?.name ?? "…").join("، ")}</Hint> : null}
          </View>
        ) : null}
      </Block>
      <StaffActions>
        <StaffBtn title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => void run(doSave, "حُفظت المسودة", (r) => setForm((x) => x && { ...x, id: r.id, rev: r.rev }))} />
        <StaffBtn title="معاينة المستلمين" variant="secondary" disabled={busy || !form.t.schools.length || !form.t.categories.length} onPress={() => void run(() => bcPreview(org, form.t), "تمت المعاينة", setPv)} />
        {canSend ? <StaffBtn title="إرسال" disabled={busy || !pv || pv.count === 0 || form.title.trim().length < 3 || form.body.trim().length < 3} onPress={async () => {
          if (!pv) return;
          let saved: { id: string; rev: number };
          try { saved = await doSave(); } catch { void run(doSave, ""); return; }
          setForm((x) => x && { ...x, id: saved.id, rev: saved.rev });
          if (!(await ask.confirm(`إرسال «${form.title}» إلى ${pv.count} مستلمًا؟`, "يصل مرة واحدة لكل حساب ولا يمكن التراجع.", "إرسال"))) return;
          const ok = await run(() => bcSend(saved.id, saved.rev, pv.fingerprint), (r) => `أُرسل ${r.ref} إلى ${r.count}`, () => onClose(saved.id));
          if (!ok) void bcPreview(org, form.t).then(setPv, () => undefined);
        }} /> : null}
      </StaffActions>
      {!canSend && form.t.schools.length > 0 ? <Hint>لا تملك الإرسال لكل الفروع المختارة؛ احفظ المسودة ليرسلها المخول.</Hint> : null}
      {pv ? (
        <Block title={`${ltr(pv.count)} مستلم فريد`}>
          <Hint>{`حسب الفرع: ${Object.entries(pv.by_school).map(([s, c]) => `${s} ${ltr(c)}`).join(" • ") || "—"}`}</Hint>
          <Hint>{`حسب الفئة: ${Object.entries(pv.by_category).map(([s, c]) => `${s} ${ltr(c)}`).join(" • ") || "—"}`}</Hint>
          {pv.dropped.length > 0 ? <Hint>{`خارج النطاق الحالي ولن يصلهم: ${pv.dropped.map((d) => d.name).join("، ")}`}</Hint> : null}
          {pv.people ? pv.people.map((p) => <Hint key={p.user_id}>{`${p.name} — ${p.category_label ?? ""} • ${p.school ?? ""}`}</Hint>) : null}
          {pv.count === 0 ? <AppText color="#B3261E" style={{ fontSize: 13 }}>لا يوجد مستلمون؛ الإرسال معطّل.</AppText> : null}
        </Block>
      ) : null}
    </SSubPage>
  );
};

const NoticeDetail: React.FC<{ id: string; onBack: () => void; onEdit: (id: string) => void }> = ({ id, onBack, onEdit }) => {
  const d = useLoad(() => bcGet(id), [id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRun();
  const n: BcDetail | null = d.data;
  return (
    <SSubPage title={n?.title ?? "إشعار"} subtitle={n ? `${n.ref ?? "مسودة"} • ${n.sender} • ${dt(n.sent_at)}${n.copied_from ? ` • منسوخ من ${n.copied_from}` : ""}` : undefined} onBack={onBack}>
      {ask.node}{node}
      <DataState loading={d.loading} error={d.error} empty={!n} emptyTitle="الإشعار غير متاح" onRetry={d.reload}>
        {n ? (
          <View style={{ gap: 12 }}>
            <SCard><SafeText text={n.body} /></SCard>
            <StaffNoticeFiles id={n.id} editable={false} />
            <StaffActions>
              {n.can.edit ? <StaffBtn title="متابعة المسودة" onPress={() => onEdit(n.id)} /> : null}
              {n.can.edit ? <StaffBtn title="إلغاء المسودة" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("إلغاء المسودة؟", undefined, "إلغاء المسودة")) void run(() => bcDiscard(id, n.rev), "أُلغيت المسودة", onBack); }} /> : null}
              {n.can.copy && n.status === "sent" ? <StaffBtn title="نسخ إلى مسودة" variant="secondary" disabled={busy} onPress={() => void run(() => bcCopy(id), "نُسخ إلى مسودة جديدة", (nid) => onEdit(nid))} /> : null}
            </StaffActions>
            {n.recipients ? (
              <Block title={`المستلمون الفعليون (${ltr(n.recipients.length)}) • قرأ ${ltr(n.recipients.filter((r) => r.read_at).length)}`}>
                {n.recipients.map((r, i) => <View key={i} style={{ flexDirection: "row", gap: 8, alignItems: "center" }}><AppText style={{ flex: 1, fontSize: 12.5 }}>{r.name}</AppText><Hint>{`${r.category_label} • ${r.school}`}</Hint><SBadge label={!r.notified ? "تعذّر" : r.read_at ? "مقروء" : "لم يُقرأ"} tone={!r.notified ? "danger" : r.read_at ? "mint" : "muted"} /></View>)}
              </Block>
            ) : null}
            <Block>{n.log.map((l, i) => <Hint key={i}>{`${LOG[l.action] ?? l.action} — ${l.by} — ${dt(l.at)}`}</Hint>)}</Block>
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};
