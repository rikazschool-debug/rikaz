import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Car, Check, Clock, DoorOpen } from "lucide-react-native";
import { SSection, SSubPage } from "../../components/student/SKit";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel, Pill, SegmentTabs, SubScreen } from "../../components/StudentKit";
import {
  CANCELLABLE, cancelPickup, fetchAuthorizedPickups, fetchMyPickupRequests, fetchPickupChildren, fetchSelfStudent, fetchTimeline,
  PICKUP_KIND, PICKUP_STATUS, plannedAt, recipientError, submitPickup, type Recipient,
} from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { daysAgo, riyadhToday, schoolTime } from "../../lib/studentData";
import { COLORS, SPACING } from "../../theme/tokens";

/** سجل آخر 30 يومًا: الحضور، الخروج والعودة، طلبات الاستلام. */
export const Timeline: React.FC<{ studentId: string | null }> = ({ studentId }) => {
  const q = useLoad(() => (studentId ? fetchTimeline(studentId, daysAgo(30)) : Promise.resolve([])), [studentId]);
  return (
    <DataState loading={q.loading} error={q.error} missing={!q.loading && !studentId} empty={!q.data?.length} emptyTitle="لا توجد حركات خلال 30 يومًا" onRetry={q.reload}>
      <View style={styles.tl}>
        {(q.data ?? []).map((t, i, all) => {
          const k = t.kind === "pickup" ? { I: Clock, bg: "#FDEBD3", fg: "#C46A0A" } : t.kind === "gate" ? { I: DoorOpen, bg: "#E3ECFF", fg: "#2F5BD3" } : { I: Check, bg: "#DDF3E8", fg: "#17855E" };
          return (
            <View key={`${t.at}-${i}`} style={styles.tlRow}>
              <View style={styles.tlRail}>
                <View style={[styles.tlChip, { backgroundColor: k.bg }]}><k.I size={22} color={k.fg} /></View>
                {i < all.length - 1 ? <View style={styles.tlLine} /> : null}
              </View>
              <View style={styles.flex}>
                <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16, lineHeight: 24 }}>{t.label}</AppText>
                <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 20 }}>{`${schoolTime(t.at)}${t.note ? ` · ${t.note}` : ""}`}</AppText>
              </View>
            </View>
          );
        })}
      </View>
    </DataState>
  );
};

/** الطالب: عرض فقط (لا يقدّم طلبات)، كما في المنصة. */
export const StudentPickup: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const me = useLoad(fetchSelfStudent, []);
  return (
    <SSubPage title="الاستلام والانصراف" subtitle="سجل آخر 30 يومًا" onBack={onBack}>
      <AppText color="#6B7F79" style={{ fontSize: 13.5, lineHeight: 22 }}>طلبات الاستلام والاستئذان يقدّمها ولي الأمر، وتظهر هنا مع حضورك وحركات خروجك.</AppText>
      <SSection title="مسار الأيام" />
      {me.loading ? <DataState loading /> : <Timeline studentId={me.data} />}
    </SSubPage>
  );
};

const EMPTY: Recipient = { mode: "self", person: "", delegate: { name: "", relationship: "", phone: "", id_last4: "", ack: false } };
const WHO: [string, string][] = [["self", "ولي الأمر"], ["driver", "السائق"], ["relative", "قريب"]];

