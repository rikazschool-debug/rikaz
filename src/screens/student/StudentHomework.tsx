import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { CalendarDays, ChevronLeft, ClipboardCheck, PencilLine } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { DataState } from "../../components/StudentKit";
import { SCard, SPillTabs, SSection, SSubBar } from "../../components/student/SKit";
import { fetchHomework } from "../../api/student";
import { byKind, groupHomework, SUB_STATUS, type HomeworkRow, type HwGroup } from "../../lib/studentData";
import { subjectStyle } from "../../lib/subjectStyle";
import { useStudentQuery, useStudentScope } from "./useStudentData";
import { HomeworkDetail } from "../shared/HomeworkDetail";
import { t as tr } from "../../i18n";
const SECTIONS: { key: HwGroup; title: string }[] = [
  { key: "due", get title() { return tr("wp9.368"); } }, { key: "late", get title() { return tr("wp9.1035"); } }, { key: "returned", get title() { return tr("wp9.1036"); } }, { key: "done", get title() { return tr("wp9.1037"); } },
];
const PILL: Record<string, { bg: string; fg: string }> = {
  none: { bg: "#FDEBD3", fg: "#C46A0A" }, draft: { bg: "#E3ECFF", fg: "#2F5BD3" }, returned: { bg: "#FBE0E0", fg: "#D43D3D" },
  submitted: { bg: "#DDF3E8", fg: "#17855E" }, resubmitted: { bg: "#DDF3E8", fg: "#17855E" }, paper: { bg: "#DDF3E8", fg: "#17855E" },
};
const when = (v: string) => {
  try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(v)); } catch { return v; }
};
const whenDay = (v: string) => {
  try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" }).format(new Date(v)); } catch { return v; }
};

type Tab = "all" | "homework" | "test";
/** عرض القائمة (بلا بيانات حية)؛ يُستعمل أيضًا للمعاينة. */
export const HomeworkListView: React.FC<{ rows: HomeworkRow[]; tab: Tab; onTab: (t: Tab) => void; now: number; onOpen: (id: string) => void }> = ({ rows, tab, onTab, now, onOpen }) => {
  const shown = tab === "all" ? rows : byKind(rows, tab);
  const groups = groupHomework(shown, now);
  const next = [...groups.due].sort((a, b) => (a.effective_due < b.effective_due ? -1 : 1))[0];
  return (
    <>
      <SPillTabs label={tr("wp9.244")} value={tab} onChange={onTab} items={[{ key: "all", label: tr("wp9.1038") }, { key: "homework", label: tr("wp9.1039") }, { key: "test", label: tr("wp9.1040") }]} />
      {next ? (
        <Pressable accessibilityRole="button" accessibilityLabel={next.title} onPress={() => onOpen(next.id)} style={st.hero}>
          <View style={st.heroIcon}><ClipboardCheck size={30} color="#0F5145" /></View>
          <View style={st.flex}>
            <AppText color="#4B635C" style={{ fontSize: 13, lineHeight: 20 }}>{next.kind === "test" ? tr("wp9.1041") : tr("wp9.1042")}</AppText>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={{ fontSize: 19, lineHeight: 28 }}>{next.title}</AppText>
            <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 20 }}>{when(next.effective_due)}</AppText>
          </View>
        </Pressable>
      ) : null}
      {!shown.length ? <View style={st.empty}><AppText weight="bold" color="#0F2A25" align="center">{tab === "test" ? tr("wp9.1043") : tab === "homework" ? tr("wp9.1044") : tr("wp9.1045")}</AppText></View> : null}
      {SECTIONS.map((g) => groups[g.key].length ? (
        <View key={g.key} style={st.gap}>
          <SSection title={g.title} />
          {groups[g.key].map((r) => {
            const sty = subjectStyle(r.subject, "homework");
            const Icon = r.kind === "test" ? PencilLine : sty.icon;
            const bg = r.kind === "test" ? "#FDEBD3" : sty.bg; const fg = r.kind === "test" ? "#C46A0A" : sty.fg;
            const pillLabel = r.sub_status === "none" ? tr("wp9.1046") : r.sub_status === "draft" ? tr("wp9.1047") : SUB_STATUS[r.sub_status] ?? r.sub_status;
            const pill = r.kind === "test" && ["none", "draft"].includes(r.sub_status) ? { label: tr("wp9.1048"), bg: "#EDE4FB", fg: "#7A3FD6" } : { label: pillLabel, ...(PILL[r.sub_status] ?? PILL.none!) };
            return (
              <SCard key={r.id} onPress={() => onOpen(r.id)} label={r.title} style={st.card}>
                <View style={st.head}>
                  <View style={[st.chip, { backgroundColor: bg }]}><Icon size={26} color={fg} /></View>
                  <View style={st.flex}>
                    <AppText weight="extrabold" color="#0F2A25" numberOfLines={2} style={st.title}>{r.title}</AppText>
                    <AppText color="#6B7F79" numberOfLines={1} style={st.sub}>{r.subject}</AppText>
                  </View>
                  <View style={[st.pill, { backgroundColor: pill.bg }]}><AppText weight="bold" color={pill.fg} style={{ fontSize: 12.5, lineHeight: 18 }}>{pill.label}</AppText></View>
                </View>
                <View style={st.dash} />
                <View style={st.foot}>
                  <View style={st.dateRow}>
                    <CalendarDays size={18} color="#6B7F79" />
                    <AppText color="#6B7F79" style={{ fontSize: 13.5, lineHeight: 20 }}>{tr("wp9.1049", { p0: ["done"].includes(g.key) ? tr("wp9.1244") : tr("wp9.1245"), p1: whenDay(r.effective_due), p2: r.effective_due !== r.due_at ? tr("wp9.1246") : "" })}</AppText>
                  </View>
                  <View style={st.dateRow}><AppText weight="extrabold" color="#0F5145" style={{ fontSize: 14, lineHeight: 20 }}>{tr("wp9.50")}</AppText><ChevronLeft size={18} color="#0F5145" /></View>
                </View>
                {r.last_late ? <AppText color="#D43D3D" style={st.sub}>{tr("wp9.1191")}</AppText> : null}
                {r.removed ? <AppText color="#6B7F79" style={st.sub}>{tr("wp9.1192")}</AppText> : null}
              </SCard>
            );
          })}
        </View>
      ) : null)}
    </>
  );
};

