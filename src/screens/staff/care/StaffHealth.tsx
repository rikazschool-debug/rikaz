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
import { T } from "../../../theme/teacher";
import {
  addHealthEvent, fetchHealthCalendar, fetchHealthFile, fetchHealthStudents, fetchHealthToday, removeHealthItem, saveHealthCondition, saveHealthMed, saveHealthProfile,
  type HCond, type HFile, type HMed, type HealthOccasion,
} from "../../../api/staff-care";
import { DateField, Facts, Fld, FormBox, Kpi, KpiGrid, Note, openLink, Pick, PickList, Sheet, Toggle, fmtDateTime, ltr, useCareExport } from "./careKit";

const FLAGS: Record<string, string> = { "": "كل الطلاب", conditions: "لديهم أمراض/حالات", allergies: "لديهم حساسية", meds: "يتناولون أدوية", school_meds: "أدوية خلال الدوام", nofile: "بدون بطاقة صحية" };
export const EVENT_KINDS: Record<string, string> = { visit: "زيارة للعيادة", med_given: "إعطاء دواء", injury: "إصابة", sent_home: "إرسال للمنزل", referral: "تحويل طبي", screening: "فحص دوري", vaccination: "تطعيم", guardian_call: "تواصل مع ولي الأمر", note: "ملاحظة صحية" };
export const CATEGORIES: Record<string, string> = { chronic: "مرض مزمن", allergy: "حساسية", disability: "إعاقة / احتياج خاص", mental: "نفسي / سلوكي", other: "أخرى" };
export const SEVERITY: Record<string, string> = { low: "بسيطة", moderate: "متوسطة", high: "شديدة" };
const SEV_TONE: Record<string, StaffTone> = { low: "muted", moderate: "amber", high: "danger" };
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const P_FIELDS: [string, string][] = [["height_cm", "الطول (سم)"], ["weight_kg", "الوزن (كجم)"], ["emergency_name", "اسم جهة الطوارئ"], ["emergency_phone", "جوال الطوارئ"], ["doctor_name", "الطبيب المعالج"], ["doctor_phone", "جوال الطبيب"], ["insurance", "التأمين الطبي"]];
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
    <SSubPage title="الصحة المدرسية" subtitle="الملفات الصحية وجدول أدوية اليوم" onBack={onBack} refreshing={today.loading} onRefresh={refresh}>
      {node}{ex.node}
      {nurse && school ? <SPillTabs label="أقسام الصحة" value={tab} onChange={setTab} items={[{ key: "files", label: "الملفات الصحية" }, { key: "calendar", label: "المناسبات الصحية" }]} /> : null}
      {tab === "calendar" && nurse && school ? <HealthCalendar school={school} /> : !school ? <Notice tone="info">اختر مدرسة أولاً</Notice> : forbidden ? (
        <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={refresh} render={() => null} />
      ) : (
        <>
          {t && !t.can_record && !t.can_manage ? <Notice tone="info">عرض فقط: لا تملك صلاحية تسجيل أو تعديل البيانات الصحية.</Notice> : null}
          <KpiGrid>
            <Kpi icon={Clock} label="جرعات اليوم المتبقية" value={t ? pending : "—"} tone={pending ? "danger" : "mint"} />
            <Kpi icon={Thermometer} label="أحداث العيادة اليوم" value={t?.visits_today ?? "—"} tone="blue" />
            <Kpi icon={Home} label="أُرسلوا للمنزل اليوم" value={t?.sent_home_today ?? "—"} tone="amber" />
            <Kpi icon={AlertTriangle} label="طلاب لديهم حالات" value={(list.data ?? []).filter((r) => r.conditions.length).length} tone="danger" />
          </KpiGrid>
          <SSection title="جدول أدوية اليوم" />
          {!t || t.doses.length === 0 ? <Note>لا توجد أدوية مجدولة خلال الدوام اليوم.</Note> : (
            <View style={{ gap: 10 }}>
              {t.doses.map((d) => (
                <StaffRow key={d.med_id + d.time} icon={Clock} tone={d.given ? "mint" : "amber"} title={d.student} lines={[`${d.name} ${d.dose ?? ""}`.trim(), `الموعد: ${ltr(d.time || "—")}`]} chips={d.given ? [{ label: "أُعطي", tone: "mint" }] : undefined}>
                  {!d.given && t.can_record ? (
                    <StaffActions>
                      <Button title="أُعطي" disabled={busy} onPress={() => void run(() => addHealthEvent(d.student_id, { kind: "med_given", med_id: d.med_id, summary: `إعطاء ${d.name}${d.dose ? ` (${d.dose})` : ""}`, action_taken: d.time, shared: true }), "سُجّل إعطاء الجرعة وأُشعر ولي الأمر", refresh)} />
                    </StaffActions>
                  ) : null}
                </StaffRow>
              ))}
            </View>
          )}
          <SSection title="الملفات الصحية" />
          <SSearch value={q} onChange={setQ} placeholder="ابحث بالاسم أو الهوية" label="بحث في الملفات الصحية" />
          <SChips label="تصفية الملفات" value={flag} onChange={setFlag} items={Object.entries(FLAGS).map(([key, label]) => ({ key, label }))} />
          <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا يوجد طلاب مطابقون" onRetry={list.reload} render={(r) => {
            const danger = r.conditions.some((c) => c.severity === "high") || !!r.allergies;
            return (
              <StaffRow key={r.id} icon={HeartPulse} tone={danger ? "danger" : "mint"} title={r.name} onPress={() => open(r.id)}
                lines={[`${r.section ?? "غير مسكّن"}${!r.has_file ? " · بدون بطاقة صحية" : ""}`]}
                chips={[...(r.blood ? [{ label: ltr(r.blood), tone: "muted" as StaffTone }] : []), ...(r.allergies ? [{ label: "حساسية", tone: "danger" as StaffTone }] : []), ...r.conditions.slice(0, 2).map((c) => ({ label: c.name, tone: (c.severity === "high" ? "danger" : "muted") as StaffTone })), ...(r.meds > 0 ? [{ label: `${r.meds} دواء`, tone: "muted" as StaffTone }] : [])]} />
            );
          }} />
          <SSection title="آخر أحداث العيادة" />
          {!t || t.recent.length === 0 ? <Note>لا توجد أحداث بعد.</Note> : (
            <View style={{ gap: 10 }}>
              {t.recent.map((e) => <StaffRow key={e.id} icon={Thermometer} tone="blue" title={e.student} onPress={() => open(e.student_id)} lines={[EVENT_KINDS[e.kind] ?? e.kind, e.summary]} />)}
            </View>
          )}
          {t?.can_export && (list.data ?? []).length ? <Button title="مشاركة الكشف الصحي (نص CSV)" variant="secondary" disabled={busy} onPress={() => void run(() => ex.shareTable("الكشف الصحي للطلاب", [active?.schoolName ?? "", FLAGS[flag] ?? "", q], ["الطالب", "الشعبة", "فصيلة الدم", "الحساسية", "الحالات", "عدد الأدوية", "أدوية بالمدرسة"], (list.data ?? []).map((x) => [x.name, x.section, x.blood, x.allergies, x.conditions.map((c) => c.name).join("، "), x.meds, x.school_meds])), "")} /> : null}
          <Note>التصدير نص CSV عبر المشاركة (الويب يصدّر Excel وPDF).</Note>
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
const HealthCalendar: React.FC<{ school: string }> = ({ school }) => {
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(() => Number(riyadhToday().slice(5, 7)) - 1);
  const [mode, setMode] = useState<"month" | "year">("month");
  const [sel, setSel] = useState<HealthOccasion | null>(null);
  const q = useLoad(() => fetchHealthCalendar(school, year), [school, year]);
  const rows = q.data ?? [];
  const item = (r: HealthOccasion) => <StaffRow key={r.id + r.starts_on} icon={CalendarDays} tone="mint" title={r.title} onPress={() => setSel(r)} lines={[`${ltr(r.starts_on)} — ${ltr(r.ends_on)}`]} />;
  return (
    <>
      <SPillTabs label="عرض المناسبات" value={mode} onChange={setMode} items={[{ key: "month", label: "شهري" }, { key: "year", label: "سنوي" }]} />
      <Pick label="السنة" value={String(year)} options={{ "2026": "2026", "2027": "2027", "2028": "2028" }} onChange={(v) => setYear(Number(v))} />
      {mode === "month" ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Button title="الشهر السابق" variant="secondary" onPress={() => setMonth((m) => (m + 11) % 12)} />
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15 }}>{MONTHS[month]}</AppText>
          <Button title="الشهر التالي" variant="secondary" onPress={() => setMonth((m) => (m + 1) % 12)} />
        </View>
      ) : null}
      <Note>المصدر: وزارة الصحة، تواريخ سنة {year}. المراجعة والتحديث يدويان لكل سنة بعد التحقق من المصدر؛ لا تُكرر المناسبات تلقائياً.</Note>
      {q.loading && !rows.length ? <StaffList loading error={false} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />
        : q.error ? <StaffList loading={false} error rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} />
        : !rows.length ? <Notice tone="info">لم تُعتمد مناسبات لهذه السنة بعد</Notice>
        : mode === "year" ? (
          <View style={{ gap: 14 }}>{MONTHS.map((name, m) => { const l = occasionsInMonth(rows, year, m); return l.length ? <View key={name} style={{ gap: 8 }}><SSection title={name} />{l.map(item)}</View> : null; })}</View>
        ) : (() => { const l = occasionsInMonth(rows, year, month); return l.length ? <View style={{ gap: 10 }}>{l.map(item)}</View> : <Note>لا توجد مناسبات في هذا الشهر.</Note>; })()}
      <Sheet visible={!!sel} title={sel?.title ?? ""} onClose={() => setSel(null)}>
        {sel ? (
          <>
            <AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 22 }}>{sel.description}</AppText>
            <AppText color={T.text2} style={{ fontSize: 13 }}>{ltr(sel.starts_on)} — {ltr(sel.ends_on)}</AppText>
            <Note>سنة المصدر: {sel.source_year} · آخر تحقق: {ltr(sel.verified_at.slice(0, 10))}</Note>
            <Button title="المصدر الرسمي" variant="secondary" onPress={() => openLink(sel.source_url)} />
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
    <SSubPage title={f?.student.name ?? "الملف الصحي"} subtitle="الملف الصحي" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {!f ? <StaffList loading={q.loading} error={q.error} rows={[]} emptyTitle="" onRetry={q.reload} render={() => null} /> : (
        <>
          <StaffRow icon={HeartPulse} tone={alerts.length ? "danger" : "mint"} title={f.student.name}
            lines={[`${f.student.section ?? "غير مسكّن"}${f.student.birth_date ? ` · مواليد ${ltr(f.student.birth_date)}` : ""}${staff && f.student.national_id ? ` · ${ltr(f.student.national_id)}` : ""}`]}
            chips={[{ label: `فصيلة الدم: ${ltr(f.profile?.["blood_type"] ?? "—")}` }, { label: `الحالات: ${f.conditions.length}` }, { label: `الأدوية: ${f.meds.length}` }]} />
          {alerts.length ? <Notice tone="error" title="تنبيه صحي">{alerts.join(" · ")}</Notice> : null}
          {!f.can_manage && !f.can_record ? <Notice tone="info">عرض فقط: لا تملك صلاحية تعديل هذا الملف.</Notice> : null}
          <ProfileCard f={f} reload={q.reload} />
          <Conditions f={f} reload={q.reload} />
          <Meds f={f} reload={q.reload} />
          <Events f={f} reload={q.reload} />
        </>
      )}
    </SSubPage>
  );
};

