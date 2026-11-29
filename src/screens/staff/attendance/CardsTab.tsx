/** بطاقات الطلاب والمستلمون المفوضون. مصدر الويب: attendance/staff.tsx (CardsTab) + lessons.tsx. الصلاحيات: إصدار/إلغاء البطاقة وإدارة المستلمين لمن يشغّل البوابة (gate.operate أو attendance.approve)؛ الخادم يحكم. الطباعة غير متاحة في التطبيق. */
import React, { useState } from "react";
import { View } from "react-native";
import { IdCard } from "../../../lib/icons";
import { SChips, SSearch } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { addPickupPerson, fetchActiveCards, fetchActiveStudents, fetchPickupPersons, issueCard, revokeCard, sectionOf, setPickupPersonActive, type Row } from "../../../api/staff-attendance";
import { useLoad } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";
import { Sheet } from "../students/kit";
import { useExport } from "../../../components/staff/useExport";
import { useAuth } from "../../../hooks/useAuth";
import { CARD_HEADERS, cardRow, cardsHtml, printHtml } from "./exports";
import { Hint, ltr } from "./common";
import { DataState } from "../../../components/StudentKit";

export const CardsTab: React.FC<{ school: string; canManage: boolean }> = ({ school, canManage }) => {
  const students = useLoad(() => fetchActiveStudents(school), [school]);
  const cards = useLoad(() => fetchActiveCards(school), [school]);
  const [q, setQ] = useState(""); const [f, setF] = useState("all");
  const [persons, setPersons] = useState<Row | null>(null);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const ex = useExport(); const { active } = useAuth();
  const byStudent = new Map((cards.data ?? []).map((c) => [c["student_id"], c]));
  const s = q.trim();
  const rows = (students.data ?? []).filter((x) => (!s || String(x["full_name"]).includes(s)) && (f === "all" || (f === "has" ? byStudent.has(x["id"]) : !byStudent.has(x["id"]))));
  const reload = () => { cards.reload(); };
  const print = (list: Row[]) => {
    const html = cardsHtml(list.map((x) => ({ name: x["full_name"], section: sectionOf(x), id: String(x["id"]), token: byStudent.get(x["id"])?.["token"] ?? null })), active?.schoolName ?? "");
    if (!html) return void ask.info("لا توجد بطاقات صادرة للطباعة");
    void run(() => printHtml(html), "أُرسلت البطاقات للطباعة");
  };
  return (
    <View style={{ gap: 12 }}>
      {node}
      <Hint>لكل طالب بطاقة نشطة واحدة؛ تُلغى القديمة عند الإصدار البديل. يستخدم الرمز في مسح البوابة.</Hint>
      <SSearch value={q} onChange={setQ} placeholder="ابحث باسم الطالب" label="بحث في البطاقات" />
      <SChips label="البطاقة" value={f} onChange={setF} items={[{ key: "all", label: "الكل" }, { key: "has", label: "لديه بطاقة" }, { key: "no", label: "بلا بطاقة" }]} />
      {rows.length ? (
        <StaffActions>
          <StaffBtn title="تصدير القائمة (Excel / PDF / CSV)" variant="secondary" onPress={() => void ex.exportTable("بطاقات الطلاب", CARD_HEADERS, rows.map((x) => cardRow(x["full_name"], sectionOf(x), byStudent.get(x["id"]))), [active?.schoolName ?? ""])} />
          <StaffBtn title="طباعة بطاقات النتائج" variant="secondary" disabled={busy} onPress={() => print(rows)} />
        </StaffActions>
      ) : null}
      {ex.node}
      <StaffList loading={students.loading || cards.loading} error={students.error || cards.error} rows={rows.slice(0, 200)} emptyTitle="لا يوجد طلاب" onRetry={() => { students.reload(); cards.reload(); }} render={(x) => {
        const c = byStudent.get(x["id"]);
        return (
          <StaffRow key={x["id"]} icon={IdCard} tone={c ? "mint" : "muted"} title={x["full_name"]} lines={[sectionOf(x)]} chips={[{ label: c ? "لديه بطاقة" : "بلا بطاقة", tone: c ? "mint" : "muted" }]}>
            {(
              <StaffActions>
                {!canManage ? null : !c ? <StaffBtn title="إصدار بطاقة" disabled={busy} onPress={() => run(() => issueCard(x["id"], null), "أُصدرت البطاقة", reload)} /> : (
                  <>
                    <StaffBtn title="بطاقة بديلة" variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "سبب البطاقة البديلة", label: "السبب", required: true }); if (r) await run(() => issueCard(x["id"], r), "أُصدرت بطاقة بديلة", reload); }} />
                    <StaffBtn title="إلغاء" variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: "سبب إلغاء البطاقة", label: "السبب", required: true }); if (r) await run(() => revokeCard(c["id"], r), "أُلغيت البطاقة", reload); }} />
                  </>
                )}
                {c ? <StaffBtn title="طباعة" variant="secondary" disabled={busy} onPress={() => print([x])} /> : null}
                <StaffBtn title="المستلمون المفوضون" variant="secondary" onPress={() => setPersons(x)} />
              </StaffActions>
            )}
          </StaffRow>
        );
      }} />
      <Sheet visible={!!persons} title={`المستلمون المفوضون — ${persons?.["full_name"] ?? ""}`} onClose={() => setPersons(null)} tall>{persons ? <Persons student={persons["id"]} /> : null}</Sheet>
      {ask.node}
    </View>
  );
};

