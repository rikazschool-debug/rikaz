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
import { T } from "../../../theme/teacher";
import { canViewHomework, canViewTests, GRADE_STATUS, HW_STATUS, LATE_LABEL, SUB_FILTERS, SUB_STATUS, TYPE_LABEL, hwEventLabel, statusTone, subFilterFn, subFilterLabel, type SubFilter } from "../../../lib/staffCaps.learning";
import { examAnswersText, fetchExamPaper, fetchFeedbackFiles, fetchHomeworkList, fetchHwCourses, fetchHwEvents, fetchHwFull, fetchHwSubmissions, safeHref, schoolTime, type HwListRow, type Row } from "../../../api/staff-learning";
import { fileUrl } from "../../../api/family";
import { HomeworkDetail as TeacherHomeworkDetail } from "../../shared/HomeworkDetail";

const ltr = (v: unknown) => `\u2066${v ?? "—"}\u2069`;
const ALL = "الكل";

export const StaffHomework: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const cap = useStaffCan();
  if (!canViewHomework(cap.role, cap.perms)) return <SSubPage title="مذكرة الواجبات" onBack={onBack}><Notice tone="info">لا تملك صلاحية عرض الواجبات</Notice></SSubPage>;
  return <HwList kind="homework" onBack={onBack} />;
};
export const StaffTests: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const cap = useStaffCan();
  if (!canViewTests(cap.role, cap.perms)) return <SSubPage title="الاختبارات" onBack={onBack}><Notice tone="info">لا تملك صلاحية عرض الاختبارات</Notice></SSubPage>;
  return <HwList kind="test" onBack={onBack} />;
};

const HwList: React.FC<{ kind: "homework" | "test"; onBack: () => void }> = ({ kind, onBack }) => {
  const { active } = useAuth();
  const school = active?.schoolId ?? "";
  const isTest = kind === "test";
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState(""); const [course, setCourse] = useState(""); const [status, setStatus] = useState(""); const [page, setPage] = useState(0);
  const courses = useLoad(() => fetchHwCourses(school), [school]);
  const list = useLoad(() => fetchHomeworkList(school, { course, status, q, page, kind }), [school, course, status, q, page, kind]);
  const ask = useStaffAsk();
  const names = (courses.data ?? []).map((c) => `${c.subjects?.name ?? "—"} · ${c.sections?.name ?? "—"}`);
  const courseName = course ? names[(courses.data ?? []).findIndex((c) => c.id === course)] : ALL;
  const statuses = Object.entries(HW_STATUS);
  const rows = list.data?.rows ?? []; const total = list.data?.total ?? 0; const pages = Math.max(1, Math.ceil(total / 20));
  const filtered = !!(q || course || status);
  const title = isTest ? "الاختبارات" : "مذكرة الواجبات";
  if (open) return <HwDetail id={open} onBack={() => setOpen(null)} />;
  return (
    <SSubPage title={title} subtitle={isTest ? "اطلاع على اختبارات المدرسة ونتائجها." : "اطلاع على واجبات المدرسة وتسليماتها."} onBack={onBack}>
      {ask.node}
      <SSearch value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder="ابحث بالعنوان" label="بحث بالعنوان" />
      <StaffActions>
        <StaffBtn variant="secondary" title={`المقرر: ${courseName}`} onPress={async () => { const c = await ask.choose("المقرر", [ALL, ...names]); if (c === null) return; setCourse(c === ALL ? "" : (courses.data ?? [])[names.indexOf(c)]?.id ?? ""); setPage(0); }} />
        <StaffBtn variant="secondary" title={`الحالة: ${status ? HW_STATUS[status] : ALL}`} onPress={async () => { const c = await ask.choose("الحالة", [ALL, ...statuses.map(([, l]) => l)]); if (c === null) return; setStatus(c === ALL ? "" : statuses.find(([, l]) => l === c)?.[0] ?? ""); setPage(0); }} />
        {filtered ? <StaffBtn variant="ghost" title="مسح التصفية" onPress={() => { setQ(""); setCourse(""); setStatus(""); setPage(0); }} /> : null}
      </StaffActions>
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${ltr(total)} ${isTest ? "اختبار" : "واجب"}`}</AppText>
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={filtered ? "لا نتائج مطابقة للتصفية" : isTest ? "لا توجد اختبارات بعد" : "لا توجد واجبات بعد"} onRetry={list.reload}
        render={(h: HwListRow) => {
          const sub = h.submitted ?? 0; const tgt = h.targets ?? 0;
          const pct = tgt ? Math.round((sub / tgt) * 100) : 0;
          return (
            <StaffRow key={h.id} icon={isTest ? FileText : ClipboardList} title={h.title} onPress={() => setOpen(h.id)}
              lines={[`${h.subject} · ${h.section}`, `الموعد: ${schoolTime(h.due_at)}`, `التسليم ${ltr(`${sub}/${tgt}`)} (${ltr(`${pct}%`)})`, h.late ? `متأخر: ${ltr(h.late)}` : null, h.to_grade ? `يحتاج تصحيحًا: ${ltr(h.to_grade)}` : null, h.published_results ? `النتائج الظاهرة: ${ltr(h.published_results)}${h.unpublished ? ` · غير منشورة ${ltr(h.unpublished)}` : ""}` : null, h.max_score != null ? `الدرجة العظمى: ${ltr(h.max_score)}` : null]}
              chips={[{ label: HW_STATUS[h.status] ?? h.status, tone: statusTone(h.status) }]} />
          );
        }} />
      {total > 20 ? (
        <StaffActions>
          <StaffBtn variant="secondary" title="السابق" disabled={page === 0} onPress={() => setPage(page - 1)} />
          <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${ltr(page + 1)} / ${ltr(pages)}`}</AppText>
          <StaffBtn variant="secondary" title="التالي" disabled={page + 1 >= pages} onPress={() => setPage(page + 1)} />
        </StaffActions>
      ) : null}
      <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 18 }}>العرض للاطلاع والإشراف. الإنشاء والتعديل والتصحيح من تطبيق معلم المقرر.</AppText>
    </SSubPage>
  );
};