const srcLabel = (s: string) => (s === "guardian" ? "أدخله ولي الأمر" : "أدخلته المدرسة");
const canEditRow = (f: HFile, src: string) => f.can_manage && (f.viewer === "staff" || src === "guardian");

const ProfileCard: React.FC<{ f: HFile; reload: () => void }> = ({ f, reload }) => {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState<Record<string, string>>({});
  const { busy, run, node } = useRunner();
  const p = f.profile ?? {};
  const start = () => { setV(Object.fromEntries(["blood_type", "allergies", "diet", "notes", ...P_FIELDS.map((x) => x[0])].map((k) => [k, p[k] == null ? "" : String(p[k])]))); setEdit(true); };
  const set = (k: string) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  return (
    <FormBox title="البطاقة الصحية">
      {node}
      {edit ? (
        <>
          <Pick label="فصيلة الدم" value={v["blood_type"] ?? ""} options={Object.fromEntries(BLOOD.map((b) => [b, b]))} onChange={set("blood_type")} empty="غير معروفة" />
          {P_FIELDS.map(([k, l]) => <Fld key={k} label={l} value={v[k] ?? ""} onChange={set(k)} numeric={NUMERIC.has(k)} ltr={NUMERIC.has(k) || PHONE.has(k)} />)}
          <Fld label="الحساسية (أطعمة، أدوية…)" value={v["allergies"] ?? ""} onChange={set("allergies")} />
          <Fld label="النظام الغذائي" value={v["diet"] ?? ""} onChange={set("diet")} />
          <Fld label="ملاحظات" value={v["notes"] ?? ""} onChange={set("notes")} multi />
          <StaffActions>
            <Button title="حفظ" disabled={busy} onPress={() => void run(() => saveHealthProfile(f.student.id, v), "تم حفظ البطاقة الصحية", () => { setEdit(false); reload(); })} />
            <Button title="إلغاء" variant="ghost" onPress={() => setEdit(false)} />
          </StaffActions>
        </>
      ) : !f.profile ? (
        <Note>{f.viewer === "guardian" ? "لم تُعبّأ البطاقة الصحية بعد. أضف فصيلة الدم وجهة الطوارئ والحساسية." : "لم تُعبّأ البطاقة الصحية بعد. بانتظار إدخال ولي الأمر أو التوجيه الصحي."}</Note>
      ) : (
        <>
          <Facts rows={[["فصيلة الدم", p["blood_type"] == null ? "—" : ltr(p["blood_type"])], ...P_FIELDS.map(([k, l]): [string, string] => [l, p[k] == null || p[k] === "" ? "—" : ltr(p[k])]), ["الحساسية", p["allergies"] ? String(p["allergies"]) : "—"], ["النظام الغذائي", p["diet"] ? String(p["diet"]) : "—"], ["ملاحظات", p["notes"] ? String(p["notes"]) : "—"]]} />
          <Note>آخر تحديث {p["updated_at"] ? fmtDateTime(String(p["updated_at"])) : ""} · بواسطة {p["updated_source"] === "guardian" ? "ولي الأمر" : "المدرسة"}</Note>
        </>
      )}
      {f.can_manage && !edit ? <StaffActions><Button title={f.profile ? "تعديل" : "إضافة البيانات"} variant="secondary" onPress={start} /></StaffActions> : null}
    </FormBox>
  );
};

