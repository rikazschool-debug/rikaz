import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CalendarCheck, Repeat, ShieldCheck, SlidersHorizontal, UserCheck } from "../../../lib/icons";
import { SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { useLoad } from "../../../hooks/useLoad";
import { newKey } from "../../../api/family";
import { riyadhToday } from "../../../lib/studentData";
import { canEditDutySetup, canManageDutyRosters, canViewDutyRosters, canViewDutySetup } from "../../../lib/staffCaps.admin";
import {
  DAY_NAMES, DUTY_KIND, DUTY_STATUS, EXEC_STATUS, STAFF_ROLES, addDays, dayName, dutyAck, dutyAssign, dutyChangeList, dutyDecideChange, dutyExec,
  dutyLoad, dutyRemove, dutyRequestChange, dutySavePost, dutySaveSettings, dutySetExempt, dutySubstitute, fetchCoverage, fetchDuties, fetchDutyExempt,
  fetchDutyPosts, fetchDutySettings, fetchRoster, fetchStaffDirectory, fmtTs, hm, rosterOpen, rosterPreview, rosterPublish, rosterSuggest, weekStartOf,
  type DutyPost, type DutyRow,
} from "../../../api/staff-admin";
import { AdmTabs, Pager, PeoplePick, Timeline } from "./kit";
import { T } from "../../../theme/teacher";

const today = () => riyadhToday();
const toggleArr = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/** المناوبات والإشراف اليومي (مطابق admin.duties): مناوباتي، جدول الأسبوع، القائمة والتقارير، طلبات الاعتذار والتغيير، الإعداد والسياسة. */
export const StaffDuties: React.FC<{ onBack: () => void; initialTab?: string }> = ({ onBack, initialTab }) => {
  const { active } = useAuth();
  const cap = useStaffCan();
  const school = active?.schoolId ?? "";
  const lead = canViewDutyRosters(cap.role, cap.perms);
  const manage = canManageDutyRosters(cap.role, cap.perms);
  const setupView = canViewDutySetup(cap.role, cap.perms);
  const setupEdit = canEditDutySetup(cap.role, cap.perms);
  const tabs = [["mine", "مناوباتي"], ...(lead ? [["week", "جدول الأسبوع"], ["list", "القائمة والتقارير"], ["changes", "طلبات الاعتذار والتغيير"]] : []), ...(setupView ? [["setup", "الإعداد والسياسة"]] : [])];
  const [picked, setTab] = useState<string | null>(initialTab ?? null);
  const tab = picked && tabs.some(([k]) => k === picked) ? picked : lead ? "week" : "mine";
  return (
    <SSubPage title="المناوبات والإشراف اليومي" subtitle={active?.schoolName} onBack={onBack}>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{lead ? "اقتراح التوزيع والتعديل والنشر والتغطية والبدلاء." : "مناوباتك المنشورة، والإقرار وتوثيق التنفيذ."}</AppText>
      <AdmTabs tabs={tabs} tab={tab} onPick={setTab} />
      {(tab === "week" || tab === "changes") && !manage ? <Notice tone="info">صلاحيتك هنا للعرض فقط.</Notice> : null}
      {tab === "setup" && !setupEdit ? <Notice tone="info">صلاحيتك هنا للعرض فقط.</Notice> : null}
      {tab === "mine" ? <MyDuties school={school} /> : null}
      {tab === "week" && lead ? <WeekRoster school={school} manage={manage} /> : null}
      {tab === "list" && lead ? <DutyList school={school} /> : null}
      {tab === "changes" && lead ? <Changes school={school} manage={manage} /> : null}
      {tab === "setup" && setupView ? <Setup school={school} canEdit={setupEdit} /> : null}
    </SSubPage>
  );
};

/* ---------- مناوباتي ---------- */
function MyDuties({ school }: { school: string }) {
  const [range, setRange] = useState("week");
  const from = range === "past" ? addDays(today(), -30) : range === "week" ? weekStartOf(today()) : today();
  const to = range === "past" ? today() : range === "week" ? addDays(weekStartOf(today()), 6) : addDays(today(), 60);
  const q = useLoad(() => fetchDuties(school, { scope: "mine", from, to }), [school, from, to]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const exec = async (d: DutyRow, done: boolean) => {
    const n = await ask.askText({ title: done ? "ملاحظة التنفيذ (اختيارية)" : "سبب تعذر التنفيذ", required: !done });
    if (n !== null) await run(() => dutyExec(d, done, n), done ? "وُثّق التنفيذ" : "وُثّق التعذر", q.reload);
  };
  const requestChange = async (d: DutyRow, kind: "excuse" | "change") => {
    const n = await ask.askText({ title: kind === "excuse" ? "سبب الاعتذار" : "ما التغيير المطلوب؟", required: true });
    if (n) await run(() => dutyRequestChange(d.id, kind, n), kind === "excuse" ? "أُرسل الاعتذار للوكيل" : "أُرسل طلب التغيير", q.reload);
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <SelectField label="الفترة" value={range} onChange={setRange}
        options={[{ value: "week", label: "هذا الأسبوع" }, { value: "upcoming", label: "القادمة (60 يومًا)" }, { value: "past", label: "السابقة (30 يومًا)" }]} />
      <AppText color={T.text2} style={{ fontSize: 11.5 }}>تظهر هنا المناوبات المنشورة فقط. الاعتذار لا يلغي المناوبة؛ يراجعه الوكيل.</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد مناوبات" onRetry={q.reload} render={(d) => {
        const live = d.status === "assigned";
        return (
          <StaffRow key={d.id} icon={CalendarCheck} tone={live ? "mint" : "muted"} title={d.post}
            lines={[`${dayName(d.date)} ⁦${d.date}⁩ · ⁦${hm(d.start_time)}–${hm(d.end_time)}⁩`, d.cancel_reason ? `السبب: ${d.cancel_reason}` : null, d.exec_note ? `ملاحظة التنفيذ: ${d.exec_note}` : null]}
            chips={[
              { label: DUTY_STATUS[d.status] ?? d.status, tone: live ? "mint" : "muted" },
              ...(d.substitute ? [{ label: "بديل", tone: "amber" as const }] : []),
              ...(live ? [{ label: EXEC_STATUS[d.exec_status] ?? d.exec_status, tone: d.exec_status === "done" ? "mint" as const : d.exec_status === "not_done" ? "danger" as const : "muted" as const }] : []),
              ...(live ? [{ label: d.ack_at ? "اطّلعت" : "لم تطّلع بعد", tone: d.ack_at ? "mint" as const : "amber" as const }] : []),
              ...(d.open_change ? [{ label: d.open_change === "excuse" ? "اعتذار قيد المراجعة" : "طلب تغيير قيد المراجعة", tone: "amber" as const }] : []),
            ]}>
            {live ? (
              <StaffActions>
                {!d.ack_at ? <Button title="إقرار الاستلام" disabled={busy} onPress={() => void run(() => dutyAck(d.id), "سُجّل اطلاعك", q.reload)} /> : null}
                {d.date <= today() && d.exec_status === "pending" ? <Button title="نُفذت" variant="secondary" disabled={busy} onPress={() => void exec(d, true)} /> : null}
                {d.date <= today() && d.exec_status === "pending" ? <Button title="تعذر التنفيذ" variant="secondary" disabled={busy} onPress={() => void exec(d, false)} /> : null}
                {!d.open_change && d.date >= today() ? <Button title="اعتذار" variant="secondary" disabled={busy} onPress={() => void requestChange(d, "excuse")} /> : null}
                {!d.open_change && d.date >= today() ? <Button title="طلب تغيير" variant="secondary" disabled={busy} onPress={() => void requestChange(d, "change")} /> : null}
              </StaffActions>
            ) : null}
          </StaffRow>
        );
      }} />
      {!q.loading && !q.error && !q.data?.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>ستظهر مناوباتك هنا بعد نشر الجدول.</AppText> : null}
      {ask.node}
    </View>
  );
}

