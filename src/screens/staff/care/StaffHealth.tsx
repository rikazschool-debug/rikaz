import { tr, flowArrow } from "./model/edu";
import { useTheme } from "../../../theme/ThemeProvider";
import { lz } from "./model/edu";
/**
 * الصحة المدرسية (التوجيه الصحي).
 * مصدر الويب: src/routes/_authenticated/app/health.index.tsx + health.$id.tsx، components/health/{health-desk,health-file,calendar,calendar-model}.tsx
 * مفاتيح الصلاحية: health.view | health.record | health.manage | health.export (الدور الافتراضي: nurse = الكل، مدير/وكيل = عرض).
 * القدرات الفعلية من الخادم: health_today.can_record / can_manage / can_export، health_file.can_record / can_manage. الخادم هو الحكم.
 */
import React, { useEffect, useState } from "react";
import { BackHandler, View } from "react-native";
import { AlertTriangle, CalendarDays, Clock, HeartPulse, Home, ShieldCheck, Thermometer } from "../../../lib/icons";
import { SChips, SCard, SPillTabs, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import {
  addHealthEvent, fetchHealthCalendar, fetchHealthFile, fetchHealthStudents, fetchHealthToday, removeHealthItem, saveHealthCondition, saveHealthMed, saveHealthProfile,
  type HCond, type HFile, type HMed, type HealthOccasion,
} from "../../../api/staff-care";
import { DateField, Facts, Fld, FormBox, Kpi, KpiGrid, Note, openLink, Pick, PickList, Sheet, Toggle, fmtDateTime, ltr, useCareExport } from "./careKit";

const FLAGS: Record<string, string> = lz({ "": "wp6.881", conditions: "wp6.880", allergies: "wp6.879", meds: "wp6.878", school_meds: "wp6.877", nofile: "wp6.876" });
export const EVENT_KINDS: Record<string, string> = lz({ visit: "wp6.875", med_given: "wp6.874", injury: "wp6.873", sent_home: "wp6.872", referral: "wp6.871", screening: "wp6.870", vaccination: "wp6.869", guardian_call: "wp6.868", note: "wp6.867" });
export const CATEGORIES: Record<string, string> = lz({ chronic: "wp6.866", allergy: "wp6.819", disability: "wp6.865", mental: "wp6.864", other: "wp6.863" });
export const SEVERITY: Record<string, string> = lz({ low: "wp6.862", moderate: "wp6.861", high: "wp6.860" });
const SEV_TONE: Record<string, StaffTone> = { low: "muted", moderate: "amber", high: "danger" };
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const MONTHS = lz(["wp6.859", "wp6.858", "wp6.857", "wp6.856", "wp6.855", "wp6.854", "wp6.853", "wp6.852", "wp6.851", "wp6.850", "wp6.849", "wp6.848"]);
const P_FIELDS: [string, string][] = lz([["height_cm", "wp6.847"], ["weight_kg", "wp6.846"], ["emergency_name", "wp6.845"], ["emergency_phone", "wp6.844"], ["doctor_name", "wp6.843"], ["doctor_phone", "wp6.842"], ["insurance", "wp6.841"]]);
const NUMERIC = new Set(["height_cm", "weight_kg"]);
const PHONE = new Set(["emergency_phone", "doctor_phone"]);

type View_ = { t: "list" } | { t: "file"; id: string };

export const StaffHealth: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [view, setView] = useState<View_>({ t: "list" });
  useEffect(() => {
    if (view.t === "list") return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setView({ t: "list" }); return true; });
    return () => sub.remove();
  }, [view.t]);
  return view.t === "file" ? <HealthFileView studentId={view.id} onBack={() => setView({ t: "list" })} /> : <HealthDesk onBack={onBack} open={(id) => setView({ t: "file", id })} />;
};

