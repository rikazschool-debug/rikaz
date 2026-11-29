import { useExport } from "../../../components/staff/useExport";
import React, { useState } from "react";
import { AlertTriangle, ClipboardList, FileText, Banknote, Wallet } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { SChips, SSearch, SSection } from "../../../components/student/SKit";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { DateField } from "../../../components/DateField";
import { custodyList, expenseList, myNeeds, needList, pcAck, pcTasks, requestList, type PcMe, type Row } from "../../../api/staff-finance";
import { C_STATUS, E_STATUS, N_STATUS, R_KIND, R_STATUS, day, n2, sar, statusTone } from "./shared";

export type Open = (kind: "custody" | "expense" | "request" | "need", id: string) => void;
export type NewRec = (kind: "custody" | "expense" | "request" | "need") => void;

const CSTAT = [{ key: "", label: "الكل" }, { key: "draft", label: "مسودة" }, { key: "submitted", label: "بانتظار الاعتماد" }, { key: "approved", label: "بانتظار الصرف" }, { key: "disbursed", label: "مفتوحة" }, { key: "settling", label: "قيد التسوية" }, { key: "rejected", label: "مرفوضة" }];
const ESTAT = [{ key: "", label: "الكل" }, { key: "draft", label: "مسودة" }, { key: "submitted", label: "للمراجعة" }, { key: "in_review", label: "قيد المراجعة" }, { key: "returned", label: "معاد" }, { key: "approved", label: "معتمد" }, { key: "rejected", label: "مرفوض" }];
const RSTAT = [{ key: "", label: "الكل" }, { key: "open", label: "المفتوحة" }, ...Object.entries(R_STATUS).map(([key, label]) => ({ key, label }))];
const NSTAT = [{ key: "", label: "الكل" }, ...Object.entries(N_STATUS).map(([key, label]) => ({ key, label }))];

export const Filters: React.FC<{ q: string; setQ: (v: string) => void; from: string; setFrom: (v: string) => void; to: string; setTo: (v: string) => void }> = ({ q, setQ, from, setFrom, to, setTo }) => (
  <>
    <SSearch value={q} onChange={setQ} placeholder="بحث بالمرجع أو الاسم" label="بحث" />
    <DateField label="من تاريخ" value={from} onChange={setFrom} max={to || undefined} />
    <DateField label="إلى تاريخ" value={to} onChange={setTo} min={from || undefined} />
  </>
);

export const CustodyList: React.FC<{ org: string; me: PcMe; canCreate: boolean; open: Open; add: NewRec; closed?: boolean }> = ({ org, me, canCreate, open, add, closed }) => {
  const [status, setStatus] = useState(closed ? "closed" : "");
  const [q, setQ] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [mine, setMine] = useState(false);
  const l = useLoad(() => custodyList({ org, status: status || null, q: q || null, mine, from: from || null, to: to || null, limit: 100 }), [org, status, q, mine, from, to]);
  const { exportTable, node: exportNode } = useExport();
  const settled = (c: Row) => String(c.closed_at ?? c.updated_at ?? "").slice(0, 10);
  return (
    <>
      {exportNode}
      {closed && l.data?.rows?.length ? <StaffActions><Button title="تصدير (Excel / PDF / CSV)" variant="secondary" onPress={() => void exportTable(`أرشيف العهد المسوّاة${from || to ? ` (${from || "…"} إلى ${to || "…"})` : ""}`, ["المرجع", "الفرع", "الغرض", "المستلم", "تاريخ التسوية", "المبلغ", "المصروف المعتمد"], (l.data!.rows as Row[]).map((c) => [c.ref, c.school ?? "—", c.purpose, c.holder, day(settled(c)), Number(c.amount), Number(c.bal?.spent ?? 0)]))} /></StaffActions> : null}
      {!closed ? <SChips items={CSTAT} value={status} onChange={setStatus} label="حالة العهدة" /> : null}
      <SChips items={[{ key: "all", label: "كل ما يخصني ضمن نطاقي" }, { key: "mine", label: "عهدي أنا" }]} value={mine ? "mine" : "all"} onChange={(v) => setMine(v === "mine")} label="النطاق" />
      <Filters q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      {canCreate && !closed ? <StaffActions><Button title={me.is_owner ? "إضافة عهدة" : "طلب عهدة جديدة"} onPress={() => add("custody")} /></StaffActions> : null}
      <StaffList loading={l.loading} error={l.error} rows={l.data?.rows} emptyTitle={closed ? "لا عهد مغلقة" : "لا عهد مطابقة"} onRetry={l.reload} render={(c: Row) => (
        <StaffRow key={c.id} icon={Wallet} tone={c.overdue ? "danger" : statusTone(c.status)} title={`${c.ref} · ${c.purpose}`} onPress={() => open("custody", c.id)}
          chips={[{ label: C_STATUS[c.status] ?? c.status, tone: statusTone(c.status) }, ...(c.overdue ? [{ label: "متأخرة التسوية", tone: "danger" as const }] : [])]}
          lines={[`المستلم: ${c.holder} · ${c.school}`, `المبلغ: ${sar(c.amount)}${c.settle_due ? ` · التسوية ${day(c.settle_due)}` : ""}`]} />
      )} />
    </>
  );
};

