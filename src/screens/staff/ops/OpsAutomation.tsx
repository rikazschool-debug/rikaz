// Ops (ws/14): automation center entry — native mirror of web route _authenticated/app/automation.tsx + page.tsx (AutomationPage/AutomationNav).
// Permission keys: بوابة الدخول owner || au_view.center؛ ولكل تبويب مفتاحه من TAB_PERM (au_view.*, au_manage.*, au_control.*) عبر au_me RPC.
// المصمم المرئي (designer/* في الويب، محرر تدفق رسومي) غير منقول: يظهر تنبيه بأنه على منصة الويب.
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SChips } from "../../../components/student/SKit";
import { useLoad } from "../../../hooks/useLoad";
import { useAuth } from "../../../hooks/useAuth";
import { auLogDenied, auMe, type AuMe } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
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
  const d = me.delegations[0] as { all_schools: boolean; schools: string[]; ends_at: string | null; live: boolean };
  return (
    <Notice tone="info">
      تعمل بتفويض من مدير النظام{d.all_schools ? " على جميع مدارسك" : d.schools.length ? ` على: ${d.schools.join("، ")}` : ""}
      {d.ends_at ? ` حتى ${dd(d.ends_at)}` : ""}. لا تظهر لك إلا القواعد والعمليات داخل هذا النطاق.
    </Notice>
  );
}

export function OpsAutomation() {
  const { active } = useAuth();
  const orgId = active?.orgId ?? null;
  const meQ = useLoad(() => (orgId ? auMe(orgId) : Promise.resolve(null)), [orgId]);
  const [tab, setTab] = useState<AuTab | null>(null);
  const [grp, setGrp] = useState(0);

  const me = meQ.data ?? null;
  const allowed = tab ? tabAllowed(me, tab) : true;
  // تبويب مخفي فُتح يُرفض هنا أيضًا ويُسجَّل؛ الخادم يرفض استدعاءاته على أي حال (نفس سلوك الويب).
  useEffect(() => { if (tab && !allowed && orgId) void auLogDenied(orgId, `tab:${tab}`).catch(() => undefined); }, [allowed, orgId, tab]);

  if (!active || !orgId) return <OpEmpty title="لا تملك الوصول" hint="هذا القسم لمنسوبي المدرسة والمؤسسة." />;
  if (meQ.loading && !meQ.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 24 }}>جارٍ التحميل…</AppText>;
  if (!me || (!me.owner && !me.perms?.["au_view.center"])) {
    return (
      <View style={{ flex: 1, backgroundColor: T.canvas, padding: 16 }}>
        <OpEmpty title="مركز الأتمتة الذكية" hint="لا تملك الوصول إلى مركز الأتمتة. تُمنح الصلاحيات من الأدوار والصلاحيات ضمن «مركز الأتمتة الذكية»." />
      </View>
    );
  }
  const groups = allowedGroups(me);
  if (!groups.length) return <View style={{ flex: 1, backgroundColor: T.canvas, padding: 16 }}><OpEmpty title="مركز الأتمتة الذكية" hint="لا تملك صلاحية أي قسم من أقسام المركز بعد." /></View>;
  const g = groups[Math.min(grp, groups.length - 1)]!;
  const cur: AuTab = tab && tabAllowed(me, tab) ? tab : (g.tabs[0]?.k ?? groups[0]!.tabs[0]!.k);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.canvas }} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <View style={st.head}>
        <Zap size={22} color={T.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 17 }}>مركز الأتمتة الذكية</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>قواعد تلقائية معتمدة على أحداث المنصة، بمراجعة واعتماد وتفعيل مستقل.</AppText>
        </View>
      </View>
      {meQ.error ? <Notice tone="error">تعذّر تحميل صلاحيات الأتمتة</Notice> : null}
      {groups.length > 1 ? <SChips label="مجموعات المركز" items={groups.map((x, i) => ({ key: String(i), label: x.l }))} value={String(groups.indexOf(g))} onChange={(k) => { const i = Number(k); setGrp(i); setTab(groups[i]!.tabs[0]!.k); }} /> : null}
      {g.tabs.length > 1 ? <SChips label={`أقسام ${g.l}`} items={g.tabs.map((t) => ({ key: t.k, label: t.l }))} value={cur} onChange={(k) => setTab(k as AuTab)} /> : null}
      {!me.owner && me.delegations.length > 0 ? <DelegationNote me={me} /> : null}

      {cur === "overview" ? <AuOverviewPanel orgId={orgId} />
        : cur === "rules" ? <AuRulesPanel orgId={orgId} me={me} openDesigner={() => setTab("designer")} />
        : cur === "designer" ? <OpEmpty title="المصمم المرئي على منصة الويب" hint="إنشاء القواعد وتعديلها يتم عبر المصمم المرئي في منصة الويب (محرر تدفق رسومي). كل عمليات القاعدة الأخرى — التحقق والمحاكاة والإرسال والاعتماد والتفعيل — متاحة هنا." />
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

const st = StyleSheet.create({ head: { flexDirection: "row", alignItems: "flex-start", gap: 12 } });
