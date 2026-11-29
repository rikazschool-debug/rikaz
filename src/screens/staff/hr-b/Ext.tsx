// علم تفعيل الامتدادات (السكن/التأمين الطبي): قرار المالك فقط. مصدر الويب: components/hr/extensions.tsx (Extensions) عبر hr_ext_list / hr_ext_set.
import React from "react";
import { ShieldCheck } from "../../../lib/icons";
import { StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { EXT_L, extSet, type Ext } from "../../../api/staff-hr-b";
import { Block } from "./kit";

export const ExtSwitch: React.FC<{ org: string; d: Ext; only: string; reload: () => void }> = ({ org, d, only, reload }) => {
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  if (!d.owner) return null;
  const i = d.items.find((x) => x.ext === only);
  if (!i) return null;
  return (
    <Block title="امتدادات الموارد البشرية" desc="لكل امتداد علم تفعيل مستقل بقرار المالك. الامتداد الموقوف لا يظهر لأحد ولا تعمل عملياته.">
      {ask.node}{node}
      <StaffRow icon={ShieldCheck} title={EXT_L[i.ext] ?? i.ext} chips={[{ label: i.enabled ? "مفعّل" : "موقوف", tone: i.enabled ? "mint" : "muted" }]} lines={[i.reason && `آخر قرار: ${i.by} — ${i.reason}`]}>
        <StaffActions><StaffBtn title={i.enabled ? "إيقاف" : "تفعيل"} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: i.enabled ? "سبب الإيقاف" : "سبب التفعيل", label: "السبب" }); if (r) await run(() => extSet(org, i.ext, !i.enabled, r), "حُفظ القرار", reload); }} /></StaffActions>
      </StaffRow>
    </Block>
  );
};
