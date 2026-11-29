// ترحيل الأرصدة الافتتاحية: دفعات أرصدة الإجازات والسلف القائمة (عرض، اعتماد من شخص ثانٍ، إلغاء).
// مصدر الويب: routes/_authenticated/app/hr_.opening.tsx + components/hr/p10.tsx (OpeningBalances).
// الصلاحيات: لا مفتاح في الواجهة؛ الخادم يقرر can.approve / can.cancel لكل دفعة (فصل المهام: من أعدّ الدفعة لا يعتمدها).
// غير مبني: رفع ملف Excel والمعاينة وحفظ الدفعة (يحتاج منتقي ملفات وقراءة xlsx غير متوفرين في المشروع) ← يُرفع من الويب.
import React, { useState } from "react";
import { Wallet } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { LTR, hrMe, openApprove, openCancel, openList, type HrMe, type OpenBatch, type PreviewRow } from "../../../api/staff-hr-b";
import { Block, HrPage, Hint, Notice, Tabs, useLoad } from "./kit";

const B_STATUS: Record<string, string> = { pending: "بانتظار الاعتماد", approved: "معتمدة", cancelled: "ملغاة", draft: "مسودة" };

const Batches: React.FC<{ org: string; kind: "leave" | "advance" }> = ({ org, kind }) => {
  const q = useLoad(() => openList(org, kind), [org, kind]);
  const [open, setOpen] = useState<string | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const unit = kind === "leave" ? "يوم" : "ريال";
  const val = (r: PreviewRow) => (kind === "leave" ? `${r.type ?? "—"} ${r.year ?? ""} · ${r.days ?? "—"} يوم` : `أصل ${r.amount ?? "—"} · متبقٍ ${r.remaining ?? "—"} · قسط ${r.installment_amount ?? "—"} · من ${r.start_month?.slice(0, 7) ?? "—"}`);
  const act = async (b: OpenBatch, a: "approve" | "cancel") => {
    if (a === "approve") { if (!(await ask.confirm(`اعتماد «${b.title}»؟`, `تُسجّل ${b.row_count} حركة افتتاحية لا تُعدّل بعد ذلك.`, "اعتماد"))) return; await run(() => openApprove(b.id, b.rev), "تم", q.reload); return; }
    const r = await ask.askText({ title: "سبب إلغاء الدفعة", label: "السبب", confirm: "إلغاء الدفعة" }); if (r) await run(() => openCancel(b.id, b.rev, r), "تم", q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <Block title={kind === "leave" ? "ترحيل أرصدة الإجازات" : "ترحيل السلف القائمة"} desc={kind === "leave" ? "رصيد افتتاحي لكل موظف ونوع وسنة، يُضاف حركة «افتتاحي» لا تُعدّل. التصحيح لاحقًا بتسوية مسببة." : "سلفة قائمة صُرفت في النظام السابق وتُستقطع أقساطها المتبقية في المسيرات."}>
        <Notice tone="info">رفع ملف Excel ومعاينته وحفظ الدفعة يتم من الويب؛ هنا تراجع الدفعات وتعتمدها أو تلغيها.</Notice>
      </Block>
      <Block title="الدفعات">
        <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد دفعات" onRetry={q.reload} render={(b) => (
          <StaffRow key={b.id} icon={Wallet} tone={b.matches ? "mint" : "danger"} title={b.title} chips={[{ label: B_STATUS[b.status] ?? b.status, tone: b.status === "approved" ? "mint" : "amber" }, { label: b.matches ? "يطابق المصدر" : "لا يطابق المصدر", tone: b.matches ? "mint" : "danger" }]}
            lines={[`${b.source_ref} · ${b.row_count} صف جديد${b.skipped ? ` + ${b.skipped} مسجّل سابقًا` : ""} من ${b.source_rows} · الإجمالي ${LTR(b.total)} / المصدر ${LTR(b.source_total)} ${unit}`, `أعدّها ${b.prepared_by}${b.approved_by ? ` · اعتمدها ${b.approved_by}` : ""}${b.cancel_reason ? ` · سبب الإلغاء: ${b.cancel_reason}` : ""}`,
              ...(open === b.id ? b.rows.map((r) => `${LTR(r.employee_no)} ${r.employee ?? ""} — ${val(r)}`) : [])]}>
            <StaffActions>
              <StaffBtn title={open === b.id ? "إخفاء الصفوف" : "الصفوف"} variant="ghost" onPress={() => setOpen(open === b.id ? null : b.id)} />
              {b.can.approve ? <StaffBtn title="اعتماد" disabled={busy} onPress={() => act(b, "approve")} /> : null}
              {b.can.cancel ? <StaffBtn title="إلغاء" variant="secondary" disabled={busy} onPress={() => act(b, "cancel")} /> : null}
            </StaffActions>
          </StaffRow>
        )} />
      </Block>
    </>
  );
};

const Body: React.FC<{ org: string }> = ({ org }) => {
  const [k, setK] = useState<"leave" | "advance">("leave");
  return (
    <>
      <Tabs items={[{ key: "leave", label: "أرصدة الإجازات" }, { key: "advance", label: "السلف القائمة" }]} value={k} onChange={setK} label="نوع الرصيد" />
      <Batches key={k} org={org} kind={k} />
      <Hint>إعادة رفع الملف نفسه لا تكرر شيئًا.</Hint>
    </>
  );
};

export const HrOpening: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<HrMe> title="ترحيل الأرصدة الافتتاحية" subtitle="معاينة ومطابقة واعتماد من شخص ثانٍ" onBack={onBack} load={hrMe} locked={(c) => !c.enabled} allowed={() => true}>
    {(_c, _r, org) => <Body org={org} />}
  </HrPage>
);
