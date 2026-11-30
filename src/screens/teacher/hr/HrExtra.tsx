import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { FileText, Gavel, HeartHandshake, House, Mail, UserRound } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { Button, DataState, SubScreen, TextField } from "../../../components/teacher/TInner";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { SelectField } from "../../../components/SelectField";
import { Notice } from "../../../components/ui";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { supabase } from "../../../api/client";
import { HrBadge, HrCard, HrDivider, HrRow, HrSection, money, type Tone } from "./HrKit";
import { T } from "../../../theme/teacher";
import { t as tr, localeOf } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

const call = async <R,>(fn: string, args: Record<string, unknown>): Promise<R> => {
  const r = await supabase.rpc(fn as never, args as never);
  if (r.error) throw r.error;
  return r.data as R;
};

/** شريط التبويبات الأفقي بنفس ترتيب صفحة «خدماتي الوظيفية» في المنصة. */
export const HrChips: React.FC<{ items: { key: string; label: string }[]; active: string; onPick: (k: string) => void }> = ({ items, active, onPick }) => {
  const th = useTheme(); const x = use_x(th);
  return (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={x.chips}>
    {items.map((it) => (
      <Pressable key={it.key} accessibilityRole="button" accessibilityState={{ selected: active === it.key }} onPress={() => onPick(it.key)} style={[x.chip, active === it.key && x.chipOn]}>
        <AppText weight="bold" color={active === it.key ? "#FFFFFF" : dk(th, "#34544C", "fg")} style={x.chipT}>{it.label}</AppText>
      </Pressable>
    ))}
  </ScrollView>
);
};

const GENDER_f = (): Record<string, string> => ({ male: tr("wp10.HrExtra.1"), female: tr("wp10.HrExtra.2") });
const STATUS_f = (): Record<string, string> => ({ active: tr("wp10.HrExtra.3"), suspended: tr("wp10.HrExtra.4"), ended: tr("wp10.HrExtra.5"), archived: tr("wp10.HrExtra.6") });
type Rec = Record<string, unknown>;
const str = (v: unknown) => (v == null || v === "" ? "—" : String(v));

