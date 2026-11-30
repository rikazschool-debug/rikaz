/**
 * نموذج إنشاء/تعديل عنصر (رحلة/فعالية/دورة) + تفاصيل العنصر بتبويباتها.
 * المصدر في الويب: components/events/item.tsx (ItemForm, ItemDetail, PeopleTab, ConsentsTab, StaffTab, RegChecklist).
 * الصلاحيات (caps العنصر من evt_get): edit، publish، link، apps، attend، export، consents، forms، وtpl. الخادم يتحقق عند كل إجراء؛ الواجهة تُخفي فقط.
 * عرض فقط: من لا يملك أيًا من صلاحيات الإدارة لا يرى أزرار إجراءات.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Linking, Share, View } from "react-native";
import { SBadge, SCard, SChips } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import {
  evtConsents, evtGet, evtMark, evtRoster, evtSave, evtSetStatus, evtLink, evtStaffSet, evtTplEffective, fetchSections,
  type Answers, type EvtItem, type Kind, type Session,
} from "../../../api/staff-events";
import { CONFIG } from "../../../config";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { ATT, APP_STATUS, AUDIENCE, CATEGORY, ITEM_STATUS, KIND, MODE, REG_STATE, SOURCE, STAFF_CAPS, answerText, fmtD, fmtDT, fromLocal, num, toLocal } from "../../../lib/staffCaps.events";
import { DateTimeField, ExportBtn, FormFields, Group, Kv, PersonPick, PickField, Toggle } from "./shared";
import { AppsList, AppDetail } from "./EventApps";
import { ItemFiles } from "./EventFiles";
import { LogList } from "./EventLog";
import { FormEditor, TplUpdate } from "./EventForms";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dk } from "../../../theme/dk";

type Draft = {
  title: string; description: string; category: string; location: string; mode: string; trainer: string; audience: string;
  target: { all?: boolean; sections?: string[] }; reg_opens: string; reg_closes: string; capacity: string; conditions: string;
  consent_required: boolean; consent_deadline: string; need_emergency: boolean; need_medical: boolean; sessions: Session[];
};
const emptyDraft = (kind: Kind): Draft => ({
  title: "", description: "", category: "", location: "", mode: "in_person", trainer: "", audience: kind === "course" ? "both" : "internal", target: { all: true },
  reg_opens: "", reg_closes: "", capacity: "", conditions: "", consent_required: kind === "trip", consent_deadline: "", need_emergency: kind === "trip", need_medical: false,
  sessions: [{ title: null, starts_at: "", ends_at: null, location: null }],
});
const fromItem = (i: EvtItem): Draft => ({
  title: i.title, description: i.description ?? "", category: i.category ?? "", location: i.location ?? "", mode: i.mode, trainer: i.trainer ?? "", audience: i.audience,
  target: i.target?.sections?.length ? { sections: i.target.sections } : { all: true }, reg_opens: toLocal(i.reg_opens), reg_closes: toLocal(i.reg_closes),
  capacity: i.capacity ? String(i.capacity) : "", conditions: i.conditions ?? "", consent_required: i.consent_required, consent_deadline: toLocal(i.consent_deadline),
  need_emergency: i.need_emergency, need_medical: i.need_medical,
  sessions: i.session_list.map((s) => ({ ...s, starts_at: toLocal(s.starts_at), ends_at: s.ends_at ? toLocal(s.ends_at) : null })),
});

/** إنشاء / تعديل. onDone تستلم معرّف العنصر. */
export const ItemForm: React.FC<{ kind: Kind; school: string; item?: EvtItem; onDone: (id: string) => void; onClose: () => void }> = ({ kind, school, item, onDone, onClose }) => {
  const tr = useT();
  const th = useTheme();
  const [d, setD] = useState<Draft>(item ? fromItem(item) : emptyDraft(kind));
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const eff = useLoad(() => (item ? Promise.resolve(null) : evtTplEffective(school, kind)), [school, kind, item?.id]);
  const [extra, setExtra] = useState<Answers>(item?.extra ?? {});
  const [changed, setChanged] = useState(false);
  const sections = useLoad(() => (kind !== "course" ? fetchSections(school) : Promise.resolve([])), [school, kind]);
  const { busy, run, node } = useRunner();
  const xFields = item ? item.extra_fields ?? [] : eff.data?.body.fields ?? [];
  const core = item ? item.core_labels ?? {} : eff.data?.body.core ?? {};
  const L = (id: string, def: string) => core[id]?.label || def;
  const H = (id: string) => (core[id]?.help ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{core[id]!.help}</AppText> : null);
  const updS = (i: number, p: Partial<Session>) => set({ sessions: d.sessions.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const newId = React.useRef("");
  const save = () => run(async () => {
    if (!d.title.trim()) throw new Error(tr("ei.enterName"));
    try {
      const out = await evtSave({
        id: item?.id ?? null, rev: item?.rev ?? null, kind, school_id: school, title: d.title, description: d.description, category: d.category, location: d.location,
        mode: d.mode, trainer: d.trainer, audience: d.audience, target: d.target, reg_opens: fromLocal(d.reg_opens), reg_closes: fromLocal(d.reg_closes),
        capacity: d.capacity, conditions: d.conditions, consent_required: d.consent_required, consent_deadline: fromLocal(d.consent_deadline),
        need_emergency: d.need_emergency, need_medical: d.need_medical, extra, tpl_version: item ? null : (eff.data as { version_id?: string | null } | null)?.version_id ?? null,
        sessions: d.sessions.filter((s) => s.starts_at).map((s) => ({ id: s.id ?? null, title: s.title, starts_at: fromLocal(s.starts_at), ends_at: s.ends_at ? fromLocal(s.ends_at) : null, location: s.location })),
      });
      newId.current = out.id;
      return out;
    } catch (e) {
      if (/نُشر تعديل جديد على نموذج/.test(errorText(e))) { setChanged(true); eff.reload(); }
      throw e;
    }
  }, item ? tr("ei.editsSaved") : tr("efo.draftSaved"), () => onDone(newId.current));
  return (
    <View style={{ gap: 12 }}>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16 }}>{item ? tr("ei.editKind", { kind: KIND[kind] }) : tr("ei.newKind", { kind: KIND[kind] })}</AppText>
      {changed ? <Notice tone="warning">{tr("ei.tplChanged")}</Notice> : null}
      <Group title={tr("ei.step1")}>
        <TextField label={L("title", tr("ei.name"))} value={d.title} maxLength={150} onChangeText={(v) => set({ title: v })} />{H("title")}
        <TextField label={L("description", tr("efo.desc"))} value={d.description} multiline maxLength={4000} onChangeText={(v) => set({ description: v })} />{H("description")}
        <TextField label={tr("eva.col.category")} value={d.category} maxLength={80} hint={kind === "course" ? tr("ei.hintCourse") : tr("ei.hintGeneral")} onChangeText={(v) => set({ category: v })} />
        <PickField label={tr("ei.mode")} value={d.mode} options={Object.keys(MODE)} fmt={(v) => MODE[v] ?? v} onChange={(v) => set({ mode: v })} />
        <TextField label={L("location", tr("ei.location"))} value={d.location} maxLength={200} onChangeText={(v) => set({ location: v })} />{H("location")}
        {kind === "course" ? <TextField label={L("trainer", tr("ei.trainer"))} value={d.trainer} maxLength={120} onChangeText={(v) => set({ trainer: v })} /> : null}
      </Group>
      <Group title={tr("ei.step2", { v: L("sessions", tr("ei.sessions")) })}>
        {H("sessions")}
        {d.sessions.map((s, i) => (
          <View key={i} style={{ gap: 8 }}>
            <TextField label={tr("ei.sessionTitle", { n: i + 1 })} value={s.title ?? ""} onChangeText={(v) => updS(i, { title: v })} />
            <DateTimeField label={tr("ei.sessionStart", { n: i + 1 })} value={s.starts_at} onChange={(v) => updS(i, { starts_at: v })} />
            <DateTimeField label={tr("ei.sessionEnd", { n: i + 1 })} value={s.ends_at ?? ""} optional onChange={(v) => updS(i, { ends_at: v || null })} />
            {d.sessions.length > 1 ? <StaffActions><StaffBtn title={tr("ei.deleteSession")} variant="ghost" onPress={() => set({ sessions: d.sessions.filter((_, j) => j !== i) })} /></StaffActions> : null}
          </View>
        ))}
        <StaffActions><StaffBtn title={tr("ei.addSession")} variant="secondary" onPress={() => set({ sessions: [...d.sessions, { title: null, starts_at: "", ends_at: null, location: null }] })} /></StaffActions>
      </Group>
      {kind === "course" ? (
        <Group title={tr("ei.step3reg")}>
          <PickField label={tr("ei.audience")} value={d.audience} options={Object.keys(AUDIENCE)} fmt={(v) => AUDIENCE[v] ?? v} onChange={(v) => set({ audience: v })} />
          <TextField label={L("capacity", tr("ei.capacity"))} value={d.capacity} keyboardType="number-pad" ltr onChangeText={(v) => set({ capacity: v.replace(/\D/g, "") })} />
          <DateTimeField label={tr("ei.regOpens")} value={d.reg_opens} optional onChange={(v) => set({ reg_opens: v })} />
          <DateTimeField label={tr("ei.regCloses")} value={d.reg_closes} optional onChange={(v) => set({ reg_closes: v })} />
          <TextField label={L("conditions", tr("ei.conditions"))} value={d.conditions} multiline maxLength={4000} onChangeText={(v) => set({ conditions: v })} />
        </Group>
      ) : (
        <Group title={tr("ei.step3aud", { v: kind === "trip" ? tr("ei.andConsents") : "" })}>
          <Toggle label={tr("ei.allStudents")} value={!!d.target.all} onChange={(v) => set({ target: v ? { all: true } : { sections: [] } })} />
          {!d.target.all ? (
            sections.loading ? <DataState loading /> : (
              <View style={{ gap: 4 }}>{(sections.data ?? []).map((s) => <Toggle key={s.id} label={s.name} value={d.target.sections?.includes(s.id) ?? false} onChange={(on) => set({ target: { sections: on ? [...(d.target.sections ?? []), s.id] : (d.target.sections ?? []).filter((x) => x !== s.id) } })} />)}</View>
            )
          ) : null}
          <TextField label={tr("ei.capacityOpt")} value={d.capacity} keyboardType="number-pad" ltr onChangeText={(v) => set({ capacity: v.replace(/\D/g, "") })} />
          {kind === "trip" ? (
            <>
              <Toggle label={tr("ei.consentRequired")} value={d.consent_required} onChange={(v) => set({ consent_required: v })} />
              {d.consent_required ? <DateTimeField label={tr("ei.replyDeadline")} value={d.consent_deadline} optional onChange={(v) => set({ consent_deadline: v })} /> : null}
              <Toggle label={tr("ei.emergency")} value={d.need_emergency} onChange={(v) => set({ need_emergency: v })} />
              <Toggle label={tr("ei.medical")} value={d.need_medical} onChange={(v) => set({ need_medical: v })} />
            </>
          ) : null}
          <TextField label={L("conditions", tr("ei.instructions"))} value={d.conditions} multiline maxLength={4000} onChangeText={(v) => set({ conditions: v })} />
        </Group>
      )}
      {xFields.some((f) => f.kind !== "section") ? <Group title={tr("ei.step4")}><FormFields fields={xFields} cat="internal" value={extra} onChange={setExtra} /></Group> : null}
      {node}
      <StaffActions>
        <StaffBtn title={busy ? tr("ei.saving") : item ? tr("ei.saveEdits") : tr("efo.saveDraft")} disabled={busy || (!item && !eff.data)} onPress={() => void save()} />
        <StaffBtn title={tr("fam.cancel")} variant="secondary" onPress={onClose} />
      </StaffActions>
    </View>
  );
};