type CForm = Partial<HCond> & { category: string; severity: string };
const Conditions: React.FC<{ f: HFile; reload: () => void }> = ({ f, reload }) => {
  const [form, setForm] = useState<CForm | null>(null);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  return (
    <FormBox title="الأمراض والحالات الصحية">
      {node}
      {form ? (
        <>
          <Fld label="اسم الحالة" value={form.name ?? ""} onChange={(x) => setForm({ ...form, name: x })} placeholder="مثال: ربو، سكري النوع الأول، حساسية الفول السوداني" />
          <Pick label="النوع" value={form.category} options={CATEGORIES} onChange={(x) => setForm({ ...form, category: x })} />
          <Pick label="الشدة" value={form.severity} options={SEVERITY} onChange={(x) => setForm({ ...form, severity: x })} />
          <Fld label="تعليمات للتعامل في المدرسة" value={form.instructions ?? ""} onChange={(x) => setForm({ ...form, instructions: x })} multi />
          <StaffActions>
            <Button title="حفظ" disabled={busy || !(form.name ?? "").trim()} onPress={() => void run(() => saveHealthCondition(f.student.id, form.id ?? null, form), "تم الحفظ", () => { setForm(null); reload(); })} />
            <Button title="إلغاء" variant="ghost" onPress={() => setForm(null)} />
          </StaffActions>
        </>
      ) : f.can_manage ? <StaffActions><Button title="إضافة حالة" variant="secondary" onPress={() => setForm({ category: "chronic", severity: "moderate" })} /></StaffActions> : null}
      {f.conditions.length === 0 ? <Note>لا توجد حالات مسجّلة</Note> : f.conditions.map((c) => (
        <StaffRow key={c.id} icon={ShieldCheck} tone={SEV_TONE[c.severity] ?? "muted"} title={c.name} lines={[c.instructions, srcLabel(c.source)]} chips={[{ label: CATEGORIES[c.category] ?? c.category }, { label: SEVERITY[c.severity] ?? c.severity, tone: SEV_TONE[c.severity] ?? "muted" }]}>
          {canEditRow(f, c.source) ? (
            <StaffActions>
              <Button title="تعديل" variant="secondary" onPress={() => setForm({ ...c })} />
              <Button title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(`حذف الحالة «${c.name}»؟`, "لا يمكن التراجع عن الحذف.", "حذف")) await run(() => removeHealthItem("condition", c.id), "تم الحذف", reload); }} />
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
    const times = (form.timesText ?? form.times?.join("، ") ?? "").split(/[,،\s]+/).filter(Boolean);
    const { timesText: _t, ...rest } = form;
    void run(() => saveHealthMed(f.student.id, form.id ?? null, { ...rest, times }), "تم حفظ الدواء", () => { setForm(null); reload(); });
  };
  return (
    <FormBox title="الأدوية ومواعيدها">
      {node}
      {form ? (
        <>
          <Fld label="اسم الدواء" value={form.name ?? ""} onChange={(x) => setForm({ ...form, name: x })} />
          <Fld label="الجرعة" value={form.dose ?? ""} onChange={(x) => setForm({ ...form, dose: x })} placeholder="مثال: بخّتان / 5 مل" />
          <Fld label="المواعيد (ساعة:دقيقة، افصل بفاصلة)" value={form.timesText ?? form.times?.join(", ") ?? ""} onChange={(x) => setForm({ ...form, timesText: x })} ltr placeholder="08:00, 11:30" />
          <DateField label="من تاريخ" value={form.start_date ?? ""} onChange={(x) => setForm({ ...form, start_date: x })} />
          <DateField label="إلى تاريخ" value={form.end_date ?? ""} onChange={(x) => setForm({ ...form, end_date: x })} {...(form.start_date ? { min: form.start_date } : {})} />
          <Toggle label="يُعطى في المدرسة خلال الدوام (يظهر في جدول التوجيه الصحي اليومي)" value={form.at_school} onChange={(x) => setForm({ ...form, at_school: x })} />
          <Fld label="تعليمات" value={form.instructions ?? ""} onChange={(x) => setForm({ ...form, instructions: x })} multi />
          <StaffActions>
            <Button title="حفظ" disabled={busy || !(form.name ?? "").trim()} onPress={save} />
            <Button title="إلغاء" variant="ghost" onPress={() => setForm(null)} />
          </StaffActions>
        </>
      ) : f.can_manage ? <StaffActions><Button title="إضافة دواء" variant="secondary" onPress={() => setForm({ at_school: false, times: [] })} /></StaffActions> : null}
      {f.meds.length === 0 ? <Note>لا توجد أدوية مسجّلة</Note> : f.meds.map((m) => (
        <StaffRow key={m.id} icon={Clock} tone="blue" title={`${m.name}${m.dose ? ` · ${m.dose}` : ""}`}
          lines={[m.times.length ? `المواعيد: ${m.times.map((x) => ltr(x)).join("، ")}` : null, m.start_date || m.end_date ? `${ltr(m.start_date ?? "…")} ← ${m.end_date ? ltr(m.end_date) : "مستمر"}` : null, m.instructions, srcLabel(m.source)]}
          chips={m.at_school ? [{ label: "في المدرسة", tone: "mint" }] : undefined}>
          {canEditRow(f, m.source) ? (
            <StaffActions>
              <Button title="تعديل" variant="secondary" onPress={() => setForm({ ...m })} />
              <Button title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(`حذف الدواء «${m.name}»؟`, "لا يمكن التراجع عن الحذف.", "حذف")) await run(() => removeHealthItem("med", m.id), "تم الحذف", reload); }} />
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
    <FormBox title="سجل العيادة المدرسية">
      {node}
      {form ? (
        <>
          <Pick label="نوع الحدث" value={form.kind} options={EVENT_KINDS} onChange={(x) => setForm({ ...form, kind: x })} />
          {form.kind === "med_given" ? <PickList label="الدواء" value={form.med_id} items={f.meds.map((m) => ({ id: m.id, name: m.name }))} onChange={(x) => setForm({ ...form, med_id: x })} empty="—" /> : null}
          <Fld label="الوصف" value={form.summary} onChange={(x) => setForm({ ...form, summary: x })} placeholder="مثال: صداع خفيف، قياس الحرارة 37.2" />
          <Fld label="الإجراء المتخذ" value={form.action_taken} onChange={(x) => setForm({ ...form, action_taken: x })} multi />
          <Toggle label="إظهاره لولي الأمر وإرسال إشعار له" value={form.shared} onChange={(x) => setForm({ ...form, shared: x })} />
          <StaffActions>
            <Button title="تسجيل" disabled={busy || !form.summary.trim()} onPress={() => void run(() => addHealthEvent(f.student.id, form), "تم تسجيل الحدث", () => { setForm(null); reload(); })} />
            <Button title="إلغاء" variant="ghost" onPress={() => setForm(null)} />
          </StaffActions>
        </>
      ) : f.can_record ? <StaffActions><Button title="تسجيل حدث" onPress={() => setForm({ kind: "visit", summary: "", action_taken: "", med_id: "", shared: true })} /></StaffActions> : null}
      {f.events.length === 0 ? <Note>لا توجد أحداث مسجّلة</Note> : f.events.map((ev) => (
        <StaffRow key={ev.id} icon={Thermometer} tone="mint" title={EVENT_KINDS[ev.kind] ?? ev.kind}
          lines={[fmtDateTime(ev.occurred_at), ev.summary, ev.action_taken ? `الإجراء: ${ev.action_taken}` : null, ev.by ? `سجّله: ${ev.by}` : null]}
          chips={f.viewer === "staff" && !ev.shared ? [{ label: "داخلي" }] : undefined} />
      ))}
    </FormBox>
  );
};
