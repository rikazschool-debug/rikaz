import React from "react";
import { Users } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { Button } from "../../../components/teacher/TInner";
import { useLoad } from "../../../hooks/useLoad";
import { fetchMyTeam } from "../../../api/hr";
import { HrBadge, HrCard, HrDivider, HrRow, HrSection, type Tone } from "./HrKit";
import { t as tr } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

const STATUS_f = (): Record<string, [string, Tone]> => ({ active: [tr("wp10.HrTeam.1"), "mint"], suspended: [tr("wp10.HrTeam.2"), "amber"], ended: [tr("wp10.HrTeam.3"), "muted"], archived: [tr("wp10.HrTeam.4"), "muted"] });

/** «فريقي المباشر»: يظهر فقط لمن له فريق (كالويب my-employment). الزر يفتح «طلبات فريقي» (حضور، استئذانات، إجازات) مع القرار بحسب can لكل صف. */
export const HrTeamSection: React.FC<{ org: string; onOpen: () => void }> = ({ org, onOpen }) => {
  const th = useTheme();
  const q = useLoad(() => fetchMyTeam(org), [org]);
  const rows = q.data ?? [];
  if (!rows.length) return null;
  return (
    <>
      <HrSection title={tr("wp10.HrTeam.5")} />
      <AppText color={dk(th, "#6B7F79", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp10.HrTeam.6")}</AppText>
      <Button title={tr("wp10.HrTeam.7")} onPress={onOpen} />
      <HrCard>{rows.map((t, i) => { const s = STATUS_f()[t.status] ?? [t.status, "muted" as Tone]; return (
        <React.Fragment key={t.id + t.school}>{i ? <HrDivider /> : null}
          <HrRow icon={Users} tone="blue" title={t.full_name} sub={`\u2066${t.employee_no}\u2069 · ${t.job_title ?? "—"} · ${t.school}`} end={<HrBadge label={s[0]} tone={s[1]} />} />
        </React.Fragment>); })}</HrCard>
    </>
  );
};
