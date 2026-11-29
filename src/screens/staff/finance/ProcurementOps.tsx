import React, { useState } from "react";
import { AppText, TextField } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { FileText, Wallet } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { carryCustody, custodyCaps, expenseAction, expenseList, expenseReviewEdit, newKey, type PcMe, type Row } from "../../../api/staff-finance";
import { E_STATUS, R_KIND, R_STATUS, day, n2, num, sar, statusTone } from "./shared";
import { Callout, Facts } from "./ui";
import { useExport } from "../../../components/staff/useExport";

/** إجراءات العهدة: طلبات مرتبطة، ترحيل المتبقي، مطابقة التسوية وطلبات العهدة. الخادم يعيد كل فحص (pc_custody_caps). */
export const CustodyOps: React.FC<{ c: Row; me: PcMe; newRequest: (kind: string, custody: string) => void; openRequest: (id: string) => void; reload: () => void }> = ({ c, me, newRequest, openRequest, reload }) => {
  const q = useLoad(() => custodyCaps(c.id), [c.id, c.rev]);
  const [carry, setCarry] = useState(false);
  const [amount, setAmount] = useState(""); const [target, setTarget] = useState(""); const [reason, setReason] = useState(""); const [key] = useState(newKey);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const k = q.data as Row | null;
  if (!k) return null;
  const done = () => { setCarry(false); setAmount(""); setTarget(""); setReason(""); q.reload(); reload(); };
  const reqs = (k["requests"] ?? []) as Row[];
  const actions: [string, string, boolean][] = [["طلب تعزيز", "topup", !!k["topup"]], ["طلب شراء مسبق", "purchase", !!k["purchase"]], ["تسوية ومراجعة العهدة", "settlement", !!k["settle"]], ["معالجة عجز/زيادة", "adjust", !!k["adjust"]], ["نقل لشخص آخر", "transfer", !!k["transfer"]]];
  const shown = actions.filter((a) => a[2]);
  const st = k["settlement"] as Row | null;
  const transferDone = reqs.find((x) => x["kind"] === "transfer" && x["status"] === "done");
  return (
    <>
      {ask.node}
      {shown.length || k["carry"] ? (
        <>
          <SSection title="إجراءات العهدة" />
          <StaffActions>
            {shown.map(([t, kind]) => <Button key={kind} title={t} variant="secondary" onPress={() => newRequest(kind, c.id)} />)}
            {k["carry"] ? <Button title="عهدة جديدة يُضاف إليها المتبقي" variant="secondary" onPress={() => setCarry(!carry)} /> : null}
          </StaffActions>
        </>
      ) : null}
      {carry ? (
        <>
          <SSection title="ترحيل إلى عهدة أخرى للمستلم نفسه (حركتان متقابلتان)" />
          {!((k["carry_targets"] ?? []) as Row[]).length ? <Callout>لا توجد عهدة معتمدة أو مفتوحة أخرى لـ {c.holder}. اطلب له عهدة جديدة أولًا.</Callout> : (
            <>
              <SelectField label="العهدة الجديدة" value={target} onChange={setTarget} options={[{ value: "", label: "— اختر —" }, ...((k["carry_targets"] ?? []) as Row[]).map((t) => ({ value: String(t["id"]), label: `${t["ref"]} · ${t["purpose"]}` }))]} />
              <TextField label={`المبلغ (حتى ${sar(c.bal.available)})`} value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad" ltr />
              <TextField label="السبب" value={reason} onChangeText={setReason} />
              {node}
              <StaffActions>
                <Button title="اعتماد الترحيل" disabled={busy || !target || !Number(amount) || reason.trim().length < 3} onPress={async () => { if (await ask.confirm("ترحيل المتبقي", `ترحيل ${sar(amount)}؟`, "اعتماد الترحيل")) await run(() => carryCustody(c.id, target, Number(amount), reason, key), "تم الترحيل", done); }} />
                <Button title="إلغاء" variant="ghost" onPress={() => setCarry(false)} />
              </StaffActions>
            </>
          )}
        </>
      ) : null}
      {c.status === "closed" && transferDone ? (
        <>
          <Callout>أُغلقت بالنقل لشخص آخر: نُقل الرصيد كاملًا بحركتين متقابلتين إلى عهدة جديدة للمستلم، فلا تحتاج هذه العهدة طلب تسوية. المصروفات المعتمدة قبل النقل تبقى مسجلة عليها.</Callout>
          <StaffActions><Button title={`عرض طلب النقل ${transferDone["ref"]}`} variant="secondary" onPress={() => openRequest(String(transferDone["id"]))} /></StaffActions>
          {c.closed_at ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>أُغلقت {day(c.closed_at)} — {String(k["closed_by"] ?? "")}</AppText> : null}
        </>
      ) : null}
      {st && (c.status === "settling" || (c.status === "closed" && !transferDone)) ? (
        <>
          <SSection title={c.status === "closed" ? "التسوية (مغلقة)" : "مطابقة التسوية"} />
          <Facts items={[["المصروفات المعتمدة", n2(st["expenses"]["approved"])], ["قبل الضريبة", sar(st["expenses"]["net"])], ["الضريبة", sar(st["expenses"]["vat"])], ["الإجمالي", sar(st["expenses"]["total"])], ["المعاد", sar(st["bal"]["returned"])], ["المرحّل", sar(st["bal"]["carried"])]]} />
          {((st["items"] ?? []) as Row[]).map((x) => <AppText key={String(x["key"])} color={x["ok"] ? "#0F5145" : "#E11D48"} style={{ fontSize: 13, lineHeight: 21 }}>{`${x["ok"] ? "✓" : "✗"} ${x["label"]}${!x["ok"] && x["value"] != null ? ` (${x["key"] === "balance" || x["key"] === "pending" ? sar(x["value"]) : x["value"]})` : ""}`}</AppText>)}
          {c.closed_at ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>أُغلقت {day(c.closed_at)} — {String(k["closed_by"] ?? "")}</AppText> : null}
          {c.status === "settling" && !k["close"] && me.caps.approve ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>الإغلاق لمعتمد غير مستلم العهدة ولا مقدّم طلبها.</AppText> : null}
        </>
      ) : null}
      {reqs.length > 0 ? (
        <>
          <SSection title={`طلبات العهدة · ${n2(reqs.length)}`} />
          {reqs.map((r) => <StaffRow key={String(r["id"])} icon={Wallet} tone={statusTone(String(r["status"]))} title={`${r["ref"]} · ${R_KIND[String(r["kind"])] ?? r["kind"]}`} onPress={() => openRequest(String(r["id"]))} chips={[{ label: R_STATUS[String(r["status"])] ?? String(r["status"]), tone: statusTone(String(r["status"])) }]} lines={[String(r["purpose"] ?? ""), r["amount"] != null ? sar(r["amount"]) : ""]} />)}
        </>
      ) : null}
    </>
  );
};

