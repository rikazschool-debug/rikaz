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

import { t as tr } from "../../../i18n";
import { tp } from "../../../i18n/plural";
import { usePal } from "../../../theme/wp12Pal";
/** قيم «المدرسة» في نموذج التسجيل بالموقع (نفس FORM_SCHOOLS بالويب). */
const FORM_SCHOOLS = ["قناديل الشرق", "أجيال المعالي", "الضاحية (بنات)", "الضاحية (بنين)"];

export const AdmissionsSettings: React.FC<{ org: string }> = ({ org }) => {
  const { P } = usePal();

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
  const save = () => run(() => adSettingsSave(org, defs ?? {}, orgLevel ? map ?? cur["school_map"] ?? {} : null, orgLevel ? year ?? cur["year_label"] ?? "" : null), tr("wp12.ads.72"), q.reload);
  return (
    <>
      {node}
      <SSection title={tr("wp12.ads.73")} />
      <AppText color={P.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp12.ads.74")}</AppText>
      {schools.map((s) => (
        <PickField key={s["id"]} label={s["name"]} disabled={!s["editable"]} value={d[s["id"]] ?? ""} onChange={(v) => setDefs({ ...d, [s["id"]]: v })}
          options={[{ value: "", label: tr("wp12.ads.75") }, ...((s["staff"] as Row[]) ?? []).map((u) => ({ value: u["id"], label: u["name"] }))]} />
      ))}
      {orgLevel ? (
        <>
          <SSection title={tr("wp12.ads.76")} />
          <AppText color={P.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp12.ads.77")}</AppText>
          {FORM_SCHOOLS.map((k) => (
            <PickField key={k} label={`«${k}»`} value={m[k] ?? ""} onChange={(v) => setMap({ ...m, [k]: v })} options={[{ value: "", label: tr("wp12.ads.78") }, ...schools.map((s) => ({ value: s["id"], label: s["name"] }))]} />
          ))}
          <TextField label={tr("wp12.ads.79")} value={year ?? cur["year_label"] ?? ""} onChangeText={setYear} placeholder={tr("wp12.ads.80")} />
        </>
      ) : null}
      <StaffActions><Button title={tr("wp12.ads.81")} disabled={busy} onPress={save} /></StaffActions>
      {orgLevel ? <Connections org={org} /> : null}
    </>
  );
};

/** اتصال الموقع: يظهر المفتاح السري مرة واحدة عند الإنشاء/التغيير ولا يُحفظ في أي مكان. */
const Connections: React.FC<{ org: string }> = ({ org }) => {
  const { P } = usePal();

  const l = useLoad(() => adSourceList(org), [org]);
  const [shown, setShown] = useState<{ id: string; secret: string } | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const endpoint = `${VPS_PLATFORM_URL}/api/public/admissions/wordpress`;
  return (
    <>
      <SSection title={tr("wp12.ads.82")} />
      {node}
      <StaffRow icon={Globe} tone="blue" title={tr("wp12.ads.83")} lines={[ltr(endpoint), tr("wp12.ads.84")]}>
        <StaffActions><Button title={tr("wp12.ads.85")} disabled={busy} onPress={async () => { const n = await ask.askText({ title: tr("wp12.ads.86"), label: tr("wp12.ads.87"), required: true }); if (n) await run(async () => { setShown(await adSourceCreate(org, n)); l.reload(); }, tr("wp12.ads.88")); }} /></StaffActions>
      </StaffRow>
      {shown ? (
        <Notice tone="warning" title={tr("wp12.ads.89")}>
          {tr("wp12.ads.90", { p0: ltr(shown.id), p1: ltr(shown.secret) })}
        </Notice>
      ) : null}
      {shown ? <StaffActions><Button title={tr("wp12.ads.91")} variant="secondary" onPress={() => setShown(null)} /></StaffActions> : null}
      {l.loading && !l.data ? <DataState loading /> : l.error ? <DataState error onRetry={l.reload} /> : !l.data?.length ? <AppText color={P.muted} style={{ fontSize: 13 }}>{tr("wp12.ads.92")}</AppText> : (
        <View style={{ gap: 10 }}>
          {l.data.map((s) => (
            <StaffRow key={s["id"]} icon={SlidersHorizontal} tone={s["is_active"] ? "mint" : "muted"} title={s["name"]} chips={[{ label: s["is_active"] ? tr("wp12.ads.93") : tr("wp12.ads.94"), tone: s["is_active"] ? "mint" : "muted" }]}
              lines={[tp("wp12.ads.95", Number(s["received"]), { p0: s["secret_hint"], p1: ltr(s["received"]) }), tr("wp12.ads.96", { p0: fmt(s["last_seen_at"]) }), s["last_error"]]}>
              <StaffActions>
                <Button title={tr("wp12.ads.97")} variant="secondary" disabled={busy} onPress={async () => { await run(async () => { setShown(await adSourceRotate(s["id"])); l.reload(); }, tr("wp12.ads.98")); }} />
                <Button title={s["is_active"] ? tr("wp12.ads.99") : tr("wp12.adm.97")} variant="ghost" disabled={busy} onPress={() => run(async () => { await adSourceSetActive(s["id"], !s["is_active"]); l.reload(); }, s["is_active"] ? tr("wp12.ads.100") : tr("wp12.ads.101"))} />
              </StaffActions>
            </StaffRow>
          ))}
        </View>
      )}
      {ask.node}
    </>
  );
};
