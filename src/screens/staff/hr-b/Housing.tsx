// السكن: عقارات ووحدات وسعة، تسكين ونقل وإخلاء بتاريخ سريان، وحركة التسكين.
// مصدر الويب: routes/_authenticated/app/hr_.housing.tsx + components/hr/extensions.tsx.
// الصلاحيات (hr_ext_list.housing): view (العرض)، manage (عقار/وحدة/تسكين/نقل/إخلاء؛ can_manage لكل عقار)، export (Excel غير مبني). تفعيل الامتداد: المالك فقط (ExtSwitch).
import React, { useState } from "react";
import { Home } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner } from "../../../components/staff/StaffKit";
import { LTR, extList, extPeople, hsAssign, hsHistory, hsList, hsMove, hsPropertySave, hsUnitSave, hsVacate, latin, riyadhToday, type Ext, type HsProp, type HsUnit, type Occ } from "../../../api/staff-hr-b";
import { HS_END, HS_KIND } from "./labels";
import { Block, ExportBar, DateField, FormSheet, Hint, HrPage, Locked, Pick, Tabs, TextField, useLoad } from "./kit";
import { ExtSwitch } from "./Ext";
import { t as tr } from "../../../i18n";
import { getLang } from "../../../i18n/core";

const Props: React.FC<{ org: string; d: Ext }> = ({ org, d }) => {
  const q = useLoad(() => hsList(org), [org]);
  const props = q.data ?? [];
  const { busy, run, node } = useRunner();
  const [np, setNp] = useState<{ name: string; school_id: string; kind: string; address: string } | null>(null);
  const [nu, setNu] = useState<{ p: HsProp; label: string; capacity: string } | null>(null);
  const [as, setAs] = useState<{ p: HsProp; u: HsUnit; emp: string; start: string } | null>(null);
  const [pend, setPend] = useState<{ kind: "move" | "vacate"; o: Occ; unit: string; date: string; reason: string } | null>(null);
  const people = useLoad(() => (as ? extPeople(as.p.school_id, "housing") : Promise.resolve([])), [as?.p.school_id]);
  const cap = props.reduce((a, p) => a + p.units.filter((u) => u.active).reduce((b, u) => b + u.capacity, 0), 0);
  const occ = props.reduce((a, p) => a + p.units.reduce((b, u) => b + u.occupants.length, 0), 0);
  const targets = props.filter((x) => x.can_manage && x.active).flatMap((x) => x.units.filter((u) => u.active && u.occupants.length < u.capacity).map((u) => ({ value: u.id, label: `${x.name} — ${u.label} (${u.occupants.length}/${u.capacity})` })));
  return (
    <>
      {node}
      <Hint>{tr("w11.620", { p0: LTR(props.length), p1: LTR(cap), p2: LTR(occ), p3: LTR(Math.max(cap - occ, 0)) })}</Hint>
      {d.housing.manage && d.housing_schools.length ? <StaffBtn title={tr("w11.621")} onPress={() => setNp({ name: "", school_id: d.housing_schools[0]!.id, kind: "building", address: "" })} /> : null}
      <ExportBar show={d.housing.export} title={tr("w11.622")} head={[tr("w11.623"), tr("w11.417"), tr("w11.409"), tr("w11.624"), tr("w11.116"), tr("w11.625"), tr("w11.626")]}
        rows={props.flatMap((p) => p.units.map((u) => [p.name, HS_KIND[p.kind] ?? p.kind, p.school, u.label, u.capacity, u.occupants.length, u.occupants.map((o) => o.employee).join(getLang() === "ar" ? "، " : ", ")]))} notes={[tr("w11.627", { length: props.length })]} />
      <StaffList loading={q.loading} error={!!q.error} rows={props} emptyTitle={tr("w11.628")} onRetry={q.reload} render={(p) => (
        <Block key={p.id} title={p.name} desc={`${HS_KIND[p.kind] ?? p.kind} · ${p.school}${p.address ? ` · ${p.address}` : ""}${p.active ? "" : tr("w11.629")}`}>
          {p.can_manage ? <StaffBtn title={tr("w11.630")} variant="secondary" onPress={() => setNu({ p, label: "", capacity: "1" })} /> : null}
          {p.units.length === 0 ? <Hint>{tr("w11.631")}</Hint> : p.units.map((u) => {
            const full = u.occupants.length >= u.capacity;
            return (
              <StaffRow key={u.id} icon={Home} tone={full ? "amber" : "mint"} title={tr("w11.632", { label: u.label })} chips={[{ label: `${u.occupants.length} / ${u.capacity}`, tone: full ? "amber" : "mint" }]}>
                {u.occupants.map((o) => (
                  <StaffRow key={o.stay_id} icon={Home} tone="blue" title={o.employee} lines={[tr("w11.633", { p0: LTR(o.start_date) })]}>
                    {p.can_manage ? <StaffActions>
                      <StaffBtn title={tr("w11.634")} variant="secondary" onPress={() => setPend({ kind: "move", o, unit: "", date: riyadhToday(), reason: "" })} />
                      <StaffBtn title={tr("w11.635")} variant="ghost" onPress={() => setPend({ kind: "vacate", o, unit: "", date: riyadhToday(), reason: "" })} />
                    </StaffActions> : null}
                  </StaffRow>
                ))}
                {p.can_manage && u.active && !full ? <StaffActions><StaffBtn title={tr("w11.636")} variant="secondary" onPress={() => setAs({ p, u, emp: "", start: riyadhToday() })} /></StaffActions> : null}
              </StaffRow>
            );
          })}
        </Block>
      )} />
      <FormSheet open={!!np} title={tr("w11.621")} onClose={() => setNp(null)} busy={busy} canSubmit={!!np?.name.trim()} onSubmit={async () => { if (np && (await run(() => hsPropertySave(org, np), tr("w11.637"), q.reload))) setNp(null); }}>
        {np ? <>
          <TextField label={tr("w11.638")} value={np.name} onChangeText={(v) => setNp({ ...np, name: v })} />
          <Pick label={tr("w11.639")} value={np.school_id} onChange={(v) => setNp({ ...np, school_id: v })} options={d.housing_schools.map((s) => ({ value: s.id, label: s.name }))} />
          <Pick label={tr("w11.417")} value={np.kind} onChange={(v) => setNp({ ...np, kind: v })} options={Object.entries(HS_KIND).map(([k, l]) => ({ value: k, label: l }))} />
          <TextField label={tr("w11.640")} value={np.address} onChangeText={(v) => setNp({ ...np, address: v })} />
        </> : null}
      </FormSheet>
      <FormSheet open={!!nu} title={nu ? tr("w11.641", { name: nu.p.name }) : ""} onClose={() => setNu(null)} busy={busy} canSubmit={!!nu?.label.trim() && !!nu?.capacity} onSubmit={async () => { if (nu && (await run(() => hsUnitSave(nu.p.id, { label: nu.label, capacity: latin(nu.capacity) }), tr("w11.642"), q.reload))) setNu(null); }}>
        {nu ? <><TextField label={tr("w11.643")} value={nu.label} onChangeText={(v) => setNu({ ...nu, label: v })} /><TextField label={tr("w11.116")} value={nu.capacity} onChangeText={(v) => setNu({ ...nu, capacity: v })} keyboardType="numeric" /></> : null}
      </FormSheet>
      <FormSheet open={!!as} title={as ? tr("w11.644", { name: as.p.name, label: as.u.label }) : ""} submitLabel={tr("w11.645")} onClose={() => setAs(null)} busy={busy} canSubmit={!!as?.emp} onSubmit={async () => { if (as && (await run(() => hsAssign(as.u.id, as.emp, as.start), tr("w11.646"), q.reload))) setAs(null); }}>
        {as ? <><Pick label={tr("w11.419")} value={as.emp} onChange={(v) => setAs({ ...as, emp: v })} placeholder={tr("w11.319")} options={(people.data ?? []).map((x) => ({ value: x.id, label: `${x.name} — ${x.employee_no}` }))} /><DateField label={tr("w11.647")} value={as.start} onChange={(v) => setAs({ ...as, start: v })} /></> : null}
      </FormSheet>
      <FormSheet open={!!pend} title={pend ? (pend.kind === "move" ? tr("w11.648", { employee: pend.o.employee }) : tr("w11.649", { employee: pend.o.employee })) : ""} submitLabel={tr("w11.402")} onClose={() => setPend(null)} busy={busy} canSubmit={!!pend && (pend.kind === "vacate" || !!pend.unit)}
        onSubmit={async () => { if (!pend) return; const ok = pend.kind === "move" ? await run(() => hsMove(pend.o.stay_id, pend.unit, pend.date, pend.reason), tr("w11.650"), q.reload) : await run(() => hsVacate(pend.o.stay_id, pend.date, pend.reason), tr("w11.651"), q.reload); if (ok) setPend(null); }}>
        {pend ? <>
          {pend.kind === "move" ? <Pick label={tr("w11.652")} value={pend.unit} onChange={(v) => setPend({ ...pend, unit: v })} placeholder={tr("w11.653")} options={targets} /> : null}
          <DateField label={tr("w11.647")} value={pend.date} onChange={(v) => setPend({ ...pend, date: v })} />
          <TextField label={tr("w11.397")} value={pend.reason} onChangeText={(v) => setPend({ ...pend, reason: v })} />
        </> : null}
      </FormSheet>
    </>
  );
};

