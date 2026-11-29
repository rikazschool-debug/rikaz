/**
 * «فعاليات أبنائي»: الرحلات والفعاليات الموجهة، الرد على موافقة الرحلة، الدورات المتاحة والتقديم عليها، وطلباتي.
 * المصدر في الويب: routes/_authenticated/app/events.tsx (Family, FamilyEvent, ApplyForm).
 * الصلاحيات: evt_caps.family + الدور (ولي أمر يرد ويقدّم؛ الطالب يعرض فقط). الخادم يتحقق في evt_consent وevt_apply.
 */
import React, { useState } from "react";
import { View } from "react-native";
import { SBadge, SCard } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffActions, StaffBtn, useRunner } from "../../../components/staff/StaffKit";
import { evtApplyForm, evtApply, evtConsent, evtFamily, uploadApplyFile, type Answers, type Fam, type Field } from "../../../api/staff-events";
import { useLoad } from "../../../hooks/useLoad";
import { ITEM_STATUS, KIND, MODE, fmtDT, missingRequired, newClientKey, num, visibleFields } from "../../../lib/staffCaps.events";
import { FormFields, Group, PickField, Toggle, UploadField } from "./shared";
import { ItemFiles } from "./EventFiles";
import { AppPill } from "./EventApps";
import { T } from "../../../theme/teacher";

export const ApplyForm: React.FC<{ item: string; kids: Fam["children"]; conditions: string | null; onDone: () => void }> = ({ item, kids, conditions, onDone }) => {
  const form = useLoad(() => evtApplyForm(item), [item]);
  const [student, setStudent] = useState(kids.length === 1 ? kids[0]!.id : "");
  const [ans, setAns] = useState<Answers>({});
  const [key] = useState(newClientKey);
  const [ov, setOv] = useState<{ version: number; fields: Field[] } | null>(null);
  const [warn, setWarn] = useState<string | null>(null);
  const { busy, run, node } = useRunner();
  const cur = ov ?? form.data;
  if (!cur) return form.error ? <DataState error onRetry={form.reload} /> : <DataState loading />;
  const send = () => run(async () => {
    if (!student) throw new Error("اختر الطالب");
    const m = missingRequired(cur.fields, ans); if (m) throw new Error(`الحقل «${m}» مطلوب`);
    const r = await evtApply(item, student, cur.version, ans, key);
    if (r["ok"]) return r;
    if (r["error"] === "version") { setOv({ version: Number(r["version"]), fields: r["fields"] as Field[] }); setWarn("تحدّث النموذج أثناء التعبئة؛ أبقينا إجاباتك. راجعها ثم أرسل."); throw new Error("تحدّث النموذج أثناء التعبئة؛ أبقينا إجاباتك. راجعها ثم أرسل."); }
    throw new Error(r["error"] === "duplicate" ? "يوجد طلب سابق لهذا الطالب في الدورة" : "التسجيل غير متاح الآن");
  }, "تم استلام طلبك", onDone);
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <PickField label="الطالب" value={student} options={kids.map((k) => k.id)} placeholder="اختر…" fmt={(v) => { const k = kids.find((x) => x.id === v); return k ? `${k.name} — ${k.school}` : ""; }} onChange={setStudent} />
      {conditions ? <Notice tone="info">{conditions}</Notice> : null}
      {warn ? <Notice tone="warning">{warn}</Notice> : null}
      <FormFields fields={visibleFields(cur.fields, "internal")} cat="internal" value={ans} onChange={setAns} disabled={busy}
        fileSlot={(f) => <UploadField f={f} ids={Array.isArray(ans[f.id]) ? (ans[f.id] as string[]) : []} onIds={(ids) => setAns((a) => ({ ...a, [f.id]: ids }))} upload={(field, file) => uploadApplyFile(item, key, field, file)} disabled={busy} />} />
      {node}
      <StaffActions><StaffBtn title={busy ? "جارٍ الإرسال…" : "إرسال الطلب"} disabled={busy} onPress={() => void send()} /></StaffActions>
    </View>
  );
};

