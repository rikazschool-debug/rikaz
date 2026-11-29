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
import { MONTHS, DAY_NAMES } from "../../lib/studentData";
import type { FamilyChild } from "../../api/student";
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck } from "../../lib/icons";

const hwDate = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso); const now = new Date();
  const day = new Date(d.getTime() + 3 * 3600000); const today = new Date(now.getTime() + 3 * 3600000);
  const dd = `${DAY_NAMES[day.getUTCDay()]} ${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}`;
  const tomorrow = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1));
  const isT = day.getUTCFullYear() === tomorrow.getUTCFullYear() && day.getUTCMonth() === tomorrow.getUTCMonth() && day.getUTCDate() === tomorrow.getUTCDate();
  return `${isT ? "غداً " : ""}${dd}`;
};
const GROUPS: HwGroup[] = ["all", "due", "done", "late"];
const G_GROUP_LABEL: Record<string, string> = { all: "الكل", due: "قيد التنفيذ", done: "مسلّمة", late: "متأخرة", returned: "أعيد للاستكمال" };
const G_SUB: Record<string, string> = { none: "قيد التنفيذ", draft: "قيد التنفيذ", submitted: "تم التسليم", resubmitted: "تم التسليم", paper: "تم التسليم", returned: "أعيد للاستكمال" };

/** الواجبات والاختبارات كما في مذكرة الواجبات بالمنصة. */
export const GuardianHomework: React.FC<{ onBack: () => void; childName?: string; kids?: FamilyChild[]; kid?: string; onKid?: (id: string) => void; onMessageTeacher?: () => void }> = ({ onBack, childName, kids, kid, onKid, onMessageTeacher }) => {
  const [kind, setKind] = useState<"homework" | "test">("homework");
  const [group, setGroup] = useState<HwGroup>("all");
  const [open, setOpen] = useState<string | null>(null);
  const q = useStudentQuery((_, id) => fetchHomework(id), [open]);
  const groups = groupHomework(byKind(q.data ?? [], kind), Date.now());
  const rows = groups[group];
  if (open) return <HomeworkDetail id={open} role="guardian" onBack={() => setOpen(null)} childName={childName ? childName.split("·")[0]!.trim().split(" ")[0] : undefined} onMessageTeacher={onMessageTeacher} />;
  return (
    <SScreen topInset>
      <SHeader card eyebrow={childName ?? "مذكرة الواجبات"} title="الواجبات" action={<SCircleButton icon={ChevronRight} label="رجوع" onPress={onBack}/>}/>
      {kids && kids.length > 1 && kid != null && onKid ? <GKidChips label="الأبناء" value={kid} onChange={onKid} items={kids.map((k) => ({ key: k.student_id, label: k.student ?? "" }))} /> : null}
      <ReportBar course={null} kinds={["family"]} note="يشمل أبناءك الموثّقين فقط، والدرجات التي حفظها المعلم فقط." />
      <SPillTabs label="النوع" value={kind} onChange={setKind} items={[{key:"homework",label:"الواجبات"},{key:"test",label:"الاختبارات"}]}/>
      <SChips label="حالة الواجب" value={group} onChange={setGroup} items={GROUPS.map(g=>({key:g,label:G_GROUP_LABEL[g] ?? g,count:g==="all"?groups[g].length:undefined}))}/>
      <SSection title={kind === "test" ? "الاختبارات" : "الواجبات"} />
      <FadeIn key={`${kind}-${group}`}>
        <DataState loading={q.loading} error={q.error} missing={q.missing} empty={!rows.length} emptyTitle={kind === "test" ? "لا توجد اختبارات هنا" : "لا توجد واجبات هنا"} onRetry={q.reload}>
          <View style={styles.list}>
            {rows.map((r) => (
              <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.title} onPress={() => setOpen(r.id)} style={({ pressed }) => pressed && { opacity: 0.85 }}>
              <SCard style={styles.card}>
                <View style={styles.head}>
                  {(() => { const [Ic, col] = subjectStyle(r.subject ?? "", 0) as [React.ComponentType<{ size?: number; color?: string }>, string]; return <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: `${col}1A`, alignItems: "center", justifyContent: "center" }}><Ic size={26} color={col} /></View>; })()}
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color={S.ink} style={{ fontSize: 16, lineHeight: 24 }} numberOfLines={2}>{r.title}</AppText>
                    <AppText variant="caption" color={S.text2}>{r.subject}</AppText>
                  </View>
                  <ChevronLeft size={18} color={S.text2} />
                </View>
                <View style={{ height: 1, backgroundColor: S.border }} />
                <View style={styles.foot}>
                  <SBadge label={(r.sub_status === "none" || r.sub_status === "draft") && r.effective_due && new Date(r.effective_due).getTime() < Date.now() ? "متأخر" : G_SUB[r.sub_status] ?? SUB_STATUS[r.sub_status] ?? r.sub_status} tone={(r.sub_status === "none" || r.sub_status === "draft") && r.effective_due && new Date(r.effective_due).getTime() < Date.now() ? "danger" : r.sub_status === "returned" ? "danger" : ["submitted", "resubmitted", "paper"].includes(r.sub_status) ? "mint" : "amber"} />
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <CalendarDays size={16} color={S.text2} />
                    <AppText variant="caption" weight="semibold" color={S.text2}>{`${hwDate(r.effective_due)}${r.effective_due !== r.due_at ? " (ممدد)" : ""}`}</AppText>
                  </View>
                </View>
                {r.last_late ? <AppText variant="micro" color={S.danger}>سُلّم متأخرًا</AppText> : null}
                {r.removed ? <AppText variant="micro" color={S.text2}>انتقلت من الشعبة؛ يبقى للاطلاع فقط</AppText> : null}
              </SCard>
              </Pressable>
            ))}
          </View>
        </DataState>
      </FadeIn>
    </SScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { gap: SPACING.sm, paddingVertical: 2 },
  chip: { borderWidth: 1, borderColor: S.border, backgroundColor: S.surface, borderRadius: 999, paddingHorizontal: SPACING.md, paddingVertical: 6, overflow: "hidden" },
  chipOn: { backgroundColor: S.primary, borderColor: S.primary },
  list: { gap: SPACING.md },
  card: { paddingVertical: SPACING.md, gap: 10, borderRadius: 28 },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  head: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
});
