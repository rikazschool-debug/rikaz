import React, { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel, Pill, SubScreen } from "../../components/StudentKit";
import {
  ackCircular, createFamilyRequest, createVisit, fetchCirculars, fetchFamilyRequests, fetchSlots, fetchVisits, needsAck, openCircular,
  REQ_KIND, REQ_STATUS, VISIT_REASON, VISIT_SOURCE, VISIT_STATUS, visitAction, visitActions, type Circular, type Visit,
} from "../../api/family";
import { fetchOverview, type FamilyChild } from "../../api/student";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { daysAgo, riyadhToday, schoolDate, schoolTime } from "../../lib/studentData";
import { CalendarCheck, CalendarDays, Check, ChevronRight, DoorOpen, FileText, Info, Megaphone, Plus, School, Users } from "lucide-react-native";
import { SBadge, SChips, SSection, SWell } from "../../components/student/SKit";
import { COLORS, SPACING } from "../../theme/tokens";

const dmFmt = (() => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", day: "numeric", month: "long" }); } catch { return null; } })();
const dayMonth = (v: string) => { const d = new Date(v); return dmFmt && !Number.isNaN(d.getTime()) ? dmFmt.format(d) : schoolDate(v); };
/* ---------- التعاميم ---------- */
const isUnreadCirc = (c: Circular, me: string | null) => !!c.circular_recipients?.find((x) => x.user_id === me && !x.opened_at);
export const Circulars: React.FC<{ onOpen?: (c: Circular, me: string | null) => void }> = ({ onOpen }) => {
  const { active } = useAuth();
  const q = useLoad(() => fetchCirculars(active?.schoolId ?? ""), [active?.schoolId]);
  const [open, setOpen] = useState<string | null>(null);
  const [flt, setFlt] = useState("all");
  const [err, setErr] = useState<string | null>(null);
  const me = q.data?.me ?? null;
  const rows = q.data?.rows ?? [];
  const ack = async (c: Circular) => {
    setErr(null);
    try { await ackCircular(c.id); q.reload(); } catch (e) { setErr(errorText(e)); }
  };
  const show = (c: Circular) => {
    const r = c.circular_recipients?.find((x) => x.user_id === me);
    if (r && !r.opened_at) void openCircular(c.id).catch(() => undefined);
    if (onOpen) { onOpen(c, me); return; }
    setOpen(open === c.id ? null : c.id);
  };
  return (
    <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle="لا توجد تعاميم" onRetry={q.reload}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <SChips label="تصفية التعاميم" value={flt} onChange={setFlt} items={[
        { key: "all", label: "الكل", count: rows.length || undefined },
        { key: "unread", label: "غير مقروءة", count: rows.filter((c) => isUnreadCirc(c, me)).length || undefined },
        { key: "imp", label: "مهمة" }]} />
      <SSection title="التعاميم" />
      <View style={styles.list}>
        {rows.filter((c) => flt === "all" || (flt === "unread" ? isUnreadCirc(c, me) : needsAck(c, me))).map((c) => {
          const unread = isUnreadCirc(c, me);
          const need = needsAck(c, me);
          return (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.title} onPress={() => show(c)}>
            <Panel style={[styles.card, { borderRadius: 28, gap: SPACING.sm }]}>
              <View style={styles.row}>
                <SWell icon={Megaphone} tone={need ? "amber" : "mint"} size={52} />
                <View style={[styles.flex, { gap: 2 }]}>
                  <AppText weight="extrabold" style={{ fontSize: 15, lineHeight: 22 }}>{c.title}</AppText>
                  <AppText color={COLORS.mutedForeground} style={{ fontSize: 12, lineHeight: 18 }}>{`إدارة المدرسة · ${dayMonth(c.published_at ?? c.created_at)}`}</AppText>
                </View>
                {unread ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: "#1FA67A" }} /> : null}
              </View>
              <AppText color={COLORS.mutedForeground} numberOfLines={open === c.id ? undefined : 2} style={{ fontSize: 13.5, lineHeight: 22 }}>{c.body ?? ""}</AppText>
              {need ? <View style={{ flexDirection: "row", justifyContent: "flex-end" }}><SBadge label="مهم" tone="danger" icon={Info} /></View> : null}
              {open === c.id && need && !onOpen ? <Button title="أقرّ بالاطلاع" onPress={() => void ack(c)} /> : null}
            </Panel>
            </Pressable>
          );
        })}
      </View>
    </DataState>
  );
};

