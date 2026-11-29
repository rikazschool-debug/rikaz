/**
 * المقررات وإسنادها للكادر الإداري.
 * مصدر الويب: smart-school-management src/routes/_authenticated/app/courses.tsx + components/multi-section-assign.tsx.
 * مفاتيح الصلاحيات: course_setup.view|create|edit، course_assignments.view|assign|approve|cancel (perm_my_school).
 *   عرض التكليفات: أي مفتاح تكليفات وليس view=false. عرض المقررات: أي مفتاح إعداد وليس view=false.
 *   تعديل/حذف المقرر: course_setup.edit. إضافة مقرر: course_setup.create. تكليف: course_assignments.assign. اعتماد/رفض: approve. إنهاء: cancel.
 *   رئيس القسم يرى تكليفات مقررات قسمه فقط (كما في الويب).
 */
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

export const STATUS_LABEL: Record<string, string> = { pending: "بانتظار الاعتماد", approved: "معتمد", rejected: "مرفوض", ended: "منتهٍ" };
const STATUS_TONE: Record<string, StaffTone> = { pending: "amber", approved: "mint", rejected: "danger", ended: "muted" };
const courseName = (r: Row) => `${r["subjects"]?.name ?? ""} — ${r["sections"]?.grades?.name ?? ""} / ${r["sections"]?.name ?? ""}`;

