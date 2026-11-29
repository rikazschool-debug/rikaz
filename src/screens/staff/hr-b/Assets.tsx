// العهد العينية: أصناف، تسليم، استلام، نقل، فقد/تلف، استبعاد.
// مصدر الويب: routes/_authenticated/app/hr_.assets.tsx + components/hr/assets.tsx.
// الصلاحيات (hr_asset_caps): caps.hr = تفعيل القسم؛ لكل مدرسة manage (صنف جديد وإجراءات العهدة؛ can_manage لكل صنف) و export (Excel غير مبني).
import React, { useState } from "react";
import { Package } from "../../../lib/icons";
import { SSearch } from "../../../components/student/SKit";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { AS_CAT, AS_OUT, AS_STATUS, LTR, assetCaps, assetClose, assetHand, assetList, assetPeople, assetSave, assetSetStatus, type Asset, type AssetCaps } from "../../../api/staff-hr-b";
import { ExportBar, FormSheet, Hint, HrPage, Pick, TextField, toneOf, useLoad } from "./kit";

type Mode = "hand" | "returned" | "transferred" | "lost" | "damaged";

const Card: React.FC<{ a: Asset; onDone: () => void }> = ({ a, onDone }) => {
  const [mode, setMode] = useState<Mode | null>(null);
  const [f, setF] = useState({ emp: "", cond: "", note: "" });
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const o = a.open;
  const people = useLoad(() => (a.can_manage && (mode === "hand" || mode === "transferred") ? assetPeople(a.school_id) : Promise.resolve([])), [a.school_id, mode]);
  const reset = () => { setMode(null); setF({ emp: "", cond: "", note: "" }); };
  const open = (m: Mode) => { setF({ emp: "", cond: "", note: "" }); setMode(m); };
  const submit = async () => {
    if (!mode) return;
    const ok = mode === "hand" ? await run(() => assetHand(a.id, f.emp, f.cond), "سُلّم الصنف؛ بانتظار إقرار الموظف", onDone) : await run(() => assetClose(o!.id, mode, f.cond, f.note, mode === "transferred" ? f.emp : null), "سُجّل الإجراء", onDone);
    if (ok) reset();
  };
  const needEmp = mode === "hand" || mode === "transferred";
  const needNote = mode === "lost" || mode === "damaged";
  return (
    <>
      {ask.node}
      <StaffRow icon={Package} tone="blue" title={a.name} chips={[{ label: AS_CAT[a.category] ?? a.category }, { label: AS_STATUS[a.status] ?? a.status, tone: toneOf(a.status) }]}
        lines={[`${a.school}${a.serial ? ` · رقم ${LTR(a.serial)}` : ""}${a.notes ? ` · ${a.notes}` : ""}`, o && `في عهدة ${o.employee} منذ ${LTR(o.handed_at.slice(0, 10))} · ${o.ack_at ? "أقرّ بالاستلام" : "بانتظار إقراره"} · الحالة عند التسليم: ${o.condition_out}`,
          ...(a.history.length > (o ? 1 : 0) ? a.history.map((h) => `${h.employee} · ${LTR(h.handed_at.slice(0, 10))} ← ${h.closed_at ? `${LTR(h.closed_at.slice(0, 10))} ${AS_OUT[h.outcome ?? ""] ?? ""}${h.condition_in ? ` (${h.condition_in})` : ""}${h.close_note ? ` — ${h.close_note}` : ""}` : "مفتوحة"}`) : [])]}>
        {node}
        {a.can_manage ? (
          <StaffActions>
            {a.status === "available" ? <StaffBtn title="تسليم لموظف" onPress={() => open("hand")} /> : null}
            {o ? <><StaffBtn title="استلام (إرجاع)" variant="secondary" onPress={() => open("returned")} /><StaffBtn title="نقل لموظف آخر" variant="secondary" onPress={() => open("transferred")} /><StaffBtn title="توثيق فقد" variant="ghost" onPress={() => open("lost")} /><StaffBtn title="توثيق تلف" variant="ghost" onPress={() => open("damaged")} /></> : null}
            {["lost", "damaged", "retired"].includes(a.status) ? <StaffBtn title="إعادة متاح" variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "سبب إعادة الصنف متاحًا", label: "السبب" }); if (r) await run(() => assetSetStatus(a.id, "available", r), "حُدّثت الحالة", onDone); }} /> : null}
            {a.status !== "assigned" && a.status !== "retired" ? <StaffBtn title="استبعاد" variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "سبب استبعاد الصنف", label: "السبب" }); if (r) await run(() => assetSetStatus(a.id, "retired", r), "حُدّثت الحالة", onDone); }} /> : null}
          </StaffActions>
        ) : null}
      </StaffRow>
      <FormSheet open={!!mode} title={mode === "hand" ? `تسليم — ${a.name}` : mode ? `${AS_OUT[mode]} — ${a.name}` : ""} onClose={reset} busy={busy} submitLabel="تأكيد" onSubmit={submit}
        canSubmit={(!needEmp || !!f.emp) && (!needNote || !!f.note.trim()) && (mode === "lost" || mode === "hand" || mode === "damaged" || true)}>
        {needEmp ? <Pick label="الموظف المستلم" value={f.emp} onChange={(v) => setF({ ...f, emp: v })} placeholder="اختر الموظف…" options={(people.data ?? []).filter((p) => p.id !== o?.employee_id).map((p) => ({ value: p.id, label: `${p.name} (${p.no})` }))} /> : null}
        {mode !== "lost" ? <TextField label={mode === "hand" ? "حالة الصنف عند التسليم" : "حالة الصنف عند الاستلام"} value={f.cond} onChangeText={(v) => setF({ ...f, cond: v })} /> : null}
        {mode !== "hand" ? <TextField label={needNote ? "وصف الفقد أو التلف (مطلوب)" : "ملاحظة"} value={f.note} onChangeText={(v) => setF({ ...f, note: v })} /> : null}
        {needNote ? <Hint>لا يُخصم أي مبلغ تلقائيًا؛ أي تحميل مالي يمر بقرار مستقل في الرواتب.</Hint> : null}
      </FormSheet>
    </>
  );
};

