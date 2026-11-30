/**
 * المقررات وإسنادها للكادر الإداري.
 * مصدر الويب: smart-school-management src/routes/_authenticated/app/courses.tsx + components/multi-section-assign.tsx.
 * مفاتيح الصلاحيات: course_setup.view|create|edit، course_assignments.view|assign|approve|cancel (perm_my_school).
 *   عرض التكليفات: أي مفتاح تكليفات وليس view=false. عرض المقررات: أي مفتاح إعداد وليس view=false.
 *   تعديل/حذف المقرر: course_setup.edit. إضافة مقرر: course_setup.create. تكليف: course_assignments.assign. اعتماد/رفض: approve. إنهاء: cancel.
 *   رئيس القسم يرى تكليفات مقررات قسمه فقط (كما في الويب).
 */
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import React, { useMemo, useState } from "react";
import { BookOpen, UserCheck } from "../../../lib/icons";
import { SSection, SSubPage } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, type StaffTone } from "../../../components/staff/StaffKit";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { courseCaps } from "../../../lib/staffCaps.academic";
import { decideAssignment, deleteRow, endAssignment, fetchAssignments, fetchCourses, fetchSectionOptions, fetchSubjectOptions, fetchTeacherOptions, fetchYearAllOptions, insertAssignment, saveRow, type Row } from "../../../api/staff-academic";
import { riyadhToday } from "../../../lib/studentData";
import { CrudSection, FormSheet, PickField, type FieldDef } from "./AKit";
import { MultiAssign } from "./MultiAssign";
import { formatAcademicYear, ltr } from "./academicData";
import { t as tr } from "../../../i18n";
import { lz } from "../../../i18n/lazy";

export const STATUS_LABEL: Record<string, string> = lz({ pending: "§w11.153", approved: "§w11.154", rejected: "§w11.155", ended: "§w11.156" });
const STATUS_TONE: Record<string, StaffTone> = { pending: "amber", approved: "mint", rejected: "danger", ended: "muted" };
const courseName = (r: Row) => `${r["subjects"]?.name ?? ""} — ${r["sections"]?.grades?.name ?? ""} / ${r["sections"]?.name ?? ""}`;