/** كشف مشتريات عهدة: كل فواتيرها للمراجعة (اعتماد/إعادة/رفض/تعديل مع سبب). الخادم يطبّق فصل المهام والحدود (pc_expense_action). */
export const SettlementSheet: React.FC<{ org: string; custodyId: string; title: string; me: PcMe; open: (id: string) => void; readOnly?: boolean }> = ({ org, custodyId, title, me, open, readOnly }) => {
  const q = useLoad(() => expenseList({ org, custody: custodyId, limit: 200 }), [org, custodyId]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const [edit, setEdit] = useState<Row | null>(null);
  const [d, setD] = useState({ supplier: "", invoice_no: "", description: "", purchase_date: "", amount: "" });
  const rows = [...((q.data?.rows ?? []) as Row[])].sort((a, b) => String(a["purchase_date"]).localeCompare(String(b["purchase_date"])));
  const approved = rows.filter((r) => r["status"] === "approved");
  const pending = rows.filter((r) => ["submitted", "in_review"].includes(r["status"]));
  const sum = (xs: Row[], k: string) => xs.reduce((s, x) => s + num(x[k]), 0);
  const act = async (e: Row, action: "approve" | "return" | "reject") => {
    let reason: string | null = null;
    if (action === "approve") { if (!(await ask.confirm("اعتماد الفاتورة", `اعتماد ${e["ref"]} بمبلغ ${sar(e["total"])}؟`))) return; }
    else { reason = await ask.askText({ title: action === "return" ? "ما المطلوب تعديله في الفاتورة؟" : "سبب الرفض", label: "السبب", required: true }); if (!reason) return; }
    await run(() => expenseAction(String(e["id"]), action, Number(e["rev"]), reason), action === "approve" ? "اعتُمدت الفاتورة" : action === "return" ? "أُعيدت لمسؤول المشتريات للتعديل" : "رُفضت", q.reload);
  };
  const startEdit = (e: Row) => { setEdit(e); setD({ supplier: e["supplier"] ?? "", invoice_no: e["invoice_no"] ?? "", description: e["description"] ?? "", purchase_date: e["purchase_date"] ?? "", amount: String(e["vat_inclusive"] ? e["total"] : e["net"]) }); };
  const save = async () => {
    if (!edit) return; const p: Row = {};
    for (const k of ["supplier", "invoice_no", "description", "purchase_date"] as const) if (d[k] !== (edit[k] ?? "")) p[k] = d[k];
    if (Number(d.amount) !== num(edit["vat_inclusive"] ? edit["total"] : edit["net"])) p["amount"] = Number(d.amount);
    if (!Object.keys(p).length) { setEdit(null); return; }
    const reason = await ask.askText({ title: "سبب التعديل (يُحفظ في السجل ويُبلَّغ به مسؤول المشتريات)", label: "السبب", required: true });
    if (!reason) return;
    await run(() => expenseReviewEdit(String(edit["id"]), Number(edit["rev"]), p, reason), "حُفظ التعديل", () => { setEdit(null); q.reload(); });
  };
  const { exportTable, node: exportNode } = useExport();
  const share = () => exportTable(title, ["#", "المرجع", "تاريخ الشراء", "الفرع", "المورد", "رقم الفاتورة", "البيان", "التصنيف", "قبل الضريبة", "الضريبة", "الإجمالي", "الحالة"],
    [...rows.map((e, i) => [i + 1, e["ref"], e["purchase_date"], e["school"] ?? "", e["supplier"], e["invoice_no"] ?? "", e["description"], e["category"] ?? "", num(e["net"]), num(e["vat"]), num(e["total"]), E_STATUS[e["status"]] ?? e["status"]] as (string | number)[]),
      ["", "الإجمالي المعتمد", "", "", "", "", "", "", sum(approved, "net"), sum(approved, "vat"), sum(approved, "total"), ""]]);
  if (edit) return (
    <>
      {ask.node}
      <SSection title={`تعديل ${edit["ref"]}`} />
      <TextField label="المورد" value={d.supplier} onChangeText={(v) => setD({ ...d, supplier: v })} />
      <TextField label="رقم الفاتورة" value={d.invoice_no} onChangeText={(v) => setD({ ...d, invoice_no: v })} />
      <TextField label="البيان" value={d.description} onChangeText={(v) => setD({ ...d, description: v })} />
      <DateField label="تاريخ الشراء" value={d.purchase_date} onChange={(v) => setD({ ...d, purchase_date: v })} />
      <TextField label="المبلغ (للفاتورة ذات البند الواحد)" value={d.amount} onChangeText={(v) => setD({ ...d, amount: v.replace(/[^0-9.]/g, "") })} keyboardType="decimal-pad" ltr />
      {node}
      <StaffActions><Button title="حفظ" disabled={busy} onPress={() => void save()} /><Button title="تراجع" variant="ghost" onPress={() => setEdit(null)} /></StaffActions>
    </>
  );
  return (
    <>
      {ask.node}{node}{exportNode}
      <SSection title={`${title} · ${n2(rows.length)} فاتورة${pending.length ? ` · ${n2(pending.length)} بانتظار القرار` : ""}`} />
      {q.loading ? <AppText color="#6B7F79">جارٍ التحميل…</AppText> : null}
      {!q.loading && !rows.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا فواتير مسجلة على هذه العهدة.</AppText> : null}
      {rows.map((e, i) => {
        const decide = !readOnly && me.caps.approve && ["submitted", "in_review"].includes(e["status"]);
        return (
          <StaffRow key={String(e["id"])} icon={FileText} tone={statusTone(e["status"])} title={`${i + 1}. ${e["ref"]} · ${e["description"] ?? ""}`} onPress={() => open(String(e["id"]))} chips={[{ label: E_STATUS[e["status"]] ?? e["status"], tone: statusTone(e["status"]) }]}
            lines={[`${day(e["purchase_date"])} · ${e["supplier"] ?? ""}${e["invoice_no"] ? ` · ${e["invoice_no"]}` : ""}`, `${e["category"] ?? ""} · قبل الضريبة ${sar(e["net"])} · الضريبة ${sar(e["vat"])} · الإجمالي ${sar(e["total"])}`]}>
            {decide ? <StaffActions>
              <Button title="اعتماد" disabled={busy} onPress={() => void act(e, "approve")} />
              <Button title="تعديل" variant="secondary" onPress={() => startEdit(e)} />
              <Button title="إعادة للتعديل" variant="secondary" onPress={() => void act(e, "return")} />
              <Button title="رفض" variant="ghost" onPress={() => void act(e, "reject")} />
            </StaffActions> : null}
          </StaffRow>
        );
      })}
      {rows.length ? <Facts items={[[`إجمالي الكشف (${n2(rows.length)} فاتورة)`, sar(sum(rows, "total"))], ["قبل الضريبة", sar(sum(rows, "net"))], ["الضريبة", sar(sum(rows, "vat"))], [`منها معتمد (${n2(approved.length)})`, sar(sum(approved, "total"))],
        ...(rows.some((r) => ["draft", "returned"].includes(r["status"])) ? [["ملاحظة", "توجد مسودات لم يرسلها مسؤول المشتريات"] as [string, string]] : pending.length ? [["بانتظار القرار", sar(sum(pending, "total"))] as [string, string]] : [])]} /> : null}
      {me.caps.export && rows.length > 0 ? <StaffActions><Button title="مشاركة الكشف (CSV)" variant="secondary" onPress={() => void share()} /></StaffActions> : null}
      {!readOnly ? <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 18 }}>«تعديل» يغيّر بيانات الفاتورة مع سبب يُحفظ في السجل ويُبلَّغ به مسؤول المشتريات. «إعادة للتعديل» ترجعها له ليعدّلها بنفسه.</AppText> : null}
    </>
  );
};
