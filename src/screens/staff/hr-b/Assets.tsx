// العهد العينية: أصناف، تسليم، استلام، نقل، فقد/تلف، استبعاد.
// مصدر الويب: routes/_authenticated/app/hr_.assets.tsx + components/hr/assets.tsx.
// الصلاحيات (hr_asset_caps): caps.hr = تفعيل القسم؛ لكل مدرسة manage (صنف جديد وإجراءات العهدة؛ can_manage لكل صنف) و export (Excel غير مبني).
import React, { useState } from "react";
import { Package } from "../../../lib/icons";
import { SSearch } from "../../../components/student/SKit";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { LTR, assetCaps, assetClose, assetHand, assetList, assetPeople, assetSave, assetSetStatus, type Asset, type AssetCaps } from "../../../api/staff-hr-b";
import { AS_CAT, AS_OUT, AS_STATUS } from "./labels";
import { ExportBar, FormSheet, Hint, HrPage, Pick, TextField, toneOf, useLoad } from "./kit";
import { t as tr } from "../../../i18n";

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
    const ok = mode === "hand" ? await run(() => assetHand(a.id, f.emp, f.cond), tr("w11.384"), onDone) : await run(() => assetClose(o!.id, mode, f.cond, f.note, mode === "transferred" ? f.emp : null), tr("w11.385"), onDone);
    if (ok) reset();
  };
  const needEmp = mode === "hand" || mode === "transferred";
  const needNote = mode === "lost" || mode === "damaged";
  return (
    <>
      {ask.node}
      <StaffRow icon={Package} tone="blue" title={a.name} chips={[{ label: AS_CAT[a.category] ?? a.category }, { label: AS_STATUS[a.status] ?? a.status, tone: toneOf(a.status) }]}
        lines={[`${a.school}${a.serial ? tr("w11.386", { p0: LTR(a.serial) }) : ""}${a.notes ? ` · ${a.notes}` : ""}`, o && tr("w11.387", { employee: o.employee, p1: LTR(o.handed_at.slice(0, 10)), p2: o.ack_at ? tr("w11.388") : tr("w11.389"), condition_out: o.condition_out }),
          ...(a.history.length > (o ? 1 : 0) ? a.history.map((h) => `${h.employee} · ${LTR(h.handed_at.slice(0, 10))} ← ${h.closed_at ? `${LTR(h.closed_at.slice(0, 10))} ${AS_OUT[h.outcome ?? ""] ?? ""}${h.condition_in ? ` (${h.condition_in})` : ""}${h.close_note ? ` — ${h.close_note}` : ""}` : tr("w11.189")}`) : [])]}>
        {node}
        {a.can_manage ? (
          <StaffActions>
            {a.status === "available" ? <StaffBtn title={tr("w11.390")} onPress={() => open("hand")} /> : null}
            {o ? <><StaffBtn title={tr("w11.391")} variant="secondary" onPress={() => open("returned")} /><StaffBtn title={tr("w11.392")} variant="secondary" onPress={() => open("transferred")} /><StaffBtn title={tr("w11.393")} variant="ghost" onPress={() => open("lost")} /><StaffBtn title={tr("w11.394")} variant="ghost" onPress={() => open("damaged")} /></> : null}
            {["lost", "damaged", "retired"].includes(a.status) ? <StaffBtn title={tr("w11.395")} variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("w11.396"), label: tr("w11.397") }); if (r) await run(() => assetSetStatus(a.id, "available", r), tr("w11.398"), onDone); }} /> : null}
            {a.status !== "assigned" && a.status !== "retired" ? <StaffBtn title={tr("w11.399")} variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("w11.400"), label: tr("w11.397") }); if (r) await run(() => assetSetStatus(a.id, "retired", r), tr("w11.398"), onDone); }} /> : null}
          </StaffActions>
        ) : null}
      </StaffRow>
      <FormSheet open={!!mode} title={mode === "hand" ? tr("w11.401", { name: a.name }) : mode ? `${AS_OUT[mode]} — ${a.name}` : ""} onClose={reset} busy={busy} submitLabel={tr("w11.402")} onSubmit={submit}
        canSubmit={(!needEmp || !!f.emp) && (!needNote || !!f.note.trim()) && (mode === "lost" || mode === "hand" || mode === "damaged" || true)}>
        {needEmp ? <Pick label={tr("w11.403")} value={f.emp} onChange={(v) => setF({ ...f, emp: v })} placeholder={tr("w11.319")} options={(people.data ?? []).filter((p) => p.id !== o?.employee_id).map((p) => ({ value: p.id, label: `${p.name} (${p.no})` }))} /> : null}
        {mode !== "lost" ? <TextField label={mode === "hand" ? tr("w11.404") : tr("w11.405")} value={f.cond} onChangeText={(v) => setF({ ...f, cond: v })} /> : null}
        {mode !== "hand" ? <TextField label={needNote ? tr("w11.406") : tr("w11.407")} value={f.note} onChangeText={(v) => setF({ ...f, note: v })} /> : null}
        {needNote ? <Hint>{tr("w11.408")}</Hint> : null}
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
      <Pick label={tr("w11.409")} value={school} onChange={setSchool} options={[{ value: "", label: tr("w11.410") }, ...caps.schools.map((s) => ({ value: s.id, label: s.name }))]} />
      <Pick label={tr("w11.223")} value={status} onChange={setStatus} options={[{ value: "", label: tr("w11.224") }, ...Object.entries(AS_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <SSearch value={qs} onChange={setQs} placeholder={tr("w11.411")} label={tr("w11.412")} />
      {mg.length ? <StaffBtn title={tr("w11.413")} onPress={() => setNf({ school: mg[0]!.id, name: "", category: "device", serial: "", notes: "" })} /> : null}
      <ExportBar show={caps.schools.some((x) => x.export)} label={tr("w11.414")} title={tr("w11.415")} head={[tr("w11.416"), tr("w11.417"), tr("w11.418"), tr("w11.409"), tr("w11.223"), tr("w11.419"), tr("w11.420"), tr("w11.421")]}
        rows={(q.data ?? []).map((a) => [a.name, AS_CAT[a.category] ?? "", a.serial ?? "", a.school, AS_STATUS[a.status] ?? "", a.open?.employee ?? "", a.open?.handed_at.slice(0, 10) ?? "", a.open ? (a.open.ack_at ? tr("w11.422") : tr("w11.423")) : ""])}
        notes={[school ? caps.schools.find((x) => x.id === school)?.name ?? "" : tr("w11.410"), status ? AS_STATUS[status] ?? "" : tr("w11.224"), tr("w11.424", { length: (q.data ?? []).length })]} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.425")} onRetry={q.reload} render={(a) => <Card key={a.id} a={a} onDone={q.reload} />} />
      <FormSheet open={!!nf} title={tr("w11.413")} onClose={() => setNf(null)} busy={busy} submitLabel={tr("w11.426")} canSubmit={!!nf?.name.trim()}
        onSubmit={async () => { if (nf && (await run(() => assetSave(org, nf), tr("w11.427"), q.reload))) setNf(null); }}>
        {nf ? <>
          <Pick label={tr("w11.409")} value={nf.school} onChange={(v) => setNf({ ...nf, school: v })} options={mg.map((s) => ({ value: s.id, label: s.name }))} />
          <TextField label={tr("w11.428")} value={nf.name} onChangeText={(v) => setNf({ ...nf, name: v })} />
          <Pick label={tr("w11.417")} value={nf.category} onChange={(v) => setNf({ ...nf, category: v })} options={Object.entries(AS_CAT).map(([k, v]) => ({ value: k, label: v }))} />
          <TextField label={tr("w11.429")} value={nf.serial} onChangeText={(v) => setNf({ ...nf, serial: v })} />
          <TextField label={tr("w11.430")} value={nf.notes} onChangeText={(v) => setNf({ ...nf, notes: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

export const HrAssets: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<AssetCaps> title={tr("w11.415")} subtitle={tr("w11.431")} onBack={onBack} load={assetCaps} locked={(c) => !c.hr} allowed={(c) => c.schools.length > 0}>
    {(c, _r, org) => <Body org={org} caps={c} />}
  </HrPage>
);
