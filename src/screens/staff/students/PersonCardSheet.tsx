import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { addNote, editNote, fetchCard, fetchRelations, fetchStudy, KIND_ONE, removeNote, REL, setPersonTag, type Card, type PersonKind, type Row, type Tag } from "../../../api/staff-students";
import { useLoad } from "../../../hooks/useLoad";

import { formatAcademicYearAr } from "./format";
import { Flags, KV, Panel, Sheet, TagChip } from "./kit";
import { T } from "../../../theme/teacher";

const STATUS: Record<string, string> = { active: "نشط", inactive: "موقوف", ended: "منتهي الخدمة", suspended: "موقوف", graduated: "متخرج", transferred: "منقول" };
const EV_TITLE: Record<string, string> = { student_placement: "تسكين الطالب", account_setup_completed: "إكمال خطوة الدخول الأولى", account_staged: "تجهيز حساب الدخول", account_created: "إنشاء حساب الدخول", guardian_link: "ربط ولي أمر", student_transfer: "نقل الطالب" };
const when = (s: string) => new Date(s).toLocaleString("ar-SA-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" });

/** بطاقة الشخص (web: people/person-card.tsx). كل ما يظهر من pp_card ويطبّق الخادم نطاق المشاهد. ملخص الرسوم يتبع قسم المالية ولم يُبنَ هنا. */
export const PersonCardSheet: React.FC<{ kind: PersonKind; id: string | null; tags: Tag[]; onClose: () => void; onChanged: () => void }> = ({ kind, id, tags, onClose, onChanged }) => (
  <Sheet visible={!!id} title="بطاقة الشخص" onClose={onClose} tall>{id ? <Body kind={kind} id={id} tags={tags} onChanged={onChanged} /> : null}</Sheet>
);

