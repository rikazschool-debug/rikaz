import { ReportBar } from "../shared/HomeworkExtras";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "../../components/ui";
import { FadeIn } from "../../components/FadeIn";
import { DataState } from "../../components/StudentKit";
import { fetchHomework } from "../../api/student";
import { byKind, groupHomework, HW_GROUP_LABEL, schoolTime, SUB_STATUS, type HwGroup } from "../../lib/studentData";
import { useStudentQuery } from "../student/useStudentData";
import { HomeworkDetail } from "../shared/HomeworkDetail";
import { Pressable } from "react-native";
import { SPACING } from "../../theme/tokens";
import { G as S } from "../../theme/guardian";
import { SBadge, SCard, SChips, SHeader, SPillTabs, SScreen, SCircleButton, SWell } from "../../components/student/SKit";
import { GKidChips } from "../../components/guardian/GKit";
import { subjectStyle } from "./GuardianEvaluation";
import { SSection } from "../../components/student/SKit";
import type { FamilyChild } from "../../api/student";
import { BookOpen, CalendarDays, ClipboardCheck } from "../../lib/icons";
import { t as tt } from "../../i18n";
import { lazy } from "../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { ChevronNext, useDirIcons } from "../../i18n/rtl";
import { monthName, dayName } from "../../i18n/wp7.dates";
const hwDate = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso); const now = new Date();
  const day = new Date(d.getTime() + 3 * 3600000); const today = new Date(now.getTime() + 3 * 3600000);
  const dd = `${dayName(day.getUTCDay())} ${day.getUTCDate()} ${monthName(day.getUTCMonth())}`;
  const tomorrow = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1));
  const isT = day.getUTCFullYear() === tomorrow.getUTCFullYear() && day.getUTCMonth() === tomorrow.getUTCMonth() && day.getUTCDate() === tomorrow.getUTCDate();
  return `${isT ? tt("gHw.1") : ""}${dd}`;
};
const GROUPS: HwGroup[] = ["all", "due", "done", "late"];
const G_GROUP_LABEL: Record<string, string> = lazy(() => ({ all: tt("gHw.2"), due: tt("gHw.3"), done: tt("gHw.4"), late: tt("gHw.5"), returned: tt("gHw.6") }));
const G_SUB: Record<string, string> = lazy(() => ({ none: tt("gHw.3"), draft: tt("gHw.3"), submitted: tt("gHw.7"), resubmitted: tt("gHw.7"), paper: tt("gHw.7"), returned: tt("gHw.6") }));