/* ---------------- المشاركون والحضور ---------------- */
export const PeopleTab: React.FC<{ item: EvtItem }> = ({ item }) => {
  const tr = useT();
  const th = useTheme();
  const q = useLoad(() => evtRoster(item.id), [item.id, item.rev]);
  const [sid, setSid] = useState("");
  const [marks, setMarks] = useState<Record<string, string>>({});
  const { run, node } = useRunner();
  const r = q.data;
  useEffect(() => { if (r?.sessions.length && !sid) setSid(r.sessions[0]!.id); }, [r, sid]);
  useEffect(() => { if (r) setMarks(Object.fromEntries(r.marks.map((x) => [`${x.session_id}|${x.app_id ?? x.student_id}`, x.status]))); }, [r]);
  if (!r) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const head = [tr("eva.col.participant"), tr("eva.col.category"), tr("eva.col.source"), item.kind === "course" ? tr("eva.col.ref") : tr("ei.colSection"), ...r.sessions.map((s, i) => s.title || tr("ei.sessionN", { n: i + 1 }))];
  const rows = r.people.map((p) => [p.name, CATEGORY[p.category] ?? p.category, SOURCE[p.source] ?? p.source, p.extra ?? "", ...r.sessions.map((s) => ATT[marks[`${s.id}|${p.app_id ?? p.student_id}`] ?? ""] ?? "—")]);
  return (
    <View style={{ gap: 10 }}>
      {r.sessions.length > 0 ? <PickField label={tr("ei.session")} value={sid} options={r.sessions.map((s) => s.id)} fmt={(v) => { const i = r.sessions.findIndex((s) => s.id === v); const s = r.sessions[i]!; return tr("ei.sessionLine", { t: s.title || tr("ei.sessionN", { n: i + 1 }), a: fmtDT(s.starts_at) }); }} onChange={setSid} /> : null}
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("ei.peopleCount", { n: num(String(r.people.length)), v: item.kind === "trip" && item.consent_required ? tr("ei.approvedOnly") : "" })}</AppText>
      {item.caps["export"] ? <ExportBtn title={tr("ei.rosterTitle", { title: item.title })} head={head} rows={rows} disabled={!r.people.length} /> : null}
      {node}
      {!r.people.length ? <DataState empty emptyTitle={tr("ei.noPeople")} emptyHint={item.kind === "course" ? tr("ei.hintCourse") : tr("ei.hintOther")} /> : r.people.map((p) => {
        const k = p.app_id ?? p.student_id!; const cur = marks[`${sid}|${k}`] ?? "";
        return (
          <SCard key={k}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 14 }}>{p.name}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 12 }}>{`${CATEGORY[p.category] ?? ""} · ${SOURCE[p.source] ?? ""}${p.extra ? ` · ${p.extra}` : ""}`}</AppText>
            {r.can_mark && sid ? (
              <StaffActions>{(["present", "late", "absent", "excused"] as const).map((s) => (
                <StaffBtn key={s} title={ATT[s]!} variant={cur === s ? "primary" : "secondary"} onPress={() => void run(() => evtMark(sid, p.app_id, p.student_id, cur === s ? null : s), tr("eva.done"), () => q.reload())} />
              ))}</StaffActions>
            ) : <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{ATT[cur] ?? "—"}</AppText>}
          </SCard>
        );
      })}
    </View>
  );
};