export const ExpenseList: React.FC<{ org: string; canCreate: boolean; open: Open; add: NewRec; categories: PcMe["categories"]; canExport?: boolean }> = ({ org, canCreate, open, add, canExport }) => {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const l = useLoad(() => expenseList({ org, status: status || null, q: q || null, from: from || null, to: to || null, limit: 100 }), [org, status, q, from, to]);
  const { exportTable, node: exportNode } = useExport();
  const { run, node: runNode } = useRunner();
  const exp = () => run(async () => {
    const d = await expenseList({ org, status: status || null, q: q || null, from: from || null, to: to || null, limit: 5000 });
    await exportTable(`سجل المصروفات والفواتير${status ? ` — ${E_STATUS[status] ?? status}` : ""}${q ? ` — بحث: ${q}` : ""}${from || to ? ` (${from || "…"} إلى ${to || "…"})` : ""}`,
      ["المرجع", "تاريخ الشراء", "العهدة", "المسجِّل", "المورد", "رقم الفاتورة", "البيان", "التصنيف", "الحالة", "قبل الضريبة", "الضريبة", "الإجمالي"],
      [...(d.rows as Row[]).map((e) => [e.ref, day(e.purchase_date), e.custody_ref ?? "من مال الموظف", e.creator, e.supplier, e.invoice_no ?? "", e.description, e.category ?? "", E_STATUS[e.status] ?? e.status, Number(e.net), Number(e.vat), Number(e.total)]), ["", "", "", "", "", "", `الإجمالي: ${sar(d.sums?.total)} (قبل الضريبة ${sar(d.sums?.net)} + ضريبة ${sar(d.sums?.vat)})`, "", "", "", "", ""]]);
  }, "");
  return (
    <>
      {exportNode}{runNode}
      {canExport && l.data?.rows?.length ? <StaffActions><Button title="تصدير (Excel / PDF / CSV)" variant="secondary" onPress={() => void exp()} /></StaffActions> : null}
      <SChips items={ESTAT} value={status} onChange={setStatus} label="حالة الفاتورة" />
      <Filters q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      {canCreate ? <StaffActions><Button title="تسجيل فاتورة" onPress={() => add("expense")} /></StaffActions> : null}
      {l.data?.sums ? <AppText color="#475569" style={{ fontSize: 12.5 }}>إجمالي المطابق: {sar(l.data.sums.total ?? l.data.sums.sum ?? 0)}</AppText> : null}
      <StaffList loading={l.loading} error={l.error} rows={l.data?.rows} emptyTitle="لا فواتير مطابقة" onRetry={l.reload} render={(e: Row) => (
        <StaffRow key={e.id} icon={FileText} tone={statusTone(e.status)} title={`${e.ref} · ${e.description}`} onPress={() => open("expense", e.id)}
          chips={[{ label: E_STATUS[e.status] ?? e.status, tone: statusTone(e.status) }, ...(e.dup_ref ? [{ label: "مكرر محتمل", tone: "danger" as const }] : [])]}
          lines={[`${e.supplier ?? ""}${e.invoice_no ? ` · ${e.invoice_no}` : ""}`, `الإجمالي: ${sar(e.total)} · ${day(e.purchase_date)}`]} />
      )} />
    </>
  );
};