/** الواجبات والاختبارات كما في مذكرة الواجبات بالمنصة. */
/** الواجبات والاختبارات كما في مذكرة الواجبات بالمنصة. */
export const GuardianHomework: React.FC<{ onBack: () => void; childName?: string; kids?: FamilyChild[]; kid?: string; onKid?: (id: string) => void; onMessageTeacher?: () => void }> = ({ onBack, childName, kids, kid, onKid, onMessageTeacher }) => { const th = useTheme(); const { ChevronBack } = useDirIcons(); const S = th.s; const styles = React.useMemo(() => mk_styles(th), [th]); 
  const [kind, setKind] = useState<"homework" | "test">("homework");
  const [group, setGroup] = useState<HwGroup>("all");
  const [open, setOpen] = useState<string | null>(null);
  const q = useStudentQuery((_, id) => fetchHomework(id), [open]);
  const groups = groupHomework(byKind(q.data ?? [], kind), Date.now());
  const rows = groups[group];
  if (open) return <HomeworkDetail id={open} role="guardian" onBack={() => setOpen(null)} childName={childName ? childName.split("·")[0]!.trim().split(" ")[0] : undefined} onMessageTeacher={onMessageTeacher} />;
  return (
    <SScreen topInset>
      <SHeader card eyebrow={childName ?? tt("gHw.8")} title={tt("gHw.9")} action={<SCircleButton icon={ChevronBack} label={tt("gHw.10")} onPress={onBack}/>}/>
      {kids && kids.length > 1 && kid != null && onKid ? <GKidChips label={tt("gHw.11")} value={kid} onChange={onKid} items={kids.map((k) => ({ key: k.student_id, label: k.student ?? "" }))} /> : null}
      <ReportBar course={null} kinds={["family"]} note={tt("gHw.12")} />
      <SPillTabs label={tt("gHw.13")} value={kind} onChange={setKind} items={[{key:"homework",label:tt("gHw.9")},{key:"test",label:tt("gHw.14")}]}/>
      <SChips label={tt("gHw.15")} value={group} onChange={setGroup} items={GROUPS.map(g=>({key:g,label:G_GROUP_LABEL[g] ?? g,count:g==="all"?groups[g].length:undefined}))}/>
      <SSection title={kind === "test" ? tt("gHw.14") : tt("gHw.9")} />
      <FadeIn key={`${kind}-${group}`}>
        <DataState loading={q.loading} error={q.error} missing={q.missing} empty={!rows.length} emptyTitle={kind === "test" ? tt("gHw.16") : tt("gHw.17")} onRetry={q.reload}>
          <View style={styles.list}>
            {rows.map((r) => (
              <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.title} onPress={() => setOpen(r.id)} style={({ pressed }) => pressed && { opacity: 0.85 }}>
              <SCard style={styles.card}>
                <View style={styles.head}>
                  {(() => { const [Ic, col] = subjectStyle(r.subject ?? "", 0, th) as [React.ComponentType<{ size?: number; color?: string }>, string]; return <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: `${col}1A`, alignItems: "center", justifyContent: "center" }}><Ic size={26} color={col} /></View>; })()}
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color={S.ink} style={{ fontSize: 16, lineHeight: 24 }} numberOfLines={2}>{r.title}</AppText>
                    <AppText variant="caption" color={S.text2}>{r.subject}</AppText>
                  </View>
                  <ChevronNext size={18} color={S.text2} />
                </View>
                <View style={{ height: 1, backgroundColor: S.border }} />
                <View style={styles.foot}>
                  <SBadge label={(r.sub_status === "none" || r.sub_status === "draft") && r.effective_due && new Date(r.effective_due).getTime() < Date.now() ? tt("gHw.18") : G_SUB[r.sub_status] ?? SUB_STATUS[r.sub_status] ?? r.sub_status} tone={(r.sub_status === "none" || r.sub_status === "draft") && r.effective_due && new Date(r.effective_due).getTime() < Date.now() ? "danger" : r.sub_status === "returned" ? "danger" : ["submitted", "resubmitted", "paper"].includes(r.sub_status) ? "mint" : "amber"} />
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <CalendarDays size={16} color={S.text2} />
                    <AppText variant="caption" weight="semibold" color={S.text2}>{`${hwDate(r.effective_due)}${r.effective_due !== r.due_at ? tt("gHw.19") : ""}`}</AppText>
                  </View>
                </View>
                {r.last_late ? <AppText variant="micro" color={S.danger}>{tt("gHw.20")}</AppText> : null}
                {r.removed ? <AppText variant="micro" color={S.text2}>{tt("gHw.21")}</AppText> : null}
              </SCard>
              </Pressable>
            ))}
          </View>
        </DataState>
      </FadeIn>
    </SScreen>
  );
};

const mk_styles = (th: Theme) => { const S = th.s;  return StyleSheet.create({
  flex: { flex: 1 },
  chips: { gap: SPACING.sm, paddingVertical: 2 },
  chip: { borderWidth: 1, borderColor: S.border, backgroundColor: S.surface, borderRadius: 999, paddingHorizontal: SPACING.md, paddingVertical: 6, overflow: "hidden" },
  chipOn: { backgroundColor: S.primary, borderColor: S.primary },
  list: { gap: SPACING.md },
  card: { paddingVertical: SPACING.md, gap: 10, borderRadius: 28 },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  head: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
}); };
