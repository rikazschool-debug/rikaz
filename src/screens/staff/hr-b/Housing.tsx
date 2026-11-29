// السكن: عقارات ووحدات وسعة، تسكين ونقل وإخلاء بتاريخ سريان، وحركة التسكين.
// مصدر الويب: routes/_authenticated/app/hr_.housing.tsx + components/hr/extensions.tsx.
// الصلاحيات (hr_ext_list.housing): view (العرض)، manage (عقار/وحدة/تسكين/نقل/إخلاء؛ can_manage لكل عقار)، export (Excel غير مبني). تفعيل الامتداد: المالك فقط (ExtSwitch).
import React, { useState } from "react";
import { Home } from "../../../lib/icons";
import { StaffList, StaffRow, StaffActions, StaffBtn, useRunner } from "../../../components/staff/StaffKit";
import { HS_END, HS_KIND, LTR, extList, extPeople, hsAssign, hsHistory, hsList, hsMove, hsPropertySave, hsUnitSave, hsVacate, latin, riyadhToday, type Ext, type HsProp, type HsUnit, type Occ } from "../../../api/staff-hr-b";
import { Block, ExportBar, DateField, FormSheet, Hint, HrPage, Locked, Pick, Tabs, TextField, useLoad } from "./kit";
import { ExtSwitch } from "./Ext";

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
      <Hint>{`${LTR(props.length)} عقار · السعة ${LTR(cap)} · المشغول ${LTR(occ)} · المتاح ${LTR(Math.max(cap - occ, 0))}`}</Hint>
      {d.housing.manage && d.housing_schools.length ? <StaffBtn title="عقار جديد" onPress={() => setNp({ name: "", school_id: d.housing_schools[0]!.id, kind: "building", address: "" })} /> : null}
      <ExportBar show={d.housing.export} title="الوحدات والإشغال" head={["العقار", "النوع", "الفرع", "الوحدة", "السعة", "المشغول", "الساكنون"]}
        rows={props.flatMap((p) => p.units.map((u) => [p.name, HS_KIND[p.kind] ?? p.kind, p.school, u.label, u.capacity, u.occupants.length, u.occupants.map((o) => o.employee).join("، ")]))} notes={[`${props.length} عقار`]} />
      <StaffList loading={q.loading} error={!!q.error} rows={props} emptyTitle="لا توجد عقارات. أضف عقارًا ثم وحداته وسعتها." onRetry={q.reload} render={(p) => (
        <Block key={p.id} title={p.name} desc={`${HS_KIND[p.kind] ?? p.kind} · ${p.school}${p.address ? ` · ${p.address}` : ""}${p.active ? "" : " · غير نشط"}`}>
          {p.can_manage ? <StaffBtn title="وحدة جديدة" variant="secondary" onPress={() => setNu({ p, label: "", capacity: "1" })} /> : null}
          {p.units.length === 0 ? <Hint>لا توجد وحدات بعد.</Hint> : p.units.map((u) => {
            const full = u.occupants.length >= u.capacity;
            return (
              <StaffRow key={u.id} icon={Home} tone={full ? "amber" : "mint"} title={`وحدة ${u.label}`} chips={[{ label: `${u.occupants.length} / ${u.capacity}`, tone: full ? "amber" : "mint" }]}>
                {u.occupants.map((o) => (
                  <StaffRow key={o.stay_id} icon={Home} tone="blue" title={o.employee} lines={[`منذ ${LTR(o.start_date)}`]}>
                    {p.can_manage ? <StaffActions>
                      <StaffBtn title="نقل" variant="secondary" onPress={() => setPend({ kind: "move", o, unit: "", date: riyadhToday(), reason: "" })} />
                      <StaffBtn title="إخلاء" variant="ghost" onPress={() => setPend({ kind: "vacate", o, unit: "", date: riyadhToday(), reason: "" })} />
                    </StaffActions> : null}
                  </StaffRow>
                ))}
                {p.can_manage && u.active && !full ? <StaffActions><StaffBtn title="تسكين موظف" variant="secondary" onPress={() => setAs({ p, u, emp: "", start: riyadhToday() })} /></StaffActions> : null}
              </StaffRow>
            );
          })}
        </Block>
      )} />
      <FormSheet open={!!np} title="عقار جديد" onClose={() => setNp(null)} busy={busy} canSubmit={!!np?.name.trim()} onSubmit={async () => { if (np && (await run(() => hsPropertySave(org, np), "أُضيف العقار", q.reload))) setNp(null); }}>
        {np ? <>
          <TextField label="اسم العقار" value={np.name} onChangeText={(v) => setNp({ ...np, name: v })} />
          <Pick label="الفرع المسؤول" value={np.school_id} onChange={(v) => setNp({ ...np, school_id: v })} options={d.housing_schools.map((s) => ({ value: s.id, label: s.name }))} />
          <Pick label="النوع" value={np.kind} onChange={(v) => setNp({ ...np, kind: v })} options={Object.entries(HS_KIND).map(([k, l]) => ({ value: k, label: l }))} />
          <TextField label="العنوان" value={np.address} onChangeText={(v) => setNp({ ...np, address: v })} />
        </> : null}
      </FormSheet>
      <FormSheet open={!!nu} title={nu ? `وحدة جديدة — ${nu.p.name}` : ""} onClose={() => setNu(null)} busy={busy} canSubmit={!!nu?.label.trim() && !!nu?.capacity} onSubmit={async () => { if (nu && (await run(() => hsUnitSave(nu.p.id, { label: nu.label, capacity: latin(nu.capacity) }), "أُضيفت الوحدة", q.reload))) setNu(null); }}>
        {nu ? <><TextField label="اسم الوحدة" value={nu.label} onChangeText={(v) => setNu({ ...nu, label: v })} /><TextField label="السعة" value={nu.capacity} onChangeText={(v) => setNu({ ...nu, capacity: v })} keyboardType="numeric" /></> : null}
      </FormSheet>
      <FormSheet open={!!as} title={as ? `تسكين — ${as.p.name} / ${as.u.label}` : ""} submitLabel="تسكين" onClose={() => setAs(null)} busy={busy} canSubmit={!!as?.emp} onSubmit={async () => { if (as && (await run(() => hsAssign(as.u.id, as.emp, as.start), "سُجّل التسكين", q.reload))) setAs(null); }}>
        {as ? <><Pick label="الموظف" value={as.emp} onChange={(v) => setAs({ ...as, emp: v })} placeholder="اختر الموظف…" options={(people.data ?? []).map((x) => ({ value: x.id, label: `${x.name} — ${x.employee_no}` }))} /><DateField label="تاريخ السريان" value={as.start} onChange={(v) => setAs({ ...as, start: v })} /></> : null}
      </FormSheet>
      <FormSheet open={!!pend} title={pend ? (pend.kind === "move" ? `نقل ${pend.o.employee}` : `إخلاء ${pend.o.employee}`) : ""} submitLabel="تأكيد" onClose={() => setPend(null)} busy={busy} canSubmit={!!pend && (pend.kind === "vacate" || !!pend.unit)}
        onSubmit={async () => { if (!pend) return; const ok = pend.kind === "move" ? await run(() => hsMove(pend.o.stay_id, pend.unit, pend.date, pend.reason), "نُقل الموظف", q.reload) : await run(() => hsVacate(pend.o.stay_id, pend.date, pend.reason), "سُجّل الإخلاء", q.reload); if (ok) setPend(null); }}>
        {pend ? <>
          {pend.kind === "move" ? <Pick label="نقل إلى" value={pend.unit} onChange={(v) => setPend({ ...pend, unit: v })} placeholder="اختر الوحدة…" options={targets} /> : null}
          <DateField label="تاريخ السريان" value={pend.date} onChange={(v) => setPend({ ...pend, date: v })} />
          <TextField label="السبب" value={pend.reason} onChangeText={(v) => setPend({ ...pend, reason: v })} />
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
      <Pick label="الحالة" value={f.state} onChange={(v) => setF({ ...f, state: v })} options={[{ value: "", label: "الكل" }, { value: "open", label: "ساري" }, { value: "closed", label: "منتهٍ" }]} />
      <DateField label="من" value={f.from} onChange={(v) => setF({ ...f, from: v })} />
      <DateField label="إلى" value={f.to} onChange={(v) => setF({ ...f, to: v })} />
      <ExportBar show={canExport} title="حركة التسكين" head={["الموظف", "الرقم", "العقار", "الوحدة", "الفرع", "من", "إلى", "الإنهاء", "السبب"]}
        rows={(q.data ?? []).map((r) => [r.employee, r.employee_no, r.property, r.unit, r.school, r.start_date, r.end_date ?? "ساري", r.end_kind ? HS_END[r.end_kind] ?? "" : "", r.end_reason ?? ""])}
        notes={[f.state ? (f.state === "open" ? "ساري" : "منتهٍ") : "الكل", f.from && `من ${f.from}`, f.to && `إلى ${f.to}`, `${(q.data ?? []).length} سجل`].filter(Boolean) as string[]} />
      <StaffList loading={q.loading} error={!!q.error} rows={q.data} emptyTitle="لا توجد حركة" onRetry={q.reload} render={(r) => (
        <StaffRow key={r.id} icon={Home} title={r.employee} lines={[`${r.property} / ${r.unit} · ${LTR(r.start_date)} ← ${r.end_date ? LTR(r.end_date) : "ساري"}${r.end_kind ? ` · ${HS_END[r.end_kind] ?? r.end_kind}: ${r.end_reason ?? ""}` : ""}`]} />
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
      {!on ? <Locked title="امتداد السكن غير مفعّل" text={d.owner ? "فعّله أعلاه بقرار موثق." : "يفعّله مالك المؤسسة."} />
        : !d.housing.view ? <Locked title="ليست لديك صلاحية لهذه الصفحة في السياق الحالي." text="بدّل الدور أو المدرسة من حسابك." />
        : <>
          <Tabs items={[{ key: "units", label: "العقارات والإشغال" }, { key: "history", label: "حركة التسكين" }]} value={tab} onChange={setTab} label="أقسام السكن" />
          {tab === "history" ? <History org={org} canExport={d.housing.export} /> : <Props org={org} d={d} />}
        </>}
    </>
  );
};

export const HrHousing: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <HrPage<Ext> title="السكن" subtitle="التسكين والنقل والإخلاء بتاريخ سريان، والسجل المغلق لا يُعدّل. لا تتجاوز وحدة سعتها." onBack={onBack} load={extList} locked={(c) => !c.hr} allowed={() => true}>
    {(d, reload, org) => <Body org={org} d={d} reload={reload} />}
  </HrPage>
);
