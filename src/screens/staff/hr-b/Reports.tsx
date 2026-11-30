// تقارير الموارد البشرية: كتالوج التقارير وتشغيل التقرير بالفلاتر نفسها (وضع العرض فقط).
// مصدر الويب: routes/_authenticated/app/hr_.reports.tsx عبر hr_report_catalog / hr_report(_mode: "view").
// الصلاحيات: النطاق والحقول الحساسة والتقارير المتاحة يحددها الخادم (hr_reports.print + صلاحية وحدة كل تقرير). hr_me.enabled لتفعيل القسم.
// التصدير (Excel/PDF/CSV) والطباعة (ملف PDF للمشاركة) يعيدان استدعاء hr_report بوضع export/print فيعيد الخادم فحص الصلاحية ويطبّق الفلاتر نفسها ويسجّل العملية، كما في الويب.
import React, { useState } from "react";
import { FileBarChart } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn } from "../../../components/staff/StaffKit";
import { LTR, hrMe, repCatalog, repRun, type HrMe, type Rep, type RepCat } from "../../../api/staff-hr-b";
import { useExport } from "../../../components/staff/useExport";
import { sharePdfTable } from "../../../lib/exportFile";
import { Block, DateField, Hint, HrPage, Pick, TextField, useLoad } from "./kit";
import { t as tr } from "../../../i18n";
import { fmtNumber } from "../../../i18n/core";
import { lz } from "../../../i18n/lazy";

const ST: Record<string, string> = lz({ active: "§w11.1122", suspended: "§w11.1123", ended: "§w11.1124", approved: "§w11.154", pending: "§w11.423", rejected: "§w11.155", cancelled: "§w11.1125", draft: "§w11.182", open: "§w11.189", closed: "§w11.190", included: "§w11.1126", excluded: "§w11.1127", pending_link: "§w11.1128", paid: "§w11.1129", earning: "§w11.1092", deduction: "§w11.1093", employee: "§w11.682", dependent: "§w11.683", male: "§w11.1130", female: "§w11.1131", moved: "§w11.634", vacated: "§w11.635", returned: "§w11.1132", lost: "§w11.1133", damaged: "§w11.1134", transferred: "§w11.1135" });
const TOT: Record<string, string> = lz({ count: "§w11.1136", gross: "§w11.930", deductions: "§w11.931", net: "§w11.932", earning: "§w11.1137", deduction: "§w11.931", hours: "§w11.1138", days: "§w11.782", amount: "§w11.1139", paid: "§w11.1034", remaining: "§w11.850", capacity: "§w11.116", occupied: "§w11.625", run_status: "§w11.985", version: "§w11.1140", payment: "§w11.1033", excluded: "§w11.1141" });
const cell = (v: string | number | boolean | null) => (v === null || v === undefined ? "" : typeof v === "boolean" ? (v ? tr("w11.816") : tr("w11.817")) : typeof v === "number" ? String(v) : ST[v] ?? v);
const totalsLine = (r: Rep) => Object.entries(r.totals ?? {}).map(([k, v]) => `${TOT[k] ?? k}: ${typeof v === "number" ? fmtNumber(v) : ST[String(v)] ?? v}`).join(" · ");

