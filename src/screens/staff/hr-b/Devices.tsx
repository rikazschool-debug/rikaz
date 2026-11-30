// أجهزة الحضور: بطاقات الأجهزة (المسار السابق) ولوحة جسر ZKTeco (ADMS). نفس RPC الويب (att-devices.tsx و adms-bridge.tsx)
// وتظهر ضمن «مصادر التسجيل» لمن لديه setup.can_edit. الأسرار تُعرض مرة واحدة داخل نافذة ولا تُخزَّن ولا تُسجَّل.
// مزامنة «مزامنة الآن» في الويب دالة خادم وليست RPC، فلا تُبنى هنا.
import React, { useState } from "react";
import { View } from "react-native";
import { UserCheck } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { rpc, LTR, type AttDevice } from "../../../api/staff-hr-b";
import { dtm } from "./labels";
import { Block, FormSheet, Hint, Pick, TextField, useLoad } from "./kit";
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lz";

type Dev = AttDevice & { device_seen?: string | null; last_punch_at?: string | null; last_received_at?: string | null; secret_rotated_at?: string | null; unmatched?: number };
type School = { id: string; name: string };
type Emp = { id: string; full_name: string; employee_no: string };
type Secret = { id: string; secret: string; sn?: string };

const SecretSheet: React.FC<{ s: Secret | null; msg: string; onClose: () => void }> = ({ s, msg, onClose }) => (
  <FormSheet open={!!s} title={tr("w11.566")} desc={msg} submitLabel={tr("w11.60")} onClose={onClose} onSubmit={onClose}>
    {s ? (
      <View style={{ gap: 6 }}>
        <AppText selectable style={{ writingDirection: "ltr", textAlign: "left", fontSize: 13, lineHeight: 20 }}>{`DEVICE_ID=${s.id}\nDEVICE_SECRET=${s.secret}${s.sn !== undefined ? `\nDEVICE_SN=${s.sn || "?"}` : ""}`}</AppText>
      </View>
    ) : null}
  </FormSheet>
);

const connLabel = (d: Dev): string => {
  if (!d.is_active) return tr("w11.567");
  if (!d.serial_no || !d.school_id) return tr("w11.568");
  if (!d.last_seen_at) return tr("w11.569");
  return Date.now() - new Date(d.last_seen_at).getTime() < 5 * 60_000 ? tr("w11.570") : tr("w11.571");
};

type Unm = { pin: string; reason: "unknown_pin" | "other_school" | "inactive"; count: number; first_at: string; last_at: string };
type Pin = { pin: string; employee_id: string; employee: string; employee_no: string };
const REASON = lz({ unknown_pin: "§w11.572", other_school: "§w11.573", inactive: "§w11.574" });

const empOptions = (e: Emp[] | null | undefined) => [{ value: "", label: tr("w11.319") }, ...(e ?? []).map((x) => ({ value: x.id, label: `${x.full_name} (${x.employee_no})` }))];