const Persons: React.FC<{ student: string }> = ({ student }) => {
  const q = useLoad(() => fetchPickupPersons(student), [student]);
  const [f, setF] = useState({ name: "", nid: "", rel: "", phone: "" });
  const { busy, run, node } = useRunner();
  if (q.loading) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  return (
    <>
      {node}
      {(q.data ?? []).length === 0 ? <Hint>لا يوجد مستلمون مفوضون.</Hint> : (q.data ?? []).map((p) => (
        <StaffRow key={p["id"]} icon={IdCard} tone={p["active"] ? "mint" : "muted"} title={p["full_name"]} lines={[p["relationship"], p["national_id"] ? ltr(p["national_id"]) : null, p["phone"] ? ltr(p["phone"]) : null]} chips={[{ label: p["active"] ? "مفعّل" : "موقوف", tone: p["active"] ? "mint" : "muted" }]}>
          <StaffActions><StaffBtn title={p["active"] ? "إيقاف" : "تفعيل"} variant="secondary" disabled={busy} onPress={() => run(() => setPickupPersonActive(p["id"], !p["active"]), p["active"] ? "أُوقف المستلم" : "فُعّل المستلم", q.reload)} /></StaffActions>
        </StaffRow>
      ))}
      <Hint>يُضاف المستلم هنا بعد التحقق من وثائقه. لا يضيف ولي الأمر مستلمًا جديدًا بكتابة اسمه داخل الطلب. ولي الأمر الموثق مخوّل بالاستلام تلقائيًا.</Hint>
      <AppText weight="bold" color={T.ink}>إضافة مستلم موثق</AppText>
      <TextField label="الاسم" value={f.name} onChangeText={set("name")} />
      <TextField label="رقم الهوية" ltr keyboardType="number-pad" value={f.nid} onChangeText={(v) => set("nid")(v.replace(/[^0-9]/g, ""))} />
      <TextField label="صلة القرابة" value={f.rel} onChangeText={set("rel")} />
      <TextField label="الجوال" ltr keyboardType="phone-pad" value={f.phone} onChangeText={set("phone")} />
      <StaffActions><StaffBtn title="إضافة" disabled={busy || !f.name.trim()} onPress={() => void run(() => addPickupPerson(student, { name: f.name.trim(), nid: f.nid.trim(), rel: f.rel.trim(), phone: f.phone.trim() }), "أُضيف المستلم", () => { setF({ name: "", nid: "", rel: "", phone: "" }); q.reload(); })} /></StaffActions>
    </>
  );
};
