import React, { useState } from "react";
import { AppText } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { ReceiptText as Receipt } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { sfGet } from "../../../api/staff-finance";
import { statementLines } from "./sfStatement";
import { money } from "./sfLabels";
import { Callout, Facts } from "./ui";
import { useExport } from "../../../components/staff/useExport";

/** كشف حساب طالب: يُبنى من نتيجة sf_get فقط (لا رصيد محلي)، مثل statementLines في الويب. التصدير بالمشاركة وبصلاحية export. */
export const StatementView: React.FC<{ id: string; year: string; canExport: boolean; back: () => void }> = ({ id, year, canExport, back }) => {
  const q = useLoad(() => sfGet(id, year || null), [id, year]);
  const [term, setTerm] = useState("0"); const [kind, setKind] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const { run, node } = useRunner();
  const { exportTable, node: exportNode } = useExport();
  if (q.loading && !q.data) return <AppText color="#6B7F79">جارٍ التحميل…</AppText>;
  if (q.error || !q.data) return <><Callout>لا تتوفر لك صلاحية عرض البيانات المالية لهذا الطالب.</Callout><StaffActions><Button title="رجوع" variant="ghost" onPress={back} /></StaffActions></>;
  const name = String(q.data["student"]["name"] ?? "");
  const s = statementLines([q.data], { ...(Number(term) ? { term: Number(term) } : {}), ...(kind ? { kind } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) });
  const debit = s.lines.reduce((a, l) => a + l.debit, 0), credit = s.lines.reduce((a, l) => a + l.credit, 0);
  const title = `كشف حساب ${name}`;
  return (
    <>
      {node}{exportNode}
      <SSection title={title} />
      <Facts items={[["الرصيد الافتتاحي", money(s.opening)], ["إجمالي المدين", money(debit)], ["إجمالي الدائن", money(credit)], ["الرصيد الختامي", money(s.closing)]]} />
      <SelectField label="الفصل" value={term} onChange={setTerm} options={[{ value: "0", label: "الفصلان" }, { value: "1", label: "الفصل الأول" }, { value: "2", label: "الفصل الثاني" }]} />
      <SelectField label="نوع الرسوم" value={kind} onChange={setKind} options={[{ value: "", label: "كل الرسوم" }, { value: "tuition", label: "الرسوم الدراسية" }, { value: "transport", label: "النقل" }]} />
      <DateField label="من تاريخ" value={from} onChange={setFrom} max={to || undefined} />
      <DateField label="إلى تاريخ" value={to} onChange={setTo} min={from || undefined} />
      {s.lines.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا توجد حركات ضمن التصفية.</AppText> : s.lines.map((l, i) => (
        <StaffRow key={i} icon={Receipt} tone={l.credit ? "mint" : "amber"} title={l.text} lines={[`${l.date.slice(0, 10)}`, `${l.debit ? `مدين ${money(l.debit)}` : ""}${l.debit && l.credit ? " · " : ""}${l.credit ? `دائن ${money(l.credit)}` : ""} · الرصيد ${money(l.balance)}`]} />
      ))}
      <StaffActions>
        {canExport && s.lines.length ? <Button title="مشاركة (CSV)" variant="secondary" onPress={() => void exportTable(title, ["التاريخ", "الطالب", "البيان", "مدين", "دائن", "الرصيد"], [["", "", "الرصيد الافتتاحي", "", "", s.opening], ...s.lines.map((l) => [l.date.slice(0, 10), l.student, l.text, l.debit || "", l.credit || "", l.balance]), ["", "", "الرصيد الختامي", "", "", s.closing]])} /> : null}
        <Button title="رجوع" variant="ghost" onPress={back} />
      </StaffActions>
      <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>كشف تشغيلي مبني من حسابات ركاز نفسها؛ ليس مستندًا محاسبيًا رسميًا. {canExport ? "" : "المشاركة تتطلب صلاحية التصدير."}</AppText>
    </>
  );
};