export const RequestList: React.FC<{ org: string; canCreate: boolean; open: Open; add: NewRec }> = ({ org, canCreate, open, add }) => {
  const [kind, setKind] = useState(""); const [status, setStatus] = useState("");
  const [q, setQ] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const l = useLoad(() => requestList({ org, kind: kind || null, status: status || null, q: q || null, from: from || null, to: to || null, limit: 100 }), [org, kind, status, q, from, to]);
  return (
    <>
      <SChips items={[{ key: "", label: "كل الأنواع" }, ...Object.entries(R_KIND).map(([key, label]) => ({ key, label }))]} value={kind} onChange={setKind} label="نوع الطلب" />
      <SChips items={RSTAT} value={status} onChange={setStatus} label="حالة الطلب" />
      <Filters q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      {canCreate ? <StaffActions><Button title="طلب جديد" onPress={() => add("request")} /></StaffActions> : null}
      <StaffList loading={l.loading} error={l.error} rows={l.data?.rows} emptyTitle="لا طلبات مطابقة" onRetry={l.reload} render={(r: Row) => (
        <StaffRow key={r.id} icon={ClipboardList} tone={statusTone(r.status)} title={`${r.ref} · ${R_KIND[r.kind] ?? r.kind}`} onPress={() => open("request", r.id)}
          chips={[{ label: R_STATUS[r.status] ?? r.status, tone: statusTone(r.status) }]}
          lines={[r.purpose, `${r.creator ?? ""}${r.custody_ref ? ` · ${r.custody_ref}` : ""}${r.amount != null ? ` · ${sar(r.amount)}` : ""}`]} />
      )} />
    </>
  );
};

export const NeedList: React.FC<{ org: string; open: Open; add: NewRec }> = ({ org, open, add }) => {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const l = useLoad(() => needList(org, { status: status || null, q: q || null, from: from || null, to: to || null }), [org, status, q, from, to]);
  const { exportTable, node: exportNode } = useExport();
  return (
    <>
      {exportNode}
      {l.data?.rows?.length ? <StaffActions><Button title="تصدير (Excel / PDF / CSV)" variant="secondary" onPress={() => void exportTable(`طلبات الاحتياج${status ? ` — ${N_STATUS[status] ?? status}` : ""}${q ? ` — بحث: ${q}` : ""}${from || to ? ` (${from || "…"} إلى ${to || "…"})` : ""}`, ["المرجع", "الفرع", "الغرض", "التاريخ", "مقدّم الطلب", "المستلم", "المبلغ التقديري", "الحالة"], (l.data!.rows as Row[]).map((r) => [r.ref, r.school ?? "—", r.purpose, day(r.created_at), r.creator ?? "", r.assigned_name ?? "لم يُستلم", r.amount == null ? null : Number(r.amount), N_STATUS[r.status] ?? r.status]))} /></StaffActions> : null}
      <SChips items={NSTAT} value={status} onChange={setStatus} label="حالة الاحتياج" />
      <Filters q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      {l.data?.can_create !== false ? <StaffActions><Button title="احتياج جديد" onPress={() => add("need")} /></StaffActions> : null}
      <StaffList loading={l.loading} error={l.error} rows={l.data?.rows} emptyTitle="لا احتياجات مطابقة" onRetry={l.reload} render={(r: Row) => (
        <StaffRow key={r.id} icon={ClipboardList} tone={statusTone(r.status)} title={`${r.ref} · ${r.purpose}`} onPress={() => open("need", r.id)}
          chips={[{ label: N_STATUS[r.status] ?? r.status, tone: statusTone(r.status) }]}
          lines={[`${r.school ?? ""}${r.creator ? ` · ${r.creator}` : ""}`, r.total != null ? `التقدير: ${sar(r.total)}` : null]} />
      )} />
    </>
  );
};

