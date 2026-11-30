/**
 * مركز الإشعارات (الإشعارات الموجّهة) + عرض الإشعار للمستلم.
 * مصدر الويب: hub.tsx (Notices، Composer، NoticeDetail)، notice.$id.tsx، components/comm/notice-files.tsx.
 * الصلاحيات من الخادم عبر bc_scope: view (القائمة والتفاصيل) / draft (إنشاء مسودة) / send (إرسال)، أي notices.view | notices.draft | notices.send لكل فرع.
 * ملاحظة تكامل: لا يوجد StaffKey لهذه الشاشة في staffNav، فهي مصدّرة (StaffHub، StaffNotice) وغير مسجلة؛ يلزم مفتاح جديد من المسؤول عن staffNav.
 */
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
import { t as tt } from "../../../i18n";
import { lazy } from "../../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
const CATS: [string, string][] = lazy(() => ([["guardian", tt("hub.1")], ["student", tt("hub.2")], ["teacher", tt("hub.3")], ["staff", tt("hub.4")], ["maint_school", tt("hub.5")], ["maint_bus", tt("hub.6")]]));
const LOG: Record<string, string> = lazy(() => ({ draft: tt("hub.7"), edit: tt("hub.8"), send: tt("hub.9"), copy: tt("hub.10"), discard: tt("hub.11") }));

/** المرفقات: bc_files للقراءة، bc_add_file ثم الرفع للإضافة، bc_remove_file للحذف (حتى 5 ملفات). */
/** المرفقات: bc_files للقراءة، bc_add_file ثم الرفع للإضافة، bc_remove_file للحذف (حتى 5 ملفات). */
export const StaffNoticeFiles: React.FC<{ id: string; editable: boolean }> = ({ id, editable }) => {
  const files = useLoad(() => bcFiles(id), [id]);
  const { busy, run, node } = useRun();
  const list = files.data ?? [];
  if (!editable && !list.length) return null;
  const open = async (f: { name: string; path: string }) => { const u = await noticeFileUrl(f.path, f.name); if (u) void Linking.openURL(u); };
  return (
    <View style={{ gap: 8 }}>
      <AppText weight="bold" style={{ fontSize: 13.5 }}>{tt("hub.12", { v0: list.length ? ` (${ltr(list.length)})` : "" })}</AppText>
      {node}
      {list.map((f) => (
        <StaffRow key={f.id} icon={Paperclip} title={f.name} lines={[tt("hub.14", { v0: ltr(Math.max(1, Math.round(f.size / 1024))), v1: f.uploaded ? "" : tt("hub.13") })]}>
          <StaffActions>
            {f.uploaded ? <StaffBtn title={tt("hub.15")} variant="secondary" onPress={() => void open(f)} /> : null}
            {editable ? <StaffBtn title={tt("hub.16")} variant="ghost" disabled={busy} onPress={() => void run(() => bcRemoveFile(f.id), tt("hub.17"), files.reload)} /> : null}
          </StaffActions>
        </StaffRow>
      ))}
      {editable ? (
        <>
          <StaffActions><StaffBtn title={busy ? tt("hub.18") : tt("hub.19")} variant="secondary" disabled={busy || list.length >= 5} onPress={async () => { const fs = await pickDocuments(); for (const f of fs.slice(0, 5 - list.length)) { if (!(await run(() => bcAddFile(id, f), tt("hub.20")))) break; } files.reload(); }} /></StaffActions>
          <Hint>{tt("hub.21")}</Hint>
        </>
      ) : null}
    </View>
  );
};

