import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Gavel, Users, Video } from "../../../lib/icons";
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
import { canOrganizeMeeting } from "../../../lib/staffCaps.admin";
import {
  MEETING_STATUS, PRIORITY, RSVP, TASK_STATUS, decisionCreate, fetchDecisions, fetchMeetings, fetchMeeting, fmtTs, meetingAttendance,
  meetingAudiencePreview, meetingCancel, meetingConflicts, meetingLiveLabel, meetingRsvp, meetingSave, meetingSend, meetingSetAudience,
  minutesConfirm, minutesSave, peoplePickByIds, riyadhDate, riyadhTime, fetchOrgSchools, hubDeptPeople,
  type AudienceTarget, type DeptRow, type MeetingDetail, type MeetingMember, type MeetingRow, type MinutesRow, type OrgSchool,
} from "../../../api/staff-admin";
import { AdmTabs, Pager, PeoplePick, Timeline, AdminFilesPanel, FilterSelect } from "./kit";
import { StaffTaskDetail } from "./TaskDetail";
import { MeetingRoom } from "../../teacher/MeetingRoom";
import { T } from "../../../theme/teacher";

const PAGE = 25;
const addMin = (hhmm: string, min: number) => { const [h, m] = hhmm.split(":").map(Number); const t = ((h || 0) * 60 + (m || 0) + min) % 1440; return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
const diffMin = (a: string, b: string) => { const [h1, m1] = a.split(":").map(Number); const [h2, m2] = b.split(":").map(Number); return (h2 || 0) * 60 + (m2 || 0) - ((h1 || 0) * 60 + (m1 || 0)); };

/** الاجتماعات والقرارات بنطاق الإدارة (مطابق admin.meetings.index): تبويبا الاجتماعات والقرارات. */
export const StaffMeetings: React.FC<{ onBack: () => void; initialTab?: string }> = ({ onBack, initialTab }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const [tab, setTab] = useState(initialTab ?? "meetings");
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  if (taskId) return <StaffTaskDetail id={taskId} onBack={() => setTaskId(null)} />;
  if (meetingId) return <MeetingPage id={meetingId} school={school} onBack={() => setMeetingId(null)} />;
  if (creating) return <MeetingForm school={school} onCancel={() => setCreating(false)} onDone={(id) => { setCreating(false); setMeetingId(id); }} />;
  return (
    <SSubPage title="الاجتماعات والقرارات" subtitle={active?.schoolName} onBack={onBack}>
      <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>الدعوات والحضور والمحاضر المثبتة والقرارات المرتبطة بالتكليفات.</AppText>
      <AdmTabs tabs={[["meetings", "الاجتماعات"], ["decisions", "القرارات"]]} tab={tab} onPick={setTab} />
      {tab === "meetings" ? <MeetingsTab school={school} onOpen={setMeetingId} onCreate={() => setCreating(true)} /> : <DecisionsTab school={school} onOpenTask={setTaskId} />}
    </SSubPage>
  );
};

/* ---------- تبويب الاجتماعات ---------- */
function MeetingsTab({ school, onOpen, onCreate }: { school: string; onOpen: (id: string) => void; onCreate: () => void }) {
  const cap = useStaffCan();
  const canOrganize = canOrganizeMeeting(cap.role);
  const [scope, setScope] = useState("mine");
  const [status, setStatus] = useState("upcoming");
  const [mode, setMode] = useState("");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);
  const list = useLoad(() => fetchMeetings(school, { scope, status, mode, q, from, to, page }), [school, scope, status, mode, q, from, to, page]);
  const total = Number(list.data?.[0]?.total ?? 0);
  const reset = () => setPage(0);
  const liveLabel = meetingLiveLabel;
  return (
    <View style={{ gap: 12 }}>
      <TextField label="بحث في الاجتماعات" placeholder="بحث بالعنوان أو الغرض أو جدول الأعمال" value={q} onChangeText={(v) => { setQ(v); reset(); }} />
      <FilterSelect label="النطاق" value={scope} onChange={(v) => { setScope(v); reset(); }}
        options={[{ value: "mine", label: "اجتماعاتي" }, { value: "all", label: "كل ما أستطيع رؤيته" }]} />
      <FilterSelect label="الحالة" value={status} onChange={(v) => { setStatus(v); reset(); }}
        options={[{ value: "", label: "كل الحالات" }, { value: "upcoming", label: "القادمة" }, { value: "invites", label: "دعوات بانتظار ردي" }, { value: "ended", label: "المنتهية" }, { value: "cancelled", label: "الملغاة" }, { value: "draft", label: "المسودات" }]} />
      <FilterSelect label="النوع" value={mode} onChange={(v) => { setMode(v); reset(); }}
        options={[{ value: "", label: "حضوري وافتراضي" }, { value: "in_person", label: "حضوري" }, { value: "virtual", label: "افتراضي" }]} />
      <DateField label="من" value={from} onChange={(v) => { setFrom(v); reset(); }} />
      <DateField label="إلى" value={to} onChange={(v) => { setTo(v); reset(); }} />
      {canOrganize ? <Button title="اجتماع جديد" onPress={onCreate} /> : null}
      <AppText color={T.text2} style={{ fontSize: 11.5 }}>{`${total} نتيجة`}</AppText>
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد اجتماعات" onRetry={list.reload} render={(m: MeetingRow) => (
        <StaffRow key={m.id} icon={m.mode === "virtual" ? Video : Users} tone={m.status === "cancelled" ? "muted" : m.status === "held" ? "mint" : "blue"} title={m.title} onPress={() => onOpen(m.id)}
          lines={[`${riyadhDate(m.starts_at)} ⁦${riyadhTime(m.starts_at)}⁩ · ${m.duration_min ?? 0} دقيقة${m.school_name ? ` · ${m.school_name}` : ""}${m.location ? ` · ${m.location}` : ""}`, `المنظم: ${m.organizer_name ?? "—"} · ${m.members ?? 0} مدعو`]}
          chips={[
            { label: liveLabel(m), tone: m.status === "cancelled" ? "muted" : m.live_status === "live" ? "danger" : m.status === "held" ? "mint" : "amber" },
            { label: m.mode === "virtual" ? "افتراضي — صوت وشاشة" : "حضوري", tone: "muted" },
            ...(m.scope === "org" ? [{ label: "بين الفروع", tone: "blue" as const }] : []),
            ...(m.privacy === "restricted" ? [{ label: "مقيد", tone: "danger" as const }] : []),
            ...(m.my_rsvp ? [{ label: RSVP[m.my_rsvp] ?? m.my_rsvp, tone: "muted" as const }] : []),
            ...(m.am_organizer ? [{ label: "أنا المنظم", tone: "mint" as const }] : []),
          ]} />
      )} />
      <Pager page={page} total={total} onPage={setPage} size={PAGE} />
    </View>
  );
}