/** الواجبات والاختبارات كما في مذكرة الواجبات بالمنصة. */
export const StudentHomework: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [tab, setTab] = useState<Tab>("all");
  const scope = useStudentScope();
  const [open, setOpen] = useState<string | null>(null);
  const q = useStudentQuery((_, id) => fetchHomework(id), [open]);
  const now = Date.now();
  if (open) return <HomeworkDetail id={open} role={scope ? "guardian" : "student"} onBack={() => setOpen(null)} />;
  const dueCount = groupHomework(q.data ?? [], now).due.length;
  return (
    <View style={st.flex}>
      <SSubBar title={tr("wp9.1050")} subtitle={tr("wp9.1051", { p0: dueCount })} onBack={onBack} />
      <ScrollView style={st.flex} contentContainerStyle={st.content}>
        <DataState loading={q.loading} error={q.error} missing={q.missing} onRetry={q.reload}>
          <HomeworkListView rows={q.data ?? []} tab={tab} onTab={setTab} now={now} onOpen={setOpen} />
        </DataState>
      </ScrollView>
    </View>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center" },
  gap: { gap: 14 },
  hero: { flexDirection: "row", alignItems: "center", gap: 16, backgroundColor: "#E9F4EF", borderRadius: 30, padding: 20, borderWidth: 1, borderColor: "#D5E8E0" },
  heroIcon: { width: 62, height: 62, borderRadius: 22, backgroundColor: "#D3E9E0", alignItems: "center", justifyContent: "center" },
  empty: { padding: 24 },
  card: { borderRadius: 28, padding: 16, gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  chip: { width: 58, height: 58, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, lineHeight: 23 },
  sub: { fontSize: 13, lineHeight: 20 },
  pill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 4 },
  dash: { borderTopWidth: 1.5, borderTopColor: "#DCE8E3", borderStyle: "dashed" },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});