/** المهام: ما ينتظر المستخدم الآن (pc_tasks). */
export const TasksBlock: React.FC<{ org: string; open: Open }> = ({ org, open }) => {
  const t = useLoad(() => pcTasks(org), [org]);
  const { busy, run, node } = useRunner();
  const d = t.data as Row | null;
  const groups: [string, string, "custody" | "expense" | "request"][] = d ? [
    ["عهد بانتظار اعتمادك", "custody_decide", "custody"], ["عهد معتمدة بانتظار الصرف", "custody_disburse", "custody"], ["مصروفات بانتظار المراجعة أو الاعتماد", "expense_decide", "expense"],
    ["عهد منقولة إليك بانتظار تسلّمك", "transfer_accept", "request"], ["طلبات بانتظار اعتمادك", "request_decide", "request"], ["تعزيزات معتمدة بانتظار الصرف", "topup_disburse", "request"],
    ["تسويات جاهزة للمطابقة والإغلاق", "settle_close", "custody"], ["اقترب أو فات موعد تسوية عهدك", "due_soon", "custody"],
  ] : [];
  const mine = useLoad(() => myNeeds(org), [org]);
  const total = d ? ["ack", ...groups.map((g) => g[1]), "refund_decide"].reduce((a, k) => a + (d[k]?.length ?? 0), 0) : 0;
  return (
    <>
      {node}
      <SSection title={`بانتظارك${total ? ` · ${n2(total)}` : ""}`} />
      {t.loading ? <AppText color="#6B7F79">جارٍ التحميل…</AppText> : t.error ? <Button title="إعادة المحاولة" onPress={t.reload} /> : null}
      {d && total === 0 ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا مهام بانتظارك. ستظهر هنا العهد والفواتير التي تحتاج قرارك أو استكمالك.</AppText> : null}
      {(d?.["ack"] as Row[] | undefined)?.map((a) => (
        <StaffRow key={a.move} icon={Banknote} tone="amber" title={`${a.ref} · بانتظار تأكيد استلامك`} lines={[`صُرف لك ${sar(a.amount)}`]} onPress={() => open("custody", a.custody_id)}>
          <StaffActions><Button title={`تأكيد استلام ${sar(a.amount)}`} disabled={busy} onPress={() => void run(() => pcAck(a.move), "تم تأكيد الاستلام", t.reload)} /></StaffActions>
        </StaffRow>
      ))}
      {groups.map(([title, key, kind]) => (d?.[key] as Row[] | undefined)?.length ? (
        <React.Fragment key={key}>
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>{title}</AppText>
          {(d![key] as Row[]).map((r) => (
            <StaffRow key={r.id} icon={AlertTriangle} tone="amber" title={`${r.ref ?? ""} ${r.purpose ?? r.description ?? ""}`.trim()} lines={[r.holder ?? r.creator, r.amount != null ? sar(r.amount) : r.total != null ? sar(r.total) : null]} onPress={() => open(kind, r.id)} />
          ))}
        </React.Fragment>
      ) : null)}
      {(d?.["refund_decide"] as Row[] | undefined)?.length ? (
        <>
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>استردادات بانتظار التأكيد</AppText>
          {(d!["refund_decide"] as Row[]).map((r) => <StaffRow key={r.id} icon={AlertTriangle} tone="amber" title={`${r.ref} · ${r.reason}`} lines={[`${r.by} · ${sar(r.amount)}`]} onPress={() => open("expense", r.expense_id)} />)}
        </>
      ) : null}
      {mine.data?.length ? (
        <>
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>احتياجات لدي للشراء</AppText>
          {mine.data.map((n: Row) => <StaffRow key={n.id} icon={ClipboardList} tone="blue" title={`${n.ref} · ${n.purpose}`} onPress={() => open("need", n.id)} lines={[n.school]} />)}
        </>
      ) : null}
    </>
  );
};