/* تفاصيل التعميم كصفحة مستقلة (موك أب 57b). المرفقات ورقم التعميم لا يوجد لهما حقل بيانات بعد. */
export const CircularDetail: React.FC<{ c: Circular; me: string | null; onBack?: () => void; onAcked?: () => void }> = ({ c, me, onBack, onAcked }) => {
  const [err, setErr] = useState<string | null>(null);
  const [acked, setAcked] = useState(false);
  const need = !acked && needsAck(c, me);
  const imp = c.ack_required || need;
  const ack = async () => {
    setErr(null);
    try { await ackCircular(c.id); setAcked(true); onAcked?.(); } catch (e) { setErr(errorText(e)); }
  };
  return (
    <View style={{ gap: SPACING.md }}>
      {onBack ? (
        <View style={styles.row}>
          <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={onBack} hitSlop={8}><ChevronRight size={24} color="#0F2A25" /></Pressable>
          <View style={styles.flex}>
            <AppText weight="extrabold" style={{ fontSize: 17, lineHeight: 24 }}>{c.title}</AppText>
            <AppText color={COLORS.mutedForeground} style={{ fontSize: 12, lineHeight: 18 }}>{dayMonth(c.published_at ?? c.created_at)}</AppText>
          </View>
        </View>
      ) : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Panel style={[styles.card, { borderRadius: 28, gap: SPACING.md }]}>
        <View style={styles.row}>
          <SWell icon={Megaphone} tone={imp ? "amber" : "mint"} size={56} />
          <AppText weight="extrabold" style={[styles.flex, { fontSize: 17, lineHeight: 25 }]}>{c.title}</AppText>
        </View>
        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          {imp ? <SBadge label="مهم" tone="danger" icon={Info} /> : null}
          <SBadge label="إدارة المدرسة" tone="mint" icon={School} />
          <SBadge label="لأولياء الأمور" tone="blue" icon={Users} />
        </View>
      </Panel>
      <Panel style={[styles.card, { borderRadius: 28 }]}>
        <AppText style={{ fontSize: 14.5, lineHeight: 24 }}>{c.body ?? ""}</AppText>
      </Panel>
      {need ? <Button title="أقرّ بالاطلاع" icon={Check} onPress={() => void ack()} /> : null}
      {!need ? <Button title="تم الاطلاع" icon={Check} variant="secondary" onPress={() => undefined} disabled /> : null}
    </View>
  );
};

/* ---------- طلبات ولي الأمر ---------- */
export const FamilyRequests: React.FC<{ kids: FamilyChild[]; onBack: () => void }> = ({ kids, onBack }) => {
  const { active } = useAuth();
  const q = useLoad(() => fetchFamilyRequests(active?.orgId ?? ""), [active?.orgId]);
  const [form, setForm] = useState(false);
  const [kid, setKid] = useState(kids[0]?.student_id ?? "");
  const [kind, setKind] = useState("data_change");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const submit = async () => {
    setBusy(true); setMsg(null);
    try { await createFamilyRequest(kid, kind, body.trim()); setMsg({ tone: "success", text: "تم تقديم الطلب" }); setForm(false); setBody(""); q.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <SubScreen title="الطلبات الأسرية" eyebrow="تعديل بيانات وطلبات أخرى للمدرسة" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {!form ? (
        <View style={styles.hero}>
          <View style={styles.row}>
            <View style={styles.flex}>
              <AppText weight="extrabold" style={{ fontSize: 18, lineHeight: 26 }}>طلب جديد</AppText>
              <AppText color={COLORS.mutedForeground} style={{ fontSize: 12, lineHeight: 18 }}>أرسل طلبك وتابع حالته لحظة بلحظة</AppText>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="طلب جديد" disabled={!kids.length} onPress={() => setForm(true)} style={styles.plus}><Plus size={26} color="#FFFFFF" /></Pressable>
          </View>
          <View style={styles.row}>{(["data_change", "mother_account", "withdrawal", "other"] as const).map((k) => (
            <Pressable key={k} accessibilityRole="button" disabled={!kids.length} onPress={() => { setKind(k); setForm(true); }} style={styles.quick}>
              <SWell icon={k === "data_change" ? FileText : k === "mother_account" ? Users : k === "withdrawal" ? DoorOpen : FileText} tone={k === "withdrawal" ? "amber" : k === "mother_account" ? "violet" : "blue"} size={40} />
              <AppText weight="bold" align="center" style={{ fontSize: 12, lineHeight: 17 }} numberOfLines={2}>{REQ_KIND[k]}</AppText>
            </Pressable>
          ))}</View>
        </View>
      ) : (
        <View style={{ gap: SPACING.md }}>
          <AppText variant="label" weight="bold">الابن</AppText>
          <Chips label="الأبناء" value={kid} onChange={setKid} items={kids.map((k) => ({ key: k.student_id, label: k.student ?? "" }))} />
          <AppText variant="label" weight="bold">نوع الطلب</AppText>
          <Chips label="نوع الطلب" value={kind} onChange={setKind} items={Object.entries(REQ_KIND).map(([key, label]) => ({ key, label }))} />
          <TextField label="سبب الطلب" value={body} onChangeText={setBody} multiline maxLength={4000} />
          <View style={styles.row}>
            <View style={styles.flex}><Button title="إرسال الطلب" onPress={() => void submit()} loading={busy} disabled={!kid || body.trim().length < 3} /></View>
            <View style={styles.flex}><Button title="إلغاء" variant="secondary" onPress={() => setForm(false)} /></View>
          </View>
        </View>
      )}
      <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.length} emptyTitle="لا توجد طلبات" onRetry={q.reload}>
        <View style={{ gap: SPACING.md }}>
          <View style={styles.row}>{([["review","قيد المراجعة","#C2610C"],["accepted","مقبولة","#0F5145"],["rejected","مرفوضة","#C93B33"]] as const).map(([st,label,color]) => (
            <View key={st} style={styles.stat}><AppText weight="extrabold" color={color} style={{ fontSize: 24, lineHeight: 32 }}>{String((q.data ?? []).filter((r) => (st === "review" ? r.status !== "accepted" && r.status !== "rejected" : r.status === st)).length)}</AppText><AppText variant="caption" weight="semibold" color={COLORS.mutedForeground}>{label}</AppText></View>
          ))}</View>
          <SSection title="طلباتي" />
          <View style={styles.group}>
            {(q.data ?? []).map((r, i) => (
              <View key={r.id} style={[styles.reqRow, i > 0 && styles.border]}>
                <SWell icon={r.kind === "leave" ? CalendarDays : r.kind === "early_leave" ? DoorOpen : FileText} tone={r.status === "rejected" ? "danger" : r.status === "accepted" ? "mint" : "amber"} size={52} />
                <View style={styles.flex}>
                  <AppText weight="extrabold" style={{ fontSize: 16, lineHeight: 24 }}>{REQ_KIND[r.kind] ?? r.kind}</AppText>
                  <AppText variant="caption" color={COLORS.mutedForeground}>{[r.students?.full_name, schoolDate(r.created_at)].filter(Boolean).join(" · ")}</AppText>
                  {r.body ? <AppText variant="caption">{r.body}</AppText> : null}
                  {r.response ? <AppText variant="caption" style={styles.note}>{`رد المدرسة: ${r.response}`}</AppText> : null}
                  {r.rejection_reason ? <AppText variant="caption" color={COLORS.destructive}>{`سبب الرفض: ${r.rejection_reason}`}</AppText> : null}
                </View>
                <Pill label={REQ_STATUS[r.status] ?? r.status} tone={r.status === "accepted" ? "success" : r.status === "rejected" ? "danger" : "primary"} />
              </View>
            ))}
          </View>
        </View>
      </DataState>
    </SubScreen>
  );
};

/* ---------- الزيارات ---------- */
export const Visits: React.FC<{ kids: FamilyChild[]; onBack: () => void }> = ({ kids, onBack }) => {
  const { active } = useAuth();
  const q = useLoad(() => fetchVisits(active?.schoolId ?? ""), [active?.schoolId]);
  const [form, setForm] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [reasonFor, setReasonFor] = useState<{ v: Visit; a: "decline" | "cancel" } | null>(null);
  const [reason, setReason] = useState("");
  const act = async (v: Visit, a: "confirm" | "decline" | "cancel", why?: string) => {
    setMsg(null);
    try { await visitAction(v, a, why); setReasonFor(null); setReason(""); q.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); q.reload(); }
  };
  return (
    <SubScreen title="الزيارات" eyebrow="احجز موعداً مع المعلم" onBack={onBack} refreshing={q.loading} onRefresh={q.reload}>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {(q.data ?? []).length ? <SSection title="زيارتي القادمة" /> : null}
      <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.length} emptyTitle="لا توجد زيارات قادمة" onRetry={q.reload}>
        <View style={styles.list}>
          {(q.data ?? []).map((v) => (
            <Panel key={v.id} style={[styles.card, { borderRadius: 28, gap: SPACING.sm }]}>
              <View style={styles.row}>
                <SWell icon={Users} tone={v.status === "confirmed" || v.status === "completed" ? "mint" : "amber"} size={52} />
                <AppText weight="extrabold" style={[styles.flex, { fontSize: 16, lineHeight: 24 }]}>{`زيارة ${v.student ?? ""}`}</AppText>
                <Pill label={VISIT_STATUS[v.status] ?? v.status} tone={v.status === "confirmed" || v.status === "completed" ? "success" : ["rejected", "cancelled", "no_show", "expired"].includes(v.status) ? "muted" : "accent"} />
              </View>
              <AppText variant="caption">{`${v.status === "proposed" ? "الموعد المقترح" : "الموعد"}: ${v.slot_date} — ${String(v.slot_time).slice(0, 5)}`}</AppText>
              <AppText variant="micro" color={COLORS.mutedForeground}>{[VISIT_SOURCE[v.source], v.reason_cat ? VISIT_REASON[v.reason_cat] : null, v.host ? `يقابلك: ${v.host}` : null].filter(Boolean).join(" · ")}</AppText>
              {v.details ? <AppText variant="caption">{v.details}</AppText> : null}
              {v.decision_reason ? <AppText variant="micro" color={COLORS.mutedForeground}>{`ملاحظة: ${v.decision_reason}`}</AppText> : null}
              {reasonFor?.v.id === v.id ? (
                <>
                  <TextField label={reasonFor.a === "cancel" ? "سبب إلغاء الزيارة" : "سبب الاعتذار"} value={reason} onChangeText={setReason} />
                  <View style={styles.row}>
                    <View style={styles.flex}><Button title="تأكيد" variant="destructive" disabled={!reason.trim()} onPress={() => void act(v, reasonFor.a, reason.trim())} /></View>
                    <View style={styles.flex}><Button title="رجوع" variant="secondary" onPress={() => setReasonFor(null)} /></View>
                  </View>
                </>
              ) : (
                <View style={styles.row}>
                  {visitActions(v).map((a) => (
                    <View key={a} style={styles.flex}>
                      <Button title={a === "confirm" ? (v.status === "proposed" ? "قبول الموعد" : "تأكيد الموعد") : a === "decline" ? "اعتذار" : "إلغاء الزيارة"} variant={a === "confirm" ? "primary" : "secondary"} onPress={() => (a === "confirm" ? void act(v, a) : setReasonFor({ v, a }))} />
                    </View>
                  ))}
                </View>
              )}
            </Panel>
          ))}
        </View>
      </DataState>
      <SSection title="حجز زيارة جديدة" />
      <VisitForm kids={kids} onClose={() => undefined} onDone={() => { setMsg({ tone: "success", text: "أُرسل طلب الزيارة للمدرسة" }); q.reload(); }} />
    </SubScreen>
  );
};