/** بياناتي وتعييناتي والعنوان (التعديل بصلاحية الخادم can_edit). */
export const HrMe: React.FC<{ emp: Rec; assignments: Rec[] }> = ({ emp, assignments }) => {
  const th = useTheme(); const x = use_x(th);
  const addr = useLoad(() => call<{ address: Rec | null; can_edit?: boolean }>("hr_address_get", { _emp: emp.id }), [String(emp.id)]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const fields: [string, string][] = [
    [tr("wp10.HrExtra.7"), str(emp.full_name)], [tr("wp10.HrExtra.8"), str(emp.employee_no)], [tr("wp10.HrExtra.9"), str(emp.job_title)], [tr("wp10.HrExtra.10"), STATUS_f()[String(emp.status)] ?? str(emp.status)],
    [tr("wp10.HrExtra.11"), GENDER_f()[String(emp.gender)] ?? "—"], [tr("wp10.HrExtra.12"), str(emp.email)], [tr("wp10.HrExtra.13"), str(emp.phone)], [tr("wp10.HrExtra.14"), str(emp.hire_date)],
    [tr("wp10.HrExtra.15"), str(emp.national_id)], [tr("wp10.HrExtra.16"), str(emp.nationality)], [tr("wp10.HrExtra.17"), str(emp.birth_date)],
  ];
  const a = addr.data?.address;
  const AF: [string, string][] = [[tr("wp10.HrExtra.18"), "city"], [tr("wp10.HrExtra.19"), "district"], [tr("wp10.HrExtra.20"), "street"], [tr("wp10.HrExtra.21"), "building"], [tr("wp10.HrExtra.22"), "postal_code"], [tr("wp10.HrExtra.23"), "details"]];
  return (
    <>
      <HrSection title={tr("wp10.HrExtra.24")} />
      <HrCard>
        {fields.map(([k, v], i) => (
          <React.Fragment key={k}>{i ? <HrDivider /> : null}
            <View style={x.kv}><AppText color={th.s.text2} style={x.k}>{k}</AppText><AppText weight="bold" color={th.s.ink} style={x.v}>{v}</AppText></View></React.Fragment>
        ))}
      </HrCard>
      <HrSection title={tr("wp10.HrExtra.25")} />
      <HrCard>
        {addr.data && a ? (a.masked ? (
          <View style={x.kv}><AppText color={th.s.text2} style={x.k}>{tr("wp10.HrExtra.18")}</AppText><AppText weight="bold" color={th.s.ink} style={x.v}>{str(a.city)}</AppText></View>
        ) : AF.filter(([, f]) => a[f]).map(([k, f], i) => (
          <React.Fragment key={f}>{i ? <HrDivider /> : null}
            <View style={x.kv}><AppText color={th.s.text2} style={x.k}>{k}</AppText><AppText weight="bold" color={th.s.ink} style={x.v}>{str(a[f])}</AppText></View></React.Fragment>
        ))) : <AppText color={th.s.text2} style={x.empty}>{addr.loading ? "…" : tr("wp10.HrExtra.26")}</AppText>}
        {a?.masked ? <AppText color={th.s.text2} style={x.note}>{tr("wp10.HrExtra.27")}</AppText> : null}
      </HrCard>
      {addr.data?.can_edit && !f ? <Button title={a ? tr("wp10.HrExtra.28") : tr("wp10.HrExtra.29")} variant="secondary" onPress={() => { setF(Object.fromEntries(AF.map(([, k]) => [k, a && a[k] != null ? String(a[k]) : ""]))); setReason(""); setErr(null); }} /> : null}
      {f ? (
        <HrCard style={{ padding: 14, gap: 10 }}>
          {err ? <Notice tone="error">{err}</Notice> : null}
          {AF.map(([k, key]) => <TextField key={key} label={k} value={f[key] ?? ""} onChangeText={(v) => setF({ ...f, [key]: v })} keyboardType={key === "postal_code" || key === "building" ? "numbers-and-punctuation" : "default"} multiline={key === "details"} />)}
          {a ? <TextField label={tr("wp10.HrExtra.30")} value={reason} onChangeText={setReason} placeholder={tr("wp10.HrExtra.31")} /> : null}
          <AppText color={th.s.text2} style={x.note}>{tr("wp10.HrExtra.32")}</AppText>
          <Button title={tr("wp10.HrExtra.33")} loading={busy} disabled={!!a && !reason.trim()} onPress={async () => {
            setBusy(true); setErr(null);
            try { await call("hr_address_save", { _emp: emp.id, _p: f, _reason: a ? reason.trim() : null }); setF(null); setDone(tr("wp10.HrExtra.34")); addr.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
          }} />
          <Button title={tr("wp10.HrExtra.35")} variant="secondary" onPress={() => setF(null)} />
        </HrCard>
      ) : null}
      {done ? <Notice tone="success">{done}</Notice> : null}
      <HrSection title={tr("wp10.HrExtra.36")} />
      <HrCard>
        {assignments.length ? assignments.map((s, i) => (
          <React.Fragment key={i}>{i ? <HrDivider /> : null}
            <HrRow icon={UserRound} tone={s.active === false ? "muted" : "mint"} title={`${str(s.school)}${s.active === false ? tr("wp10.HrExtra.37") : ""}`}
              sub={[s.job_title, s.department, s.manager ? tr("wp10.HrExtra.38", { p0: String(s.manager) }) : null, `${str(s.start_date)} ← ${s.end_date ? str(s.end_date) : tr("wp10.HrExtra.39")}`].filter(Boolean).join(" · ")} /></React.Fragment>
        )) : <AppText color={th.s.text2} style={x.empty}>{tr("wp10.HrExtra.40")}</AppText>}
      </HrCard>
    </>
  );
};

type ListProps = { org: string; onBack: () => void };
const Shell: React.FC<{ title: string; eyebrow: string; onBack: () => void; q: { loading: boolean; error: unknown; reload: () => void }; empty: boolean; emptyTitle: string; children: React.ReactNode }> = ({ title, eyebrow, onBack, q, empty, emptyTitle, children }) => (
  <SubScreen title={title} eyebrow={eyebrow} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
    <DataState loading={q.loading} error={q.error as never} empty={empty} emptyTitle={emptyTitle} onRetry={q.reload}>{children}</DataState>
  </SubScreen>
);

const DOC_ST_f = (): Record<string, [string, Tone]> => ({ accepted: [tr("wp10.HrExtra.41"), "mint"], under_review: [tr("wp10.HrExtra.42"), "amber"], missing: [tr("wp10.HrExtra.43"), "danger"], rejected: [tr("wp10.HrExtra.44"), "danger"], expired: [tr("wp10.HrExtra.45"), "danger"] });
export const HrDocs: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ employee: boolean; documents?: Rec[]; missing?: Rec[] }>("hr_my_documents", { _org: org }), [org]);
  const docs = q.data?.documents ?? []; const miss = q.data?.missing ?? [];
  return (
    <Shell title={tr("wp10.HrExtra.46")} eyebrow={tr("wp10.HrExtra.47")} onBack={onBack} q={q} empty={!docs.length && !miss.length} emptyTitle={tr("wp10.HrExtra.48")}>
      {miss.length ? <><HrSection title={tr("wp10.HrExtra.49")} /><HrCard>{miss.map((m, i) => (
        <React.Fragment key={String(m.type_id)}>{i ? <HrDivider /> : null}<HrRow icon={FileText} tone="amber" title={str(m.type)} sub={m.employee_upload ? tr("wp10.HrExtra.50") : tr("wp10.HrExtra.51")} /></React.Fragment>))}</HrCard></> : null}
      {docs.length ? <><HrSection title={tr("wp10.HrExtra.46")} /><HrCard>{docs.map((d, i) => { const s = DOC_ST_f()[String(d.status)] ?? [str(d.status), "muted" as Tone];
        const cur = d.current as Rec | undefined; return (
        <React.Fragment key={String(d.id)}>{i ? <HrDivider /> : null}<HrRow icon={FileText} tone={s[1]} title={str(d.type)} sub={cur?.expires_on ? tr("wp10.HrExtra.52", { p0: String(cur.expires_on) }) : undefined} end={<HrBadge label={s[0]} tone={s[1]} />} /></React.Fragment>); })}</HrCard></> : null}
    </Shell>
  );
};

