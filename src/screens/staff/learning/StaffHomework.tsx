import { getLang, localeOf } from "@/i18n/core";
const schoolTime = (v: string | null | undefined) => (v ? new Intl.DateTimeFormat(localeOf(getLang(), true), { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }).format(new Date(v)) : "—");
/** الواجبات والاختبارات (إدارة): قائمة بتصفية + تفاصيل اطلاع فقط (التسليمات، ورقة الاختبار، السجل).
 *  مصدر الويب: components/homework/{list,submissions,exam-paper}.tsx، routes/app/homework.$id.tsx، tests.tsx.
 *  الصلاحيات: bt_homework.view. إجراءات المعلم (تعديل/تمديد/إلغاء/تصحيح/نسخ) لا تُبنى هنا: تبقى في تطبيق المعلم. */
import React, { useState } from "react";
import { Linking, View } from "react-native";
import { BookOpen, ClipboardList, FileText, Clock, UserRound } from "../../../lib/icons";
import { AppText, Notice } from "../../../components/ui";
import { SPillTabs, SSearch, SSection, SSubPage, SBadge, SCard } from "../../../components/student/SKit";
import { StaffActions, StaffBtn, StaffList, StaffRow, useStaffAsk } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffCan } from "../../../hooks/useStaffCan";
import { useLoad } from "../../../hooks/useLoad";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";
import { canViewHomework, canViewTests, GRADE_STATUS, HW_STATUS, LATE_LABEL, SUB_FILTERS, SUB_STATUS, TYPE_LABEL, hwEventLabel, statusTone, subFilterFn, subFilterLabel, type SubFilter } from "../../../lib/staffCaps.learning";
import { examAnswersText, fetchExamPaper, fetchFeedbackFiles, fetchHomeworkList, fetchHwCourses, fetchHwEvents, fetchHwFull, fetchHwSubmissions, safeHref, type HwListRow, type Row } from "../../../api/staff-learning";
import { fileUrl } from "../../../api/family";
import { HomeworkDetail as TeacherHomeworkDetail } from "../../shared/HomeworkDetail";

import { tr } from "../../../i18n/tr";
const ltr = (v: unknown) => `\u2066${v ?? "—"}\u2069`;
const allLabel = () => tr("wp5.StaffHomework.all");

export const StaffHomework: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const cap = useStaffCan();
  if (!canViewHomework(cap.role, cap.perms)) return <SSubPage title={tr("wp5.StaffHomework.2")} onBack={onBack}><Notice tone="info">{tr("wp5.StaffHomework.1")}</Notice></SSubPage>;
  return <HwList kind="homework" onBack={onBack} />;
};
export const StaffTests: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const cap = useStaffCan();
  if (!canViewTests(cap.role, cap.perms)) return <SSubPage title={tr("wp5.StaffHomework.4")} onBack={onBack}><Notice tone="info">{tr("wp5.StaffHomework.3")}</Notice></SSubPage>;
  return <HwList kind="test" onBack={onBack} />;
};

