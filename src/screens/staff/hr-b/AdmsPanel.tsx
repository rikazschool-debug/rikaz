// لوحة جسر ZKTeco (ADMS): نسخة من components/hr/adms-bridge.tsx. تربط مواقع الجسر بالفروع أو المواقع الإدارية،
// وتربط الجهاز القديم صراحةً، وتطابق أرقام الجهاز بالموظفين، وتعرض الحركات الخام. «مزامنة الآن» دالة خادم في الويب فلا تُبنى هنا.
import React, { useState } from "react";
import { View } from "react-native";
import { UserCheck } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { rpc, LTR } from "../../../api/staff-hr-b";
import { dtm } from "./labels";
import { Block, Hint, Pick, TextField, useLoad } from "./kit";
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lz";

type Site = { id: string; name: string; mode: string; active: boolean; removed: boolean; school_id: string | null; admin_site_id: string | null; linked_at: string | null };
type Dev = { id: string; site_id: string; name: string; serial_no: string; model: string; active: boolean; removed: boolean; last_contact_at: string | null; last_punch_at: string | null; legacy_device_id: string | null; unmatched: number; pins: number };
type Overview = {
  bound: boolean; bridge_org_id: string | null; cursor: number | null; last_health_at: string | null; last_sync_at: string | null; last_sync_items: number | null;
  last_error: string | null; last_error_at: string | null; processing_enabled: boolean; states: Record<string, number>;
  schools: { id: string; name: string }[]; admin_sites: { id: string; name: string; is_active: boolean }[];
  legacy_devices: { id: string; name: string; serial_no: string | null; linked: boolean }[]; sites: Site[]; devices: Dev[];
};
type RawEvents = { total: number; rows: { event_id: string; device_name: string; device_pin: string; raw_device_time: string; received_at: string; state: string; receipt_id: string; quality: string }[] };
type Unm = { pin: string; count: number; first_at: string; last_at: string; suggest: { id: string; name: string; employee_no: string } | null };
type Pin = { pin: string; employee_id: string; employee: string; employee_no: string };
type Emp = { id: string; full_name: string; employee_no: string };

const STATE: Record<string, string> = lz({ stored: "§w11.309", device_unknown: "§w11.310", withdrawn: "§w11.311", site_unlinked: "§w11.312", unmatched: "§w11.313", employee_review: "§w11.314", time_review: "§w11.315", processed: "§w11.316" });
const notInstalled = (e: unknown) => (e as { code?: string } | null)?.code === "PGRST202";
const state = (active: boolean, removed: boolean) => (removed ? tr("w11.311") : active ? tr("w11.317") : tr("w11.318"));

