import React from "react";
import { StaffBtn as Button, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { StaffActions } from "../../../components/staff/StaffKit";
import { Users as Settings } from "../../../lib/icons";
import { extSet, type Ext } from "../../../api/staff-hr-a";
import { Hint } from "./kit";

export const EXT_L: Record<string, string> = { recruit: "التوظيف", performance: "الأداء الوظيفي", insurance: "التأمين الطبي", housing: "السكن" };
export const sar = (n: number | string | null | undefined) => `${Number(n ?? 0).toLocaleString("ar-SA-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;

/** علم تفعيل لكل امتداد بقرار المالك (hr_ext_set). */
export function Extensions({ org, d, only, onDone }: { org: string; d: Ext; only?: string; onDone: () => void }) {
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  return (
    <>
      {node}{ask.node}
      <Hint>لكل امتداد علم تفعيل مستقل بقرار المالك. الامتداد الموقوف لا يظهر لأحد ولا تعمل عملياته.</Hint>
      {d.items.filter((i) => !only || i.ext === only).map((i) => (
        <StaffRow key={i.ext} icon={Settings} tone={i.enabled ? "mint" : "muted"} title={EXT_L[i.ext] ?? i.ext} chips={[{ label: i.enabled ? "مفعّل" : "موقوف", tone: i.enabled ? "mint" : "muted" }]} lines={[i.reason ? `آخر قرار: ${i.by} — ${i.reason}` : null]}>
          <StaffActions>
            <Button title={i.enabled ? "إيقاف" : "تفعيل"} variant="secondary" disabled={busy} onPress={async () => {
              const r = await ask.askText({ title: i.enabled ? "سبب الإيقاف" : "سبب التفعيل", label: "السبب" });
              if (r) await run(() => extSet(org, i.ext, !i.enabled, r), "حُفظ القرار", onDone);
            }} />
          </StaffActions>
        </StaffRow>
      ))}
    </>
  );
}
