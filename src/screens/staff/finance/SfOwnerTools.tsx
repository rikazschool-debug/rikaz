import React, { useState } from "react";
import { AppText } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { UserRound } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { sfBulkApply, sfBulkPreview, sfGrades, sfPendingCreation, type Row } from "../../../api/staff-finance";
import { money } from "./sfLabels";
import { Callout, Facts } from "./ui";

const STATE: Record<string, string> = { new: "جديد — سيُنشأ", exists: "لديه مستحقات", partial: "مستحقات جزئية — مراجعة منفصلة", no_price: "لا توجد رسوم معتمدة لصفه" };
const PENDING_REASON: Record<string, string> = { no_price: "رسوم الصف غير مهيأة أو غير معتمدة", failed: "تعذر الإنشاء التلقائي", not_created: "لم تُنشأ بعد" };
const TERMS = (t: number[]) => t.map((x) => (x === 1 ? "الأول" : "الثاني")).join("، ") || "—";

/** «تهيئة مستحقات الطلاب» (مالك المنصة فقط): معاينة من الخادم ثم إنشاء بعد التأكيد (sf_bulk_apply). */
export const BulkSetup: React.FC<{ school: string; year: string }> = ({ school, year }) => {
  const [grade, setGrade] = useState("");
  const grades = useLoad(() => sfGrades(school), [school]);
  const pv = useLoad(() => (year ? sfBulkPreview(school, year, grade || null) : Promise.resolve(null)), [school, year, grade]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const d = pv.data as Row | null; const rows = (d?.rows ?? []) as Row[]; const newCount = rows.filter((r) => r.state === "new").length;
  const apply = async () => {
    if (!(await ask.confirm("إنشاء المستحقات", `إنشاء مستحقات ${newCount} طالبًا بإجمالي ${money(d?.new_total)} قبل الخصومات؟ لن تُمس الحسابات التي لديها مستحقات سابقة.`, "اعتماد الإنشاء"))) return;
    await run(() => sfBulkApply(school, year, grade || null, null), "أُنشئت المستحقات", pv.reload);
  };
  return (
    <>
      {ask.node}{node}
      <SSection title="تهيئة مستحقات الطلاب" />
      <SelectField label="الصف" value={grade} onChange={setGrade} options={[{ value: "", label: "كل الصفوف" }, ...((grades.data ?? []) as Row[]).map((g) => ({ value: String(g.id), label: `${g.stages?.name ?? ""} — ${g.name}` }))]} />
      {pv.error ? <Callout>لا تتوفر لك صلاحية تهيئة المستحقات (لمالك المنصة فقط).</Callout> : pv.loading && !d ? <AppText color="#6B7F79">جارٍ التحميل…</AppText> : d ? (
        <>
          <Facts items={[["الطلاب المحددون", String(d.selected)], ["لديهم مستحقات سابقة", String(d.existing)], ["بلا تهيئة رسوم", String(d.no_price)], ["سيُنشأ لهم", String(newCount)], ["إجمالي المستحقات الجديدة", money(d.new_total)]]} />
          <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>{`${d.note ?? ""} المدفوعات والأرصدة السابقة لا تتغير.`}</AppText>
          {!rows.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا يوجد طلاب مسكّنون في هذا النطاق.</AppText> : rows.slice(0, 100).map((r) => (
            <StaffRow key={r.student_id} icon={UserRound} tone={r.state === "new" ? "mint" : "muted"} title={r.name} lines={[`${r.grade ?? ""} ${r.section ?? ""} · الفصول: ${TERMS(r.terms ?? [])}`, `الرسوم ${money(r.price)} · ${STATE[r.state] ?? r.state}`]} />
          ))}
          {rows.length > 100 ? <Callout>يعرض أول 100 طالب؛ الإنشاء يشمل كل «الجدد».</Callout> : null}
          <StaffActions><Button title={`اعتماد إنشاء المستحقات (${newCount})`} disabled={!newCount || busy} onPress={() => void apply()} /></StaffActions>
        </>
      ) : null}
    </>
  );
};

/** «طلاب لم تُنشأ مستحقاتهم» (مالك المنصة فقط): sf_pending_creation مع إعادة المحاولة عبر sf_bulk_apply. */
export const PendingCreation: React.FC<{ school: string; year: string }> = ({ school, year }) => {
  const q = useLoad(() => (year ? sfPendingCreation(school, year) : Promise.resolve([])), [school, year]);
  const { busy, run, node } = useRunner();
  const rows = (q.data ?? []) as Row[]; const ready = rows.filter((r) => r.reason !== "no_price").map((r) => String(r.student_id));
  const retry = (ids: string[]) => run(() => sfBulkApply(school, year, null, ids), "أُنشئت المستحقات", q.reload);
  return (
    <>
      {node}
      <SSection title="طلاب لم تُنشأ مستحقاتهم" />
      {ready.length > 0 ? <StaffActions><Button title={`إعادة المحاولة للجميع (${ready.length})`} disabled={busy} onPress={() => void retry(ready)} /></StaffActions> : null}
      {q.error ? <Callout>لا تتوفر لك صلاحية هذه القائمة (لمالك المنصة فقط).</Callout> : !rows.length && !q.loading ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>كل الطلاب المسكّنين لديهم مستحقات لهذا العام.</AppText>
        : rows.map((r) => <StaffRow key={r.student_id} icon={UserRound} tone="amber" title={r.name} lines={[`${r.grade ?? ""} ${r.section ?? ""}`, `${PENDING_REASON[r.reason] ?? r.reason}${r.error ? ` — ${r.error}` : ""}`]}>
          {r.reason !== "no_price" ? <StaffActions><Button title="إعادة المحاولة" variant="ghost" disabled={busy} onPress={() => void retry([String(r.student_id)])} /></StaffActions> : null}
        </StaffRow>)}
    </>
  );
};
