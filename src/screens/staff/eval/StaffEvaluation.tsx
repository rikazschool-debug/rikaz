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
import { T } from "../../../theme/teacher";
import { evAny, makeEvCan, ROLE_LABEL } from "./caps";
import { fmt, ItemBars, Kpi, KpiGrid, ltr, ExportHost, pctOf5, ScoreRing, scoreOf, shareTable, StarPicker, thisMonth, TrendChart } from "./kit";
import { StaffVisits } from "./StaffVisits";

type Tab = "summary" | "guardians" | "visits" | "monthly" | "forms";
const TAB_LABEL: Record<Tab, string> = { summary: "الملخص والمؤشرات", guardians: "تقييمات أولياء الأمور", visits: "الزيارات الصفية", monthly: "التقييم الشهري", forms: "النماذج والإعدادات" };
type Can = (k: string) => boolean;

const StaffEvaluationInner: React.FC<{ onBack: () => void }> = ({ onBack }) => {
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
  if (me.loading) return <SSubPage title="نظام التقييم الشامل" onBack={onBack}><StaffList loading error={false} rows={[]} emptyTitle="" onRetry={me.reload} render={() => null} /></SSubPage>;
  if (me.error || !me.data) return <SSubPage title="نظام التقييم الشامل" onBack={onBack}><Notice tone="error">تعذّر تحميل صلاحياتك في التقييم</Notice><Button title="إعادة المحاولة" onPress={me.reload} /></SSubPage>;
  if (!evAny(me.data, role)) return <SSubPage title="نظام التقييم الشامل" onBack={onBack}><Notice tone="info">لا تملك صلاحية في نظام التقييم الشامل</Notice></SSubPage>;
  const onlyVisits = !["ev_summary.view", "ev_guardian.view", "ev_monthly.view", "ev_forms.view", "ev_forms.edit"].some(can);
  if (onlyVisits) return (
    <SSubPage title="نظام التقييم الشامل" onBack={onBack}>
      <Notice tone="info">صلاحيتك في التقييم هي الزيارات الصفية ضمن نطاقك.</Notice>
      <Button title="فتح الزيارات الصفية" onPress={() => setShowVisits(true)} />
    </SSubPage>
  );
  const allowed: Record<Tab, boolean> = { summary: can("ev_summary.view"), guardians: can("ev_guardian.view"), visits: can("ev_visits.view") || can("ev_visits.execute"), monthly: can("ev_monthly.view"), forms: can("ev_forms.view") || can("ev_forms.edit") };
  const tabs = (Object.keys(TAB_LABEL) as Tab[]).filter((k) => allowed[k]);
  const first: Tab = can("ev_summary.view") ? "summary" : can("ev_guardian.view") ? "guardians" : can("ev_monthly.view") ? "monthly" : "forms";
  const tab: Tab = tabSel && allowed[tabSel] ? tabSel : first;
  return (
    <SSubPage title="نظام التقييم الشامل" subtitle="المصادر معروضة منفصلة؛ لا تُدمج في درجة شاملة ولا يُصنَّف أحد آليًا." onBack={onBack} refreshing={sum.loading} onRefresh={sum.reload}>
      <SChips items={tabs.map((k) => ({ key: k, label: TAB_LABEL[k] }))} value={tab} onChange={setTabSel} label="أقسام التقييم" />
      {tab !== "forms" && tab !== "visits" ? <DateField label="الشهر" mode="month" value={month} max={thisMonth()} onChange={(v) => setMonth(v || thisMonth())} /> : null}
      {tab === "visits" ? (
        <View style={st.box}>
          <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>الزيارات الصفية قسم واحد مشترك (المحاور الخمسة والبنود الأربعة والعشرون واعتماد المدير). نتائجها تظهر أيضًا في ملف كل معلم.</AppText>
          <Button title="فتح الزيارات الصفية" onPress={() => setShowVisits(true)} />
        </View>
      ) : tab === "forms" ? <FormsTab orgId={orgId} can={can} />
        : sum.error ? <Notice tone="error">تعذّر تحميل الملخص</Notice>
        : !sum.data ? <StaffList loading error={false} rows={[]} emptyTitle="" onRetry={sum.reload} render={() => null} />
        : tab === "summary" ? <SummaryTab s={sum.data} orgId={orgId} can={can} />
        : tab === "guardians" ? <GuardiansTab s={sum.data} orgId={orgId} can={can} exportKey="ev_guardian.export" />
        : <MonthlyTab school={school} month={month} dueDay={me.data.due_day ?? 25} orgId={orgId} can={can} />}
    </SSubPage>
  );
};

