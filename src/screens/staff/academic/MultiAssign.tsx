/**
 * تكليف معلم بعدة شعب / إضافة مقرر لعدة شعب (web: components/multi-section-assign.tsx).
 * mode «course»: المعلم اختياري. mode «assign»: المعلم إلزامي، ومع صلاحية الاعتماد يُعتمد التكليف مباشرة (decide_assignment).
 * مفاتيح: course_setup.create (إنشاء المقرر)، course_assignments.assign، course_assignments.approve.
 */
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DateField } from "../../../components/DateField";
import { StaffActions, StaffBtn, useRunner } from "../../../components/staff/StaffKit";
import { useLoad, errorText } from "../../../hooks/useLoad";
import { createAssignmentReturningId, createCourse, decideAssignment, fetchMultiAssign, type Row } from "../../../api/staff-academic";
import { riyadhToday } from "../../../lib/studentData";
import { FormSheet, PickField, SelectChip, ToggleRow } from "./AKit";
import { formatAcademicYear } from "./academicData";

export const MultiAssign: React.FC<{ visible: boolean; onClose: () => void; school: string; mode: "course" | "assign"; canCreateCourses: boolean; canApprove: boolean; canAssign: boolean; onDone: () => void }> = ({ visible, onClose, school, mode, canCreateCourses, canApprove, canAssign, onDone }) => {
  const isCourse = mode === "course";
  const data = useLoad(() => (visible ? fetchMultiAssign(school, canAssign) : Promise.resolve(null)), [school, visible, canAssign]);
  const [teacher, setTeacher] = useState(""), [subject, setSubject] = useState(""), [year, setYear] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [start, setStart] = useState(riyadhToday()), [end, setEnd] = useState("");
  const [periods, setPeriods] = useState("4");
  const [approveNow, setApproveNow] = useState(true);
  const { busy, run, node, setMsg } = useRunner();
  const [fails, setFails] = useState<string[]>([]);
  const d = data.data;
  const yearId = year || (d?.years.find((x) => x["is_current"])?.["id"] as string | undefined) || "";
  const groups = useMemo(() => {
    const m = new Map<string, { label: string; order: number; items: Row[] }>();
    for (const s of d?.sections ?? []) {
      if (s["year_id"] !== yearId) continue;
      const g = s["grades"] ?? {}; const label = `${g.stages?.name ? g.stages.name + " — " : ""}${g.name ?? ""}`;
      const cur = m.get(label) ?? { label, order: (g.stages?.sort_order ?? 0) * 1000 + (g.sort_order ?? 0), items: [] as Row[] };
      cur.items.push(s); m.set(label, cur);
    }
    return [...m.values()].sort((a, b) => a.order - b.order).map((g) => ({ ...g, items: g.items.sort((a, b) => String(a["name"]).localeCompare(String(b["name"]), "ar")) }));
  }, [d, yearId]);
  const courseOf = (sec: string) => d?.courses.find((c) => c["subject_id"] === subject && c["section_id"] === sec && c["year_id"] === yearId);
  const takenBy = (sec: string) => ((courseOf(sec)?.["teacher_assignments"] as Row[] | undefined)?.find((a) => a["status"] === "approved" || a["status"] === "pending")?.["teachers"]?.full_name as string | undefined);
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const save = async () => {
    setFails([]);
    if ((!teacher && !isCourse) || !subject || !yearId) return setMsg({ tone: "error", t: isCourse ? "اختر المقرر والسنة" : "اختر المعلم والمقرر والسنة" });
    if (!picked.size) return setMsg({ tone: "error", t: "اختر شعبة واحدة على الأقل" });
    if (end && end < start) return setMsg({ tone: "error", t: "نهاية السريان قبل بدايته" });
    await run(async () => {
      let ok = 0, made = 0, approved = 0; const bad: string[] = [];
      for (const sec of picked) {
        const label = d?.sections.find((x) => x["id"] === sec); const name = `${label?.["grades"]?.name ?? ""} / ${label?.["name"] ?? ""}`;
        try {
          let cid = courseOf(sec)?.["id"] as string | undefined;
          if (!cid) {
            if (!canCreateCourses) throw new Error("هذا المقرر غير مُنشأ لهذه الشعبة؛ تطلب إنشاءه من الإدارة");
            cid = await createCourse(school, yearId, subject, sec, Number(periods) || null); made++;
          }
          if (!teacher) { ok++; continue; }
          if (takenBy(sec)) throw new Error(`مكلف بها ${takenBy(sec)}`);
          const aid = await createAssignmentReturningId(school, cid, teacher, start, end || null);
          ok++;
          if (canApprove && approveNow) {
            try { await decideAssignment(aid, true); approved++; } catch (e) { throw new Error(`أُرسل التكليف لكن تعذر اعتماده: ${errorText(e)}`); }
          }
        } catch (e) { bad.push(`${name}: ${errorText(e)}`); }
      }
      setFails(bad); onDone(); data.reload();
      if (bad.length && !ok) throw new Error(bad.join("\n"));
      if (!bad.length) { setPicked(new Set()); onClose(); }
      return [made ? `أُنشئ ${made} مقرر` : "", teacher ? (approved ? `اعتُمد ${approved} تكليف — يظهر المعلم الآن في الفصل الرقمي لكل شعبة` : `أُرسل ${ok} تكليف للاعتماد — يظهر المعلم في الفصل الرقمي لكل شعبة بعد الاعتماد`) : ""].filter(Boolean).join(" · ") || "تم";
    }, "تم");
  };
  const label = !teacher ? `إنشاء ${picked.size || ""} مقرر` : canApprove && approveNow ? `حفظ واعتماد ${picked.size || ""} تكليف` : `إرسال ${picked.size || ""} تكليف`;
  return (
    <FormSheet visible={visible} title={isCourse ? "إضافة مقرر لعدة شعب" : "تكليف معلم بعدة شعب"} onClose={() => !busy && onClose()}>
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{isCourse ? "اختر السنة والمقرر ثم الشعب، ويُنشأ مقرر لكل شعبة. اختر المعلم الآن ليُكلَّف بها كلها ويظهر في الفصل الرقمي لكل شعبة، أو اتركه وكلّفه لاحقًا." : "اختر المعلم والمقرر ثم كل الشعب التي يدرّسها. يُنشأ تكليف مستقل لكل شعبة، وبعد الاعتماد يظهر المعلم في الفصل الرقمي لكل شعبة."}</AppText>
      {data.loading && !d ? <AppText color="#6B7F79">جارٍ التحميل…</AppText> : data.error ? <Notice tone="error">تعذّر تحميل البيانات</Notice> : null}
      <PickField label={isCourse ? "المعلم (اختياري)" : "المعلم"} required={!isCourse} clearable={isCourse} disabled={!canAssign} value={teacher} placeholder={isCourse ? "— بدون تكليف الآن —" : "— اختر المعلم —"}
        options={(d?.teachers ?? []).map((t) => ({ value: String(t["id"]), label: String(t["full_name"]) }))} onChange={(v) => { setTeacher(v); setPicked(new Set()); }} />
      <PickField label="المقرر" required value={subject} placeholder="— اختر المقرر —" options={(d?.subjects ?? []).map((t) => ({ value: String(t["id"]), label: String(t["name"]) }))} onChange={(v) => { setSubject(v); setPicked(new Set()); }} />
      <PickField label="السنة الدراسية" value={yearId} options={(d?.years ?? []).map((t) => ({ value: String(t["id"]), label: `${formatAcademicYear(t["name"])}${t["is_current"] ? " (الحالية)" : ""}` }))} onChange={(v) => { setYear(v); setPicked(new Set()); }} />
      <TextField label={`الحصص الأسبوعية${isCourse ? "" : " (للمقررات الجديدة)"}`} value={periods} onChangeText={(x) => setPeriods(x.replace(/[^\d]/g, ""))} keyboardType="number-pad" ltr />
      {teacher ? (
        <>
          <DateField label="بداية السريان *" value={start} onChange={setStart} />
          <DateField label="نهاية السريان" value={end} onChange={setEnd} min={start} />
          {canApprove ? <ToggleRow label="اعتماد التكليف مباشرة (يظهر المعلم في الفصل الرقمي فورًا)" value={approveNow} onChange={setApproveNow} /> : null}
        </>
      ) : null}
      <View style={st.secHead}><AppText weight="bold" color="#0F2A25" style={{ fontSize: 13.5 }}>الشعب *</AppText><AppText color="#6B7F79" style={{ fontSize: 12 }}>المختار: {picked.size}</AppText></View>
      {!subject ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>اختر المقرر أولًا لعرض الشعب.</AppText> : !groups.length ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا توجد شعب في هذه السنة.</AppText> : groups.map((g) => (
        <View key={g.label} style={st.group}>
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>{g.label}</AppText>
          <View style={st.wrap}>
            {g.items.map((s) => {
              const exists = !!courseOf(s["id"]);
              const by = teacher ? takenBy(s["id"]) : isCourse && exists ? "المقرر موجود" : undefined;
              return <SelectChip key={s["id"]} label={`شعبة ${s["name"]}${by ? ` — ${by}` : ""}`} on={picked.has(s["id"])} disabled={!!by} onPress={() => toggle(s["id"])} />;
            })}
          </View>
        </View>
      ))}
      {fails.length ? <Notice tone="error">{fails.join("\n")}</Notice> : null}
      {node}
      <StaffActions>
        <StaffBtn title={busy ? "جارٍ الحفظ…" : label} disabled={busy} onPress={() => void save()} />
        <StaffBtn title="إغلاق" variant="secondary" disabled={busy} onPress={onClose} />
      </StaffActions>
    </FormSheet>
  );
};

const st = StyleSheet.create({
  secHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  group: { borderRadius: 14, borderWidth: 1, borderColor: "#E3EEE9", padding: 10, gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