/* ───────────── الكشف الصحي + جدول الأدوية + المناسبات ───────────── */
const HealthDesk: React.FC<{ onBack: () => void; open: (id: string) => void }> = ({ onBack, open }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const nurse = active?.role === "nurse";
  const [tab, setTab] = useState<"files" | "calendar">("files");
  const [q, setQ] = useState(""); const [flag, setFlag] = useState("");
  const today = useLoad(() => fetchHealthToday(school), [school]);
  const list = useLoad(() => (today.error ? Promise.resolve([]) : fetchHealthStudents(school, q.trim() || null, flag || null)), [school, q, flag, today.error]);
  const { busy, run, node } = useRunner(); const ex = useCareExport();
  const t = today.data;
  const forbidden = today.error;
  const pending = t ? t.doses.filter((d) => !d.given).length : 0;
  const refresh = () => { today.reload(); list.reload(); };
  return (
    <SSubPage title={tr("wp6.840")} subtitle={tr("wp6.839")} onBack={onBack} refreshing={today.loading} onRefresh={refresh}>
      {node}{ex.node}
      {nurse && school ? <SPillTabs label={tr("wp6.838")} value={tab} onChange={setTab} items={[{ key: "files", label: tr("wp6.825") }, { key: "calendar", label: tr("wp6.837") }]} /> : null}
      {tab === "calendar" && nurse && school ? <HealthCalendar school={school} /> : !school ? <Notice tone="info">{tr("wp6.132")}</Notice> : forbidden ? (
        <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={refresh} render={() => null} />
      ) : (
        <>
          {t && !t.can_record && !t.can_manage ? <Notice tone="info">{tr("wp6.836")}</Notice> : null}
          <KpiGrid>
            <Kpi icon={Clock} label={tr("wp6.835")} value={t ? pending : "—"} tone={pending ? "danger" : "mint"} />
            <Kpi icon={Thermometer} label={tr("wp6.834")} value={t?.visits_today ?? "—"} tone="blue" />
            <Kpi icon={Home} label={tr("wp6.833")} value={t?.sent_home_today ?? "—"} tone="amber" />
            <Kpi icon={AlertTriangle} label={tr("wp6.832")} value={(list.data ?? []).filter((r) => r.conditions.length).length} tone="danger" />
          </KpiGrid>
          <SSection title={tr("wp6.831")} />
          {!t || t.doses.length === 0 ? <Note>{tr("wp6.830")}</Note> : (
            <View style={{ gap: 10 }}>
              {t.doses.map((d) => (
                <StaffRow key={d.med_id + d.time} icon={Clock} tone={d.given ? "mint" : "amber"} title={d.student} lines={[`${d.name} ${d.dose ?? ""}`.trim(), tr("wp6.829", { p1: ltr(d.time || "—") })]} chips={d.given ? [{ label: tr("wp6.828"), tone: "mint" }] : undefined}>
                  {!d.given && t.can_record ? (
                    <StaffActions>
                      <Button title={tr("wp6.828")} disabled={busy} onPress={() => void run(() => addHealthEvent(d.student_id, { kind: "med_given", med_id: d.med_id, summary: tr("wp6.827", { name: d.name, p2: d.dose ? ` (${d.dose})` : "" }), action_taken: d.time, shared: true }), tr("wp6.826"), refresh)} />
                    </StaffActions>
                  ) : null}
                </StaffRow>
              ))}
            </View>
          )}
          <SSection title={tr("wp6.825")} />
          <SSearch value={q} onChange={setQ} placeholder={tr("wp6.824")} label={tr("wp6.823")} />
          <SChips label={tr("wp6.822")} value={flag} onChange={setFlag} items={Object.entries(FLAGS).map(([key, label]) => ({ key, label }))} />
          <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp6.821")} onRetry={list.reload} render={(r) => {
            const danger = r.conditions.some((c) => c.severity === "high") || !!r.allergies;
            return (
              <StaffRow key={r.id} icon={HeartPulse} tone={danger ? "danger" : "mint"} title={r.name} onPress={() => open(r.id)}
                lines={[`${r.section ?? tr("wp6.336")}${!r.has_file ? tr("wp6.820") : ""}`]}
                chips={[...(r.blood ? [{ label: ltr(r.blood), tone: "muted" as StaffTone }] : []), ...(r.allergies ? [{ label: tr("wp6.819"), tone: "danger" as StaffTone }] : []), ...r.conditions.slice(0, 2).map((c) => ({ label: c.name, tone: (c.severity === "high" ? "danger" : "muted") as StaffTone })), ...(r.meds > 0 ? [{ label: tr("wp6.818", { meds: r.meds }), tone: "muted" as StaffTone }] : [])]} />
            );
          }} />
          <SSection title={tr("wp6.817")} />
          {!t || t.recent.length === 0 ? <Note>{tr("wp6.816")}</Note> : (
            <View style={{ gap: 10 }}>
              {t.recent.map((e) => <StaffRow key={e.id} icon={Thermometer} tone="blue" title={e.student} onPress={() => open(e.student_id)} lines={[EVENT_KINDS[e.kind] ?? e.kind, e.summary]} />)}
            </View>
          )}
          {t?.can_export && (list.data ?? []).length ? <Button title={tr("wp6.815")} variant="secondary" disabled={busy} onPress={() => void run(() => ex.shareTable(tr("wp6.814"), [active?.schoolName ?? "", FLAGS[flag] ?? "", q], [tr("wp6.348"), tr("wp6.009"), tr("wp6.785"), tr("wp6.784"), tr("wp6.735"), tr("wp6.813"), tr("wp6.812")], (list.data ?? []).map((x) => [x.name, x.section, x.blood, x.allergies, x.conditions.map((c) => c.name).join(tr("wp6.019")), x.meds, x.school_meds])), "")} /> : null}
        </>
      )}
    </SSubPage>
  );
};