const HwList: React.FC<{ kind: "homework" | "test"; onBack: () => void }> = ({ kind, onBack }) => { const th = useTheme(); 
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const isTest = kind === "test";
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState(""); const [course, setCourse] = useState(""); const [status, setStatus] = useState(""); const [page, setPage] = useState(0);
  const courses = useLoad(() => fetchHwCourses(school), [school]);
  const list = useLoad(() => fetchHomeworkList(school, { course, status, q, page, kind }), [school, course, status, q, page, kind]);
  const ask = useStaffAsk();
  const names = (courses.data ?? []).map((c) => `${c.subjects?.name ?? "—"} · ${c.sections?.name ?? "—"}`);
  const courseName = course ? names[(courses.data ?? []).findIndex((c) => c.id === course)] : allLabel();
  const statuses = Object.entries(HW_STATUS);
  const rows = list.data?.rows ?? []; const total = list.data?.total ?? 0; const pages = Math.max(1, Math.ceil(total / 20));
  const filtered = !!(q || course || status);
  const title = isTest ? tr("wp5.StaffHomework.4") : tr("wp5.StaffHomework.2");
  if (open) return <HwDetail id={open} onBack={() => setOpen(null)} />;
  return (
    <SSubPage title={title} subtitle={isTest ? tr("wp5.StaffHomework.27") : tr("wp5.StaffHomework.28")} onBack={onBack}>
      {ask.node}
      <SSearch value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder={tr("wp5.StaffHomework.5")} label={tr("wp5.StaffHomework.6")} />
      <StaffActions>
        <StaffBtn variant="secondary" title={tr("wp5.StaffHomework.7", { courseName })} onPress={async () => { const c = await ask.choose(tr("wp5.StaffHomework.8"), [allLabel(), ...names]); if (c === null) return; setCourse(c === allLabel() ? "" : (courses.data ?? [])[names.indexOf(c)]?.id ?? ""); setPage(0); }} />
        <StaffBtn variant="secondary" title={tr("wp5.StaffHomework.9", { v0: status ? HW_STATUS[status] : allLabel() })} onPress={async () => { const c = await ask.choose(tr("wp5.StaffHomework.10"), [allLabel(), ...statuses.map(([, l]) => l)]); if (c === null) return; setStatus(c === allLabel() ? "" : statuses.find(([, l]) => l === c)?.[0] ?? ""); setPage(0); }} />
        {filtered ? <StaffBtn variant="ghost" title={tr("wp5.StaffHomework.11")} onPress={() => { setQ(""); setCourse(""); setStatus(""); setPage(0); }} /> : null}
      </StaffActions>
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{`${ltr(total)} ${isTest ? tr("wp5.StaffHomework.12") : tr("wp5.StaffHomework.13")}`}</AppText>
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={filtered ? tr("wp5.StaffHomework.14") : isTest ? tr("wp5.StaffHomework.15") : tr("wp5.StaffHomework.16")} onRetry={list.reload}
        render={(h: HwListRow) => {
          const sub = h.submitted ?? 0; const tgt = h.targets ?? 0;
          const pct = tgt ? Math.round((sub / tgt) * 100) : 0;
          return (
            <StaffRow key={h.id} icon={isTest ? FileText : ClipboardList} title={h.title} onPress={() => setOpen(h.id)}
              lines={[`${h.subject} · ${h.section}`, tr("wp5.StaffHomework.17", { v0: schoolTime(h.due_at) }), tr("wp5.StaffHomework.18", { v0: ltr(`${sub}/${tgt}`), v1: ltr(`${pct}%`) }), h.late ? tr("wp5.StaffHomework.19", { v0: ltr(h.late) }) : null, h.to_grade ? tr("wp5.StaffHomework.20", { v0: ltr(h.to_grade) }) : null, h.published_results ? tr("wp5.StaffHomework.22", { v0: ltr(h.published_results), v1: h.unpublished ? tr("wp5.StaffHomework.21", { v0: ltr(h.unpublished) }) : "" }) : null, h.max_score != null ? tr("wp5.StaffHomework.23", { v0: ltr(h.max_score) }) : null]}
              chips={[{ label: HW_STATUS[h.status] ?? h.status, tone: statusTone(h.status) }]} />
          );
        }} />
      {total > 20 ? (
        <StaffActions>
          <StaffBtn variant="secondary" title={tr("wp5.StaffHomework.24")} disabled={page === 0} onPress={() => setPage(page - 1)} />
          <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{`${ltr(page + 1)} / ${ltr(pages)}`}</AppText>
          <StaffBtn variant="secondary" title={tr("wp5.StaffHomework.25")} disabled={page + 1 >= pages} onPress={() => setPage(page + 1)} />
        </StaffActions>
      ) : null}
      <AppText color={th.s.text2} style={{ fontSize: 11.5, lineHeight: 18 }}>{tr("wp5.StaffHomework.26")}</AppText>
    </SSubPage>
  );
};

const open = async (f: { storage_path: string; name?: string }) => { const u = await fileUrl(f as never); if (u) void Linking.openURL(u); };

