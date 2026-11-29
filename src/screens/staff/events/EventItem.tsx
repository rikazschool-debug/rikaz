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
import { T } from "../../../theme/teacher";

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
  const H = (id: string) => (core[id]?.help ? <AppText color={T.text2} style={{ fontSize: 12 }}>{core[id]!.help}</AppText> : null);
  const updS = (i: number, p: Partial<Session>) => set({ sessions: d.sessions.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const newId = React.useRef("");
  const save = () => run(async () => {
    if (!d.title.trim()) throw new Error("أدخل الاسم");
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
  }, item ? "حُفظت التعديلات" : "حُفظت مسودة", () => onDone(newId.current));
  return (
    <View style={{ gap: 12 }}>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>{item ? `تعديل ${KIND[kind]}` : `${KIND[kind]} جديدة`}</AppText>
      {changed ? <Notice tone="warning">نُشر تعديل جديد على نموذج هذا القسم أثناء التعبئة. حُدّثت الحقول الإضافية؛ راجعها ثم احفظ مرة أخرى.</Notice> : null}
      <Group title="١. البيانات الأساسية">
        <TextField label={L("title", "الاسم")} value={d.title} maxLength={150} onChangeText={(v) => set({ title: v })} />{H("title")}
        <TextField label={L("description", "الوصف")} value={d.description} multiline maxLength={4000} onChangeText={(v) => set({ description: v })} />{H("description")}
        <TextField label="التصنيف" value={d.category} maxLength={80} hint={kind === "course" ? "مثال: مهارات رقمية" : "مثال: ثقافية"} onChangeText={(v) => set({ category: v })} />
        <PickField label="طريقة الحضور" value={d.mode} options={Object.keys(MODE)} fmt={(v) => MODE[v] ?? v} onChange={(v) => set({ mode: v })} />
        <TextField label={L("location", "المكان أو الرابط")} value={d.location} maxLength={200} onChangeText={(v) => set({ location: v })} />{H("location")}
        {kind === "course" ? <TextField label={L("trainer", "المدرب (اختياري)")} value={d.trainer} maxLength={120} onChangeText={(v) => set({ trainer: v })} /> : null}
      </Group>
      <Group title={`٢. ${L("sessions", "المواعيد")}`}>
        {H("sessions")}
        {d.sessions.map((s, i) => (
          <View key={i} style={{ gap: 8 }}>
            <TextField label={`عنوان الجلسة ${i + 1}`} value={s.title ?? ""} onChangeText={(v) => updS(i, { title: v })} />
            <DateTimeField label={`بداية الجلسة ${i + 1}`} value={s.starts_at} onChange={(v) => updS(i, { starts_at: v })} />
            <DateTimeField label={`نهاية الجلسة ${i + 1}`} value={s.ends_at ?? ""} optional onChange={(v) => updS(i, { ends_at: v || null })} />
            {d.sessions.length > 1 ? <StaffActions><StaffBtn title="حذف الجلسة" variant="ghost" onPress={() => set({ sessions: d.sessions.filter((_, j) => j !== i) })} /></StaffActions> : null}
          </View>
        ))}
        <StaffActions><StaffBtn title="+ إضافة جلسة" variant="secondary" onPress={() => set({ sessions: [...d.sessions, { title: null, starts_at: "", ends_at: null, location: null }] })} /></StaffActions>
      </Group>
      {kind === "course" ? (
        <Group title="٣. التسجيل">
          <PickField label="الفئة المستهدفة" value={d.audience} options={Object.keys(AUDIENCE)} fmt={(v) => AUDIENCE[v] ?? v} onChange={(v) => set({ audience: v })} />
          <TextField label={L("capacity", "السعة (المقاعد)")} value={d.capacity} keyboardType="number-pad" ltr onChangeText={(v) => set({ capacity: v.replace(/\D/g, "") })} />
          <DateTimeField label="بداية التسجيل" value={d.reg_opens} optional onChange={(v) => set({ reg_opens: v })} />
          <DateTimeField label="نهاية التسجيل" value={d.reg_closes} optional onChange={(v) => set({ reg_closes: v })} />
          <TextField label={L("conditions", "الشروط")} value={d.conditions} multiline maxLength={4000} onChangeText={(v) => set({ conditions: v })} />
        </Group>
      ) : (
        <Group title={`٣. الجمهور${kind === "trip" ? " والموافقات" : ""}`}>
          <Toggle label="كل طلاب المدرسة" value={!!d.target.all} onChange={(v) => set({ target: v ? { all: true } : { sections: [] } })} />
          {!d.target.all ? (
            sections.loading ? <DataState loading /> : (
              <View style={{ gap: 4 }}>{(sections.data ?? []).map((s) => <Toggle key={s.id} label={s.name} value={d.target.sections?.includes(s.id) ?? false} onChange={(on) => set({ target: { sections: on ? [...(d.target.sections ?? []), s.id] : (d.target.sections ?? []).filter((x) => x !== s.id) } })} />)}</View>
            )
          ) : null}
          <TextField label="السعة (اختياري)" value={d.capacity} keyboardType="number-pad" ltr onChangeText={(v) => set({ capacity: v.replace(/\D/g, "") })} />
          {kind === "trip" ? (
            <>
              <Toggle label="تتطلب موافقة ولي الأمر" value={d.consent_required} onChange={(v) => set({ consent_required: v })} />
              {d.consent_required ? <DateTimeField label="آخر موعد للرد" value={d.consent_deadline} optional onChange={(v) => set({ consent_deadline: v })} /> : null}
              <Toggle label="بيانات تواصل للطوارئ" value={d.need_emergency} onChange={(v) => set({ need_emergency: v })} />
              <Toggle label="إقرار طبي" value={d.need_medical} onChange={(v) => set({ need_medical: v })} />
            </>
          ) : null}
          <TextField label={L("conditions", "التعليمات والشروط")} value={d.conditions} multiline maxLength={4000} onChangeText={(v) => set({ conditions: v })} />
        </Group>
      )}
      {xFields.some((f) => f.kind !== "section") ? <Group title="٤. بيانات إضافية"><FormFields fields={xFields} cat="internal" value={extra} onChange={setExtra} /></Group> : null}
      {node}
      <StaffActions>
        <StaffBtn title={busy ? "جارٍ الحفظ…" : item ? "حفظ التعديلات" : "حفظ مسودة"} disabled={busy || (!item && !eff.data)} onPress={() => void save()} />
        <StaffBtn title="إلغاء" variant="secondary" onPress={onClose} />
      </StaffActions>
    </View>
  );
};

/* ---------------- المشاركون والحضور ---------------- */
export const PeopleTab: React.FC<{ item: EvtItem }> = ({ item }) => {
  const q = useLoad(() => evtRoster(item.id), [item.id, item.rev]);
  const [sid, setSid] = useState("");
  const [marks, setMarks] = useState<Record<string, string>>({});
  const { run, node } = useRunner();
  const r = q.data;
  useEffect(() => { if (r?.sessions.length && !sid) setSid(r.sessions[0]!.id); }, [r, sid]);
  useEffect(() => { if (r) setMarks(Object.fromEntries(r.marks.map((x) => [`${x.session_id}|${x.app_id ?? x.student_id}`, x.status]))); }, [r]);
  if (!r) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const head = ["المشارك", "الفئة", "المصدر", item.kind === "course" ? "الرقم المرجعي" : "الشعبة", ...r.sessions.map((s, i) => s.title || `الجلسة ${i + 1}`)];
  const rows = r.people.map((p) => [p.name, CATEGORY[p.category] ?? p.category, SOURCE[p.source] ?? p.source, p.extra ?? "", ...r.sessions.map((s) => ATT[marks[`${s.id}|${p.app_id ?? p.student_id}`] ?? ""] ?? "—")]);
  return (
    <View style={{ gap: 10 }}>
      {r.sessions.length > 0 ? <PickField label="الجلسة" value={sid} options={r.sessions.map((s) => s.id)} fmt={(v) => { const i = r.sessions.findIndex((s) => s.id === v); const s = r.sessions[i]!; return `${s.title || `الجلسة ${i + 1}`} — ${fmtDT(s.starts_at)}`; }} onChange={setSid} /> : null}
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${num(String(r.people.length))} مشارك${item.kind === "trip" && item.consent_required ? " (الموافَق عليهم فقط)" : ""}`}</AppText>
      {item.caps["export"] ? <ExportBtn title={`كشف المشاركين — ${item.title}`} head={head} rows={rows} disabled={!r.people.length} /> : null}
      {node}
      {!r.people.length ? <DataState empty emptyTitle="لا يوجد مشاركون بعد" emptyHint={item.kind === "course" ? "يظهر هنا المقبولون فقط." : "يظهر هنا الطلاب المستهدفون (والموافَق عليهم عند اشتراط الموافقة)."} /> : r.people.map((p) => {
        const k = p.app_id ?? p.student_id!; const cur = marks[`${sid}|${k}`] ?? "";
        return (
          <SCard key={k}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 14 }}>{p.name}</AppText>
            <AppText color={T.text2} style={{ fontSize: 12 }}>{`${CATEGORY[p.category] ?? ""} · ${SOURCE[p.source] ?? ""}${p.extra ? ` · ${p.extra}` : ""}`}</AppText>
            {r.can_mark && sid ? (
              <StaffActions>{(["present", "late", "absent", "excused"] as const).map((s) => (
                <StaffBtn key={s} title={ATT[s]!} variant={cur === s ? "primary" : "secondary"} onPress={() => void run(() => evtMark(sid, p.app_id, p.student_id, cur === s ? null : s), "تم", () => q.reload())} />
              ))}</StaffActions>
            ) : <AppText color={T.ink} style={{ fontSize: 12.5 }}>{ATT[cur] ?? "—"}</AppText>}
          </SCard>
        );
      })}
    </View>
  );
};

/* ---------------- موافقات الرحلة ---------------- */
export const ConsentsTab: React.FC<{ item: EvtItem }> = ({ item }) => {
  const q = useLoad(() => evtConsents(item.id), [item.id]);
  const [f, setF] = useState("");
  useEffect(() => { const t = setInterval(q.reload, 20000); return () => clearInterval(t); }, [q.reload]);
  if (!q.data) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const all = q.data; const n = (d: string | null) => all.filter((x) => x.decision === d).length;
  const rows = all.filter((x) => !f || (f === "none" ? !x.decision : x.decision === f));
  const dec = (d: string | null) => (d === "approved" ? "موافق" : d === "declined" ? "رافض" : "لم يرد");
  return (
    <View style={{ gap: 10 }}>
      <SChips label="تصفية" items={[{ key: "", label: `الكل (${num(String(all.length))})` }, { key: "approved", label: `موافق (${num(String(n("approved")))})` }, { key: "declined", label: `رافض (${num(String(n("declined")))})` }, { key: "none", label: `لم يرد (${num(String(n(null)))})` }]} value={f} onChange={(v: string) => setF(v)} />
      {item.caps["export"] ? <ExportBtn title={`موافقات الرحلة — ${item.title}`} head={["الطالب", "الشعبة", "الرد", "ولي الأمر", "وقت الرد", "طوارئ", "جوال الطوارئ", "إقرار طبي", "ملاحظات صحية"]}
        rows={rows.map((x) => [x.student, x.section ?? "", dec(x.decision), x.by ?? "", x.at ? fmtDT(x.at) : "", x.emergency_name ?? "", x.emergency_phone ?? "", x.medical_ack ? "نعم" : "", x.medical_note ?? ""])} disabled={!rows.length} /> : null}
      {item.consent_deadline ? <AppText color={T.text2} style={{ fontSize: 12 }}>{`آخر موعد للرد: ${fmtDT(item.consent_deadline)}`}</AppText> : null}
      {!rows.length ? <DataState empty emptyTitle="لا توجد سجلات" /> : rows.map((x) => (
        <SCard key={x.student_id}>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <AppText weight="bold" color={T.ink} style={{ flex: 1, fontSize: 14 }}>{x.student}</AppText>
            <SBadge label={dec(x.decision)} tone={x.decision === "approved" ? "mint" : x.decision === "declined" ? "danger" : "muted"} />
          </View>
          {x.section ? <AppText color={T.text2} style={{ fontSize: 12 }}>{x.section}</AppText> : null}
          {x.decision ? <AppText color={T.text2} style={{ fontSize: 12 }}>{`${x.by ?? ""} · ${fmtDT(x.at)}`}</AppText> : null}
          {x.emergency_name ? <AppText color={T.ink} style={{ fontSize: 12 }}>{`طوارئ: ${x.emergency_name} ${x.emergency_phone ? num(x.emergency_phone) : ""}`}</AppText> : null}
          {x.medical_note ? <AppText color={T.ink} style={{ fontSize: 12 }}>{`صحي: ${x.medical_note}`}</AppText> : null}
        </SCard>
      ))}
    </View>
  );
};

/* ---------------- التفويض ---------------- */
export const StaffTab: React.FC<{ item: EvtItem; onChanged: () => void }> = ({ item, onChanged }) => {
  const [pick, setPick] = useState<string[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [caps, setCaps] = useState<string[]>(["apps"]);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  return (
    <View style={{ gap: 12 }}>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>فوّض موظفًا من كادر المدرسة لإدارة هذه الدورة فقط. يتحقق الخادم من التفويض في كل إجراء؛ سحبه يسري فورًا حتى لو كانت صفحته مفتوحة.</AppText>
      {node}
      {item.staff?.length ? item.staff.map((s) => (
        <SCard key={s.user_id}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 14 }}>{s.name}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{s.caps.map((c) => STAFF_CAPS[c]).join("، ")}</AppText>
          <StaffActions><StaffBtn title="سحب التفويض" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("سحب التفويض", `سحب تفويض ${s.name}؟`, "سحب")) await run(() => evtStaffSet(item.id, s.user_id, []), "تم", onChanged); }} /></StaffActions>
        </SCard>
      )) : <DataState empty emptyTitle="لا يوجد موظفون مفوضون" />}
      <Group title="تفويض موظف">
        <PersonPick purpose="evt_staff" school={item.school_id} value={pick} onChange={setPick} single label="الموظف" names={names} onNames={setNames} />
        {Object.entries(STAFF_CAPS).map(([k, l]) => <Toggle key={k} label={l} value={caps.includes(k)} onChange={(on) => setCaps(on ? [...caps, k] : caps.filter((x) => x !== k))} />)}
        <StaffActions><StaffBtn title="حفظ التفويض" disabled={!pick.length || !caps.length || busy} onPress={() => void run(() => evtStaffSet(item.id, pick[0]!, caps), "تم", () => { setPick([]); onChanged(); })} /></StaffActions>
      </Group>
      {ask.node}
    </View>
  );
};

/** حالة التسجيل مع ما ينقص لقبول الطلبات عبر الرابط. */
export const RegChecklist: React.FC<{ it: EvtItem }> = ({ it }) => {
  const now = Date.now();
  const steps: [boolean, string][] = [
    [it.status === "published", "نشر الدورة"], [it.form_version > 0, "نموذج طلبات التسجيل مرتبط"], [it.reg_open, "فتح التسجيل"],
    [!it.reg_opens || new Date(it.reg_opens).getTime() <= now, "بدأت فترة التسجيل"], [!it.reg_closes || new Date(it.reg_closes).getTime() > now, "لم تنتهِ فترة التسجيل"], [it.link_active, "رابط التسجيل مفعّل"],
  ];
  return (
    <SCard>
      <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{`حالة التسجيل: ${REG_STATE[it.reg_state] ?? it.reg_state}`}</AppText>
      {steps.map(([ok, l]) => <AppText key={l} color={ok ? "#0F7B5F" : T.text2} style={{ fontSize: 12.5 }}>{`${ok ? "✓" : "○"} ${l}`}</AppText>)}
    </SCard>
  );
};

/* ---------------- التفاصيل ---------------- */
export type ITab = "details" | "apps" | "people" | "consents" | "form" | "settings" | "log";
export const ItemDetail: React.FC<{ id: string; app?: string | null; initialTab?: ITab; onChanged: () => void; onClose: () => void }> = ({ id, app: initialApp, initialTab, onChanged, onClose }) => {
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
    return [["details", "التفاصيل"],
      ...(it.kind === "course" && c["apps"] ? [["apps", `الطلبات (${num(String(it.apps.total))})`] as [ITab, string]] : []),
      ...(c["attend"] || c["apps"] || c["export"] ? [["people", it.kind === "course" ? `المقبولون والحضور (${num(String(it.apps.accepted))})` : "المشاركون والحضور"] as [ITab, string]] : []),
      ...(it.kind === "trip" && c["consents"] ? [["consents", "موافقات أولياء الأمور"] as [ITab, string]] : []),
      ...(it.kind === "course" ? [["form", "إعدادات النموذج"] as [ITab, string]] : []),
      ...(it.kind === "course" && it.staff ? [["settings", "الإعدادات والتفويض"] as [ITab, string]] : []),
      ["log", "سجل التغييرات"]] as [ITab, string][];
  }, [it]);
  if (!it) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const c = it.caps;
  const url = it.token ? `${CONFIG.platformUrl}/join/${it.token}` : null;
  const act = (action: string, ok = "تم", reason?: string) => run(() => evtSetStatus(id, it.rev, action, reason ?? null), ok, refresh);
  const lnk = (a: string) => run(() => evtLink(id, it.rev, a), "تم", refresh);
  const [stLabel, stTone] = ITEM_STATUS[it.status] ?? [it.status, "muted" as const];
  const manage = !!(c["edit"] || c["publish"] || c["link"]);
  return (
    <View style={{ gap: 12 }}>
      <SCard>
        <AppText color={T.text2} style={{ fontSize: 12 }}>{`${KIND[it.kind]} · ${it.school}${it.category ? ` · ${it.category}` : ""}`}</AppText>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17, lineHeight: 26 }}>{it.title}</AppText>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <SBadge label={stLabel} tone={stTone} />
          {it.kind === "course" && it.status === "published" ? <AppText color="#0F5145" style={{ fontSize: 12 }}>{REG_STATE[it.reg_state] ?? ""}</AppText> : null}
        </View>
        <StaffActions><StaffBtn title="رجوع للقائمة" variant="ghost" onPress={onClose} /></StaffActions>
      </SCard>
      {it.kind === "course" ? (
        <SCard>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(["new", "review", "info_needed", "accepted", "rejected", "cancelled"] as const).map((s) => (
              <StaffBtn key={s} variant="secondary" title={`${APP_STATUS[s]![0]}: ${num(String(it.apps[s]))}`} onPress={() => { setStatusF(s); setApp(null); setTab(s === "accepted" ? "people" : "apps"); }} />
            ))}
          </View>
          {it.capacity ? <AppText color={T.ink} style={{ fontSize: 12.5 }}>{`المقاعد: ${num(String(it.apps.accepted))} / ${num(String(it.capacity))}`}</AppText> : null}
        </SCard>
      ) : null}
      <SChips label="التبويبات" items={tabs.map(([k, l]) => ({ key: k, label: l }))} value={tab} onChange={(v: ITab) => { setTab(v); if (v !== "apps") setApp(null); }} />
      {node}
      {tab === "details" ? (editing ? (
        <ItemForm kind={it.kind} school={it.school_id} item={it} onClose={() => setEditing(false)} onDone={() => { setEditing(false); refresh(); }} />
      ) : (
        <View style={{ gap: 12 }}>
          {!manage ? <Notice tone="info">عرض فقط — ليست لديك صلاحية إدارة هذا العنصر.</Notice> : null}
          <StaffActions>
            {c["edit"] && ["draft", "published"].includes(it.status) ? <StaffBtn title="تعديل" variant="secondary" onPress={() => setEditing(true)} /> : null}
            {c["publish"] && it.status === "draft" ? <StaffBtn title="نشر" disabled={busy} onPress={async () => { if (await ask.confirm("نشر", it.kind === "course" ? "نشر الدورة؟ (التسجيل يُفتح بخطوة منفصلة)" : "نشر الفعالية وإشعار أولياء الأمور والطلاب المستهدفين؟", "نشر")) await act("publish"); }} /> : null}
            {c["publish"] && it.kind === "course" && it.status === "published" ? (it.reg_open ? <StaffBtn title="إغلاق التسجيل" variant="secondary" disabled={busy} onPress={() => void act("close_reg")} /> : <StaffBtn title="فتح التسجيل" disabled={busy} onPress={() => void act("open_reg")} />) : null}
            {c["publish"] && it.status === "published" ? <StaffBtn title="إكمال" variant="secondary" disabled={busy} onPress={async () => { if (await ask.confirm("إكمال", "تأكيد إكمال الفعالية؟ لن يمكن تعديلها بعد ذلك.", "إكمال")) await act("complete"); }} /> : null}
            {c["publish"] && ["draft", "published"].includes(it.status) ? <StaffBtn title="إلغاء" variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "إلغاء الفعالية", label: "سبب الإلغاء (يظهر للمتقدمين وأولياء الأمور)", required: true, confirm: "إلغاء الفعالية" }); if (r) await act("cancel", "تم", r); }} /> : null}
            {c["publish"] && ["completed", "cancelled"].includes(it.status) ? <StaffBtn title="أرشفة" variant="secondary" disabled={busy} onPress={() => void act("archive")} /> : null}
          </StaffActions>
          <ItemFiles item={it.id} canEdit={!!c["edit"] && !["cancelled", "archived"].includes(it.status)} />
          {it.status === "cancelled" ? <Notice tone="error">{`سبب الإلغاء: ${it.cancel_reason ?? ""}`}</Notice> : null}
          {it.kind === "course" && it.status === "published" && it.form_version === 0 ? <Notice tone="warning">انشر نموذج التسجيل من تبويب «إعدادات النموذج» قبل فتح التسجيل.</Notice> : null}
          {it.kind === "course" ? <RegChecklist it={it} /> : null}
          {it.kind === "course" && url && (c["link"] || c["publish"]) ? (
            <SCard>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{`رابط التسجيل (${it.link_active ? "مفعّل" : "موقوف"})`}</AppText>
              <AppText color={T.text2} selectable style={{ fontSize: 12, textAlign: "left", writingDirection: "ltr" }}>{url}</AppText>
              <StaffActions>
                <StaffBtn title="مشاركة / نسخ" variant="secondary" onPress={() => void Share.share({ message: url })} />
                <StaffBtn title="معاينة" variant="secondary" onPress={() => void Linking.openURL(url)} />
                {c["link"] ? (it.link_active ? <StaffBtn title="إيقاف الرابط" variant="secondary" disabled={busy} onPress={() => void lnk("disable")} /> : <StaffBtn title="تفعيل الرابط" variant="secondary" disabled={busy} onPress={() => void lnk("enable")} />) : null}
                {c["link"] ? <StaffBtn title="تجديد" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("تجديد الرابط", "تجديد الرابط يوقف الرابط القديم نهائيًا. متابعة؟", "تجديد")) await lnk("renew"); }} /> : null}
              </StaffActions>
              {it.audience === "internal" ? <AppText color={T.text2} style={{ fontSize: 12 }}>الدورة لطلاب المدارس فقط: الرابط يعرض التفاصيل ويطلب الدخول بحساب ركاز للتسجيل.</AppText> : null}
            </SCard>
          ) : null}
          <SCard>
            <Kv k="طريقة الحضور" v={MODE[it.mode] ?? it.mode} /><Kv k="المكان" v={it.location} />
            {it.kind === "course" ? (<><Kv k="الفئة" v={AUDIENCE[it.audience]} /><Kv k="المدرب" v={it.trainer} /><Kv k="بداية التسجيل" v={fmtDT(it.reg_opens)} /><Kv k="نهاية التسجيل" v={fmtDT(it.reg_closes)} /></>)
              : (<><Kv k="الجمهور" v={it.target?.all ? "كل طلاب المدرسة" : `${num(String(it.target?.sections?.length ?? 0))} شعبة`} /><Kv k="عدد الطلاب المستهدفين" v={num(String(it.targets ?? 0))} /></>)}
            <Kv k="السعة" v={it.capacity ? num(String(it.capacity)) : "غير محددة"} />
            {it.kind === "trip" ? (<><Kv k="موافقة ولي الأمر" v={it.consent_required ? `مطلوبة حتى ${fmtDT(it.consent_deadline)}` : "غير مطلوبة"} /><Kv k="الطوارئ / الإقرار الطبي" v={`${it.need_emergency ? "بيانات طوارئ" : "—"} · ${it.need_medical ? "إقرار طبي" : "—"}`} /></>) : null}
            <Kv k="أنشأها" v={`${it.created_by} · ${fmtD(it.created_at)}`} />
          </SCard>
          {it.extra_fields?.some((f) => f.kind !== "section") ? (
            <SCard><AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>بيانات إضافية</AppText>
              {it.extra_fields.filter((f) => f.kind !== "section").map((f) => <Kv key={f.id} k={f.label} v={answerText(f, it.extra?.[f.id])} />)}</SCard>
          ) : null}
          <TplUpdate item={it} which="item" onDone={refresh} />
          {it.description ? <AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 22 }}>{it.description}</AppText> : null}
          {it.conditions ? <Notice tone="info">{`الشروط والتعليمات: ${it.conditions}`}</Notice> : null}
          <SCard><AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>المواعيد</AppText>
            {it.session_list.length ? it.session_list.map((s, i) => <AppText key={s.id ?? i} color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${s.title ? `${s.title}: ` : ""}${fmtDT(s.starts_at)}${s.ends_at ? ` ← ${fmtDT(s.ends_at)}` : ""}`}</AppText>) : <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد مواعيد.</AppText>}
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