/* ---------- جدول الأسبوع ---------- */
function WeekRoster({ school, manage }: { school: string; manage: boolean }) {
  const [week, setWeek] = useState(() => weekStartOf(today()));
  const [day, setDay] = useState("");
  const roster = useLoad(() => fetchRoster(school, week), [school, week]);
  const R = roster.data;
  const cov = useLoad(() => (R ? fetchCoverage(R.id) : Promise.resolve([])), [R?.id, R?.rev]);
  const asg = useLoad(() => (R ? fetchDuties(school, { scope: "all", from: week, to: addDays(week, 6) }) : Promise.resolve([])), [school, week, R?.id, R?.rev]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof rosterPreview>> | null>(null);
  const [adding, setAdding] = useState<{ post_id: string; date: string } | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [subFor, setSubFor] = useState<DutyRow | null>(null);
  const [pick, setPick] = useState("");
  const refresh = () => { roster.reload(); cov.reload(); asg.reload(); setPreview(null); };
  const open = async () => { if (await run(() => rosterOpen(school, week), "أُنشئ جدول الأسبوع كمسودة")) refresh(); };
  const suggest = async () => {
    if (!R) return;
    if (asg.data?.some((a) => a.status === "assigned")) {
      const okGo = await ask.confirm("اقتراح التوزيع", "سيُستبدل كل ما اقترحه النظام سابقًا في هذه المسودة، ويبقى ما أسندته يدويًا. متابعة؟", "متابعة");
      if (!okGo) return;
    }
    if (await run(() => rosterSuggest(R.id, R.rev), "اكتمل الاقتراح")) refresh();
  };
  const showPreview = async () => {
    if (!R) return;
    let p: Awaited<ReturnType<typeof rosterPreview>> | null = null;
    await run(async () => { p = await rosterPreview(R.id); }, "تمت المعاينة");
    if (p) setPreview(p);
  };
  const publish = async () => { if (R && (await run(() => rosterPublish(R.id, R.rev), "نُشر الجدول وأُشعر الموظفون المعنيون"))) refresh(); };
  const add = async () => {
    if (!adding || !picks.length || !R) return;
    let ok = 0;
    for (const u of picks) { if (await run(() => dutyAssign(R.id, adding.post_id, adding.date, u, newKey()), picks.length > 1 ? `أُسندت المناوبة (${ok + 1}/${picks.length})` : "أُسندت المناوبة")) ok++; }
    if (ok === picks.length) { setAdding(null); setPicks([]); }
    refresh();
  };
  const remove = async (a: DutyRow) => {
    if (!R) return;
    if (R.status === "draft") {
      if (await ask.confirm("حذف من المسودة", `حذف ${a.user_name ?? "الموظف"} من هذه المناوبة؟`, "حذف")) await run(() => dutyRemove(a.id, null), "حُذفت من المسودة", refresh);
      return;
    }
    const r = await ask.askText({ title: "سبب إلغاء المناوبة (يُبلغ الموظف)", required: true });
    if (r) await run(() => dutyRemove(a.id, r), "أُلغيت المناوبة وأُبلغ الموظف", refresh);
  };
  const substitute = async () => {
    if (!subFor || !pick) return;
    const r = await ask.askText({ title: "سبب تعيين البديل", required: true });
    if (!r) return;
    if (await run(() => dutySubstitute(subFor.id, pick, r, newKey()), "عُيّن البديل لهذا اليوم فقط")) { setSubFor(null); setPick(""); refresh(); }
  };
  const rows = (cov.data ?? []).filter((c) => !day || c.date === day);
  const byKey = (c: { date: string; post: string }) => (asg.data ?? []).filter((a) => a.date === c.date && a.post === c.post && a.status === "assigned");
  const conflicts = (asg.data ?? []).filter((a) => a.conflict);
  const gapsTotal = (cov.data ?? []).reduce((s, c) => s + Math.max(c.required - c.assigned, 0), 0);
  const report = R?.report;
  return (
    <View style={{ gap: 12 }}>
      {node}
      <View style={st.weekNav}>
        <Button title="الأسبوع السابق" variant="secondary" onPress={() => setWeek(addDays(week, -7))} />
        <Button title="الأسبوع التالي" variant="secondary" onPress={() => setWeek(addDays(week, 7))} />
      </View>
      <DateField label="بداية الأسبوع (الأحد)" value={week} onChange={(v) => v && setWeek(weekStartOf(v))} />
      <SelectField label="عرض يوم" value={day} onChange={setDay}
        options={[{ value: "", label: "عرض أسبوعي" }, ...Array.from({ length: 7 }, (_, i) => addDays(week, i)).map((d) => ({ value: d, label: `${dayName(d)} ${d}` }))]} />
      {roster.loading ? null : roster.error ? <Notice tone="error">تعذّر تحميل الجدول</Notice> : !R ? (
        <View style={st.panel}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>لا يوجد جدول مناوبات لهذا الأسبوع</AppText>
          {manage ? (
            <>
              <AppText color={T.text2} style={{ fontSize: 12.5 }}>أنشئ مسودة ثم اقترح التوزيع أو أسند يدويًا.</AppText>
              <Button title="إنشاء جدول الأسبوع" disabled={busy} onPress={() => void open()} />
            </>
          ) : null}
        </View>
      ) : (
        <>
          <View style={st.panel}>
            <View style={st.rowWrap}>
              <AppText weight="extrabold" color={R.status === "published" ? "#0F5145" : "#B45309"} style={{ fontSize: 13.5 }}>
                {R.status === "published" ? `منشور — إصدار ${R.version ?? 1}` : "مسودة (لا يراها الموظفون)"}
              </AppText>
              <AppText color={T.ink} style={{ fontSize: 13 }}>النقص في التغطية: {gapsTotal}</AppText>
              {conflicts.length ? <AppText weight="bold" color="#C0392B" style={{ fontSize: 12.5 }}>{`${conflicts.length} تعارض`}</AppText> : null}
            </View>
            {R.effective_from ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{`سريان من ${R.effective_from} · نُشر ${fmtTs(R.published_at)}`}</AppText> : null}
            {manage && R.status === "draft" ? (
              <StaffActions>
                <Button title="اقتراح توزيع" variant="secondary" disabled={busy} onPress={() => void suggest()} />
                <Button title="معاينة قبل النشر" disabled={busy} onPress={() => void showPreview()} />
              </StaffActions>
            ) : null}
          </View>
          {preview ? (
            <View style={[st.panel, st.preview]}>
              <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>معاينة النشر</AppText>
              <AppText color={T.ink} style={{ fontSize: 12.5 }}>{`سيُشعر ${preview.recipients.length} موظفًا فقط (المسندة إليهم مناوبات):`}</AppText>
              <View style={st.rowWrap}>
                {preview.recipients.map((r) => (
                  <View key={r.user_id} style={st.miniChip}><AppText color={T.ink} style={{ fontSize: 11.5 }}>{`${r.name} — ${r.count}`}</AppText></View>
                ))}
              </View>
              <AppText color={T.ink} style={{ fontSize: 12.5 }}>{`النقص في التغطية: ${preview.gaps}`}</AppText>
              {preview.conflicts.length ? (
                <Notice tone="error">
                  {`تعارضات تمنع النشر:\n${preview.conflicts.map((c) => `${c.name} — ${c.post} ${c.date}: ${c.reason}`).join("\n")}`}
                </Notice>
              ) : <AppText color="#0F5145" style={{ fontSize: 12.5 }}>لا توجد تعارضات.</AppText>}
              {manage ? (
                <StaffActions>
                  <Button title="نشر الجدول" disabled={busy || preview.conflicts.length > 0} onPress={() => void publish()} />
                  <Button title="إغلاق" variant="secondary" onPress={() => setPreview(null)} />
                </StaffActions>
              ) : null}
            </View>
          ) : null}
          {report?.method ? (
            <View style={st.panel}>
              <AppText weight="extrabold" color={T.ink} style={{ fontSize: 13.5 }}>{`طريقة الاقتراح وما لم يُغطَّ (${report.gaps?.length ?? 0})`}</AppText>
              <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{report.method}</AppText>
              {(report.gaps ?? []).map((g, k) => (
                <View key={k} style={st.gapRow}>
                  <AppText color={T.ink} style={{ fontSize: 12, lineHeight: 18 }}>
                    {`${dayName(g.date)} ${g.date} — ${g.post} ${hm(g.start)}: ينقص ${g.missing} من المؤهلين (${g.eligible}). الأسباب: ${Object.entries(g.reasons ?? {}).map(([r, n]) => `${r} (${n})`).join("، ") || "—"}`}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}
          {conflicts.length ? (
            <Notice tone="error">{`تعارضات حالية (لم يُغيَّر أي شيء تلقائيًا)\n${conflicts.map((a) => `${a.user_name} — ${a.post} ${a.date}: ${a.conflict}`).join("\n")}`}</Notice>
          ) : null}
          <StaffList loading={cov.loading || asg.loading} error={cov.error || asg.error} rows={rows} emptyTitle="لا توجد مواقع مناوبة فعالة في أيام الدراسة" onRetry={refresh} render={(c) => {
            const people = byKey(c);
            const short = c.required - c.assigned;
            return (
              <View key={c.date + c.post_id} style={st.panel}>
                <View style={st.rowWrap}>
                  <AppText weight="extrabold" color={T.ink} style={{ fontSize: 13.5 }}>{`${dayName(c.date)} ⁦${c.date}⁩`}</AppText>
                  <AppText color={T.ink} style={{ fontSize: 13 }}>{c.post}</AppText>
                  <AppText color={T.text2} style={{ fontSize: 11.5 }}>{`${DUTY_KIND[c.kind] ?? c.kind} · ⁦${hm(c.start_time)}–${hm(c.end_time)}⁩`}</AppText>
                  <AppText weight="bold" color={short > 0 ? "#C0392B" : "#0F5145"} style={{ fontSize: 12.5 }}>{`${c.assigned}/${c.required}`}</AppText>
                </View>
                {people.length ? (
                  <View style={st.rowWrap}>
                    {people.map((a) => (
                      <View key={a.id} style={[st.miniChip, a.conflict ? { borderColor: "#C0392B" } : null]}>
                        <AppText color={T.ink} style={{ fontSize: 11.5 }}>
                          {a.user_name}
                          {a.substitute ? " (بديل)" : ""}
                          {R.status === "published" ? ` · ${a.ack_at ? "اطّلع" : "لم يطّلع"} · ${EXEC_STATUS[a.exec_status] ?? a.exec_status}` : ""}
                          {a.open_change ? (a.open_change === "excuse" ? " · اعتذار" : " · طلب تغيير") : ""}
                        </AppText>
                        {manage && R.status === "published" && c.date >= today() ? (
                          <Button title="بديل" variant="ghost" onPress={() => { setSubFor(a); setPick(""); }} />
                        ) : null}
                        {manage ? <Button title={R.status === "draft" ? "حذف" : "إلغاء"} variant="ghost" onPress={() => void remove(a)} /> : null}
                      </View>
                    ))}
                  </View>
                ) : null}
                {manage ? <Button title="إسناد" variant="secondary" onPress={() => { setAdding({ post_id: c.post_id, date: c.date }); setPicks([]); }} /> : null}
                {manage && adding && adding.post_id === c.post_id && adding.date === c.date ? (
                  <View style={{ gap: 8 }}>
                    <PeoplePick purpose="duty" school={school} post={c.post_id} label="الموظفون (يمكن اختيار أكثر من شخص)" exclude={people.map((p) => p.user_id ?? "")} value={picks} onChange={setPicks} />
                    <StaffActions>
                      <Button title={picks.length > 1 ? `إسناد (${picks.length})` : "إسناد"} disabled={busy || !picks.length} onPress={() => void add()} />
                      <Button title="إلغاء" variant="secondary" onPress={() => setAdding(null)} />
                    </StaffActions>
                    <AppText color={T.text2} style={{ fontSize: 11.5 }}>يرفض النظام أي شخص لديه حصة أو غياب أو عدم توافر أو مناوبة متداخلة.</AppText>
                  </View>
                ) : null}
                {manage && subFor && people.some((p) => p.id === subFor.id) ? (
                  <View style={[st.panel, { backgroundColor: "#F3F9F6" }]}>
                    <AppText color={T.ink} style={{ fontSize: 12.5 }}>{`بديل عن ${subFor.user_name} ليوم ${c.date} فقط:`}</AppText>
                    <PeoplePick purpose="duty" school={school} post={c.post_id} label="البديل" single exclude={[subFor.user_id ?? ""]} value={pick ? [pick] : []} onChange={(v) => setPick(v[0] ?? "")} />
                    <StaffActions>
                      <Button title="تعيين البديل" disabled={busy || !pick} onPress={() => void substitute()} />
                      <Button title="إلغاء" variant="secondary" onPress={() => setSubFor(null)} />
                    </StaffActions>
                  </View>
                ) : null}
              </View>
            );
          }} />
          <SSection title="سجل الجدول" />
          <Timeline entity="duty" id={R.id} reloadKey={R.rev} />
        </>
      )}
      {ask.node}
    </View>
  );
}

/* ---------- القائمة والتقارير ---------- */
function DutyList({ school }: { school: string }) {
  const t = today();
  const [from, setFrom] = useState(weekStartOf(t));
  const [to, setTo] = useState(addDays(weekStartOf(t), 6));
  const [status, setStatus] = useState("");
  const [post, setPost] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const posts = useLoad(() => fetchDutyPosts(school), [school]);
  const list = useLoad(() => fetchDuties(school, { scope: "all", from, to, status, post, q, page, size: 25 }), [school, from, to, status, post, q, page]);
  const load = useLoad(() => dutyLoad(school, from, to), [school, from, to]);
  const total = Number(list.data?.[0]?.total ?? 0);
  const reset = () => setPage(0);
  return (
    <View style={{ gap: 12 }}>
      <DateField label="من" value={from} onChange={(v) => { setFrom(v); reset(); }} />
      <DateField label="إلى" value={to} onChange={(v) => { setTo(v); reset(); }} />
      <SelectField label="الحالة" value={status} onChange={(v) => { setStatus(v); reset(); }}
        options={[{ value: "", label: "كل الحالات" }, ...Object.entries(DUTY_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <SelectField label="الموقع" value={post} onChange={(v) => { setPost(v); reset(); }}
        options={[{ value: "", label: "كل المواقع" }, ...(posts.data ?? []).map((p) => ({ value: p.id, label: p.name }))]} />
      <TextField label="بحث" placeholder="بحث بالاسم أو الموقع" value={q} onChangeText={(v) => { setQ(v); reset(); }} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد مناوبات" onRetry={list.reload} render={(d) => (
        <StaffRow key={d.id} icon={UserCheck} tone={d.status === "assigned" ? "mint" : "muted"} title={`${d.user_name ?? "—"}${d.substitute ? " (بديل)" : ""}`}
          lines={[`${dayName(d.date)} ⁦${d.date}⁩ · ${d.post} · ⁦${hm(d.start_time)}–${hm(d.end_time)}⁩`, d.exec_note ?? d.cancel_reason ?? null]}
          chips={[
            { label: DUTY_STATUS[d.status] ?? d.status, tone: d.status === "assigned" ? "mint" : "muted" },
            { label: `الإقرار: ${d.ack_at ? "نعم" : "لا"}`, tone: d.ack_at ? "mint" : "muted" },
            { label: EXEC_STATUS[d.exec_status] ?? d.exec_status, tone: d.exec_status === "done" ? "mint" : d.exec_status === "not_done" ? "danger" : "muted" },
            { label: d.roster_status === "published" ? "منشور" : "مسودة", tone: d.roster_status === "published" ? "blue" : "amber" },
          ]} />
      )} />
      <Pager page={page} total={total} onPage={setPage} />
      <SSection title="عبء المناوبات في الفترة" />
      <StaffList loading={load.loading} error={load.error} rows={load.data} emptyTitle="لا توجد بيانات عبء" onRetry={load.reload} render={(r, i) => (
        <StaffRow key={`${r.user_id}-${i}`} icon={ShieldCheck} tone="blue" title={r.name ?? r.full_name ?? "—"} lines={[`المناوبات: ${r.count ?? r.duties ?? 0}`]} />
      )} />
    </View>
  );
}

/* ---------- طلبات الاعتذار والتغيير ---------- */
function Changes({ school, manage }: { school: string; manage: boolean }) {
  const [status, setStatus] = useState("open");
  const q = useLoad(() => dutyChangeList(school, status), [school, status]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const decide = async (id: string, accept: boolean) => {
    const n = await ask.askText({ title: accept ? "ملاحظة (اختيارية)" : "سبب الرفض", required: !accept });
    if (n === null || (!accept && !n)) return;
    await run(() => dutyDecideChange(id, accept, n), accept ? "قُبل الطلب" : "رُفض الطلب", q.reload);
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <SelectField label="الحالة" value={status} onChange={setStatus}
        options={[{ value: "open", label: "قيد المراجعة" }, { value: "accepted", label: "مقبولة" }, { value: "declined", label: "مرفوضة" }, { value: "", label: "الكل" }]} />
      <AppText color={T.text2} style={{ fontSize: 11.5 }}>القبول لا يلغي المناوبة؛ عيّن بديلًا من «جدول الأسبوع» عند الحاجة (تعيين البديل يقبل الطلب تلقائيًا).</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data} emptyTitle="لا توجد طلبات" onRetry={q.reload} render={(c) => (
        <StaffRow key={c.id} icon={Repeat} tone="amber" title={`${c.user_name} — ${c.post}`}
          lines={[`${dayName(c.date)} ⁦${c.date}⁩`, c.reason, c.decision_note ? `القرار: ${c.decision_note}` : null]}
          chips={[
            { label: c.kind === "excuse" ? "اعتذار" : "طلب تغيير", tone: "amber" },
            { label: c.status === "open" ? "قيد المراجعة" : c.status === "accepted" ? "مقبول" : "مرفوض", tone: c.status === "accepted" ? "mint" : c.status === "declined" ? "danger" : "muted" },
          ]}>
          {c.status === "open" && manage ? (
            <StaffActions>
              <Button title="قبول" disabled={busy} onPress={() => void decide(c.id, true)} />
              <Button title="رفض" variant="secondary" disabled={busy} onPress={() => void decide(c.id, false)} />
            </StaffActions>
          ) : null}
        </StaffRow>
      )} />
      {ask.node}
    </View>
  );
}

/* ---------- الإعداد والسياسة ---------- */
function Setup({ school, canEdit }: { school: string; canEdit: boolean }) {
  const settings = useLoad(() => fetchDutySettings(school), [school]);
  const posts = useLoad(() => fetchDutyPosts(school), [school]);
  const ex = useLoad(() => fetchDutyExempt(school), [school]);
  const dir = useLoad(() => fetchStaffDirectory(school), [school]);
  const dirName = (id: string) => (dir.data ?? []).find((p) => p.user_id === id)?.full_name ?? id;
  const { busy, run, node } = useRunner();
  const [cap, setCap] = useState("");
  const [lw, setLw] = useState("");
  const blank: Omit<DutyPost, "id"> & { id?: string } = { name: "", kind: "break", days: [0, 1, 2, 3, 4], start_time: "", end_time: "", required: 1, eligible_roles: ["teacher"], active: true };
  const [edit, setEdit] = useState<(Omit<DutyPost, "id"> & { id?: string }) | null>(null);
  const [exU, setExU] = useState("");
  const [exR, setExR] = useState("");
  const [exD, setExD] = useState("");
  const s = settings.data ?? { max_per_week: 3, load_weeks: 4 };
  const saveSettings = async () => {
    if (await run(() => dutySaveSettings(school, cap === "" ? s.max_per_week : Number(cap) || s.max_per_week, lw === "" ? s.load_weeks : Number(lw) || s.load_weeks), "حُفظت السياسة")) settings.reload();
  };
  const savePost = async () => {
    if (!edit) return;
    if (await run(() => dutySavePost(edit.id ?? null, school, edit), "حُفظ الموقع")) { setEdit(null); posts.reload(); }
  };
  const addExempt = async () => {
    if (!exU) return;
    if (await run(() => dutySetExempt(school, exU, exR, exD || null, false), "أُضيف الاستثناء")) { setExU(""); setExR(""); setExD(""); ex.reload(); }
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <View style={st.panel}>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>سياسة العبء</AppText>
        <TextField label="الحد الأقصى للمناوبات أسبوعيًا للشخص" value={cap === "" ? String(s.max_per_week) : cap} onChangeText={setCap} keyboardType="number-pad" ltr maxLength={2} editable={canEdit} />
        <TextField label="أسابيع العبء السابق المحتسبة" value={lw === "" ? String(s.load_weeks) : lw} onChangeText={setLw} keyboardType="number-pad" ltr maxLength={2} editable={canEdit} />
        {canEdit ? <Button title="حفظ" disabled={busy} onPress={() => void saveSettings()} /> : null}
        <AppText color={T.text2} style={{ fontSize: 11.5 }}>لا ترتبط المناوبات بالإجازات أو الأجور أو الخصومات.</AppText>
      </View>
      <SSection title="مواقع المناوبة" end={canEdit ? <Button title="موقع جديد" variant="secondary" onPress={() => setEdit({ ...blank })} /> : undefined} />
      {edit ? (
        <View style={st.panel}>
          <TextField label="اسم الموقع" value={edit.name} onChangeText={(v) => setEdit({ ...edit, name: v })} />
          <SelectField label="النوع" value={edit.kind} onChange={(v) => setEdit({ ...edit, kind: v })} options={Object.entries(DUTY_KIND).map(([k, v]) => ({ value: k, label: v }))} />
          <TextField label="العدد المطلوب" value={String(edit.required)} onChangeText={(v) => setEdit({ ...edit, required: Math.max(1, Number(v) || 1) })} keyboardType="number-pad" ltr maxLength={2} />
          <View style={{ gap: 6 }}><AppText variant="label" color={T.ink}>من</AppText>
            <TimeField label="من" value={hm(edit.start_time)} onChange={(v) => setEdit({ ...edit, start_time: v })} /></View>
          <View style={{ gap: 6 }}><AppText variant="label" color={T.ink}>إلى</AppText>
            <TimeField label="إلى" value={hm(edit.end_time)} onChange={(v) => setEdit({ ...edit, end_time: v })} /></View>
          <AppText variant="label" color={T.ink}>الأيام</AppText>
          <View style={st.rowWrap}>
            {DAY_NAMES.map((d, k) => (
              <CheckChip key={k} label={d} on={edit.days.includes(k)} onToggle={() => setEdit({ ...edit, days: toggleArr(edit.days, k) })} />
            ))}
          </View>
          <AppText variant="label" color={T.ink}>الفئات المؤهلة</AppText>
          <View style={st.rowWrap}>
            {Object.entries(STAFF_ROLES).map(([k, v]) => (
              <CheckChip key={k} label={v} on={edit.eligible_roles.includes(k)} onToggle={() => setEdit({ ...edit, eligible_roles: toggleArr(edit.eligible_roles, k) })} />
            ))}
          </View>
          <CheckChip label="فعال" on={edit.active} onToggle={() => setEdit({ ...edit, active: !edit.active })} />
          <StaffActions>
            <Button title="حفظ الموقع" disabled={busy} onPress={() => void savePost()} />
            <Button title="إلغاء" variant="secondary" onPress={() => setEdit(null)} />
          </StaffActions>
        </View>
      ) : null}
      <StaffList loading={posts.loading} error={posts.error} rows={posts.data} emptyTitle="لا توجد مواقع" onRetry={posts.reload} render={(p) => (
        <StaffRow key={p.id} icon={SlidersHorizontal} tone={p.active ? "blue" : "muted"} title={p.name}
          lines={[`${DUTY_KIND[p.kind] ?? p.kind} · ⁦${hm(p.start_time)}–${hm(p.end_time)}⁩ · المطلوب ${p.required}`, `${(p.days ?? []).map((d) => DAY_NAMES[d]).join("، ")} · ${(p.eligible_roles ?? []).map((r) => STAFF_ROLES[r] ?? r).join("، ")}`]}
          chips={!p.active ? [{ label: "غير فعال", tone: "muted" }] : undefined}>
          {canEdit ? <StaffActions><Button title="تعديل" variant="secondary" onPress={() => setEdit({ ...p })} /></StaffActions> : null}
        </StaffRow>
      )} />
      {canEdit ? (
        <View style={st.panel}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>الاستثناءات التشغيلية</AppText>
          <PeoplePick purpose="duty" school={school} label="الموظف المستثنى" single value={exU ? [exU] : []} onChange={(v) => setExU(v[0] ?? "")} />
          <TextField label="السبب" value={exR} onChangeText={setExR} />
          <DateField label="حتى (اختياري)" value={exD} onChange={setExD} />
          <Button title="إضافة" disabled={busy || !exU} onPress={() => void addExempt()} />
          <StaffList loading={ex.loading} error={ex.error} rows={ex.data} emptyTitle="لا توجد استثناءات" onRetry={ex.reload} render={(x) => (
            <StaffRow key={x.user_id} icon={ShieldCheck} tone="amber" title={dirName(x.user_id)}
              lines={[`${x.reason ?? ""}${x.until ? ` (حتى ${x.until})` : ""}`]}>
              <StaffActions>
                <Button title="إزالة" variant="secondary" disabled={busy} onPress={() => void run(() => dutySetExempt(school, x.user_id, null, null, true), "أُزيل الاستثناء", ex.reload)} />
              </StaffActions>
            </StaffRow>
          )} />
        </View>
      ) : null}
    </View>
  );
}

const CheckChip: React.FC<{ label: string; on: boolean; onToggle: () => void }> = ({ label, on, onToggle }) => (
  <AppText onPress={onToggle} weight="semibold" color={on ? "#FFFFFF" : "#34544C"}
    style={{ fontSize: 12, backgroundColor: on ? "#0F5145" : "#E8F3EE", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, overflow: "hidden" }}
    accessibilityRole="button" accessibilityState={{ checked: on }}>{label}</AppText>
);

const st = StyleSheet.create({
  panel: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, gap: 8, borderWidth: 1, borderColor: "#E3EFE9" },
  preview: { borderColor: "#0F5145", borderWidth: 1.5 },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  weekNav: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  miniChip: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderColor: "#D6ECE3", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  gapRow: { backgroundColor: "#F3F9F6", borderRadius: 10, padding: 8 },
});
