import React from "react";
import { StaffBtn as Button, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { StaffActions } from "../../../components/staff/StaffKit";
import { Users as Settings } from "../../../lib/icons";
import { extSet, type Ext } from "../../../api/staff-hr-a";
import { Hint } from "./kit";
import { t as tr } from "../../../i18n";

export const EXT_L: Record<string, string> = { get recruit() { return tr("wp9.761"); }, get performance() { return tr("wp9.678"); }, get insurance() { return tr("wp9.867"); }, get housing() { return tr("wp9.868"); } };
export const sar = (n: number | string | null | undefined) => tr("wp9.869", { p0: Number(n ?? 0).toLocaleString("ar-SA-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) });

/** علم تفعيل لكل امتداد بقرار المالك (hr_ext_set). */
export function Extensions({ org, d, only, onDone }: { org: string; d: Ext; only?: string; onDone: () => void }) {
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}{ask.node}
      <Hint>{tr("wp9.1188")}</Hint>
      {d.items.filter((i) => !only || i.ext === only).map((i) => (
        <StaffRow key={i.ext} icon={Settings} tone={i.enabled ? "mint" : "muted"} title={EXT_L[i.ext] ?? i.ext} chips={[{ label: i.enabled ? tr("wp9.432") : tr("wp9.870"), tone: i.enabled ? "mint" : "muted" }]} lines={[i.reason ? tr("wp9.871", { p0: i.by ?? "", p1: i.reason ?? "" }) : null]}>
          <StaffActions>
            <Button title={i.enabled ? tr("wp9.260") : tr("wp9.274")} variant="secondary" disabled={busy} onPress={async () => {
              const r = await ask.askText({ title: i.enabled ? tr("wp9.872") : tr("wp9.873"), label: tr("wp9.259") });
              if (r) await run(() => extSet(org, i.ext, !i.enabled, r), tr("wp9.874"), onDone);
            }} />
          </StaffActions>
        </StaffRow>
      ))}
    </>
  );
}
