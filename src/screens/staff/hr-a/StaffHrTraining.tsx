/**
 * التدريب والتطوير (HR). مصدر الويب: hr_.training.tsx + components/hr/pd-hours.tsx
 * الظهور: hr_me.enabled (لا مفاتيح جديدة). ساعات التطوير المهني يقرّرها الخادم (sv4_hr_hours_org، صلاحية عرض الموارد البشرية في الفرع).
 * غير مبني: تصدير Excel/PDF/طباعة. روابط "المتاح الآن" تُظهر النص فقط لأن التنقل بين الأقسام للمُدمج.
 */
import React, { useMemo, useState } from "react";
import { GraduationCap } from "../../../lib/icons";
import { SChips, SSection, SSubPage } from "../../../components/student/SKit";
import { TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { hrMe, pdHours, type PdHourRow } from "../../../api/staff-hr-a";
import { HrGate, Hint, PickField, ShareText, Tiles, ltr } from "./kit";

const MODE: Record<string, string> = { in_person: "حضوري", virtual: "عن بعد", hybrid: "مدمج" };
const dayR = (s: string) => new Date(s).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
const tm = (s: string) => new Date(s).toLocaleTimeString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" });

export function pdTotals(rows: PdHourRow[]) {
  const seen = new Set<string>(); const m = new Map<string, { user_id: string; name: string; school: string; sessions: number; programs: Set<string>; hours: number }>();
  for (const r of rows) {
    const k = r.session_id + "|" + r.user_id; if (seen.has(k)) continue; seen.add(k);
    const t = m.get(r.user_id) ?? { user_id: r.user_id, name: r.name, school: r.school, sessions: 0, programs: new Set<string>(), hours: 0 };
    t.sessions++; t.programs.add(r.program_id); t.hours = Math.round((t.hours + Number(r.hours)) * 100) / 100; m.set(r.user_id, t);
  }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, "ar"));
}

export const StaffHrTraining: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const me = useLoad(() => hrMe(org), [org]);
  return (
    <SSubPage title="التدريب والتطوير" subtitle="البرامج التدريبية وإدارة المدربين الضيوف" onBack={onBack} refreshing={me.loading} onRefresh={me.reload}>
      <HrGate loading={me.loading && !me.data} missing={!me.loading && !me.data} error={me.error} onRetry={me.reload} locked={!!me.data && !me.data.enabled}>
        <SSection title="المتاح الآن" />
        <StaffRow icon={GraduationCap} tone="blue" title="نظام التقييم الشامل" lines={["نتائج التقييم والزيارات الصفية تحدد احتياجات التطوير."]} />
        <StaffRow icon={GraduationCap} tone="violet" title="تقييم الأداء الوظيفي" lines={["دورات تقييم الأداء ونماذجها."]} />
        <SSection title="ساعات التطوير المهني الموثقة" />
        <PdHours org={org} />
        <SSection title="المرحلة التالية" />
        <DataState empty emptyTitle="البرامج التدريبية والمدربون الضيوف لم تُبنَ بعد" emptyHint="سيُضاف هنا: البرامج التدريبية وتسجيل الحضور، وسجل المدربين الضيوف وزياراتهم. لا توجد بيانات تدريب حاليًا." />
      </HrGate>
    </SSubPage>
  );
};

