// علم تفعيل الامتدادات (السكن/التأمين الطبي): قرار المالك فقط. مصدر الويب: components/hr/extensions.tsx (Extensions) عبر hr_ext_list / hr_ext_set.
import React from "react";
import { ShieldCheck } from "../../../lib/icons";
import { StaffRow, StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { extSet, type Ext } from "../../../api/staff-hr-b";
import { EXT_L } from "./labels";
import { Block } from "./kit";
import { t as tr } from "../../../i18n";

export const ExtSwitch: React.FC<{ org: string; d: Ext; only: string; reload: () => void }> = ({ org, d, only, reload }) => {
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  if (!d.owner) return null;
  const i = d.items.find((x) => x.ext === only);
  if (!i) return null;
  return (
    <Block title={tr("w11.613")} desc={tr("w11.614")}>
      {ask.node}{node}
      <StaffRow icon={ShieldCheck} title={EXT_L[i.ext] ?? i.ext} chips={[{ label: i.enabled ? tr("w11.615") : tr("w11.567"), tone: i.enabled ? "mint" : "muted" }]} lines={[i.reason && tr("w11.616", { by: (i.by) ?? "", reason: i.reason })]}>
        <StaffActions><StaffBtn title={i.enabled ? tr("w11.522") : tr("w11.523")} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: i.enabled ? tr("w11.617") : tr("w11.618"), label: tr("w11.397") }); if (r) await run(() => extSet(org, i.ext, !i.enabled, r), tr("w11.619"), reload); }} /></StaffActions>
      </StaffRow>
    </Block>
  );
};
