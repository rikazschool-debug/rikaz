/** تفاصيل طلب القبول: بيانات، إجراءات حسب caps الطلب، تسجيل تواصل، ربط بسجل طالب، خط زمني. مصدر الويب: AppDetail في components/admissions/page.tsx. */
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Clock, FileText, UserCheck } from "../../../lib/icons";
import { SSection } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { adAct, adGet, adLinkCandidates, formatAcademicYear, type Row } from "../../../api/staff-admissions";
import { useLoad } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";
import { ACTION, CHANNEL, OUTCOME, STATUS } from "./adLabels";
import { day, fmt, FormSheet, KV, ltr, PickField } from "./kit";

const tone = (s: string): StaffTone => (s === "accepted" ? "mint" : s === "rejected" || s === "withdrawn" || s === "closed" ? "muted" : s === "new" ? "blue" : s === "incomplete" ? "amber" : "violet");

export const AdmissionsDetail: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const q = useLoad(() => adGet(id), [id]);
  const [data, setData] = useState<Row | null>(null);
  useEffect(() => { if (q.data) setData(q.data); }, [q.data]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [contact, setContact] = useState<Record<string, string>>({ channel: "call", outcome: "reached" });
  const [linkQ, setLinkQ] = useState("");
  const [cands, setCands] = useState<Row[]>([]);
  const [editing, setEditing] = useState(false);
  const [grade, setGrade] = useState("");
  const [year, setYear] = useState("");
  const a = (data?.["app"] ?? null) as Row | null;
  const c = (data?.["caps"] ?? {}) as Record<string, boolean>;
  useEffect(() => {
    if (linkQ.trim().length < 2 || !c["link"]) { setCands([]); return; }
    let alive = true;
    const t = setTimeout(() => { adLinkCandidates(id, linkQ).then((r) => alive && setCands(r ?? [])).catch(() => alive && setCands([])); }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [linkQ, id, c["link"]]);
  if ((q.loading && !data) || (!data && !q.error)) return <DataState loading />;
  if (q.error || !a) return <DataState error onRetry={q.reload} />;
  const ev = (data!["events"] as Row[]) ?? [];
  const closed = ["accepted", "rejected", "withdrawn", "closed"].includes(a["status"]);
  const act = (action: string, p: Row = {}, ok = "تم الحفظ") => run(async () => {
    try { setData(await adAct(id, a["rev"], action, p)); } catch (e) { q.reload(); throw e; }
  }, ok);
  const withReason = async (action: string, title: string, p: Row = {}) => { const r = await ask.askText({ title, label: title, required: true }); if (r) await act(action, { ...p, reason: r }); };
  const opts = (rows: Row[] | undefined) => (rows ?? []).map((u) => ({ value: String(u["id"]), label: String(u["name"]) }));
  return (
    <>
      {node}
      <StaffActions><Button title="→ الطلبات" variant="ghost" onPress={onBack} /></StaffActions>
      <StaffRow icon={FileText} tone={tone(a["status"])} title={a["student_name"]} chips={[{ label: STATUS[a["status"]] ?? a["status"], tone: tone(a["status"]) }]}
        lines={[`رقم الطلب: ${ltr(a["ref"])}`, a["missing"] ? `الناقص: ${a["missing"]}` : null]} />
      <SSection title="بيانات الطلب" />
      <View style={{ backgroundColor: "#FFFFFF", borderRadius: 20, padding: 14, gap: 2 }}>
        <KV k="الطالب" v={a["student_name"]} /><KV k="ولي الأمر" v={a["guardian_name"] ?? "—"} /><KV k="الجوال" v={ltr(a["guardian_phone"])} /><KV k="البريد" v={a["email"] ?? "—"} />
        <KV k="الفرع" v={a["school_name"] ?? `بانتظار تحديد الفرع (${a["raw_school"] ?? "—"})`} /><KV k="المرحلة" v={a["stage"] ?? "غير محدد"} /><KV k="الصف" v={a["grade"] ?? "غير محدد"} />
        <KV k="العام الدراسي" v={a["year_label"] ? formatAcademicYear(a["year_label"]) : "غير محدد"} /><KV k="المصدر" v={a["source"] === "manual" ? "إضافة يدوية" : "نموذج الموقع"} />
        <KV k="تاريخ التقديم" v={fmt(a["submitted_at"])} /><KV k="تاريخ الاستقبال" v={fmt(a["received_at"])} /><KV k="المسؤول" v={a["assignee_name"] ?? "غير مسند"} />
        <KV k="موعد المتابعة" v={ltr(day(a["next_follow"]))} /><KV k="الربط بسجل طالب" v={a["student_label"] ?? "غير مرتبط"} />
      </View>
      {a["notes"] ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{`ملاحظات الطلب: ${a["notes"]}`}</AppText> : null}
      {a["decision_note"] ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{`ملاحظة القرار: ${a["decision_note"]}`}</AppText> : null}

      {Object.entries(c).some(([k, v]) => k !== "view" && v) ? <SSection title="الإجراءات" /> : <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>عرض فقط</AppText>}
      <StaffActions>
        {a["status"] === "new" && c["contact"] ? <Button title="استلام الطلب" disabled={busy} onPress={() => act("receive")} /> : null}
        {!a["assignee"] && c["contact"] && a["school_id"] ? <Button title="إسناده لي" variant="secondary" disabled={busy} onPress={() => act("claim")} /> : null}
        {c["decide"] && !closed ? <>
          <Button title="قبول" disabled={busy} onPress={async () => { const n = await ask.askText({ title: "ملاحظة القرار (اختياري)", label: "ملاحظة القرار", required: false, confirm: "قبول الطلب" }); if (n !== null) await act("decide", { decision: "accepted", note: n }); }} />
          <Button title="عدم قبول" variant="secondary" disabled={busy} onPress={() => withReason("decide", "سبب عدم القبول", { decision: "rejected" })} />
        </> : null}
        {closed && (c["edit"] || c["decide"]) ? <Button title="إعادة فتح" variant="secondary" disabled={busy} onPress={() => withReason("reopen", "سبب إعادة الفتح")} /> : null}
        {c["edit"] ? <Button title="استكمال الصف والعام" variant="ghost" disabled={busy} onPress={() => { setGrade(a["grade"] ?? ""); setYear(a["year_label"] ?? ""); setEditing(true); }} /> : null}
      </StaffActions>
      {c["edit"] && !closed ? (
        <PickField label="تحديث الحالة" value="" placeholder="تحديث الحالة…" options={["following", "incomplete", "evaluating", "waitlist", "withdrawn", "closed"].map((s) => ({ value: s, label: STATUS[s]! }))}
          onChange={async (s) => {
            if (s === "incomplete") { const m = await ask.askText({ title: "ما البيانات أو المستندات الناقصة؟", label: "الناقص", required: true }); if (m) await act("status", { status: s, missing: m }); }
            else if (s === "withdrawn" || s === "closed") await withReason("status", "سبب " + STATUS[s], { status: s });
            else await act("status", { status: s });
          }} />
      ) : null}
      {c["assign"] ? <PickField label="إسناد" value="" placeholder="إسناد إلى…" options={[...opts(data!["assignees"] as Row[]), { value: "-", label: "إلغاء الإسناد" }]} onChange={(v) => act("assign", { user: v === "-" ? null : v })} /> : null}
      {c["transfer"] ? <PickField label="تحويل" value="" placeholder="تحويل إلى فرع…" options={opts(data!["branches"] as Row[])} onChange={(v) => withReason("transfer", "سبب التحويل", { school: v })} /> : null}
      {c["set_branch"] ? <PickField label="تحديد الفرع" value="" placeholder="تحديد الفرع…" options={opts(data!["branches"] as Row[])} onChange={(v) => act("set_branch", { school: v })} /> : null}

      {c["contact"] ? (
        <>
          <SSection title="تسجيل تواصل أو متابعة" />
          <PickField label="الوسيلة" value={contact["channel"] ?? "call"} onChange={(v) => setContact({ ...contact, channel: v })} options={Object.entries(CHANNEL).map(([k, v]) => ({ value: k, label: v }))} />
          <PickField label="النتيجة" value={contact["outcome"] ?? "reached"} onChange={(v) => setContact({ ...contact, outcome: v })} options={Object.entries(OUTCOME).map(([k, v]) => ({ value: k, label: v }))} />
          <DateField label="موعد المتابعة التالية" value={contact["next_follow"] ?? ""} onChange={(v) => setContact({ ...contact, next_follow: v })} />
          <TextField label="ملاحظة" value={contact["note"] ?? ""} onChangeText={(v) => setContact({ ...contact, note: v })} />
          <StaffActions>
            <Button title="تسجيل التواصل" disabled={busy} onPress={async () => { const p = Object.fromEntries(Object.entries(contact).filter(([, v]) => v !== "")); await act("contact", p); setContact({ channel: "call", outcome: "reached" }); }} />
            <Button title="ملاحظة داخلية" variant="secondary" disabled={busy} onPress={async () => { const n = await ask.askText({ title: "ملاحظة داخلية (لا تظهر لأي جهة خارجية)", label: "الملاحظة", required: true }); if (n) await act("note", { note: n }); }} />
          </StaffActions>
        </>
      ) : null}

      {c["link"] ? (
        <>
          <SSection title="الربط بسجل طالب حالي" />
          <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>بعد إضافة الطالب يدويًا من «الطلاب»، اربطه هنا بعد مراجعة البيانات. الربط لا يغير القرار ولا بيانات الطالب أو حساباته، ولا يتم تلقائيًا.</AppText>
          <TextField label="ابحث باسم الطالب في الفرع" value={linkQ} onChangeText={setLinkQ} />
          {a["student_id"] ? <StaffActions><Button title="فك الربط" variant="secondary" disabled={busy} onPress={() => withReason("unlink", "سبب فك الربط")} /></StaffActions> : null}
          {cands.map((s) => (
            <StaffRow key={s["id"]} icon={UserCheck} tone="blue" title={s["name"]} lines={[s["national_id"] ? ltr(s["national_id"]) : null]}>
              <StaffActions><Button title="ربط" disabled={busy} onPress={() => (a["student_id"] ? withReason("link", "سبب تصحيح الربط", { student: s["id"] }) : act("link", { student: s["id"] }))} /></StaffActions>
            </StaffRow>
          ))}
        </>
      ) : null}

      <SSection title={`الخط الزمني (${ltr(ev.length)})`} />
      {ev.map((e) => (
        <StaffRow key={e["id"]} icon={Clock} tone="muted" title={ACTION[e["action"]] ?? e["action"]}
          chips={[...(e["channel"] ? [{ label: `${CHANNEL[e["channel"]] ?? e["channel"]} · ${OUTCOME[e["outcome"]] ?? e["outcome"] ?? ""}` }] : []), ...(e["after"]?.["status"] ? [{ label: `← ${STATUS[e["after"]["status"]] ?? e["after"]["status"]}` }] : [])]}
          lines={[
            e["after"]?.["assignee"] !== undefined ? `← ${e["after"]["assignee"] ?? "غير مسند"}` : null, e["after"]?.["school"] ? `← ${e["after"]["school"]}` : null, e["after"]?.["student"] ? `← ${e["after"]["student"]}` : null,
            e["after"]?.["next_follow"] ? `متابعة ${ltr(e["after"]["next_follow"])}` : null, e["body"],
            e["action"] === "edit" && e["before"] ? `قبل: ${Object.entries(e["before"] as Row).filter(([k, v]) => v !== (e["after"] as Row)?.[k]).map(([k, v]) => `${k}=${v ?? "—"}`).join("، ") || "—"}` : null,
            `${e["actor"] ?? "النظام"} · ${fmt(e["at"])}`]} />
      ))}
      <FormSheet visible={editing} title="استكمال الصف والعام" onClose={() => setEditing(false)}>
        <TextField label="الصف (يُترك فارغًا إن لم يُحدد)" value={grade} onChangeText={setGrade} />
        <TextField label="العام الدراسي" value={year} onChangeText={setYear} />
        <StaffActions><Button title="حفظ" disabled={busy} onPress={async () => { await act("edit", { grade, year_label: year }); setEditing(false); }} /><Button title="إلغاء" variant="secondary" onPress={() => setEditing(false)} /></StaffActions>
      </FormSheet>
      {ask.node}
    </>
  );
};