const L_ST_f = (): Record<string, string> => ({ requested: tr("wp10.HrExtra.53"), approved: tr("wp10.HrExtra.54"), returned: tr("wp10.HrExtra.55"), rejected: tr("wp10.HrExtra.44"), issued: tr("wp10.HrExtra.56"), cancelled: tr("wp10.HrExtra.57"), superseded: tr("wp10.HrExtra.58") });
export const HrLetters: React.FC<ListProps> = ({ org, onBack }) => {
  const th = useTheme(); const x = use_x(th);
  const q = useLoad(() => call<Rec[]>("hr_letter_mine", { _org: org }).then((r) => r ?? []), [org]);
  const rows = q.data ?? [];
  return (
    <Shell title={tr("wp10.HrExtra.59")} eyebrow={tr("wp10.HrExtra.60")} onBack={onBack} q={q} empty={!rows.length} emptyTitle={tr("wp10.HrExtra.61")}>
      <HrCard>{rows.map((r, i) => (
        <React.Fragment key={String(r.id)}>{i ? <HrDivider /> : null}
          <HrRow icon={Mail} tone={r.status === "issued" ? "mint" : r.status === "rejected" ? "danger" : "amber"} title={str(r.template)}
            sub={[r.ref_no ? tr("wp10.HrExtra.62", { p0: String(r.ref_no) }) : null, r.addressee ? tr("wp10.HrExtra.63", { p0: String(r.addressee) }) : null, String(r.requested_at ?? "").slice(0, 10)].filter(Boolean).join(" · ")}
            end={<HrBadge label={L_ST_f()[String(r.status)] ?? str(r.status)} tone={r.status === "issued" ? "mint" : r.status === "rejected" ? "danger" : "amber"} />} /></React.Fragment>))}</HrCard>
      <AppText color={th.s.text2} style={x.note}>{tr("wp10.HrExtra.64")}</AppText>
    </Shell>
  );
};

