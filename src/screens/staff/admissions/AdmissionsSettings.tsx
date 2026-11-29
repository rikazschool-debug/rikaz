/** إعدادات القبول وربط الموقع. مصدر الويب: SettingsTab وConnections في components/admissions/page.tsx. مفتاح: admissions.settings (أو مستوى المؤسسة). */
import React, { useState } from "react";
import { View } from "react-native";
import { Globe, SlidersHorizontal } from "../../../lib/icons";
import { SSection } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { adSettingsGet, adSettingsSave, adSourceCreate, adSourceList, adSourceRotate, adSourceSetActive, type Row } from "../../../api/staff-admissions";
import { VPS_PLATFORM_URL } from "../../../lib/connection";
import { useLoad } from "../../../hooks/useLoad";
import { fmt, ltr, PickField } from "./kit";

/** قيم «المدرسة» في نموذج التسجيل بالموقع (نفس FORM_SCHOOLS بالويب). */
const FORM_SCHOOLS = ["قناديل الشرق", "أجيال المعالي", "الضاحية (بنات)", "الضاحية (بنين)"];

export const AdmissionsSettings: React.FC<{ org: string }> = ({ org }) => {
  const q = useLoad(() => adSettingsGet(org), [org]);
  const [defs, setDefs] = useState<Row | null>(null);
  const [map, setMap] = useState<Row | null>(null);
  const [year, setYear] = useState<string | null>(null);
  const { busy, run, node } = useRunner();
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error || !q.data) return <DataState error onRetry={q.reload} />;
  const cur = (q.data["settings"] ?? {}) as Row;
  const schools = (q.data["schools"] ?? []) as Row[];
  const orgLevel = !!q.data["org_level"];
  const d = defs ?? cur["defaults"] ?? {};
  const m = map ?? cur["school_map"] ?? {};
  const save = () => run(() => adSettingsSave(org, defs ?? {}, orgLevel ? map ?? cur["school_map"] ?? {} : null, orgLevel ? year ?? cur["year_label"] ?? "" : null), "حُفظت الإعدادات", q.reload);
  return (
    <>
      {node}
      <SSection title="المسؤول الافتراضي لكل فرع" />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>تُسند الطلبات الجديدة إليه تلقائيًا؛ عند غيابه أو سحب صلاحيته تبقى في قائمة «غير مسندة». يظهر هنا فقط من يملك صلاحية القبول في الفرع.</AppText>
      {schools.map((s) => (
        <PickField key={s["id"]} label={s["name"]} disabled={!s["editable"]} value={d[s["id"]] ?? ""} onChange={(v) => setDefs({ ...d, [s["id"]]: v })}
          options={[{ value: "", label: "بدون (قائمة غير مسندة)" }, ...((s["staff"] as Row[]) ?? []).map((u) => ({ value: u["id"], label: u["name"] }))]} />
      ))}
      {orgLevel ? (
        <>
          <SSection title="ربط نموذج الموقع (WordPress)" />
          <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>اربط قيم «المدرسة» في نموذج التسجيل بفروع المؤسسة. القيمة غير المربوطة تُحفظ في «بانتظار تحديد الفرع». أنشئ الربط من «اتصال الموقع» أدناه ثم ثبّت إضافة ركاز في الموقع.</AppText>
          {FORM_SCHOOLS.map((k) => (
            <PickField key={k} label={`«${k}»`} value={m[k] ?? ""} onChange={(v) => setMap({ ...m, [k]: v })} options={[{ value: "", label: "غير مربوط" }, ...schools.map((s) => ({ value: s["id"], label: s["name"] }))]} />
          ))}
          <TextField label="العام الدراسي للطلبات الواردة" value={year ?? cur["year_label"] ?? ""} onChangeText={setYear} placeholder="يُترك فارغًا = غير محدد" />
        </>
      ) : null}
      <StaffActions><Button title="حفظ الإعدادات" disabled={busy} onPress={save} /></StaffActions>
      {orgLevel ? <Connections org={org} /> : null}
    </>
  );
};

/** اتصال الموقع: يظهر المفتاح السري مرة واحدة عند الإنشاء/التغيير ولا يُحفظ في أي مكان. */
const Connections: React.FC<{ org: string }> = ({ org }) => {
  const l = useLoad(() => adSourceList(org), [org]);
  const [shown, setShown] = useState<{ id: string; secret: string } | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const endpoint = `${VPS_PLATFORM_URL}/api/public/admissions/wordpress`;
  return (
    <>
      <SSection title="اتصال الموقع" />
      {node}
      <StaffRow icon={Globe} tone="blue" title="عنوان الاستقبال في ركاز (يُلصق في إضافة WordPress)" lines={[ltr(endpoint), "اضغط «ربط جديد» لإنشاء معرّف الربط والمفتاح السري، ثم الصقهما مع العنوان في صفحة «ربط ركاز (القبول)» بالموقع."]}>
        <StaffActions><Button title="ربط جديد" disabled={busy} onPress={async () => { const n = await ask.askText({ title: "اسم الربط (مثال: موقع المالكي)", label: "اسم الربط", required: true }); if (n) await run(async () => { setShown(await adSourceCreate(org, n)); l.reload(); }, "أُنشئ الربط"); }} /></StaffActions>
      </StaffRow>
      {shown ? (
        <Notice tone="warning" title="انسخ القيمتين الآن إلى إعدادات الإضافة — لن يظهر المفتاح مرة أخرى.">
          {`معرّف الربط: ${ltr(shown.id)}\nالمفتاح السري: ${ltr(shown.secret)}`}
        </Notice>
      ) : null}
      {shown ? <StaffActions><Button title="نسختهما — إخفاء" variant="secondary" onPress={() => setShown(null)} /></StaffActions> : null}
      {l.loading && !l.data ? <DataState loading /> : l.error ? <DataState error onRetry={l.reload} /> : !l.data?.length ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لا يوجد ربط بعد.</AppText> : (
        <View style={{ gap: 10 }}>
          {l.data.map((s) => (
            <StaffRow key={s["id"]} icon={SlidersHorizontal} tone={s["is_active"] ? "mint" : "muted"} title={s["name"]} chips={[{ label: s["is_active"] ? "مفعّل" : "موقوف", tone: s["is_active"] ? "mint" : "muted" }]}
              lines={[`المفتاح ${s["secret_hint"]} · وصل ${ltr(s["received"])} طلب`, `آخر استقبال ${fmt(s["last_seen_at"])}`, s["last_error"]]}>
              <StaffActions>
                <Button title="تغيير المفتاح" variant="secondary" disabled={busy} onPress={async () => { await run(async () => { setShown(await adSourceRotate(s["id"])); l.reload(); }, "غُيّر المفتاح"); }} />
                <Button title={s["is_active"] ? "إيقاف" : "تفعيل"} variant="ghost" disabled={busy} onPress={() => run(async () => { await adSourceSetActive(s["id"], !s["is_active"]); l.reload(); }, s["is_active"] ? "أُوقف الربط" : "فُعّل الربط")} />
              </StaffActions>
            </StaffRow>
          ))}
        </View>
      )}
      {ask.node}
    </>
  );
};