/* ───────────── المناسبات الصحية (nurse) ───────────── */
function occasionsInMonth(rows: HealthOccasion[], year: number, month: number) {
  const start = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const end = `${year}-${String(month + 1).padStart(2, "0")}-${new Date(Date.UTC(year, month + 1, 0)).getUTCDate()}`;
  return rows.filter((r) => r.source_year === year && r.starts_on <= end && r.ends_on >= start);
}
const HealthCalendar: React.FC<{ school: string }> = ({ school }) => { const th = useTheme();
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(() => Number(riyadhToday().slice(5, 7)) - 1);
  const [mode, setMode] = useState<"month" | "year">("month");
  const [sel, setSel] = useState<HealthOccasion | null>(null);
  const q = useLoad(() => fetchHealthCalendar(school, year), [school, year]);
  const rows = q.data ?? [];
  const item = (r: HealthOccasion) => <StaffRow key={r.id + r.starts_on} icon={CalendarDays} tone="mint" title={r.title} onPress={() => setSel(r)} lines={[`${ltr(r.starts_on)} — ${ltr(r.ends_on)}`]} />;
  return (
    <>
      <SPillTabs label={tr("wp6.811")} value={mode} onChange={setMode} items={[{ key: "month", label: tr("wp6.810") }, { key: "year", label: tr("wp6.809") }]} />
      <Pick label={tr("wp6.808")} value={String(year)} options={{ "2026": "2026", "2027": "2027", "2028": "2028" }} onChange={(v) => setYear(Number(v))} />
      {mode === "month" ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Button title={tr("wp6.807")} variant="secondary" onPress={() => setMonth((m) => (m + 11) % 12)} />
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 15 }}>{MONTHS[month]}</AppText>
          <Button title={tr("wp6.806")} variant="secondary" onPress={() => setMonth((m) => (m + 1) % 12)} />
        </View>
      ) : null}
      <Note>{tr("wp6.1452", { p1: tr("wp6.805"), p2: year })}</Note>
      {q.loading && !rows.length ? <StaffList loading error={false} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />
        : q.error ? <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />
        : !rows.length ? <Notice tone="info">{tr("wp6.804")}</Notice>
        : mode === "year" ? (
          <View style={{ gap: 14 }}>{MONTHS.map((name, m) => { const l = occasionsInMonth(rows, year, m); return l.length ? <View key={name} style={{ gap: 8 }}><SSection title={name} />{l.map(item)}</View> : null; })}</View>
        ) : (() => { const l = occasionsInMonth(rows, year, month); return l.length ? <View style={{ gap: 10 }}>{l.map(item)}</View> : <Note>{tr("wp6.803")}</Note>; })()}
      <Sheet visible={!!sel} title={sel?.title ?? ""} onClose={() => setSel(null)}>
        {sel ? (
          <>
            <AppText color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 22 }}>{sel.description}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 13 }}>{ltr(sel.starts_on)} — {ltr(sel.ends_on)}</AppText>
            <Note>{tr("wp6.1453", { p1: tr("wp6.802"), p2: sel.source_year, p3: ltr(sel.verified_at.slice(0, 10)) })}</Note>
            <Button title={tr("wp6.801")} variant="secondary" onPress={() => openLink(sel.source_url)} />
          </>
        ) : null}
      </Sheet>
    </>
  );
};

