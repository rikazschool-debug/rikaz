// Ops (ws/14): buses fleet tab — native mirror of web BusesTab + BusForm (maintenance/requests.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useLoad } from "../../../hooks/useLoad";
import { mtBusLog, mtBusSave, mtBusSetResponsible, mtBusSetStatus, mtBuses, peoplePick, type MtMe, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { Bus, OpEmpty, OpPanel, dd, dt } from "./shared";
import { BUS_STATUS, BUS_TONE, DOC } from "./mt-shared";
import { SSearch } from "../../../components/student/SKit";

export function MtBusesTab({ orgId, me }: { orgId: string; me: MtMe }) {
  const q = useLoad(() => mtBuses(orgId), [orgId]);
  const fleetSchools = me.caps?.bus.fleet ?? [];
  const [edit, setEdit] = useState<Row | null>(null);
  const [log, setLog] = useState<string | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();

  if (edit) return <MtBusForm bus={edit} schools={fleetSchools} orgId={orgId} owner={!!me.owner} onDone={() => { setEdit(null); q.reload(); }} />;

  const setStatus = async (b: Row, s: string) => {
    const note = await ask.askText({ title: s === "available" ? "نتيجة الفحص قبل إعادة الباص للخدمة" : "سبب تغيير حالة الباص", required: true });
    if (note) await run(() => mtBusSetStatus(b.id, s, note), "حُدّثت حالة الباص", q.reload);
  };

  return (
    <View style={{ gap: 10 }}>
      {node}
      <View style={st.intro}>
        <Bus size={20} color={T.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>الباصات</AppText>
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 17 }}>البيانات الأساسية اللازمة لطلبات الصيانة فقط، وحالة كل باص التشغيلية والصيانة القادمة.</AppText>
        </View>
        {fleetSchools.length > 0 ? <Button title="إضافة باص" onPress={() => setEdit({})} /> : null}
      </View>
      {q.error ? <Notice tone="error">تعذّر تحميل الباصات</Notice> : null}
      {!q.loading && !q.error && !(q.data ?? []).length ? (
        <OpEmpty title="لا توجد باصات مسجلة" hint="يضيف باصات الفرع من مُنح صلاحية إدارة بيانات الباصات." />
      ) : (
        <StaffList loading={q.loading} error={q.error} rows={q.data ?? []} emptyTitle="" onRetry={q.reload} render={(b: Row) => (
          <View key={b.id}>
            <StaffRow icon={Bus} tone={b.service_due ? "danger" : "mint"} title={b.code}
              lines={[
                b.plate ?? null,
                `${b.school} · العداد ${b.odometer ?? "—"}`,
                `الصيانة القادمة: ${[b.next_service_date && dd(b.next_service_date), b.next_service_km && `${b.next_service_km} كم`].filter(Boolean).join(" / ") || "—"}`,
                `الفحص الدوري: ${b.inspection_date ? `${dd(b.inspection_date)} ${DOC[b.inspection_state] ?? ""}` : "—"} · الترخيص: ${b.license_expiry ? `${dd(b.license_expiry)} ${DOC[b.license_state] ?? ""}` : "—"}`,
                `طلبات مفتوحة: ${b.open_requests ?? 0}`,
              ]}
              chips={[{ label: BUS_STATUS[b.op_status] ?? b.op_status, tone: BUS_TONE[b.op_status] ?? "muted" }, ...(b.service_due ? [{ label: "مستحقة", tone: "danger" as const }] : [])]}>
              <StaffActions>
                {b.can_fleet ? <Button title="تعديل" variant="ghost" onPress={() => setEdit(b)} /> : null}
                {b.can_fleet && b.op_status !== "available" ? <Button title="إعادة للخدمة" variant="secondary" disabled={busy} onPress={() => void setStatus(b, "available")} /> : null}
                {b.can_fleet && b.op_status === "available" ? <Button title="إيقاف" variant="ghost" disabled={busy} onPress={() => void setStatus(b, "stopped")} /> : null}
                <Button title={log === b.id ? "إخفاء السجل" : "السجل"} variant="ghost" onPress={() => setLog(log === b.id ? null : b.id)} />
              </StaffActions>
            </StaffRow>
            {log === b.id ? <MtBusLog bus={b.id} /> : null}
          </View>
        )} />
      )}
      {ask.node}
    </View>
  );
}

function MtBusLog({ bus }: { bus: string }) {
  const q = useLoad(() => mtBusLog(bus), [bus]);
  return (
    <OpPanel title="سجل الباص">
      {q.loading ? <AppText variant="micro" color={T.text2}>جارٍ التحميل…</AppText> : (q.data ?? []).map((l, i) => (
        <AppText key={i} style={{ fontSize: 12.5, lineHeight: 19 }}>
          {dt(l.at)} — {l.actor}: {l.action === "return_to_service" ? "إعادة للخدمة" : l.action === "status" ? `الحالة: ${BUS_STATUS[l.after?.op_status] ?? ""}` : l.action === "create" ? "إضافة" : l.action === "responsible" ? "تغيير مسؤول المركبة" : "تعديل البيانات"}{l.note ? ` (${l.note})` : ""}
        </AppText>
      ))}
    </OpPanel>
  );
}