const Runner: React.FC<{ org: string; c: RepCat; schools: { id: string; name: string }[] }> = ({ org, c, schools }) => {
  const [f, setF] = useState<Record<string, string>>({});
  const [applied, setApplied] = useState<Record<string, string>>({});
  const [shown, setShown] = useState(50);
  const q = useLoad(() => repRun(org, c.key, applied), [org, c.key, JSON.stringify(applied)]);
  const { exportTable, node: exNode } = useExport();
  const [outBusy, setOutBusy] = useState(false);
  const FL: Record<string, string> = { school: tr("w11.451"), status: tr("w11.223"), from: tr("w11.484"), to: tr("w11.485"), month: tr("w11.984") };
  const out = async (kind: "export" | "print") => {
    setOutBusy(true);
    try {
      const full = await repRun(org, c.key, applied, kind);
      const filters = Object.entries(applied).filter(([, v]) => v).map(([k, v]) => `${FL[k] ?? k}: ${k === "school" ? schools.find((x) => x.id === v)?.name ?? v : ST[v] ?? v}`);
      const notes = [...filters, [full.note, totalsLine(full)].filter(Boolean).join(" · ")];
      const rows = full.rows.map((x) => x.map((v) => cell(v)));
      const title = `${c.key} — ${full.title}`;
      if (kind === "export") await exportTable(title, full.columns, rows, notes);
      else await sharePdfTable(title, [full.columns, ...rows, [], ...notes.filter(Boolean).map((n) => [n])]);
    } catch { /* الخطأ يظهر من الخادم عبر الرفض؛ لا نعرض تفاصيل */ } finally { setOutBusy(false); }
  };
  const has = (k: string) => c.filters.includes(k);
  const r = q.data;
  return (
    <Block title={`${c.key} — ${c.title}`} desc={c.rule ?? ""}>
      {has("school") && schools.length > 0 ? <Pick label={tr("w11.451")} value={f["school"] ?? ""} onChange={(v) => setF({ ...f, school: v })} options={[{ value: "", label: tr("w11.789") }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
      {has("status") ? <TextField label={tr("w11.223")} placeholder={tr("w11.1142")} value={f["status"] ?? ""} onChangeText={(v) => setF({ ...f, status: v })} autoCapitalize="none" /> : null}
      {has("from") ? <DateField label={tr("w11.484")} value={f["from"] ?? ""} onChange={(v) => setF({ ...f, from: v })} /> : null}
      {has("to") ? <DateField label={tr("w11.485")} value={f["to"] ?? ""} onChange={(v) => setF({ ...f, to: v })} /> : null}
      {has("month") ? <DateField mode="month" label={tr("w11.984")} value={(f["month"] ?? "").slice(0, 7)} onChange={(v) => setF({ ...f, month: v ? `${v}-01` : "" })} /> : null}
      {c.filters.length ? <StaffActions><StaffBtn title={tr("w11.1143")} onPress={() => { setApplied({ ...f }); setShown(50); }} /></StaffActions> : null}
      {exNode}
      {r && r.count > 0 && (c.can_print || c.can_export) ? <StaffActions>
        {c.can_print ? <StaffBtn title={tr("w11.1144")} variant="secondary" disabled={outBusy} onPress={() => void out("print")} /> : null}
        {c.can_export ? <StaffBtn title={tr("w11.1145")} variant="ghost" disabled={outBusy} onPress={() => void out("export")} /> : null}
      </StaffActions> : null}
      <Hint>{r ? tr("w11.1146", { p0: LTR(r.count), p1: totalsLine(r) ? ` · ${totalsLine(r)}` : "" }) : ""}</Hint>
      {r?.note ? <Hint>{r.note}</Hint> : null}
      <StaffList loading={q.loading} error={!!q.error} rows={r && r.count ? r.rows.slice(0, shown) : []} emptyTitle={tr("w11.1147")} onRetry={q.reload} render={(row, i) => (
        <StaffRow key={i} icon={FileBarChart} title={String(cell(row[0] ?? ""))} lines={r!.columns.slice(1).map((h, j) => `${h}: ${cell(row[j + 1] ?? null)}`)} />
      )} />
      {r && r.rows.length > shown ? <StaffBtn title={tr("w11.13")} variant="secondary" onPress={() => setShown(shown + 50)} /> : null}
      {r && r.count > r.rows.length ? <Hint>{tr("w11.1148")}</Hint> : null}
    </Block>
  );
};

const Body: React.FC<{ org: string; me: HrMe }> = ({ org, me }) => {
  const cat = useLoad(() => repCatalog(org), [org]);
  const [key, setKey] = useState<string | null>(null);
  const list = cat.data ?? [];
  const cur = list.find((x) => x.key === key);
  return (
    <>
      <Hint>{tr("w11.1149")}</Hint>
      <StaffList loading={cat.loading} error={!!cat.error} rows={list} emptyTitle={tr("w11.1150")} onRetry={cat.reload} render={(c) => (
        <StaffRow key={c.key} icon={FileBarChart} tone={key === c.key ? "mint" : "blue"} title={`${c.key} — ${c.title}`} onPress={c.status === "ready" ? () => setKey(key === c.key ? null : c.key) : undefined}
          chips={[{ label: c.status === "ready" ? tr("w11.1151") : c.status === "ext_off" ? tr("w11.1152") : tr("w11.1153"), tone: c.status === "ready" ? "mint" : "muted" }]} lines={[c.unavailable ?? `${c.source}${c.rule ? ` · ${c.rule}` : ""}`]} />
      )} />
      {cur ? <Runner key={cur.key} org={org} c={cur} schools={me.schools} /> : null}
    </>
  );
};

export const HrReports: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<HrMe> title={tr("w11.1154")} subtitle={tr("w11.1155")} onBack={onBack} load={hrMe} locked={(c) => !c.enabled} allowed={() => true}>
    {(me, _r, org) => <Body org={org} me={me} />}
  </HrPage>
);