export const FamilyEvent: React.FC<{ e: Fam["events"][number]; guardian: boolean; onDone: () => void; startOpen?: boolean }> = ({ e, guardian, onDone, startOpen }) => {
  const [open, setOpen] = useState(!!startOpen);
  const [p, setP] = useState({ emergency_name: e.consent?.emergency_name ?? "", emergency_phone: e.consent?.emergency_phone ?? "", medical_ack: e.consent?.medical_ack ?? false, medical_note: e.consent?.medical_note ?? "" });
  const { busy, run, node } = useRunner();
  const late = !!e.consent_deadline && Date.now() > Date.parse(e.consent_deadline);
  const canAnswer = guardian && e.kind === "trip" && e.consent_required && e.status === "published" && !late;
  const [stL, stT] = ITEM_STATUS[e.status] ?? [e.status, "muted" as const];
  const answer = (d: string) => run(() => evtConsent(e.id, e.student_id, d, p), "سُجّل ردك", () => { setOpen(false); onDone(); });
  return (
    <SCard>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <AppText weight="extrabold" color={T.ink} style={{ flex: 1, fontSize: 15, lineHeight: 23 }}>{e.title}</AppText><SBadge label={stL} tone={stT} />
      </View>
      <AppText color={T.text2} style={{ fontSize: 12 }}>{`${KIND[e.kind]} · ${e.school} · للطالب: ${e.student}`}</AppText>
      {e.sessions.length ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{`${e.sessions.map((s) => fmtDT(s.starts_at)).join(" · ")}${e.location ? ` — ${e.location}` : ""}`}</AppText> : null}
      {e.description ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{e.description}</AppText> : null}
      <ItemFiles item={e.id} canEdit={false} />
      {e.conditions ? <Notice tone="info">{e.conditions}</Notice> : null}
      {e.status === "cancelled" ? <Notice tone="error">{`أُلغيت${e.cancel_reason ? `: ${e.cancel_reason}` : ""}`}</Notice> : null}
      {e.kind === "trip" && e.consent_required ? (
        <View style={{ gap: 8 }}>
          <AppText color={T.ink} style={{ fontSize: 13 }}>{`ردك: ${e.consent ? (e.consent.decision === "approved" ? "موافق" : "غير موافق") : "لم ترد بعد"}${e.consent_deadline ? ` · آخر موعد ${fmtDT(e.consent_deadline)}${late ? " (انتهى)" : ""}` : ""}`}</AppText>
          {!guardian ? <Notice tone="info">عرض فقط — الرد على الرحلات لولي الأمر.</Notice> : null}
          {canAnswer && !open ? <StaffActions><StaffBtn title={e.consent ? "تعديل الرد" : "الرد على الرحلة"} onPress={() => setOpen(true)} /></StaffActions> : null}
          {canAnswer && open ? (
            <Group title="الرد على الرحلة">
              {e.need_emergency ? (<>
                <TextField label="اسم للتواصل في الطوارئ" value={p.emergency_name} onChangeText={(v) => setP({ ...p, emergency_name: v })} />
                <TextField label="جوال الطوارئ" value={p.emergency_phone} ltr keyboardType="phone-pad" onChangeText={(v) => setP({ ...p, emergency_phone: v })} />
              </>) : null}
              {e.need_medical ? (<>
                <Toggle label="أقر بأن ابني لائق صحيًا للمشاركة، وأبلغت المدرسة بأي حالة صحية" value={p.medical_ack} onChange={(v) => setP({ ...p, medical_ack: v })} />
                <TextField label="ملاحظات صحية (اختياري)" value={p.medical_note} multiline onChangeText={(v) => setP({ ...p, medical_note: v })} />
              </>) : null}
              {node}
              <StaffActions><StaffBtn title="موافق" disabled={busy} onPress={() => void answer("approved")} /><StaffBtn title="غير موافق" variant="secondary" disabled={busy} onPress={() => void answer("declined")} /><StaffBtn title="إلغاء" variant="ghost" onPress={() => setOpen(false)} /></StaffActions>
            </Group>
          ) : null}
        </View>
      ) : null}
    </SCard>
  );
};

export const EventFamily: React.FC = () => {
  const q = useLoad(evtFamily, []);
  const [apply, setApply] = useState<string | null>(null);
  if (!q.data) return q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />;
  const f = q.data;
  return (
    <View style={{ gap: 14 }}>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>الرحلات والفعاليات</AppText>
      {!f.events.length ? <DataState empty emptyTitle="لا توجد رحلات أو فعاليات موجهة حاليًا" /> : f.events.map((e) => <FamilyEvent key={`${e.id}-${e.student_id}`} e={e} guardian={f.guardian} onDone={q.reload} />)}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>دورات متاحة للتسجيل</AppText>
      {!f.courses.length ? <DataState empty emptyTitle="لا توجد دورات مفتوحة للتسجيل" /> : f.courses.map((c) => (
        <SCard key={c.id}>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 15 }}>{c.title}</AppText>
          <AppText color={T.text2} style={{ fontSize: 12 }}>{`${c.school}${c.category ? ` · ${c.category}` : ""} · ${MODE[c.mode] ?? ""}${c.trainer ? ` · ${c.trainer}` : ""}`}</AppText>
          {c.description ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 21 }}>{c.description}</AppText> : null}
          <AppText color={T.text2} style={{ fontSize: 12 }}>{`${c.sessions[0] ? `يبدأ ${fmtDT(c.sessions[0].starts_at)}` : ""}${c.reg_closes ? ` · آخر موعد للتسجيل ${fmtDT(c.reg_closes)}` : ""}`}</AppText>
          {f.guardian && f.children.length ? <StaffActions><StaffBtn title={apply === c.id ? "إغلاق" : "تسجيل"} onPress={() => setApply(apply === c.id ? null : c.id)} /></StaffActions> : <Notice tone="info">عرض فقط — التسجيل لولي الأمر.</Notice>}
          {apply === c.id ? <ApplyForm item={c.id} kids={f.children} conditions={c.conditions} onDone={() => { setApply(null); q.reload(); }} /> : null}
        </SCard>
      ))}
      {f.apps.length ? (
        <>
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>طلبات التسجيل</AppText>
          {f.apps.map((a) => (
            <SCard key={a.id}>
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}><AppText weight="bold" color={T.ink} style={{ flex: 1, fontSize: 14 }}>{a.item}</AppText><AppPill s={a.status} /></View>
              <AppText color={T.text2} style={{ fontSize: 12 }}>{`${a.student} · ${num(a.ref)}`}</AppText>
              {a.message ? <AppText color={T.ink} style={{ fontSize: 12.5 }}>{a.message}</AppText> : null}
            </SCard>
          ))}
        </>
      ) : null}
    </View>
  );
};
