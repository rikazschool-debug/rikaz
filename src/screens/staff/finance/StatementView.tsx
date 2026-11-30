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
import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
import { useExport } from "../../../components/staff/useExport";/** كشف حساب طالب: يُبنى من نتيجة sf_get فقط (لا رصيد محلي)، مثل statementLines في الويب. التصدير بالمشاركة وبصلاحية export. */

/** كشف حساب طالب: يُبنى من نتيجة sf_get فقط (لا رصيد محلي)، مثل statementLines في الويب. التصدير بالمشاركة وبصلاحية export. */
export const StatementView: React.FC<{ id: string; year: string; canExport: boolean; back: () => void }> = ({ id, year, canExport, back }) => { const thm = useTheme();
  const q = useLoad(() => sfGet(id, year || null), [id, year]);
  const [term, setTerm] = useState("0"); const [kind, setKind] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const { run, node } = useRunner();
  const { exportTable, node: exportNode } = useExport();
  if (q.loading && !q.data) return <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText>;
  if (q.error || !q.data) return <><Callout>{tx("fin.940")}</Callout><StaffActions><Button title={tx("fin.114")} variant="ghost" onPress={back} /></StaffActions></>;
  const name = String(q.data["student"]["name"] ?? "");
  const s = statementLines([q.data], { ...(Number(term) ? { term: Number(term) } : {}), ...(kind ? { kind } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) });
  const debit = s.lines.reduce((a, l) => a + l.debit, 0), credit = s.lines.reduce((a, l) => a + l.credit, 0);
  const title = tx("fin.943", { name });
  return (
    <>
      {node}{exportNode}
      <SSection title={title} />
      <Facts items={[[tx("fin.944"), money(s.opening)], [tx("fin.612"), money(debit)], [tx("fin.613"), money(credit)], [tx("fin.945"), money(s.closing)]]} />
      <SelectField label={tx("fin.812")} value={term} onChange={setTerm} options={[{ value: "0", label: tx("fin.713") }, { value: "1", label: tx("fin.684") }, { value: "2", label: tx("fin.685") }]} />
      <SelectField label={tx("fin.826")} value={kind} onChange={setKind} options={[{ value: "", label: tx("fin.946") }, { value: "tuition", label: tx("fin.656") }, { value: "transport", label: tx("fin.947") }]} />
      <DateField label={tx("fin.371")} value={from} onChange={setFrom} max={to || undefined} />
      <DateField label={tx("fin.372")} value={to} onChange={setTo} min={from || undefined} />
      {s.lines.length === 0 ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.941")}</AppText> : s.lines.map((l, i) => (
        <StaffRow key={i} icon={Receipt} tone={l.credit ? "mint" : "amber"} title={l.text} lines={[`${l.date.slice(0, 10)}`, tx("fin.949", { n: l.debit ? tx("fin.948", { debit: money(l.debit) }) : "", n2: l.debit && l.credit ? " · " : "", n3: l.credit ? tx("fin.624", { credit: money(l.credit) }) : "", balance: money(l.balance) })]} />
      ))}
      <StaffActions>
        {canExport && s.lines.length ? <Button title={tx("fin.935")} variant="secondary" onPress={() => void exportTable(title, [tx("fin.20"), tx("fin.595"), tx("fin.23"), tx("fin.950"), tx("fin.951"), tx("fin.520")], [["", "", tx("fin.944"), "", "", s.opening], ...s.lines.map((l) => [l.date.slice(0, 10), l.student, l.text, l.debit || "", l.credit || "", l.balance]), ["", "", tx("fin.945"), "", "", s.closing]])} /> : null}
        <Button title={tx("fin.114")} variant="ghost" onPress={back} />
      </StaffActions>
      <AppText color={thm.x.subtitle} style={{ fontSize: 11.5, lineHeight: 18 }}>{tx("fin.942")}{canExport ? "" : tx("fin.952")}</AppText>
    </>
  );
};
