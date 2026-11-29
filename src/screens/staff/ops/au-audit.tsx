// Ops (ws/14): automation audit log — native mirror of web runs.tsx (AuditTab).
// Permission key: au_view.audit عبر au_me.
import React, { useState } from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { StaffBtn as Button, StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auAuditList } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, OpEmpty, ScrollText } from "./shared";
import { AUDIT_ACT } from "./au-shared";

const PAGE = 25;

export function AuAuditPanel({ orgId }: { orgId: string }) {
  const [act, setAct] = useState("");
  const [page, setPage] = useState(0);
  const [choose, chooseNode] = useChoose();
  const q = useLoad(() => auAuditList(orgId, act || null, PAGE, page * PAGE), [orgId, act, page]);
  const rows = q.data?.rows ?? []; const total = q.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <Button title={`نوع العملية: ${act ? AUDIT_ACT[act] : "كل العمليات"}`} variant="secondary" onPress={() =>
          choose("نوع العملية", ["كل العمليات", ...Object.values(AUDIT_ACT)], (l) => { setAct(Object.keys(AUDIT_ACT).find((k) => AUDIT_ACT[k] === l) ?? ""); setPage(0); }, undefined, act ? AUDIT_ACT[act] : "كل العمليات")} />
      </View>
      <AppText variant="micro" color={T.text2}>كل حفظ واعتماد وتفعيل وإيقاف وإعادة محاولة وتعديل إعدادات يُسجَّل هنا ولا يُحذف.</AppText>
      {!q.loading && !q.error && rows.length === 0 ? <OpEmpty title="لا توجد عمليات مسجلة" /> : (
        <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="" onRetry={q.reload} render={(a) => (
          <StaffRow key={String(a.id)} icon={ScrollText} tone="muted"
            title={AUDIT_ACT[a.action] ?? a.action}
            lines={[
              a.rule_name ? `القاعدة: ${a.rule_name}` : null,
              a.details?.version ? `الإصدار ${a.details.version}` : a.action === "kill_switch" ? (a.details?.on ? `تشغيل — ${a.details?.reason ?? ""}` : "إلغاء") : a.details?.job ? `العملية #${a.details.job}` : null,
              `المنفّذ: ${a.by ?? "—"} · ${dt(a.at)}`,
            ]} />
        )} />
      )}
      {total > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <AppText variant="micro" color={T.text2}>{total} نتيجة · صفحة {page + 1} من {pages}</AppText>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Button title="السابق" variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)} />
            <Button title="التالي" variant="secondary" disabled={page + 1 >= pages} onPress={() => setPage(page + 1)} />
          </View>
        </View>
      ) : null}
      {chooseNode}
    </View>
  );
}
