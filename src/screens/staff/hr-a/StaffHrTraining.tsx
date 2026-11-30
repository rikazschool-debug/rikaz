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
import { t as tr, localeOf } from "../../../i18n";

const MODE: Record<string, string> = { get in_person() { return tr("wp9.832"); }, get virtual() { return tr("wp9.833"); }, get hybrid() { return tr("wp9.834"); } };
const dayR = (s: string) => new Date(s).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
const tm = (s: string) => new Intl.DateTimeFormat(localeOf(), { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }).format(new Date(s));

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
    <SSubPage title={tr("wp9.835")} subtitle={tr("wp9.836")} onBack={onBack} refreshing={me.loading} onRefresh={me.reload}>
      <HrGate loading={me.loading && !me.data} missing={!me.loading && !me.data} error={me.error} onRetry={me.reload} locked={!!me.data && !me.data.enabled}>
        <SSection title={tr("wp9.837")} />
        <StaffRow icon={GraduationCap} tone="blue" title={tr("wp9.838")} lines={[tr("wp9.839")]} />
        <StaffRow icon={GraduationCap} tone="violet" title={tr("wp9.840")} lines={[tr("wp9.841")]} />
        <SSection title={tr("wp9.842")} />
        <PdHours org={org} />
        <SSection title={tr("wp9.843")} />
        <DataState empty emptyTitle={tr("wp9.844")} emptyHint={tr("wp9.845")} />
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
      <DateField label={tr("wp9.253")} value={from} onChange={setFrom} max={to} />
      <DateField label={tr("wp9.254")} value={to} onChange={setTo} min={from} />
      <PickField label={tr("wp9.80")} value={school} onChange={setSchool} options={[{ value: "", label: tr("wp9.846") }, ...(r.data?.schools ?? []).map((s) => ({ value: s.id, label: s.name }))]} />
      <PickField label={tr("wp9.847")} value={prog} onChange={setProg} options={[{ value: "", label: tr("wp9.848") }, ...programs.map(([value, label]) => ({ value, label }))]} />
      <TextField label={tr("wp9.849")} value={q} onChangeText={setQ} />
      <SChips label={tr("wp9.850")} value={view} onChange={setView} items={[{ key: "sum", label: tr("wp9.851") }, { key: "rows", label: tr("wp9.852") }]} />
      {bad ? <Hint tone="danger">{tr("wp9.1186")}</Hint>
        : r.data?.denied ? <DataState empty emptyTitle={tr("wp9.853")} emptyHint={tr("wp9.854")} />
       
        : r.loading && !r.data ? <DataState loading />
        : r.error ? <DataState error onRetry={r.reload} />
        : !rows.length ? <DataState empty emptyTitle={tr("wp9.855")} emptyHint={tr("wp9.856")} />
        : (
          <>
            <ShareText title={view === "sum" ? tr("wp9.857") : tr("wp9.858")} header={view === "sum" ? [tr("wp9.849"), tr("wp9.80"), tr("wp9.859"), tr("wp9.852"), tr("wp9.860")] : [tr("wp9.849"), tr("wp9.80"), tr("wp9.847"), tr("wp9.861"), tr("wp9.860")]} rows={view === "sum" ? totals.map((x) => [x.name, x.school, x.programs.size, x.sessions, x.hours]) : rows.map((x) => [x.name, x.school, x.program, dayR(x.starts_at), Number(x.hours)])} />
            <Tiles onPick={() => undefined} items={[{ key: "t", label: tr("wp9.664"), n: totals.length }, { key: "s", label: tr("wp9.862"), n: totals.reduce((a, b) => a + b.sessions, 0) }, { key: "h", label: tr("wp9.863"), n: sumH }]} />
            {view === "sum" ? (
              <StaffList loading={false} error={false} onRetry={r.reload} rows={totals} emptyTitle={tr("wp9.864")} render={(x) => <StaffRow key={x.user_id} icon={GraduationCap} tone="mint" title={x.name} lines={[x.school, tr("wp9.865", { p0: x.programs.size, p1: x.sessions, p2: ltr(x.hours) })]} />} />
            ) : (
              <StaffList loading={false} error={false} onRetry={r.reload} rows={rows} emptyTitle={tr("wp9.864")} render={(x) => <StaffRow key={x.session_id + x.user_id} icon={GraduationCap} tone="blue" title={x.name} lines={[`${x.program} · ${MODE[x.mode] ?? x.mode}`, tr("wp9.866", { p0: x.school, p1: ltr(dayR(x.starts_at)), p2: ltr(tm(x.starts_at)), p3: ltr(tm(x.ends_at)), p4: ltr(Number(x.hours)) })]} />} />
            )}
            <Hint>{tr("wp9.1187")}</Hint>
          </>
        )}
    </>
  );
}
