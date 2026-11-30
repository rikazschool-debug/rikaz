import { tr } from "./model/edu";
import { useTheme } from "../../../theme/ThemeProvider";
/**
 * محرر سجل الموهوبين (إضافة/تعديل): RecordEditor بالويب components/education/desk.tsx، نوع talent.
 * الصلاحيات من الخادم: edu_find.can_create للإضافة، edu_detail.can_edit (وحالة غير «مغلق») للتعديل؛ edu_save يتحقق.
 * الحقول والحدود كالويب: العنوان 2-200، الوصف مطلوب حتى 12000، الإجراءات حتى 8000، التوصيات حتى 1000 للواحدة.
 */
import React, { useState } from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { SSearch } from "../../../components/student/SKit";
import { StaffActions, StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { careRpc as rpc, schoolDay } from "../../../api/staff-care";
import { EDU_AREAS, EDU_CATEGORIES, EDU_LEVELS, EDU_PRIORITY, EDU_TEXT, statusOptions, type EduRecord } from "./model/edu";
import { DateField, Fld, FormBox, Note, Pick, PickList } from "./careKit";

const KIND = "talent" as const;
export const TalentEditor: React.FC<{ school: string; row?: EduRecord; done: (id: string | null) => void }> = ({ school, row, done }) => {
  const th = useTheme();
  const text = EDU_TEXT[KIND]; const categories = EDU_CATEGORIES[KIND]; const areas = EDU_AREAS[KIND];
  const [personQ, setPersonQ] = useState(""); const [person, setPerson] = useState(row?.student_id ?? "");
  const [v, setV] = useState({ title: row?.title ?? "", description: row?.description ?? "", category: row?.category ?? Object.keys(categories)[0] ?? "", area: row?.area ?? "", priority: row?.priority ?? "normal", record_date: row?.record_date ?? schoolDay(), due_date: row?.due_date ?? "", actions: row?.actions ?? "", level: row?.level ?? "", status: row?.status ?? "open" });
  const [goals, setGoals] = useState<string[]>(row?.goals?.length ? row.goals : [""]);
  const locked = !!row?.followups?.some((x) => x.goal_index !== null);
  const pool = useLoad(() => (row ? Promise.resolve([] as { id: string; name: string }[]) : rpc<{ id: string; name: string }[]>("edu_pool", { _school: school, _kind: KIND, _q: personQ })), [school, personQ, !!row]);
  const { busy, run, node } = useRunner();
  const set = (p: Partial<typeof v>) => setV({ ...v, ...p });
  const valid = !!person && v.title.trim().length >= 2 && !!v.description.trim() && !!v.record_date;
  const save = () => run(async () => {
    const id = await rpc<string>("edu_save", { _school: school, _id: row?.id ?? null, _rev: row?.rev ?? null, _p: { kind: KIND, ...v, rating: null, due_date: v.due_date || null, student_id: person, teacher_id: null, course_id: null, goals: goals.map((g) => g.trim()).filter(Boolean) } });
    return id;
  }, tr("wp6.225"), () => done(row?.id ?? null));
  return (
    <View style={{ gap: 10 }}>
      <Button title={tr("wp6.1169")} variant="ghost" onPress={() => done(null)} />
      <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 16 }}>{row ? tr("wp6.243") : tr("wp6.1168")}</AppText>
      <FormBox title={tr("wp6.1167")}>
        {row ? <Note>{tr("wp6.1166", { person: row.person })}</Note> : (
          <>
            <SSearch value={personQ} onChange={setPersonQ} placeholder={tr("wp6.902")} label={tr("wp6.1165")} />
            <PickList label={tr("wp6.348")} value={person} items={pool.data ?? []} onChange={setPerson} empty={tr("wp6.897")} />
            {pool.error ? <Note tone="danger">{tr("wp6.1164")}</Note> : null}
          </>
        )}
        <Pick label={tr("wp6.1163")} value={v.category} options={categories} onChange={(category) => set({ category })} />
        <Pick label={areas.label} value={v.area} options={areas.options} onChange={(area) => set({ area })} empty="—" />
        <DateField label={tr("wp6.033")} value={v.record_date} onChange={(record_date) => set({ record_date })} />
        <DateField label={tr("wp6.1162")} value={v.due_date} onChange={(due_date) => set({ due_date })} min={v.record_date} placeholder={tr("wp6.1161")} />
        <Pick label={tr("wp6.621")} value={v.priority} options={EDU_PRIORITY} onChange={(priority) => set({ priority })} />
        <Pick label={tr("wp6.006")} value={v.status} options={statusOptions(KIND)} onChange={(status) => set({ status })} />
        <Pick label={tr("wp6.1160")} value={v.level} options={EDU_LEVELS} onChange={(level) => set({ level })} empty="—" />
        <Fld label={tr("wp6.231")} value={v.title} onChange={(title) => set({ title })} max={200} />
        <Fld label={text.description} value={v.description} onChange={(description) => set({ description })} multi max={12000} />
        <Fld label={text.actions} value={v.actions} onChange={(actions) => set({ actions })} multi max={8000} />
      </FormBox>
      <FormBox title={text.goals}>
        {locked ? <Note>{tr("wp6.1159")}</Note> : null}
        {goals.map((g, i) => (
          <View key={i} style={{ gap: 4 }}>
            <Fld label={tr("wp6.1158", { p1: i + 1 })} value={g} onChange={(x) => !locked && setGoals(goals.map((y, j) => (j === i ? x : y)))} max={1000} />
            {!locked ? <StaffActions><Button title={tr("wp6.1157", { p1: i + 1 })} variant="ghost" onPress={() => setGoals(goals.filter((_, j) => j !== i))} /></StaffActions> : null}
          </View>
        ))}
        {!locked ? <StaffActions><Button title={tr("wp6.1156")} variant="secondary" onPress={() => setGoals([...goals, ""])} /></StaffActions> : null}
      </FormBox>
      <StaffActions><Button title={busy ? tr("wp6.1155") : tr("wp6.190")} disabled={busy || !valid} onPress={() => void save()} /></StaffActions>
      {node}
    </View>
  );
};