function PdHours({ org }: { org: string }) {
  const t = new Date(); const y = t.getMonth() >= 7 ? t.getFullYear() : t.getFullYear() - 1;
  const [from, setFrom] = useState(`${y}-08-01`); const [to, setTo] = useState(dayR(t.toISOString()));
  const [school, setSchool] = useState(""); const [prog, setProg] = useState(""); const [q, setQ] = useState(""); const [view, setView] = useState<"sum" | "rows">("sum");
  const bad = !from || !to || from > to;
  const r = useLoad(async () => {
    if (bad) return null;
    try { return { denied: false, ...(await pdHours(org, from, to)) }; }
    catch (e) { if (/صلاحية الموارد البشرية/.test(String((e as { message?: string })?.message ?? ""))) return { denied: true, schools: [], rows: [] as PdHourRow[] }; throw e; }
  }, [org, from, to]);
  const all = r.data?.rows ?? [];
  const programs = useMemo(() => [...new Map(all.map((x) => [x.program_id, x.program])).entries()], [all]);
  const rows = all.filter((x) => (!school || x.school_id === school) && (!prog || x.program_id === prog) && (!q.trim() || x.name.includes(q.trim())));
  const totals = pdTotals(rows);
  const sumH = Math.round(totals.reduce((a, b) => a + b.hours, 0) * 100) / 100;
  return (
    <>
      <DateField label="من" value={from} onChange={setFrom} max={to} />
      <DateField label="إلى" value={to} onChange={setTo} min={from} />
      <PickField label="الفرع" value={school} onChange={setSchool} options={[{ value: "", label: "كل الفروع المتاحة" }, ...(r.data?.schools ?? []).map((s) => ({ value: s.id, label: s.name }))]} />
      <PickField label="البرنامج" value={prog} onChange={setProg} options={[{ value: "", label: "كل البرامج" }, ...programs.map(([value, label]) => ({ value, label }))]} />
      <TextField label="المعلم" value={q} onChangeText={setQ} />
      <SChips label="العرض" value={view} onChange={setView} items={[{ key: "sum", label: "إجمالي المعلمين" }, { key: "rows", label: "الجلسات" }]} />
      {bad ? <Hint tone="danger">تاريخ البداية يجب أن يسبق تاريخ النهاية.</Hint>
        : r.data?.denied ? <DataState empty emptyTitle="لا تملك صلاحية عرض الساعات" emptyHint="تظهر لمن لديه صلاحية عرض الموارد البشرية في الفرع." />
       
        : r.loading && !r.data ? <DataState loading />
        : r.error ? <DataState error onRetry={r.reload} />
        : !rows.length ? <DataState empty emptyTitle="لا توجد ساعات موثقة في هذه الفترة" emptyHint="لا يعني ذلك عدم مشاركة المعلم؛ تظهر هنا الجلسات التي ثبت حضورها فقط." />
        : (
          <>
            <ShareText title={view === "sum" ? "ساعات التطوير المهني الموثقة: إجمالي المعلمين" : "ساعات التطوير المهني الموثقة: الجلسات"} header={view === "sum" ? ["المعلم", "الفرع", "البرامج", "الجلسات", "الساعات"] : ["المعلم", "الفرع", "البرنامج", "التاريخ", "الساعات"]} rows={view === "sum" ? totals.map((x) => [x.name, x.school, x.programs.size, x.sessions, x.hours]) : rows.map((x) => [x.name, x.school, x.program, dayR(x.starts_at), Number(x.hours)])} />
            <Tiles onPick={() => undefined} items={[{ key: "t", label: "المعلمون", n: totals.length }, { key: "s", label: "جلسات محضورة", n: totals.reduce((a, b) => a + b.sessions, 0) }, { key: "h", label: "الساعات الفعلية", n: sumH }]} />
            {view === "sum" ? (
              <StaffList loading={false} error={false} onRetry={r.reload} rows={totals} emptyTitle="لا توجد بيانات" render={(x) => <StaffRow key={x.user_id} icon={GraduationCap} tone="mint" title={x.name} lines={[x.school, `${x.programs.size} برنامج · ${x.sessions} جلسة · ${ltr(x.hours)} ساعة`]} />} />
            ) : (
              <StaffList loading={false} error={false} onRetry={r.reload} rows={rows} emptyTitle="لا توجد بيانات" render={(x) => <StaffRow key={x.session_id + x.user_id} icon={GraduationCap} tone="blue" title={x.name} lines={[`${x.program} · ${MODE[x.mode] ?? x.mode}`, `${x.school} · ${ltr(dayR(x.starts_at))} ${ltr(tm(x.starts_at))} - ${ltr(tm(x.ends_at))} · ${ltr(Number(x.hours))} ساعة`]} />} />
            )}
            <Hint>تُحسب الساعات من الجلسات التي ثبت حضورها فقط، وكل جلسة مرة واحدة. لا تتضمن ملاحظات إشرافية، ولا تحل محل سجل التدريب الإداري.</Hint>
          </>
        )}
    </>
  );
}