const VisitForm: React.FC<{ kids: FamilyChild[]; onClose: () => void; onDone: () => void }> = ({ kids, onClose, onDone }) => {
  const [kid, setKid] = useState(kids[0]?.student_id ?? "");
  const school = kids.find((k) => k.student_id === kid)?.school_id ?? "";
  const slots = useLoad(() => (school ? fetchSlots(school, riyadhToday(), daysAgo(-21)) : Promise.resolve([])), [school]);
  const days = [...new Set((slots.data ?? []).filter((s) => s.free).map((s) => s.day))];
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  useEffect(() => { setDay(""); setTime(""); }, [school]);
  const cat = "academic";
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    setBusy(true); setErr(null);
    try { await createVisit({ student: kid, reason: cat, details: details.trim(), date: day, time }); onDone(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const wk = (d: string) => ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][new Date(d + "T00:00:00Z").getUTCDay()] ?? "";
  const mer = (t: string) => { const h = Number.parseInt(t, 10); return `${h % 12 || 12}:${t.slice(3, 5)} ${h < 12 ? "ص" : "م"}`; };
  const allDay = [...new Set((slots.data ?? []).map((x) => x.day))].slice(0, 7);
  return (
    <View style={{ gap: SPACING.md }}>
      {kids.length > 1 ? <SChips label="الأبناء" value={kid} onChange={setKid} items={kids.map((k) => ({ key: k.student_id, label: k.student ?? "" }))} /> : null}
      <AppText weight="bold" color={COLORS.mutedForeground} style={{ fontSize: 13 }}>التاريخ</AppText>
      <DataState loading={slots.loading} error={slots.error} empty={!allDay.length} emptyTitle="لا توجد مواعيد متاحة خلال الأسابيع القادمة" onRetry={slots.reload}>
        <View style={styles.row}>{allDay.slice(0, 5).map((d) => (
          <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: day === d }} onPress={() => { setDay(d); setTime(""); }} style={[styles.dayBox, day === d && styles.dayOn]}>
            <AppText color={day === d ? "#FFFFFF" : "#6B7F79"} style={{ fontSize: 12, lineHeight: 18 }}>{wk(d)}</AppText>
            <AppText weight="extrabold" color={day === d ? "#FFFFFF" : "#0F2A25"} style={{ fontSize: 22, lineHeight: 30 }}>{Number(d.slice(8))}</AppText>
          </Pressable>
        ))}</View>
        {day ? <>
          <AppText weight="bold" color={COLORS.mutedForeground} style={{ fontSize: 13 }}>الوقت المتاح</AppText>
          <View style={styles.slotsWrap}>{(slots.data ?? []).filter((x) => x.day === day).map((x) => (
            <Pressable key={x.at} disabled={!x.free} accessibilityRole="button" accessibilityState={{ selected: time === x.at, disabled: !x.free }} onPress={() => setTime(x.at)} style={[styles.slot, time === x.at && styles.dayOn, !x.free && styles.slotOff]}>
              <AppText weight="extrabold" color={time === x.at ? "#FFFFFF" : "#0F2A25"} style={[{ fontSize: 15 }, !x.free && { textDecorationLine: "line-through", color: "#9AAAA5" }]}>{mer(String(x.at))}</AppText>
            </Pressable>
          ))}</View>
        </> : null}
      </DataState>
      <TextField label="سبب الزيارة" value={details} onChangeText={setDetails} />
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Button title="تأكيد الحجز" icon={CalendarCheck} onPress={() => void save()} loading={busy} disabled={!kid || !day || !time} />
    </View>
  );
};