const Body: React.FC<{ org: string; caps: AssetCaps }> = ({ org, caps }) => {
  const [school, setSchool] = useState("");
  const [status, setStatus] = useState("");
  const [qs, setQs] = useState("");
  const q = useLoad(() => assetList(org, school, qs, status), [org, school, status, qs]);
  const mg = caps.schools.filter((s) => s.manage);
  const [nf, setNf] = useState<{ school: string; name: string; category: string; serial: string; notes: string } | null>(null);
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}
      <Pick label="الفرع" value={school} onChange={setSchool} options={[{ value: "", label: "كل الفروع" }, ...caps.schools.map((s) => ({ value: s.id, label: s.name }))]} />
      <Pick label="الحالة" value={status} onChange={setStatus} options={[{ value: "", label: "كل الحالات" }, ...Object.entries(AS_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <SSearch value={qs} onChange={setQs} placeholder="بحث بالاسم أو الرقم التسلسلي" label="بحث" />
      {mg.length ? <StaffBtn title="صنف جديد" onPress={() => setNf({ school: mg[0]!.id, name: "", category: "device", serial: "", notes: "" })} /> : null}
      <ExportBar show={caps.schools.some((x) => x.export)} label="تصدير Excel / PDF" title="العهد العينية" head={["الصنف", "النوع", "الرقم التسلسلي", "الفرع", "الحالة", "الموظف", "تاريخ التسليم", "الإقرار"]}
        rows={(q.data ?? []).map((a) => [a.name, AS_CAT[a.category] ?? "", a.serial ?? "", a.school, AS_STATUS[a.status] ?? "", a.open?.employee ?? "", a.open?.handed_at.slice(0, 10) ?? "", a.open ? (a.open.ack_at ? "أقرّ" : "بانتظار") : ""])}
        notes={[school ? caps.schools.find((x) => x.id === school)?.name ?? "" : "كل الفروع", status ? AS_STATUS[status] ?? "" : "كل الحالات", `${(q.data ?? []).length} صنف`]} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد أصناف" onRetry={q.reload} render={(a) => <Card key={a.id} a={a} onDone={q.reload} />} />
      <FormSheet open={!!nf} title="صنف جديد" onClose={() => setNf(null)} busy={busy} submitLabel="حفظ الصنف" canSubmit={!!nf?.name.trim()}
        onSubmit={async () => { if (nf && (await run(() => assetSave(org, nf), "أُضيف الصنف", q.reload))) setNf(null); }}>
        {nf ? <>
          <Pick label="الفرع" value={nf.school} onChange={(v) => setNf({ ...nf, school: v })} options={mg.map((s) => ({ value: s.id, label: s.name }))} />
          <TextField label="اسم الصنف" value={nf.name} onChangeText={(v) => setNf({ ...nf, name: v })} />
          <Pick label="النوع" value={nf.category} onChange={(v) => setNf({ ...nf, category: v })} options={Object.entries(AS_CAT).map(([k, v]) => ({ value: k, label: v }))} />
          <TextField label="الرقم التسلسلي (إن وجد)" value={nf.serial} onChangeText={(v) => setNf({ ...nf, serial: v })} />
          <TextField label="ملاحظات" value={nf.notes} onChangeText={(v) => setNf({ ...nf, notes: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

export const HrAssets: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<AssetCaps> title="العهد العينية" subtitle="أجهزة ومفاتيح وغيرها. للأصل عهدة نشطة واحدة فقط، وأي أثر مالي للفقد أو التلف يمر بقرار مستقل." onBack={onBack} load={assetCaps} locked={(c) => !c.hr} allowed={(c) => c.schools.length > 0}>
    {(c, _r, org) => <Body org={org} caps={c} />}
  </HrPage>
);
