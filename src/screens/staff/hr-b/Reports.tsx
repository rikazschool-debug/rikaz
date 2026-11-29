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

const ST: Record<string, string> = { active: "على رأس العمل", suspended: "موقوف مؤقتًا", ended: "انتهت الخدمة", approved: "معتمد", pending: "بانتظار", rejected: "مرفوض", cancelled: "ملغى", draft: "مسودة", open: "مفتوحة", closed: "مغلقة", included: "مشمول", excluded: "مستبعد", pending_link: "بانتظار إعداد الربط المالي", paid: "مصروف", earning: "استحقاق", deduction: "استقطاع", employee: "موظف", dependent: "تابع", male: "ذكر", female: "أنثى", moved: "نقل", vacated: "إخلاء", returned: "أُرجع", lost: "فُقد", damaged: "تلف", transferred: "نُقل" };
const TOT: Record<string, string> = { count: "العدد", gross: "الإجمالي", deductions: "الاستقطاعات", net: "الصافي", earning: "الاستحقاقات", deduction: "الاستقطاعات", hours: "الساعات", days: "الأيام", amount: "المبالغ", paid: "المسدد", remaining: "المتبقي", capacity: "السعة", occupied: "المشغول", run_status: "حالة المسير", version: "الإصدار", payment: "الصرف", excluded: "المستبعدون" };
const cell = (v: string | number | boolean | null) => (v === null || v === undefined ? "" : typeof v === "boolean" ? (v ? "نعم" : "لا") : typeof v === "number" ? String(v) : ST[v] ?? v);
const totalsLine = (r: Rep) => Object.entries(r.totals ?? {}).map(([k, v]) => `${TOT[k] ?? k}: ${typeof v === "number" ? v.toLocaleString("ar-SA-u-nu-latn") : ST[String(v)] ?? v}`).join(" · ");

const Runner: React.FC<{ org: string; c: RepCat; schools: { id: string; name: string }[] }> = ({ org, c, schools }) => {
  const [f, setF] = useState<Record<string, string>>({});
  const [applied, setApplied] = useState<Record<string, string>>({});
  const [shown, setShown] = useState(50);
  const q = useLoad(() => repRun(org, c.key, applied), [org, c.key, JSON.stringify(applied)]);
  const { exportTable, node: exNode } = useExport();
  const [outBusy, setOutBusy] = useState(false);
  const FL: Record<string, string> = { school: "المدرسة", status: "الحالة", from: "من", to: "إلى", month: "الشهر" };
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
      {has("school") && schools.length > 0 ? <Pick label="المدرسة" value={f["school"] ?? ""} onChange={(v) => setF({ ...f, school: v })} options={[{ value: "", label: "كل المدارس المصرح بها" }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
      {has("status") ? <TextField label="الحالة" placeholder="مثل approved" value={f["status"] ?? ""} onChangeText={(v) => setF({ ...f, status: v })} autoCapitalize="none" /> : null}
      {has("from") ? <DateField label="من" value={f["from"] ?? ""} onChange={(v) => setF({ ...f, from: v })} /> : null}
      {has("to") ? <DateField label="إلى" value={f["to"] ?? ""} onChange={(v) => setF({ ...f, to: v })} /> : null}
      {has("month") ? <DateField mode="month" label="الشهر" value={(f["month"] ?? "").slice(0, 7)} onChange={(v) => setF({ ...f, month: v ? `${v}-01` : "" })} /> : null}
      {c.filters.length ? <StaffActions><StaffBtn title="تطبيق" onPress={() => { setApplied({ ...f }); setShown(50); }} /></StaffActions> : null}
      {exNode}
      {r && r.count > 0 && (c.can_print || c.can_export) ? <StaffActions>
        {c.can_print ? <StaffBtn title="طباعة" variant="secondary" disabled={outBusy} onPress={() => void out("print")} /> : null}
        {c.can_export ? <StaffBtn title="تصدير" variant="ghost" disabled={outBusy} onPress={() => void out("export")} /> : null}
      </StaffActions> : null}
      <Hint>{r ? `${LTR(r.count)} سجل${totalsLine(r) ? ` · ${totalsLine(r)}` : ""}` : ""}</Hint>
      {r?.note ? <Hint>{r.note}</Hint> : null}
      <StaffList loading={q.loading} error={!!q.error} rows={r && r.count ? r.rows.slice(0, shown) : []} emptyTitle="لا توجد سجلات بهذه الفلاتر" onRetry={q.reload} render={(row, i) => (
        <StaffRow key={i} icon={FileBarChart} title={String(cell(row[0] ?? ""))} lines={r!.columns.slice(1).map((h, j) => `${h}: ${cell(row[j + 1] ?? null)}`)} />
      )} />
      {r && r.rows.length > shown ? <StaffBtn title="عرض المزيد" variant="secondary" onPress={() => setShown(shown + 50)} /> : null}
      {r && r.count > r.rows.length ? <Hint>يُعرض جزء من السجلات؛ التصدير والطباعة يشملان الكل.</Hint> : null}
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
      <Hint>كتالوج موحد للتقارير. الفلاتر نفسها تُطبّق على العرض والمجاميع، والنطاق والحقول الحساسة يحددها الخادم. الطباعة والتصدير من هذه الصفحة.</Hint>
      <StaffList loading={cat.loading} error={!!cat.error} rows={list} emptyTitle="لا توجد تقارير متاحة لك" onRetry={cat.reload} render={(c) => (
        <StaffRow key={c.key} icon={FileBarChart} tone={key === c.key ? "mint" : "blue"} title={`${c.key} — ${c.title}`} onPress={c.status === "ready" ? () => setKey(key === c.key ? null : c.key) : undefined}
          chips={[{ label: c.status === "ready" ? "جاهز" : c.status === "ext_off" ? "الامتداد موقوف" : "غير متاح", tone: c.status === "ready" ? "mint" : "muted" }]} lines={[c.unavailable ?? `${c.source}${c.rule ? ` · ${c.rule}` : ""}`]} />
      )} />
      {cur ? <Runner key={cur.key} org={org} c={cur} schools={me.schools} /> : null}
    </>
  );
};

export const HrReports: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<HrMe> title="تقارير الموارد البشرية" subtitle="عرض التقارير بنفس فلاتر الويب" onBack={onBack} load={hrMe} locked={(c) => !c.enabled} allowed={() => true}>
    {(me, _r, org) => <Body org={org} me={me} />}
  </HrPage>
);
