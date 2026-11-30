// الزيارات الصفية (للكادر الإداري). مصدر الويب: src/routes/_authenticated/app/visits.tsx
// الصلاحيات: القائمة والنطاق يحكمهما الخادم (cv_list / cv_teachers)؛ can_decide (اعتماد/إعادة) وcan_correct (تصحيح بإصدار جديد) تأتيان من الصف نفسه؛
// التعديل للمقيّم صاحب المسودة/المعادة فقط (mine). ev_visits.view|execute من ev_me تُستعمل في شاشة التقييم الشامل لإظهار التبويب.
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ClipboardCheck } from "../../../lib/icons";
import { SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { SelectField } from "../../../components/SelectField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { correctCVisit, decideCVisit, fetchCVisits, fetchCVTeachers, planCVisit, saveCVisit, VISIT_AXES, VISIT_ITEM_COUNT, visitPercent, type CVisit } from "../../../api/staff-eval";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { ltr, todayRiyadh } from "./kit";
import { useT } from "../../../i18n";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { lkMap, lkList, pk } from "./lazyT";

const STATUS: Record<string, string> = lkMap({ draft: "wp4.evl.72", submitted: "wp4.vis.1", approved: "wp4.evl.49", returned: "wp4.vis.2" });
const STATUS_TONE: Record<string, StaffTone> = { draft: "muted", submitted: "amber", approved: "mint", returned: "danger" };
const TYPES = lkList(["wp4.vis.3", "wp4.vis.4", "wp4.vis.5", "wp4.vis.6"]);
type Edit = Partial<CVisit> & { correcting?: boolean };

export const StaffVisits: React.FC<{ onBack: () => void }> = ({ onBack }) => { const tr = useT(); const th = useTheme(); const st = useThemedStyles(mk_st);
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const list = useLoad(() => fetchCVisits(school), [school]);
  const teachers = useLoad(() => fetchCVTeachers(school), [school]);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [view, setView] = useState<CVisit | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  if (!school) return <SSubPage title={tr("wp4.evl.3")} onBack={onBack}><Notice tone="info">{tr("wp4.vis.41")}</Notice></SSubPage>;
  const refresh = () => list.reload();

  async function save(submit: boolean) {
    if (!edit?.teacher_id) { setMsg({ tone: "error", t: tr("wp4.vis.7") }); return; }
    const e = { ...edit, visit_date: edit.visit_date ?? todayRiyadh() };
    if (e.correcting) {
      const reason = await ask.askText({ title: tr("wp4.vis.8"), label: tr("wp4.evl.78"), required: true });
      if (!reason) return;
      await run(async () => { await correctCVisit(e, reason); await planCVisit(e.id as string, e).catch(() => undefined); }, tr("wp4.vis.9"), () => { setEdit(null); refresh(); });
      return;
    }
    if (submit && !(await ask.confirm(tr("wp4.vis.10"), tr("wp4.vis.11"), tr("wp4.sup.45")))) return;
    await run(async () => { const id = await saveCVisit(e, submit); await planCVisit(id, e); }, submit ? tr("wp4.vis.12") : tr("wp4.evl.83"), () => { setEdit(null); refresh(); });
  }
  async function decide(v: CVisit, approve: boolean) {
    let reason: string | null = null;
    if (approve) { if (!(await ask.confirm(tr("wp4.vis.13"), undefined, tr("wp4.evl.81")))) return; }
    else { reason = await ask.askText({ title: tr("wp4.vis.14"), label: tr("wp4.sup.158"), required: true }); if (!reason) return; }
    await run(() => decideCVisit(v.id, approve, reason), approve ? tr("wp4.vis.15") : tr("wp4.vis.16"), () => { setView(null); refresh(); });
  }

  if (edit) {
    const sc = edit.scores ?? {}, nt = edit.notes ?? {};
    let n = 0;
    return (
      <SSubPage title={edit.correcting ? tr("wp4.vis.17", { n1: ltr((edit.version ?? 1) + 1) }) : edit.id ? tr("wp4.vis.18") : tr("wp4.vis.19")} subtitle={tr("wp4.vis.20")} onBack={() => setEdit(null)}>
        {node}
        {edit.return_reason ? <Notice tone="error">{tr("wp4.vis.42", { n1: edit.return_reason })}</Notice> : null}
        <SelectField label={tr("wp4.evl.20")} value={edit.teacher_id ?? null} options={(teachers.data ?? []).map((t) => ({ value: t.id, label: t.name }))} onChange={(v) => setEdit({ ...edit, teacher_id: v })} placeholder={tr("wp4.sup.35")} />
        <DateField label={tr("wp4.vis.21")} value={edit.visit_date ?? todayRiyadh()} max={todayRiyadh()} onChange={(v) => setEdit({ ...edit, visit_date: v })} />
        <TextField label={tr("wp4.vis.22")} value={edit.lesson ?? ""} onChangeText={(v) => setEdit({ ...edit, lesson: v })} />
        <TextField label={tr("wp4.vis.23")} value={edit.subject ?? ""} onChangeText={(v) => setEdit({ ...edit, subject: v })} />
        <TextField label={tr("wp4.vis.24")} value={edit.section ?? ""} onChangeText={(v) => setEdit({ ...edit, section: v })} />
        <SelectField label={tr("wp4.vis.25")} value={edit.visit_type || null} options={TYPES.map((t) => ({ value: t, label: t }))} onChange={(v) => setEdit({ ...edit, visit_type: v })} placeholder="—" />
        {VISIT_AXES.map((a) => (
          <View key={a.title} style={st.axis}>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{a.title}</AppText>
            {a.items.map((it) => {
              const code = "c" + ++n;
              return (
                <View key={code} style={st.item}>
                  <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{it}</AppText>
                  <View style={st.scores} accessibilityRole="radiogroup" accessibilityLabel={it}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Pressable key={s} accessibilityRole="radio" accessibilityState={{ checked: sc[code] === s }} accessibilityLabel={`${it}: ${s}`} onPress={() => setEdit({ ...edit, scores: { ...sc, [code]: s } })} style={[st.score, sc[code] === s && st.scoreOn]}>
                        <AppText weight="bold" color={sc[code] === s ? th.s.onPrimary : th.s.text2} style={{ fontSize: 14 }}>{ltr(s)}</AppText>
                      </Pressable>
                    ))}
                  </View>
                  <TextField label={tr("wp4.vis.26")} value={nt[code] ?? ""} onChangeText={(v) => setEdit({ ...edit, notes: { ...nt, [code]: v } })} />
                </View>
              );
            })}
          </View>
        ))}
        <TextField label={tr("wp4.vis.27")} value={edit.summary ?? ""} onChangeText={(v) => setEdit({ ...edit, summary: v })} multiline />
        <TextField label={tr("wp4.vis.28")} value={edit.improvement_plan ?? ""} onChangeText={(v) => setEdit({ ...edit, improvement_plan: v })} multiline />
        <DateField label={tr("wp4.vis.29")} value={edit.follow_up ?? ""} onChange={(v) => setEdit({ ...edit, follow_up: v })} placeholder={tr("wp4.vis.30")} />
        <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.vis.43", { n1: ltr(Object.keys(sc).length), n2: ltr(VISIT_ITEM_COUNT), n3: ltr(visitPercent(sc) ?? "—") })}</AppText>
        <StaffActions>
          {edit.correcting ? <Button title={tr("wp4.evl.97")} disabled={busy} onPress={() => save(true)} /> : (<><Button title={tr("wp4.vis.31")} disabled={busy} onPress={() => save(true)} /><Button title={tr("wp4.evl.98")} variant="secondary" disabled={busy} onPress={() => save(false)} /></>)}
          <Button title={tr("wp4.evl.146")} variant="ghost" onPress={() => setEdit(null)} />
        </StaffActions>
        {ask.node}
      </SSubPage>
    );
  }

  if (view) {
    let n = 0;
    return (
      <SSubPage title={tr("wp4.evl.173", { n1: view.teacher })} subtitle={tr("wp4.vis.32", { n1: view.visit_date, n2: view.lesson ?? "", n3: view.evaluator, n4: STATUS[view.status] ?? view.status })} onBack={() => setView(null)}>
        {node}
        {VISIT_AXES.map((a) => (
          <View key={a.title} style={st.axis}>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{a.title}</AppText>
            {a.items.map((it) => { const c = "c" + ++n; return (
              <View key={c} style={st.viewRow}>
                <AppText color={th.s.ink} style={{ flex: 1, fontSize: 13, lineHeight: 20 }}>{it}{view.notes[c] ? ` — ${view.notes[c]}` : ""}</AppText>
                <AppText weight="extrabold" color={th.s.primary}>{ltr(view.scores[c] ?? "—")}</AppText>
              </View>
            ); })}
          </View>
        ))}
        {view.summary ? <View style={st.box}><AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{view.summary}</AppText></View> : null}
        {view.subject || view.visit_type ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{[view.subject, view.section, view.visit_type].filter(Boolean).join(" · ")}</AppText> : null}
        {view.improvement_plan ? <View style={st.box}><AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp4.vis.44", { n1: view.improvement_plan, n2: view.follow_up ? tr("wp4.vis.33", { n1: ltr(view.follow_up) }) : "" })}</AppText></View> : null}
        <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp4.vis.45", { n1: ltr(view.version ?? 1), n2: ltr(visitPercent(view.scores) ?? "—") })}</AppText>
        <StaffActions>
          {view.can_correct ? <Button title={tr("wp4.vis.34")} variant="secondary" disabled={busy} onPress={() => { setEdit({ ...view, correcting: true }); setView(null); }} /> : null}
          {view.can_decide ? (<><Button title={tr("wp4.evl.81")} disabled={busy} onPress={() => decide(view, true)} /><Button title={tr("wp4.sup.157")} variant="secondary" disabled={busy} onPress={() => decide(view, false)} /></>) : null}
          <Button title={tr("wp4.evl.40")} variant="ghost" onPress={() => setView(null)} />
        </StaffActions>
        {ask.node}
      </SSubPage>
    );
  }

  return (
    <SSubPage title={tr("wp4.evl.3")} subtitle={tr("wp4.vis.35")} onBack={onBack} refreshing={list.loading} onRefresh={refresh}>
      {node}
      <StaffActions><Button title={tr("wp4.vis.36")} onPress={() => setEdit({ visit_date: todayRiyadh(), scores: {}, notes: {} })} /></StaffActions>
      <SSection title={tr("wp4.vis.37")} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp4.evl.69")} onRetry={list.reload} render={(v) => (
        <StaffRow key={v.id} icon={ClipboardCheck} tone={STATUS_TONE[v.status] ?? "muted"} title={v.teacher} lines={[tr("wp4.vis.38", { n1: ltr(v.visit_date), n2: v.evaluator }), tr("wp4.vis.39", { n1: ltr(visitPercent(v.scores) ?? "—") })]} chips={[{ label: STATUS[v.status] ?? v.status, tone: STATUS_TONE[v.status] ?? "muted" }]}>
          <StaffActions>
            {v.mine && (v.status === "draft" || v.status === "returned") ? <Button title={tr("wp4.sup.105")} variant="secondary" onPress={() => setEdit(v)} /> : <Button title={v.can_decide ? tr("wp4.vis.40") : tr("wp4.evl.103")} variant="secondary" onPress={() => setView(v)} />}
          </StaffActions>
        </StaffRow>
      )} />
      {ask.node}
    </SSubPage>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  axis: { backgroundColor: th.s.surface, borderRadius: 20, padding: 14, gap: 10, borderWidth: 1, borderColor: pk(th, "#D6ECE3", th.s.border) },
  item: { gap: 8, borderTopWidth: 1, borderTopColor: pk(th, "#EEF4F1", th.s.hairline), paddingTop: 10 },
  scores: { flexDirection: "row", gap: 8 },
  score: { width: 44, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: th.s.well },
  scoreOn: { backgroundColor: th.s.primary },
  viewRow: { flexDirection: "row", gap: 8, borderTopWidth: 1, borderTopColor: pk(th, "#EEF4F1", th.s.hairline), paddingTop: 6 },
  box: { backgroundColor: th.s.surface, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: pk(th, "#D6ECE3", th.s.border) },
});