export const HwDetail: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => { const th = useTheme(); 
  const q = useLoad(() => fetchHwFull(id), [id]);
  const h = q.data;
  const isTest = h?.kind === "test";
  const ev = useLoad(() => fetchHwEvents(id), [id]);
  // معلم المقرر (نفس شرط الويب isTeacher): واجهة التعديل والتمديد والإلغاء والتصحيح والنشر نفسها.
  if (h?.isTeacher) return <TeacherHomeworkDetail id={id} role="teacher" onBack={onBack} />;
  return (
    <SSubPage title={h?.title ?? (isTest ? tr("wp5.StaffHomework.45") : tr("wp5.StaffHomework.46"))} subtitle={h ? `${h.courses?.subjects?.name ?? "—"} · ${h.sections?.grades?.name ?? ""} ${h.sections?.name ?? ""}`.trim() : undefined} onBack={onBack}>
      <DataState loading={q.loading && !h} error={q.error} empty={!q.loading && !q.error && !h} emptyTitle={tr("wp5.StaffHomework.44")} onRetry={q.reload}>
        {h ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <SBadge label={HW_STATUS[h.status] ?? h.status} tone={statusTone(h.status) === "muted" ? "blue" : statusTone(h.status) === "danger" ? "amber" : statusTone(h.status)} />
              <SBadge label={isTest ? tr("wp5.StaffHomework.12") : tr("wp5.StaffHomework.13")} tone="violet" />
              {h.max_score != null ? <SBadge label={tr("wp5.StaffHomework.29", { v0: ltr(h.max_score) })} tone="mint" /> : null}
            </View>
            <SCard>
              <View style={{ gap: 6 }}>
                <AppText color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("wp5.StaffHomework.17", { v0: schoolTime(h.due_at) })}</AppText>
                {h.publish_at ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.StaffHomework.30", { v0: schoolTime(h.publish_at) })}</AppText> : null}
                {h.late_policy ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{LATE_LABEL[h.late_policy] ?? h.late_policy}</AppText> : null}
                {Array.isArray(h.submission_types) && h.submission_types.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.StaffHomework.32", { v0: h.submission_types.map((x: string) => TYPE_LABEL[x] ?? x).join(tr("wp5.StaffHomework.31")) })}</AppText> : null}
                {h.people?.author_name ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.StaffHomework.34", { author_name: h.people.author_name, v1: h.people.author_is_current === false ? tr("wp5.StaffHomework.33") : "" })}</AppText> : null}
                {h.people?.current_teachers?.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.StaffHomework.35", { v0: h.people.current_teachers.join(tr("wp5.StaffHomework.31")) })}</AppText> : null}
              </View>
            </SCard>
            {h.status === "cancelled" && h.cancel_reason ? <Notice tone="warning" title={tr("wp5.StaffHomework.36")}>{h.cancel_reason}</Notice> : null}
            {h.instructions ? <><SSection title={tr("wp5.StaffHomework.37")} icon={BookOpen} /><SCard><AppText color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{h.instructions}</AppText></SCard></> : null}
            {h.criteria ? <><SSection title={tr("wp5.StaffHomework.38")} icon={ClipboardList} /><SCard><AppText color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{h.criteria}</AppText></SCard></> : null}
            {safeHref(h.link) ? <StaffActions><StaffBtn variant="secondary" title={tr("wp5.StaffHomework.39")} onPress={() => void Linking.openURL(h.link)} /></StaffActions> : null}
            {h.files.length ? <StaffActions>{h.files.map((f) => <StaffBtn key={f.id} variant="secondary" title={`${f.name}`} onPress={() => void open(f)} />)}</StaffActions> : null}
            {isTest ? <Paper id={id} /> : null}
            <Subs id={id} isTest={!!isTest} />
            <SSection title={tr("wp5.StaffHomework.40")} icon={Clock} />
            <StaffList loading={ev.loading} error={ev.error} rows={ev.data} emptyTitle={tr("wp5.StaffHomework.41")} onRetry={ev.reload}
              render={(e) => <StaffRow key={e.id} icon={Clock} tone="muted" title={hwEventLabel(e.action, !!isTest)} lines={[schoolTime(e.created_at), e.details?.reason, e.details?.note]} />} />
            <Notice tone="info">{h.isTeacher ? tr("wp5.StaffHomework.42") : tr("wp5.StaffHomework.43")}</Notice>
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

const Paper: React.FC<{ id: string }> = ({ id }) => { const th = useTheme(); 
  const q = useLoad(() => fetchExamPaper(id), [id]);
  const p = q.data;
  if (!p) return null;
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp5.StaffHomework.47")} icon={FileText} />
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.StaffHomework.51", { v0: p.delivery === "paper" ? tr("wp5.StaffHomework.48") : tr("wp5.StaffHomework.49"), v1: p.duration_minutes ? tr("wp5.StaffHomework.50", { v0: ltr(p.duration_minutes) }) : "", v2: ltr(p.questions.length) })}</AppText>
      {p.hidden ? <Notice tone="info">{tr("wp5.StaffHomework.52")}</Notice> : p.questions.map((x, i) => (
        <SCard key={i}>
          <View style={{ gap: 4 }}>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{`${ltr(i + 1)}. ${x.prompt} (${ltr(x.points)})`}</AppText>
            {x.options.map((o, j) => <AppText key={j} color={x.correct?.includes(j) ? th.s.ink : th.s.text2} weight={x.correct?.includes(j) ? "extrabold" : "regular"} style={{ fontSize: 12.5 }}>{`${String.fromCharCode(65 + j)}) ${o}${x.correct?.includes(j) ? " ✓" : ""}`}</AppText>)}
          </View>
        </SCard>
      ))}
    </View>
  );
};

const Subs: React.FC<{ id: string; isTest: boolean }> = ({ id, isTest }) => {
  const q = useLoad(() => fetchHwSubmissions(id), [id]);
  const [f, setF] = useState<SubFilter>("all"); const [term, setTerm] = useState(""); const [sel, setSel] = useState<string | null>(null);
  const all = q.data ?? [];
  const cnt = (k: SubFilter) => all.filter(subFilterFn(k, isTest)).length;
  const rows = all.filter(subFilterFn(f, isTest)).filter((r) => !term.trim() || String(r["students"]?.["full_name"] ?? "").includes(term.trim()));
  const one = sel ? all.find((r) => r["student_id"] === sel) : null;
  if (one) return <Student r={one} isTest={isTest} onBack={() => setSel(null)} />;
  return (
    <View style={{ gap: 8 }}>
      <SSection title={tr("wp5.StaffHomework.53")} icon={UserRound} />
      <SPillTabs items={SUB_FILTERS.map((k) => ({ key: k, label: `${subFilterLabel(k, isTest)} ${ltr(cnt(k))}` }))} value={f} onChange={setF} label={tr("wp5.StaffHomework.54")} />
      <SSearch value={term} onChange={setTerm} placeholder={tr("wp5.StaffHomework.55")} label={tr("wp5.StaffHomework.56")} />
      <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle={tr("wp5.StaffHomework.57")} onRetry={q.reload}
        render={(r: Row) => (
          <StaffRow key={r["student_id"]} icon={UserRound} title={r["students"]?.["full_name"] ?? "—"} onPress={() => setSel(r["student_id"])}
            lines={[tr("wp5.StaffHomework.58", { v0: ltr(r["sub"]?.["attempt_count"] ?? 0) }), r["grade"]?.["score"] != null ? tr("wp5.StaffHomework.59", { v0: ltr(r["grade"]["score"]) }) : null]}
            chips={[{ label: SUB_STATUS[r["sub"]?.["status"] ?? "none"] ?? "—", tone: statusTone(r["sub"]?.["status"] ?? "none") }, ...(r["grade"] ? [{ label: GRADE_STATUS[r["grade"]["status"]] ?? r["grade"]["status"], tone: statusTone(r["grade"]["status"]) }] : []), ...(r["removed_at"] ? [{ label: tr("wp5.StaffHomework.60"), tone: "muted" as const }] : [])]} />
        )} />
    </View>
  );
};

const Student: React.FC<{ r: Row; isTest: boolean; onBack: () => void }> = ({ r, isTest, onBack }) => { const th = useTheme(); 
  const gid = r["grade"]?.["id"] as string | undefined;
  const fb = useLoad(() => (gid ? fetchFeedbackFiles(gid) : Promise.resolve([])), [gid]);
  return (
    <View style={{ gap: 8 }}>
      <StaffActions><StaffBtn variant="ghost" title={tr("wp5.StaffHomework.61")} onPress={onBack} /></StaffActions>
      <SSection title={r["students"]?.["full_name"] ?? tr("wp5.StaffHomework.62")} icon={UserRound} />
      <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{`${SUB_STATUS[r["sub"]?.["status"] ?? "none"]}${r["grade"] ? ` · ${GRADE_STATUS[r["grade"].status] ?? ""}` : ""}`}</AppText>
      {r["grade"]?.["score"] != null ? <SCard><AppText color={th.s.ink} style={{ fontSize: 14 }}>{tr("wp5.StaffHomework.59", { v0: ltr(r["grade"]["score"]) })}</AppText></SCard> : null}
      {r["grade"]?.["feedback"] ? <SCard><AppText color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{tr("wp5.StaffHomework.63", { v0: r["grade"]["feedback"] })}</AppText></SCard> : null}
      {(r["atts"] as Row[]).map((a) => (
        <SCard key={a["id"] ?? a["attempt_no"]}>
          <View style={{ gap: 4 }}>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("wp5.StaffHomework.65", { v0: ltr(a["attempt_no"]), v1: a["is_late"] ? tr("wp5.StaffHomework.64") : "" })}</AppText>
            <AppText color={th.s.text2} style={{ fontSize: 12 }}>{schoolTime(a["submitted_at"])}</AppText>
            {a["body"] ? <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{isTest ? examAnswersText(String(a["body"])) : String(a["body"])}</AppText> : null}
            {safeHref(a["link"]) ? <StaffBtn variant="secondary" title={tr("wp5.StaffHomework.66")} onPress={() => void Linking.openURL(a["link"])} /> : null}
          </View>
        </SCard>
      ))}
      {(r["files"] as Row[]).map((x) => <StaffBtn key={x["files"]["id"]} variant="secondary" title={x["files"]["name"]} onPress={() => void open(x["files"])} />)}
      {(fb.data ?? []).map((x) => <StaffBtn key={x.id} variant="secondary" title={tr("wp5.StaffHomework.67", { name: x.name })} onPress={() => void open(x)} />)}
      {!(r["atts"] as Row[]).length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.StaffHomework.68")}</AppText> : null}
    </View>
  );
};