/* ───────────── الملف الصحي لطالب ───────────── */
const HealthFileView: React.FC<{ studentId: string; onBack: () => void }> = ({ studentId, onBack }) => {
  const q = useLoad(() => fetchHealthFile(studentId), [studentId]);
  const f = q.data;
  const staff = f?.viewer === "staff";
  const alerts = f ? [...f.conditions.filter((c) => c.severity === "high" || c.category === "allergy").map((c) => c.name), ...(f.profile?.["allergies"] ? [String(f.profile["allergies"])] : [])] : [];
  return (
    <SSubPage title={f?.student.name ?? tr("wp6.800")} subtitle={tr("wp6.800")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {!f ? <StaffList loading={q.loading} error={q.error} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} /> : (
        <>
          <StaffRow icon={HeartPulse} tone={alerts.length ? "danger" : "mint"} title={f.student.name}
            lines={[`${f.student.section ?? tr("wp6.336")}${f.student.birth_date ? ` · ${tr("wp6.799", { p1: ltr(f.student.birth_date) })}` : ""}${staff && f.student.national_id ? ` · ${ltr(f.student.national_id)}` : ""}`]}
            chips={[{ label: tr("wp6.798", { p1: ltr(f.profile?.["blood_type"] ?? "—") }) }, { label: tr("wp6.797", { length: f.conditions.length }) }, { label: tr("wp6.796", { length: f.meds.length }) }]} />
          {alerts.length ? <Notice tone="error" title={tr("wp6.795")}>{alerts.join(" · ")}</Notice> : null}
          {!f.can_manage && !f.can_record ? <Notice tone="info">{tr("wp6.794")}</Notice> : null}
          <ProfileCard f={f} reload={q.reload} />
          <Conditions f={f} reload={q.reload} />
          <Meds f={f} reload={q.reload} />
          <Events f={f} reload={q.reload} />
        </>
      )}
    </SSubPage>
  );
};

const srcLabel = (s: string) => (s === "guardian" ? tr("wp6.793") : tr("wp6.792"));
const canEditRow = (f: HFile, src: string) => f.can_manage && (f.viewer === "staff" || src === "guardian");

const ProfileCard: React.FC<{ f: HFile; reload: () => void }> = ({ f, reload }) => {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState<Record<string, string>>({});
  const { busy, run, node } = useRunner();
  const p = f.profile ?? {};
  const start = () => { setV(Object.fromEntries(["blood_type", "allergies", "diet", "notes", ...P_FIELDS.map((x) => x[0])].map((k) => [k, p[k] == null ? "" : String(p[k])]))); setEdit(true); };
  const set = (k: string) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  return (
    <FormBox title={tr("wp6.791")}>
      {node}
      {edit ? (
        <>
          <Pick label={tr("wp6.785")} value={v["blood_type"] ?? ""} options={Object.fromEntries(BLOOD.map((b) => [b, b]))} onChange={set("blood_type")} empty={tr("wp6.790")} />
          {P_FIELDS.map(([k, l]) => <Fld key={k} label={l} value={v[k] ?? ""} onChange={set(k)} numeric={NUMERIC.has(k)} ltr={NUMERIC.has(k) || PHONE.has(k)} />)}
          <Fld label={tr("wp6.789")} value={v["allergies"] ?? ""} onChange={set("allergies")} />
          <Fld label={tr("wp6.783")} value={v["diet"] ?? ""} onChange={set("diet")} />
          <Fld label={tr("wp6.782")} value={v["notes"] ?? ""} onChange={set("notes")} multi />
          <StaffActions>
            <Button title={tr("wp6.190")} disabled={busy} onPress={() => void run(() => saveHealthProfile(f.student.id, v), tr("wp6.788"), () => { setEdit(false); reload(); })} />
            <Button title={tr("wp6.188")} variant="ghost" onPress={() => setEdit(false)} />
          </StaffActions>
        </>
      ) : !f.profile ? (
        <Note>{f.viewer === "guardian" ? tr("wp6.787") : tr("wp6.786")}</Note>
      ) : (
        <>
          <Facts rows={[[tr("wp6.785"), p["blood_type"] == null ? "—" : ltr(p["blood_type"])], ...P_FIELDS.map(([k, l]): [string, string] => [l, p[k] == null || p[k] === "" ? "—" : ltr(p[k])]), [tr("wp6.784"), p["allergies"] ? String(p["allergies"]) : "—"], [tr("wp6.783"), p["diet"] ? String(p["diet"]) : "—"], [tr("wp6.782"), p["notes"] ? String(p["notes"]) : "—"]]} />
          <Note>{tr("wp6.1454", { p1: tr("wp6.781"), p2: p["updated_at"] ? fmtDateTime(String(p["updated_at"])) : "", p3: p["updated_source"] === "guardian" ? tr("wp6.780") : tr("wp6.779") })}</Note>
        </>
      )}
      {f.can_manage && !edit ? <StaffActions><Button title={f.profile ? tr("wp6.026") : tr("wp6.778")} variant="secondary" onPress={start} /></StaffActions> : null}
    </FormBox>
  );
};

