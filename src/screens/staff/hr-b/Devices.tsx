// أجهزة الحضور: بطاقات الأجهزة (المسار السابق) ولوحة جسر ZKTeco (ADMS). نفس RPC الويب (att-devices.tsx و adms-bridge.tsx)
// وتظهر ضمن «مصادر التسجيل» لمن لديه setup.can_edit. الأسرار تُعرض مرة واحدة داخل نافذة ولا تُخزَّن ولا تُسجَّل.
// مزامنة «مزامنة الآن» في الويب دالة خادم وليست RPC، فلا تُبنى هنا.
import React, { useState } from "react";
import { View } from "react-native";
import { UserCheck } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { rpc, dtm, LTR, type AttDevice } from "../../../api/staff-hr-b";
import { Block, FormSheet, Hint, Pick, TextField, useLoad } from "./kit";

type Dev = AttDevice & { device_seen?: string | null; last_punch_at?: string | null; last_received_at?: string | null; secret_rotated_at?: string | null; unmatched?: number };
type School = { id: string; name: string };
type Emp = { id: string; full_name: string; employee_no: string };
type Secret = { id: string; secret: string; sn?: string };

const SecretSheet: React.FC<{ s: Secret | null; msg: string; onClose: () => void }> = ({ s, msg, onClose }) => (
  <FormSheet open={!!s} title="بيانات الربط" desc={msg} submitLabel="تم" onClose={onClose} onSubmit={onClose}>
    {s ? (
      <View style={{ gap: 6 }}>
        <AppText selectable style={{ writingDirection: "ltr", textAlign: "left", fontSize: 13, lineHeight: 20 }}>{`DEVICE_ID=${s.id}\nDEVICE_SECRET=${s.secret}${s.sn !== undefined ? `\nDEVICE_SN=${s.sn || "?"}` : ""}`}</AppText>
      </View>
    ) : null}
  </FormSheet>
);

const connLabel = (d: Dev): string => {
  if (!d.is_active) return "موقوف";
  if (!d.serial_no || !d.school_id) return "غير مكتمل الإعداد";
  if (!d.last_seen_at) return "لم يتصل بعد";
  return Date.now() - new Date(d.last_seen_at).getTime() < 5 * 60_000 ? "متصل" : "منقطع";
};

type Unm = { pin: string; reason: "unknown_pin" | "other_school" | "inactive"; count: number; first_at: string; last_at: string };
type Pin = { pin: string; employee_id: string; employee: string; employee_no: string };
const REASON = { unknown_pin: "رقم غير معروف", other_school: "موظف من مدرسة أخرى", inactive: "ملف غير نشط" };