const PM_ST_f = (): Record<string, [string, Tone]> => ({ pending_manager: [tr("wp10.HrExtra.65"), "amber"], pending_hr: [tr("wp10.HrExtra.66"), "amber"], approved: [tr("wp10.HrExtra.67"), "mint"], rejected: [tr("wp10.HrExtra.44"), "danger"], cancelled: [tr("wp10.HrExtra.57"), "muted"] });
const PM_KIND_f = (): { value: string; label: string }[] => ([{ value: "late_arrival", label: tr("wp10.HrExtra.68") }, { value: "early_exit", label: tr("wp10.HrExtra.69") }, { value: "out_return", label: tr("wp10.HrExtra.70") }, { value: "mission", label: tr("wp10.HrExtra.71") }, { value: "absence", label: tr("wp10.HrExtra.72") }]);
const mins = (m: unknown) => (m == null ? "" : Number(m) >= 60 ? tr("wp10.HrExtra.73", { p0: Math.floor(Number(m) / 60), p1: Number(m) % 60 ? tr("wp10.HrExtra.74", { p0: Number(m) % 60 }) : "" }) : tr("wp10.HrExtra.74", { p0: String(m) }));
const hhmm = (t: unknown) => (t ? `\u2066${String(t).slice(0, 5)}\u2069` : "");
const dd = (d: unknown) => `\u2066${str(d)}\u2069`;
const pmWhen = (r: Rec): string => {
  const d1 = dd(r.date_from); const d2 = r.date_to && r.date_to !== r.date_from ? dd(r.date_to) : "";
  if (r.kind === "absence") return d2 ? `${d1} ← ${d2}` : d1;
  if (r.kind === "mission") return `${d1} ${hhmm(r.time_from)} ← ${d2 ? `${d2} ` : ""}${hhmm(r.time_to)}`;
  if (r.kind === "early_exit") return tr("wp10.HrExtra.75", { p0: d1, p1: hhmm(r.time_from) });
  return `${d1} · ${hhmm(r.time_from)} ← ${hhmm(r.time_to)}`;
};
export const HrPermissions: React.FC<ListProps> = ({ org, onBack }) => {
  const th = useTheme(); const x = use_x(th);
  const q = useLoad(() => call<{ active: boolean; items: Rec[] }>("hr_perm_my", { _org: org }), [org]);
  const blank = { kind: "late_arrival", date_from: "", date_to: "", time_from: "", time_to: "", reason: "" };
  const [f, setF] = useState<typeof blank | null>(null);
  const [cid, setCid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const rows = q.data?.items ?? [];
  const k = f?.kind;
  const send = async () => {
    if (!f) return;
    setBusy(true); setErr(null); setOk(null);
    try { await call("hr_perm_request", { _org: org, _p: Object.fromEntries(Object.entries(f).filter(([, v]) => v !== "")) }); setF(null); setOk(tr("wp10.HrExtra.76")); q.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const cancel = async (r: Rec) => {
    setBusy(true); setErr(null); setOk(null);
    try { await call("hr_perm_cancel", { _id: r.id, _rev: r.rev }); setOk(tr("wp10.HrExtra.77")); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); setCid(null); q.reload(); }
  };
  const off = !!q.data && !q.data.active;
  return (
    <Shell title={tr("wp10.HrExtra.78")} eyebrow={tr("wp10.HrExtra.79")} onBack={onBack} q={q} empty={off} emptyTitle={tr("wp10.HrExtra.80")}>
      <AppText color={th.s.text2} style={x.note}>{tr("wp10.HrExtra.81")}</AppText>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {ok ? <Notice tone="success">{ok}</Notice> : null}
      {!f ? <Button title={tr("wp10.HrExtra.82")} onPress={() => { setF(blank); setErr(null); setOk(null); }} /> : (
        <HrCard style={{ padding: 14, gap: 10 }}>
          <SelectField label={tr("wp10.HrExtra.83")} value={f.kind} options={PM_KIND_f()} onChange={(v) => setF({ ...f, kind: v })} />
          <DateField label={k === "absence" || k === "mission" ? tr("wp10.HrExtra.84") : tr("wp10.HrExtra.85")} value={f.date_from} onChange={(v) => setF({ ...f, date_from: v })} />
          {k !== "absence" ? <TimeField label={k === "early_exit" ? tr("wp10.HrExtra.86") : tr("wp10.HrExtra.87")} value={f.time_from} onChange={(v) => setF({ ...f, time_from: v })} /> : null}
          {k === "absence" || k === "mission" ? <DateField label={tr("wp10.HrExtra.88", { p0: k === "absence" ? tr("wp10.HrExtra.89") : "" })} value={f.date_to} min={f.date_from || undefined} onChange={(v) => setF({ ...f, date_to: v })} /> : null}
          {k !== "absence" && k !== "early_exit" ? <TimeField label={k === "late_arrival" ? tr("wp10.HrExtra.90") : k === "out_return" ? tr("wp10.HrExtra.91") : tr("wp10.HrExtra.92")} value={f.time_to} onChange={(v) => setF({ ...f, time_to: v })} /> : null}
          <TextField label={tr("wp10.HrExtra.93")} value={f.reason} onChangeText={(v) => setF({ ...f, reason: v })} />
          <Button title={tr("wp10.HrExtra.94")} loading={busy} disabled={!f.date_from || f.reason.trim().length < 3} onPress={() => void send()} />
          <Button title={tr("wp10.HrExtra.35")} variant="secondary" onPress={() => setF(null)} />
        </HrCard>
      )}
      {!rows.length ? <AppText color={th.s.text2} style={x.empty}>{tr("wp10.HrExtra.95")}</AppText> : (
        <HrCard>{rows.map((r, i) => { const s = PM_ST_f()[String(r.status)] ?? [str(r.status), "muted" as Tone]; const can = (r.can as { cancel?: boolean } | undefined)?.cancel; return (
          <React.Fragment key={String(r.id)}>{i ? <HrDivider /> : null}
            <HrRow icon={Gavel} tone={s[1]} title={str(r.kind_label)} subLines={8}
              sub={[pmWhen(r) + (r.minutes != null ? ` · ${mins(r.minutes)}` : ""), r.school, r.reason, r.manager_by || r.hr_by ? [r.manager_by && tr("wp10.HrExtra.96", { p0: String(r.manager_by) }), r.hr_by && tr("wp10.HrExtra.97", { p0: String(r.hr_by) })].filter(Boolean).join(" · ") : null, r.decision_reason ? tr("wp10.HrExtra.98", { p0: String(r.decision_reason) }) : null].filter(Boolean).join("\n")}
              end={<HrBadge label={s[0]} tone={s[1]} />} />
            {can ? (cid === String(r.id) ? (
              <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 8 }}>
                <AppText color={th.s.ink} style={x.k}>{tr("wp10.HrExtra.99")}</AppText>
                <Button title={tr("wp10.HrExtra.100")} variant="destructive" loading={busy} onPress={() => void cancel(r)} />
                <Button title={tr("wp10.HrExtra.101")} variant="secondary" onPress={() => setCid(null)} />
              </View>
            ) : <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}><Button title={tr("wp10.HrExtra.100")} variant="secondary" onPress={() => setCid(String(r.id))} /></View>) : null}
          </React.Fragment>); })}</HrCard>
      )}
    </Shell>
  );
};

