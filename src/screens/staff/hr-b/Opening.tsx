// ترحيل الأرصدة الافتتاحية: دفعات أرصدة الإجازات والسلف القائمة (عرض، اعتماد من شخص ثانٍ، إلغاء).
// مصدر الويب: routes/_authenticated/app/hr_.opening.tsx + components/hr/p10.tsx (OpeningBalances).
// الصلاحيات: لا مفتاح في الواجهة؛ الخادم يقرر can.approve / can.cancel لكل دفعة (فصل المهام: من أعدّ الدفعة لا يعتمدها).
// الرفع: منتقي ملفات + قراءة xlsx/csv محليًا (fflate) ثم hr_open_preview و hr_open_save بنفس عقد الويب. القالب يُشارك كملف xlsx.
import React, { useState } from "react";
import { Wallet } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { pickSheet } from "./xlsxRead";
import { shareXlsx } from "../../../lib/exportFile";
import { LTR, hrMe, openApprove, openPreview, openSave, type OpenPreview, openCancel, openList, type HrMe, type OpenBatch, type PreviewRow } from "../../../api/staff-hr-b";
import { Block, HrPage, Hint, Notice, Tabs, TextField, useLoad } from "./kit";

const COLS = {
  leave: [["employee_no", "الرقم الوظيفي"], ["type", "نوع الإجازة"], ["year", "السنة"], ["days", "الرصيد الافتتاحي (أيام)"]],
  advance: [["employee_no", "الرقم الوظيفي"], ["amount", "مبلغ السلفة الأصلي"], ["remaining", "المتبقي"], ["installment_amount", "قيمة القسط"], ["start_month", "شهر بداية الاستقطاع (YYYY-MM)"]],
} as const;
const num = (v: unknown) => (typeof v === "number" ? v : String(v ?? "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[,\s]/g, ""));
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
  const cols = COLS[kind];
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [pv, setPv] = useState<OpenPreview | null>(null);
  const [meta, setMeta] = useState({ title: "", source_ref: "", source_rows: "", source_total: "" });
  const template = async () => {
    try { await shareXlsx(kind === "leave" ? "قالب-أرصدة-الإجازات" : "قالب-أرصدة-السلف", [cols.map((c) => c[1]), kind === "leave" ? ["E-001", "سنوية", new Date().getFullYear(), 21] : ["E-001", 6000, 4000, 1000, ""]]); } catch { await ask.info("تعذّر تجهيز القالب", "حاول مرة أخرى."); }
  };
  const upload = async () => {
    let picked;
    try { picked = await pickSheet(); } catch (e) { await ask.info("تعذّر قراءة الملف", e instanceof Error ? e.message : undefined); return; }
    if (!picked) return;
    const a = picked.rows;
    const head = (a[0] ?? []).map((h) => String(h).trim());
    const idx = cols.map(([, l]) => head.findIndex((h) => h === l));
    if (idx.some((i) => i < 0)) { await ask.info("أعمدة الملف لا تطابق القالب", "نزّل القالب واستخدمه."); return; }
    const r = a.slice(1).filter((row) => row.some((c) => String(c).trim() !== "")).map((row, n) => Object.fromEntries([["i", n + 2], ...cols.map(([k], j) => [k, k === "employee_no" || k === "type" || k === "start_month" ? String(row[idx[j]!] ?? "").trim() : num(row[idx[j]!])])]));
    if (!r.length) { await ask.info("الملف بلا صفوف"); return; }
    setRows(r); setPv(null); setMeta({ title: "", source_ref: picked.name, source_rows: String(r.length), source_total: "" });
    await run(async () => { setPv(await openPreview(org, kind, r)); }, "تمت المعاينة");
  };
  const LBL = { ok: "جديد", dup: "مسجّل سابقًا — يُتجاوز", error: "خطأ" } as const;
  return (
    <>
      {ask.node}{node}
      <Block title={kind === "leave" ? "ترحيل أرصدة الإجازات" : "ترحيل السلف القائمة"} desc={kind === "leave" ? "رصيد افتتاحي لكل موظف ونوع وسنة، يُضاف حركة «افتتاحي» لا تُعدّل. التصحيح لاحقًا بتسوية مسببة." : "سلفة قائمة صُرفت في النظام السابق وتُستقطع أقساطها المتبقية في المسيرات."}>
        <StaffActions>
          <StaffBtn title="رفع ملف" disabled={busy} onPress={() => void upload()} />
          <StaffBtn title="القالب" variant="secondary" onPress={() => void template()} />
        </StaffActions>
        {pv ? (
          <>
            <Hint>{`صفوف الملف ${LTR(pv.input_rows)} · جديد ${LTR(pv.ok)} · مسجّل سابقًا ${LTR(pv.duplicates)} · أخطاء ${LTR(pv.errors)} · الإجمالي الجديد ${LTR(pv.total)} ${unit}`}</Hint>
            {Object.keys(pv.by_school).length ? <Hint>{`حسب المدرسة: ${Object.entries(pv.by_school).map(([s, v]) => `${s}: ${LTR(v.rows)} صف / ${LTR(v.total)} ${unit}`).join(" · ")}`}</Hint> : null}
            {pv.rows.slice(0, 100).map((r) => (
              <StaffRow key={r.i} icon={Wallet} tone={r.status === "error" ? "danger" : r.status === "dup" ? "muted" : "mint"} title={`الصف ${LTR(r.i)} · ${LTR(r.employee_no)} ${r.employee ?? ""}`}
                chips={[{ label: LBL[r.status], tone: r.status === "error" ? "danger" : r.status === "dup" ? "muted" : "mint" }]} lines={[val(r), ...r.errors]} />
            ))}
            {pv.rows.length > 100 ? <Hint>{`يُعرض أول 100 صف من ${LTR(pv.rows.length)}.`}</Hint> : null}
            {pv.errors > 0 ? <Notice tone="error">صحّح الأخطاء في الملف ثم ارفعه مرة أخرى؛ لا تُحفظ دفعة فيها أخطاء.</Notice>
              : pv.ok === 0 ? <Notice tone="info">كل الصفوف مسجّلة سابقًا؛ لا جديد للحفظ.</Notice> : (
                <>
                  <TextField label="اسم الدفعة" value={meta.title} onChangeText={(v) => setMeta({ ...meta, title: v })} />
                  <TextField label="مرجع المصدر" value={meta.source_ref} onChangeText={(v) => setMeta({ ...meta, source_ref: v })} />
                  <TextField label="عدد صفوف المصدر" value={meta.source_rows} onChangeText={(v) => setMeta({ ...meta, source_rows: v })} keyboardType="numeric" ltr />
                  <TextField label={`إجمالي المصدر (${unit})`} placeholder="من النظام السابق" value={meta.source_total} onChangeText={(v) => setMeta({ ...meta, source_total: v })} keyboardType="numeric" ltr />
                  <Hint>اكتب إجمالي المصدر كما في النظام السابق (لا تنسخه من هنا). لا يُعتمد إلا إذا طابق الإجمالي المحسوب، ويعتمده شخص غير من أعدّه.</Hint>
                  <StaffBtn title="حفظ الدفعة للاعتماد" disabled={busy || meta.title.trim().length < 3 || !meta.source_total} onPress={() => void run(async () => { await openSave(org, kind, { title: meta.title, source_ref: meta.source_ref, source_rows: Number(meta.source_rows), source_total: Number(num(meta.source_total)), rows }); setRows(null); setPv(null); }, "حُفظت الدفعة؛ يعتمدها شخص آخر", q.reload)} />
                </>
              )}
          </>
        ) : null}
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