/* ---------- الملخص ---------- */
function SummaryTab({ s, orgId, can }: { s: EvSummary; orgId: string; can: Can }) {
  const rated = s.teachers.filter((t) => t.ratings > 0);
  const ratings = s.teachers.reduce((a, t) => a + t.ratings, 0);
  const req = s.monthly.reduce((a, m) => a + m.required, 0), done = s.monthly.reduce((a, m) => a + m.done, 0), drafts = s.monthly.reduce((a, m) => a + m.drafts, 0);
  const past = s.month < thisMonth() + "-01";
  return (
    <>
      <KpiGrid>
        <Kpi label="تقييمات أولياء الأمور الحالية" value={ltr(ratings)} hint="الوحدة: ولي أمر–طالب–معلم" />
        <Kpi label="معلمون لديهم تقييمات" value={ltr(`${rated.length} / ${s.teachers.length}`)} />
        <Kpi label="زيارات صفية معتمدة" value={ltr(s.teachers.reduce((a, t) => a + t.visits, 0))} />
        <Kpi label="التقييم الشهري" value={ltr(`${done} / ${req}`)} hint={`مسودات ${ltr(drafts)}${past ? ` · متأخر ${ltr(Math.max(req - done, 0))}` : ""}`} />
      </KpiGrid>
      <SSection title="التقييم الشهري حسب الفرع" />
      {s.monthly.map((m) => (
        <StaffRow key={m.school_id} icon={Star} tone="blue" title={m.school} lines={[`المطلوب ${ltr(m.required)} · المعتمد ${ltr(m.done)} · مسودات ${ltr(m.drafts)}`]} />
      ))}
      {can("ev_guardian.view") ? <GuardiansTab s={s} orgId={orgId} can={can} compact exportKey="ev_summary.export" /> : null}
    </>
  );
}

/* ---------- تقييمات أولياء الأمور ---------- */
function GuardiansTab({ s, orgId, can, compact, exportKey }: { s: EvSummary; orgId: string; can: Can; compact?: boolean; exportKey: string }) {
  const [q, setQ] = useState(""); const [open, setOpen] = useState<string | null>(null);
  const { busy, run, node } = useRunner();
  const rows = s.teachers.filter((t) => !q || t.name.includes(q));
  const headers = ["المعلم", "الفرع", "تقييمات حالية", "المقيّمون", "الطلاب", "متوسط أولياء الأمور /5", "زيارات معتمدة"];
  const data = rows.map((t) => [t.name, t.school, t.ratings, t.raters, t.students, t.g_avg == null ? "—" : Number(t.g_avg).toFixed(2), t.visits]);
  const exp = () => run(async () => { await logEvExport(orgId, (compact ? "summary-" : "teachers-") + "x"); await shareTable("تقييمات المعلمين — المصادر منفصلة", [`الشهر ${s.month.slice(0, 7)}`, q ? `بحث: ${q}` : "كل المعلمين"], headers, data); }, "جاهز للمشاركة");
  if (open) return <TeacherFile id={open} onBack={() => setOpen(null)} />;
  return (
    <>
      <SSection title={compact ? "المعلمون" : "تقييمات أولياء الأمور حسب المعلم"} />
      <SSearch value={q} onChange={setQ} placeholder="بحث باسم المعلم" label="بحث باسم المعلم" />
      {can(exportKey) && rows.length ? <StaffActions><Button title="مشاركة الجدول" variant="secondary" disabled={busy} onPress={exp} /></StaffActions> : null}
      {node}
      {!rows.length ? <Notice tone="info">لا يوجد معلمون</Notice> : rows.map((t) => (
        <StaffRow key={t.id} icon={Users} tone="violet" title={t.name} lines={[t.school, `تقييمات ${ltr(t.ratings)} · مقيّمون ${ltr(t.raters)} · طلاب ${ltr(t.students)}`, `متوسط أولياء الأمور ${ltr(fmt(t.g_avg))}${t.ratings > 0 && t.ratings < 5 ? " (عينة صغيرة)" : ""} · زيارات معتمدة ${ltr(t.visits)}`]}>
          <StaffActions><Button title="ملف التقييم" variant="secondary" onPress={() => setOpen(t.id)} /></StaffActions>
        </StaffRow>
      ))}
    </>
  );
}