export const StaffCourses: React.FC<{ onBack: () => void }> = ({ onBack }) => {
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
  const sub = "كل مقرر يرتبط بشعبة وسنة دراسية. يُكلَّف به معلم ثم يعتمده رئيس القسم أو الإدارة.";
  if (!perms) return <SSubPage title="المقررات والتكليفات" subtitle={sub} onBack={onBack}><DataState loading /></SSubPage>;
  if (!cap.assignmentsView && !cap.coursesView) return <SSubPage title="المقررات والتكليفات" subtitle={sub} onBack={onBack}><DataState empty emptyTitle="لا تملك صلاحية لهذا القسم" /></SSubPage>;
  const visible = (assignments.data ?? []).filter((a) => !isDept || a["courses"]?.subjects?.department_id === deptId);
  const teacherName = (a: Row) => a["teachers"]?.full_name ?? (teachers.data ?? []).find((t) => t["id"] === a["teacher_id"])?.["full_name"] ?? "—";
  const openAssign = (r: Row) => { setAssigning(r); setATeacher(""); setAStart(riyadhToday()); setAEnd(""); setAErr(null); };
  const submitAssign = async () => {
    if (!aTeacher) return setAErr("حقل «المعلم» مطلوب");
    if (!aStart) return setAErr("حقل «بداية السريان» مطلوب");
    setAErr(null);
    await run(() => insertAssignment(school, assigning!["id"], { teacher_id: aTeacher, start_date: aStart, end_date: aEnd || null }), "أُرسل التكليف للاعتماد", () => { setAssigning(null); reloadAll(); });
  };
  const courseFields: FieldDef[] = [
    { key: "year_id", label: "السنة", kind: "pick", required: true, options: () => (refRows.data?.years ?? []).map((y) => ({ value: String(y["id"]), label: formatAcademicYear(y["name"]) })) },
    { key: "subject_id", label: "المقرر", kind: "pick", required: true, options: () => (refRows.data?.subjects ?? []).map((y) => ({ value: String(y["id"]), label: String(y["name"]) })) },
    { key: "section_id", label: "الشعبة", kind: "pick", required: true, options: () => (refRows.data?.sections ?? []).map((y) => ({ value: String(y["id"]), label: `${y["grades"]?.name ?? ""} / ${y["name"]}` })) },
    { key: "weekly_periods", label: "الحصص الأسبوعية", kind: "number" },
  ];
  return (
    <SSubPage title="المقررات والتكليفات" subtitle={sub} onBack={onBack} refreshing={assignments.loading} onRefresh={reloadAll}>
      {node}
      {cap.assignmentsView ? (
        <>
          <SSection title="التكليفات" end={cap.assign ? <StaffBtn title="تكليف معلم بعدة شعب" variant="secondary" onPress={() => setMulti("assign")} /> : undefined} />
          {isDept ? <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>تظهر هنا تكليفات مقررات قسمك فقط.</AppText> : null}
          <StaffList loading={assignments.loading} error={assignments.error} rows={visible} emptyTitle="لا توجد تكليفات" onRetry={assignments.reload} render={(a) => (
            <StaffRow key={a["id"]} icon={UserCheck} tone={STATUS_TONE[a["status"]] ?? "muted"} title={String(teacherName(a))} chips={[{ label: STATUS_LABEL[a["status"]] ?? a["status"], tone: STATUS_TONE[a["status"]] }]}
              lines={[courseName(a["courses"] ?? {}), `من ${ltr(a["start_date"])}${a["end_date"] ? ` إلى ${ltr(a["end_date"])}` : ""}`]}>
              {(a["status"] === "pending" && cap.approve) || (a["status"] === "approved" && cap.cancel) ? (
                <StaffActions>
                  {a["status"] === "pending" && cap.approve ? (
                    <>
                      <StaffBtn title="اعتماد" disabled={busy} onPress={() => void run(() => decideAssignment(a["id"], true), "اعتُمد التكليف وأُنشئ الفصل الرقمي", reloadAll)} />
                      <StaffBtn title="رفض" variant="secondary" disabled={busy} onPress={() => void run(() => decideAssignment(a["id"], false), "رُفض التكليف", reloadAll)} />
                    </>
                  ) : null}
                  {a["status"] === "approved" && cap.cancel ? <StaffBtn title="إنهاء" variant="ghost" disabled={busy} onPress={() => void run(() => endAssignment(a["id"]), "أُنهي التكليف", reloadAll)} /> : null}
                </StaffActions>
              ) : null}
            </StaffRow>
          )} />
        </>
      ) : null}
      {cap.coursesView ? (
        <CrudSection title="المقررات" formTitle="مقرر" icon={BookOpen} tone="blue" canCreate={false} canEdit={cap.manage} canDelete={cap.manage}
          header={cap.create ? <StaffActions><StaffBtn title="إضافة مقرر" onPress={() => setMulti("course")} /></StaffActions> : null}
          load={(_s, p) => fetchCourses(school, p)} deps={[school, tick]} fields={courseFields} defaults={{ weekly_periods: 4 }}
          initial={(r) => ({ year_id: r["year_id"] ?? "", subject_id: r["subject_id"] ?? "", section_id: r["section_id"] ?? "", weekly_periods: r["weekly_periods"] == null ? "" : String(r["weekly_periods"]) })}
          row={(r) => {
            const a = (r["teacher_assignments"] as Row[] | undefined)?.find((x) => x["status"] === "approved" || x["status"] === "pending");
            return { title: courseName(r), lines: [`السنة: ${formatAcademicYear(r["academic_years"]?.name)}`, `المعلم: ${a ? `${a["teachers"]?.full_name} (${STATUS_LABEL[a["status"]]})` : "غير مكلف"}`] };
          }}
          extraActions={(r) => {
            const open = (r["teacher_assignments"] as Row[] | undefined)?.some((x) => x["status"] === "approved" || x["status"] === "pending");
            return cap.assign && !open ? <StaffBtn title="تكليف" onPress={() => openAssign(r)} /> : null;
          }}
          save={(id, v) => saveRow("courses", school, id, v, { weekly_periods: 4 }).then(() => assignments.reload())} remove={(r) => deleteRow("courses", r["id"]).then(() => assignments.reload())} emptyTitle="لا توجد سجلات" />
      ) : null}
      <MultiAssign visible={!!multi} onClose={() => setMulti(null)} school={school} mode={multi ?? "assign"} canCreateCourses={multi === "course" ? true : cap.create} canApprove={cap.approve} canAssign={cap.assign} onDone={reloadAll} />
      <FormSheet visible={!!assigning} title={`تكليف معلم — ${assigning ? courseName(assigning) : ""}`} onClose={() => !busy && setAssigning(null)}>
        <PickField label="المعلم" required value={aTeacher} placeholder="اختر المعلم" options={(teachers.data ?? []).filter((t) => t["status"] === "active").map((t) => ({ value: String(t["id"]), label: String(t["full_name"]) }))} onChange={setATeacher} />
        <DateField label="بداية السريان *" value={aStart} onChange={setAStart} />
        <DateField label="نهاية السريان" value={aEnd} onChange={setAEnd} min={aStart} />
        {aErr ? <Notice tone="error">{aErr}</Notice> : null}
        {node}
        <StaffActions>
          <StaffBtn title={busy ? "جارٍ الحفظ…" : "حفظ"} disabled={busy} onPress={() => void submitAssign()} />
          <StaffBtn title="إلغاء" variant="secondary" disabled={busy} onPress={() => setAssigning(null)} />
        </StaffActions>
      </FormSheet>
    </SSubPage>
  );
};
