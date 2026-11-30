// نظام التقييم الشامل (للكادر الإداري). مصدر الويب: src/routes/_authenticated/app/evaluation.tsx (+ components/evaluation/*)
// الصلاحيات (من ev_me): ev_summary.view|export، ev_guardian.view|export، ev_visits.view|execute، ev_monthly.view|execute|approve|edit|export،
// ev_forms.view|edit|publish. عرض فقط = بلا أزرار كتابة. الخادم يعيد التحقق في كل RPC.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Award, ClipboardCheck, Star, Users } from "../../../lib/icons";
import { SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { fetchEvForms, fetchEvMe, fetchEvSettings, fetchEvSummary, fetchMonthlyForm, fetchMonthlyGet, fetchMonthlyPerson, fetchMonthlyStaff, fetchTeacherFile, logEvExport, saveEvForm, saveMonthly, VISIT_AXES, visitPercent, type EvForm, type EvSummary, type EvTeacherFile, type FormItem, type MStaff } from "../../../api/staff-eval";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { evAny, makeEvCan, ROLE_LABEL } from "./caps";
import { fmt, ItemBars, Kpi, KpiGrid, ltr, ExportHost, pctOf5, ScoreRing, scoreOf, shareTable, StarPicker, thisMonth, TrendChart } from "./kit";
import { StaffVisits } from "./StaffVisits";
import { useT } from "../../../i18n";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { lkMap, pk } from "./lazyT";

type Tab = "summary" | "guardians" | "visits" | "monthly" | "forms";
const TAB_LABEL: Record<Tab, string> = lkMap({ summary: "wp4.evl.1", guardians: "wp4.evl.2", visits: "wp4.evl.3", monthly: "wp4.evl.4", forms: "wp4.evl.5" });
type Can = (k: string) => boolean;

const StaffEvaluationInner: React.FC<{ onBack: () => void }> = ({ onBack }) => { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const role = active?.role ?? "principal";
  const me = useLoad(() => fetchEvMe(school), [school]);
  const can = makeEvCan(me.data, role);
  const [tabSel, setTabSel] = useState<Tab | null>(null);
  const [month, setMonth] = useState(thisMonth());
  const [showVisits, setShowVisits] = useState(false);
  const orgId = active?.orgId ?? "";
  const sum = useLoad(() => (orgId && me.data ? fetchEvSummary(orgId, school || null, month) : Promise.resolve(null)), [orgId, school, month, !!me.data]);
  if (showVisits) return <StaffVisits onBack={() => setShowVisits(false)} />;
  if (me.loading) return <SSubPage title={tr("wp4.evl.6")} onBack={onBack}><StaffList loading error={false} rows={[]} emptyTitle="" onRetry={me.reload} render={() => null} /></SSubPage>;
  if (me.error || !me.data) return <SSubPage title={tr("wp4.evl.6")} onBack={onBack}><Notice tone="error">{tr("wp4.evl.158")}</Notice><Button title={tr("wp4.evl.7")} onPress={me.reload} /></SSubPage>;
  if (!evAny(me.data, role)) return <SSubPage title={tr("wp4.evl.6")} onBack={onBack}><Notice tone="info">{tr("wp4.evl.159")}</Notice></SSubPage>;
  const onlyVisits = !["ev_summary.view", "ev_guardian.view", "ev_monthly.view", "ev_forms.view", "ev_forms.edit"].some(can);
  if (onlyVisits) return (
    <SSubPage title={tr("wp4.evl.6")} onBack={onBack}>
      <Notice tone="info">{tr("wp4.evl.160")}</Notice>
      <Button title={tr("wp4.evl.8")} onPress={() => setShowVisits(true)} />
    </SSubPage>
  );
  const allowed: Record<Tab, boolean> = { summary: can("ev_summary.view"), guardians: can("ev_guardian.view"), visits: can("ev_visits.view") || can("ev_visits.execute"), monthly: can("ev_monthly.view"), forms: can("ev_forms.view") || can("ev_forms.edit") };
  const tabs = (Object.keys(TAB_LABEL) as Tab[]).filter((k) => allowed[k]);
  const first: Tab = can("ev_summary.view") ? "summary" : can("ev_guardian.view") ? "guardians" : can("ev_monthly.view") ? "monthly" : "forms";
  const tab: Tab = tabSel && allowed[tabSel] ? tabSel : first;
  return (
    <SSubPage title={tr("wp4.evl.6")} subtitle={tr("wp4.evl.9")} onBack={onBack} refreshing={sum.loading} onRefresh={sum.reload}>
      <SChips items={tabs.map((k) => ({ key: k, label: TAB_LABEL[k] }))} value={tab} onChange={setTabSel} label={tr("wp4.evl.10")} />
      {tab !== "forms" && tab !== "visits" ? <DateField label={tr("wp4.evl.11")} mode="month" value={month} max={thisMonth()} onChange={(v) => setMonth(v || thisMonth())} /> : null}
      {tab === "visits" ? (
        <View style={st.box}>
          <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.evl.161")}</AppText>
          <Button title={tr("wp4.evl.8")} onPress={() => setShowVisits(true)} />
        </View>
      ) : tab === "forms" ? <FormsTab orgId={orgId} can={can} />
        : sum.error ? <Notice tone="error">{tr("wp4.evl.162")}</Notice>
        : !sum.data ? <StaffList loading error={false} rows={[]} emptyTitle="" onRetry={sum.reload} render={() => null} />
        : tab === "summary" ? <SummaryTab s={sum.data} orgId={orgId} can={can} />
        : tab === "guardians" ? <GuardiansTab s={sum.data} orgId={orgId} can={can} exportKey="ev_guardian.export" />
        : <MonthlyTab school={school} month={month} dueDay={me.data.due_day ?? 25} orgId={orgId} can={can} />}
    </SSubPage>
  );
};

/* ---------- الملخص ---------- */
function SummaryTab({ s, orgId, can }: { s: EvSummary; orgId: string; can: Can }) { const tr = useT();
  const rated = s.teachers.filter((t) => t.ratings > 0);
  const ratings = s.teachers.reduce((a, t) => a + t.ratings, 0);
  const req = s.monthly.reduce((a, m) => a + m.required, 0), done = s.monthly.reduce((a, m) => a + m.done, 0), drafts = s.monthly.reduce((a, m) => a + m.drafts, 0);
  const past = s.month < thisMonth() + "-01";
  return (
    <>
      <KpiGrid>
        <Kpi label={tr("wp4.evl.12")} value={ltr(ratings)} hint={tr("wp4.evl.13")} />
        <Kpi label={tr("wp4.evl.14")} value={ltr(`${rated.length} / ${s.teachers.length}`)} />
        <Kpi label={tr("wp4.evl.15")} value={ltr(s.teachers.reduce((a, t) => a + t.visits, 0))} />
        <Kpi label={tr("wp4.evl.4")} value={ltr(`${done} / ${req}`)} hint={tr("wp4.evl.17", { n1: ltr(drafts), n2: past ? tr("wp4.evl.16", { n1: ltr(Math.max(req - done, 0)) }) : "" })} />
      </KpiGrid>
      <SSection title={tr("wp4.evl.18")} />
      {s.monthly.map((m) => (
        <StaffRow key={m.school_id} icon={Star} tone="blue" title={m.school} lines={[tr("wp4.evl.19", { n1: ltr(m.required), n2: ltr(m.done), n3: ltr(m.drafts) })]} />
      ))}
      {can("ev_guardian.view") ? <GuardiansTab s={s} orgId={orgId} can={can} compact exportKey="ev_summary.export" /> : null}
    </>
  );
}

/* ---------- تقييمات أولياء الأمور ---------- */
function GuardiansTab({ s, orgId, can, compact, exportKey }: { s: EvSummary; orgId: string; can: Can; compact?: boolean; exportKey: string }) { const tr = useT();
  const [q, setQ] = useState(""); const [open, setOpen] = useState<string | null>(null);
  const { busy, run, node } = useRunner();
  const rows = s.teachers.filter((t) => !q || t.name.includes(q));
  const headers = [tr("wp4.evl.20"), tr("wp4.evl.21"), tr("wp4.evl.22"), tr("wp4.evl.23"), tr("wp4.evl.24"), tr("wp4.evl.25"), tr("wp4.evl.26")];
  const data = rows.map((t) => [t.name, t.school, t.ratings, t.raters, t.students, t.g_avg == null ? "—" : Number(t.g_avg).toFixed(2), t.visits]);
  const exp = () => run(async () => { await logEvExport(orgId, (compact ? "summary-" : "teachers-") + "x"); await shareTable(tr("wp4.evl.27"), [tr("wp4.evl.28", { n1: s.month.slice(0, 7) }), q ? tr("wp4.evl.29", { n1: q }) : tr("wp4.evl.30")], headers, data); }, tr("wp4.evl.31"));
  if (open) return <TeacherFile id={open} onBack={() => setOpen(null)} />;
  return (
    <>
      <SSection title={compact ? tr("wp4.evl.32") : tr("wp4.evl.33")} />
      <SSearch value={q} onChange={setQ} placeholder={tr("wp4.evl.34")} label={tr("wp4.evl.34")} />
      {can(exportKey) && rows.length ? <StaffActions><Button title={tr("wp4.evl.35")} variant="secondary" disabled={busy} onPress={exp} /></StaffActions> : null}
      {node}
      {!rows.length ? <Notice tone="info">{tr("wp4.evl.163")}</Notice> : rows.map((t) => (
        <StaffRow key={t.id} icon={Users} tone="violet" title={t.name} lines={[t.school, tr("wp4.evl.36", { n1: ltr(t.ratings), n2: ltr(t.raters), n3: ltr(t.students) }), tr("wp4.evl.38", { n1: ltr(fmt(t.g_avg)), n2: t.ratings > 0 && t.ratings < 5 ? tr("wp4.evl.37") : "", n3: ltr(t.visits) })]}>
          <StaffActions><Button title={tr("wp4.evl.39")} variant="secondary" onPress={() => setOpen(t.id)} /></StaffActions>
        </StaffRow>
      ))}
    </>
  );
}

function TeacherFile({ id, onBack }: { id: string; onBack: () => void }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const f = useLoad(() => fetchTeacherFile(id), [id]);
  const [t, setT] = useState<"g" | "v" | "p">("g");
  if (f.loading) return <StaffList loading error={false} rows={[]} emptyTitle="" onRetry={f.reload} render={() => null} />;
  if (f.error || !f.data) return <><Notice tone="error">{tr("wp4.evl.164")}</Notice><Button title={tr("wp4.evl.40")} variant="ghost" onPress={onBack} /></>;
  const d = f.data;
  return (
    <>
      <Button title={tr("wp4.evl.41")} variant="ghost" onPress={onBack} />
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17, lineHeight: 26 }}>{tr("wp4.evl.165", { n1: d.teacher.name })}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.evl.166", { n1: ltr(d.guardian.ratings), n2: ltr(d.guardian.raters), n3: ltr(d.guardian.students) })}</AppText>
      <TeacherOverview d={d} />
      <SChips items={[{ key: "g", label: tr("wp4.evl.42") }, { key: "v", label: tr("wp4.evl.3") }, { key: "p", label: tr("wp4.evl.43") }]} value={t} onChange={setT} label={tr("wp4.evl.44")} />
      {t === "g" ? (!d.guardian.by_version.length ? <Notice tone="info">{tr("wp4.evl.167")}</Notice> : d.guardian.by_version.map((v) => (
        <View key={v.version} style={st.box}>
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5 }}>{tr("wp4.evl.168", { n1: v.title, n2: ltr(v.version) })}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp4.evl.169", { n1: ltr(fmt(v.avg)), n2: ltr(v.n) })}{v.n < 5 ? tr("wp4.evl.45") : ""}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{tr("wp4.evl.170")} {[5, 4, 3, 2, 1].map((s) => `${s}★ ${v.stars[String(s)] ?? 0}`).join(" · ")}</AppText>
          {v.items.map((i) => (
            <View key={i.code} style={st.line}>
              <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5, lineHeight: 19 }}>{i.text}{i.weight !== 1 ? tr("wp4.evl.46", { n1: ltr(i.weight) }) : ""}</AppText>
              <AppText weight="bold" color={th.s.primary} style={{ fontSize: 12.5 }}>{ltr(fmt(i.avg))}</AppText>
              <AppText color={th.s.text2} style={{ fontSize: 11 }}>{tr("wp4.evl.171", { n1: ltr(i.n), n2: ltr(i.na) })}</AppText>
            </View>
          ))}
        </View>
      ))) : null}
      {t === "g" && d.guardian.comments.length ? (
        <View style={st.box}>
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5 }}>{tr("wp4.evl.172")}</AppText>
          {d.guardian.comments.map((c, i) => <AppText key={i} color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{c.comment}</AppText>)}
        </View>
      ) : null}
      {t === "v" ? (!d.visits.length ? <Notice tone="info">{tr("wp4.evl.66")}</Notice> : d.visits.map((v) => (
        <StaffRow key={v.id} icon={ClipboardCheck} tone="mint" title={ltr(v.date)} lines={[tr("wp4.evl.47", { n1: v.evaluator }), [v.subject, v.type].filter(Boolean).join(" · ") || "—", tr("wp4.evl.48", { n1: ltr(pct(v.scores) ?? "—"), n2: ltr(v.version) })]} chips={[{ label: v.status === "approved" ? tr("wp4.evl.49") : tr("wp4.evl.50"), tone: v.status === "approved" ? "mint" : "amber" }]} />
      ))) : null}
      {t === "p" ? (d.visits.filter((v) => v.plan).length ? d.visits.filter((v) => v.plan).map((v) => (
        <View key={v.id} style={st.box}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.evl.173", { n1: ltr(v.date) })}</AppText>
          <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{v.plan}</AppText>
          {v.follow_up ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.evl.174", { n1: ltr(v.follow_up) })}</AppText> : null}
        </View>
      )) : <Notice tone="info">{tr("wp4.evl.175")}</Notice>) : null}
    </>
  );
}
const pct = (sc: Record<string, number>) => { const v = Object.values(sc); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / (v.length * 5)) * 100) : null; };

