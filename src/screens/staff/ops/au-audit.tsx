// Ops (ws/14): automation audit log — native mirror of web runs.tsx (AuditTab).
// Permission key: au_view.audit عبر au_me.
// AUDIT_ACT (au-shared) خارج حزمة WP3: يبقى عربيًا حتى تُحوَّل حزمته.
import React, { useState } from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { StaffBtn as Button, StaffList, StaffRow } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auAuditList } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dt, OpEmpty, ScrollText } from "./shared";
import { AUDIT_ACT } from "./au-shared";

const PAGE = 25;

export function AuAuditPanel({ orgId }: { orgId: string }) {
  const tr = useT();
  const th = useTheme();
  const [act, setAct] = useState("");
  const [page, setPage] = useState(0);
  const [choose, chooseNode] = useChoose();
  const q = useLoad(() => auAuditList(orgId, act || null, PAGE, page * PAGE), [orgId, act, page]);
  const rows = q.data?.rows ?? []; const total = q.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <Button title={`${tr("au.a.type")}: ${act ? AUDIT_ACT[act] : tr("au.a.all")}`} variant="secondary" onPress={() =>
          choose(tr("au.a.type"), [tr("au.a.all"), ...Object.values(AUDIT_ACT)], (l) => { setAct(Object.keys(AUDIT_ACT).find((k) => AUDIT_ACT[k] === l) ?? ""); setPage(0); }, undefined, act ? AUDIT_ACT[act] : tr("au.a.all"))} />
      </View>
      <AppText variant="micro" color={th.s.text2}>{tr("au.a.note")}</AppText>
      {!q.loading && !q.error && rows.length === 0 ? <OpEmpty title={tr("au.a.empty")} /> : (
        <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="" onRetry={q.reload} render={(a) => (
          <StaffRow key={String(a.id)} icon={ScrollText} tone="muted"
            title={AUDIT_ACT[a.action] ?? a.action}
            lines={[
              a.rule_name ? tr("au.a.rule", { name: a.rule_name }) : null,
              a.details?.version ? tr("au.a.version", { v: a.details.version }) : a.action === "kill_switch" ? (a.details?.on ? tr("au.a.killedOn", { reason: a.details?.reason ?? "" }) : tr("au.a.killedOff")) : a.details?.job ? tr("au.a.job", { n: a.details.job }) : null,
              tr("au.a.by", { by: a.by ?? "—", at: dt(a.at) }),
            ]} />
        )} />
      )}
      {total > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <AppText variant="micro" color={th.s.text2}>{tr("op.pageOf", { total, page: page + 1, pages })}</AppText>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Button title={tr("op.prev")} variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)} />
            <Button title={tr("op.next")} variant="secondary" disabled={page + 1 >= pages} onPress={() => setPage(page + 1)} />
          </View>
        </View>
      ) : null}
      {chooseNode}
    </View>
  );
}