export const HrPerformance: React.FC<ListProps> = ({ org, onBack }) => {
  const th = useTheme(); const x = use_x(th);
  const q = useLoad(() => call<{ enabled: boolean; items: Rec[] }>("hr_pf_my", { _org: org }), [org]);
  const off = q.data && !q.data.enabled; const rows = q.data?.items ?? [];
  const [obj, setObj] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const respond = async (id: string, ack: boolean, text: string | null) => {
    setBusy(true); setErr(null); setOk(null);
    try { await call("hr_pf_respond", { _id: id, _ack: ack, _text: text }); setOk(ack ? tr("wp10.HrExtra.102") : tr("wp10.HrExtra.103")); setObj(null); q.reload(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Shell title={tr("wp10.HrExtra.104")} eyebrow={tr("wp10.HrExtra.105")} onBack={onBack} q={q} empty={!!off || !rows.length} emptyTitle={off ? tr("wp10.HrExtra.106") : tr("wp10.HrExtra.107")}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {ok ? <Notice tone="success">{ok}</Notice> : null}
      {rows.map((r) => { const crit = (r.criteria as { key: string; label: string; max: number }[] | undefined) ?? []; const sc = (r.scores as Record<string, number> | null) ?? {}; const id = String(r.id); return (
        <View key={id} style={{ gap: 8 }}>
          <HrSection title={`${str(r.cycle)}: ${r.total ?? "—"} / 100`} note={`${str(r.period_start)} ← ${str(r.period_end)}${r.published_at ? tr("wp10.HrExtra.108", { p0: new Date(String(r.published_at)).toLocaleDateString(localeOf()) }) : ""}`} />
          <HrCard>{crit.map((c, i) => <React.Fragment key={c.key}>{i ? <HrDivider /> : null}<View style={x.kv}><AppText color={th.s.ink} style={x.k}>{c.label}</AppText><AppText weight="bold" color={th.s.ink} style={x.v}>{sc[c.key] != null ? `${sc[c.key]} / ${c.max}` : "—"}</AppText></View></React.Fragment>)}
            {r.comments ? <AppText color={th.s.text2} style={x.empty}>{String(r.comments)}</AppText> : null}</HrCard>
          {r.status === "acknowledged" ? <AppText color={th.s.ink} style={x.note}>{tr("wp10.HrExtra.109")}</AppText> : null}
          {r.objection ? <AppText color={th.s.ink} style={x.note}>{tr("wp10.HrExtra.110", { p0: String(r.objection) })}</AppText> : null}
          {r.status === "objected" ? <AppText color={th.s.text2} style={x.note}>{tr("wp10.HrExtra.111")}</AppText> : null}
          {r.resolution ? <AppText color={th.s.ink} style={x.note}>{tr("wp10.HrExtra.112", { p0: r.resolution === "amended" ? tr("wp10.HrExtra.113", { p0: str(r.final_total) }) : tr("wp10.HrExtra.114"), p1: str(r.resolution_note) })}</AppText> : null}
          {r.status === "published" ? (obj?.id === id ? (
            <HrCard style={{ padding: 14, gap: 10 }}>
              <TextField label={tr("wp10.HrExtra.115")} value={obj.text} onChangeText={(v) => setObj({ ...obj, text: v })} multiline />
              <Button title={tr("wp10.HrExtra.116")} loading={busy} onPress={() => void respond(id, false, obj.text)} />
              <Button title={tr("wp10.HrExtra.35")} variant="secondary" onPress={() => setObj(null)} />
            </HrCard>
          ) : (
            <View style={{ gap: 8 }}>
              <Button title={tr("wp10.HrExtra.117")} loading={busy} onPress={() => void respond(id, true, null)} />
              <Button title={tr("wp10.HrExtra.118")} variant="secondary" onPress={() => setObj({ id, text: "" })} />
            </View>
          )) : null}
        </View>); })}
    </Shell>
  );
};

const REL_f = (): Record<string, string> => ({ spouse: tr("wp10.HrExtra.119"), son: tr("wp10.HrExtra.120"), daughter: tr("wp10.HrExtra.121"), father: tr("wp10.HrExtra.122"), mother: tr("wp10.HrExtra.123"), other: tr("wp10.HrExtra.124") });
const IN_ST_f = (): Record<string, string> => ({ active: tr("wp10.HrExtra.125"), expiring: tr("wp10.HrExtra.126"), pending: tr("wp10.HrExtra.127"), expired: tr("wp10.HrExtra.128"), ended: tr("wp10.HrExtra.129") });
export const HrInsurance: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ enabled: boolean; items: Rec[] }>("hr_in_my", { _org: org }), [org]);
  const off = q.data && !q.data.enabled; const rows = q.data?.items ?? [];
  return (
    <Shell title={tr("wp10.HrExtra.130")} eyebrow={tr("wp10.HrExtra.131")} onBack={onBack} q={q} empty={!!off || !rows.length} emptyTitle={off ? tr("wp10.HrExtra.132") : tr("wp10.HrExtra.133")}>
      <HrCard>{rows.map((m, i) => (
        <React.Fragment key={String(m.id)}>{i ? <HrDivider /> : null}
          <HrRow icon={HeartHandshake} tone={m.status === "active" ? "mint" : "muted"} title={m.kind === "employee" ? tr("wp10.HrExtra.134") : `${str(m.dep_name)} (${REL_f()[String(m.dep_relation)] ?? ""})`}
            sub={[tr("wp10.HrExtra.135", { p0: str(m.company), p1: str(m.class) }), m.coverage, m.annual_limit ? tr("wp10.HrExtra.136", { p0: money(Number(m.annual_limit)) }) : null, `${str(m.start_date)} ← ${str(m.end_date)}`].filter(Boolean).join(" · ")}
            end={<HrBadge label={IN_ST_f()[String(m.status)] ?? str(m.status)} tone={m.status === "active" ? "mint" : "muted"} />} /></React.Fragment>))}</HrCard>
    </Shell>
  );
};