function TeacherOverview({ d }: { d: EvTeacherFile }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const latest = d.guardian.by_version[d.guardian.by_version.length - 1];
  const approved = d.visits.filter((v) => v.status === "approved");
  const base = approved.length ? approved : d.visits;
  const lastVisit = base[base.length - 1];
  let n = 0;
  const axes = VISIT_AXES.map((a) => {
    const codes = a.items.map(() => "c" + ++n);
    const vals = base.flatMap((v) => codes.map((c) => v.scores[c]).filter((x): x is number => typeof x === "number" && x >= 1 && x <= 5));
    return { label: a.title.replace(/^المحور [^:]+:\s*/, ""), value: vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : null };
  });
  const hasPlan = d.visits.some((v) => v.plan);
  return (
    <>
      <View style={st.box}>
        <AppText weight="extrabold" color={th.s.primary} style={{ fontSize: 13.5 }}>{tr("wp4.evl.176")}</AppText>
        <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp4.evl.177")}</AppText>
        <StaffRow icon={Users} tone={d.guardian.ratings ? "mint" : "muted"} title={tr("wp4.evl.51")} lines={[tr("wp4.evl.52"), d.can?.guardian === false ? tr("wp4.evl.53") : tr("wp4.evl.54", { n1: ltr(d.guardian.ratings) })]} />
        <StaffRow icon={ClipboardCheck} tone={d.visits.length ? "mint" : "muted"} title={tr("wp4.evl.3")} lines={[tr("wp4.evl.55"), d.can?.visits === false ? tr("wp4.evl.53") : tr("wp4.evl.57", { n1: ltr(d.visits.length), n2: ltr(approved.length), n3: hasPlan ? tr("wp4.evl.56") : "" })]} />
        <StaffRow icon={Star} tone="muted" title={tr("wp4.evl.4")} lines={[tr("wp4.evl.58"), tr("wp4.evl.59")]} />
      </View>
      <ScoreRing label={tr("wp4.evl.60")} pct={pctOf5(latest?.avg ?? null)} sub={latest ? tr("wp4.evl.62", { n1: fmt(latest.avg), n2: latest.n, n3: latest.n < 5 ? tr("wp4.evl.61") : "" }) : tr("wp4.evl.63")} />
      <ScoreRing label={approved.length ? tr("wp4.evl.64") : tr("wp4.evl.65")} pct={lastVisit ? visitPercent(lastVisit.scores) : null} sub={lastVisit ? lastVisit.date : tr("wp4.evl.66")} />
      <ItemBars title={tr("wp4.evl.67")} items={axes} />
      <TrendChart title={tr("wp4.evl.68")} empty={tr("wp4.evl.69")} points={d.visits.map((v) => ({ label: v.date.slice(5), pct: visitPercent(v.scores) }))} />
      {latest ? <ItemBars title={tr("wp4.evl.70", { n1: latest.title, n2: latest.version })} items={latest.items.map((i) => ({ label: i.text, value: i.avg, note: `(${i.n})` }))} /> : null}
    </>
  );
}