export const StaffCourses: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const th = useTheme(); 
  const { active, perms } = useAuth();
  const school = active?.schoolId ?? "";
  const cap = useMemo(() => courseCaps(perms), [perms]);
  const deptId = active?.departmentId ?? null;
  const isDept = active?.role === "dept_head";
  const teachers = useLoad(() => (cap.assign || cap.assignmentsView ? fetchTeacherOptions(school) : Promise.resolve([] as Row[])), [school, cap.assign, cap.assignmentsView]);
  const assignments = useLoad(() => (cap.assignmentsView ? fetchAssignments(school) : Promise.resolve([] as Row[])), [school, cap.assignmentsView]);
  const refRows = useLoad(async () => { const [years, subjects, sections] = await Promise.all([fetchYearAllOptions(school), fetchSubjectOptions(school), fetchSectionOptions(school)]); return { years, subjects, sections }; }, [school]);
  const { busy, run, node } = useRunner();
  const [tick, setTick] = useState(0);
  const [multi, setMulti] = useState<null | "assign" | "course">(null);
  const [assigning, setAssigning] = useState<Row | null>(null);
  const [aTeacher, setATeacher] = useState(""), [aStart, setAStart] = useState(riyadhToday()), [aEnd, setAEnd] = useState("");
  const [aErr, setAErr] = useState<string | null>(null);
  const reloadAll = () => { assignments.reload(); setTick((x) => x + 1); };
  const sub = tr("w11.157");
  if (!perms) return <SSubPage title={tr("w11.158")} subtitle={sub} onBack={onBack}><DataState loading /></SSubPage>;
  if (!cap.assignmentsView && !cap.coursesView) return <SSubPage title={tr("w11.158")} subtitle={sub} onBack={onBack}><DataState empty emptyTitle={tr("w11.96")} /></SSubPage>;
  const visible = (assignments.data ?? []).filter((a) => !isDept || a["courses"]?.subjects?.department_id === deptId);
  const teacherName = (a: Row) => a["teachers"]?.full_name ?? (teachers.data ?? []).find((t) => t["id"] === a["teacher_id"])?.["full_name"] ?? "—";
  const openAssign = (r: Row) => { setAssigning(r); setATeacher(""); setAStart(riyadhToday()); setAEnd(""); setAErr(null); };
  const submitAssign = async () => {
    if (!aTeacher) return setAErr(tr("w11.159"));
    if (!aStart) return setAErr(tr("w11.160"));
    setAErr(null);
    await run(() => insertAssignment(school, assigning!["id"], { teacher_id: aTeacher, start_date: aStart, end_date: aEnd || null }), tr("w11.161"), () => { setAssigning(null); reloadAll(); });
  };
  const courseFields: FieldDef[] = [
    { key: "year_id", label: tr("w11.110"), kind: "pick", required: true, options: () => (refRows.data?.years ?? []).map((y) => ({ value: String(y["id"]), label: formatAcademicYear(y["name"]) })) },
    { key: "subject_id", label: tr("w11.74"), kind: "pick", required: true, options: () => (refRows.data?.subjects ?? []).map((y) => ({ value: String(y["id"]), label: String(y["name"]) })) },
    { key: "section_id", label: tr("w11.162"), kind: "pick", required: true, options: () => (refRows.data?.sections ?? []).map((y) => ({ value: String(y["id"]), label: `${y["grades"]?.name ?? ""} / ${y["name"]}` })) },
    { key: "weekly_periods", label: tr("w11.163"), kind: "number" },
  ];
  return (
    <SSubPage title={tr("w11.158")} subtitle={sub} onBack={onBack} refreshing={assignments.loading} onRefresh={reloadAll}>
      {node}
      {cap.assignmentsView ? (
        <>
          <SSection title={tr("w11.164")} end={cap.assign ? <StaffBtn title={tr("w11.65")} variant="secondary" onPress={() => setMulti("assign")} /> : undefined} />
          {isDept ? <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("w11.165")}</AppText> : null}
          <StaffList loading={assignments.loading} error={assignments.error} rows={visible} emptyTitle={tr("w11.166")} onRetry={assignments.reload} render={(a) => (
            <StaffRow key={a["id"]} icon={UserCheck} tone={STATUS_TONE[a["status"]] ?? "muted"} title={String(teacherName(a))} chips={[{ label: STATUS_LABEL[a["status"]] ?? a["status"], tone: STATUS_TONE[a["status"]] }]}
              lines={[courseName(a["courses"] ?? {}), tr("w11.167", { p0: ltr(a["start_date"]), p1: a["end_date"] ? tr("w11.168", { p0: ltr(a["end_date"]) }) : "" })]}>
              {(a["status"] === "pending" && cap.approve) || (a["status"] === "approved" && cap.cancel) ? (
                <StaffActions>
                  {a["status"] === "pending" && cap.approve ? (
                    <>
                      <StaffBtn title={tr("w11.169")} disabled={busy} onPress={() => void run(() => decideAssignment(a["id"], true), tr("w11.170"), reloadAll)} />
                      <StaffBtn title={tr("w11.171")} variant="secondary" disabled={busy} onPress={() => void run(() => decideAssignment(a["id"], false), tr("w11.172"), reloadAll)} />
                    </>
                  ) : null}
                  {a["status"] === "approved" && cap.cancel ? <StaffBtn title={tr("w11.173")} variant="ghost" disabled={busy} onPress={() => void run(() => endAssignment(a["id"]), tr("w11.174"), reloadAll)} /> : null}
                </StaffActions>
              ) : null}
            </StaffRow>
          )} />
        </>
      ) : null}
      {cap.coursesView ? (
        <CrudSection title={tr("w11.131")} formTitle={tr("w11.132")} icon={BookOpen} tone="blue" canCreate={false} canEdit={cap.manage} canDelete={cap.manage}
          header={cap.create ? <StaffActions><StaffBtn title={tr("w11.175")} onPress={() => setMulti("course")} /></StaffActions> : null}
          load={(_s, p) => fetchCourses(school, p)} deps={[school, tick]} fields={courseFields} defaults={{ weekly_periods: 4 }}
          initial={(r) => ({ year_id: r["year_id"] ?? "", subject_id: r["subject_id"] ?? "", section_id: r["section_id"] ?? "", weekly_periods: r["weekly_periods"] == null ? "" : String(r["weekly_periods"]) })}
          row={(r) => {
            const a = (r["teacher_assignments"] as Row[] | undefined)?.find((x) => x["status"] === "approved" || x["status"] === "pending");
            return { title: courseName(r), lines: [tr("w11.119", { p0: formatAcademicYear(r["academic_years"]?.name) }), tr("w11.176", { p0: a ? `${a["teachers"]?.full_name} (${STATUS_LABEL[a["status"]]})` : tr("w11.177") })] };
          }}
          extraActions={(r) => {
            const open = (r["teacher_assignments"] as Row[] | undefined)?.some((x) => x["status"] === "approved" || x["status"] === "pending");
            return cap.assign && !open ? <StaffBtn title={tr("w11.178")} onPress={() => openAssign(r)} /> : null;
          }}
          save={(id, v) => saveRow("courses", school, id, v, { weekly_periods: 4 }).then(() => assignments.reload())} remove={(r) => deleteRow("courses", r["id"]).then(() => assignments.reload())} emptyTitle={tr("w11.106")} />
      ) : null}
      <MultiAssign visible={!!multi} onClose={() => setMulti(null)} school={school} mode={multi ?? "assign"} canCreateCourses={multi === "course" ? true : cap.create} canApprove={cap.approve} canAssign={cap.assign} onDone={reloadAll} />
      <FormSheet visible={!!assigning} title={tr("w11.179", { p0: assigning ? courseName(assigning) : "" })} onClose={() => !busy && setAssigning(null)}>
        <PickField label={tr("w11.71")} required value={aTeacher} placeholder={tr("w11.180")} options={(teachers.data ?? []).filter((t) => t["status"] === "active").map((t) => ({ value: String(t["id"]), label: String(t["full_name"]) }))} onChange={setATeacher} />
        <DateField label={tr("w11.80")} value={aStart} onChange={setAStart} />
        <DateField label={tr("w11.81")} value={aEnd} onChange={setAEnd} min={aStart} />
        {aErr ? <Notice tone="error">{aErr}</Notice> : null}
        {node}
        <StaffActions>
          <StaffBtn title={busy ? tr("w11.16") : tr("w11.17")} disabled={busy} onPress={() => void submitAssign()} />
          <StaffBtn title={tr("w11.18")} variant="secondary" disabled={busy} onPress={() => setAssigning(null)} />
        </StaffActions>
      </FormSheet>
    </SSubPage>
  );
};