const empOptions = (e: Emp[] | null | undefined) => [{ value: "", label: "اختر الموظف…" }, ...(e ?? []).map((x) => ({ value: x.id, label: `${x.full_name} (${x.employee_no})` }))];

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
      <StaffRow icon={UserCheck} title={d.name} chips={[{ label: connLabel(d), tone: connLabel(d) === "متصل" ? "mint" : "amber" }]}
        lines={[
          d.unmatched ? `${d.unmatched} رقم غير مطابق` : "",
          `آخر اتصال: ${d.last_seen_at ? dtm(d.last_seen_at) : "—"}`,
          `آخر اتصال بالجهاز نفسه: ${d.device_seen ? dtm(d.device_seen) : "—"}`,
          `آخر سجل وصل: ${d.last_punch_at ? dtm(d.last_punch_at) : "—"}`,
          `المدرسة: ${d.school ?? "—"} · SN: ${LTR(d.serial_no ?? "—")}`,
          !d.secret_rotated_at ? "" : `آخر تغيير للمفتاح: ${dtm(d.secret_rotated_at)}`,
        ].filter(Boolean)}>
        <StaffActions>
          <StaffBtn title={d.is_active ? "إيقاف" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => run(() => rpc("hr_att_device_toggle", { _id: d.id, _active: !d.is_active }), d.is_active ? "أُوقف الجهاز" : "فُعّل الجهاز", reload)} />
          <StaffBtn title="إعداد" variant="secondary" onPress={() => setCfg({ school: d.school_id ?? "", sn: d.serial_no ?? "" })} />
          <StaffBtn title="مفتاح ربط جديد" variant="secondary" disabled={busy} onPress={async () => {
            if (!(await ask.confirm("مفتاح ربط جديد؟", "يتوقف المفتاح السابق فورًا.", "إنشاء"))) return;
            let r: Secret | null = null;
            if (await run(async () => { r = await rpc<Secret>("hr_att_device_rotate", { _id: d.id }); }, "أُنشئ المفتاح", reload) && r) onSecret({ ...(r as Secret), sn: d.serial_no ?? "" });
          }} />
          <StaffBtn title={open ? "إخفاء" : "مطابقة أرقام الجهاز"} variant="ghost" onPress={() => setOpen(!open)} />
        </StaffActions>
        {open ? (
          <View style={{ gap: 8 }}>
            <AppText weight="bold" style={{ fontSize: 12 }}>سجلات غير مطابقة</AppText>
            {(unm.data ?? []).length === 0 ? <Hint>لا توجد. الرقم في الجهاز يطابق رقم الموظف في ركاز تلقائيًا.</Hint> : (unm.data ?? []).map((u) => (
              <View key={u.pin} style={{ gap: 6 }}>
                <Hint>{`#${LTR(u.pin)} · ${REASON[u.reason]} · ${u.count} حركة · آخرها ${dtm(u.last_at)}`}</Hint>
                <Pick label={`موظف الرقم ${u.pin}`} value={pick[u.pin] ?? ""} onChange={(v) => setPick({ ...pick, [u.pin]: v })} options={empOptions(emps.data)} />
                <StaffActions>
                  <StaffBtn title="ربط ونقل الحركات" disabled={busy || !pick[u.pin]} onPress={() => run(async () => { const r = await rpc<{ moved: number }>("hr_att_pin_link", { _dev: d.id, _pin: u.pin, _emp: pick[u.pin] }); setPick({ ...pick, [u.pin]: "" }); return r; }, "رُبط الرقم ونُقلت الحركات إلى ملف الموظف", again)} />
                  <StaffBtn title="تجاهل" variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "سبب تجاهل سجلات هذا الرقم", required: true }); if (r) await run(() => rpc("hr_att_unmatched_dismiss", { _dev: d.id, _pin: u.pin, _reason: r }), "أُغلقت السجلات", again); }} />
                </StaffActions>
              </View>
            ))}
            <AppText weight="bold" style={{ fontSize: 12 }}>أرقام مربوطة يدويًا</AppText>
            {(pins.data ?? []).length === 0 ? <Hint>لا توجد.</Hint> : (pins.data ?? []).map((p) => (
              <View key={p.pin} style={{ gap: 4 }}>
                <Hint>{`#${LTR(p.pin)} ← ${p.employee}`}</Hint>
                <StaffActions><StaffBtn title="فك" variant="ghost" disabled={busy} onPress={() => run(() => rpc("hr_att_pin_unlink", { _dev: d.id, _pin: p.pin }), "فُك الربط", again)} /></StaffActions>
              </View>
            ))}
          </View>
        ) : null}
      </StaffRow>
      <FormSheet open={!!cfg} title="إعداد الجهاز" onClose={() => setCfg(null)} busy={busy} canSubmit={!!cfg}
        onSubmit={async () => { if (cfg && (await run(() => rpc("hr_att_device_config", { _id: d.id, _school: cfg.school || null, _serial: cfg.sn }), "حُفظ إعداد الجهاز", reload))) setCfg(null); }}>
        {cfg ? <>
          <Pick label="المدرسة" value={cfg.school} onChange={(v) => setCfg({ ...cfg, school: v })} options={[{ value: "", label: "— اختر —" }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} />
          <TextField label="الرقم التسلسلي (SN)" value={cfg.sn} onChangeText={(v) => setCfg({ ...cfg, sn: v.toUpperCase() })} autoCapitalize="characters" />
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
      <Block title="أجهزة المسار السابق" desc="سجلات أجهزة الربط القديم محفوظة كما هي؛ الأجهزة الجديدة تُسجَّل في لوحة الجسر وتظهر أعلاه.">
        {node}
        <TextField label="اسم جهاز جديد" value={name} onChangeText={setName} />
        <Pick label="مدرسة الجهاز" value={school} onChange={setSchool} options={[{ value: "", label: "مدرسة الجهاز…" }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} />
        <StaffActions>
          <StaffBtn title="إضافة جهاز" disabled={busy || !name.trim()} onPress={async () => {
            let r: Secret | null = null;
            if (await run(async () => { r = await rpc<Secret>("hr_att_device_save", { _org: org, _school: school || null, _name: name }); }, "أُضيف الجهاز", reload) && r) { setSecret(r); setName(""); }
          }} />
        </StaffActions>
        {devices.map((x) => <LegacyCard key={x.id} org={org} d={x} schools={schools} reload={reload} onSecret={setSecret} />)}
      </Block>
      <SecretSheet s={secret} msg={secret?.sn === undefined ? "انسخ هذه البيانات الآن؛ لن يظهر السر مرة أخرى. أدخل الرقم التسلسلي للجهاز في بطاقته." : "انسخها الآن إلى برنامج الربط؛ لن يظهر المفتاح مرة أخرى، والمفتاح السابق توقف."} onClose={() => setSecret(null)} />
    </>
  );
};