function TeacherFile({ id, onBack }: { id: string; onBack: () => void }) {
  const f = useLoad(() => fetchTeacherFile(id), [id]);
  const [t, setT] = useState<"g" | "v" | "p">("g");
  if (f.loading) return <StaffList loading error={false} rows={[]} emptyTitle="" onRetry={f.reload} render={() => null} />;
  if (f.error || !f.data) return <><Notice tone="error">تعذّر تحميل ملف التقييم</Notice><Button title="رجوع" variant="ghost" onPress={onBack} /></>;
  const d = f.data;
  return (
    <>
      <Button title="→ رجوع" variant="ghost" onPress={onBack} />
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 17, lineHeight: 26 }}>ملف تقييم: {d.teacher.name}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>{ltr(d.guardian.ratings)} تقييم حالي · {ltr(d.guardian.raters)} مقيّم · {ltr(d.guardian.students)} طالب</AppText>
      <TeacherOverview d={d} />
      <SChips items={[{ key: "g", label: "أولياء الأمور" }, { key: "v", label: "الزيارات الصفية" }, { key: "p", label: "خطة التحسين والمتابعة" }]} value={t} onChange={setT} label="مصادر الملف" />
      {t === "g" ? (!d.guardian.by_version.length ? <Notice tone="info">لا توجد تقييمات من أولياء الأمور</Notice> : d.guardian.by_version.map((v) => (
        <View key={v.version} style={st.box}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5 }}>{v.title} — الإصدار {ltr(v.version)}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>المتوسط {ltr(fmt(v.avg))} من 5 · عدد التقييمات {ltr(v.n)}{v.n < 5 ? " · عينة صغيرة، لا تُبنى عليها أحكام" : ""}</AppText>
          <AppText color={T.text2} style={{ fontSize: 11.5 }}>توزيع النجوم: {[5, 4, 3, 2, 1].map((s) => `${s}★ ${v.stars[String(s)] ?? 0}`).join(" · ")}</AppText>
          {v.items.map((i) => (
            <View key={i.code} style={st.line}>
              <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5, lineHeight: 19 }}>{i.text}{i.weight !== 1 ? ` (وزن ${ltr(i.weight)})` : ""}</AppText>
              <AppText weight="bold" color={T.primary} style={{ fontSize: 12.5 }}>{ltr(fmt(i.avg))}</AppText>
              <AppText color={T.text2} style={{ fontSize: 11 }}>{ltr(i.n)} إجابة · {ltr(i.na)} لا أستطيع</AppText>
            </View>
          ))}
        </View>
      ))) : null}
      {t === "g" && d.guardian.comments.length ? (
        <View style={st.box}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5 }}>التعليقات (غير منشورة)</AppText>
          {d.guardian.comments.map((c, i) => <AppText key={i} color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{c.comment}</AppText>)}
        </View>
      ) : null}
      {t === "v" ? (!d.visits.length ? <Notice tone="info">لا توجد زيارات</Notice> : d.visits.map((v) => (
        <StaffRow key={v.id} icon={ClipboardCheck} tone="mint" title={ltr(v.date)} lines={[`المنفّذ: ${v.evaluator}`, [v.subject, v.type].filter(Boolean).join(" · ") || "—", `النتيجة ${ltr(pct(v.scores) ?? "—")}٪ · الإصدار ${ltr(v.version)}`]} chips={[{ label: v.status === "approved" ? "معتمدة" : "بانتظار الاعتماد", tone: v.status === "approved" ? "mint" : "amber" }]} />
      ))) : null}
      {t === "p" ? (d.visits.filter((v) => v.plan).length ? d.visits.filter((v) => v.plan).map((v) => (
        <View key={v.id} style={st.box}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>زيارة {ltr(v.date)}</AppText>
          <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{v.plan}</AppText>
          {v.follow_up ? <AppText color={T.text2} style={{ fontSize: 12 }}>موعد المتابعة: {ltr(v.follow_up)}</AppText> : null}
        </View>
      )) : <Notice tone="info">لا توجد خطة تحسين مسجلة. تُضاف من صفحة الزيارة الصفية.</Notice>) : null}
    </>
  );
}
const pct = (sc: Record<string, number>) => { const v = Object.values(sc); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / (v.length * 5)) * 100) : null; };