const History: React.FC<{ org: string; canExport: boolean }> = ({ org, canExport }) => {
  const [f, setF] = useState({ state: "", from: "", to: "" });
  const q = useLoad(() => hsHistory(org, f), [org, f.state, f.from, f.to]);
  return (
    <>
      <Pick label={tr("w11.223")} value={f.state} onChange={(v) => setF({ ...f, state: v })} options={[{ value: "", label: tr("w11.479") }, { value: "open", label: tr("w11.654") }, { value: "closed", label: tr("w11.156") }]} />
      <DateField label={tr("w11.484")} value={f.from} onChange={(v) => setF({ ...f, from: v })} />
      <DateField label={tr("w11.485")} value={f.to} onChange={(v) => setF({ ...f, to: v })} />
      <ExportBar show={canExport} title={tr("w11.655")} head={[tr("w11.419"), tr("w11.656"), tr("w11.623"), tr("w11.624"), tr("w11.409"), tr("w11.484"), tr("w11.485"), tr("w11.657"), tr("w11.397")]}
        rows={(q.data ?? []).map((r) => [r.employee, r.employee_no, r.property, r.unit, r.school, r.start_date, r.end_date ?? tr("w11.654"), r.end_kind ? HS_END[r.end_kind] ?? "" : "", r.end_reason ?? ""])}
        notes={[f.state ? (f.state === "open" ? tr("w11.654") : tr("w11.156")) : tr("w11.479"), f.from && tr("w11.495", { from: f.from }), f.to && tr("w11.496", { to: f.to }), tr("w11.658", { length: (q.data ?? []).length })].filter(Boolean) as string[]} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle={tr("w11.659")} onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={Home} title={r.employee} lines={[`${r.property} / ${r.unit} · ${LTR(r.start_date)} ← ${r.end_date ? LTR(r.end_date) : tr("w11.654")}${r.end_kind ? ` · ${HS_END[r.end_kind] ?? r.end_kind}: ${r.end_reason ?? ""}` : ""}`]} />
      )} />
    </>
  );
};

const Body: React.FC<{ org: string; d: Ext; reload: () => void }> = ({ org, d, reload }) => {
  const [tab, setTab] = useState<"units" | "history">("units");
  const on = d.items.find((i) => i.ext === "housing")?.enabled;
  return (
    <>
      <ExtSwitch org={org} d={d} only="housing" reload={reload} />
      {!on ? <Locked title={tr("w11.660")} text={d.owner ? tr("w11.661") : tr("w11.662")} />
        : !d.housing.view ? <Locked title={tr("w11.663")} text={tr("w11.664")} />
        : <>
          <Tabs items={[{ key: "units", label: tr("w11.665") }, { key: "history", label: tr("w11.655") }]} value={tab} onChange={setTab} label={tr("w11.666")} />
          {tab === "history" ? <History org={org} canExport={d.housing.export} /> : <Props org={org} d={d} />}
        </>}
    </>
  );
};

export const HrHousing: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<Ext> title={tr("w11.667")} subtitle={tr("w11.668")} onBack={onBack} load={extList} locked={(c) => !c.hr} allowed={() => true}>
    {(d, reload, org) => <Body org={org} d={d} reload={reload} />}
  </HrPage>
);