export const HrHousing: React.FC<ListProps> = ({ org, onBack }) => {
  const q = useLoad(() => call<{ enabled: boolean; stays: Rec[] }>("hr_hs_my", { _org: org }), [org]);
  const off = q.data && !q.data.enabled; const rows = q.data?.stays ?? [];
  return (
    <Shell title={tr("wp10.HrExtra.137")} eyebrow={tr("wp10.HrExtra.138")} onBack={onBack} q={q} empty={!!off || !rows.length} emptyTitle={off ? tr("wp10.HrExtra.139") : tr("wp10.HrExtra.140")}>
      <HrCard>{rows.map((s, i) => (
        <React.Fragment key={i}>{i ? <HrDivider /> : null}
          <HrRow icon={House} tone={s.end_date ? "muted" : "mint"} title={tr("wp10.HrExtra.141", { p0: str(s.property), p1: str(s.unit) })}
            sub={[s.address, tr("wp10.HrExtra.142", { p0: str(s.start_date), p1: s.end_date ? tr("wp10.HrExtra.143", { p0: String(s.end_date) }) : "" })].filter(Boolean).join(" · ")}
            end={<HrBadge label={s.end_date ? (s.end_kind === "moved" ? tr("wp10.HrExtra.144") : tr("wp10.HrExtra.145")) : tr("wp10.HrExtra.146")} tone={s.end_date ? "muted" : "mint"} />} /></React.Fragment>))}</HrCard>
    </Shell>
  );
};

const mk_x = (th: Theme) => StyleSheet.create({
  chips: { gap: 6, paddingVertical: 2 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: dk(th, "#E8F3EE", "bg"), justifyContent: "center" },
  chipOn: { backgroundColor: th.s.primary },
  chipT: { fontSize: 12.5 },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingHorizontal: 16, paddingVertical: 11 },
  k: { fontSize: 12.5 },
  v: { fontSize: 13.5, flexShrink: 1, textAlign: "left" },
  empty: { padding: 16, fontSize: 13, textAlign: "center" },
  note: { fontSize: 12, textAlign: "center" },
});
const use_x = (th: Theme) => React.useMemo(() => mk_x(th), [th]);