/* ---------------- موافقات الرحلة ---------------- */
export const ConsentsTab: React.FC<{ item: EvtItem }> = ({ item }) => {
  const tr = useT();
  const th = useTheme();
  const q = useLoad(() => evtConsents(item.id), [item.id]);
  const [f, setF] = useState("");
  useEffect(() => { const t = setInterval(q.reload, 20000); return () => clearInterval(t); }, [q.reload]);
  if (!q.data) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const all = q.data; const n = (d: string | null) => all.filter((x) => x.decision === d).length;
  const rows = all.filter((x) => !f || (f === "none" ? !x.decision : x.decision === f));
  const dec = (d: string | null) => (d === "approved" ? tr("fam.approved") : d === "declined" ? tr("ei.declined") : tr("ei.decNone"));
  return (
    <View style={{ gap: 10 }}>
      <SChips label={tr("ei.filter")} items={[{ key: "", label: tr("ei.chipAll", { n: num(String(all.length)) }) }, { key: "approved", label: tr("ei.chipApproved", { n: num(String(n("approved"))) }) }, { key: "declined", label: tr("ei.chipDeclined", { n: num(String(n("declined"))) }) }, { key: "none", label: tr("ei.chipNone", { n: num(String(n(null))) }) }]} value={f} onChange={(v: string) => setF(v)} />
      {item.caps["export"] ? <ExportBtn title={tr("ei.consentsTitle", { title: item.title })} head={[tr("fam.student"), tr("ei.colSection"), tr("ei.reply"), tr("ei.guardian"), tr("ei.replyAt"), tr("ei.emg"), tr("fam.emgPhone"), tr("ei.medical"), tr("ei.medNotes")]}
        rows={rows.map((x) => [x.student, x.section ?? "", dec(x.decision), x.by ?? "", x.at ? fmtDT(x.at) : "", x.emergency_name ?? "", x.emergency_phone ?? "", x.medical_ack ? tr("ei.yes") : "", x.medical_note ?? ""])} disabled={!rows.length} /> : null}
      {item.consent_deadline ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("ei.replyDeadlineLine", { at: fmtDT(item.consent_deadline) })}</AppText> : null}
      {!rows.length ? <DataState empty emptyTitle={tr("ei.noRecords")} /> : rows.map((x) => (
        <SCard key={x.student_id}>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <AppText weight="bold" color={th.s.ink} style={{ flex: 1, fontSize: 14 }}>{x.student}</AppText>
            <SBadge label={dec(x.decision)} tone={x.decision === "approved" ? "mint" : x.decision === "declined" ? "danger" : "muted"} />
          </View>
          {x.section ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{x.section}</AppText> : null}
          {x.decision ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{`${x.by ?? ""} · ${fmtDT(x.at)}`}</AppText> : null}
          {x.emergency_name ? <AppText color={th.s.ink} style={{ fontSize: 12 }}>{tr("ei.emgLine", { name: x.emergency_name, phone: x.emergency_phone ? num(x.emergency_phone) : "" })}</AppText> : null}
          {x.medical_note ? <AppText color={th.s.ink} style={{ fontSize: 12 }}>{tr("ei.medLine", { note: x.medical_note })}</AppText> : null}
        </SCard>
      ))}
    </View>
  );
};

