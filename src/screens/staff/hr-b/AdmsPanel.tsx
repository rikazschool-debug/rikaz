// لوحة جسر ZKTeco (ADMS): نسخة من components/hr/adms-bridge.tsx. تربط مواقع الجسر بالفروع أو المواقع الإدارية،
// وتربط الجهاز القديم صراحةً، وتطابق أرقام الجهاز بالموظفين، وتعرض الحركات الخام. «مزامنة الآن» دالة خادم في الويب فلا تُبنى هنا.
import React, { useState } from "react";
import { View } from "react-native";
import { UserCheck } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { rpc, dtm, LTR } from "../../../api/staff-hr-b";
import { Block, Hint, Pick, TextField, useLoad } from "./kit";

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

const STATE: Record<string, string> = { stored: "بانتظار المعالجة", device_unknown: "جهاز لم يُزامَن", withdrawn: "مسحوب من الجسر", site_unlinked: "موقع غير مربوط", unmatched: "رقم غير مطابق", employee_review: "مراجعة موظف", time_review: "وقت خارج السياسة", processed: "عولجت" };
const notInstalled = (e: unknown) => (e as { code?: string } | null)?.code === "PGRST202";
const state = (active: boolean, removed: boolean) => (removed ? "مسحوب من الجسر" : active ? "مفعّل في الجسر" : "معطّل في الجسر");