const open = async (f: { storage_path: string; name?: string }) => { const u = await fileUrl(f as never); if (u) void Linking.openURL(u); };

export const HwDetail: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const q = useLoad(() => fetchHwFull(id), [id]);
  const h = q.data;
  const isTest = h?.kind === "test";
  const ev = useLoad(() => fetchHwEvents(id), [id]);
  // معلم المقرر (نفس شرط الويب isTeacher): واجهة التعديل والتمديد والإلغاء والتصحيح والنشر نفسها.
  if (h?.isTeacher) return <TeacherHomeworkDetail id={id} role="teacher" onBack={onBack} />;
  return (
    <SSubPage title={h?.title ?? (isTest ? "الاختبار" : "الواجب")} subtitle={h ? `${h.courses?.subjects?.name ?? "—"} · ${h.sections?.grades?.name ?? ""} ${h.sections?.name ?? ""}`.trim() : undefined} onBack={onBack}>
      <DataState loading={q.loading && !h} error={q.error} empty={!q.loading && !q.error && !h} emptyTitle="غير موجود أو لا تملك صلاحية عرضه" onRetry={q.reload}>
        {h ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <SBadge label={HW_STATUS[h.status] ?? h.status} tone={statusTone(h.status) === "muted" ? "blue" : statusTone(h.status) === "danger" ? "amber" : statusTone(h.status)} />
              <SBadge label={isTest ? "اختبار" : "واجب"} tone="violet" />
              {h.max_score != null ? <SBadge label={`الدرجة ${ltr(h.max_score)}`} tone="mint" /> : null}
            </View>
            <SCard>
              <View style={{ gap: 6 }}>
                <AppText color={T.ink} style={{ fontSize: 13.5 }}>{`الموعد: ${schoolTime(h.due_at)}`}</AppText>
                {h.publish_at ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`النشر: ${schoolTime(h.publish_at)}`}</AppText> : null}
                {h.late_policy ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{LATE_LABEL[h.late_policy] ?? h.late_policy}</AppText> : null}
                {Array.isArray(h.submission_types) && h.submission_types.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`نوع التسليم: ${h.submission_types.map((x: string) => TYPE_LABEL[x] ?? x).join("، ")}`}</AppText> : null}
                {h.people?.author_name ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`المؤلف: ${h.people.author_name}${h.people.author_is_current === false ? " (لم يعد معلم المقرر)" : ""}`}</AppText> : null}
                {h.people?.current_teachers?.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`المعلمون الحاليون: ${h.people.current_teachers.join("، ")}`}</AppText> : null}
              </View>
            </SCard>
            {h.status === "cancelled" && h.cancel_reason ? <Notice tone="warning" title="سبب الإلغاء">{h.cancel_reason}</Notice> : null}
            {h.instructions ? <><SSection title="التعليمات" icon={BookOpen} /><SCard><AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{h.instructions}</AppText></SCard></> : null}
            {h.criteria ? <><SSection title="معايير التقييم" icon={ClipboardList} /><SCard><AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{h.criteria}</AppText></SCard></> : null}
            {safeHref(h.link) ? <StaffActions><StaffBtn variant="secondary" title="فتح الرابط المرفق" onPress={() => void Linking.openURL(h.link)} /></StaffActions> : null}
            {h.files.length ? <StaffActions>{h.files.map((f) => <StaffBtn key={f.id} variant="secondary" title={`${f.name}`} onPress={() => void open(f)} />)}</StaffActions> : null}
            {isTest ? <Paper id={id} /> : null}
            <Subs id={id} isTest={!!isTest} />
            <SSection title="السجل" icon={Clock} />
            <StaffList loading={ev.loading} error={ev.error} rows={ev.data} emptyTitle="لا أحداث بعد" onRetry={ev.reload}
              render={(e) => <StaffRow key={e.id} icon={Clock} tone="muted" title={hwEventLabel(e.action, !!isTest)} lines={[schoolTime(e.created_at), e.details?.reason, e.details?.note]} />} />
            <Notice tone="info">{h.isTeacher ? "أنت معلم هذا المقرر: التعديل والتمديد والتصحيح من تطبيق المعلم." : "عرض الإدارة للاطلاع فقط."}</Notice>
          </View>
        ) : null}
      </DataState>
    </SSubPage>
  );
};

