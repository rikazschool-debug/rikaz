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
import { T } from "../../../theme/teacher";
import { ltr, todayRiyadh } from "./kit";

const STATUS: Record<string, string> = { draft: "مسودة", submitted: "بانتظار اعتماد المدير", approved: "معتمدة", returned: "معادة للتعديل" };
const STATUS_TONE: Record<string, StaffTone> = { draft: "muted", submitted: "amber", approved: "mint", returned: "danger" };
const TYPES = ["مجدولة", "مفاجئة", "متابعة", "تبادلية"];
type Edit = Partial<CVisit> & { correcting?: boolean };

export const StaffVisits: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const list = useLoad(() => fetchCVisits(school), [school]);
  const teachers = useLoad(() => fetchCVTeachers(school), [school]);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [view, setView] = useState<CVisit | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node, setMsg } = useRunner();
  if (!school) return <SSubPage title="الزيارات الصفية" onBack={onBack}><Notice tone="info">اختر فرعًا أولًا</Notice></SSubPage>;
  const refresh = () => list.reload();

  async function save(submit: boolean) {
    if (!edit?.teacher_id) { setMsg({ tone: "error", t: "اختر المعلم" }); return; }
    const e = { ...edit, visit_date: edit.visit_date ?? todayRiyadh() };
    if (e.correcting) {
      const reason = await ask.askText({ title: "سبب تصحيح النتيجة المعتمدة", label: "السبب (يُحفظ الإصدار السابق)", required: true });
      if (!reason) return;
      await run(async () => { await correctCVisit(e, reason); await planCVisit(e.id as string, e).catch(() => undefined); }, "حُفظ التصحيح كإصدار جديد", () => { setEdit(null); refresh(); });
      return;
    }
    if (submit && !(await ask.confirm("إرسال الزيارة للمدير لاعتمادها؟", "لا يمكن تعديلها بعد الإرسال إلا إذا أعادها.", "إرسال"))) return;
    await run(async () => { const id = await saveCVisit(e, submit); await planCVisit(id, e); }, submit ? "أُرسلت للاعتماد" : "حُفظت المسودة", () => { setEdit(null); refresh(); });
  }
  async function decide(v: CVisit, approve: boolean) {
    let reason: string | null = null;
    if (approve) { if (!(await ask.confirm("اعتماد هذه الزيارة؟", undefined, "اعتماد"))) return; }
    else { reason = await ask.askText({ title: "إعادة الزيارة للمقيّم", label: "سبب الإعادة", required: true }); if (!reason) return; }
    await run(() => decideCVisit(v.id, approve, reason), approve ? "اعتُمدت" : "أُعيدت للمقيّم", () => { setView(null); refresh(); });
  }

  if (edit) {
    const sc = edit.scores ?? {}, nt = edit.notes ?? {};
    let n = 0;
    return (
      <SSubPage title={edit.correcting ? `تصحيح زيارة معتمدة (الإصدار ${ltr((edit.version ?? 1) + 1)})` : edit.id ? "تعديل زيارة صفية" : "زيارة صفية جديدة"} subtitle="الدرجة من 1 (ضعيف) إلى 5 (ممتاز). لا يطّلع المعلم على الزيارة." onBack={() => setEdit(null)}>
        {node}
        {edit.return_reason ? <Notice tone="error">سبب الإعادة: {edit.return_reason}</Notice> : null}
        <SelectField label="المعلم" value={edit.teacher_id ?? null} options={(teachers.data ?? []).map((t) => ({ value: t.id, label: t.name }))} onChange={(v) => setEdit({ ...edit, teacher_id: v })} placeholder="— اختر —" />
        <DateField label="تاريخ الزيارة" value={edit.visit_date ?? todayRiyadh()} max={todayRiyadh()} onChange={(v) => setEdit({ ...edit, visit_date: v })} />
        <TextField label="الحصة / الدرس" value={edit.lesson ?? ""} onChangeText={(v) => setEdit({ ...edit, lesson: v })} />
        <TextField label="المقرر" value={edit.subject ?? ""} onChangeText={(v) => setEdit({ ...edit, subject: v })} />
        <TextField label="الشعبة" value={edit.section ?? ""} onChangeText={(v) => setEdit({ ...edit, section: v })} />
        <SelectField label="نوع الزيارة" value={edit.visit_type || null} options={TYPES.map((t) => ({ value: t, label: t }))} onChange={(v) => setEdit({ ...edit, visit_type: v })} placeholder="—" />
        {VISIT_AXES.map((a) => (
          <View key={a.title} style={st.axis}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{a.title}</AppText>
            {a.items.map((it) => {
              const code = "c" + ++n;
              return (
                <View key={code} style={st.item}>
                  <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{it}</AppText>
                  <View style={st.scores} accessibilityRole="radiogroup" accessibilityLabel={it}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Pressable key={s} accessibilityRole="radio" accessibilityState={{ checked: sc[code] === s }} accessibilityLabel={`${it}: ${s}`} onPress={() => setEdit({ ...edit, scores: { ...sc, [code]: s } })} style={[st.score, sc[code] === s && st.scoreOn]}>
                        <AppText weight="bold" color={sc[code] === s ? "#FFFFFF" : T.text2} style={{ fontSize: 14 }}>{ltr(s)}</AppText>
                      </Pressable>
                    ))}
                  </View>
                  <TextField label="ملاحظة (اختياري)" value={nt[code] ?? ""} onChangeText={(v) => setEdit({ ...edit, notes: { ...nt, [code]: v } })} />
                </View>
              );
            })}
          </View>
        ))}
        <TextField label="التوصيات والملخص" value={edit.summary ?? ""} onChangeText={(v) => setEdit({ ...edit, summary: v })} multiline />
        <TextField label="خطة التحسين" value={edit.improvement_plan ?? ""} onChangeText={(v) => setEdit({ ...edit, improvement_plan: v })} multiline />
        <DateField label="موعد المتابعة" value={edit.follow_up ?? ""} onChange={(v) => setEdit({ ...edit, follow_up: v })} placeholder="اختياري" />
        <AppText color={T.text2} style={{ fontSize: 12.5 }}>المقيَّم: {ltr(Object.keys(sc).length)} من {ltr(VISIT_ITEM_COUNT)} · النسبة {ltr(visitPercent(sc) ?? "—")}%</AppText>
        <StaffActions>
          {edit.correcting ? <Button title="حفظ التصحيح بسبب" disabled={busy} onPress={() => save(true)} /> : (<><Button title="إرسال للاعتماد" disabled={busy} onPress={() => save(true)} /><Button title="حفظ مسودة" variant="secondary" disabled={busy} onPress={() => save(false)} /></>)}
          <Button title="إلغاء" variant="ghost" onPress={() => setEdit(null)} />
        </StaffActions>
        {ask.node}
      </SSubPage>
    );
  }

  if (view) {
    let n = 0;
    return (
      <SSubPage title={`زيارة ${view.teacher}`} subtitle={`${view.visit_date} · ${view.lesson ?? ""} · المقيّم: ${view.evaluator} · ${STATUS[view.status] ?? view.status}`} onBack={() => setView(null)}>
        {node}
        {VISIT_AXES.map((a) => (
          <View key={a.title} style={st.axis}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{a.title}</AppText>
            {a.items.map((it) => { const c = "c" + ++n; return (
              <View key={c} style={st.viewRow}>
                <AppText color={T.ink} style={{ flex: 1, fontSize: 13, lineHeight: 20 }}>{it}{view.notes[c] ? ` — ${view.notes[c]}` : ""}</AppText>
                <AppText weight="extrabold" color={T.primary}>{ltr(view.scores[c] ?? "—")}</AppText>
              </View>
            ); })}
          </View>
        ))}
        {view.summary ? <View style={st.box}><AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{view.summary}</AppText></View> : null}
        {view.subject || view.visit_type ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{[view.subject, view.section, view.visit_type].filter(Boolean).join(" · ")}</AppText> : null}
        {view.improvement_plan ? <View style={st.box}><AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>خطة التحسين: {view.improvement_plan}{view.follow_up ? ` — المتابعة ${ltr(view.follow_up)}` : ""}</AppText></View> : null}
        <AppText color={T.text2} style={{ fontSize: 12.5 }}>الإصدار {ltr(view.version ?? 1)} · النسبة الكلية: {ltr(visitPercent(view.scores) ?? "—")}%</AppText>
        <StaffActions>
          {view.can_correct ? <Button title="تصحيح بإصدار جديد" variant="secondary" disabled={busy} onPress={() => { setEdit({ ...view, correcting: true }); setView(null); }} /> : null}
          {view.can_decide ? (<><Button title="اعتماد" disabled={busy} onPress={() => decide(view, true)} /><Button title="إعادة للتعديل" variant="secondary" disabled={busy} onPress={() => decide(view, false)} /></>) : null}
          <Button title="رجوع" variant="ghost" onPress={() => setView(null)} />
        </StaffActions>
        {ask.node}
      </SSubPage>
    );
  }

  return (
    <SSubPage title="الزيارات الصفية" subtitle="تقييم أداء المعلمين داخل الحصة؛ يعتمدها المدير ولا يطّلع عليها المعلم." onBack={onBack} refreshing={list.loading} onRefresh={refresh}>
      {node}
      <StaffActions><Button title="زيارة جديدة" onPress={() => setEdit({ visit_date: todayRiyadh(), scores: {}, notes: {} })} /></StaffActions>
      <SSection title="الزيارات" />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد زيارات بعد" onRetry={list.reload} render={(v) => (
        <StaffRow key={v.id} icon={ClipboardCheck} tone={STATUS_TONE[v.status] ?? "muted"} title={v.teacher} lines={[`${ltr(v.visit_date)} · المقيّم: ${v.evaluator}`, `النسبة ${ltr(visitPercent(v.scores) ?? "—")}%`]} chips={[{ label: STATUS[v.status] ?? v.status, tone: STATUS_TONE[v.status] ?? "muted" }]}>
          <StaffActions>
            {v.mine && (v.status === "draft" || v.status === "returned") ? <Button title="تعديل" variant="secondary" onPress={() => setEdit(v)} /> : <Button title={v.can_decide ? "مراجعة" : "عرض"} variant="secondary" onPress={() => setView(v)} />}
          </StaffActions>
        </StaffRow>
      )} />
      {ask.node}
    </SSubPage>
  );
};

const st = StyleSheet.create({
  axis: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 14, gap: 10, borderWidth: 1, borderColor: "#D6ECE3" },
  item: { gap: 8, borderTopWidth: 1, borderTopColor: "#EEF4F1", paddingTop: 10 },
  scores: { flexDirection: "row", gap: 8 },
  score: { width: 44, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#F1F5F9" },
  scoreOn: { backgroundColor: "#0F5145" },
  viewRow: { flexDirection: "row", gap: 8, borderTopWidth: 1, borderTopColor: "#EEF4F1", paddingTop: 6 },
  box: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, borderWidth: 1, borderColor: "#D6ECE3" },
});