/** ولي الأمر: طلب استلام جديد ثم حالة آخر طلب، كما في التصميم. */
export const GuardianPickup: React.FC<{ onBack: () => void; initialChild?: string }> = ({ onBack, initialChild }) => {
  const { active } = useAuth();
  const kids = useLoad(() => fetchPickupChildren(active?.schoolId ?? ""), [active?.schoolId]);
  const [child, setChild] = useState(initialChild ?? "");
  useEffect(() => { if (kids.data?.length && !kids.data.some((k) => k.student_id === child)) setChild(kids.data[0]!.student_id); }, [kids.data, child]);
  const mine = useLoad(fetchMyPickupRequests, []);
  const [who, setWho] = useState("self");
  const [r, setR] = useState<Recipient>(EMPTY);
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const kid = kids.data?.find((k) => k.student_id === child);
  const d = r.delegate;
  const setD = (p: Partial<Recipient["delegate"]>) => setR({ ...r, delegate: { ...d, ...p } });
  const pick = (k: string) => { setWho(k); setR(k === "self" ? EMPTY : { ...r, mode: "one_time", delegate: { ...d, relationship: k === "driver" ? "سائق" : d.relationship === "سائق" ? "" : d.relationship } }); };
  const last = (mine.data ?? []).find((x) => !child || x.student_id === child);
  const submit = async () => {
    setMsg(null);
    const bad = recipientError(r) ?? (time && !plannedAt(time, riyadhToday()) ? "اكتب الوقت بصيغة 13:30" : null);
    if (bad) return setMsg({ tone: "error", text: bad });
    setBusy(true);
    try {
      await submitPickup({ student: child, kind: "quick", reason: null, planned: time ? plannedAt(time, riyadhToday()) : null, recipient: r });
      setMsg({ tone: "success", text: "أُرسل طلب الاستلام" });
      setWho("self"); setR(EMPTY); setTime(""); mine.reload();
    } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  const cancel = async (id: string) => {
    try { await cancelPickup(id, null); mine.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); }
  };
  const ok = (st: string) => !["submitted", "under_review"].includes(st);
  const steps = last ? [
    { t: "تم إرسال الطلب", sub: "إلى إدارة المدرسة", at: last.created_at, done: true },
    { t: "اعتمدت الإدارة الطلب", sub: PICKUP_STATUS[last.status] ?? last.status, at: null, done: ok(last.status) && !["rejected", "cancelled"].includes(last.status) },
    { t: "تم التسليم لولي الأمر", sub: last.pickup_name ? `المستلم: ${last.pickup_name}` : "سيصلك إشعار فور التسليم", at: last.handed_at, done: !!last.handed_at },
  ] : [];
  return (
    <SSubPage title="الاستلام" subtitle="طلب استلام وتتبع الحالة" onBack={onBack}>
      <DataState loading={kids.loading} error={kids.error} empty={!kids.data?.length} emptyTitle="لا يوجد أبناء موثّقون في حسابك بهذه المدرسة" onRetry={kids.reload}>
        <SSection title="طلب استلام جديد" />
        <View style={styles.reqCard}>
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>الابن</AppText>
          <View style={styles.row}>{(kids.data ?? []).map((k) => (
            <Pressable key={k.student_id} accessibilityRole="button" accessibilityState={{ selected: child === k.student_id }} onPress={() => { setChild(k.student_id); setWho("self"); setR(EMPTY); }} style={[styles.kid, child === k.student_id && styles.kidOn]}>
              <View style={[styles.kidAv, child === k.student_id && { backgroundColor: "rgba(255,255,255,0.22)" }]}><AppText weight="extrabold" color={child === k.student_id ? "#FFFFFF" : "#0F5145"}>{k.name.slice(0, 1)}</AppText></View>
              <AppText weight="extrabold" color={child === k.student_id ? "#FFFFFF" : "#0F2A25"} style={{ fontSize: 14 }}>{k.name.split(" ")[0]}</AppText>
            </Pressable>
          ))}</View>
          {kid && !kid.can_pickup ? <Notice tone="error">حسابك غير مخوّل باستلام هذا الابن. تواصل مع المدرسة.</Notice> : null}
          <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>من سيستلم؟</AppText>
          <View style={styles.row}>{WHO.map(([k, l]) => (
            <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: who === k }} onPress={() => pick(k)} style={[styles.who, who === k && styles.whoOn]}>
              <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 14 }}>{l}</AppText>
            </Pressable>
          ))}</View>
          {who !== "self" ? (
            <>
              <TextField label="الاسم الكامل للمستلم" value={d.name} onChangeText={(name) => setD({ name })} />
              {who === "relative" ? <TextField label="صلة القرابة" value={d.relationship} onChangeText={(relationship) => setD({ relationship })} /> : null}
              <TextField label="رقم الجوال" value={d.phone} onChangeText={(phone) => setD({ phone })} keyboardType="phone-pad" ltr />
              <TextField label="آخر 4 أرقام من الهوية" value={d.id_last4} onChangeText={(id_last4) => setD({ id_last4: id_last4.replace(/\D/g, "").slice(0, 4) })} keyboardType="number-pad" ltr />
              <Pressable onPress={() => setD({ ack: !d.ack })} accessibilityRole="checkbox" accessibilityState={{ checked: d.ack }} style={styles.radioRow}>
                <View style={[styles.box, d.ack && styles.radioOn]} />
                <AppText variant="caption" style={styles.flex}>{`أُقرّ بتفويض هذا الشخص باستلام ${kid?.name ?? "ابني"} لهذا الطلب فقط.`}</AppText>
              </Pressable>
            </>
          ) : null}
          <TextField label="وقت الاستلام" value={time} onChangeText={setTime} placeholder="13:30" keyboardType="numbers-and-punctuation" ltr />
        </View>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        {last ? (
          <>
            <SSection title="حالة طلب اليوم" />
            <View style={styles.reqCard}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16, lineHeight: 24 }}>{`استلام ${last.students?.full_name ?? ""}`}</AppText>
                  <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>{schoolTime(last.created_at)}</AppText>
                </View>
                <Pill label={PICKUP_STATUS[last.status] ?? last.status} tone={["rejected", "cancelled"].includes(last.status) ? "muted" : last.status === "handed_over" ? "success" : "primary"} />
              </View>
              {steps.map((st, i) => (
                <View key={i} style={styles.tlRow}>
                  <View style={styles.tlRail}>
                    <View style={[styles.step, st.done && styles.stepOn]}>{st.done ? <Check size={16} color="#FFFFFF" /> : null}</View>
                    {i < steps.length - 1 ? <View style={styles.tlLine} /> : null}
                  </View>
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color={st.done ? "#0F2A25" : "#9AAAA5"} style={{ fontSize: 15, lineHeight: 22 }}>{st.t}</AppText>
                    <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>{st.sub}</AppText>
                  </View>
                  {st.at ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>{schoolTime(st.at)}</AppText> : null}
                </View>
              ))}
              {CANCELLABLE.includes(last.status) ? <Button title="إلغاء الطلب" variant="destructive" onPress={() => void cancel(last.id)} /> : null}
            </View>
          </>
        ) : null}
        <Button title="إرسال طلب الاستلام" icon={Car} onPress={() => void submit()} loading={busy} disabled={!kid?.can_pickup} />
      </DataState>
    </SSubPage>
  );
};