/* ---------- تبويب القرارات ---------- */
function DecisionsTab({ school, onOpenTask }: { school: string; onOpenTask: (id: string) => void }) {
  const [scope, setScope] = useState("mine");
  const [status, setStatus] = useState("open");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const list = useLoad(() => fetchDecisions(school, { scope, status, q, page }), [school, scope, status, q, page]);
  const total = Number(list.data?.[0]?.total ?? 0);
  const reset = () => setPage(0);
  return (
    <View style={{ gap: 12 }}>
      <TextField label="بحث في القرارات" placeholder="بحث في نص القرار" value={q} onChangeText={(v) => { setQ(v); reset(); }} />
      <FilterSelect label="النطاق" value={scope} onChange={(v) => { setScope(v); reset(); }}
        options={[{ value: "mine", label: "المسندة إليّ" }, { value: "all", label: "كل ما أستطيع رؤيته" }]} />
      <FilterSelect label="الحالة" value={status} onChange={(v) => { setStatus(v); reset(); }}
        options={[{ value: "", label: "كل الحالات" }, { value: "open", label: "المفتوحة" }, { value: "overdue", label: "المتأخرة" }, ...Object.entries(TASK_STATUS).map(([k, v]) => ({ value: k, label: v }))]} />
      <AppText color={T.text2} style={{ fontSize: 11.5 }}>{`حالة القرار هي حالة التكليف المرتبط به نفسها. ${total} نتيجة`}</AppText>
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد قرارات" onRetry={list.reload} render={(d) => (
        <StaffRow key={d.id} icon={Gavel} tone={d.status === "done" ? "mint" : "violet"} title={d.body} onPress={() => d.task_id && onOpenTask(d.task_id)}
          lines={[`مسؤول التنفيذ: ${d.assignee_name ?? "—"} · الموعد ⁦${d.due_date ?? "—"}⁩ · أولوية ${PRIORITY[d.priority] ?? d.priority}`, d.meeting_title ? `الاجتماع: ${d.meeting_title}` : null]}
          chips={[
            { label: TASK_STATUS[d.status] ?? d.status, tone: d.status === "done" ? "mint" : d.status === "cancelled" ? "muted" : "amber" },
            ...(d.overdue ? [{ label: "متأخر", tone: "danger" as const }] : []),
            ...(d.priority === "high" ? [{ label: "أولوية عالية", tone: "danger" as const }] : []),
          ]} />
      )} />
      <Pager page={page} total={total} onPage={setPage} size={PAGE} />
    </View>
  );
}

