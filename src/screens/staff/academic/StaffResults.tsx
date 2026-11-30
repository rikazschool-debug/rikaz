/**
 * النتائج المنشورة (للكادر الإداري). مصدر الويب: smart-school-management src/routes/_authenticated/app/results.tsx.
 * قراءة فقط: جدول grade_results (superseded_at is null) بحسب RLS للمدرسة. لا مفاتيح صلاحية إضافية: القسم يظهر لمن تمنحه قائمة الدور (المدير).
 * لا تُعرض تقديرات نجاح أو رسوب أو ترتيب بين الطلاب.
 */
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Award } from "../../../lib/icons";
import { SBadge, SCard, SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText } from "../../../components/ui";
import { StaffBtn, StaffRow } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { fetchResults, type Row } from "../../../api/staff-academic";
import { T } from "../../../theme/teacher";
import { fmtDate, ltr } from "./academicData";
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lazy";

export const ENTRY_STATUS: Record<string, string> = lz({ missing: "§w11.291", score: "§w11.292", absent: "§w11.293", exempt: "§w11.294" });
const val = (i: Row) => (i["status"] === "score" ? `${ltr(i["score"])} / ${ltr(i["max"])}` : ENTRY_STATUS[i["status"]] ?? "—");

export const StaffResults: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const q = useLoad(() => fetchResults(school), [school]);
  const people = useMemo(() => {
    const m = new Map<string, { name: string; section: string }>();
    for (const r of q.data ?? []) if (!m.has(r["student_id"])) m.set(r["student_id"], { name: r["student_name"], section: r["section_name"] ?? "" });
    return [...m.entries()];
  }, [q.data]);
  const [kid, setKid] = useState("");
  const [period, setPeriod] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { if (kid && !people.some(([id]) => id === kid)) setKid(""); }, [people, kid]);
  const mine = (q.data ?? []).filter((r) => r["student_id"] === kid);
  const periods = [...new Set(mine.map((r) => r["period_name"] as string))];
  const rows = mine.filter((r) => !period || r["period_name"] === period);
  const name = people.find(([id]) => id === kid)?.[1].name ?? "";
  const shown = people.filter(([, p]) => !search.trim() || p.name.includes(search.trim()));
  return (
    <SSubPage title={tr("w11.295")} subtitle={tr("w11.296")} onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("w11.297")}</AppText>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : !people.length ? <DataState empty emptyTitle={tr("w11.298")} /> : !kid ? (
        <View style={{ gap: 10 }}>
          <SSearch value={search} onChange={setSearch} placeholder={tr("w11.274")} label={tr("w11.275")} />
          {!shown.length ? <DataState empty emptyTitle={tr("w11.281")} /> : shown.map(([id, p]) => (
            <StaffRow key={id} icon={Award} tone="amber" title={p.name} lines={[p.section]} onPress={() => { setKid(id); setPeriod(""); }} />
          ))}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <View style={st.bar}>{people.length > 1 ? <StaffBtn title={tr("w11.299")} variant="secondary" onPress={() => setKid("")} /> : null}</View>
          {periods.length > 1 ? <SChips label={tr("w11.300")} items={[{ key: "", label: tr("w11.301") }, ...periods.map((p) => ({ key: p, label: p }))]} value={period} onChange={setPeriod} /> : null}
          {!rows.length ? <DataState empty emptyTitle={tr("w11.302", { name })} emptyHint={tr("w11.303")} /> : (
            <>
              <SSection title={name} />
              {rows[0]!["section_name"] ? <AppText color={th.s.text2} style={st.line}>{rows[0]!["section_name"]}</AppText> : null}
              {rows.map((r) => (
                <SCard key={r["id"]}>
                  <View style={st.head}>
                    <View style={{ flex: 1 }}>
                      <AppText weight="extrabold" color={th.s.ink} style={st.title}>{r["subject_name"]}</AppText>
                      <AppText color={th.s.text2} style={st.line}>{tr("w11.304", { p0: r["period_name"], p1: fmtDate(r["published_at"]), p2: r["version"] > 1 ? tr("w11.305", { p0: ltr(r["version"]) }) : "" })}</AppText>
                    </View>
                    {r["total"] != null ? <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 17 }}>{`${ltr(r["total"])} / ${ltr(r["max_total"])}`}</AppText> : <SBadge label={tr("w11.283")} tone="muted" />}
                  </View>
                  <View style={{ marginTop: 8 }}>
                    {(r["items"] as Row[]).map((i, n) => (
                      <View key={n} style={st.item}>
                        <AppText color={th.s.ink} style={st.line}>{i["name"]}</AppText>
                        <AppText weight="bold" color={th.s.ink} style={st.line}>{val(i)}</AppText>
                      </View>
                    ))}
                  </View>
                  {r["note"] ? <View style={st.note}><AppText color={th.s.ink} style={st.line}>{tr("w11.306", { p0: r["note"] })}</AppText></View> : null}
                  {r["change_note"] ? <AppText color={th.x.subtitle} style={[st.line, { marginTop: 4 }]}>{r["change_note"]}</AppText> : null}
                </SCard>
              ))}
            </>
          )}
        </View>
      )}
    </SSubPage>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  bar: { flexDirection: "row" },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  item: { flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: th.s.hairline },
  note: { marginTop: 8, borderRadius: 12, backgroundColor: th.s.well, padding: 10 },
});
