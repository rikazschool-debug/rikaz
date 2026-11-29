// Ops (ws/14): Maqsam follow-ups list — native mirror of web FollowupsPanel (support/calls.tsx).
import React, { useState } from "react";
import { View } from "react-native";
import { SBadge } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mqFollowupDone, mqFollowupsList } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, ltr, OpCheck, OpEmpty } from "./shared";

export function MqFollowupsPanel({ orgId, onOpenCalls }: { orgId: string; onOpenCalls: () => void }) {
  const [status, setStatus] = useState("open");
  const [mine, setMine] = useState(false);
  const [choose, chooseNode] = useChoose();
  const q = useLoad(() => mqFollowupsList(orgId, status, mine), [orgId, status, mine]);
  const { run, node } = useRunner();
  const labels: [string, string][] = [["مفتوحة", "open"], ["متأخرة", "overdue"], ["منجزة", "done"], ["الكل", "all"]];

  return (
    <View style={{ gap: 10 }}>
      {node}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Button variant="secondary" title={`الحالة: ${labels.find(([, v]) => v === status)?.[0]}`}
          onPress={() => choose("الحالة", labels.map((l) => l[0]), (l) => setStatus(labels.find((x) => x[0] === l)?.[1] ?? "open"))} />
        <OpCheck label="المسندة إليّ فقط" checked={mine} onChange={setMine} />
      </View>
      {q.error ? <Notice tone="error">تعذّر تحميل المتابعات</Notice> : null}
      {!q.loading && !q.error && !q.data?.length ? <OpEmpty title="لا توجد متابعات" hint="تظهر هنا متابعات المكالمات ضمن نطاقك." /> : null}
      {q.loading && !q.data ? <AppText color={T.text2} align="center">جارٍ التحميل…</AppText> : null}
      {(q.data ?? []).map((f) => (
        <View key={String(f.id)} style={{ gap: 6, borderWidth: 1, borderColor: T.hairline, borderRadius: 14, padding: 12, backgroundColor: "#FFFFFF" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText color={T.ink} style={{ fontSize: 13 }}><AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>{f.outcome}</AppText> — {ltr(f.number)}{f.contact ? ` (${f.contact})` : ""}</AppText>
              <AppText variant="micro" color={T.text2}>{f.school ?? "بلا فرع"} · {f.assignee ?? "بلا مسؤول"} · {f.due_at ? dt(f.due_at as string) : "بلا موعد"}</AppText>
              {f.note ? <AppText variant="micro" color={T.text2}>{f.note}</AppText> : null}
            </View>
            {f.overdue ? <SBadge label="متأخرة" tone="danger" /> : null}
            {f.done_at ? <SBadge label="منجزة" tone="mint" /> : (
              <Button title="إنجاز" variant="secondary" onPress={() => void run(() => mqFollowupDone(String(f.id)).then(() => q.reload()), "تم إنجاز المتابعة")} />
            )}
          </View>
        </View>
      ))}
      <Button title="فتح المكالمات" variant="secondary" onPress={onOpenCalls} />
      {chooseNode}
    </View>
  );
}