/* ---------------- التفويض ---------------- */
export const StaffTab: React.FC<{ item: EvtItem; onChanged: () => void }> = ({ item, onChanged }) => {
  const tr = useT();
  const th = useTheme();
  const [pick, setPick] = useState<string[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [caps, setCaps] = useState<string[]>(["apps"]);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  return (
    <View style={{ gap: 12 }}>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("ei.delegateNote")}</AppText>
      {node}
      {item.staff?.length ? item.staff.map((s) => (
        <SCard key={s.user_id}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 14 }}>{s.name}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{s.caps.map((c) => STAFF_CAPS[c]).join(tr("efo.listSep"))}</AppText>
          <StaffActions><StaffBtn title={tr("ei.revoke")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("ei.revoke"), tr("ei.revokeMsg", { name: s.name }), tr("ei.revokeBtn"))) await run(() => evtStaffSet(item.id, s.user_id, []), tr("eva.done"), onChanged); }} /></StaffActions>
        </SCard>
      )) : <DataState empty emptyTitle={tr("ei.noStaff")} />}
      <Group title={tr("ei.delegateTitle")}>
        <PersonPick purpose="evt_staff" school={item.school_id} value={pick} onChange={setPick} single label={tr("ei.staffMember")} names={names} onNames={setNames} />
        {Object.entries(STAFF_CAPS).map(([k, l]) => <Toggle key={k} label={l} value={caps.includes(k)} onChange={(on) => setCaps(on ? [...caps, k] : caps.filter((x) => x !== k))} />)}
        <StaffActions><StaffBtn title={tr("ei.saveDelegation")} disabled={!pick.length || !caps.length || busy} onPress={() => void run(() => evtStaffSet(item.id, pick[0]!, caps), tr("eva.done"), () => { setPick([]); onChanged(); })} /></StaffActions>
      </Group>
      {ask.node}
    </View>
  );
};