const styles = StyleSheet.create({
  reqCard: { backgroundColor: "#FFFFFF", borderRadius: 28, padding: SPACING.lg, gap: SPACING.md },
  kid: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, borderRadius: 24, backgroundColor: "#F3F9F6", paddingHorizontal: 12 },
  kidOn: { backgroundColor: "#0F5145" },
  kidAv: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#E1F1EA", alignItems: "center", justifyContent: "center" },
  who: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: "transparent", backgroundColor: "#F3F9F6", alignItems: "center", justifyContent: "center" },
  whoOn: { borderColor: "#0F5145", backgroundColor: "#FFFFFF" },
  step: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "#D8E6E0", alignItems: "center", justifyContent: "center" },
  stepOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
  tl: { backgroundColor: "#FFFFFF", borderRadius: 28, padding: 16, gap: 4, shadowColor: "#0F5145", shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  tlRow: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  tlRail: { alignItems: "center", width: 48 },
  tlChip: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  tlLine: { width: 3, height: 14, borderRadius: 2, backgroundColor: "#D8E6E0", marginVertical: 4 },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  list: { gap: SPACING.md },
  form: { paddingVertical: SPACING.lg, gap: SPACING.sm, borderRadius: 28 },
  item: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md },
  border: { borderTopWidth: 1, borderTopColor: COLORS.border },
  mark: { width: 10, height: 10, borderRadius: 5 },
  radioRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 44 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.border },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: COLORS.border },
  radioOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
});