function TeacherOverview({ d }: { d: EvTeacherFile }) {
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
        <AppText weight="extrabold" color={T.primary} style={{ fontSize: 13.5 }}>مصادر التقييم — مستقلة، بلا ترتيب بينها، ولا تُدمج درجاتها</AppText>
        <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>كل مصدر يُقرأ وحده؛ لا يشترط أحدها الآخر ولا تُحسب منها درجة شاملة.</AppText>
        <StaffRow icon={Users} tone={d.guardian.ratings ? "mint" : "muted"} title="تقييم أولياء الأمور" lines={["ولي الأمر يقيّم معلمي ابنه الحاليين بالنجوم، ويمكنه التعديل.", d.can?.guardian === false ? "خارج صلاحيتك" : `${ltr(d.guardian.ratings)} تقييم`]} />
        <StaffRow icon={ClipboardCheck} tone={d.visits.length ? "mint" : "muted"} title="الزيارات الصفية" lines={["زيارة بخمسة محاور، ثم اعتماد المدير، ثم خطة تحسين عند الحاجة — هذا الترتيب داخل الزيارة فقط.", d.can?.visits === false ? "خارج صلاحيتك" : `${ltr(d.visits.length)} زيارة · ${ltr(approved.length)} معتمدة${hasPlan ? " · خطة تحسين" : ""}`]} />
        <StaffRow icon={Star} tone="muted" title="التقييم الشهري" lines={["للأدوار التي لها نموذج شهري يحدده المالك؛ يُعرض في قسم التقييم الشهري.", "مصدر منفصل"]} />
      </View>
      <ScoreRing label="متوسط أولياء الأمور (أحدث إصدار)" pct={pctOf5(latest?.avg ?? null)} sub={latest ? `${fmt(latest.avg)} من 5 · ${latest.n} تقييم${latest.n < 5 ? " · عينة صغيرة" : ""}` : "لا توجد تقييمات"} />
      <ScoreRing label={approved.length ? "آخر زيارة صفية معتمدة" : "آخر زيارة صفية"} pct={lastVisit ? visitPercent(lastVisit.scores) : null} sub={lastVisit ? lastVisit.date : "لا توجد زيارات"} />
      <ItemBars title="محاور الزيارات الصفية (متوسط الزيارات)" items={axes} />
      <TrendChart title="تطور نتائج الزيارات الصفية" empty="لا توجد زيارات بعد" points={d.visits.map((v) => ({ label: v.date.slice(5), pct: visitPercent(v.scores) }))} />
      {latest ? <ItemBars title={`أسئلة أولياء الأمور — ${latest.title} (إصدار ${latest.version})`} items={latest.items.map((i) => ({ label: i.text, value: i.avg, note: `(${i.n})` }))} /> : null}
    </>
  );
}