const DevicePins: React.FC<{ org: string; d: Dev; school: string | null; reload: () => void }> = ({ org, d, school, reload }) => {
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Record<string, string>>({});
  const unm = useLoad(() => (open ? rpc<Unm[]>("adms_unmatched_list", { _device: d.id }) : Promise.resolve([] as Unm[])), [open, d.id]);
  const pins = useLoad(() => (open ? rpc<Pin[]>("adms_pins_list", { _device: d.id }) : Promise.resolve([] as Pin[])), [open, d.id]);
  const emps = useLoad(() => (open ? rpc<Emp[]>("hr_employee_list", { _org: org, _school: school, _q: null, _status: "active" }) : Promise.resolve([] as Emp[])), [open, org, school]);
  const again = () => { unm.reload(); pins.reload(); reload(); };
  const opts = [{ value: "", label: "اختر الموظف…" }, ...(emps.data ?? []).map((e) => ({ value: e.id, label: `${e.full_name} (${e.employee_no})` }))];
  return (
    <View style={{ gap: 8 }}>
      {ask.node}{node}
      <StaffActions><StaffBtn title={open ? "إخفاء المطابقة" : `مطابقة أرقام الجهاز (${d.pins} مربوط)`} variant="ghost" onPress={() => setOpen(!open)} /></StaffActions>
      {open ? <>
        <AppText weight="bold" style={{ fontSize: 12 }}>أرقام غير مطابقة</AppText>
        {(unm.data ?? []).length === 0 ? <Hint>لا توجد. لا يُطابَق أي رقم تلقائيًا؛ الربط هنا صريح لكل جهاز.</Hint> : (unm.data ?? []).map((u) => (
          <View key={u.pin} style={{ gap: 6 }}>
            <Hint>{`#${LTR(u.pin)} · ${u.count} حركة · آخرها ${dtm(u.last_at)}`}</Hint>
            <Pick label={`موظف الرقم ${u.pin}`} value={pick[u.pin] ?? ""} onChange={(v) => setPick({ ...pick, [u.pin]: v })} options={opts} />
            <StaffActions>
              {u.suggest && !pick[u.pin] ? <StaffBtn title={`اقتراح: ${u.suggest.name} (${u.suggest.employee_no})`} variant="secondary" onPress={() => setPick({ ...pick, [u.pin]: u.suggest!.id })} /> : null}
              <StaffBtn title="ربط" disabled={busy || !pick[u.pin]} onPress={() => run(() => rpc("adms_pin_link", { _device: d.id, _pin: u.pin, _emp: pick[u.pin] }), "رُبط الرقم وأُعيدت الحركات للمعالجة", again)} />
            </StaffActions>
          </View>
        ))}
        <AppText weight="bold" style={{ fontSize: 12 }}>أرقام مربوطة</AppText>
        {(pins.data ?? []).length === 0 ? <Hint>لا يوجد.</Hint> : (pins.data ?? []).map((p) => (
          <View key={p.pin} style={{ gap: 4 }}>
            <Hint>{`#${LTR(p.pin)} ${p.employee}`}</Hint>
            <StaffActions><StaffBtn title="فك الربط" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(`فك ربط الرقم ${p.pin}؟`, "الحركات المعالجة سابقًا لا تتغير.", "فك الربط")) await run(() => rpc("adms_pin_unlink", { _device: d.id, _pin: p.pin }), "فُك الربط", again); }} /></StaffActions>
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
    return <Block title="أجهزة جسر الحضور (ADMS)">
      <Hint>{notInstalled(q.error) ? "التكامل الجديد مُجهّز وغير مفعّل: لم تُطبَّق قاعدة بياناته بعد، ولا يُستقبل أي حضور منه." : "تعذر التحميل."}</Hint>
    </Block>;
  }
  const o = q.data;
  if (!o) return <Hint>جارٍ تحميل أجهزة الجسر…</Hint>;
  const siteName = (id: string) => o.sites.find((s) => s.id === id)?.name ?? "موقع غير مزامن";
  const total = raw.data?.total ?? 0;
  return (
    <Block title="أجهزة جسر الحضور (ADMS)" desc="المؤسسات والمواقع والأجهزة تُدار في لوحة الجسر فقط. هنا تربط مواقعه بفروع ركاز أو مواقع إدارية وتطابق أرقام الأجهزة بالموظفين. حضور الجوال والموقع الجغرافي مستقل ولا يتأثر. المزامنة تتم من الويب.">
      {ask.node}{node}
      <Hint>{`مؤسسة الجسر: ${LTR(o.bridge_org_id ?? "غير مربوطة")}`}</Hint>
      <Hint>{`آخر تطبيق ناجح في ركاز: ${o.last_sync_at ? `${dtm(o.last_sync_at)} · ${o.last_sync_items ?? 0} تغيير · المؤشر ${LTR(o.cursor)}` : "—"}`}</Hint>
      <Hint tone={o.last_error ? "danger" : "muted"}>{`آخر خطأ في ركاز: ${o.last_error ? `${LTR(o.last_error)} · ${o.last_error_at ? dtm(o.last_error_at) : ""}` : "لا يوجد"}`}</Hint>
      <Hint>{`معالجة الحضور من الجسر: ${o.processing_enabled ? "مفعّلة" : "متوقفة"}`}</Hint>
      {Object.keys(o.states).length > 0 ? <Hint>{Object.entries(o.states).map(([k, n]) => `${STATE[k] ?? k}: ${n}`).join(" · ")}</Hint> : null}

      <AppText weight="bold" style={{ fontSize: 13 }}>مواقع الجسر وربطها</AppText>
      {o.sites.length === 0 ? <Hint>لا توجد مواقع بعد. سجّل الموقع في لوحة الجسر ثم زامن من الويب.</Hint> : o.sites.map((s) => (
        <StaffRow key={s.id} icon={UserCheck} title={s.name} chips={[{ label: state(s.active, s.removed), tone: s.removed ? "muted" : s.active ? "mint" : "amber" }]}>
          <Pick label={`ربط ${s.name}`} value={s.school_id ? "s:" + s.school_id : s.admin_site_id ? "a:" + s.admin_site_id : ""}
            options={[{ value: "", label: "— غير مربوط —" }, ...o.schools.map((x) => ({ value: "s:" + x.id, label: `فرع: ${x.name}` })), ...o.admin_sites.filter((x) => x.is_active).map((x) => ({ value: "a:" + x.id, label: `موقع إداري: ${x.name}` }))]}
            onChange={async (v) => {
              if (busy || !(await ask.confirm("تغيير ربط الموقع لا يغيّر الحركات المعالجة سابقًا. متابعة؟"))) return;
              await run(() => rpc("adms_site_link", { _site: s.id, _school: v.startsWith("s:") ? v.slice(2) : null, _admin_site: v.startsWith("a:") ? v.slice(2) : null }), "حُفظ ربط الموقع", q.reload);
            }} />
        </StaffRow>
      ))}
      <TextField label="موقع إداري جديد (بلا مدرسة)" value={adm} onChangeText={setAdm} />
      <StaffActions><StaffBtn title="إضافة موقع إداري" variant="secondary" disabled={busy || !adm.trim()} onPress={async () => { if (await run(() => rpc("adms_admin_site_save", { _org: org, _id: null, _name: adm, _active: true }), "أُضيف الموقع الإداري", q.reload)) setAdm(""); }} /></StaffActions>

      <AppText weight="bold" style={{ fontSize: 13 }}>أجهزة الجسر</AppText>
      {o.devices.length === 0 ? <Hint>لا توجد أجهزة بعد.</Hint> : o.devices.map((d) => (
        <StaffRow key={d.id} icon={UserCheck} title={d.name}
          chips={[{ label: state(d.active, d.removed), tone: d.removed ? "muted" : d.active ? "mint" : "amber" }, ...(d.unmatched > 0 ? [{ label: `${d.unmatched} رقم غير مطابق`, tone: "amber" as const }] : [])]}
          lines={[`SN: ${LTR(d.serial_no)}`, `الموقع: ${siteName(d.site_id)}`, `آخر اتصال موثّق: ${d.last_contact_at ? dtm(d.last_contact_at) : "—"}`, `آخر حركة خام: ${d.last_punch_at ? dtm(d.last_punch_at) : "—"}`]}>
          <Pick label="جهاز قديم في ركاز (ربط صريح للمراجعة)" value={d.legacy_device_id ?? ""}
            options={[{ value: "", label: "— لا يوجد —" }, ...o.legacy_devices.filter((x) => !x.linked || x.id === d.legacy_device_id).map((x) => ({ value: x.id, label: `${x.name}${x.serial_no ? ` (${x.serial_no})` : ""}` }))]}
            onChange={async (v) => {
              if (busy || !(await ask.confirm(v ? "ربط هذا الجهاز بالجهاز القديم المختار؟ لا تُدمج السجلات القديمة." : "إلغاء ربط الجهاز القديم؟"))) return;
              await run(() => rpc("adms_device_legacy_link", { _device: d.id, _legacy: v || null }), "حُفظ ربط الجهاز القديم", q.reload);
            }} />
          <DevicePins org={org} d={d} school={o.sites.find((s) => s.id === d.site_id)?.school_id ?? null} reload={q.reload} />
        </StaffRow>
      ))}

      <AppText weight="bold" style={{ fontSize: 13 }}>الحركات الخام المحفوظة في ركاز</AppText>
      <Hint>ظهور الحركة بإيصال يعني حفظها في ركاز، ولا يعني احتسابها حضورًا أو راتبًا. المعالجة مستقلة، ومطابقة رقم الجهاز بالموظف صريحة. أرشيف التجربة المعزول لا يُنقل إلى هنا.</Hint>
      {raw.error ? <Hint tone="danger">تعذر القراءة.</Hint> : !raw.data ? <Hint>جارٍ القراءة…</Hint> : raw.data.rows.length === 0 ? <Hint>لا توجد حركات مستقبلة على هذه الصفحة؛ لا يوجد اتصال أو حضور افتراضي.</Hint> : raw.data.rows.map((e) => (
        <StaffRow key={e.event_id} icon={UserCheck} title={`${e.device_name} · #${LTR(e.device_pin)}`}
          lines={[`وقت الجهاز: ${LTR(e.raw_device_time)}`, `الحفظ في ركاز: ${dtm(e.received_at)}`, `الحالة: ${STATE[e.state] ?? e.state}`, `الإيصال: ${LTR(e.receipt_id)}`]} />
      ))}
      <Hint>{`${total} حركة · صفحة ${page + 1}`}</Hint>
      <StaffActions>
        <StaffBtn title="السابق" variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)} />
        <StaffBtn title="التالي" variant="secondary" disabled={(page + 1) * 30 >= total} onPress={() => setPage(page + 1)} />
      </StaffActions>
    </Block>
  );
};
