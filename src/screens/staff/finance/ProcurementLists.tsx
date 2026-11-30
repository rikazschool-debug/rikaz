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

import { translate as tx } from "../../../i18n/core";
import { useTheme } from "../../../theme/ThemeProvider";
export type Open = (kind: "custody" | "expense" | "request" | "need", id: string) => void;
export type NewRec = (kind: "custody" | "expense" | "request" | "need") => void;

const CSTAT = [{ key: "", get label() { return tx("fin.357"); } }, { key: "draft", get label() { return tx("fin.358"); } }, { key: "submitted", get label() { return tx("fin.359"); } }, { key: "approved", get label() { return tx("fin.360"); } }, { key: "disbursed", get label() { return tx("fin.361"); } }, { key: "settling", get label() { return tx("fin.362"); } }, { key: "rejected", get label() { return tx("fin.363"); } }];
const ESTAT = [{ key: "", get label() { return tx("fin.357"); } }, { key: "draft", get label() { return tx("fin.358"); } }, { key: "submitted", get label() { return tx("fin.364"); } }, { key: "in_review", get label() { return tx("fin.365"); } }, { key: "returned", get label() { return tx("fin.366"); } }, { key: "approved", get label() { return tx("fin.367"); } }, { key: "rejected", get label() { return tx("fin.159"); } }];
const RSTAT = () => [{ key: "", get label() { return tx("fin.357"); } }, { key: "open", get label() { return tx("fin.368"); } }, ...Object.entries(R_STATUS).map(([key, label]) => ({ key, label }))];
const NSTAT = () => [{ key: "", get label() { return tx("fin.357"); } }, ...Object.entries(N_STATUS).map(([key, label]) => ({ key, label }))];

export const Filters: React.FC<{ q: string; setQ: (v: string) => void; from: string; setFrom: (v: string) => void; to: string; setTo: (v: string) => void }> = ({ q, setQ, from, setFrom, to, setTo }) => (
  <>
    <SSearch value={q} onChange={setQ} placeholder={tx("fin.369")} label={tx("fin.370")} />
    <DateField label={tx("fin.371")} value={from} onChange={setFrom} max={to || undefined} />
    <DateField label={tx("fin.372")} value={to} onChange={setTo} min={from || undefined} />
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
      {closed && l.data?.rows?.length ? <StaffActions><Button title={tx("fin.373")} variant="secondary" onPress={() => void exportTable(tx("fin.375", { n: from || to ? tx("fin.374", { n: from || "…", n2: to || "…" }) : "" }), [tx("fin.376"), tx("fin.13"), tx("fin.301"), tx("fin.85"), tx("fin.377"), tx("fin.26"), tx("fin.378")], (l.data!.rows as Row[]).map((c) => [c.ref, c.school ?? "—", c.purpose, c.holder, day(settled(c)), Number(c.amount), Number(c.bal?.spent ?? 0)]))} /></StaffActions> : null}
      {!closed ? <SChips items={CSTAT} value={status} onChange={setStatus} label={tx("fin.379")} /> : null}
      <SChips items={[{ key: "all", label: tx("fin.380") }, { key: "mine", label: tx("fin.381") }]} value={mine ? "mine" : "all"} onChange={(v) => setMine(v === "mine")} label={tx("fin.382")} />
      <Filters q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      {canCreate && !closed ? <StaffActions><Button title={me.is_owner ? tx("fin.295") : tx("fin.296")} onPress={() => add("custody")} /></StaffActions> : null}
      <StaffList loading={l.loading} error={l.error} rows={l.data?.rows} emptyTitle={closed ? tx("fin.383") : tx("fin.384")} onRetry={l.reload} render={(c: Row) => (
        <StaffRow key={c.id} icon={Wallet} tone={c.overdue ? "danger" : statusTone(c.status)} title={`${c.ref} · ${c.purpose}`} onPress={() => open("custody", c.id)}
          chips={[{ label: C_STATUS[c.status] ?? c.status, tone: statusTone(c.status) }, ...(c.overdue ? [{ label: tx("fin.73"), tone: "danger" as const }] : [])]}
          lines={[tx("fin.385", { holder: c.holder, school: c.school }), tx("fin.387", { amount: sar(c.amount), n: c.settle_due ? tx("fin.386", { settle_due: day(c.settle_due) }) : "" })]} />
      )} />
    </>
  );
};