const LegacyCard: React.FC<{ org: string; d: Dev; schools: School[]; reload: () => void; onSecret: (s: Secret) => void }> = ({ org, d, schools, reload, onSecret }) => {
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const [cfg, setCfg] = useState<{ school: string; sn: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Record<string, string>>({});
  const unm = useLoad(() => (open ? rpc<Unm[]>("hr_att_unmatched_list", { _dev: d.id }) : Promise.resolve([] as Unm[])), [open, d.id]);
  const pins = useLoad(() => (open ? rpc<Pin[]>("hr_att_device_pins_list", { _dev: d.id }) : Promise.resolve([] as Pin[])), [open, d.id]);
  const emps = useLoad(() => (open ? rpc<Emp[]>("hr_employee_list", { _org: org, _school: d.school_id ?? null, _q: null, _status: "active" }) : Promise.resolve([] as Emp[])), [open, org, d.school_id]);
  const again = () => { unm.reload(); pins.reload(); reload(); };
  return (
    <>
      {ask.node}{node}
      <StaffRow icon={UserCheck} title={d.name} chips={[{ label: connLabel(d), tone: connLabel(d) === tr("w11.570") ? "mint" : "amber" }]}
        lines={[
          d.unmatched ? tr("w11.363", { unmatched: d.unmatched }) : "",
          tr("w11.575", { p0: d.last_seen_at ? dtm(d.last_seen_at) : "—" }),
          tr("w11.576", { p0: d.device_seen ? dtm(d.device_seen) : "—" }),
          tr("w11.577", { p0: d.last_punch_at ? dtm(d.last_punch_at) : "—" }),
          tr("w11.578", { p0: d.school ?? "—", p1: LTR(d.serial_no ?? "—") }),
          !d.secret_rotated_at ? "" : tr("w11.579", { p0: dtm(d.secret_rotated_at) }),
        ].filter(Boolean)}>
        <StaffActions>
          <StaffBtn title={d.is_active ? tr("w11.522") : tr("w11.523")} variant="ghost" disabled={busy} onPress={() => run(() => rpc("hr_att_device_toggle", { _id: d.id, _active: !d.is_active }), d.is_active ? tr("w11.580") : tr("w11.581"), reload)} />
          <StaffBtn title={tr("w11.582")} variant="secondary" onPress={() => setCfg({ school: d.school_id ?? "", sn: d.serial_no ?? "" })} />
          <StaffBtn title={tr("w11.583")} variant="secondary" disabled={busy} onPress={async () => {
            if (!(await ask.confirm(tr("w11.584"), tr("w11.585"), tr("w11.586")))) return;
            let r: Secret | null = null;
            if (await run(async () => { r = await rpc<Secret>("hr_att_device_rotate", { _id: d.id }); }, tr("w11.587"), reload) && r) onSecret({ ...(r as Secret), sn: d.serial_no ?? "" });
          }} />
          <StaffBtn title={open ? tr("w11.588") : tr("w11.589")} variant="ghost" onPress={() => setOpen(!open)} />
        </StaffActions>
        {open ? (
          <View style={{ gap: 8 }}>
            <AppText weight="bold" style={{ fontSize: 12 }}>{tr("w11.590")}</AppText>
            {(unm.data ?? []).length === 0 ? <Hint>{tr("w11.591")}</Hint> : (unm.data ?? []).map((u) => (
              <View key={u.pin} style={{ gap: 6 }}>
                <Hint>{tr("w11.592", { p0: LTR(u.pin), p1: REASON[u.reason], count: u.count, p3: dtm(u.last_at) })}</Hint>
                <Pick label={tr("w11.325", { pin: u.pin })} value={pick[u.pin] ?? ""} onChange={(v) => setPick({ ...pick, [u.pin]: v })} options={empOptions(emps.data)} />
                <StaffActions>
                  <StaffBtn title={tr("w11.593")} disabled={busy || !pick[u.pin]} onPress={() => run(async () => { const r = await rpc<{ moved: number }>("hr_att_pin_link", { _dev: d.id, _pin: u.pin, _emp: pick[u.pin] }); setPick({ ...pick, [u.pin]: "" }); return r; }, tr("w11.594"), again)} />
                  <StaffBtn title={tr("w11.595")} variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("w11.596"), required: true }); if (r) await run(() => rpc("hr_att_unmatched_dismiss", { _dev: d.id, _pin: u.pin, _reason: r }), tr("w11.597"), again); }} />
                </StaffActions>
              </View>
            ))}
            <AppText weight="bold" style={{ fontSize: 12 }}>{tr("w11.598")}</AppText>
            {(pins.data ?? []).length === 0 ? <Hint>{tr("w11.599")}</Hint> : (pins.data ?? []).map((p) => (
              <View key={p.pin} style={{ gap: 4 }}>
                <Hint>{`#${LTR(p.pin)} ← ${p.employee}`}</Hint>
                <StaffActions><StaffBtn title={tr("w11.600")} variant="ghost" disabled={busy} onPress={() => run(() => rpc("hr_att_pin_unlink", { _dev: d.id, _pin: p.pin }), tr("w11.334"), again)} /></StaffActions>
              </View>
            ))}
          </View>
        ) : null}
      </StaffRow>
      <FormSheet open={!!cfg} title={tr("w11.601")} onClose={() => setCfg(null)} busy={busy} canSubmit={!!cfg}
        onSubmit={async () => { if (cfg && (await run(() => rpc("hr_att_device_config", { _id: d.id, _school: cfg.school || null, _serial: cfg.sn }), tr("w11.602"), reload))) setCfg(null); }}>
        {cfg ? <>
          <Pick label={tr("w11.451")} value={cfg.school} onChange={(v) => setCfg({ ...cfg, school: v })} options={[{ value: "", label: tr("w11.528") }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} />
          <TextField label={tr("w11.603")} value={cfg.sn} onChangeText={(v) => setCfg({ ...cfg, sn: v.toUpperCase() })} autoCapitalize="characters" />
        </> : null}
      </FormSheet>
    </>
  );
};

/** إضافة جهاز (المسار السابق) + بطاقات الأجهزة. */
export const LegacyDevices: React.FC<{ org: string; devices: Dev[]; schools: School[]; reload: () => void }> = ({ org, devices, schools, reload }) => {
  const { busy, run, node } = useRunner();
  const [name, setName] = useState("");
  const [school, setSchool] = useState("");
  const [secret, setSecret] = useState<Secret | null>(null);
  return (
    <>
      <Block title={tr("w11.604")} desc={tr("w11.605")}>
        {node}
        <TextField label={tr("w11.606")} value={name} onChangeText={setName} />
        <Pick label={tr("w11.607")} value={school} onChange={setSchool} options={[{ value: "", label: tr("w11.608") }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} />
        <StaffActions>
          <StaffBtn title={tr("w11.609")} disabled={busy || !name.trim()} onPress={async () => {
            let r: Secret | null = null;
            if (await run(async () => { r = await rpc<Secret>("hr_att_device_save", { _org: org, _school: school || null, _name: name }); }, tr("w11.610"), reload) && r) { setSecret(r); setName(""); }
          }} />
        </StaffActions>
        {devices.map((x) => <LegacyCard key={x.id} org={org} d={x} schools={schools} reload={reload} onSecret={setSecret} />)}
      </Block>
      <SecretSheet s={secret} msg={secret?.sn === undefined ? tr("w11.611") : tr("w11.612")} onClose={() => setSecret(null)} />
    </>
  );
};
