/**
 * تكليف معلم بعدة شعب / إضافة مقرر لعدة شعب (web: components/multi-section-assign.tsx).
 * mode «course»: المعلم اختياري. mode «assign»: المعلم إلزامي، ومع صلاحية الاعتماد يُعتمد التكليف مباشرة (decide_assignment).
 * مفاتيح: course_setup.create (إنشاء المقرر)، course_assignments.assign، course_assignments.approve.
 */
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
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
import { t as tr } from "../../../i18n";

export const MultiAssign: React.FC<{ visible: boolean; onClose: () => void; school: string; mode: "course" | "assign"; canCreateCourses: boolean; canApprove: boolean; canAssign: boolean; onDone: () => void }> = ({ visible, onClose, school, mode, canCreateCourses, canApprove, canAssign, onDone }) => {
  const th = useTheme(); const st = useMemo(() => mk_st(th), [th]); 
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
    if ((!teacher && !isCourse) || !subject || !yearId) return setMsg({ tone: "error", t: isCourse ? tr("w11.50") : tr("w11.51") });
    if (!picked.size) return setMsg({ tone: "error", t: tr("w11.52") });
    if (end && end < start) return setMsg({ tone: "error", t: tr("w11.53") });
    await run(async () => {
      let ok = 0, made = 0, approved = 0; const bad: string[] = [];
      for (const sec of picked) {
        const label = d?.sections.find((x) => x["id"] === sec); const name = `${label?.["grades"]?.name ?? ""} / ${label?.["name"] ?? ""}`;
        try {
          let cid = courseOf(sec)?.["id"] as string | undefined;
          if (!cid) {
            if (!canCreateCourses) throw new Error(tr("w11.54"));
            cid = await createCourse(school, yearId, subject, sec, Number(periods) || null); made++;
          }
          if (!teacher) { ok++; continue; }
          if (takenBy(sec)) throw new Error(tr("w11.55", { p0: (takenBy(sec)) ?? "" }));
          const aid = await createAssignmentReturningId(school, cid, teacher, start, end || null);
          ok++;
          if (canApprove && approveNow) {
            try { await decideAssignment(aid, true); approved++; } catch (e) { throw new Error(tr("w11.56", { p0: errorText(e) })); }
          }
        } catch (e) { bad.push(`${name}: ${errorText(e)}`); }
      }
      setFails(bad); onDone(); data.reload();
      if (bad.length && !ok) throw new Error(bad.join("\n"));
      if (!bad.length) { setPicked(new Set()); onClose(); }
      return [made ? tr("w11.57", { made }) : "", teacher ? (approved ? tr("w11.58", { approved }) : tr("w11.59", { ok })) : ""].filter(Boolean).join(" · ") || tr("w11.60");
    }, tr("w11.60"));
  };
  const label = !teacher ? tr("w11.61", { p0: picked.size || "" }) : canApprove && approveNow ? tr("w11.62", { p0: picked.size || "" }) : tr("w11.63", { p0: picked.size || "" });
  return (
    <FormSheet visible={visible} title={isCourse ? tr("w11.64") : tr("w11.65")} onClose={() => !busy && onClose()}>
      <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{isCourse ? tr("w11.66") : tr("w11.67")}</AppText>
      {data.loading && !d ? <AppText color={th.x.subtitle}>{tr("w11.68")}</AppText> : data.error ? <Notice tone="error">{tr("w11.69")}</Notice> : null}
      <PickField label={isCourse ? tr("w11.70") : tr("w11.71")} required={!isCourse} clearable={isCourse} disabled={!canAssign} value={teacher} placeholder={isCourse ? tr("w11.72") : tr("w11.73")}
        options={(d?.teachers ?? []).map((t) => ({ value: String(t["id"]), label: String(t["full_name"]) }))} onChange={(v) => { setTeacher(v); setPicked(new Set()); }} />
      <PickField label={tr("w11.74")} required value={subject} placeholder={tr("w11.75")} options={(d?.subjects ?? []).map((t) => ({ value: String(t["id"]), label: String(t["name"]) }))} onChange={(v) => { setSubject(v); setPicked(new Set()); }} />
      <PickField label={tr("w11.76")} value={yearId} options={(d?.years ?? []).map((t) => ({ value: String(t["id"]), label: `${formatAcademicYear(t["name"])}${t["is_current"] ? tr("w11.77") : ""}` }))} onChange={(v) => { setYear(v); setPicked(new Set()); }} />
      <TextField label={tr("w11.78", { p0: isCourse ? "" : tr("w11.79") })} value={periods} onChangeText={(x) => setPeriods(x.replace(/[^\d]/g, ""))} keyboardType="number-pad" ltr />
      {teacher ? (
        <>
          <DateField label={tr("w11.80")} value={start} onChange={setStart} />
          <DateField label={tr("w11.81")} value={end} onChange={setEnd} min={start} />
          {canApprove ? <ToggleRow label={tr("w11.82")} value={approveNow} onChange={setApproveNow} /> : null}
        </>
      ) : null}
      <View style={st.secHead}><AppText weight="bold" color={th.x.title} style={{ fontSize: 13.5 }}>{tr("w11.83")}</AppText><AppText color={th.x.subtitle} style={{ fontSize: 12 }}>{tr("w11.84")} {picked.size}</AppText></View>
      {!subject ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("w11.85")}</AppText> : !groups.length ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("w11.86")}</AppText> : groups.map((g) => (
        <View key={g.label} style={st.group}>
          <AppText weight="bold" color={th.x.title} style={{ fontSize: 13 }}>{g.label}</AppText>
          <View style={st.wrap}>
            {g.items.map((s) => {
              const exists = !!courseOf(s["id"]);
              const by = teacher ? takenBy(s["id"]) : isCourse && exists ? tr("w11.87") : undefined;
              return <SelectChip key={s["id"]} label={tr("w11.88", { p0: s["name"], p1: by ? ` — ${by}` : "" })} on={picked.has(s["id"])} disabled={!!by} onPress={() => toggle(s["id"])} />;
            })}
          </View>
        </View>
      ))}
      {fails.length ? <Notice tone="error">{fails.join("\n")}</Notice> : null}
      {node}
      <StaffActions>
        <StaffBtn title={busy ? tr("w11.16") : label} disabled={busy} onPress={() => void save()} />
        <StaffBtn title={tr("w11.3")} variant="secondary" disabled={busy} onPress={onClose} />
      </StaffActions>
    </FormSheet>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  secHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  group: { borderRadius: 14, borderWidth: 1, borderColor: th.s.hairline, padding: 10, gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
