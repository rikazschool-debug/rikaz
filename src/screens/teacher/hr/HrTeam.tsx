import React from "react";
import { Users } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { Button } from "../../../components/teacher/TInner";
import { useLoad } from "../../../hooks/useLoad";
import { fetchMyTeam } from "../../../api/hr";
import { HrBadge, HrCard, HrDivider, HrRow, HrSection, type Tone } from "./HrKit";

const STATUS: Record<string, [string, Tone]> = { active: ["على رأس العمل", "mint"], suspended: ["موقوف مؤقتًا", "amber"], ended: ["انتهت الخدمة", "muted"], archived: ["في الأرشيف (محذوف)", "muted"] };

/** «فريقي المباشر»: يظهر فقط لمن له فريق (كالويب my-employment). الزر يفتح «طلبات فريقي» (حضور، استئذانات، إجازات) مع القرار بحسب can لكل صف. */
export const HrTeamSection: React.FC<{ org: string; onOpen: () => void }> = ({ org, onOpen }) => {
  const q = useLoad(() => fetchMyTeam(org), [org]);
  const rows = q.data ?? [];
  if (!rows.length) return null;
  return (
    <>
      <HrSection title="فريقي المباشر" />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>بيانات أساسية فقط لمن أنت مديره المباشر في تعيين حالي.</AppText>
      <Button title="طلبات فريقي (إجازات واستئذانات وحضور)" onPress={onOpen} />
      <HrCard>{rows.map((t, i) => { const s = STATUS[t.status] ?? [t.status, "muted" as Tone]; return (
        <React.Fragment key={t.id + t.school}>{i ? <HrDivider /> : null}
          <HrRow icon={Users} tone="blue" title={t.full_name} sub={`\u2066${t.employee_no}\u2069 · ${t.job_title ?? "—"} · ${t.school}`} end={<HrBadge label={s[0]} tone={s[1]} />} />
        </React.Fragment>); })}</HrCard>
    </>
  );
};