/** حالة التسجيل مع ما ينقص لقبول الطلبات عبر الرابط. */
export const RegChecklist: React.FC<{ it: EvtItem }> = ({ it }) => {
  const tr = useT();
  const th = useTheme();
  const now = Date.now();
  const steps: [boolean, string][] = [
    [it.status === "published", tr("ei.publishCourse")], [it.form_version > 0, tr("ei.formLinked")], [it.reg_open, tr("ei.regOpen")],
    [!it.reg_opens || new Date(it.reg_opens).getTime() <= now, tr("ei.regStarted")], [!it.reg_closes || new Date(it.reg_closes).getTime() > now, tr("ei.regNotEnded")], [it.link_active, tr("ei.linkActive")],
  ];
  return (
    <SCard>
      <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("ei.regState", { v: REG_STATE[it.reg_state] ?? it.reg_state })}</AppText>
      {steps.map(([ok, l]) => <AppText key={l} color={ok ? dk(th, "#0F7B5F", "fg") : th.s.text2} style={{ fontSize: 12.5 }}>{`${ok ? "✓" : "○"} ${l}`}</AppText>)}
    </SCard>
  );
};

/* ---------------- التفاصيل ---------------- */
export type ITab = "details" | "apps" | "people" | "consents" | "form" | "settings" | "log";
export const ItemDetail: React.FC<{ id: string; app?: string | null; initialTab?: ITab; onChanged: () => void; onClose: () => void }> = ({ id, app: initialApp, initialTab, onChanged, onClose }) => {
  const tr = useT();
  const th = useTheme();
  const q = useLoad(() => evtGet(id), [id]);
  const [tab, setTab] = useState<ITab>(initialApp ? "apps" : (initialTab ?? "details"));
  const [statusF, setStatusF] = useState("");
  const [editing, setEditing] = useState(false);
  const [app, setApp] = useState<string | null>(initialApp ?? null);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const refresh = () => { q.reload(); onChanged(); };
  const it = q.data;
  const tabs = useMemo(() => {
    if (!it) return [] as [ITab, string][];
    const c = it.caps;
    return [["details", tr("ei.tabDetails")],
      ...(it.kind === "course" && c["apps"] ? [["apps", tr("ei.tabApps", { n: num(String(it.apps.total)) })] as [ITab, string]] : []),
      ...(c["attend"] || c["apps"] || c["export"] ? [["people", it.kind === "course" ? tr("ei.tabPeopleCourse", { n: num(String(it.apps.accepted)) }) : tr("ei.tabPeople")] as [ITab, string]] : []),
      ...(it.kind === "trip" && c["consents"] ? [["consents", tr("ei.tabConsents")] as [ITab, string]] : []),
      ...(it.kind === "course" ? [["form", tr("ei.tabForm")] as [ITab, string]] : []),
      ...(it.kind === "course" && it.staff ? [["settings", tr("ei.tabSettings")] as [ITab, string]] : []),
      ["log", tr("ei.tabLog")]] as [ITab, string][];
  }, [it, tr]);
  if (!it) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const c = it.caps;
  const url = it.token ? `${CONFIG.platformUrl}/join/${it.token}` : null;
  const act = (action: string, ok = tr("eva.done"), reason?: string) => run(() => evtSetStatus(id, it.rev, action, reason ?? null), ok, refresh);
  const lnk = (a: string) => run(() => evtLink(id, it.rev, a), tr("eva.done"), refresh);
  const [stLabel, stTone] = ITEM_STATUS[it.status] ?? [it.status, "muted" as const];
  const manage = !!(c["edit"] || c["publish"] || c["link"]);
  return (
    <View style={{ gap: 12 }}>
      <SCard>
        <AppText color={th.s.text2} style={{ fontSize: 12 }}>{`${KIND[it.kind]} · ${it.school}${it.category ? ` · ${it.category}` : ""}`}</AppText>
        <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17, lineHeight: 26 }}>{it.title}</AppText>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <SBadge label={stLabel} tone={stTone} />
          {it.kind === "course" && it.status === "published" ? <AppText color={th.s.primary} style={{ fontSize: 12 }}>{REG_STATE[it.reg_state] ?? ""}</AppText> : null}
        </View>
        <StaffActions><StaffBtn title={tr("ei.back")} variant="ghost" onPress={onClose} /></StaffActions>
      </SCard>
      {it.kind === "course" ? (
        <SCard>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(["new", "review", "info_needed", "accepted", "rejected", "cancelled"] as const).map((s) => (
              <StaffBtn key={s} variant="secondary" title={`${APP_STATUS[s]![0]}: ${num(String(it.apps[s]))}`} onPress={() => { setStatusF(s); setApp(null); setTab(s === "accepted" ? "people" : "apps"); }} />
            ))}
          </View>
          {it.capacity ? <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("ei.seatsLine", { a: num(String(it.apps.accepted)), c: num(String(it.capacity)) })}</AppText> : null}
        </SCard>
      ) : null}
      <SChips label={tr("ei.tabs")} items={tabs.map(([k, l]) => ({ key: k, label: l }))} value={tab} onChange={(v: ITab) => { setTab(v); if (v !== "apps") setApp(null); }} />
      {node}
      {tab === "details" ? (editing ? (
        <ItemForm kind={it.kind} school={it.school_id} item={it} onClose={() => setEditing(false)} onDone={() => { setEditing(false); refresh(); }} />
      ) : (
        <View style={{ gap: 12 }}>
          {!manage ? <Notice tone="info">{tr("ei.viewOnlyItem")}</Notice> : null}
          <StaffActions>
            {c["edit"] && ["draft", "published"].includes(it.status) ? <StaffBtn title={tr("efo.edit")} variant="secondary" onPress={() => setEditing(true)} /> : null}
            {c["publish"] && it.status === "draft" ? <StaffBtn title={tr("efo.publishBtn")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("efo.publishBtn"), it.kind === "course" ? tr("ei.publishCourseMsg") : tr("ei.publishEventMsg"), tr("efo.publishBtn"))) await act("publish"); }} /> : null}
            {c["publish"] && it.kind === "course" && it.status === "published" ? (it.reg_open ? <StaffBtn title={tr("ei.closeReg")} variant="secondary" disabled={busy} onPress={() => void act("close_reg")} /> : <StaffBtn title={tr("ei.openReg")} disabled={busy} onPress={() => void act("open_reg")} />) : null}
            {c["publish"] && it.status === "published" ? <StaffBtn title={tr("ei.complete")} variant="secondary" disabled={busy} onPress={async () => { if (await ask.confirm(tr("ei.complete"), tr("ei.completeMsg"), tr("ei.complete"))) await act("complete"); }} /> : null}
            {c["publish"] && ["draft", "published"].includes(it.status) ? <StaffBtn title={tr("fam.cancel")} variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("ei.cancelEvent"), label: tr("ei.cancelReasonLabel"), required: true, confirm: tr("ei.cancelEvent") }); if (r) await act("cancel", tr("eva.done"), r); }} /> : null}
            {c["publish"] && ["completed", "cancelled"].includes(it.status) ? <StaffBtn title={tr("ei.archive")} variant="secondary" disabled={busy} onPress={() => void act("archive")} /> : null}
          </StaffActions>
          <ItemFiles item={it.id} canEdit={!!c["edit"] && !["cancelled", "archived"].includes(it.status)} />
          {it.status === "cancelled" ? <Notice tone="error">{tr("ei.cancelReasonLine", { r: it.cancel_reason ?? "" })}</Notice> : null}
          {it.kind === "course" && it.status === "published" && it.form_version === 0 ? <Notice tone="warning">{tr("ei.publishFormFirst")}</Notice> : null}
          {it.kind === "course" ? <RegChecklist it={it} /> : null}
          {it.kind === "course" && url && (c["link"] || c["publish"]) ? (
            <SCard>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("ei.regLink", { v: it.link_active ? tr("ei.active") : tr("ei.inactive") })}</AppText>
              <AppText color={th.s.text2} selectable style={{ fontSize: 12, textAlign: "left", writingDirection: "ltr" }}>{url}</AppText>
              <StaffActions>
                <StaffBtn title={tr("ei.share")} variant="secondary" onPress={() => void Share.share({ message: url })} />
                <StaffBtn title={tr("efo.preview")} variant="secondary" onPress={() => void Linking.openURL(url)} />
                {c["link"] ? (it.link_active ? <StaffBtn title={tr("ei.disableLink")} variant="secondary" disabled={busy} onPress={() => void lnk("disable")} /> : <StaffBtn title={tr("ei.enableLink")} variant="secondary" disabled={busy} onPress={() => void lnk("enable")} />) : null}
                {c["link"] ? <StaffBtn title={tr("ei.renew")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("ei.renewTitle"), tr("ei.renewMsg"), tr("ei.renew"))) await lnk("renew"); }} /> : null}
              </StaffActions>
              {it.audience === "internal" ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("ei.internalNote")}</AppText> : null}
            </SCard>
          ) : null}
          <SCard>
            <Kv k={tr("ei.mode")} v={MODE[it.mode] ?? it.mode} /><Kv k={tr("ei.kvLocation")} v={it.location} />
            {it.kind === "course" ? (<><Kv k={tr("eva.col.category")} v={AUDIENCE[it.audience]} /><Kv k={tr("ei.kvTrainer")} v={it.trainer} /><Kv k={tr("ei.regOpens")} v={fmtDT(it.reg_opens)} /><Kv k={tr("ei.regCloses")} v={fmtDT(it.reg_closes)} /></>)
              : (<><Kv k={tr("ei.kvAudience")} v={it.target?.all ? tr("ei.allStudents") : tr("ei.sectionsCount", { n: num(String(it.target?.sections?.length ?? 0)) })} /><Kv k={tr("ei.targetsCount")} v={num(String(it.targets ?? 0))} /></>)}
            <Kv k={tr("ei.kvCapacity")} v={it.capacity ? num(String(it.capacity)) : tr("ei.unlimited")} />
            {it.kind === "trip" ? (<><Kv k={tr("ei.consentKv")} v={it.consent_required ? tr("ei.consentUntil", { at: fmtDT(it.consent_deadline) }) : tr("ei.notRequired")} /><Kv k={tr("ei.emgMedKv")} v={`${it.need_emergency ? tr("ei.emgData") : "—"} · ${it.need_medical ? tr("ei.medical") : "—"}`} /></>) : null}
            <Kv k={tr("ei.createdBy")} v={`${it.created_by} · ${fmtD(it.created_at)}`} />
          </SCard>
          {it.extra_fields?.some((f) => f.kind !== "section") ? (
            <SCard><AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("ei.extraTitle")}</AppText>
              {it.extra_fields.filter((f) => f.kind !== "section").map((f) => <Kv key={f.id} k={f.label} v={answerText(f, it.extra?.[f.id])} />)}</SCard>
          ) : null}
          <TplUpdate item={it} which="item" onDone={refresh} />
          {it.description ? <AppText color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 22 }}>{it.description}</AppText> : null}
          {it.conditions ? <Notice tone="info">{tr("ei.conditionsLine", { v: it.conditions })}</Notice> : null}
          <SCard><AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("ei.sessions")}</AppText>
            {it.session_list.length ? it.session_list.map((s, i) => <AppText key={s.id ?? i} color={th.s.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${s.title ? `${s.title}: ` : ""}${fmtDT(s.starts_at)}${s.ends_at ? ` ← ${fmtDT(s.ends_at)}` : ""}`}</AppText>) : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("ei.noSessions")}</AppText>}
          </SCard>
        </View>
      )) : null}
      {tab === "apps" ? (app ? <AppDetail id={app} onClose={() => setApp(null)} onChanged={refresh} /> : <AppsList org={it.org_id} item={it.id} status={statusF} setStatus={setStatusF} open={(a) => setApp(a)} />) : null}
      {tab === "people" ? <PeopleTab item={it} /> : null}
      {tab === "consents" ? <ConsentsTab item={it} /> : null}
      {tab === "form" ? <FormEditor item={it.id} onChanged={refresh} /> : null}
      {tab === "settings" ? <StaffTab item={it} onChanged={refresh} /> : null}
      {tab === "log" ? <LogList log={it.log} /> : null}
      {ask.node}
    </View>
  );
};
void evtConsents;