/* ---------- التقييم الشهري ---------- */
type Ed = { p: MStaff; form: { items: FormItem[]; title: string; version: number }; ans: Record<string, number | "na">; na: Record<string, string>; notes: string; approved: boolean; version: number; history: unknown[] };
function MonthlyTab({ school, month, dueDay, orgId, can }: { school: string; month: string; dueDay: number; orgId: string; can: Can }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const canEdit = can("ev_monthly.execute"), canApprove = can("ev_monthly.approve"), canFix = can("ev_monthly.edit");
  const nowDay = Number(new Date(Date.now() + 3 * 3600e3).toISOString().slice(8, 10));
  const overdue = month < thisMonth() || (month === thisMonth() && nowDay > dueDay);
  const staff = useLoad(() => (school ? fetchMonthlyStaff(school, month) : Promise.resolve([] as MStaff[])), [school, month]);
  const [ed, setEd] = useState<Ed | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  const statusLabel = (p: MStaff) => (p.status === "approved" ? tr("wp4.evl.71") : p.status === "draft" ? tr("wp4.evl.72") : overdue ? tr("wp4.evl.73") : tr("wp4.evl.74"));
  async function open(p: MStaff) {
    try {
      if (p.id) { const g = await fetchMonthlyGet(p.id); setEd({ p, form: g.form_snapshot, ans: g.answers, na: g.na_reasons, notes: g.notes ?? "", approved: g.status === "approved", version: g.version, history: g.history }); }
      else { const f = await fetchMonthlyForm(school, p.role_key); if (!f) { setMsg({ tone: "error", t: tr("wp4.evl.75") }); return; } setEd({ p, form: f, ans: {}, na: {}, notes: "", approved: false, version: 1, history: [] }); }
    } catch { setMsg({ tone: "error", t: tr("wp4.evl.76") }); }
  }
  async function save(approve: boolean) {
    if (!ed) return;
    let reason: string | null = null;
    if (ed.approved) { reason = await ask.askText({ title: tr("wp4.evl.77"), label: tr("wp4.evl.78"), required: true }); if (!reason) return; }
    else if (approve && !(await ask.confirm(tr("wp4.evl.79"), tr("wp4.evl.80"), tr("wp4.evl.81")))) return;
    await run(() => saveMonthly({ school, user: ed.p.user_id, role: ed.p.role_key, month, answers: ed.ans, na: ed.na, notes: ed.notes || null, approve: approve || ed.approved, reason }), approve || ed.approved ? tr("wp4.evl.82") : tr("wp4.evl.83"), () => { setEd(null); staff.reload(); });
  }
  async function mexp() {
    await run(async () => {
      await logEvExport(orgId, "monthly-x");
      const rows = (staff.data ?? []).map((p) => [p.name || "—", ROLE_LABEL[p.role_key] ?? p.role_key, statusLabel(p), p.status === "approved" && p.avg != null ? Number(p.avg).toFixed(2) : "—", p.status === "approved" && p.pct != null ? `${p.pct}%` : "—"]);
      await shareTable(tr("wp4.evl.4"), [tr("wp4.evl.28", { n1: month }), tr("wp4.evl.84", { n1: dueDay }), tr("wp4.evl.85")], [tr("wp4.evl.86"), tr("wp4.evl.87"), tr("wp4.evl.88"), tr("wp4.evl.89"), tr("wp4.evl.90")], rows);
    }, tr("wp4.evl.31"));
  }
  if (ed) {
    const sc = scoreOf(ed.form.items, ed.ans);
    return (
      <>
        <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16, lineHeight: 24 }}>{ed.p.name} — {ROLE_LABEL[ed.p.role_key]} — {ltr(month)}</AppText>
        <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp4.evl.178", { n1: ed.form.title, n2: ltr(ed.form.version), n3: ed.approved ? tr("wp4.evl.91", { n1: ltr(ed.version) }) : "" })}</AppText>
        <StaffFile school={school} p={ed.p} month={month} form={ed.form} ans={ed.ans} approved={ed.approved} version={ed.version} saved={!!ed.p.id} history={ed.history.length} />
        {node}
        {ed.form.items.map((i) => (
          <View key={i.code} style={st.box}>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{i.text}</AppText>
            {i.desc ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{i.desc}</AppText> : null}
            <StarPicker label={i.text} value={ed.ans[i.code]} naLabel={i.na ? tr("wp4.evl.92") : undefined} disabled={!canEdit} onChange={(v) => setEd((e) => { if (!e) return e; const a = { ...e.ans }; if (v === undefined) delete a[i.code]; else a[i.code] = v; return { ...e, ans: a }; })} />
            {ed.ans[i.code] === "na" ? <TextField label={tr("wp4.evl.93")} value={ed.na[i.code] ?? ""} editable={canEdit} onChangeText={(v) => setEd({ ...ed, na: { ...ed.na, [i.code]: v } })} /> : null}
          </View>
        ))}
        <TextField label={tr("wp4.evl.94")} value={ed.notes} editable={canEdit} multiline onChangeText={(v) => setEd({ ...ed, notes: v })} />
        <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.evl.179", { n1: ltr(sc.answered), n2: ltr(sc.total), n3: ltr(sc.avg ?? "—"), n4: sc.avg != null ? tr("wp4.evl.95", { n1: ltr(pctOf5(sc.avg)) }) : "", n5: ed.history.length ? tr("wp4.evl.96", { n1: ltr(ed.history.length) }) : "" })}</AppText>
        {!canEdit ? <Notice tone="info">{tr("wp4.evl.180")}</Notice> : null}
        <StaffActions>
          {canEdit ? (ed.approved ? (canFix ? <Button title={tr("wp4.evl.97")} disabled={busy} onPress={() => save(true)} /> : null) : (<>{canApprove ? <Button title={tr("wp4.evl.81")} disabled={busy} onPress={() => save(true)} /> : null}<Button title={tr("wp4.evl.98")} variant="secondary" disabled={busy} onPress={() => save(false)} /></>)) : null}
          <Button title={tr("wp4.evl.40")} variant="ghost" onPress={() => setEd(null)} />
        </StaffActions>
        {ask.node}
      </>
    );
  }
  return (
    <>
      <View style={st.pill}><AppText color={th.s.primary} weight="bold" style={{ fontSize: 12 }}>{tr("wp4.evl.181", { n1: ltr(dueDay) })}</AppText></View>
      {can("ev_monthly.export") && staff.data?.length ? <StaffActions><Button title={tr("wp4.evl.35")} variant="secondary" disabled={busy} onPress={mexp} /></StaffActions> : null}
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp4.evl.182")}</AppText>
      {node}
      <StaffList loading={staff.loading} error={staff.error} rows={staff.data} emptyTitle={tr("wp4.evl.99")} onRetry={staff.reload} render={(p) => (
        <StaffRow key={p.user_id + p.role_key} icon={Award} tone={p.status === "approved" ? "mint" : p.status === "draft" ? "amber" : overdue ? "danger" : "muted"} title={p.name || "—"} lines={[ROLE_LABEL[p.role_key] ?? p.role_key, p.status && p.avg != null ? tr("wp4.evl.101", { n1: ltr(Number(p.avg).toFixed(2)), n2: ltr(Number(p.pct)), n3: p.status !== "approved" ? tr("wp4.evl.100") : "" }) : null]} chips={[{ label: statusLabel(p), tone: p.status === "approved" ? "mint" : p.status === "draft" ? "amber" : overdue ? "danger" : "muted" }]}>
          {p.status || canEdit ? <StaffActions><Button title={p.status ? (canEdit ? tr("wp4.evl.102") : tr("wp4.evl.103")) : tr("wp4.evl.104")} variant="secondary" onPress={() => open(p)} /></StaffActions> : null}
        </StaffRow>
      )} />
      {ask.node}
    </>
  );
}