type CForm = Partial<HCond> & { category: string; severity: string };
const Conditions: React.FC<{ f: HFile; reload: () => void }> = ({ f, reload }) => {
  const [form, setForm] = useState<CForm | null>(null);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  return (
    <FormBox title={tr("wp6.777")}>
      {node}
      {form ? (
        <>
          <Fld label={tr("wp6.776")} value={form.name ?? ""} onChange={(x) => setForm({ ...form, name: x })} placeholder={tr("wp6.775")} />
          <Pick label={tr("wp6.161")} value={form.category} options={CATEGORIES} onChange={(x) => setForm({ ...form, category: x })} />
          <Pick label={tr("wp6.774")} value={form.severity} options={SEVERITY} onChange={(x) => setForm({ ...form, severity: x })} />
          <Fld label={tr("wp6.773")} value={form.instructions ?? ""} onChange={(x) => setForm({ ...form, instructions: x })} multi />
          <StaffActions>
            <Button title={tr("wp6.190")} disabled={busy || !(form.name ?? "").trim()} onPress={() => void run(() => saveHealthCondition(f.student.id, form.id ?? null, form), tr("wp6.578"), () => { setForm(null); reload(); })} />
            <Button title={tr("wp6.188")} variant="ghost" onPress={() => setForm(null)} />
          </StaffActions>
        </>
      ) : f.can_manage ? <StaffActions><Button title={tr("wp6.772")} variant="secondary" onPress={() => setForm({ category: "chronic", severity: "moderate" })} /></StaffActions> : null}
      {f.conditions.length === 0 ? <Note>{tr("wp6.771")}</Note> : f.conditions.map((c) => (
        <StaffRow key={c.id} icon={ShieldCheck} tone={SEV_TONE[c.severity] ?? "muted"} title={c.name} lines={[c.instructions, srcLabel(c.source)]} chips={[{ label: CATEGORIES[c.category] ?? c.category }, { label: SEVERITY[c.severity] ?? c.severity, tone: SEV_TONE[c.severity] ?? "muted" }]}>
          {canEditRow(f, c.source) ? (
            <StaffActions>
              <Button title={tr("wp6.026")} variant="secondary" onPress={() => setForm({ ...c })} />
              <Button title={tr("wp6.752")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp6.770", { name: c.name }), tr("wp6.753"), tr("wp6.752"))) await run(() => removeHealthItem("condition", c.id), tr("wp6.751"), reload); }} />
            </StaffActions>
          ) : null}
        </StaffRow>
      ))}
      {ask.node}
    </FormBox>
  );
};

type MForm = Partial<HMed> & { timesText?: string; at_school: boolean };
const Meds: React.FC<{ f: HFile; reload: () => void }> = ({ f, reload }) => {
  const [form, setForm] = useState<MForm | null>(null);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const save = () => {
    if (!form) return;
    const times = (form.timesText ?? form.times?.join(tr("wp6.019")) ?? "").split(/[,،\s]+/).filter(Boolean);
    const { timesText: _t, ...rest } = form;
    void run(() => saveHealthMed(f.student.id, form.id ?? null, { ...rest, times }), tr("wp6.769"), () => { setForm(null); reload(); });
  };
  return (
    <FormBox title={tr("wp6.768")}>
      {node}
      {form ? (
        <>
          <Fld label={tr("wp6.767")} value={form.name ?? ""} onChange={(x) => setForm({ ...form, name: x })} />
          <Fld label={tr("wp6.766")} value={form.dose ?? ""} onChange={(x) => setForm({ ...form, dose: x })} placeholder={tr("wp6.765")} />
          <Fld label={tr("wp6.764")} value={form.timesText ?? form.times?.join(", ") ?? ""} onChange={(x) => setForm({ ...form, timesText: x })} ltr placeholder="08:00, 11:30" />
          <DateField label={tr("wp6.763")} value={form.start_date ?? ""} onChange={(x) => setForm({ ...form, start_date: x })} />
          <DateField label={tr("wp6.762")} value={form.end_date ?? ""} onChange={(x) => setForm({ ...form, end_date: x })} {...(form.start_date ? { min: form.start_date } : {})} />
          <Toggle label={tr("wp6.761")} value={form.at_school} onChange={(x) => setForm({ ...form, at_school: x })} />
          <Fld label={tr("wp6.760")} value={form.instructions ?? ""} onChange={(x) => setForm({ ...form, instructions: x })} multi />
          <StaffActions>
            <Button title={tr("wp6.190")} disabled={busy || !(form.name ?? "").trim()} onPress={save} />
            <Button title={tr("wp6.188")} variant="ghost" onPress={() => setForm(null)} />
          </StaffActions>
        </>
      ) : f.can_manage ? <StaffActions><Button title={tr("wp6.759")} variant="secondary" onPress={() => setForm({ at_school: false, times: [] })} /></StaffActions> : null}
      {f.meds.length === 0 ? <Note>{tr("wp6.758")}</Note> : f.meds.map((m) => (
        <StaffRow key={m.id} icon={Clock} tone="blue" title={`${m.name}${m.dose ? ` · ${m.dose}` : ""}`}
          lines={[m.times.length ? tr("wp6.757", { p1: m.times.map((x) => ltr(x)).join(tr("wp6.019")) }) : null, m.start_date || m.end_date ? `${ltr(m.start_date ?? "…")} ${flowArrow()} ${m.end_date ? ltr(m.end_date) : tr("wp6.756")}` : null, m.instructions, srcLabel(m.source)]}
          chips={m.at_school ? [{ label: tr("wp6.755"), tone: "mint" }] : undefined}>
          {canEditRow(f, m.source) ? (
            <StaffActions>
              <Button title={tr("wp6.026")} variant="secondary" onPress={() => setForm({ ...m })} />
              <Button title={tr("wp6.752")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp6.754", { name: m.name }), tr("wp6.753"), tr("wp6.752"))) await run(() => removeHealthItem("med", m.id), tr("wp6.751"), reload); }} />
            </StaffActions>
          ) : null}
        </StaffRow>
      ))}
      {ask.node}
    </FormBox>
  );
};

const Events: React.FC<{ f: HFile; reload: () => void }> = ({ f, reload }) => {
  const [form, setForm] = useState<{ kind: string; summary: string; action_taken: string; med_id: string; shared: boolean } | null>(null);
  const { busy, run, node } = useRunner();
  return (
    <FormBox title={tr("wp6.750")}>
      {node}
      {form ? (
        <>
          <Pick label={tr("wp6.749")} value={form.kind} options={EVENT_KINDS} onChange={(x) => setForm({ ...form, kind: x })} />
          {form.kind === "med_given" ? <PickList label={tr("wp6.748")} value={form.med_id} items={f.meds.map((m) => ({ id: m.id, name: m.name }))} onChange={(x) => setForm({ ...form, med_id: x })} empty="—" /> : null}
          <Fld label={tr("wp6.038")} value={form.summary} onChange={(x) => setForm({ ...form, summary: x })} placeholder={tr("wp6.747")} />
          <Fld label={tr("wp6.746")} value={form.action_taken} onChange={(x) => setForm({ ...form, action_taken: x })} multi />
          <Toggle label={tr("wp6.745")} value={form.shared} onChange={(x) => setForm({ ...form, shared: x })} />
          <StaffActions>
            <Button title={tr("wp6.744")} disabled={busy || !form.summary.trim()} onPress={() => void run(() => addHealthEvent(f.student.id, form), tr("wp6.743"), () => { setForm(null); reload(); })} />
            <Button title={tr("wp6.188")} variant="ghost" onPress={() => setForm(null)} />
          </StaffActions>
        </>
      ) : f.can_record ? <StaffActions><Button title={tr("wp6.742")} onPress={() => setForm({ kind: "visit", summary: "", action_taken: "", med_id: "", shared: true })} /></StaffActions> : null}
      {f.events.length === 0 ? <Note>{tr("wp6.741")}</Note> : f.events.map((ev) => (
        <StaffRow key={ev.id} icon={Thermometer} tone="mint" title={EVENT_KINDS[ev.kind] ?? ev.kind}
          lines={[fmtDateTime(ev.occurred_at), ev.summary, ev.action_taken ? tr("wp6.740", { action_taken: ev.action_taken }) : null, ev.by ? tr("wp6.739", { by: ev.by }) : null]}
          chips={f.viewer === "staff" && !ev.shared ? [{ label: tr("wp6.738") }] : undefined} />
      ))}
    </FormBox>
  );
};