/** عرض الإشعار للمستلم (bc_my: المستلم الفعلي أو من له عرض ضمن النطاق). */
/** عرض الإشعار للمستلم (bc_my: المستلم الفعلي أو من له عرض ضمن النطاق). */
export const StaffNotice: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const q = useLoad(() => bcMy(id), [id]);
  return (
    <SSubPage title={q.data?.title ?? tt("hub.22")} subtitle={q.data ? `${q.data.ref} • ${q.data.sender} • ${dt(q.data.sent_at)}` : undefined} onBack={onBack}>
      <DataState loading={q.loading} error={q.error} empty={!q.data} emptyTitle={tt("hub.23")} onRetry={q.reload}>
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
    <SSubPage title={tt("hub.24")} subtitle={tt("hub.25")} onBack={onBack} refreshing={scope.loading} onRefresh={() => { scope.reload(); list.reload(); }}>
      <DataState loading={scope.loading} error={scope.error} empty={!org || !k || !k.any} emptyTitle={org ? tt("hub.26") : tt("hub.27")} onRetry={scope.reload}>
        {k ? (
          <View style={{ gap: 12 }}>
            {k.draft.length > 0 ? <StaffActions><StaffBtn title={tt("hub.28")} onPress={() => setEdit({ id: null })} /></StaffActions> : <ViewOnly text={tt("hub.29")} />}
            <SSearch value={f.q} onChange={(q) => setF({ ...f, q })} placeholder={tt("hub.30")} label={tt("hub.31")} />
            <SChips label={tt("hub.32")} value={f.status} onChange={(status) => setF({ ...f, status })} items={[{ key: "", label: tt("hub.33") }, { key: "draft", label: tt("hub.34") }, { key: "sent", label: tt("hub.35") }]} />
            <SelectField label={tt("hub.36")} value={f.school} onChange={(school) => setF({ ...f, school })} options={[{ value: "", label: tt("hub.37") }, ...k.schools.map((s) => ({ value: s.id, label: s.name }))]} />
            <SelectField label={tt("hub.38")} value={f.category} onChange={(category) => setF({ ...f, category })} options={[{ value: "", label: tt("hub.39") }, ...CATS.map(([value, label]) => ({ value, label }))]} />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}><DateField label={tt("hub.40")} value={f.from} onChange={(from) => setF({ ...f, from })} placeholder={tt("hub.41")} /></View>
              <View style={{ flex: 1 }}><DateField label={tt("hub.42")} value={f.to} onChange={(to) => setF({ ...f, to })} placeholder={tt("hub.41")} /></View>
            </View>
            <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tt("hub.43")} onRetry={list.reload} render={(n) => (
              <StaffRow key={n.id} icon={Bell} tone={n.status === "sent" ? "mint" : "amber"} title={n.title} chips={[{ label: n.status === "sent" ? tt("hub.35") : tt("hub.34"), tone: n.status === "sent" ? "mint" : "amber" }]} onPress={() => setOpen(n.id)}
                lines={[`${n.ref ? `${ltr(n.ref)} • ` : ""}${(n.schools ?? []).join(tt("hub.44"))} • ${(n.categories ?? []).join(tt("hub.44"))} • ${n.mode === "pick" ? tt("hub.45") : tt("hub.46")}`, `${n.sender} • ${dt(n.sent_at ?? n.created_at)}`, n.status === "sent" ? tt("hub.48", { v0: ltr(n.recipients ?? 0), v1: ltr(n.read), v2: n.failed ? tt("hub.47", { v0: ltr(n.failed) }) : "" }) : null]} />
            )} />
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

export const Composer: React.FC<{ org: string; k: BcScope; id: string | null; onBack: () => void; onClose: (id?: string) => void; init?: { title: string; body: string; t: BcTarget } }> = ({ org, k, id, onBack, onClose, init }) => { const th = useTheme(); 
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
  if (!form) return <SSubPage title={tt("hub.49")} onBack={onBack}><DataState loading={existing.loading} error={existing.error} empty emptyTitle={tt("hub.50")} onRetry={existing.reload}>{null}</DataState></SSubPage>;
  const setT = (p: Partial<BcTarget>) => { setForm({ ...form, t: { ...form.t, ...p } }); setPv(null); };
  const draftSchools = k.schools.filter((s) => k.draft.includes(s.id));
  const canSend = form.t.schools.length > 0 && form.t.schools.every((s) => k.send.includes(s));
  const doSave = () => bcSave(org, form.id, { title: form.title, body: form.body, target: form.t }, form.rev, form.id ? null : client);
  return (
    <SSubPage title={form.id ? tt("hub.49") : tt("hub.28")} onBack={() => onClose(form.id ?? undefined)}>
      {ask.node}{node}
      <Block>
        <TextField label={tt("hub.51")} value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} />
        <TextField label={tt("hub.52")} value={form.body} onChangeText={(v) => setForm({ ...form, body: v })} multiline />
        {form.id ? <StaffNoticeFiles id={form.id} editable /> : <Hint>{tt("hub.53")}</Hint>}
      </Block>
      <Block title={tt("hub.54")}>
        <ToggleRow label={tt("hub.55")} on={draftSchools.length > 0 && form.t.schools.length === draftSchools.length} onChange={(v) => setT({ schools: v ? draftSchools.map((s) => s.id) : [], departments: [] })} />
        <MultiPick label={tt("hub.54")} items={draftSchools.map((s) => ({ id: s.id, label: s.name }))} value={form.t.schools} onChange={(v) => setT({ schools: v, departments: form.t.departments.filter((d) => { const x = k.departments.find((y) => y.id === d); return !!x && v.includes(x.school_id); }) })} />
      </Block>
      <Block title={tt("hub.56")}><MultiPick label={tt("hub.56")} items={CATS.map(([id2, label]) => ({ id: id2, label }))} value={form.t.categories} onChange={(v) => setT({ categories: v })} /></Block>
      {form.t.schools.length > 0 ? (
        <Block title={tt("hub.57")} hint={tt("hub.58")}>
          <DeptPicker rows={deptRows.data as unknown as DeptRow[] | null} loading={deptRows.loading && !deptRows.data} roleLabel={(r) => ROLE_AR[r] ?? r} value={form.t.departments} onChange={(v) => setT({ departments: v })} />
        </Block>
      ) : null}
      <Block title={tt("hub.59")}>
        <ToggleRow radio label={tt("hub.46")} on={form.t.mode === "all"} onChange={() => setT({ mode: "all" })} />
        <ToggleRow radio label={tt("hub.45")} on={form.t.mode === "pick"} onChange={() => setT({ mode: "pick" })} />
        {form.t.mode === "pick" ? (
          <View style={{ gap: 8 }}>
            <MultiPick label={tt("hub.60")} searchable onSearch={setQ} loading={people === null && !!form.t.schools.length && !!form.t.categories.length} items={(people ?? []).map((p) => ({ id: p.user_id, label: p.name, sub: `${p.category_label ?? ""} • ${p.school ?? ""}` }))} value={form.t.users} onChange={(v) => setT({ users: v })} emptyText={tt("hub.61")} />
            {form.t.users.length ? <Hint>{form.t.users.map((u) => picked[u]?.name ?? "…").join(tt("hub.44"))}</Hint> : null}
          </View>
        ) : null}
      </Block>
      <StaffActions>
        <StaffBtn title={tt("hub.62")} variant="secondary" disabled={busy} onPress={() => void run(doSave, tt("hub.63"), (r) => setForm((x) => x && { ...x, id: r.id, rev: r.rev }))} />
        <StaffBtn title={tt("hub.64")} variant="secondary" disabled={busy || !form.t.schools.length || !form.t.categories.length} onPress={() => void run(() => bcPreview(org, form.t), tt("hub.65"), setPv)} />
        {canSend ? <StaffBtn title={tt("hub.9")} disabled={busy || !pv || pv.count === 0 || form.title.trim().length < 3 || form.body.trim().length < 3} onPress={async () => {
          if (!pv) return;
          let saved: { id: string; rev: number };
          try { saved = await doSave(); } catch { void run(doSave, ""); return; }
          setForm((x) => x && { ...x, id: saved.id, rev: saved.rev });
          if (!(await ask.confirm(tt("hub.66", { title: form.title, count: pv.count }), tt("hub.67"), tt("hub.9")))) return;
          const ok = await run(() => bcSend(saved.id, saved.rev, pv.fingerprint), (r) => tt("hub.68", { ref: r.ref, count: r.count }), () => onClose(saved.id));
          if (!ok) void bcPreview(org, form.t).then(setPv, () => undefined);
        }} /> : null}
      </StaffActions>
      {!canSend && form.t.schools.length > 0 ? <Hint>{tt("hub.69")}</Hint> : null}
      {pv ? (
        <Block title={tt("hub.70", { v0: ltr(pv.count) })}>
          <Hint>{tt("hub.71", { v0: Object.entries(pv.by_school).map(([s, c]) => `${s} ${ltr(c)}`).join(" • ") || "—" })}</Hint>
          <Hint>{tt("hub.72", { v0: Object.entries(pv.by_category).map(([s, c]) => `${s} ${ltr(c)}`).join(" • ") || "—" })}</Hint>
          {pv.dropped.length > 0 ? <Hint>{tt("hub.73", { v0: pv.dropped.map((d) => d.name).join(tt("hub.44")) })}</Hint> : null}
          {pv.people ? pv.people.map((p) => <Hint key={p.user_id}>{`${p.name} — ${p.category_label ?? ""} • ${p.school ?? ""}`}</Hint>) : null}
          {pv.count === 0 ? <AppText color={dk(th, "#B3261E", "fg")} style={{ fontSize: 13 }}>{tt("hub.74")}</AppText> : null}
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
    <SSubPage title={n?.title ?? tt("hub.22")} subtitle={n ? `${n.ref ?? tt("hub.34")} • ${n.sender} • ${dt(n.sent_at)}${n.copied_from ? tt("hub.75", { copied_from: n.copied_from }) : ""}` : undefined} onBack={onBack}>
      {ask.node}{node}
      <DataState loading={d.loading} error={d.error} empty={!n} emptyTitle={tt("hub.23")} onRetry={d.reload}>
        {n ? (
          <View style={{ gap: 12 }}>
            <SCard><SafeText text={n.body} /></SCard>
            <StaffNoticeFiles id={n.id} editable={false} />
            <StaffActions>
              {n.can.edit ? <StaffBtn title={tt("hub.76")} onPress={() => onEdit(n.id)} /> : null}
              {n.can.edit ? <StaffBtn title={tt("hub.11")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tt("hub.77"), undefined, tt("hub.11"))) void run(() => bcDiscard(id, n.rev), tt("hub.78"), onBack); }} /> : null}
              {n.can.copy && n.status === "sent" ? <StaffBtn title={tt("hub.79")} variant="secondary" disabled={busy} onPress={() => void run(() => bcCopy(id), tt("hub.80"), (nid) => onEdit(nid))} /> : null}
            </StaffActions>
            {n.recipients ? (
              <Block title={tt("hub.81", { v0: ltr(n.recipients.length), v1: ltr(n.recipients.filter((r) => r.read_at).length) })}>
                {n.recipients.map((r, i) => <View key={i} style={{ flexDirection: "row", gap: 8, alignItems: "center" }}><AppText style={{ flex: 1, fontSize: 12.5 }}>{r.name}</AppText><Hint>{`${r.category_label} • ${r.school}`}</Hint><SBadge label={!r.notified ? tt("hub.82") : r.read_at ? tt("hub.83") : tt("hub.84")} tone={!r.notified ? "danger" : r.read_at ? "mint" : "muted"} /></View>)}
              </Block>
            ) : null}
            <Block>{n.log.map((l, i) => <Hint key={i}>{`${LOG[l.action] ?? l.action} — ${l.by} — ${dt(l.at)}`}</Hint>)}</Block>
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};