/* ---------- منتقي الأقسام (مثل DeptPicker في المنصة) ---------- */
function DeptPick({ org, schools, value, onChange }: { org: string; schools: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const key = [...schools].sort().join(",");
  const q2 = useLoad(() => (org && schools.length ? hubDeptPeople(org, schools) : Promise.resolve([] as DeptRow[])), [org, key]);
  if (!schools.length) return null;
  if (q2.loading) return <AppText color={T.text2} style={{ fontSize: 11.5 }}>جارٍ تحميل الأقسام…</AppText>;
  const rows = q2.data ?? [];
  if (!rows.length) return <AppText color={T.text2} style={{ fontSize: 11.5 }}>لا توجد أقسام في الفروع المختارة.</AppText>;
  const byBranch = new Map<string, DeptRow[]>();
  for (const dep of rows) byBranch.set(dep.school_name, [...(byBranch.get(dep.school_name) ?? []), dep]);
  return (
    <View style={{ gap: 8 }}>
      {[...byBranch.entries()].map(([branch, ds]) => (
        <View key={branch} style={st.panel}>
          <AppText weight="bold" color={T.text2} style={{ fontSize: 12 }}>{branch}</AppText>
          <View style={st.rowWrap}>
            {ds.map((dep) => (
              <Pressable key={dep.id} accessibilityRole="button" accessibilityState={{ checked: value.includes(dep.id) }}
                onPress={() => onChange(value.includes(dep.id) ? value.filter((x) => x !== dep.id) : [...value, dep.id])}
                style={[st.catChip, value.includes(dep.id) && st.catChipOn]}>
                <AppText weight="semibold" color={value.includes(dep.id) ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{`${dep.name} (${dep.people?.length ?? 0})`}</AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

/* ---------- إنشاء/تعديل اجتماع ---------- */
export const StaffMeetingForm = MeetingForm;

function MeetingForm({ school, meeting, members, onDone, onCancel }: {
  school: string; meeting?: MeetingDetail | null; members?: MeetingMember[];
  onDone: (id: string) => void; onCancel: () => void;
}) {
  const { session, active } = useAuth();
  const me = session?.user?.id ?? "";
  const owner = active?.role === "org_owner";
  const orgId = active?.orgId ?? "";
  const [clientId] = useState(newKey);
  const start = meeting ? riyadhTime(meeting.starts_at) : "";
  const [d, setD] = useState({
    title: meeting?.title ?? "", purpose: meeting?.purpose ?? "", date: meeting ? riyadhDate(meeting.starts_at) : "", time: start,
    end: meeting ? addMin(start, meeting.duration_min ?? 60) : "", location: meeting?.location ?? "", link: meeting?.link ?? "", agenda: meeting?.agenda ?? "",
    privacy: meeting?.privacy ?? "normal", needs_rsvp: meeting?.needs_rsvp ?? true, minutes_writer: meeting?.minutes_writer ?? "",
    members: members?.map((x) => x.user_id) ?? ([] as string[]), mode: meeting?.mode ?? "in_person", scope: meeting?.scope ?? "school", host: meeting?.school_id ?? school, change_reason: "",
  });
  const a0 = meeting?.audience;
  const [aud, setAud] = useState({ on: !!a0, all_schools: !!a0?.all_schools, schools: (a0?.schools ?? []) as string[], categories: (a0?.categories ?? []) as string[], departments: (a0?.departments ?? []) as string[] });
  const { busy, run, node } = useRunner();
  const host = d.host || school;
  const canAud = !meeting || meeting.status === "draft";
  const schools = useLoad(() => (owner && orgId ? fetchOrgSchools(orgId) : Promise.resolve([] as OrgSchool[])), [owner, orgId]);
  const audSchools = d.scope === "school" ? [host] : aud.all_schools ? (schools.data ?? []).map((x) => x.id) : aud.schools;
  const target: AudienceTarget | null = aud.on && canAud ? { mode: "all", all_schools: aud.all_schools, schools: d.scope === "school" ? [host] : aud.schools, categories: aud.categories, departments: aud.departments } : null;
  const preview = useLoad(async () => {
    if (!target || !host || !aud.categories.length || (d.scope === "org" && !audSchools.length)) return null;
    return meetingAudiencePreview(host, d.scope, target, d.members);
  }, [target ? JSON.stringify(target) : "", host, d.scope, d.members.join(",")]);
  const chosen = useLoad(async () => {
    const ids = [d.minutes_writer].filter(Boolean);
    return ids.length ? peoplePickByIds("meeting", host, ids, d.scope === "org" ? orgId : null) : [];
  }, [host, d.minutes_writer, d.scope, orgId]);
  const instant = () => {
    const now = new Date(Date.now() + 3 * 3600e3);
    const t = now.toISOString().slice(11, 16);
    setD({ ...d, mode: "virtual", date: now.toISOString().slice(0, 10), time: t, end: addMin(t, 30) });
  };
  const save = async () => {
    if (!d.title.trim() || !d.date || !d.time || !d.end) return;
    if (diffMin(d.time, d.end) < 5) return;
    if (d.mode === "in_person" && !d.location.trim()) return;
    if (target && !aud.categories.length) return;
    if (meeting?.status === "scheduled" && !d.change_reason.trim()) return;
    let saved: { id: string; rev: number } | null = null;
    const okSave = await run(async () => {
      saved = await meetingSave(meeting ?? null, host, d, meeting?.rev ?? null, meeting ? null : clientId);
      if (target || meeting?.audience) await meetingSetAudience(saved!.id, (saved as { rev: number }).rev, target ?? { mode: "all", all_schools: false, schools: [host], categories: [], departments: [] });
    }, meeting ? (meeting.status === "scheduled" ? "حُفظ التعديل وأُبلغ المدعوون بالسبب" : "حُفظ التعديل") : "حُفظت المسودة — لم تُرسل أي دعوة بعد");
    if (okSave && saved) onDone((saved as { id: string }).id);
  };
  const memberIds = d.members;
  return (
    <SSubPage title={meeting ? "تعديل الاجتماع" : "اجتماع جديد"} onBack={onCancel}>
      {node}
      <View style={st.panel}>
        <TextField label="العنوان" value={d.title} onChangeText={(v) => setD({ ...d, title: v })} />
        <TextField label="الهدف" value={d.purpose} onChangeText={(v) => setD({ ...d, purpose: v })} />
        <TextField label="جدول الأعمال" value={d.agenda} onChangeText={(v) => setD({ ...d, agenda: v })} multiline />
        <SelectField label="نوع الاجتماع" value={d.mode} onChange={(v) => setD({ ...d, mode: v })}
          options={[{ value: "in_person", label: "حضوري" }, { value: "virtual", label: "افتراضي — صوت ومشاركة شاشة" }]} />
        {!meeting ? <Button title="اجتماع أونلاين فوري (يبدأ الآن)" variant="secondary" onPress={instant} /> : null}
        {owner ? (
          <>
            <SelectField label="نطاق المدعوين" value={d.scope} onChange={(v) => setD({ ...d, scope: v, members: [], minutes_writer: "" })}
              options={[{ value: "school", label: "فرع واحد (الفرع المستضيف)" }, { value: "org", label: "عدة فروع داخل المؤسسة" }]} />
            <SelectField label="الفرع المستضيف" value={d.host} onChange={(v) => setD({ ...d, host: v, members: d.scope === "school" ? [] : d.members })}
              options={[{ value: "", label: "اختر الفرع" }, ...(schools.data ?? []).map((x) => ({ value: x.id, label: x.name }))]} />
          </>
        ) : null}
        <DateField label="التاريخ" value={d.date} onChange={(v) => setD({ ...d, date: v })} />
        <View style={{ gap: 6 }}><AppText variant="label" color={T.ink}>البداية (الرياض)</AppText>
          <TimeField label="البداية (الرياض)" value={d.time} onChange={(v) => setD({ ...d, time: v, end: d.end || (v ? addMin(v, 60) : "") })} /></View>
        <View style={{ gap: 6 }}><AppText variant="label" color={T.ink}>النهاية (الرياض)</AppText>
          <TimeField label="النهاية (الرياض)" value={d.end} onChange={(v) => setD({ ...d, end: v })} /></View>
        {d.mode === "in_person" ? (
          <>
            <TextField label="القاعة أو المكان" value={d.location} onChangeText={(v) => setD({ ...d, location: v })} />
            <TextField label="رابط خارجي (اختياري)" value={d.link} onChangeText={(v) => setD({ ...d, link: v })} ltr placeholder="https://" />
          </>
        ) : <Notice tone="info">تُنشأ غرفة صوت ومشاركة شاشة داخل ركاز للمنظم والمدعوين فقط بعد إرسال الدعوات. لا كاميرا ولا تسجيل.</Notice>}
        <SelectField label="نطاق الاطلاع" value={d.privacy} onChange={(v) => setD({ ...d, privacy: v })}
          options={[{ value: "normal", label: "عادي (تراه إدارة المدرسة المستضيفة)" }, { value: "restricted", label: "مقيد (المنظم والمدعوون وكاتب المحضر فقط)" }]} />
        <SelectField label="كاتب المحضر" value={d.minutes_writer} onChange={(v) => setD({ ...d, minutes_writer: v })}
          options={[{ value: "", label: "أنا (المنظم)" }, ...memberIds.map((u) => ({ value: u, label: (chosen.data ?? []).find((p) => p.user_id === u)?.full_name ?? "مستخدم" }))]} />
        <PeoplePick purpose="meeting" school={host} org={d.scope === "org" ? orgId : null} label="المدعوون" exclude={[me]} value={d.members}
          onChange={(v) => setD({ ...d, members: v, minutes_writer: v.includes(d.minutes_writer) ? d.minutes_writer : "" })} />
        <AppText color={T.text2} style={{ fontSize: 11.5 }}>كل شخص يُدعى مرة واحدة ولو تعددت أدواره. اختيار الفئة يعرض أسماءها فقط، ولا يُدعى أحد حتى تختاره.</AppText>
        {canAud ? (
          <View style={st.aud}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 13.5 }}>دعوة فئة كاملة</AppText>
            <SelectField label="طريقة الدعوة" value={aud.on ? "all" : "picks"} onChange={(v) => setAud({ ...aud, on: v === "all" })}
              options={[{ value: "picks", label: "اختيار أشخاص بالاسم فقط" }, { value: "all", label: "جميع المطابقين" }]} />
            {aud.on ? (
              <>
                {d.scope === "org" ? (
                  <>
                    <AppText variant="label" color={T.ink}>فروع الدعوة</AppText>
                    <View style={st.rowWrap}>
                      <Pressable accessibilityRole="button" accessibilityState={{ checked: aud.all_schools }}
                        onPress={() => setAud({ ...aud, all_schools: !aud.all_schools, departments: [] })}
                        style={[st.catChip, aud.all_schools && st.catChipOn]}>
                        <AppText weight="semibold" color={aud.all_schools ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>جميع الفروع</AppText>
                      </Pressable>
                      {!aud.all_schools ? (schools.data ?? []).map((x) => (
                        <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ checked: aud.schools.includes(x.id) }}
                          onPress={() => setAud({ ...aud, schools: aud.schools.includes(x.id) ? aud.schools.filter((s2) => s2 !== x.id) : [...aud.schools, x.id], departments: [] })}
                          style={[st.catChip, aud.schools.includes(x.id) && st.catChipOn]}>
                          <AppText weight="semibold" color={aud.schools.includes(x.id) ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{x.name}</AppText>
                        </Pressable>
                      )) : null}
                    </View>
                  </>
                ) : null}
                <AppText variant="label" color={T.ink}>فئات الدعوة</AppText>
                <View style={st.rowWrap}>
                  {[["guardian", "أولياء الأمور"], ["teacher", "المعلمون"], ["staff", "الإداريون"], ["maint_school", "صيانة المدارس"], ["maint_bus", "صيانة الباصات"]].map(([k, l]) => (
                    <Pressable key={k} accessibilityRole="button" accessibilityState={{ checked: aud.categories.includes(k!) }}
                      onPress={() => setAud({ ...aud, categories: aud.categories.includes(k!) ? aud.categories.filter((x) => x !== k) : [...aud.categories, k!] })}
                      style={[st.catChip, aud.categories.includes(k!) && st.catChipOn]}>
                      <AppText weight="semibold" color={aud.categories.includes(k!) ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{l}</AppText>
                    </Pressable>
                  ))}
                </View>
                <AppText color={T.text2} style={{ fontSize: 11.5 }}>الأقسام والأشخاص المرتبطون بها (اختياري):</AppText>
                <DeptPick org={orgId} schools={audSchools} value={aud.departments} onChange={(v) => setAud({ ...aud, departments: v })} />
                <Notice tone="info">
                  {preview.loading ? "جارٍ حساب المدعوين…" : preview.error ? "تعذّر حساب العدد" : preview.data
                    ? `عدد المدعوين الفريدين: ${(preview.data as { count?: number }).count ?? 0}${Object.entries((preview.data as { by_school?: Record<string, number> }).by_school ?? {}).map(([n, k]) => ` — ${n}: ${k}`).join("")}`
                    : "اختر الفروع والفئات لعرض العدد."}
                </Notice>
                <AppText color={T.text2} style={{ fontSize: 11.5 }}>يتحقق الخادم من القائمة عند إرسال الدعوات، ويرفض الإرسال إذا تغيّرت بعد الحفظ. الطلاب لا يُدعون.</AppText>
              </>
            ) : null}
          </View>
        ) : null}
        <AppText color={T.text2} style={{ fontSize: 11.5 }}>لا يُدرج الطلاب وأولياء الأمور والحسابات الموقوفة. لا تُنشأ مجموعة تواصل يدوية.</AppText>
        <Pressable accessibilityRole="button" accessibilityState={{ checked: d.needs_rsvp }} onPress={() => setD({ ...d, needs_rsvp: !d.needs_rsvp })} style={st.catChip}>
          <AppText weight="semibold" color="#34544C" style={{ fontSize: 12.5 }}>{d.needs_rsvp ? "✓ " : ""}يُطلب من المدعوين القبول أو الاعتذار</AppText>
        </Pressable>
        {meeting?.status === "scheduled" ? <TextField label="سبب التعديل (يُبلغ للمدعوين)" value={d.change_reason} onChangeText={(v) => setD({ ...d, change_reason: v })} /> : null}
        <StaffActions>
          <Button title={busy ? "جارٍ الحفظ…" : meeting?.status === "scheduled" ? "حفظ التعديل وإبلاغ المدعوين" : "حفظ مسودة"} disabled={busy} onPress={() => void save()} />
          <Button title="إلغاء" variant="secondary" onPress={onCancel} />
        </StaffActions>
      </View>
    </SSubPage>
  );
}

/* ---------- صفحة الاجتماع ---------- */
export const StaffMeetingPage = MeetingPage;

function MeetingPage({ id, school, onBack }: { id: string; school: string; onBack: () => void }) {
  const { session } = useAuth();
  const me = session?.user?.id ?? "";
  const q = useLoad(() => fetchMeeting(id), [id]);
  const data = q.data;
  const m = data?.m;
  const org = !!m && m.organizer === me;
  const conflicts = useLoad(() => (m && org && ["draft", "scheduled"].includes(m.status) ? meetingConflicts(id) : Promise.resolve([])), [id, m?.rev, org, m?.status]);
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState(false);
  const [room, setRoom] = useState(false);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const refresh = () => { q.reload(); conflicts.reload(); };
  if (room && m) return <MeetingRoom meetingId={id} title={m.title} onBack={() => { setRoom(false); refresh(); }} />;
  if (editing && m) return <MeetingForm school={school} meeting={m} members={data?.members} onCancel={() => setEditing(false)} onDone={() => { setEditing(false); refresh(); }} />;
  const members = data?.members ?? [];
  const names = data?.names ?? {};
  const nm = (u: string) => names[u] ?? "مستخدم غير متاح";
  const mine = members.find((x) => x.user_id === me);
  const writer = org || m?.minutes_writer === me;
  const started = !!m && Date.parse(m.starts_at) - 15 * 60e3 <= Date.now();
  const rsvp = async (v: "accepted" | "rejected" | "declined") => {
    let note: string | null = null;
    if (v !== "accepted") {
      note = await ask.askText({ title: v === "rejected" ? "سبب رفض الدعوة (يصل للمنظم)" : "سبب الاعتذار (يصل للمنظم)", required: true });
      if (!note?.trim()) return;
    }
    await run(() => meetingRsvp(id, v, note), v === "accepted" ? "سُجّل قبولك" : v === "rejected" ? "سُجّل رفضك" : "سُجّل اعتذارك", refresh);
  };
  const cancel = async () => {
    if (!m) return;
    const r = await ask.askText({ title: "سبب الإلغاء (يُبلغ المدعوون)", required: true });
    if (r) await run(() => meetingCancel(id, r, m.rev), "أُلغي الاجتماع", refresh);
  };
  const send = async () => {
    if (!m) return;
    if (await run(() => meetingSend(id, m.rev), "أُرسلت الدعوات")) { setPreview(false); refresh(); }
  };
  return (
    <SSubPage title={m?.title ?? "الاجتماع"} subtitle={m ? `${riyadhDate(m.starts_at)} ⁦${riyadhTime(m.starts_at)}⁩ · ${m.duration_min ?? 0} دقيقة · ${m.mode === "virtual" ? "افتراضي" : "حضوري"}` : undefined}
      onBack={onBack} refreshing={q.loading} onRefresh={refresh}>
      {node}
      {q.error ? <Notice tone="error">تعذّر تحميل الاجتماع</Notice> : null}
      {!q.loading && !m && !q.error ? <Notice tone="info">الاجتماع غير موجود أو لا تملك صلاحية رؤيته</Notice> : null}
      {m ? (
        <>
          <View style={st.panel}>
            {m.purpose ? <Row k="الهدف" v={m.purpose} /> : null}
            <Row k="الحالة" v={meetingLiveLabel(m)} />
            {m.location ? <Row k="المكان" v={m.location} /> : null}
            <Row k="المنظم" v={nm(m.organizer)} />
            <Row k="نطاق الاطلاع" v={m.privacy === "restricted" ? "مقيد" : "عادي"} />
            {m.agenda ? <Row k="جدول الأعمال" v={m.agenda} /> : null}
            {m.cancel_reason ? <Notice tone="error">{`سبب الإلغاء: ${m.cancel_reason}`}</Notice> : null}
          </View>
          <View style={st.panel}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>الإجراءات</AppText>
            {org && ["draft", "scheduled"].includes(m.status) ? <Button title="تعديل" variant="secondary" onPress={() => setEditing(true)} /> : null}
            {org && m.status === "draft" ? <Button title={preview ? "إخفاء معاينة الإرسال" : "إرسال الدعوات"} disabled={busy} onPress={() => setPreview((v) => !v)} /> : null}
            {preview && m.status === "draft" ? (
              <View style={[st.panel, st.preview]}>
                <AppText color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`ستصل دعوة داخل التطبيق إلى ${members.length} مدعو: ${members.map((x) => nm(x.user_id)).join("، ") || "—"}.`}</AppText>
                {(conflicts.data?.length ?? 0) > 0 ? <AppText color="#C0392B" style={{ fontSize: 12.5 }}>{`${conflicts.data!.length} تعارض موضّح في القائمة أدناه.`}</AppText> : null}
                <StaffActions>
                  <Button title="إرسال" disabled={busy} onPress={() => void send()} />
                  <Button title="رجوع" variant="secondary" onPress={() => setPreview(false)} />
                </StaffActions>
              </View>
            ) : null}
            {org && ["draft", "scheduled"].includes(m.status) ? <Button title="إلغاء الاجتماع" variant="secondary" disabled={busy} onPress={() => void cancel()} /> : null}
            {mine && m.status === "scheduled" && m.needs_rsvp ? (
              <StaffActions>
                {mine.rsvp !== "accepted" ? <Button title="قبول الدعوة" disabled={busy} onPress={() => void rsvp("accepted")} /> : null}
                {mine.rsvp !== "rejected" ? <Button title="رفض" variant="secondary" disabled={busy} onPress={() => void rsvp("rejected")} /> : null}
                {mine.rsvp !== "declined" ? <Button title="اعتذار" variant="secondary" disabled={busy} onPress={() => void rsvp("declined")} /> : null}
              </StaffActions>
            ) : null}
            {m.mode === "virtual" && m.status === "scheduled" ? <Button title="دخول الغرفة الافتراضية" onPress={() => setRoom(true)} /> : null}
            <AppText color={T.text2} style={{ fontSize: 11.5 }}>الإشعار لا يُعد إثباتًا للحضور؛ الحضور الفعلي يُسجّل منفصلًا.</AppText>
          </View>
          {conflicts.data?.length ? (
            <Notice tone="error">{`تعارضات المدعوين:\n${conflicts.data.map((c) => `${c.name ?? c.user_id ?? ""}: ${c.reason ?? c.title ?? ""}`).join("\n")}`}</Notice>
          ) : null}
          <SSection title={`المدعوون (${members.length})`} />
          <View style={st.panel}>
            {members.map((x) => (
              <View key={x.user_id} style={st.memRow}>
                <AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{nm(x.user_id)}</AppText>
                <AppText color={T.text2} style={{ fontSize: 12 }}>{RSVP[x.rsvp ?? "pending"] ?? x.rsvp ?? "لم يرد"}</AppText>
                {x.attended !== null && x.attended !== undefined ? <AppText color={x.attended ? "#0F5145" : "#C0392B"} style={{ fontSize: 12 }}>{x.attended ? "حاضر" : "غائب"}</AppText> : null}
              </View>
            ))}
          </View>
          {writer && ["scheduled", "held"].includes(m.status) && started ? <Attendance id={id} members={members} nm={nm} busy={busy} run={run} onSaved={refresh} /> : null}
          {["scheduled", "held"].includes(m.status) ? <Minutes meetingId={id} minutes={data?.minutes ?? []} members={members} nm={nm} writer={!!writer} organizer={org} busy={busy} run={run} ask={ask} onChange={refresh} /> : null}
          <Decisions meetingId={id} school={m.school_id ?? school} organizer={org && ["scheduled", "held"].includes(m.status)} busy={busy} run={run} onChange={refresh} />
          <AdminFilesPanel entity="meeting" id={id} userId={me} canAdd={org || !!mine} />
          <SSection title="سجل الاجتماع" />
          <Timeline entity="meeting" id={id} reloadKey={m.rev} />
        </>
      ) : null}
      {ask.node}
    </SSubPage>
  );
}

/* ---------- تسجيل الحضور ---------- */
function Attendance({ id, members, nm, busy, run, onSaved }: {
  id: string; members: MeetingMember[]; nm: (u: string) => string; busy: boolean;
  run: (fn: () => Promise<unknown>, ok: string, after?: () => void) => Promise<boolean>; onSaved: () => void;
}) {
  const [marks, setMarks] = useState<Record<string, boolean>>(() => Object.fromEntries(members.map((x) => [x.user_id, x.attended ?? true])));
  return (
    <View style={st.panel}>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>تسجيل الحضور الفعلي</AppText>
      {members.map((x) => (
        <Pressable key={x.user_id} accessibilityRole="button" accessibilityState={{ checked: marks[x.user_id] }}
          onPress={() => setMarks({ ...marks, [x.user_id]: !marks[x.user_id] })} style={st.memRow}>
          <AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{nm(x.user_id)}</AppText>
          <AppText weight="bold" color={marks[x.user_id] ? "#0F5145" : "#C0392B"} style={{ fontSize: 12.5 }}>{marks[x.user_id] ? "حاضر" : "غائب"}</AppText>
        </Pressable>
      ))}
      <Button title="حفظ الحضور" disabled={busy}
        onPress={() => void run(() => meetingAttendance(id, Object.entries(marks).map(([user_id, attended]) => ({ user_id, attended }))), "سُجّل الحضور", onSaved)} />
    </View>
  );
}

/* ---------- المحضر ---------- */
function Minutes({ meetingId, minutes, members, nm, writer, organizer, busy, run, ask, onChange }: {
  meetingId: string; minutes: MinutesRow[]; members: MeetingMember[]; nm: (u: string) => string; writer: boolean; organizer: boolean; busy: boolean;
  run: (fn: () => Promise<unknown>, ok: string, after?: () => void) => Promise<boolean>;
  ask: { confirm: (t: string, m?: string, ok?: string) => Promise<boolean> };
  onChange: () => void;
}) {
  const [open, setOpen] = useState(false);
  const draft = minutes.find((x) => x.status === "draft");
  const base = draft ?? minutes[0];
  const init = () => ({
    topics: (base?.topics?.length ? base.topics : [{ title: "", discussion: "" }]).map((t) => ({ title: t.title ?? "", discussion: t.discussion ?? "" })),
    present: base?.present?.length ? base.present : members.filter((x) => x.attended).map((x) => x.user_id),
    absent: base?.absent?.length ? base.absent : members.filter((x) => x.attended === false || x.rsvp === "declined" || x.rsvp === "rejected").map((x) => x.user_id),
  });
  const [d, setD] = useState(init);
  const startEdit = () => { setD(init()); setOpen(true); };
  const save = async () => {
    if (await run(() => minutesSave(meetingId, d, draft?.rev ?? null), "حُفظت مسودة المحضر")) onChange();
  };
  const confirm = async () => {
    if (!draft) return;
    if (!(await ask.confirm("تثبيت هذا الإصدار؟", "لا يُعدّل بعد التثبيت إلا بإصدار جديد موثق.", "تثبيت"))) return;
    if (await run(() => minutesConfirm(draft.id, draft.rev), "ثُبّت المحضر")) { setOpen(false); onChange(); }
  };
  const toggleP = (k: "present" | "absent", u: string) => setD({ ...d, [k]: d[k].includes(u) ? d[k].filter((x) => x !== u) : [...d[k], u] });
  return (
    <View style={st.panel}>
      <View style={st.rowWrap}>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>المحضر</AppText>
        {draft ? <AppText color="#B45309" style={{ fontSize: 12 }}>{`مسودة إصدار ${draft.version}`}</AppText> : null}
        {writer ? <Button title={open ? "إغلاق" : draft ? "تعديل المسودة" : "بدء المحضر"} variant="secondary" onPress={() => (open ? setOpen(false) : startEdit())} /> : null}
      </View>
      {open && writer ? (
        <View style={{ gap: 10 }}>
          <SSection title="الموضوعات" />
          {d.topics.map((t, k) => (
            <View key={k} style={st.topicCard}>
              <TextField label={`الموضوع ${k + 1}`} value={t.title} onChangeText={(v) => setD({ ...d, topics: d.topics.map((x, j) => (j === k ? { ...x, title: v } : x)) })} />
              <TextField label="المناقشة" value={t.discussion} onChangeText={(v) => setD({ ...d, topics: d.topics.map((x, j) => (j === k ? { ...x, discussion: v } : x)) })} multiline />
            </View>
          ))}
          <Button title="إضافة موضوع" variant="secondary" onPress={() => setD({ ...d, topics: [...d.topics, { title: "", discussion: "" }] })} />
          <SSection title="الحاضرون" />
          <View style={st.rowWrap}>
            {members.map((x) => (
              <Pressable key={`p${x.user_id}`} accessibilityRole="button" accessibilityState={{ checked: d.present.includes(x.user_id) }} onPress={() => toggleP("present", x.user_id)} style={[st.catChip, d.present.includes(x.user_id) && st.catChipOn]}>
                <AppText weight="semibold" color={d.present.includes(x.user_id) ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{nm(x.user_id)}</AppText>
              </Pressable>
            ))}
          </View>
          <SSection title="الغائبون" />
          <View style={st.rowWrap}>
            {members.map((x) => (
              <Pressable key={`a${x.user_id}`} accessibilityRole="button" accessibilityState={{ checked: d.absent.includes(x.user_id) }} onPress={() => toggleP("absent", x.user_id)} style={[st.catChip, d.absent.includes(x.user_id) && st.catChipOn]}>
                <AppText weight="semibold" color={d.absent.includes(x.user_id) ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{nm(x.user_id)}</AppText>
              </Pressable>
            ))}
          </View>
          <StaffActions>
            <Button title="حفظ المسودة" disabled={busy} onPress={() => void save()} />
            {draft && organizer ? <Button title="تثبيت المحضر" disabled={busy} onPress={() => void confirm()} /> : null}
          </StaffActions>
        </View>
      ) : null}
      {minutes.map((x) => (
        <View key={x.id} style={st.topicCard}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>
            {`إصدار ${x.version} — ${x.status === "confirmed" ? `مثبت ${fmtTs(x.confirmed_at)}` : "مسودة"} · كتبه ${x.written_by ? nm(x.written_by) : "—"} ${fmtTs(x.saved_at)}`}
          </AppText>
          {(x.topics ?? []).map((t, k) => (
            <AppText key={k} color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${k + 1}. ${t.title}${t.discussion ? ` — ${t.discussion}` : ""}`}</AppText>
          ))}
        </View>
      ))}
    </View>
  );
}

/* ---------- قرارات الاجتماع ---------- */
function Decisions({ meetingId, school, organizer, busy, run, onChange }: {
  meetingId: string; school: string; organizer: boolean; busy: boolean;
  run: (fn: () => Promise<unknown>, ok: string, after?: () => void) => Promise<boolean>; onChange: () => void;
}) {
  const list = useLoad(() => fetchDecisions(school, { scope: "all", q: "", page: 0, size: 50, meeting: meetingId }), [school, meetingId]);
  const [clientId, setClientId] = useState(newKey);
  const [d, setD] = useState({ body: "", assignee: "", due_date: "", priority: "normal" });
  const add = async () => {
    if (!d.body.trim() || !d.assignee || !d.due_date) return;
    if (await run(() => decisionCreate(meetingId, school, d, clientId), "سُجّل القرار وأُنشئ تكليف مرتبط وأُشعر المسؤول")) {
      setD({ body: "", assignee: "", due_date: "", priority: "normal" });
      setClientId(newKey());
      list.reload();
      onChange();
    }
  };
  return (
    <View style={st.panel}>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>القرارات</AppText>
      {organizer ? (
        <View style={{ gap: 8 }}>
          <TextField label="نص القرار" value={d.body} onChangeText={(v) => setD({ ...d, body: v })} multiline />
          <PeoplePick purpose="decision" school={school} label="مسؤول التنفيذ" single value={d.assignee ? [d.assignee] : []} onChange={(v) => setD({ ...d, assignee: v[0] ?? "" })} />
          <DateField label="الموعد" value={d.due_date} onChange={(v) => setD({ ...d, due_date: v })} />
          <SelectField label="الأولوية" value={d.priority} onChange={(v) => setD({ ...d, priority: v })} options={Object.entries(PRIORITY).map(([k, v]) => ({ value: k, label: v }))} />
          <Button title="تسجيل القرار" disabled={busy || !d.body.trim() || !d.assignee || !d.due_date} onPress={() => void add()} />
        </View>
      ) : null}
      {list.loading ? null : (list.data ?? []).map((x) => (
        <View key={x.id} style={st.topicCard}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{x.body}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12 }}>{`مسؤول التنفيذ: ${x.assignee_name ?? "—"} · الموعد ⁦${x.due_date ?? "—"}⁩ · ${TASK_STATUS[x.status] ?? x.status}`}</AppText>
        </View>
      ))}
    </View>
  );
}

const Row: React.FC<{ k: string; v: string }> = ({ k, v }) => (
  <View style={st.kv}>
    <AppText color={T.text2} style={{ width: 110, fontSize: 12.5, lineHeight: 19 }}>{k}</AppText>
    <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5, lineHeight: 19 }}>{v}</AppText>
  </View>
);

const st = StyleSheet.create({
  panel: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, gap: 10, borderWidth: 1, borderColor: "#E3EFE9" },
  preview: { borderColor: "#0F5145", borderWidth: 1.5 },
  aud: { borderWidth: 1, borderColor: "#E3EFE9", borderRadius: 14, padding: 10, gap: 8 },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  catChip: { minHeight: 34, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#E8F3EE", justifyContent: "center" },
  catChipOn: { backgroundColor: "#0F5145" },
  memRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 32 },
  topicCard: { borderWidth: 1, borderColor: "#E3EFE9", borderRadius: 12, padding: 8, gap: 6 },
  kv: { flexDirection: "row", gap: 8 },
});