const DevicePins: React.FC<{ org: string; d: Dev; school: string | null; reload: () => void }> = ({ org, d, school, reload }) => {
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Record<string, string>>({});
  const unm = useLoad(() => (open ? rpc<Unm[]>("adms_unmatched_list", { _device: d.id }) : Promise.resolve([] as Unm[])), [open, d.id]);
  const pins = useLoad(() => (open ? rpc<Pin[]>("adms_pins_list", { _device: d.id }) : Promise.resolve([] as Pin[])), [open, d.id]);
  const emps = useLoad(() => (open ? rpc<Emp[]>("hr_employee_list", { _org: org, _school: school, _q: null, _status: "active" }) : Promise.resolve([] as Emp[])), [open, org, school]);
  const again = () => { unm.reload(); pins.reload(); reload(); };
  const opts = [{ value: "", label: tr("w11.319") }, ...(emps.data ?? []).map((e) => ({ value: e.id, label: `${e.full_name} (${e.employee_no})` }))];
  return (
    <View style={{ gap: 8 }}>
      {ask.node}{node}
      <StaffActions><StaffBtn title={open ? tr("w11.320") : tr("w11.321", { pins: d.pins })} variant="ghost" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? <>
        <AppText weight="bold" style={{ fontSize: 12 }}>{tr("w11.322")}</AppText>
        {(unm.data ?? []).length === 0 ? <Hint>{tr("w11.323")}</Hint> : (unm.data ?? []).map((u) => (
          <View key={u.pin} style={{ gap: 6 }}>
            <Hint>{tr("w11.324", { p0: LTR(u.pin), count: u.count, p2: dtm(u.last_at) })}</Hint>
            <Pick label={tr("w11.325", { pin: u.pin })} value={pick[u.pin] ?? ""} onChange={(v) => setPick({ ...pick, [u.pin]: v })} options={opts} />
            <StaffActions>
              {u.suggest && !pick[u.pin] ? <StaffBtn title={tr("w11.326", { name: u.suggest.name, employee_no: u.suggest.employee_no })} variant="secondary" onPress={() => setPick({ ...pick, [u.pin]: u.suggest!.id })} /> : null}
              <StaffBtn title={tr("w11.327")} disabled={busy || !pick[u.pin]} onPress={() => run(() => rpc("adms_pin_link", { _device: d.id, _pin: u.pin, _emp: pick[u.pin] }), tr("w11.328"), again)} />
            </StaffActions>
          </View>
        ))}
        <AppText weight="bold" style={{ fontSize: 12 }}>{tr("w11.329")}</AppText>
        {(pins.data ?? []).length === 0 ? <Hint>{tr("w11.330")}</Hint> : (pins.data ?? []).map((p) => (
          <View key={p.pin} style={{ gap: 4 }}>
            <Hint>{`#${LTR(p.pin)} ${p.employee}`}</Hint>
            <StaffActions><StaffBtn title={tr("w11.331")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("w11.332", { pin: p.pin }), tr("w11.333"), tr("w11.331"))) await run(() => rpc("adms_pin_unlink", { _device: d.id, _pin: p.pin }), tr("w11.334"), again); }} /></StaffActions>
          </View>
        ))}
      </> : null}
    </View>
  );
};