/* ---------- التقييم الشهري ---------- */
type Ed = { p: MStaff; form: { items: FormItem[]; title: string; version: number }; ans: Record<string, number | "na">; na: Record<string, string>; notes: string; approved: boolean; version: number; history: unknown[] };
function MonthlyTab({ school, month, dueDay, orgId, can }: { school: string; month: string; dueDay: number; orgId: string; can: Can }) {
  const canEdit = can("ev_monthly.execute"), canApprove = can("ev_monthly.approve"), canFix = can("ev_monthly.edit");
  const nowDay = Number(new Date(Date.now() + 3 * 3600e3).toISOString().slice(8, 10));
  const overdue = month < thisMonth() || (month === thisMonth() && nowDay > dueDay);
  const staff = useLoad(() => (school ? fetchMonthlyStaff(school, month) : Promise.resolve([] as MStaff[])), [school, month]);
  const [ed, setEd] = useState<Ed | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  const statusLabel = (p: MStaff) => (p.status === "approved" ? "معتمد" : p.status === "draft" ? "مسودة" : overdue ? "متأخر" : "مطلوب");
  async function open(p: MStaff) {
    try {
      if (p.id) { const g = await fetchMonthlyGet(p.id); setEd({ p, form: g.form_snapshot, ans: g.answers, na: g.na_reasons, notes: g.notes ?? "", approved: g.status === "approved", version: g.version, history: g.history }); }
      else { const f = await fetchMonthlyForm(school, p.role_key); if (!f) { setMsg({ tone: "error", t: "لا يوجد نموذج منشور لهذا الدور" }); return; } setEd({ p, form: f, ans: {}, na: {}, notes: "", approved: false, version: 1, history: [] }); }
    } catch { setMsg({ tone: "error", t: "تعذّر فتح التقييم" }); }
  }
  async function save(approve: boolean) {
    if (!ed) return;
    let reason: string | null = null;
    if (ed.approved) { reason = await ask.askText({ title: "سبب تعديل تقييم معتمد", label: "السبب (يُحفظ الإصدار السابق)", required: true }); if (!reason) return; }
    else if (approve && !(await ask.confirm("اعتماد التقييم؟", "أي تعديل بعده يحتاج سببًا وإصدارًا جديدًا.", "اعتماد"))) return;
    await run(() => saveMonthly({ school, user: ed.p.user_id, role: ed.p.role_key, month, answers: ed.ans, na: ed.na, notes: ed.notes || null, approve: approve || ed.approved, reason }), approve || ed.approved ? "اعتُمد التقييم" : "حُفظت المسودة", () => { setEd(null); staff.reload(); });
  }
  async function mexp() {
    await run(async () => {
      await logEvExport(orgId, "monthly-x");
      const rows = (staff.data ?? []).map((p) => [p.name || "—", ROLE_LABEL[p.role_key] ?? p.role_key, statusLabel(p), p.status === "approved" && p.avg != null ? Number(p.avg).toFixed(2) : "—", p.status === "approved" && p.pct != null ? `${p.pct}%` : "—"]);
      await shareTable("التقييم الشهري", [`الشهر ${month}`, `الاستحقاق يوم ${dueDay}`, "الدرجة والنسبة للتقييمات المعتمدة فقط."], ["الموظف", "الدور", "الحالة", "الدرجة /5", "النسبة"], rows);
    }, "جاهز للمشاركة");
  }
  if (ed) {
    const sc = scoreOf(ed.form.items, ed.ans);
    return (
      <>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16, lineHeight: 24 }}>{ed.p.name} — {ROLE_LABEL[ed.p.role_key]} — {ltr(month)}</AppText>
        <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{ed.form.title} (إصدار النموذج {ltr(ed.form.version)}){ed.approved ? ` · معتمد، إصدار التقييم ${ltr(ed.version)}` : ""}. «غير منطبق» يحتاج سببًا ولا يُحسب صفرًا. البنود بلا بيانات تُقيَّم يدويًا.</AppText>
        <StaffFile school={school} p={ed.p} month={month} form={ed.form} ans={ed.ans} approved={ed.approved} version={ed.version} saved={!!ed.p.id} history={ed.history.length} />
        {node}
        {ed.form.items.map((i) => (
          <View key={i.code} style={st.box}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{i.text}</AppText>
            {i.desc ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{i.desc}</AppText> : null}
            <StarPicker label={i.text} value={ed.ans[i.code]} naLabel={i.na ? "غير منطبق" : undefined} disabled={!canEdit} onChange={(v) => setEd((e) => { if (!e) return e; const a = { ...e.ans }; if (v === undefined) delete a[i.code]; else a[i.code] = v; return { ...e, ans: a }; })} />
            {ed.ans[i.code] === "na" ? <TextField label="سبب «غير منطبق»" value={ed.na[i.code] ?? ""} editable={canEdit} onChangeText={(v) => setEd({ ...ed, na: { ...ed.na, [i.code]: v } })} /> : null}
          </View>
        ))}
        <TextField label="ملاحظات" value={ed.notes} editable={canEdit} multiline onChangeText={(v) => setEd({ ...ed, notes: v })} />
        <AppText color={T.text2} style={{ fontSize: 12.5 }}>أُجيب {ltr(sc.answered)} من {ltr(sc.total)} · المتوسط {ltr(sc.avg ?? "—")} من 5{sc.avg != null ? ` (${ltr(pctOf5(sc.avg))}٪)` : ""}{ed.history.length ? ` · إصدارات سابقة: ${ltr(ed.history.length)}` : ""}</AppText>
        {!canEdit ? <Notice tone="info">عرض فقط: إجراء التقييم الشهري صلاحية منفصلة.</Notice> : null}
        <StaffActions>
          {canEdit ? (ed.approved ? (canFix ? <Button title="حفظ التصحيح بسبب" disabled={busy} onPress={() => save(true)} /> : null) : (<>{canApprove ? <Button title="اعتماد" disabled={busy} onPress={() => save(true)} /> : null}<Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => save(false)} /></>)) : null}
          <Button title="رجوع" variant="ghost" onPress={() => setEd(null)} />
        </StaffActions>
        {ask.node}
      </>
    );
  }
  return (
    <>
      <View style={st.pill}><AppText color={T.primary} weight="bold" style={{ fontSize: 12 }}>الاستحقاق: يوم {ltr(dueDay)} من الشهر</AppText></View>
      {can("ev_monthly.export") && staff.data?.length ? <StaffActions><Button title="مشاركة الجدول" variant="secondary" disabled={busy} onPress={mexp} /></StaffActions> : null}
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>سجل واحد لكل موظف ودور وفرع وشهر. الموظف متعدد الأدوار يُقيَّم بنموذج مستقل لكل دور. لا يوجد نموذج شهري للمعلم ما لم ينشئه المالك.</AppText>
      {node}
      <StaffList loading={staff.loading} error={staff.error} rows={staff.data} emptyTitle="لا يوجد موظفون مطلوب تقييمهم في هذا الفرع" onRetry={staff.reload} render={(p) => (
        <StaffRow key={p.user_id + p.role_key} icon={Award} tone={p.status === "approved" ? "mint" : p.status === "draft" ? "amber" : overdue ? "danger" : "muted"} title={p.name || "—"} lines={[ROLE_LABEL[p.role_key] ?? p.role_key, p.status && p.avg != null ? `${ltr(Number(p.avg).toFixed(2))} / 5 · ${ltr(Number(p.pct))}٪${p.status !== "approved" ? " (مسودة)" : ""}` : null]} chips={[{ label: statusLabel(p), tone: p.status === "approved" ? "mint" : p.status === "draft" ? "amber" : overdue ? "danger" : "muted" }]}>
          {p.status || canEdit ? <StaffActions><Button title={p.status ? (canEdit ? "فتح" : "عرض") : "تقييم"} variant="secondary" onPress={() => open(p)} /></StaffActions> : null}
        </StaffRow>
      )} />
      {ask.node}
    </>
  );
}

