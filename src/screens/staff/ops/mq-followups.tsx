// Ops (ws/14): Maqsam follow-ups list — native mirror of web FollowupsPanel (support/calls.tsx).
import React, { useState } from "react";
import { View } from "react-native";
import { SBadge } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mqFollowupDone, mqFollowupsList } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dt, ltr, OpCheck, OpEmpty } from "./shared";

const LABELS: [string, string][] = [["mq.fu.open", "open"], ["mq.fu.overdue", "overdue"], ["mq.fu.done", "done"], ["mq.fu.all", "all"]];

export function MqFollowupsPanel({ orgId, onOpenCalls }: { orgId: string; onOpenCalls: () => void }) {
  const tr = useT();
  const th = useTheme();
  const [status, setStatus] = useState("open");
  const [mine, setMine] = useState(false);
  const [choose, chooseNode] = useChoose();
  const q = useLoad(() => mqFollowupsList(orgId, status, mine), [orgId, status, mine]);
  const { run, node } = useRunner();

  return (
    <View style={{ gap: 10 }}>
      {node}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Button variant="secondary" title={`${tr("mq.fu.status")}: ${tr(LABELS.find(([, v]) => v === status)?.[0] ?? "mq.fu.open")}`}
          onPress={() => choose(tr("mq.fu.status"), LABELS.map((l) => tr(l[0])), (l) => setStatus(LABELS.find((x) => tr(x[0]) === l)?.[1] ?? "open"))} />
        <OpCheck label={tr("mq.fu.mineOnly")} checked={mine} onChange={setMine} />
      </View>
      {q.error ? <Notice tone="error">{tr("mq.fu.err")}</Notice> : null}
      {!q.loading && !q.error && !q.data?.length ? <OpEmpty title={tr("mq.fu.empty")} hint={tr("mq.fu.emptyHint")} /> : null}
      {q.loading && !q.data ? <AppText color={th.s.text2} align="center">{tr("common.loading")}</AppText> : null}
      {(q.data ?? []).map((f) => (
        <View key={String(f.id)} style={{ gap: 6, borderWidth: 1, borderColor: th.s.hairline, borderRadius: 14, padding: 12, backgroundColor: th.s.surface }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText color={th.s.ink} style={{ fontSize: 13 }}><AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{f.outcome}</AppText> — {ltr(f.number)}{f.contact ? ` (${f.contact})` : ""}</AppText>
              <AppText variant="micro" color={th.s.text2}>{f.school ?? tr("mq.fu.noBranch")} · {f.assignee ?? tr("mq.fu.noAssignee")} · {f.due_at ? dt(f.due_at as string) : tr("mq.fu.noDue")}</AppText>
              {f.note ? <AppText variant="micro" color={th.s.text2}>{f.note}</AppText> : null}
            </View>
            {f.overdue ? <SBadge label={tr("mq.fu.overdue")} tone="danger" /> : null}
            {f.done_at ? <SBadge label={tr("mq.fu.done")} tone="mint" /> : (
              <Button title={tr("mq.fu.markDone")} variant="secondary" onPress={() => void run(() => mqFollowupDone(String(f.id)).then(() => q.reload()), tr("mq.fu.doneMsg"))} />
            )}
          </View>
        </View>
      ))}
      <Button title={tr("mq.fu.openCalls")} variant="secondary" onPress={onOpenCalls} />
      {chooseNode}
    </View>
  );
}
