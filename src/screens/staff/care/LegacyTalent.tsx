/**
 * رعاية الموهوبين: «السجلات السابقة (محفوظة كما هي)»، أي EducationDesk kinds=["talent"] بالويب.
 * مصدر الويب: components/gifted/hub.tsx (details داخل تبويب الطلبة) + components/education/desk.tsx (القائمة والتصفية و RecordDetail).
 * الصلاحيات: من الخادم فقط: edu_find (can_create/can_export لكل قائمة)، edu_detail.can_edit لكل سجل؛ edu_follow يتحقق من الصلاحية.
 * متابعة الأهداف: صندوق اختيار لكل هدف (edu_follow بـ _goal/_completed) + إضافة متابعة نصية حرة (_goal=null). لا تغيير للأهداف.
 * غير منفذ هنا: لوحة المعلومات، الإضافة والتعديل (RecordEditor)، التصدير والطباعة.
 */
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Award } from "../../../lib/icons";

import { AppText } from "../../../components/ui";
import { SSearch } from "../../../components/student/SKit";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, type StaffTone } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { careRpc as rpc, schoolDay } from "../../../api/staff-care";
import { EDU_AREAS, EDU_CATEGORIES, EDU_LABELS, EDU_LEVELS, EDU_PRIORITY, EDU_TEXT, EMPTY_FILTER, goalDone, isOverdue, planProgress, statusOptions, type EduFilter, type EduRecord } from "./model/edu";
import { FormBox, Note, Pick, Toggle, Fld, Sub, fmtDateTime, fmtDay, ltr } from "./careKit";

type List = { rows: EduRecord[]; total: number; can_create: boolean; can_export: boolean };
const KIND = "talent" as const;
const TONE: Record<string, StaffTone> = { open: "blue", following: "mint", completed: "muted", closed: "muted" };

export const LegacyTalent: React.FC<{ school: string; startOpen?: boolean }> = ({ school, startOpen }) => {
  const [open, setOpen] = useState(!!startOpen);
  const [f, setF] = useState<EduFilter>(EMPTY_FILTER);
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const list = useLoad(() => (open && school ? rpc<List>("edu_find", { _school: school, _kind: KIND, _f: f, _offset: page * 25, _limit: 25 }) : Promise.resolve(null)), [open, school, JSON.stringify(f), page]);
  const set = (p: Partial<EduFilter>) => { setF({ ...f, ...p }); setPage(0); };
  const today = schoolDay();
  const total = list.data?.total ?? 0;
  const filtered = JSON.stringify(f) !== JSON.stringify(EMPTY_FILTER);
  return (
    <FormBox title="السجلات السابقة لرعاية الموهوبين (محفوظة كما هي)">
      <Button title={open ? "إخفاء السجلات السابقة" : "عرض السجلات السابقة"} variant="secondary" onPress={() => { setOpen(!open); setSel(null); }} />
      {open && sel ? <RecordDetail id={sel} onBack={() => setSel(null)} onChanged={list.reload} /> : null}
      {open && !sel ? (
        <>
          <Note>{EDU_TEXT[KIND].hint}</Note>
          <SSearch value={f.q} onChange={(q) => set({ q })} placeholder="بحث بالعنوان أو الاسم" label="بحث في السجلات" />
          <Pick label="التصنيف" value={f.category} options={EDU_CATEGORIES[KIND]} onChange={(category) => set({ category })} empty="كل التصنيفات" />
          <Pick label={EDU_AREAS[KIND].label} value={f.area} options={EDU_AREAS[KIND].options} onChange={(area) => set({ area })} empty="الكل" />
          <Pick label="الحالة" value={f.status} options={statusOptions(KIND)} onChange={(status) => set({ status })} empty="كل الحالات" />
          <Pick label="الأولوية" value={f.priority} options={EDU_PRIORITY} onChange={(priority) => set({ priority })} empty="كل الأولويات" />
          <Toggle label="المتأخرة" value={f.overdue} onChange={(overdue) => set({ overdue })} />
          {filtered ? <StaffActions><Button title="مسح التصفية" variant="ghost" onPress={() => { setF(EMPTY_FILTER); setPage(0); }} /></StaffActions> : null}
          <StaffList loading={list.loading} error={list.error} rows={list.data?.rows ?? []} emptyTitle={filtered ? "لا توجد سجلات مطابقة للتصفية" : "لا توجد سجلات ضمن صلاحيتك"} onRetry={list.reload} render={(r) => (
            <StaffRow key={r.id} icon={Award} tone={isOverdue(r, today) ? "amber" : TONE[r.status] ?? "muted"} title={r.title} onPress={() => setSel(r.id)} lines={[
              [r.person, EDU_CATEGORIES[KIND][r.category] ?? r.category].filter(Boolean).join(" · "),
              [statusOptions(KIND)[r.status] ?? r.status, EDU_PRIORITY[r.priority], r.goals.length ? `الإنجاز ${ltr(`${r.goals_done ?? 0}/${r.goals.length}`)}` : "", r.due_date ? `موعد المراجعة ${ltr(r.due_date)}` : "", isOverdue(r, today) ? "متأخر" : ""].filter(Boolean).join(" · "),
            ]} />
          )} />
          {total > 25 ? (
            <StaffActions>
              <Button title="السابق" variant="secondary" disabled={!page} onPress={() => setPage(page - 1)} />
              <AppText color="#0F5145" weight="bold" style={{ fontSize: 13 }}>{ltr(`${page + 1} / ${Math.ceil(total / 25)}`)}</AppText>
              <Button title="التالي" variant="secondary" disabled={(page + 1) * 25 >= total} onPress={() => setPage(page + 1)} />
            </StaffActions>
          ) : null}
        </>
      ) : null}
    </FormBox>
  );
};