/* ---------- البيانات المالية للابن ---------- */
export const ChildFinance: React.FC<{ studentId: string; name: string; onBack: () => void }> = ({ studentId, name, onBack }) => {
  const q = useLoad(() => fetchOverview(studentId), [studentId]);
  const f = q.data?.finance;
  return (
    <SubScreen title="الرسوم والمدفوعات" eyebrow={name} onBack={onBack}>
      <DataState loading={q.loading} error={q.error} empty={!f} emptyTitle="لا توجد بيانات مالية" onRetry={q.reload}>
        {f && !f.linked ? <Notice tone="info">لم يُربط الحساب المالي لهذا الابن بعد.</Notice> : null}
        {f?.linked ? (
          <Panel style={[styles.card, { borderRadius: 28, backgroundColor: "#EAF6F0", padding: SPACING.lg, gap: SPACING.sm }]}>
            <AppText variant="label" weight="semibold" color={COLORS.mutedForeground}>المتبقي من الرسوم</AppText>
            <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 34, lineHeight: 44 }}>{`${Number(f.balance ?? 0).toLocaleString("en-US")} ${f.currency ?? "ر.س"}`}</AppText>
            {f.synced_at ? <AppText variant="caption" color={COLORS.mutedForeground}>{`آخر تحديث ${schoolTime(f.synced_at)}`}</AppText> : null}
          </Panel>
        ) : null}
        {f?.payments?.length ? (
          <><View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><View style={{ width: 4, height: 24, borderRadius: 2, backgroundColor: "#1FA67A" }} /><AppText weight="extrabold" style={{ fontSize: 20, lineHeight: 28 }}>سجل المدفوعات</AppText></View>
          <View style={styles.group}>
            {f.payments.map((p, i) => (
              <View key={i} style={[styles.reqRow, i > 0 && styles.border]}>
                <SWell icon={FileText} tone="blue" size={52} />
                <View style={styles.flex}>
                  <AppText weight="extrabold" style={{ fontSize: 16, lineHeight: 24 }}>{p.ref ? `إيصال رقم ${p.ref}` : "دفعة"}</AppText>
                  <AppText variant="caption" color={COLORS.mutedForeground}>{schoolDate(p.paid_at)}</AppText>
                </View>
                <AppText weight="extrabold" style={{ fontSize: 16 }}>{`${Number(p.amount).toLocaleString("en-US")} ${f.currency ?? "ر.س"}`}</AppText>
              </View>
            ))}
          </View></>
        ) : null}
        {f?.banks?.length ? (
          <Panel style={styles.card}>
            <AppText variant="bodyStrong" weight="extrabold">الحسابات البنكية للمدرسة</AppText>
            {f.banks.map((b, i) => <AppText key={i} variant="caption" selectable>{`${b.bank} — ${b.holder}\n${b.iban}`}</AppText>)}
          </Panel>
        ) : null}
        {f?.links?.length ? f.links.map((l, i) => <Button key={i} title={l.label} variant="secondary" onPress={() => void Linking.openURL(l.url)} />) : null}
        {f?.note ? <AppText variant="caption" color={COLORS.mutedForeground}>{f.note}</AppText> : null}
      </DataState>
    </SubScreen>
  );
};