export const AdmsPanel: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => rpc<Overview>("adms_overview", { _org: org }), [org]);
  const [page, setPage] = useState(0);
  const raw = useLoad(() => (q.data ? rpc<RawEvents>("adms_events_list", { _org: org, _device: null, _offset: page * 30, _limit: 30 }) : Promise.resolve(null as unknown as RawEvents)), [org, page, !!q.data]);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const [adm, setAdm] = useState("");
  if (q.error) {
    return <Block title={tr("w11.335")}>
      <Hint>{notInstalled(q.error) ? tr("w11.336") : tr("w11.337")}</Hint>
    </Block>;
  }
  const o = q.data;
  if (!o) return <Hint>{tr("w11.338")}</Hint>;
  const siteName = (id: string) => o.sites.find((s) => s.id === id)?.name ?? tr("w11.339");
  const total = raw.data?.total ?? 0;
  return (
    <Block title={tr("w11.335")} desc={tr("w11.340")}>
      {ask.node}{node}
      <Hint>{tr("w11.341", { p0: LTR(o.bridge_org_id ?? tr("w11.342")) })}</Hint>
      <Hint>{tr("w11.343", { p0: o.last_sync_at ? tr("w11.344", { p0: dtm(o.last_sync_at), p1: o.last_sync_items ?? 0, p2: LTR(o.cursor) }) : "—" })}</Hint>
      <Hint tone={o.last_error ? "danger" : "muted"}>{tr("w11.345", { p0: o.last_error ? `${LTR(o.last_error)} · ${o.last_error_at ? dtm(o.last_error_at) : ""}` : tr("w11.346") })}</Hint>
      <Hint>{tr("w11.347", { p0: o.processing_enabled ? tr("w11.348") : tr("w11.349") })}</Hint>
      {Object.keys(o.states).length > 0 ? <Hint>{Object.entries(o.states).map(([k, n]) => `${STATE[k] ?? k}: ${n}`).join(" · ")}</Hint> : null}

      <AppText weight="bold" style={{ fontSize: 13 }}>{tr("w11.350")}</AppText>
      {o.sites.length === 0 ? <Hint>{tr("w11.351")}</Hint> : o.sites.map((s) => (
        <StaffRow key={s.id} icon={UserCheck} title={s.name} chips={[{ label: state(s.active, s.removed), tone: s.removed ? "muted" : s.active ? "mint" : "amber" }]}>
          <Pick label={tr("w11.352", { name: s.name })} value={s.school_id ? "s:" + s.school_id : s.admin_site_id ? "a:" + s.admin_site_id : ""}
            options={[{ value: "", label: tr("w11.353") }, ...o.schools.map((x) => ({ value: "s:" + x.id, label: tr("w11.354", { name: x.name }) })), ...o.admin_sites.filter((x) => x.is_active).map((x) => ({ value: "a:" + x.id, label: tr("w11.355", { name: x.name }) }))]}
            onChange={async (v) => {
              if (busy || !(await ask.confirm(tr("w11.356")))) return;
              await run(() => rpc("adms_site_link", { _site: s.id, _school: v.startsWith("s:") ? v.slice(2) : null, _admin_site: v.startsWith("a:") ? v.slice(2) : null }), tr("w11.357"), q.reload);
            }} />
        </StaffRow>
      ))}
      <TextField label={tr("w11.358")} value={adm} onChangeText={setAdm} />
      <StaffActions><StaffBtn title={tr("w11.359")} variant="secondary" disabled={busy || !adm.trim()} onPress={async () => { if (await run(() => rpc("adms_admin_site_save", { _org: org, _id: null, _name: adm, _active: true }), tr("w11.360"), q.reload)) setAdm(""); }} /></StaffActions>

      <AppText weight="bold" style={{ fontSize: 13 }}>{tr("w11.361")}</AppText>
      {o.devices.length === 0 ? <Hint>{tr("w11.362")}</Hint> : o.devices.map((d) => (
        <StaffRow key={d.id} icon={UserCheck} title={d.name}
          chips={[{ label: state(d.active, d.removed), tone: d.removed ? "muted" : d.active ? "mint" : "amber" }, ...(d.unmatched > 0 ? [{ label: tr("w11.363", { unmatched: d.unmatched }), tone: "amber" as const }] : [])]}
          lines={[`SN: ${LTR(d.serial_no)}`, tr("w11.364", { p0: siteName(d.site_id) }), tr("w11.365", { p0: d.last_contact_at ? dtm(d.last_contact_at) : "—" }), tr("w11.366", { p0: d.last_punch_at ? dtm(d.last_punch_at) : "—" })]}>
          <Pick label={tr("w11.367")} value={d.legacy_device_id ?? ""}
            options={[{ value: "", label: tr("w11.368") }, ...o.legacy_devices.filter((x) => !x.linked || x.id === d.legacy_device_id).map((x) => ({ value: x.id, label: `${x.name}${x.serial_no ? ` (${x.serial_no})` : ""}` }))]}
            onChange={async (v) => {
              if (busy || !(await ask.confirm(v ? tr("w11.369") : tr("w11.370")))) return;
              await run(() => rpc("adms_device_legacy_link", { _device: d.id, _legacy: v || null }), tr("w11.371"), q.reload);
            }} />
          <DevicePins org={org} d={d} school={o.sites.find((s) => s.id === d.site_id)?.school_id ?? null} reload={q.reload} />
        </StaffRow>
      ))}

      <AppText weight="bold" style={{ fontSize: 13 }}>{tr("w11.372")}</AppText>
      <Hint>{tr("w11.373")}</Hint>
      {raw.error ? <Hint tone="danger">{tr("w11.374")}</Hint> : !raw.data ? <Hint>{tr("w11.375")}</Hint> : raw.data.rows.length === 0 ? <Hint>{tr("w11.376")}</Hint> : raw.data.rows.map((e) => (
        <StaffRow key={e.event_id} icon={UserCheck} title={`${e.device_name} · #${LTR(e.device_pin)}`}
          lines={[tr("w11.377", { p0: LTR(e.raw_device_time) }), tr("w11.378", { p0: dtm(e.received_at) }), tr("w11.379", { p0: STATE[e.state] ?? e.state }), tr("w11.380", { p0: LTR(e.receipt_id) })]} />
      ))}
      <Hint>{tr("w11.381", { total, p1: page + 1 })}</Hint>
      <StaffActions>
        <StaffBtn title={tr("w11.382")} variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)} />
        <StaffBtn title={tr("w11.383")} variant="secondary" disabled={(page + 1) * 30 >= total} onPress={() => setPage(page + 1)} />
      </StaffActions>
    </Block>
  );
};
