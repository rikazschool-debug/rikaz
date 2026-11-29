import React, { useMemo, useState } from "react";
import { AppText, TextField } from "../../../components/ui";
import { SSearch, SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useExport } from "../../../components/staff/useExport";
import { UserRound } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { newKey, sfCarryApply, sfCarryPreview, sfCarryRuns, sfOrgSchools, sfOrgYears, type Row } from "../../../api/staff-finance";
import { KIND_LABEL, TERM_LABEL, money, num, yearLabel } from "./sfLabels";
import { Callout, Facts } from "./ui";

type Stu = { id: string; name: string; school: string; years: Set<string>; net: number; recorded: number; debit: number; credit: number; carried: number; items: number };

/** «الأرصدة السابقة والمرحلة» (مالك المنصة فقط، كما في carry.tsx): معاينة من الخادم ثم اعتماد ترحيل واحد. الترحيل يربط بالمستحق الأصلي ولا ينشئ دينًا جديدًا. */
export const SfCarry: React.FC<{ org: string }> = ({ org }) => {
  const years = useLoad(() => sfOrgYears(org), [org]);
  const schools = useLoad(() => sfOrgSchools(org), [org]);
  const runs = useLoad(() => sfCarryRuns(org), [org]);
  const ys = (years.data ?? []) as Row[];
  const curIdx = Math.max(0, ys.findIndex((y) => y["current"]));
  const [to, setTo] = useState(""); const [from, setFrom] = useState("");
  const toKey = to || String(ys[curIdx]?.["name"] ?? ""); const fromKey = from || String(ys[ys.findIndex((y) => y["name"] === toKey) + 1]?.["name"] ?? "");
  const [sch, setSch] = useState<string[]>([]); const [dirs, setDirs] = useState<string[]>(["debit", "credit"]); const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Set<string> | null>(null); const [reason, setReason] = useState("");
  const pv = useLoad(() => (fromKey && toKey && dirs.length ? sfCarryPreview({ org, from: fromKey, to: toKey, schools: sch, dirs }) : Promise.resolve([])), [org, fromKey, toKey, sch.join(","), dirs.join(",")]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner(); const { exportTable, node: exportNode } = useExport();
  const students = useMemo(() => {
    const m = new Map<string, Stu>();
    for (const r of (pv.data ?? []) as Row[]) {
      const s = m.get(r.student_id) ?? { id: r.student_id, name: r.name, school: r.school, years: new Set<string>(), net: 0, recorded: 0, debit: 0, credit: 0, carried: 0, items: 0 };
      s.years.add(r.year); s.net += num(r.net); s.recorded += num(r.recorded); s.items += 1; if (r.carried) s.carried += 1;
      if (r.direction === "debit") s.debit += num(r.remaining); else s.credit += num(r.credit);
      m.set(r.student_id, s);
    }
    return [...m.values()];
  }, [pv.data]);
  if (years.loading && !years.data) return <AppText color="#6B7F79">جارٍ التحميل…</AppText>;
  if (years.error) return <Callout>لا تتوفر لك صلاحية ترحيل الأرصدة (لمالك المنصة فقط).</Callout>;
  const pending = students.filter((s) => s.carried < s.items);
  const sel = picked ?? new Set(pending.map((s) => s.id));
  const shown = students.filter((s) => !search || s.name.includes(search));
  const chosen = pending.filter((s) => sel.has(s.id));
  const state = (s: Stu) => (s.carried === s.items ? "مرحّل سابقًا" : s.carried ? "مرحّل جزئيًا" : "غير مرحّل");
  const H = ["الطالب", "المدرسة الأصلية", "العام السابق", "صافي المستحقات", "المسدد", "الرصيد المدين", "الرصيد الدائن", "حالة الترحيل"];
  const apply = async () => {
    if (!chosen.length) return;
    if (!(await ask.confirm("اعتماد الترحيل", `ترحيل أرصدة ${chosen.length} طالبًا من ${yearLabel(fromKey)} إلى ${yearLabel(toKey)}؟ يُعاد التحقق من الأرصدة لحظة الاعتماد، ولا يُنشأ دين جديد.`, "اعتماد الترحيل"))) return;
    const ids = chosen.length === pending.length ? [] : chosen.map((s) => s.id);
    await run(async () => { const d = await sfCarryApply({ org, from: fromKey, to: toKey, schools: sch, dirs, students: ids, key: newKey(), reason }); void d; }, "تم الترحيل", () => { setPicked(null); setReason(""); pv.reload(); runs.reload(); });
  };
  const tog = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <>
      {ask.node}{node}{exportNode}
      <SSection title="الأرصدة السابقة والمرحلة" />
      {ys.length < 2 ? <Callout>يلزم عامان دراسيان على الأقل في الهيكل الأكاديمي لترحيل الأرصدة.</Callout> : null}
      <SelectField label="العام المصدر" value={fromKey} onChange={(v) => { setFrom(v); setPicked(null); }} options={ys.map((y) => ({ value: String(y["name"]), label: yearLabel(y["name"]) }))} />
      <SelectField label="العام المستهدف" value={toKey} onChange={(v) => { setTo(v); setFrom(""); setPicked(null); }} options={ys.map((y) => ({ value: String(y["name"]), label: yearLabel(y["name"]) }))} />
      <StaffActions>
        {[["debit", "مدينة"], ["credit", "دائنة"]].map(([v, l]) => <Button key={v} title={dirs.includes(v!) ? `✓ ${l}` : l!} variant={dirs.includes(v!) ? "primary" : "secondary"} onPress={() => { setDirs(tog(dirs, v!)); setPicked(null); }} />)}
      </StaffActions>
      {(schools.data ?? []).length > 1 ? <StaffActions>{(schools.data ?? []).map((s) => <Button key={s.id} title={sch.includes(s.id) ? `✓ ${s.name}` : s.name} variant={sch.includes(s.id) ? "primary" : "secondary"} onPress={() => { setSch(tog(sch, s.id)); setPicked(null); }} />)}</StaffActions> : null}
      {pv.loading ? <AppText color="#6B7F79">جارٍ التحميل…</AppText> : pv.error ? <Callout>تعذّر تحميل المعاينة (لمالك المنصة فقط).</Callout> : (
        <>
          <Facts items={[["إجمالي الطلاب", String(students.length)], ["لديهم أرصدة مدينة", String(students.filter((s) => s.debit > 0).length)], ["لديهم أرصدة دائنة", String(students.filter((s) => s.credit > 0).length)],
            ["إجمالي المدين", money(students.reduce((a, s) => a + s.debit, 0))], ["إجمالي الدائن", money(students.reduce((a, s) => a + s.credit, 0))], ["أرصدة مرحّلة سابقًا", String(((pv.data ?? []) as Row[]).filter((r) => r.carried).length)], ["بانتظار الترحيل", String(chosen.length)]]} />
          <SSearch value={search} onChange={setSearch} placeholder="بحث باسم الطالب" label="بحث" />
          <StaffActions>
            <Button title="تحديد الكل" variant="secondary" onPress={() => setPicked(new Set(pending.map((s) => s.id)))} />
            <Button title="إلغاء التحديد" variant="ghost" onPress={() => setPicked(new Set())} />
            {shown.length ? <Button title="تصدير (Excel / PDF / CSV)" variant="secondary" onPress={() => void exportTable(`الأرصدة السابقة والمرحلة\nمن ${yearLabel(fromKey)} إلى ${yearLabel(toKey)}`, H, shown.map((s) => [s.name, s.school, [...s.years].map(yearLabel).join("، "), s.net, s.recorded, s.debit, s.credit, state(s)]))} /> : null}
          </StaffActions>
          {!shown.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا توجد أرصدة قابلة للترحيل في هذا النطاق.</AppText> : shown.slice(0, 100).map((s) => {
            const done = s.carried === s.items; const on = sel.has(s.id) && !done;
            return <StaffRow key={s.id} icon={UserRound} tone={done ? "muted" : on ? "mint" : "amber"} title={s.name} chips={[{ label: state(s), tone: done ? "muted" : "amber" }]} onPress={done ? undefined : () => { const n = new Set(sel); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); setPicked(n); }}
              lines={[`${s.school} · ${[...s.years].map(yearLabel).join("، ")}`, `مدين ${money(s.debit)} · دائن ${money(s.credit)} · ${on ? "محدد" : "غير محدد"}`]} />;
          })}
          {shown.length > 100 ? <Callout>يعرض أول 100 طالب؛ استخدم البحث. التصدير يشمل الكل.</Callout> : null}
          <SSection title="بنود المعاينة" />
          {((pv.data ?? []) as Row[]).filter((r) => !search || r.name.includes(search)).slice(0, 40).map((r) => <AppText key={r.obligation_id} color="#475569" style={{ fontSize: 12, lineHeight: 19 }}>{`${r.name} · ${yearLabel(r.year)} · ${KIND_LABEL[r.kind] ?? r.kind} ${TERM_LABEL(r.term)} · ${r.direction === "debit" ? `مدين ${money(r.remaining)}` : `دائن ${money(r.credit)}`}${r.carried ? " · مرحّل" : ""}`}</AppText>)}
          <TextField label="سبب الترحيل (إلزامي) — مثل: إقفال العام ماليًا" value={reason} onChangeText={setReason} />
          <StaffActions><Button title={`اعتماد ترحيل ${chosen.length} طالبًا`} disabled={busy || !chosen.length || reason.trim().length < 3} onPress={() => void apply()} /></StaffActions>
          <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>الترحيل لمدير النظام فقط، ولا يتكرر للرصيد نفسه، ويُسجَّل في السجل ويُشعَر أولياء الأمور.</AppText>
        </>
      )}
      <SSection title="سجل عمليات الترحيل" />
      {runs.error ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>تعذّر تحميل السجل.</AppText> : !(runs.data ?? []).length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا توجد عمليات ترحيل سابقة.</AppText>
        : (runs.data as Row[]).map((r) => { const c = (r["counts"] ?? {}) as Row; return <StaffRow key={r["id"]} icon={UserRound} tone="muted" title={`${yearLabel(r["from_key"])} ← ${yearLabel(r["to_key"])}`} lines={[`${String(r["created_at"] ?? "").slice(0, 10)} · طلاب ${String(c["students"] ?? 0)} · بنود ${String(c["items"] ?? 0)}`, String(r["reason"] ?? "")]} />; })}
    </>
  );
};