function StaffFile({ school, p, month, form, ans, approved, version, saved, history }: { school: string; p: MStaff; month: string; form: { items: FormItem[]; title: string; version: number }; ans: Record<string, number | "na">; approved: boolean; version: number; saved: boolean; history: number }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const hist = useLoad(() => fetchMonthlyPerson(school, p.user_id, p.role_key), [school, p.user_id, p.role_key]);
  const sc = scoreOf(form.items, ans);
  const steps: { t: string; d: string; state: "done" | "current" | "todo"; m: string }[] = [
    { t: tr("wp4.evl.105"), d: tr("wp4.evl.106"), state: "done", m: tr("wp4.evl.107", { n1: form.version }) },
    { t: tr("wp4.evl.108"), d: tr("wp4.evl.109"), state: saved ? "done" : "current", m: tr("wp4.evl.110", { n1: sc.answered, n2: sc.total }) },
    { t: tr("wp4.evl.111"), d: tr("wp4.evl.112"), state: approved ? "done" : saved ? "current" : "todo", m: approved ? tr("wp4.evl.71") : saved ? tr("wp4.evl.72") : tr("wp4.evl.113") },
    { t: tr("wp4.evl.114"), d: tr("wp4.evl.115"), state: history ? "done" : "todo", m: tr("wp4.evl.116", { n1: version }) },
  ];
  return (
    <>
      <View style={st.box}>
        <AppText weight="extrabold" color={th.s.primary} style={{ fontSize: 13.5 }}>{tr("wp4.evl.183")}</AppText>
        {steps.map((s, i) => (
          <View key={s.t} style={st.step}>
            <View style={[st.dot, s.state === "done" && st.dotDone, s.state === "current" && st.dotCur]}><AppText weight="bold" color={s.state === "done" ? th.s.onPrimary : th.s.primary} style={{ fontSize: 12 }}>{s.state === "done" ? "✓" : ltr(i + 1)}</AppText></View>
            <View style={{ flex: 1 }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{i + 1}. {s.t}</AppText>
              <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{s.d}</AppText>
              <AppText weight="semibold" color={s.state === "todo" ? th.s.text2 : th.s.primary} style={{ fontSize: 11.5 }}>{s.m}</AppText>
            </View>
          </View>
        ))}
      </View>
      <ScoreRing label={tr("wp4.evl.117", { n1: month })} pct={pctOf5(sc.avg)} sub={sc.avg != null ? tr("wp4.evl.119", { n1: sc.avg, n2: approved ? "" : tr("wp4.evl.118") }) : tr("wp4.evl.120")} />
      <TrendChart title={tr("wp4.evl.121")} empty={hist.loading ? tr("wp4.evl.122") : tr("wp4.evl.123")} points={(hist.data ?? []).map((h) => ({ label: h.month, pct: h.pct == null ? null : Number(h.pct) }))} />
      <ItemBars title={tr("wp4.evl.124")} items={form.items.filter((i) => (i as { type?: string }).type !== "section").map((i) => ({ label: i.text, value: typeof ans[i.code] === "number" ? (ans[i.code] as number) : null, note: ans[i.code] === "na" ? tr("wp4.evl.92") : undefined }))} />
    </>
  );
}

/* ---------- النماذج والإعدادات ---------- */
type FEd = { kind: string; role_key: string; title: string; description: string; items: FormItem[]; preview: boolean };
function FormsTab({ orgId, can }: { orgId: string; can: Can }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const canEdit = can("ev_forms.edit"), canPub = can("ev_forms.publish");
  const forms = useLoad(() => fetchEvForms(orgId), [orgId]);
  const [ed, setEd] = useState<FEd | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  if (forms.loading) return <StaffList loading error={false} rows={[]} emptyTitle="" onRetry={forms.reload} render={() => null} />;
  if (forms.error || !forms.data) return <Notice tone="error">{tr("wp4.evl.184")}</Notice>;
  const list = forms.data;
  const groups = [...new Map(list.map((f) => [f.kind + "|" + f.role_key, f])).keys()];
  async function save(publish: boolean) {
    if (!ed) return;
    if (publish && !(await ask.confirm(tr("wp4.evl.125"), tr("wp4.evl.126"), tr("wp4.evl.127")))) return;
    await run(() => saveEvForm({ org: orgId, kind: ed.kind, role: ed.role_key, title: ed.title, desc: ed.description || null, items: ed.items, publish }), publish ? tr("wp4.evl.128") : tr("wp4.evl.83"), () => { setEd(null); forms.reload(); });
  }
  if (ed) {
    const set = (i: number, p: Partial<FormItem>) => setEd({ ...ed, items: ed.items.map((x, k) => (k === i ? { ...x, ...p } : x)) });
    const mv = (i: number, d: number) => { const a = [...ed.items]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j]!, a[i]!]; setEd({ ...ed, items: a }); };
    if (ed.preview) return (
      <>
        <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16 }}>{tr("wp4.evl.185", { n1: ed.title })}</AppText>
        {ed.items.map((i, n) => (
          <View key={i.code} style={st.box}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{ltr(n + 1)}. {i.text}{(i.weight ?? 1) !== 1 ? tr("wp4.evl.46", { n1: ltr(i.weight) }) : ""}</AppText>
            {i.desc ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{i.desc}</AppText> : null}
            <StarPicker label={i.text} value={undefined} onChange={() => undefined} naLabel={i.na ? tr("wp4.evl.92") : undefined} />
          </View>
        ))}
        <Button title={tr("wp4.evl.129")} variant="secondary" onPress={() => setEd({ ...ed, preview: false })} />
      </>
    );
    return (
      <>
        <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16 }}>{tr("wp4.evl.186", { n1: ed.kind === "guardian" ? tr("wp4.evl.130") : tr("wp4.evl.131", { n1: ROLE_LABEL[ed.role_key] }) })}</AppText>
        <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp4.evl.187")}</AppText>
        {node}
        <TextField label={tr("wp4.evl.132")} value={ed.title} onChangeText={(v) => setEd({ ...ed, title: v })} />
        <TextField label={tr("wp4.evl.133")} value={ed.description} onChangeText={(v) => setEd({ ...ed, description: v })} />
        {ed.items.map((i, k) => (
          <View key={i.code} style={st.box}>
            <TextField label={tr("wp4.evl.134")} value={i.text} onChangeText={(v) => set(k, { text: v })} />
            <TextField label={tr("wp4.evl.135")} value={i.desc ?? ""} onChangeText={(v) => set(k, { desc: v })} />
            <TextField label={tr("wp4.evl.136")} value={String(i.weight ?? 1)} keyboardType="decimal-pad" ltr onChangeText={(v) => set(k, { weight: Number(v.replace(",", ".")) || 1 })} />
            <StaffActions>
              <Button title={i.na ? tr("wp4.evl.137") : tr("wp4.evl.92")} variant="secondary" onPress={() => set(k, { na: !i.na })} />
              <Button title={i.required !== false ? tr("wp4.evl.138") : tr("wp4.evl.139")} variant="secondary" onPress={() => set(k, { required: i.required === false })} />
              <Button title={tr("wp4.evl.140")} variant="ghost" disabled={k === 0} onPress={() => mv(k, -1)} />
              <Button title={tr("wp4.evl.141")} variant="ghost" disabled={k === ed.items.length - 1} onPress={() => mv(k, 1)} />
              <Button title={tr("wp4.evl.142")} variant="ghost" onPress={() => setEd({ ...ed, items: ed.items.filter((_, j) => j !== k) })} />
            </StaffActions>
          </View>
        ))}
        <Button title={tr("wp4.evl.143")} variant="secondary" onPress={() => setEd({ ...ed, items: [...ed.items, { code: "q" + Date.now().toString(36), text: "", na: true }] })} />
        <StaffActions>
          {canPub ? <Button title={tr("wp4.evl.144")} disabled={busy} onPress={() => save(true)} /> : null}
          <Button title={tr("wp4.evl.98")} variant="secondary" disabled={busy} onPress={() => save(false)} />
          <Button title={tr("wp4.evl.145")} variant="secondary" onPress={() => setEd({ ...ed, preview: true })} />
          <Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => setEd(null)} />
        </StaffActions>
        {ask.node}
      </>
    );
  }
  return (
    <>
      <CycleSettings orgId={orgId} />
      {!canEdit ? <Notice tone="info">{tr("wp4.evl.188")}</Notice> : null}
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp4.evl.189")}</AppText>
      {canEdit && !groups.includes("monthly|teacher") ? <Button title={tr("wp4.evl.147")} variant="secondary" onPress={() => setEd({ kind: "monthly", role_key: "teacher", title: tr("wp4.evl.148"), description: "", items: [], preview: false })} /> : null}
      {groups.map((g) => {
        const vs = list.filter((f: EvForm) => f.kind + "|" + f.role_key === g);
        const cur = vs.find((f) => f.status === "draft") ?? vs.find((f) => f.status === "published") ?? vs[0]!;
        return (
          <StaffRow key={g} icon={Star} tone="violet" title={cur.kind === "guardian" ? tr("wp4.evl.149") : tr("wp4.evl.150", { n1: ROLE_LABEL[cur.role_key] ?? cur.role_key })}
            lines={vs.map((f) => tr("wp4.evl.153", { n1: ltr(f.version), n2: ltr(f.items.length), n3: f.status === "published" ? tr("wp4.evl.151") : f.status === "draft" ? tr("wp4.evl.72") : tr("wp4.evl.152") }))}>
            {canEdit ? <StaffActions><Button title={cur.status === "draft" ? tr("wp4.evl.154") : tr("wp4.evl.155")} onPress={() => setEd({ kind: cur.kind, role_key: cur.role_key, title: cur.title, description: cur.description ?? "", items: cur.items, preview: false })} /></StaffActions> : null}
          </StaffRow>
        );
      })}
      {ask.node}
    </>
  );
}

