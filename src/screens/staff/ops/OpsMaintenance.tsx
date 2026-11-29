// Ops (ws/14): maintenance section screens — native mirror of web MaintenancePage (maintenance/page.tsx).
// Web sources: smart-school-management/src/components/maintenance/* — permission model: mt_me caps per branch.
// Permission keys (server-side): maint_school.{request,execute,follow,view} and maint_bus.{request,execute,follow,view,fleet}.
import React, { useState } from "react";
import { View } from "react-native";
import { Lock } from "../../../lib/icons";
import { SPillTabs, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { mtMe, type MtKind } from "../../../api/staff-ops";
import { mtCanFleet, mtHasKind } from "../../../lib/staffCaps.ops";
import { T } from "../../../theme/teacher";
import { MtRequestList } from "./mt-list";
import { MtRequestForm } from "./mt-form";
import { MtRequestDetail } from "./mt-detail";
import { MtBusesTab } from "./mt-buses";
import { MT_TITLES } from "./mt-shared";

type Nav = { view: "list" } | { view: "form" } | { view: "detail"; id: string };

function MaintenanceScreen({ kind, onBack }: { kind: MtKind; onBack: () => void }) {
  const { active } = useAuth();
  const orgId = active?.orgId ?? "";
  const me = useLoad(() => (orgId ? mtMe(orgId) : Promise.resolve(null)), [orgId]);
  const [nav, setNav] = useState<Nav>({ view: "list" });
  const [tab, setTab] = useState<"requests" | "buses">("requests");
  const t = MT_TITLES[kind];
  const data = me.data;

  let body: React.ReactNode = null;
  if (me.loading) body = <AppText variant="micro" color={T.text2} style={{ padding: 20 }}>جارٍ التحميل…</AppText>;
  else if (me.error) body = <Notice tone="error">تعذّر تحميل بيانات القسم</Notice>;
  else if (!data?.enabled) {
    body = (
      <View style={{ alignItems: "center", gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: T.border, borderRadius: 20, backgroundColor: "#FFFFFF", padding: 28 }}>
        <Lock size={26} color={T.muted} />
        <AppText weight="bold" color={T.ink}>غير مفعّل لمؤسستك</AppText>
        <AppText color={T.text2} align="center" style={{ fontSize: 13 }}>هذا القسم معلّق من مالك المنصة. بياناته محفوظة، ويعود الوصول عند إعادة تفعيله.</AppText>
      </View>
    );
  } else {
    const can = mtHasKind(data, kind);
    const fleet = kind === "bus" && (can || mtCanFleet(data));
    if (!can && !fleet) {
      body = (
        <View style={{ alignItems: "center", gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: T.border, borderRadius: 20, padding: 28 }}>
          <Lock size={26} color={T.muted} />
          <AppText weight="bold" color={T.ink}>ليست لديك صلاحية لهذه الصفحة في السياق الحالي.</AppText>
          <AppText color={T.text2} align="center" style={{ fontSize: 13 }}>بدّل الدور أو المدرسة من الشريط العلوي.</AppText>
        </View>
      );
    } else if (nav.view === "detail") {
      body = <MtRequestDetail id={nav.id} onChanged={() => undefined} />;
    } else if (nav.view === "form" && can) {
      body = <MtRequestForm orgId={orgId} kind={kind} me={data} onDone={(id) => setNav({ view: "detail", id })} onCancel={() => setNav({ view: "list" })} />;
    } else if (kind === "bus" && (tab === "buses" || !can)) {
      body = <MtBusesTab orgId={orgId} me={data} />;
    } else {
      body = (
        <MtRequestList orgId={orgId} orgName={active?.orgName ?? ""} kind={kind} me={data}
          open={(id) => setNav({ view: "detail", id })}
          onNew={data.caps?.[kind].request.length ? () => setNav({ view: "form" }) : undefined} />
      );
    }
  }

  const onSubBack = () => {
    if (nav.view !== "list") setNav({ view: "list" });
    else onBack();
  };

  return (
    <SSubPage title={nav.view === "detail" ? "تفاصيل الطلب" : t.title} subtitle={nav.view === "list" ? t.desc : undefined} onBack={onSubBack} refreshing={me.loading} onRefresh={me.reload}>
      {kind === "bus" && nav.view === "list" && mtHasKind(data ?? undefined, "bus") ? (
        <SPillTabs items={[{ key: "requests", label: "طلبات صيانة الباصات" }, { key: "buses", label: "الباصات وحالة التشغيل" }]} value={tab} onChange={setTab} label="أقسام صيانة الباصات" />
      ) : null}
      {body}
    </SSubPage>
  );
}

/** صيانة المدارس (maint_school.*) */
export const OpsMaintenance: React.FC<{ onBack: () => void }> = ({ onBack }) => <MaintenanceScreen kind="school" onBack={onBack} />;
/** صيانة الباصات (maint_bus.*) */
export const OpsBusMaintenance: React.FC<{ onBack: () => void }> = ({ onBack }) => <MaintenanceScreen kind="bus" onBack={onBack} />;