export const RecordDetail: React.FC<{ id: string; onBack: () => void; onChanged: () => void }> = ({ id, onBack, onChanged }) => {
  const d = useLoad(() => rpc<EduRecord>("edu_detail", { _id: id }), [id]);
  const { busy, run, node } = useRunner();
  const [note, setNote] = useState("");
  const r = d.data;
  if (!r) return <StaffList loading={d.loading} error={d.error} rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} />;
  const fu = r.followups ?? [];
  const p = planProgress(r.goals, fu);
  const text = EDU_TEXT[r.kind];
  const follow = (goal: number | null, completed: boolean | null) => run(
    () => rpc("edu_follow", { _id: id, _rev: r.rev, _goal: goal, _completed: completed, _note: note.trim() || (goal === null ? "" : completed ? "تأكيد إنجاز الهدف" : "إعادة فتح متابعة الهدف") }),
    "", () => { setNote(""); onChanged(); d.reload(); });
  const facts: [string, string][] = ([["التصنيف", EDU_CATEGORIES[r.kind][r.category] ?? r.category], [EDU_AREAS[r.kind].label, EDU_AREAS[r.kind].options[r.area] ?? ""], ["الأولوية", EDU_PRIORITY[r.priority] ?? ""], ["التاريخ", fmtDay(r.record_date)], ["موعد المراجعة", r.due_date ? fmtDay(r.due_date) : ""], ["الحالة", statusOptions(r.kind)[r.status] ?? r.status], ["المقرر", r.course ?? ""], ["المستوى", EDU_LEVELS[r.level] ?? ""], ["التقدير", r.rating ? ltr(`${r.rating} / 5`) : ""]] as [string, string][]).filter(([, x]) => x);
  return (
    <View style={{ gap: 10 }}>
      <Button title="رجوع للسجلات" variant="ghost" onPress={onBack} />
      <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16, lineHeight: 24 }}>{r.title}</AppText>
      <Note>{`${EDU_LABELS[r.kind]} · ${r.person}`}</Note>
      {!r.can_edit ? <Note>عرض فقط: ليست لديك صلاحية متابعة هذا السجل.</Note> : null}
      <FormBox title="البيانات">{facts.map(([k, x]) => <Note key={k}>{`${k}: ${x}`}</Note>)}</FormBox>
      <FormBox title={text.description}><AppText style={{ fontSize: 14, lineHeight: 24 }}>{r.description}</AppText></FormBox>
      {r.actions ? <FormBox title={text.actions}><AppText style={{ fontSize: 14, lineHeight: 24 }}>{r.actions}</AppText></FormBox> : null}
      {r.goals.length ? (
        <FormBox title={text.goals}>
          <Note>{`المنجز: ${ltr(`${p.done} / ${p.total}`)}`}</Note>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: "#E3EEE9" }}><View style={{ height: 8, borderRadius: 4, backgroundColor: "#0F5145", width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} /></View>
          {r.goals.map((g, i) => {
            const on = goalDone(fu, i);
            return (
              <Pressable key={i} accessibilityRole="checkbox" accessibilityLabel={`إنجاز الهدف ${i + 1}`} accessibilityState={{ checked: on, disabled: !r.can_edit || busy }} disabled={!r.can_edit || busy} onPress={() => void follow(i, !on)}
                style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 48, paddingVertical: 6 }}>
                <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? "#0F5145" : "#9DB8AF", backgroundColor: on ? "#0F5145" : "#FFFFFF", alignItems: "center", justifyContent: "center", marginTop: 2, opacity: !r.can_edit ? 0.5 : 1 }}>
                  {on ? <AppText color="#FFFFFF" weight="bold" style={{ fontSize: 14, lineHeight: 18 }}>✓</AppText> : null}
                </View>
                <AppText style={{ flex: 1, fontSize: 14, lineHeight: 22 }}>{`${i + 1}. ${g}`}</AppText>
              </Pressable>
            );
          })}
        </FormBox>
      ) : null}
      <FormBox title="سجل المتابعة والإجراءات">
        {!fu.length ? <Note>لا توجد متابعة مسجلة بعد</Note> : fu.map((x) => (
          <View key={x.id} style={{ gap: 2, borderStartWidth: 2, borderStartColor: "#D6E3DD", paddingStart: 10 }}>
            <AppText style={{ fontSize: 14, lineHeight: 22 }}>{x.note}</AppText>
            <Sub>{`${x.actor_name} · ${fmtDateTime(x.created_at)}`}</Sub>
          </View>
        ))}
        {r.can_edit ? (
          <>
            <Fld label="المتابعة والإجراء" value={note} onChange={setNote} multi max={4000} placeholder="المتابعة والإجراء" />
            <StaffActions><Button title="إضافة متابعة" variant="secondary" disabled={busy || !note.trim()} onPress={() => void follow(null, null)} /></StaffActions>
          </>
        ) : null}
      </FormBox>
      {node}
    </View>
  );
};