function StaffFile({ school, p, month, form, ans, approved, version, saved, history }: { school: string; p: MStaff; month: string; form: { items: FormItem[]; title: string; version: number }; ans: Record<string, number | "na">; approved: boolean; version: number; saved: boolean; history: number }) {
  const hist = useLoad(() => fetchMonthlyPerson(school, p.user_id, p.role_key), [school, p.user_id, p.role_key]);
  const sc = scoreOf(form.items, ans);
  const steps: { t: string; d: string; state: "done" | "current" | "todo"; m: string }[] = [
    { t: "نموذج الدور", d: "نموذج مستقل لكل دور يحدده المالك ويُحفظ نصه مع التقييم.", state: "done", m: `إصدار ${form.version}` },
    { t: "تقييم المدير", d: "المدير يقيّم كل بند من 1 إلى 5؛ «غير منطبق» بسبب ولا يُحسب صفرًا.", state: saved ? "done" : "current", m: `${sc.answered} / ${sc.total} بند` },
    { t: "الاعتماد", d: "بعد الاعتماد تظهر الدرجة والنسبة في قائمة الشهر.", state: approved ? "done" : saved ? "current" : "todo", m: approved ? "معتمد" : saved ? "مسودة" : "لم يبدأ" },
    { t: "التصحيح بسبب", d: "أي تعديل بعد الاعتماد يحفظ الإصدار السابق مع سببه.", state: history ? "done" : "todo", m: `إصدار التقييم ${version}` },
  ];
  return (
    <>
      <View style={st.box}>
        <AppText weight="extrabold" color={T.primary} style={{ fontSize: 13.5 }}>كيف يجري التقييم الشهري؟</AppText>
        {steps.map((s, i) => (
          <View key={s.t} style={st.step}>
            <View style={[st.dot, s.state === "done" && st.dotDone, s.state === "current" && st.dotCur]}><AppText weight="bold" color={s.state === "done" ? "#FFFFFF" : T.primary} style={{ fontSize: 12 }}>{s.state === "done" ? "✓" : ltr(i + 1)}</AppText></View>
            <View style={{ flex: 1 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{i + 1}. {s.t}</AppText>
              <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{s.d}</AppText>
              <AppText weight="semibold" color={s.state === "todo" ? T.text2 : T.primary} style={{ fontSize: 11.5 }}>{s.m}</AppText>
            </View>
          </View>
        ))}
      </View>
      <ScoreRing label={`نتيجة ${month}`} pct={pctOf5(sc.avg)} sub={sc.avg != null ? `${sc.avg} من 5${approved ? "" : " · غير معتمد"}` : "لم تُقيَّم بنود بعد"} />
      <TrendChart title="التقييم الشهري خلال آخر 12 شهرًا" empty={hist.loading ? "جارٍ التحميل…" : "لا توجد تقييمات سابقة"} points={(hist.data ?? []).map((h) => ({ label: h.month, pct: h.pct == null ? null : Number(h.pct) }))} />
      <ItemBars title="نتيجة البنود" items={form.items.filter((i) => (i as { type?: string }).type !== "section").map((i) => ({ label: i.text, value: typeof ans[i.code] === "number" ? (ans[i.code] as number) : null, note: ans[i.code] === "na" ? "غير منطبق" : undefined }))} />
    </>
  );
}

/* ---------- النماذج والإعدادات ---------- */
type FEd = { kind: string; role_key: string; title: string; description: string; items: FormItem[]; preview: boolean };
function FormsTab({ orgId, can }: { orgId: string; can: Can }) {
  const canEdit = can("ev_forms.edit"), canPub = can("ev_forms.publish");
  const forms = useLoad(() => fetchEvForms(orgId), [orgId]);
  const [ed, setEd] = useState<FEd | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  if (forms.loading) return <StaffList loading error={false} rows={[]} emptyTitle="" onRetry={forms.reload} render={() => null} />;
  if (forms.error || !forms.data) return <Notice tone="error">تعذّر تحميل النماذج</Notice>;
  const list = forms.data;
  const groups = [...new Map(list.map((f) => [f.kind + "|" + f.role_key, f])).keys()];
  async function save(publish: boolean) {
    if (!ed) return;
    if (publish && !(await ask.confirm("نشر الإصدار الجديد؟", "يُؤرشف الإصدار الحالي، وتبقى التقييمات السابقة بنصوص نموذجها.", "نشر"))) return;
    await run(() => saveEvForm({ org: orgId, kind: ed.kind, role: ed.role_key, title: ed.title, desc: ed.description || null, items: ed.items, publish }), publish ? "نُشر الإصدار" : "حُفظت المسودة", () => { setEd(null); forms.reload(); });
  }
  if (ed) {
    const set = (i: number, p: Partial<FormItem>) => setEd({ ...ed, items: ed.items.map((x, k) => (k === i ? { ...x, ...p } : x)) });
    const mv = (i: number, d: number) => { const a = [...ed.items]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j]!, a[i]!]; setEd({ ...ed, items: a }); };
    if (ed.preview) return (
      <>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>معاينة: {ed.title}</AppText>
        {ed.items.map((i, n) => (
          <View key={i.code} style={st.box}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{ltr(n + 1)}. {i.text}{(i.weight ?? 1) !== 1 ? ` (وزن ${ltr(i.weight)})` : ""}</AppText>
            {i.desc ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{i.desc}</AppText> : null}
            <StarPicker label={i.text} value={undefined} onChange={() => undefined} naLabel={i.na ? "غير منطبق" : undefined} />
          </View>
        ))}
        <Button title="رجوع للتحرير" variant="secondary" onPress={() => setEd({ ...ed, preview: false })} />
      </>
    );
    return (
      <>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>تحرير نموذج — {ed.kind === "guardian" ? "ولي الأمر" : `شهري: ${ROLE_LABEL[ed.role_key]}`}</AppText>
        <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>الأوزان اختيارية (الافتراضي 1 للجميع). حذف سؤال في إصدار جديد لا يمحو الإجابات القديمة. لا تغيّر معنى سؤال مع إبقاء رمزه — أضف سؤالًا جديدًا بدلًا منه.</AppText>
        {node}
        <TextField label="الاسم" value={ed.title} onChangeText={(v) => setEd({ ...ed, title: v })} />
        <TextField label="الوصف" value={ed.description} onChangeText={(v) => setEd({ ...ed, description: v })} />
        {ed.items.map((i, k) => (
          <View key={i.code} style={st.box}>
            <TextField label="نص البند" value={i.text} onChangeText={(v) => set(k, { text: v })} />
            <TextField label="شرح البند" value={i.desc ?? ""} onChangeText={(v) => set(k, { desc: v })} />
            <TextField label="الوزن" value={String(i.weight ?? 1)} keyboardType="decimal-pad" ltr onChangeText={(v) => set(k, { weight: Number(v.replace(",", ".")) || 1 })} />
            <StaffActions>
              <Button title={i.na ? "✓ غير منطبق" : "غير منطبق"} variant="secondary" onPress={() => set(k, { na: !i.na })} />
              <Button title={i.required !== false ? "✓ إلزامي" : "إلزامي"} variant="secondary" onPress={() => set(k, { required: i.required === false })} />
              <Button title="أعلى" variant="ghost" disabled={k === 0} onPress={() => mv(k, -1)} />
              <Button title="أسفل" variant="ghost" disabled={k === ed.items.length - 1} onPress={() => mv(k, 1)} />
              <Button title="حذف" variant="ghost" onPress={() => setEd({ ...ed, items: ed.items.filter((_, j) => j !== k) })} />
            </StaffActions>
          </View>
        ))}
        <Button title="+ بند جديد" variant="secondary" onPress={() => setEd({ ...ed, items: [...ed.items, { code: "q" + Date.now().toString(36), text: "", na: true }] })} />
        <StaffActions>
          {canPub ? <Button title="نشر إصدار جديد" disabled={busy} onPress={() => save(true)} /> : null}
          <Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => save(false)} />
          <Button title="معاينة" variant="secondary" onPress={() => setEd({ ...ed, preview: true })} />
          <Button title="إلغاء" variant="ghost" onPress={() => setEd(null)} />
        </StaffActions>
        {ask.node}
      </>
    );
  }
  return (
    <>
      <CycleSettings orgId={orgId} />
      {!canEdit ? <Notice tone="info">لديك عرض النماذج فقط؛ التحرير والنشر صلاحيتان منفصلتان يمنحهما المالك.</Notice> : null}
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>نموذج الزيارة الصفية (5 محاور، 24 بندًا) معتمد ومستخدم في صفحة الزيارات. هنا نماذج أولياء الأمور والتقييم الشهري.</AppText>
      {canEdit && !groups.includes("monthly|teacher") ? <Button title="+ إنشاء نموذج شهري للمعلم" variant="secondary" onPress={() => setEd({ kind: "monthly", role_key: "teacher", title: "التقييم الشهري — المعلم", description: "", items: [], preview: false })} /> : null}
      {groups.map((g) => {
        const vs = list.filter((f: EvForm) => f.kind + "|" + f.role_key === g);
        const cur = vs.find((f) => f.status === "draft") ?? vs.find((f) => f.status === "published") ?? vs[0]!;
        return (
          <StaffRow key={g} icon={Star} tone="violet" title={cur.kind === "guardian" ? "تقييم ولي الأمر للمعلم" : `التقييم الشهري — ${ROLE_LABEL[cur.role_key] ?? cur.role_key}`}
            lines={vs.map((f) => `الإصدار ${ltr(f.version)} · ${ltr(f.items.length)} بند · ${f.status === "published" ? "منشور" : f.status === "draft" ? "مسودة" : "مؤرشف"}`)}>
            {canEdit ? <StaffActions><Button title={cur.status === "draft" ? "متابعة المسودة" : "تعديل (إصدار جديد)"} onPress={() => setEd({ kind: cur.kind, role_key: cur.role_key, title: cur.title, description: cur.description ?? "", items: cur.items, preview: false })} /></StaffActions> : null}
          </StaffRow>
        );
      })}
      {ask.node}
    </>
  );
}