const Paper: React.FC<{ id: string }> = ({ id }) => {
  const q = useLoad(() => fetchExamPaper(id), [id]);
  const p = q.data;
  if (!p) return null;
  return (
    <View style={{ gap: 8 }}>
      <SSection title="ورقة الاختبار" icon={FileText} />
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${p.delivery === "paper" ? "اختبار ورقي" : "اختبار إلكتروني"}${p.duration_minutes ? ` · ${ltr(p.duration_minutes)} دقيقة` : ""} · ${ltr(p.questions.length)} سؤال`}</AppText>
      {p.hidden ? <Notice tone="info">الأسئلة غير ظاهرة لك.</Notice> : p.questions.map((x, i) => (
        <SCard key={i}>
          <View style={{ gap: 4 }}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{`${ltr(i + 1)}. ${x.prompt} (${ltr(x.points)})`}</AppText>
            {x.options.map((o, j) => <AppText key={j} color={x.correct?.includes(j) ? T.ink : T.text2} weight={x.correct?.includes(j) ? "extrabold" : "regular"} style={{ fontSize: 12.5 }}>{`${String.fromCharCode(65 + j)}) ${o}${x.correct?.includes(j) ? " ✓" : ""}`}</AppText>)}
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
      <SSection title="التسليمات (اطلاع فقط)" icon={UserRound} />
      <SPillTabs items={SUB_FILTERS.map((k) => ({ key: k, label: `${subFilterLabel(k, isTest)} ${ltr(cnt(k))}` }))} value={f} onChange={setF} label="تصفية التسليمات" />
      <SSearch value={term} onChange={setTerm} placeholder="ابحث باسم الطالب" label="بحث باسم الطالب" />
      <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="لا طلاب في هذه التصفية" onRetry={q.reload}
        render={(r: Row) => (
          <StaffRow key={r["student_id"]} icon={UserRound} title={r["students"]?.["full_name"] ?? "—"} onPress={() => setSel(r["student_id"])}
            lines={[`عدد المحاولات: ${ltr(r["sub"]?.["attempt_count"] ?? 0)}`, r["grade"]?.["score"] != null ? `الدرجة: ${ltr(r["grade"]["score"])}` : null]}
            chips={[{ label: SUB_STATUS[r["sub"]?.["status"] ?? "none"] ?? "—", tone: statusTone(r["sub"]?.["status"] ?? "none") }, ...(r["grade"] ? [{ label: GRADE_STATUS[r["grade"]["status"]] ?? r["grade"]["status"], tone: statusTone(r["grade"]["status"]) }] : []), ...(r["removed_at"] ? [{ label: "أُخرج من الواجب", tone: "muted" as const }] : [])]} />
        )} />
    </View>
  );
};

const Student: React.FC<{ r: Row; isTest: boolean; onBack: () => void }> = ({ r, isTest, onBack }) => {
  const gid = r["grade"]?.["id"] as string | undefined;
  const fb = useLoad(() => (gid ? fetchFeedbackFiles(gid) : Promise.resolve([])), [gid]);
  return (
    <View style={{ gap: 8 }}>
      <StaffActions><StaffBtn variant="ghost" title="رجوع إلى القائمة" onPress={onBack} /></StaffActions>
      <SSection title={r["students"]?.["full_name"] ?? "الطالب"} icon={UserRound} />
      <AppText color={T.text2} style={{ fontSize: 12.5 }}>{`${SUB_STATUS[r["sub"]?.["status"] ?? "none"]}${r["grade"] ? ` · ${GRADE_STATUS[r["grade"].status] ?? ""}` : ""}`}</AppText>
      {r["grade"]?.["score"] != null ? <SCard><AppText color={T.ink} style={{ fontSize: 14 }}>{`الدرجة: ${ltr(r["grade"]["score"])}`}</AppText></SCard> : null}
      {r["grade"]?.["feedback"] ? <SCard><AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 21 }}>{`ملاحظات المعلم: ${r["grade"]["feedback"]}`}</AppText></SCard> : null}
      {(r["atts"] as Row[]).map((a) => (
        <SCard key={a["id"] ?? a["attempt_no"]}>
          <View style={{ gap: 4 }}>
            <AppText weight="extrabold" color={T.ink} style={{ fontSize: 13.5 }}>{`المحاولة ${ltr(a["attempt_no"])}${a["is_late"] ? " · متأخرة" : ""}`}</AppText>
            <AppText color={T.text2} style={{ fontSize: 12 }}>{schoolTime(a["submitted_at"])}</AppText>
            {a["body"] ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{isTest ? examAnswersText(String(a["body"])) : String(a["body"])}</AppText> : null}
            {safeHref(a["link"]) ? <StaffBtn variant="secondary" title="فتح رابط التسليم" onPress={() => void Linking.openURL(a["link"])} /> : null}
          </View>
        </SCard>
      ))}
      {(r["files"] as Row[]).map((x) => <StaffBtn key={x["files"]["id"]} variant="secondary" title={x["files"]["name"]} onPress={() => void open(x["files"])} />)}
      {(fb.data ?? []).map((x) => <StaffBtn key={x.id} variant="secondary" title={`مرفق ملاحظات: ${x.name}`} onPress={() => void open(x)} />)}
      {!(r["atts"] as Row[]).length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لم يسلّم الطالب بعد.</AppText> : null}
    </View>
  );
};