export const ExpenseList: React.FC<{ org: string; canCreate: boolean; open: Open; add: NewRec; categories: PcMe["categories"]; canExport?: boolean }> = ({ org, canCreate, open, add, canExport }) => { const thm = useTheme();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const l = useLoad(() => expenseList({ org, status: status || null, q: q || null, from: from || null, to: to || null, limit: 100 }), [org, status, q, from, to]);
  const { exportTable, node: exportNode } = useExport();
  const { run, node: runNode } = useRunner();
  const exp = () => run(async () => {
    const d = await expenseList({ org, status: status || null, q: q || null, from: from || null, to: to || null, limit: 5000 });
    await exportTable(tx("fin.389", { n: status ? ` — ${E_STATUS[status] ?? status}` : "", n2: q ? tx("fin.388", { q }) : "", n3: from || to ? tx("fin.374", { n: from || "…", n2: to || "…" }) : "" }),
      [tx("fin.376"), tx("fin.138"), tx("fin.14"), tx("fin.390"), tx("fin.21"), tx("fin.22"), tx("fin.23"), tx("fin.24"), tx("fin.391"), tx("fin.154"), tx("fin.155"), tx("fin.392")],
      [...(d.rows as Row[]).map((e) => [e.ref, day(e.purchase_date), e.custody_ref ?? tx("fin.10"), e.creator, e.supplier, e.invoice_no ?? "", e.description, e.category ?? "", E_STATUS[e.status] ?? e.status, Number(e.net), Number(e.vat), Number(e.total)]), ["", "", "", "", "", "", tx("fin.393", { total: sar(d.sums?.total), net: sar(d.sums?.net), vat: sar(d.sums?.vat) }), "", "", "", "", ""]]);
  }, "");
  return (
    <>
      {exportNode}{runNode}
      {canExport && l.data?.rows?.length ? <StaffActions><Button title={tx("fin.373")} variant="secondary" onPress={() => void exp()} /></StaffActions> : null}
      <SChips items={ESTAT} value={status} onChange={setStatus} label={tx("fin.394")} />
      <Filters q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      {canCreate ? <StaffActions><Button title={tx("fin.311")} onPress={() => add("expense")} /></StaffActions> : null}
      {l.data?.sums ? <AppText color={thm.s.text2} style={{ fontSize: 12.5 }}>{tx("fin.353", { n: sar(l.data.sums.total ?? l.data.sums.sum ?? 0) })}</AppText> : null}
      <StaffList loading={l.loading} error={l.error} rows={l.data?.rows} emptyTitle={tx("fin.395")} onRetry={l.reload} render={(e: Row) => (
        <StaffRow key={e.id} icon={FileText} tone={statusTone(e.status)} title={`${e.ref} · ${e.description}`} onPress={() => open("expense", e.id)}
          chips={[{ label: E_STATUS[e.status] ?? e.status, tone: statusTone(e.status) }, ...(e.dup_ref ? [{ label: tx("fin.396"), tone: "danger" as const }] : [])]}
          lines={[`${e.supplier ?? ""}${e.invoice_no ? ` · ${e.invoice_no}` : ""}`, tx("fin.397", { total: sar(e.total), purchase_date: day(e.purchase_date) })]} />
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
      <SChips items={[{ key: "", label: tx("fin.398") }, ...Object.entries(R_KIND).map(([key, label]) => ({ key, label }))]} value={kind} onChange={setKind} label={tx("fin.333")} />
      <SChips items={RSTAT()} value={status} onChange={setStatus} label={tx("fin.399")} />
      <Filters q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      {canCreate ? <StaffActions><Button title={tx("fin.332")} onPress={() => add("request")} /></StaffActions> : null}
      <StaffList loading={l.loading} error={l.error} rows={l.data?.rows} emptyTitle={tx("fin.400")} onRetry={l.reload} render={(r: Row) => (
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
      {l.data?.rows?.length ? <StaffActions><Button title={tx("fin.373")} variant="secondary" onPress={() => void exportTable(tx("fin.401", { n: status ? ` — ${N_STATUS[status] ?? status}` : "", n2: q ? tx("fin.388", { q }) : "", n3: from || to ? tx("fin.374", { n: from || "…", n2: to || "…" }) : "" }), [tx("fin.376"), tx("fin.13"), tx("fin.301"), tx("fin.20"), tx("fin.87"), tx("fin.85"), tx("fin.402"), tx("fin.391")], (l.data!.rows as Row[]).map((r) => [r.ref, r.school ?? "—", r.purpose, day(r.created_at), r.creator ?? "", r.assigned_name ?? tx("fin.403"), r.amount == null ? null : Number(r.amount), N_STATUS[r.status] ?? r.status]))} /></StaffActions> : null}
      <SChips items={NSTAT()} value={status} onChange={setStatus} label={tx("fin.404")} />
      <Filters q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      {l.data?.can_create !== false ? <StaffActions><Button title={tx("fin.405")} onPress={() => add("need")} /></StaffActions> : null}
      <StaffList loading={l.loading} error={l.error} rows={l.data?.rows} emptyTitle={tx("fin.406")} onRetry={l.reload} render={(r: Row) => (
        <StaffRow key={r.id} icon={ClipboardList} tone={statusTone(r.status)} title={`${r.ref} · ${r.purpose}`} onPress={() => open("need", r.id)}
          chips={[{ label: N_STATUS[r.status] ?? r.status, tone: statusTone(r.status) }]}
          lines={[`${r.school ?? ""}${r.creator ? ` · ${r.creator}` : ""}`, r.total != null ? tx("fin.407", { total: sar(r.total) }) : null]} />
      )} />
    </>
  );
};/** المهام: ما ينتظر المستخدم الآن (pc_tasks). */

/** المهام: ما ينتظر المستخدم الآن (pc_tasks). */
export const TasksBlock: React.FC<{ org: string; open: Open }> = ({ org, open }) => { const thm = useTheme();
  const t = useLoad(() => pcTasks(org), [org]);
  const { busy, run, node } = useRunner();
  const d = t.data as Row | null;
  const groups: [string, string, "custody" | "expense" | "request"][] = d ? [
    [tx("fin.408"), "custody_decide", "custody"], [tx("fin.409"), "custody_disburse", "custody"], [tx("fin.410"), "expense_decide", "expense"],
    [tx("fin.411"), "transfer_accept", "request"], [tx("fin.412"), "request_decide", "request"], [tx("fin.413"), "topup_disburse", "request"],
    [tx("fin.414"), "settle_close", "custody"], [tx("fin.415"), "due_soon", "custody"],
  ] : [];
  const mine = useLoad(() => myNeeds(org), [org]);
  const total = d ? ["ack", ...groups.map((g) => g[1]), "refund_decide"].reduce((a, k) => a + (d[k]?.length ?? 0), 0) : 0;
  return (
    <>
      {node}
      <SSection title={tx("fin.416", { n: total ? ` · ${n2(total)}` : "" })} />
      {t.loading ? <AppText color={thm.x.subtitle}>{tx("fin.64")}</AppText> : t.error ? <Button title={tx("fin.417")} onPress={t.reload} /> : null}
      {d && total === 0 ? <AppText color={thm.x.subtitle} style={{ fontSize: 13 }}>{tx("fin.354")}</AppText> : null}
      {(d?.["ack"] as Row[] | undefined)?.map((a) => (
        <StaffRow key={a.move} icon={Banknote} tone="amber" title={tx("fin.418", { ref: a.ref })} lines={[tx("fin.419", { amount: sar(a.amount) })]} onPress={() => open("custody", a.custody_id)}>
          <StaffActions><Button title={tx("fin.91", { amount: sar(a.amount) })} disabled={busy} onPress={() => void run(() => pcAck(a.move), tx("fin.92"), t.reload)} /></StaffActions>
        </StaffRow>
      ))}
      {groups.map(([title, key, kind]) => (d?.[key] as Row[] | undefined)?.length ? (
        <React.Fragment key={key}>
          <AppText weight="bold" color={thm.x.title} style={{ fontSize: 13 }}>{title}</AppText>
          {(d![key] as Row[]).map((r) => (
            <StaffRow key={r.id} icon={AlertTriangle} tone="amber" title={`${r.ref ?? ""} ${r.purpose ?? r.description ?? ""}`.trim()} lines={[r.holder ?? r.creator, r.amount != null ? sar(r.amount) : r.total != null ? sar(r.total) : null]} onPress={() => open(kind, r.id)} />
          ))}
        </React.Fragment>
      ) : null)}
      {(d?.["refund_decide"] as Row[] | undefined)?.length ? (
        <>
          <AppText weight="bold" color={thm.x.title} style={{ fontSize: 13 }}>{tx("fin.355")}</AppText>
          {(d!["refund_decide"] as Row[]).map((r) => <StaffRow key={r.id} icon={AlertTriangle} tone="amber" title={`${r.ref} · ${r.reason}`} lines={[`${r.by} · ${sar(r.amount)}`]} onPress={() => open("expense", r.expense_id)} />)}
        </>
      ) : null}
      {mine.data?.length ? (
        <>
          <AppText weight="bold" color={thm.x.title} style={{ fontSize: 13 }}>{tx("fin.356")}</AppText>
          {mine.data.map((n: Row) => <StaffRow key={n.id} icon={ClipboardList} tone="blue" title={`${n.ref} · ${n.purpose}`} onPress={() => open("need", n.id)} lines={[n.school]} />)}
        </>
      ) : null}
    </>
  );
};