const styles = StyleSheet.create({
  dayBox: { flex: 1, minHeight: 70, borderRadius: 22, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: "#0F5145" },
  slotsWrap: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  slot: { width: "31%", flexGrow: 1, minHeight: 52, borderRadius: 18, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  slotOff: { backgroundColor: "#ECF1EF" },
  hero: { backgroundColor: "#E9F4EF", borderRadius: 28, padding: SPACING.lg, gap: SPACING.md, borderWidth: 1, borderColor: "#D5E8DF" },
  plus: { width: 56, height: 56, borderRadius: 20, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center" },
  quick: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 20, paddingVertical: SPACING.md, paddingHorizontal: 4, alignItems: "center", gap: 6, minHeight: 96 },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  list: { gap: SPACING.md },
  card: { paddingVertical: SPACING.md, gap: SPACING.xs },
  unread: { borderColor: COLORS.primary },
  note: { backgroundColor: COLORS.muted, borderRadius: 10, padding: SPACING.sm },
  pay: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, paddingVertical: SPACING.md },
  stat: { flex: 1, alignItems: "center", backgroundColor: "#fff", borderRadius: 24, paddingVertical: SPACING.md, gap: 2 },
  group: { backgroundColor: "#fff", borderRadius: 28, overflow: "hidden" },
  reqRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md, padding: SPACING.md },
  border: { borderTopWidth: 1, borderTopColor: COLORS.border },
});