const Body: React.FC<{ kind: PersonKind; id: string; tags: Tag[]; onChanged: () => void }> = ({ kind, id, tags, onChanged }) => {
  const q = useLoad(() => fetchCard(kind, id), [kind, id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  const c = q.data;
  const refresh = () => { q.reload(); onChanged(); };
  if (q.loading && !c) return <DataState loading />;
  if (q.error || !c) return <DataState error onRetry={q.reload} />;
  const free = tags.filter((t) => t.active && t.kinds.includes(kind) && !c.tags.some((x) => x.id === t.id));
  const setTag = (t: string, on: boolean) => run(() => setPersonTag(kind, id, t, on), on ? "أُسند الوسم" : "أُزيل الوسم", refresh);
  return (
    <>
      {node}
      <View>
        <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15, lineHeight: 23 }}>{c.display_name || c.full_name}</AppText>
        <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${c.full_name} · ${KIND_ONE[kind]}${c.status ? ` · ${STATUS[c.status] ?? c.status}` : ""}`}</AppText>
      </View>
      <Panel title="البيانات الأساسية">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <KV k="المدرسة" v={c.schools.map((s) => s.name).join("، ")} />
          {c.categories?.map((x, i) => <KV key={i} k={x.school} v={`${x.category ?? "بلا تصنيف"}${x.title ? ` — ${x.title}` : ""}`} />)}
          <KV k="حساب الدخول" v={!c.has_login ? "غير مرتبط" : c.account?.length ? c.account.map((a) => (a.active ? "نشط" : "موقوف")).join("، ") : "مرتبط"} />
        </View>
        {kind === "student" ? <Study id={id} /> : null}
        <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 17 }}>حالة الحساب مستقلة عن حالة السجل؛ إيقاف الدخول لا ينهي الخدمة ولا يسحب التسجيل.</AppText>
      </Panel>
      {kind === "guardian" || kind === "student" ? <Relations kind={kind} id={id} /> : null}
      <Panel title="الوسوم" hint="(داخلية لا تظهر لصاحب الحساب)">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {c.tags.length ? c.tags.map((t) => <TagChip key={t.id} tag={t} onRemove={c.caps.tags_assign ? async () => { if (await ask.confirm(`إزالة الوسم «${t.name}»؟`, undefined, "إزالة")) void setTag(t.id, false); } : undefined} />) : <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا وسوم</AppText>}
        </View>
        {c.caps.tags_assign && free.length > 0 ? <StaffActions><StaffBtn title="+ إسناد وسم" variant="secondary" disabled={busy} onPress={() => choose("إسناد وسم", free.map((t) => t.id), (v) => void setTag(v, true), (v) => free.find((t) => t.id === v)?.name ?? v)} /></StaffActions> : null}
        {c.caps.tags_assign && free.length === 0 && c.tags.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>لا توجد وسوم مخصّصة لهذا النوع بعد. يضيفها من لديه صلاحية إدارة الوسوم من قسم «الوسوم».</AppText> : null}
      </Panel>
      {c.caps.notes_view ? <Notes c={c} kind={kind} id={id} onChange={refresh} ask={ask} /> : null}
      <Panel title="سجل الأحداث">
        {c.events.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا أحداث متاحة لك.</AppText> : c.events.map((e, i) => (
          <View key={i}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{EV_TITLE[e.title] ?? e.title}</AppText>
            <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 17 }}>{`${when(e.at)} · ${e.by}${e.status ? ` · ${e.status}` : ""}`}</AppText>
          </View>
        ))}
      </Panel>
      {ask.node}{chooseNode}
    </>
  );
};

const Study: React.FC<{ id: string }> = ({ id }) => {
  const q = useLoad(() => fetchStudy(id), [id]);
  if (q.loading) return null;
  const e = q.data; const sec = e?.["sections"]; const gr = sec?.grades;
  const items: [string, string][] = e ? [["العام الدراسي", e["academic_years"]?.name ? formatAcademicYearAr(String(e["academic_years"].name)) : "—"], ["المرحلة", gr?.stages?.name ?? "—"], ["الصف", gr?.name ?? "—"], ["الفصل (الشعبة)", sec?.name ?? "—"]] : [["التسكين", "غير مسكّن"]];
  if (e && e["status"] !== "active") items.push(["حالة التسكين", "منتهٍ"]);
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{items.map(([k, v]) => <KV key={k} k={k} v={v} />)}</View>;
};

const Notes: React.FC<{ c: Card; kind: PersonKind; id: string; onChange: () => void; ask: ReturnType<typeof useStaffAsk> }> = ({ c, kind, id, onChange, ask }) => {
  const [body, setBody] = useState("");
  const [school, setSchool] = useState(c.caps.note_schools[0]?.id ?? "");
  const [choose, chooseNode] = useChoose();
  const { busy, run, node } = useRunner();
  const sName = c.caps.note_schools.find((s) => s.id === school)?.name;
  return (
    <Panel title="ملاحظات داخلية" hint="(للإدارة فقط)">
      {node}
      {c.caps.notes_add ? (
        <View style={{ gap: 8 }}>
          <TextField label="نص الملاحظة" value={body} onChangeText={setBody} multiline maxLength={2000} placeholder="اكتب ملاحظة داخلية…" />
          <StaffActions>
            {c.caps.note_schools.length > 1 ? <StaffBtn title={`المدرسة: ${sName ?? "اختر"}`} variant="secondary" onPress={() => choose("مدرسة الملاحظة", c.caps.note_schools.map((s) => s.id), setSchool, (v) => c.caps.note_schools.find((s) => s.id === v)?.name ?? v, school)} /> : null}
            <StaffBtn title="إضافة" disabled={busy || !body.trim()} onPress={() => run(() => addNote(kind, id, school || null, body), "أُضيفت الملاحظة", () => { setBody(""); onChange(); })} />
          </StaffActions>
        </View>
      ) : null}
      {(c.notes ?? []).length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا ملاحظات.</AppText> : c.notes!.map((n) => (
        <View key={n.id} style={{ backgroundColor: "#FFFFFF", borderRadius: 14, padding: 10, gap: 4 }}>
          <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{n.body}</AppText>
          <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 17 }}>{`${n.by} · ${when(n.at)}${n.school ? ` · ${n.school}` : ""}${n.edited ? " · معدّلة" : ""}`}</AppText>
          {n.can_edit ? (
            <StaffActions>
              <StaffBtn title="تعديل" variant="secondary" disabled={busy} onPress={async () => { const v = await ask.askText({ title: "تعديل الملاحظة", message: "يُحفظ النص السابق في السجل.", label: "نص الملاحظة", confirm: "حفظ" }); if (v) await run(() => editNote(n.id, v), "حُفظ التعديل", onChange); }} />
              <StaffBtn title="إزالة" variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "إزالة الملاحظة", label: "سبب إزالة الملاحظة", confirm: "إزالة" }); if (r) await run(() => removeNote(n.id, r), "أُزيلت الملاحظة", onChange); }} />
            </StaffActions>
          ) : null}
        </View>
      ))}
      {chooseNode}
    </Panel>
  );
};

const Relations: React.FC<{ kind: "guardian" | "student"; id: string }> = ({ kind, id }) => {
  const g = kind === "guardian";
  const q = useLoad(() => fetchRelations(kind, id), [kind, id]);
  return (
    <Panel title={`${g ? "الأبناء المرتبطون" : "أولياء الأمور المرتبطون"}${q.data ? ` (${q.data.length})` : ""}`}>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : !q.data?.length ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>{g ? "لا يوجد أبناء مرتبطون." : "لا يوجد ولي أمر مرتبط."}</AppText> : q.data.map((l: Row) => {
        const flags = [{ label: REL[l["relationship"]] ?? l["relationship"] ?? "—" }, ...(l["verified"] ? [{ label: "موثّق", tone: "mint" as const }] : []), ...(l["can_follow"] ? [{ label: "متابعة", tone: "mint" as const }] : []), ...(l["can_pickup"] ? [{ label: "استلام", tone: "blue" as const }] : [])];
        if (g) {
          const s = l["students"] ?? {}; const e = (s.enrollments as Row[] | undefined)?.find((x) => x["status"] === "active"); const sec = e?.["sections"];
          return (
            <View key={l["id"]} style={{ backgroundColor: "#FFFFFF", borderRadius: 14, padding: 10, gap: 8 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{s.full_name}</AppText>
              <Flags items={flags} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <KV k="المرحلة" v={sec?.grades?.stages?.name} /><KV k="الصف" v={sec?.grades?.name} /><KV k="الشعبة" v={sec?.name ?? (e ? "" : "غير مسكّن")} /><KV k="الحالة" v={STATUS[s.status] ?? s.status} />
                <KV k="الهوية" v={s.national_id} isLtr /><KV k={"رقم C\u2011Smart"} v={s.csmart_no} isLtr />
              </View>
            </View>
          );
        }
        const p = l["guardians"] ?? {};
        return (
          <View key={l["id"]} style={{ backgroundColor: "#FFFFFF", borderRadius: 14, padding: 10, gap: 8 }}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{p.full_name}</AppText>
            <Flags items={flags} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <KV k="الهوية" v={p.national_id} isLtr /><KV k="الجوال" v={p.phone} isLtr /><KV k="البريد" v={p.email} isLtr /><KV k="الحساب" v={p.user_id ? "له حساب" : "بلا حساب"} />
            </View>
          </View>
        );
      })}
    </Panel>
  );
};