/** دورة التقييم الشهري: القراءة لكل من يرى النماذج، والحفظ للمالك فقط كما في الويب (المالك غير مدعوم في التطبيق، فهي للعرض). */
function CycleSettings({ orgId }: { orgId: string }) { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const st2 = useLoad(() => fetchEvSettings(orgId), [orgId]);
  if (!st2.data) return null;
  return (
    <View style={st.box}>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5 }}>{tr("wp4.evl.190")}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp4.evl.191")}</AppText>
      <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp4.evl.192", { n1: ltr(st2.data.due_day), n2: st2.data.reminders ? tr("wp4.evl.156") : tr("wp4.evl.157") })}</AppText>
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("wp4.evl.193")}</AppText>
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  box: { backgroundColor: th.s.surface, borderRadius: 20, padding: 14, gap: 8, borderWidth: 1, borderColor: pk(th, "#D6ECE3", th.s.border) },
  line: { gap: 2, borderTopWidth: 1, borderTopColor: pk(th, "#EEF4F1", th.s.hairline), paddingTop: 6 },
  pill: { alignSelf: "flex-start", backgroundColor: pk(th, "#E6F3EE", th.s.mint), paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  step: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: pk(th, "#CBD5E1", th.s.border), alignItems: "center", justifyContent: "center", backgroundColor: th.s.surface },
  dotDone: { backgroundColor: th.s.primary, borderColor: th.s.primary },
  dotCur: { borderColor: th.s.primary },
});

export const StaffEvaluation: React.FC<{ onBack: () => void }> = (p) => <><ExportHost /><StaffEvaluationInner {...p} /></>;
