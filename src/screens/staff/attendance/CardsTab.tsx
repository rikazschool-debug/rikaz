import { useTheme } from "../../../theme/ThemeProvider";
/** بطاقات الطلاب والمستلمون المفوضون. مصدر الويب: attendance/staff.tsx (CardsTab) + lessons.tsx. الصلاحيات: إصدار/إلغاء البطاقة وإدارة المستلمين لمن يشغّل البوابة (gate.operate أو attendance.approve)؛ الخادم يحكم. الطباعة غير متاحة في التطبيق. */
import React, { useState } from "react";
import { View } from "react-native";
import { IdCard } from "../../../lib/icons";
import { SChips, SSearch } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { addPickupPerson, fetchActiveCards, fetchActiveStudents, fetchPickupPersons, issueCard, revokeCard, sectionOf, setPickupPersonActive, type Row } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { Sheet } from "../students/kit";
import { useExport } from "../../../components/staff/useExport";
import { useAuth } from "../../../hooks/useAuth";
import { CARD_HEADERS, cardRow, cardsHtml, printHtml } from "./exports";
import { Hint, ltr } from "./common";
import { DataState } from "../../../components/StudentKit";

import { t as tr } from "../../../i18n";
import { usePal } from "../../../theme/wp12Pal";
export const CardsTab: React.FC<{ school: string; canManage: boolean }> = ({ school, canManage }) => {
  const students = useLoad(() => fetchActiveStudents(school), [school]);
  const cards = useLoad(() => fetchActiveCards(school), [school]);
  const [q, setQ] = useState(""); const [f, setF] = useState("all");
  const [persons, setPersons] = useState<Row | null>(null);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const ex = useExport(); const { active } = useAuth();
  const byStudent = new Map((cards.data ?? []).map((c) => [c["student_id"], c]));
  const s = q.trim();
  const rows = (students.data ?? []).filter((x) => (!s || String(x["full_name"]).includes(s)) && (f === "all" || (f === "has" ? byStudent.has(x["id"]) : !byStudent.has(x["id"]))));
  const reload = () => { cards.reload(); };
  const print = (list: Row[]) => {
    const html = cardsHtml(list.map((x) => ({ name: x["full_name"], section: sectionOf(x), id: String(x["id"]), token: byStudent.get(x["id"])?.["token"] ?? null })), active?.schoolName ?? "");
    if (!html) return void ask.info(tr("wp12.att.1"));
    void run(() => printHtml(html), tr("wp12.att.2"));
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <Hint>{tr("wp12.att.3")}</Hint>
      <SSearch value={q} onChange={setQ} placeholder={tr("wp12.att.4")} label={tr("wp12.att.5")} />
      <SChips label={tr("wp12.att.6")} value={f} onChange={setF} items={[{ key: "all", label: tr("wp12.adm.83") }, { key: "has", label: tr("wp12.att.7") }, { key: "no", label: tr("wp12.att.8") }]} />
      {rows.length ? (
        <StaffActions>
          <StaffBtn title={tr("wp12.att.9")} variant="secondary" onPress={() => void ex.exportTable(tr("wp12.att.10"), CARD_HEADERS, rows.map((x) => cardRow(x["full_name"], sectionOf(x), byStudent.get(x["id"]))), [active?.schoolName ?? ""])} />
          <StaffBtn title={tr("wp12.att.11")} variant="secondary" disabled={busy} onPress={() => print(rows)} />
        </StaffActions>
      ) : null}
      {ex.node}
      <StaffList loading={students.loading || cards.loading} error={students.error || cards.error} rows={rows.slice(0, 200)} emptyTitle={tr("wp12.att.12")} onRetry={() => { students.reload(); cards.reload(); }} render={(x) => {
        const c = byStudent.get(x["id"]);
        return (
          <StaffRow key={x["id"]} icon={IdCard} tone={c ? "mint" : "muted"} title={x["full_name"]} lines={[sectionOf(x)]} chips={[{ label: c ? tr("wp12.att.7") : tr("wp12.att.8"), tone: c ? "mint" : "muted" }]}>
            {(
              <StaffActions>
                {!canManage ? null : !c ? <StaffBtn title={tr("wp12.att.13")} disabled={busy} onPress={() => run(() => issueCard(x["id"], null), tr("wp12.att.14"), reload)} /> : (
                  <>
                    <StaffBtn title={tr("wp12.att.15")} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("wp12.att.16"), label: tr("wp12.adm.262"), required: true }); if (r) await run(() => issueCard(x["id"], r), tr("wp12.att.17"), reload); }} />
                    <StaffBtn title={tr("wp12.adm.121")} variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("wp12.att.18"), label: tr("wp12.adm.262"), required: true }); if (r) await run(() => revokeCard(c["id"], r), tr("wp12.att.19"), reload); }} />
                  </>
                )}
                {c ? <StaffBtn title={tr("wp12.att.20")} variant="secondary" disabled={busy} onPress={() => print([x])} /> : null}
                <StaffBtn title={tr("wp12.att.21")} variant="secondary" onPress={() => setPersons(x)} />
              </StaffActions>
            )}
          </StaffRow>
        );
      }} />
      <Sheet visible={!!persons} title={tr("wp12.att.22", { p0: persons?.["full_name"] ?? "" })} onClose={() => setPersons(null)} tall>{persons ? <Persons student={persons["id"]} /> : null}</Sheet>
      {ask.node}
    </View>
  );
};