function MtBusForm({ bus, schools, orgId, owner, onDone }: { bus: Row; schools: { id: string; name: string }[]; orgId: string; owner: boolean; onDone: () => void }) {
  const [d, setD] = useState<Row>({ ...bus, school: bus.school_id ?? schools[0]?.id });
  const [respQ, setRespQ] = useState("");
  const [resp, setResp] = useState<{ id: string | null; name: string | null }>({ id: bus.responsible_user ?? null, name: bus.responsible ?? null });
  const people = useLoad(() => (owner && bus.id && respQ.trim() ? peoplePick({ purpose: "resp", school: bus.school_id ?? null, org: orgId, q: respQ.trim() }) : Promise.resolve([] as Row[])), [respQ, owner, bus.id, bus.school_id, orgId]);
  const { busy, run, node } = useRunner();
  const set = (k: string, v: unknown) => setD((x: Row) => ({ ...x, [k]: v }));
  const save = () =>
    run(async () => {
      if (bus.odometer != null && d.odometer !== "" && d.odometer != null && Number(d.odometer) < Number(bus.odometer)) throw new Error(`قراءة العداد لا تقل عن آخر قراءة (${bus.odometer})`);
      const data = { code: d.code, plate: d.plate, model: d.model, capacity: d.capacity ?? "", odometer: d.odometer ?? "", next_service_date: d.next_service_date ?? "", next_service_km: d.next_service_km ?? "", inspection_date: d.inspection_date ?? "", license_expiry: d.license_expiry ?? "", notes: d.notes, active: d.active ?? true };
      await mtBusSave(bus.id ?? null, d.school, data);
    }, "حُفظ الباص", onDone);
  const setUser = (user: string | null, name?: string | null) =>
    run(() => mtBusSetResponsible(bus.id, user), user ? "حُفظ المسؤول" : "أُزيل المسؤول", () => setResp({ id: user, name: name ?? null }));
  return (
    <OpPanel title={bus.id ? `تعديل الباص ${bus.code}` : "إضافة باص"}>
      {node}
      {!bus.id && schools.length > 1 ? (
        <View style={{ gap: 4 }}>
          <AppText variant="label" color={T.ink}>الفرع</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {schools.map((s) => <Button key={s.id} title={s.name} variant={d.school === s.id ? "primary" : "secondary"} onPress={() => set("school", s.id)} />)}
          </View>
        </View>
      ) : null}
      <TextField label="رقم الباص" value={d.code ?? ""} onChangeText={(v) => set("code", v)} />
      <TextField label="اللوحة" value={d.plate ?? ""} onChangeText={(v) => set("plate", v)} />
      <TextField label="الطراز" value={d.model ?? ""} onChangeText={(v) => set("model", v)} />
      <TextField label="السعة" value={d.capacity != null ? String(d.capacity) : ""} onChangeText={(v) => set("capacity", v)} keyboardType="numeric" />
      <TextField label={bus.odometer != null ? `قراءة العداد (آخر قراءة ${bus.odometer} — لا تقل عنها)` : "قراءة العداد"} value={d.odometer != null ? String(d.odometer) : ""} onChangeText={(v) => set("odometer", v)} keyboardType="numeric" />
      <DateField label="تاريخ الصيانة القادمة" value={d.next_service_date ?? ""} onChange={(v) => set("next_service_date", v)} />
      <TextField label="عداد الصيانة القادمة (كم)" value={d.next_service_km != null ? String(d.next_service_km) : ""} onChangeText={(v) => set("next_service_km", v)} keyboardType="numeric" />
      <DateField label="تاريخ الفحص الدوري القادم" value={d.inspection_date ?? ""} onChange={(v) => set("inspection_date", v)} />
      <DateField label="تاريخ انتهاء الترخيص" value={d.license_expiry ?? ""} onChange={(v) => set("license_expiry", v)} />
      <TextField label="ملاحظات" value={d.notes ?? ""} onChangeText={(v) => set("notes", v)} />
      {owner && bus.id ? (
        <View style={st.resp}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>مسؤول المركبة</AppText>
            <AppText color={resp.id ? T.ink : T.text2} style={{ fontSize: 13 }}>{resp.id ? resp.name ?? "—" : "غير محدد"}</AppText>
            {resp.id ? <Button title="إزالة" variant="ghost" disabled={busy} onPress={() => void setUser(null)} /> : null}
          </View>
          <AppText variant="micro" color={T.text2}>يُستخدم في قواعد الأتمتة عند اختيار «المسؤول المرتبط بالسجل»، ويُسجَّل كل تغيير.</AppText>
          <SSearch value={respQ} onChange={setRespQ} placeholder="ابحث عن الموظف" label="اختيار مسؤول المركبة" />
          {(people.data ?? []).map((p) => (
            <Button key={p.user_id ?? p.id} title={`${p.full_name ?? p.name}${p.label ? ` — ${p.label}` : ""}`} variant="ghost" disabled={busy} onPress={() => void setUser(p.user_id ?? p.id, p.full_name ?? p.name)} />
          ))}
        </View>
      ) : null}
      <StaffActions>
        <Button title="حفظ" disabled={busy} onPress={() => void save()} />
        <Button title="إلغاء" variant="ghost" onPress={onDone} />
      </StaffActions>
    </OpPanel>
  );
}

const st = StyleSheet.create({
  intro: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: T.hairline, padding: 14 },
  resp: { backgroundColor: T.well, borderRadius: 14, padding: 12, gap: 8 },
});