/** دورة التقييم الشهري: القراءة لكل من يرى النماذج، والحفظ للمالك فقط كما في الويب (المالك غير مدعوم في التطبيق، فهي للعرض). */
function CycleSettings({ orgId }: { orgId: string }) {
  const st2 = useLoad(() => fetchEvSettings(orgId), [orgId]);
  if (!st2.data) return null;
  return (
    <View style={st.box}>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5 }}>دورة التقييم الشهري</AppText>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>يصل تذكير بداية الدورة ثم تذكير التأخر بعد يوم الاستحقاق لمن يملك «إجراء التقييم الشهري» فقط، مرة واحدة لكل شهر، بالأعداد دون أسماء أو نتائج.</AppText>
      <AppText color={T.ink} style={{ fontSize: 13 }}>يوم الاستحقاق: {ltr(st2.data.due_day)} · التذكيرات: {st2.data.reminders ? "مفعّلة" : "متوقفة"}</AppText>
      <AppText color={T.text2} style={{ fontSize: 12 }}>يضبطها المالك</AppText>
    </View>
  );
}

const st = StyleSheet.create({
  box: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 14, gap: 8, borderWidth: 1, borderColor: "#D6ECE3" },
  line: { gap: 2, borderTopWidth: 1, borderTopColor: "#EEF4F1", paddingTop: 6 },
  pill: { alignSelf: "flex-start", backgroundColor: "#E6F3EE", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  step: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: "#CBD5E1", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  dotDone: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
  dotCur: { borderColor: "#0F5145" },
});

export const StaffEvaluation: React.FC<{ onBack: () => void }> = (p) => <><ExportHost /><StaffEvaluationInner {...p} /></>;