const Persons: React.FC<{ student: string }> = ({ student }) => { const th = useTheme();
  const { T } = usePal();

  const q = useLoad(() => fetchPickupPersons(student), [student]);
  const [f, setF] = useState({ name: "", nid: "", rel: "", phone: "" });
  const { busy, run, node } = useRunner();
  if (q.loading) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  return (
    <>
      {node}
      {(q.data ?? []).length === 0 ? <Hint>{tr("wp12.att.23")}</Hint> : (q.data ?? []).map((p) => (
        <StaffRow key={p["id"]} icon={IdCard} tone={p["active"] ? "mint" : "muted"} title={p["full_name"]} lines={[p["relationship"], p["national_id"] ? ltr(p["national_id"]) : null, p["phone"] ? ltr(p["phone"]) : null]} chips={[{ label: p["active"] ? tr("wp12.ads.93") : tr("wp12.ads.94"), tone: p["active"] ? "mint" : "muted" }]}>
          <StaffActions><StaffBtn title={p["active"] ? tr("wp12.ads.99") : tr("wp12.adm.97")} variant="secondary" disabled={busy} onPress={() => run(() => setPickupPersonActive(p["id"], !p["active"]), p["active"] ? tr("wp12.att.24") : tr("wp12.att.25"), q.reload)} /></StaffActions>
        </StaffRow>
      ))}
      <Hint>{tr("wp12.att.26")}</Hint>
      <AppText weight="bold" color={th.s.ink}>{tr("wp12.att.27")}</AppText>
      <TextField label={tr("wp12.ads.379")} value={f.name} onChangeText={set("name")} />
      <TextField label={tr("wp12.att.28")} ltr keyboardType="number-pad" value={f.nid} onChangeText={(v) => set("nid")(v.replace(/[^0-9]/g, ""))} />
      <TextField label={tr("wp12.att.29")} value={f.rel} onChangeText={set("rel")} />
      <TextField label={tr("wp12.ads.8")} ltr keyboardType="phone-pad" value={f.phone} onChangeText={set("phone")} />
      <StaffActions><StaffBtn title={tr("wp12.adm.264")} disabled={busy || !f.name.trim()} onPress={() => void run(() => addPickupPerson(student, { name: f.name.trim(), nid: f.nid.trim(), rel: f.rel.trim(), phone: f.phone.trim() }), tr("wp12.att.30"), () => { setF({ name: "", nid: "", rel: "", phone: "" }); q.reload(); })} /></StaffActions>
    </>
  );
};
