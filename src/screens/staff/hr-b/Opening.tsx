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
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lazy";

const COLS = lz({
  leave: [["employee_no", "§w11.488"], ["type", "§w11.847"], ["year", "§w11.110"], ["days", "§w11.848"]],
  advance: [["employee_no", "§w11.488"], ["amount", "§w11.849"], ["remaining", "§w11.850"], ["installment_amount", "§w11.851"], ["start_month", "§w11.852"]],
} as const);
const num = (v: unknown) => (typeof v === "number" ? v : String(v ?? "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[,\s]/g, ""));
const B_STATUS: Record<string, string> = lz({ pending: "§w11.153", approved: "§w11.187", cancelled: "§w11.853", draft: "§w11.182" });

const Batches: React.FC<{ org: string; kind: "leave" | "advance" }> = ({ org, kind }) => {
  const q = useLoad(() => openList(org, kind), [org, kind]);
  const [open, setOpen] = useState<string | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const unit = kind === "leave" ? tr("w11.854") : tr("w11.855");
  const val = (r: PreviewRow) => (kind === "leave" ? tr("w11.856", { p0: r.type ?? "—", p1: r.year ?? "", p2: r.days ?? "—" }) : tr("w11.857", { p0: r.amount ?? "—", p1: r.remaining ?? "—", p2: r.installment_amount ?? "—", p3: r.start_month?.slice(0, 7) ?? "—" }));
  const act = async (b: OpenBatch, a: "approve" | "cancel") => {
    if (a === "approve") { if (!(await ask.confirm(tr("w11.858", { title: b.title }), tr("w11.859", { row_count: b.row_count }), tr("w11.169")))) return; await run(() => openApprove(b.id, b.rev), tr("w11.60"), q.reload); return; }
    const r = await ask.askText({ title: tr("w11.860"), label: tr("w11.397"), confirm: tr("w11.861") }); if (r) await run(() => openCancel(b.id, b.rev, r), tr("w11.60"), q.reload);
  };
  const cols = COLS[kind];
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [pv, setPv] = useState<OpenPreview | null>(null);
  const [meta, setMeta] = useState({ title: "", source_ref: "", source_rows: "", source_total: "" });
  const template = async () => {
    try { await shareXlsx(kind === "leave" ? tr("w11.862") : tr("w11.863"), [cols.map((c) => c[1]), kind === "leave" ? ["E-001", tr("w11.864"), new Date().getFullYear(), 21] : ["E-001", 6000, 4000, 1000, ""]]); } catch { await ask.info(tr("w11.865"), tr("w11.866")); }
  };
  const upload = async () => {
    let picked;
    try { picked = await pickSheet(); } catch (e) { await ask.info(tr("w11.437"), e instanceof Error ? e.message : undefined); return; }
    if (!picked) return;
    const a = picked.rows;
    const head = (a[0] ?? []).map((h) => String(h).trim());
    const idx = cols.map(([, l]) => head.findIndex((h) => h === l));
    if (idx.some((i) => i < 0)) { await ask.info(tr("w11.867"), tr("w11.868")); return; }
    const r = a.slice(1).filter((row) => row.some((c) => String(c).trim() !== "")).map((row, n) => Object.fromEntries([["i", n + 2], ...cols.map(([k], j) => [k, k === "employee_no" || k === "type" || k === "start_month" ? String(row[idx[j]!] ?? "").trim() : num(row[idx[j]!])])]));
    if (!r.length) { await ask.info(tr("w11.869")); return; }
    setRows(r); setPv(null); setMeta({ title: "", source_ref: picked.name, source_rows: String(r.length), source_total: "" });
    await run(async () => { setPv(await openPreview(org, kind, r)); }, tr("w11.870"));
  };
  const LBL = { ok: tr("w11.871"), dup: tr("w11.872"), error: tr("w11.873") } as const;
  return (
    <>
      {ask.node}{node}
      <Block title={kind === "leave" ? tr("w11.874") : tr("w11.875")} desc={kind === "leave" ? tr("w11.876") : tr("w11.877")}>
        <StaffActions>
          <StaffBtn title={tr("w11.878")} disabled={busy} onPress={() => void upload()} />
          <StaffBtn title={tr("w11.879")} variant="secondary" onPress={() => void template()} />
        </StaffActions>
        {pv ? (
          <>
            <Hint>{tr("w11.880", { p0: LTR(pv.input_rows), p1: LTR(pv.ok), p2: LTR(pv.duplicates), p3: LTR(pv.errors), p4: LTR(pv.total), unit })}</Hint>
            {Object.keys(pv.by_school).length ? <Hint>{tr("w11.881", { p0: Object.entries(pv.by_school).map(([s, v]) => tr("w11.882", { s, p1: LTR(v.rows), p2: LTR(v.total), unit })).join(" · ") })}</Hint> : null}
            {pv.rows.slice(0, 100).map((r) => (
              <StaffRow key={r.i} icon={Wallet} tone={r.status === "error" ? "danger" : r.status === "dup" ? "muted" : "mint"} title={tr("w11.883", { p0: LTR(r.i), p1: LTR(r.employee_no), p2: r.employee ?? "" })}
                chips={[{ label: LBL[r.status], tone: r.status === "error" ? "danger" : r.status === "dup" ? "muted" : "mint" }]} lines={[val(r), ...r.errors]} />
            ))}
            {pv.rows.length > 100 ? <Hint>{tr("w11.884", { p0: LTR(pv.rows.length) })}</Hint> : null}
            {pv.errors > 0 ? <Notice tone="error">{tr("w11.885")}</Notice>
              : pv.ok === 0 ? <Notice tone="info">{tr("w11.886")}</Notice> : (
                <>
                  <TextField label={tr("w11.887")} value={meta.title} onChangeText={(v) => setMeta({ ...meta, title: v })} />
                  <TextField label={tr("w11.888")} value={meta.source_ref} onChangeText={(v) => setMeta({ ...meta, source_ref: v })} />
                  <TextField label={tr("w11.889")} value={meta.source_rows} onChangeText={(v) => setMeta({ ...meta, source_rows: v })} keyboardType="numeric" ltr />
                  <TextField label={tr("w11.890", { unit })} placeholder={tr("w11.891")} value={meta.source_total} onChangeText={(v) => setMeta({ ...meta, source_total: v })} keyboardType="numeric" ltr />
                  <Hint>{tr("w11.892")}</Hint>
                  <StaffBtn title={tr("w11.893")} disabled={busy || meta.title.trim().length < 3 || !meta.source_total} onPress={() => void run(async () => { await openSave(org, kind, { title: meta.title, source_ref: meta.source_ref, source_rows: Number(meta.source_rows), source_total: Number(num(meta.source_total)), rows }); setRows(null); setPv(null); }, tr("w11.894"), q.reload)} />
                </>
              )}
          </>
        ) : null}
      </Block>
      <Block title={tr("w11.895")}>
        <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.896")} onRetry={q.reload} render={(b) => (
          <StaffRow key={b.id} icon={Wallet} tone={b.matches ? "mint" : "danger"} title={b.title} chips={[{ label: B_STATUS[b.status] ?? b.status, tone: b.status === "approved" ? "mint" : "amber" }, { label: b.matches ? tr("w11.897") : tr("w11.898"), tone: b.matches ? "mint" : "danger" }]}
            lines={[tr("w11.899", { source_ref: b.source_ref, row_count: b.row_count, p2: b.skipped ? tr("w11.900", { skipped: b.skipped }) : "", source_rows: b.source_rows, p4: LTR(b.total), p5: LTR(b.source_total), unit }), tr("w11.901", { prepared_by: b.prepared_by, p1: b.approved_by ? tr("w11.902", { approved_by: b.approved_by }) : "", p2: b.cancel_reason ? tr("w11.903", { cancel_reason: b.cancel_reason }) : "" }),
              ...(open === b.id ? b.rows.map((r) => `${LTR(r.employee_no)} ${r.employee ?? ""} — ${val(r)}`) : [])]}>
            <StaffActions>
              <StaffBtn title={open === b.id ? tr("w11.904") : tr("w11.107")} variant="ghost" onPress={() => setOpen(open === b.id ? null : b.id)} />
              {b.can.approve ? <StaffBtn title={tr("w11.169")} disabled={busy} onPress={() => act(b, "approve")} /> : null}
              {b.can.cancel ? <StaffBtn title={tr("w11.18")} variant="secondary" disabled={busy} onPress={() => act(b, "cancel")} /> : null}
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
      <Tabs items={[{ key: "leave", label: tr("w11.905") }, { key: "advance", label: tr("w11.906") }]} value={k} onChange={setK} label={tr("w11.907")} />
      <Batches key={k} org={org} kind={k} />
      <Hint>{tr("w11.908")}</Hint>
    </>
  );
};

export const HrOpening: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<HrMe> title={tr("w11.909")} subtitle={tr("w11.910")} onBack={onBack} load={hrMe} locked={(c) => !c.enabled} allowed={() => true}>
    {(_c, _r, org) => <Body org={org} />}
  </HrPage>
);
