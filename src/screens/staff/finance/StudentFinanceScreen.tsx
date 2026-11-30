import React, { useState } from "react";
import { Notice } from "../../../components/ui";
import { AppText } from "../../../components/ui";
import { SChips, SSubPage } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { academicYears, sfCan } from "../../../api/staff-finance";
import { Callout } from "./ui";
import { SF_KEY } from "./shared";
import { yearLabel } from "./sfLabels";
import { StatementView } from "./StatementView";
import { BulkSetup, PendingCreation } from "./SfOwnerTools";
import { SfCarry } from "./SfCarry";
import { SfFeeSetup } from "./SfFeeSetup";
import { SfPaySettings } from "./SfPaySettings";
import { ReportsCatalog } from "./SfReports";
import { Accounts, AppliedList, Arrears, Buses, Dashboard, Receipts, SchoolProvider, StudentFile } from "./StudentFinanceViews";

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
type V = "dashboard" | "accounts" | "collect" | "receipts" | "arrears" | "discounts" | "transport" | "adjustments" | "buses" | "reports" | "statements" | "carry" | "bulk" | "pending" | "fees" | "pay";
const VIEWS: { key: V; label: string }[] = [
  { key: "dashboard", get label() { return tx("fin.996"); } }, { key: "accounts", get label() { return tx("fin.997"); } }, { key: "collect", get label() { return tx("fin.865"); } }, { key: "statements", get label() { return tx("fin.998"); } }, { key: "receipts", get label() { return tx("fin.923"); } }, { key: "arrears", get label() { return tx("fin.858"); } },
  { key: "discounts", get label() { return tx("fin.658"); } }, { key: "transport", get label() { return tx("fin.947"); } }, { key: "adjustments", get label() { return tx("fin.530"); } }, { key: "buses", get label() { return tx("fin.999"); } }, { key: "reports", get label() { return tx("fin.478"); } },
];/**
 * الرسوم الطلابية للمفوّض له (perm student_finance.view للفرع النشط فقط).
 * شاشات الإعداد/الترحيل/الإغلاق (للمالك) غير معروضة. الخادم هو الحَكَم عبر sf_can وcaps ملف الطالب.
 */

/**
 * الرسوم الطلابية للمفوّض له (perm student_finance.view للفرع النشط فقط).
 * شاشات الإعداد/الترحيل/الإغلاق (للمالك) غير معروضة. الخادم هو الحَكَم عبر sf_can وcaps ملف الطالب.
 */
export const StudentFinanceScreen: React.FC<{ onBack: () => void; initialView?: string; initialStudent?: { id: string; collect: boolean } }> = ({ onBack, initialView, initialStudent }) => { const thm = useTheme();
  const { active, perms } = useAuth();
  const school = active?.schoolId ?? "";
  const allowed = !!perms?.[SF_KEY];
  const yq = useLoad(() => (school ? academicYears(school) : Promise.resolve([])), [school]);
  const canQ = useLoad(() => (school ? sfCan(school, "view") : Promise.resolve(false)), [school]);
  const remindQ = useLoad(() => (school ? sfCan(school, "collect") : Promise.resolve(false)), [school]);
  const setupQ = useLoad(() => (school ? sfCan(school, "setup") : Promise.resolve(false)), [school]);
  const [view, setView] = useState<V>((initialView as V) || "dashboard");
  const [yearSel, setYear] = useState("");
  const exportQ = useLoad(() => (school ? sfCan(school, "export") : Promise.resolve(false)), [school]);
  const [statement, setStatement] = useState("");
  const [student, setStudent] = useState<{ id: string; collect: boolean } | null>(initialStudent ?? null);
  const years = (yq.data ?? []) as { id: string; name: string; is_current?: boolean }[];
  const year = yearSel || years.find((y) => y.is_current)?.id || years[0]?.id || "";
  const yearName = years.find((y) => y.id === year)?.name ?? "";
  const shell = (body: React.ReactNode) => <SSubPage title={tx("fin.1000")} subtitle={tx("fin.482")} onBack={student ? () => setStudent(null) : statement ? () => setStatement("") : onBack} refreshing={yq.loading} onRefresh={yq.reload}>{body}</SSubPage>;
  if (!school) return shell(<Notice tone="warning">{tx("fin.994")}</Notice>);
  if ((!allowed && !setupQ.data) || (canQ.data === false && !setupQ.data)) return shell(<Callout>{tx("fin.995")}</Callout>);
  if (yq.loading && !years.length) return shell(<AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText>);
  if (statement) return shell(<StatementView id={statement} year={year} canExport={!!exportQ.data} back={() => setStatement("")} />);
  if (student) return shell(<StudentFile id={student.id} yearInit={year} startCollect={student.collect} school={school} back={() => setStudent(null)} />);
  const p = { school, year, yearName, openStudent: (id: string, collect?: boolean) => setStudent({ id, collect: !!collect }) };
  return shell(
    <SchoolProvider value={{ school }}>
      <SelectField label={tx("fin.652")} value={year} onChange={setYear} options={years.map((y) => ({ value: y.id, label: `${yearLabel(y.name)}${y.is_current ? tx("fin.1001") : ""}` }))} />
      <SChips items={setupQ.data ? [...VIEWS, { key: "carry" as V, label: tx("fin.1002") }, { key: "bulk" as V, label: tx("fin.1003") }, { key: "pending" as V, label: tx("fin.1004") }, { key: "fees" as V, label: tx("fin.1005") }, { key: "pay" as V, label: tx("fin.1006") }] : VIEWS} value={view} onChange={(v) => setView(v as V)} label={tx("fin.1007")} />
      {view === "dashboard" ? <Dashboard {...p} /> : view === "accounts" ? <Accounts {...p} mode="accounts" /> : view === "collect" ? <Accounts {...p} mode="collect" /> : view === "pay" && setupQ.data ? <SfPaySettings org={active?.orgId ?? ""} /> : view === "fees" && setupQ.data ? <SfFeeSetup school={school} /> : view === "bulk" && setupQ.data ? <BulkSetup school={school} year={year} /> : view === "pending" && setupQ.data ? <PendingCreation school={school} year={year} /> : view === "carry" && setupQ.data ? <SfCarry org={active?.orgId ?? ""} /> : view === "statements" ? <Accounts {...p} mode="statements" openStatement={setStatement} />
        : view === "receipts" ? <Receipts {...p} /> : view === "arrears" ? <Arrears {...p} canRemind={!!remindQ.data} /> : view === "discounts" ? <AppliedList {...p} kind="sf_discount_list" />
        : view === "transport" ? <AppliedList {...p} kind="sf_transport_accounts" /> : view === "adjustments" ? <AppliedList {...p} kind="sf_adjustments" /> : view === "reports" ? <ReportsCatalog school={school} year={year} openStudent={p.openStudent} canExport={!!exportQ.data} /> : <Buses {...p} />}
    </SchoolProvider>,
  );
};
