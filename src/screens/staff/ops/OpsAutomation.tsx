// Ops (ws/14): automation center entry — native mirror of web route _authenticated/app/automation.tsx + page.tsx (AutomationPage/AutomationNav).
// Permission keys: بوابة الدخول owner || au_view.center؛ ولكل تبويب مفتاحه من TAB_PERM (au_view.*, au_manage.*, au_control.*) عبر au_me RPC.
// المصمم المرئي (designer/* في الويب، محرر تدفق رسومي) غير منقول: يظهر تنبيه بأنه على منصة الويب.
import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SChips } from "../../../components/student/SKit";
import { useLoad } from "../../../hooks/useLoad";
import { useAuth } from "../../../hooks/useAuth";
import { auLogDenied, auMe, type AuMe } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { allowedGroups, tabAllowed, type AuTab } from "./au-shared";
import { dd, OpEmpty, Zap } from "./shared";
import { AuOverviewPanel } from "./au-overview";
import { AuGuidesPanel } from "./au-guides";
import { AuRulesPanel } from "./au-rules";
import { AuApprovalsPanel } from "./au-approvals";
import { AuMonitorPanel, AuFailedPanel, AuExistingPanel } from "./au-runs";
import { AuAuditPanel } from "./au-audit";
import { AuAccessPanel } from "./au-access";
import { AuSimulatePanel } from "./au-simulate";
import { AuChannelsPanel } from "./au-channels";
import { AuTemplatesPanel } from "./au-templates";
import { AuSettingsPanel } from "./au-settings";

/** DelegationNote من الويب حرفيًا. */
function DelegationNote({ me }: { me: AuMe }) {
  const tr = useT();
  const d = me.delegations[0] as { all_schools: boolean; schools: string[]; ends_at: string | null; live: boolean };
  return (
    <Notice tone="info">
      {tr("ops.delegation", { scope: d.all_schools ? tr("ops.delegAll") : d.schools.length ? tr("ops.delegSchools", { list: d.schools.join(tr("efo.listSep")) }) : "", until: d.ends_at ? tr("ops.delegUntil", { at: dd(d.ends_at) }) : "" })}
    </Notice>
  );
}

export function OpsAutomation() {
  const tr = useT();
  const th = useTheme();
  const { active } = useAuth();
  const orgId = active?.orgId ?? null;
  const meQ = useLoad(() => (orgId ? auMe(orgId) : Promise.resolve(null)), [orgId]);
  const [tab, setTab] = useState<AuTab | null>(null);
  const [grp, setGrp] = useState(0);

  const me = meQ.data ?? null;
  const allowed = tab ? tabAllowed(me, tab) : true;
  // تبويب مخفي فُتح يُرفض هنا أيضًا ويُسجَّل؛ الخادم يرفض استدعاءاته على أي حال (نفس سلوك الويب).
  useEffect(() => { if (tab && !allowed && orgId) void auLogDenied(orgId, `tab:${tab}`).catch(() => undefined); }, [allowed, orgId, tab]);

  if (!active || !orgId) return <OpEmpty title={tr("ops.noAccess")} hint={tr("ops.staffOnly")} />;
  if (meQ.loading && !meQ.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("ops.loading")}</AppText>;
  if (!me || (!me.owner && !me.perms?.["au_view.center"])) {
    return (
      <View style={{ flex: 1, backgroundColor: th.s.canvas, padding: 16 }}>
        <OpEmpty title={tr("ops.centerTitle")} hint={tr("ops.centerHint")} />
      </View>
    );
  }
  const groups = allowedGroups(me);
  if (!groups.length) return <View style={{ flex: 1, backgroundColor: th.s.canvas, padding: 16 }}><OpEmpty title={tr("ops.centerTitle")} hint={tr("ops.centerNoPerms")} /></View>;
  const g = groups[Math.min(grp, groups.length - 1)]!;
  const cur: AuTab = tab && tabAllowed(me, tab) ? tab : (g.tabs[0]?.k ?? groups[0]!.tabs[0]!.k);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: th.s.canvas }} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <Zap size={22} color={th.s.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 17 }}>{tr("ops.centerTitle")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("ops.centerSub")}</AppText>
        </View>
      </View>
      {meQ.error ? <Notice tone="error">{tr("ops.capsLoadFailed")}</Notice> : null}
      {groups.length > 1 ? <SChips label={tr("ops.groups")} items={groups.map((x, i) => ({ key: String(i), label: x.l }))} value={String(groups.indexOf(g))} onChange={(k) => { const i = Number(k); setGrp(i); setTab(groups[i]!.tabs[0]!.k); }} /> : null}
      {g.tabs.length > 1 ? <SChips label={tr("ops.sectionsOf", { g: g.l })} items={g.tabs.map((x) => ({ key: x.k, label: x.l }))} value={cur} onChange={(k) => setTab(k as AuTab)} /> : null}
      {!me.owner && me.delegations.length > 0 ? <DelegationNote me={me} /> : null}

      {cur === "overview" ? <AuOverviewPanel orgId={orgId} />
        : cur === "rules" ? <AuRulesPanel orgId={orgId} me={me} openDesigner={() => setTab("designer")} />
        : cur === "designer" ? <OpEmpty title={tr("ops.designerTitle")} hint={tr("ops.designerHint")} />
        : cur === "approvals" ? <AuApprovalsPanel orgId={orgId} openDesigner={() => setTab("designer")} />
        : cur === "templates" ? <AuTemplatesPanel orgId={orgId} me={me} openDesigner={() => setTab("designer")} />
        : cur === "events" ? <AuGuidesPanel orgId={orgId} kind="events" />
        : cur === "conditions" ? <AuGuidesPanel orgId={orgId} kind="conditions" />
        : cur === "actions" ? <AuGuidesPanel orgId={orgId} kind="actions" />
        : cur === "schedule" ? <AuGuidesPanel orgId={orgId} kind="schedule" />
        : cur === "simulate" ? <AuSimulatePanel orgId={orgId} openDesigner={() => setTab("designer")} />
        : cur === "monitor" ? <AuMonitorPanel orgId={orgId} />
        : cur === "failed" ? <AuFailedPanel orgId={orgId} />
        : cur === "existing" ? <AuExistingPanel orgId={orgId} />
        : cur === "channels" ? <AuChannelsPanel orgId={orgId} canSync={me.owner || !!me.perms?.["au_manage.designer"]} />
        : cur === "audit" ? <AuAuditPanel orgId={orgId} />
        : cur === "access" ? <AuAccessPanel orgId={orgId} />
        : <AuSettingsPanel orgId={orgId} />}
    </ScrollView>
  );
}

