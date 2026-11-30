// Ops (ws/14): buses fleet tab — native mirror of web BusesTab + BusForm (maintenance/requests.tsx).
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useLoad } from "../../../hooks/useLoad";
import { mtBusLog, mtBusSave, mtBusSetResponsible, mtBusSetStatus, mtBuses, peoplePick, type MtMe, type Row } from "../../../api/staff-ops";
import { Bus, OpEmpty, OpPanel } from "./shared";
import { BUS_STATUS, BUS_TONE, DOC } from "./mt-shared";
import { SSearch } from "../../../components/student/SKit";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const dt = (d?: string | null) => d ? fmtDate(d, { calendar: "gregory", dateStyle: "medium", timeStyle: "short" }) : "—";
const dd = (d?: string | null) => d ? fmtDate(d.length === 10 ? d + "T12:00:00" : d, { calendar: "gregory", year: "numeric", month: "numeric", day: "numeric" }) : "—";

export function MtBusesTab({ orgId, me }: { orgId: string; me: MtMe }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const q = useLoad(() => mtBuses(orgId), [orgId]);
  const fleetSchools = me.caps?.bus.fleet ?? [];
  const [edit, setEdit] = useState<Row | null>(null);
  const [log, setLog] = useState<string | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();

  if (edit) return <MtBusForm bus={edit} schools={fleetSchools} orgId={orgId} owner={!!me.owner} onDone={() => { setEdit(null); q.reload(); }} />;

  const setStatus = async (b: Row, s: string) => {
    const note = await ask.askText({ title: s === "available" ? tr("wp2.mtBus.1") : tr("wp2.mtBus.2"), required: true });
    if (note) await run(() => mtBusSetStatus(b.id, s, note), tr("wp2.mtBus.3"), q.reload);
  };

  return (
    <View style={{ gap: 10 }}>
      {node}
      <View style={st.intro}>
        <Bus size={20} color={th.x.link} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 15 }}>{tr("wp2.mtBus.38")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 17 }}>{tr("wp2.mtBus.39")}</AppText>
        </View>
        {fleetSchools.length > 0 ? <Button title={tr("wp2.mtBus.4")} onPress={() => setEdit({})} /> : null}
      </View>
      {q.error ? <Notice tone="error">{tr("wp2.mtBus.40")}</Notice> : null}
      {!q.loading && !q.error && !(q.data ?? []).length ? (
        <OpEmpty title={tr("wp2.mtBus.5")} hint={tr("wp2.mtBus.6")} />
      ) : (
        <StaffList loading={q.loading} error={q.error} rows={q.data ?? []} emptyTitle="" onRetry={q.reload} render={(b: Row) => (
          <View key={b.id}>
            <StaffRow icon={Bus} tone={b.service_due ? "danger" : "mint"} title={b.code}
              lines={[
                b.plate ?? null,
                tr("wp2.mtBus.7", { p0: b.school, p1: b.odometer ?? "—" }),
                tr("wp2.mtBus.8", { p0: [b.next_service_date && dd(b.next_service_date), b.next_service_km && tr("wp2.mtBus.37", { p0: b.next_service_km })].filter(Boolean).join(" / ") || "—" }),
                tr("wp2.mtBus.9", { p0: b.inspection_date ? `${dd(b.inspection_date)} ${DOC[b.inspection_state] ?? ""}` : "—", p1: b.license_expiry ? `${dd(b.license_expiry)} ${DOC[b.license_state] ?? ""}` : "—" }),
                tr("wp2.mtBus.10", { p0: b.open_requests ?? 0 }),
              ]}
              chips={[{ label: BUS_STATUS[b.op_status] ?? b.op_status, tone: BUS_TONE[b.op_status] ?? "muted" }, ...(b.service_due ? [{ label: tr("wp2.mtBus.11"), tone: "danger" as const }] : [])]}>
              <StaffActions>
                {b.can_fleet ? <Button title={tr("wp2.wa.79")} variant="ghost" onPress={() => setEdit(b)} /> : null}
                {b.can_fleet && b.op_status !== "available" ? <Button title={tr("wp2.mtBus.12")} variant="secondary" disabled={busy} onPress={() => void setStatus(b, "available")} /> : null}
                {b.can_fleet && b.op_status === "available" ? <Button title={tr("wp2.auSh.45")} variant="ghost" disabled={busy} onPress={() => void setStatus(b, "stopped")} /> : null}
                <Button title={log === b.id ? tr("wp2.mtBus.13") : tr("wp2.auRun.27")} variant="ghost" onPress={() => setLog(log === b.id ? null : b.id)} />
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
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const q = useLoad(() => mtBusLog(bus), [bus]);
  return (
    <OpPanel title={tr("wp2.mtBus.14")}>
      {q.loading ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.88")}</AppText> : (q.data ?? []).map((l, i) => (
        <AppText key={i} style={{ fontSize: 12.5, lineHeight: 19 }}>
          {dt(l.at)} — {l.actor}: {l.action === "return_to_service" ? tr("wp2.mtBus.12") : l.action === "status" ? tr("wp2.auRun.7", { p0: BUS_STATUS[l.after?.op_status] ?? "" }) : l.action === "create" ? tr("wp2.mtBus.15") : l.action === "responsible" ? tr("wp2.mtBus.16") : tr("wp2.mtBus.17")}{l.note ? ` (${l.note})` : ""}
        </AppText>
      ))}
    </OpPanel>
  );
}

function MtBusForm({ bus, schools, orgId, owner, onDone }: { bus: Row; schools: { id: string; name: string }[]; orgId: string; owner: boolean; onDone: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const [d, setD] = useState<Row>({ ...bus, school: bus.school_id ?? schools[0]?.id });
  const [respQ, setRespQ] = useState("");
  const [resp, setResp] = useState<{ id: string | null; name: string | null }>({ id: bus.responsible_user ?? null, name: bus.responsible ?? null });
  const people = useLoad(() => (owner && bus.id && respQ.trim() ? peoplePick({ purpose: "resp", school: bus.school_id ?? null, org: orgId, q: respQ.trim() }) : Promise.resolve([] as Row[])), [respQ, owner, bus.id, bus.school_id, orgId]);
  const { busy, run, node } = useRunner();
  const set = (k: string, v: unknown) => setD((x: Row) => ({ ...x, [k]: v }));
  const save = () =>
    run(async () => {
      if (bus.odometer != null && d.odometer !== "" && d.odometer != null && Number(d.odometer) < Number(bus.odometer)) throw new Error(tr("wp2.mtBus.18", { p0: bus.odometer }));
      const data = { code: d.code, plate: d.plate, model: d.model, capacity: d.capacity ?? "", odometer: d.odometer ?? "", next_service_date: d.next_service_date ?? "", next_service_km: d.next_service_km ?? "", inspection_date: d.inspection_date ?? "", license_expiry: d.license_expiry ?? "", notes: d.notes, active: d.active ?? true };
      await mtBusSave(bus.id ?? null, d.school, data);
    }, tr("wp2.mtBus.19"), onDone);
  const setUser = (user: string | null, name?: string | null) =>
    run(() => mtBusSetResponsible(bus.id, user), user ? tr("wp2.mtBus.20") : tr("wp2.mtBus.21"), () => setResp({ id: user, name: name ?? null }));
  return (
    <OpPanel title={bus.id ? tr("wp2.mtBus.22", { p0: bus.code }) : tr("wp2.mtBus.4")}>
      {node}
      {!bus.id && schools.length > 1 ? (
        <View style={{ gap: 4 }}>
          <AppText variant="label" color={th.s.ink}>{tr("wp2.wa.66")}</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {schools.map((s) => <Button key={s.id} title={s.name} variant={d.school === s.id ? "primary" : "secondary"} onPress={() => set("school", s.id)} />)}
          </View>
        </View>
      ) : null}
      <TextField label={tr("wp2.mtBus.23")} value={d.code ?? ""} onChangeText={(v) => set("code", v)} />
      <TextField label={tr("wp2.mtBus.24")} value={d.plate ?? ""} onChangeText={(v) => set("plate", v)} />
      <TextField label={tr("wp2.mtBus.25")} value={d.model ?? ""} onChangeText={(v) => set("model", v)} />
      <TextField label={tr("wp2.mtBus.26")} value={d.capacity != null ? String(d.capacity) : ""} onChangeText={(v) => set("capacity", v)} keyboardType="numeric" />
      <TextField label={bus.odometer != null ? tr("wp2.mtBus.27", { p0: bus.odometer }) : tr("wp2.mtBus.28")} value={d.odometer != null ? String(d.odometer) : ""} onChangeText={(v) => set("odometer", v)} keyboardType="numeric" />
      <DateField label={tr("wp2.mtBus.29")} value={d.next_service_date ?? ""} onChange={(v) => set("next_service_date", v)} />
      <TextField label={tr("wp2.mtBus.30")} value={d.next_service_km != null ? String(d.next_service_km) : ""} onChangeText={(v) => set("next_service_km", v)} keyboardType="numeric" />
      <DateField label={tr("wp2.mtBus.31")} value={d.inspection_date ?? ""} onChange={(v) => set("inspection_date", v)} />
      <DateField label={tr("wp2.mtBus.32")} value={d.license_expiry ?? ""} onChange={(v) => set("license_expiry", v)} />
      <TextField label={tr("wp2.mqCd.55")} value={d.notes ?? ""} onChangeText={(v) => set("notes", v)} />
      {owner && bus.id ? (
        <View style={st.resp}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.mtBus.41")}</AppText>
            <AppText color={resp.id ? th.s.ink : th.s.text2} style={{ fontSize: 13 }}>{resp.id ? resp.name ?? "—" : tr("wp2.mtBus.33")}</AppText>
            {resp.id ? <Button title={tr("wp2.mtBus.34")} variant="ghost" disabled={busy} onPress={() => void setUser(null)} /> : null}
          </View>
          <AppText variant="micro" color={th.s.text2}>{tr("wp2.mtBus.42")}</AppText>
          <SSearch value={respQ} onChange={setRespQ} placeholder={tr("wp2.mtBus.35")} label={tr("wp2.mtBus.36")} />
          {(people.data ?? []).map((p) => (
            <Button key={p.user_id ?? p.id} title={`${p.full_name ?? p.name}${p.label ? ` — ${p.label}` : ""}`} variant="ghost" disabled={busy} onPress={() => void setUser(p.user_id ?? p.id, p.full_name ?? p.name)} />
          ))}
        </View>
      ) : null}
      <StaffActions>
        <Button title={tr("wp2.wa.55")} disabled={busy} onPress={() => void save()} />
        <Button title={tr("wp2.wa.56")} variant="ghost" onPress={onDone} />
      </StaffActions>
    </OpPanel>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  intro: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: th.s.surface, borderRadius: 20, borderWidth: 1, borderColor: th.s.hairline, padding: 14 },
  resp: { backgroundColor: th.s.well, borderRadius: 14, padding: 12, gap: 8 },
});
