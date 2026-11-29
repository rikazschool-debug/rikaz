import { TimeField } from "../../components/TimeField";
import { useChoose } from "../../components/ChoiceSheet";
import { ScaledTextInput } from "../../components/Scaled";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { Car, Check, ChevronDown, Clock, DoorOpen, Send, ShieldCheck } from "../../lib/icons";
import { SSection, SSubPage } from "../../components/student/SKit";
import { GAvatar, GCta, GHeader, GKids, GPill, GSection, GTONE } from "../../components/guardian/GSub";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Chips, DataState, Panel, Pill, SegmentTabs, SubScreen } from "../../components/StudentKit";
import {
  CANCELLABLE, cancelPickup, fetchPickupFiles, removePickupFile, updatePickupDelegate, uploadPickupFile, fileUrl, fetchAuthorizedPickups, fetchMyPickupRequests, fetchPickupChildren, fetchSelfStudent, fetchTimeline, fetchTodayPath, fetchTodayPickupPlan,
  PICKUP_KIND, PICKUP_STATUS, plannedAt, recipientError, submitPickup, type PickupChild, type PickupRequest, type Recipient, type TodayPathItem,
} from "../../api/family";
import { Linking } from "react-native";
import { pickDocuments } from "./ChatMedia";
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

const PATH_STYLE: Record<string, { I: typeof Check; bg: string; fg: string; title: string; sub: (r: TodayPathItem) => string }> = {
  attendance: { I: Check, bg: "#DDF3E8", fg: "#17855E", title: "تسجيل الحضور", sub: (r) => r.note ?? "تم تسجيل الحضور عند البوابة" },
  gate: { I: DoorOpen, bg: "#E3ECFF", fg: "#2F5BD3", title: "الخروج من البوابة", sub: (r) => r.note ?? "" },
};
const pathDisplay = (r: TodayPathItem): { I: typeof Check; bg: string; fg: string; title: string; sub: string } => {
  if (r.kind === "pickup") {
    if (r.status === "under_review" || r.status === "submitted") return { I: Clock, bg: "#FDEBD3", fg: "#C46A0A", title: r.reqKind === "permission" ? "طلب انصراف مبكر" : "طلب استلام", sub: "قيد مراجعة الإدارة" };
    if (["rejected", "cancelled"].includes(r.status ?? "")) return { I: Clock, bg: "#FCE3E3", fg: "#C62828", title: "طلب مرفوض", sub: r.note ?? "" };
    if (r.status === "handed_over") return { I: DoorOpen, bg: "#E3ECFF", fg: "#2F5BD3", title: "الاستلام", sub: r.note ?? "" };
    return { I: ShieldCheck, bg: "#EDE4FA", fg: "#6B2FD0", title: "موافقة الإدارة", sub: "بانتظار الرد" };
  }
  const b = PATH_STYLE[r.kind] ?? PATH_STYLE.attendance!;
  return { I: b.I, bg: b.bg, fg: b.fg, title: b.title, sub: b.sub(r) };
};

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit" });
const EARLY_REASONS = ["موعد طبي", "ظرف عائلي", "ظرف طارئ", "أخرى"];

/** الطالب: خطة استلام اليوم، مسار اليوم، ونموذج طلب جديد كما في التصميم. */
export const StudentPickup: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const me = useLoad(fetchSelfStudent, []);
  const today = riyadhToday();
  const path = useLoad(() => (me.data ? fetchTodayPath(me.data, today) : Promise.resolve([])), [me.data, today]);
  const plan = useLoad(() => (me.data ? fetchTodayPickupPlan(me.data, today) : Promise.resolve(null)), [me.data, today]);
  const [tab, setTab] = useState<"early" | "recipient">("early");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const todayLabel = new Date().toLocaleDateString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" });
  const [choose, chooseNode] = useChoose();
  const submit = async () => {
    if (!me.data) return;
    setMsg(null);
    if (tab === "early" && !reason.trim()) return setMsg({ tone: "error", text: "سبب الاستئذان مطلوب" });
    setBusy(true);
    try {
      await submitPickup({ student: me.data, kind: tab === "early" ? "permission" : "quick", reason: tab === "early" ? reason.trim() : reason.trim() || null, planned: plannedAt(time, today), recipient: EMPTY });
      setMsg({ tone: "success", text: "أُرسل الطلب إلى الإدارة" });
      setNotes(""); setReason("");
      path.reload();
    } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <SSubPage title="الاستلام والانصراف" subtitle={`اليوم: ${todayLabel}`} onBack={onBack}>
      {plan.data ? (
        <View style={styles.planCard}>
          <View style={styles.planChip}><Car size={26} color="#0F5145" /></View>
          <View style={styles.flex}>
            <AppText color="#4E6760" style={{ fontSize: 13, lineHeight: 19 }}>وقت الاستلام المعتاد</AppText>
            <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 26, lineHeight: 34 }}>{plan.data.planned_at ? timeOf(plan.data.planned_at) : "—"}</AppText>
            {plan.data.pickup_name ? <AppText color="#4E6760" style={{ fontSize: 12.5, lineHeight: 18 }}>{`المستلم: ${plan.data.pickup_name}`}</AppText> : null}
          </View>
          <View style={styles.planBadge}><AppText weight="bold" color="#0F7A5B" style={{ fontSize: 12 }}>{plan.data.status === "handed_over" ? "تم" : "مجدول"}</AppText></View>
        </View>
      ) : null}
      <SSection title="مسار اليوم" />
      <DataState loading={me.loading || path.loading} error={path.error} missing={!me.loading && !me.data} empty={!path.loading && !path.data?.length} emptyTitle="لا توجد حركات اليوم" onRetry={path.reload}>
        <View style={styles.tl}>
          {(path.data ?? []).map((r, i) => {
            const d = pathDisplay(r);
            return (
              <View key={`${r.at}-${i}`} style={styles.pathRow}>
                <View style={styles.pathRail}>
                  <View style={[styles.pathChip, { backgroundColor: d.bg }]}><d.I size={20} color={d.fg} /></View>
                  {i < (path.data ?? []).length - 1 ? <View style={styles.pathLink} /> : null}
                </View>
                <View style={styles.flex}>
                  <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 15, lineHeight: 22 }}>{d.title}</AppText>
                  {d.sub ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 18 }}>{d.sub}</AppText> : null}
                </View>
                <AppText weight="bold" color="#0F5145" style={styles.pathTime}>{timeOf(r.at)}</AppText>
              </View>
            );
          })}
        </View>
      </DataState>
      <SSection title="طلب جديد" />
      <View style={styles.reqCard}>
        <View style={styles.tabs}>
          {([["early", "انصراف مبكر"], ["recipient", "تغيير المستلم"]] as const).map(([k, l]) => (
            <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={[styles.tabBtn, tab === k && styles.tabBtnOn]}>
              <AppText weight="extrabold" color={tab === k ? "#FFFFFF" : "#4E6760"} style={{ fontSize: 14 }}>{l}</AppText>
            </Pressable>
          ))}
        </View>
        <AppText weight="bold" color="#0F2A25" style={styles.fieldLabel}>وقت الانصراف</AppText>
        <TimeField label="وقت الانصراف" value={time} onChange={setTime} />
        <AppText weight="bold" color="#0F2A25" style={styles.fieldLabel}>السبب</AppText>
        <ScaledTextInput value={reason} onChangeText={setReason} placeholder="مثال: موعد في المستشفى" placeholderTextColor="#8A9C96" maxLength={300} accessibilityLabel="السبب" style={styles.reasonInput} />
        <View style={styles.row}>{EARLY_REASONS.filter((x) => x !== "أخرى").map((x) => <Pressable key={x} accessibilityRole="button" onPress={() => setReason(x)} style={[styles.sugg, reason === x && styles.suggOn]}><AppText weight="bold" color={reason === x ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{x}</AppText></Pressable>)}</View>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <Button title="إرسال الطلب" icon={Send} onPress={() => void submit()} loading={busy} disabled={!me.data} />
      </View>
      {chooseNode}
    </SSubPage>
  );
};

const EMPTY: Recipient = { mode: "self", person: "", delegate: { name: "", relationship: "", phone: "", id_last4: "", ack: false } };
const WHO: [string, string][] = [["self", "ولي الأمر"], ["driver", "السائق"], ["relative", "قريب"]];

const pickWd = (() => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" }); } catch { return null; } })();
const pickDm = (() => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", day: "numeric", month: "long" }); } catch { return null; } })();
const pickWdOnly = (() => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long" }); } catch { return null; } })();
const pickHm = (() => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit", hour12: true }); } catch { return null; } })();
const pickDay = (v: string) => { const d = new Date(v); return pickWdOnly && pickDm && !Number.isNaN(d.getTime()) ? `${pickWdOnly.format(d)} ${pickDm.format(d)}` : v; };
const pickTime = (v: string) => { const d = new Date(v); return pickHm && !Number.isNaN(d.getTime()) ? pickHm.format(d) : ""; };


const MODES: [Recipient["mode"], string][] = [["self", "ولي الأمر"], ["authorized", "مستلم معتمد"], ["one_time", "مفوَّض لمرة واحدة"]];
/** اختيار المستلم كما في الويب: ولي الأمر، شخص معتمد سابقًا، أو مفوَّض لهذا الطلب فقط. */
const RecipientFields: React.FC<{ r: Recipient; setR: (r: Recipient) => void; child: string; kidName: string }> = ({ r, setR, child, kidName }) => {
  const auth = useLoad(() => (child ? fetchAuthorizedPickups(child) : Promise.resolve([])), [child]);
  const people = auth.data ?? [];
  const d = r.delegate;
  const setD = (x: Partial<Recipient["delegate"]>) => setR({ ...r, delegate: { ...d, ...x } });
  return (
    <>
      <AppText weight="bold" color="#0F2A25" style={styles.fieldLabel}>من سيستلم؟</AppText>
      <View style={styles.row}>{MODES.map(([k, l]) => (
        <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: r.mode === k }} onPress={() => setR({ ...r, mode: k, person: "" })} style={[styles.who, r.mode === k && styles.whoOn]}>
          <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 13 }}>{l}</AppText>
        </Pressable>
      ))}</View>
      {r.mode === "authorized" ? (people.length ? (
        <View style={styles.row}>{people.map((x) => (
          <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ selected: r.person === x.id }} onPress={() => setR({ ...r, person: x.id })} style={[styles.who, r.person === x.id && styles.whoOn]}>
            <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>{`${x.full_name}${x.relationship ? ` (${x.relationship})` : ""}`}</AppText>
          </Pressable>
        ))}</View>
      ) : <Notice tone="error">لا يوجد مستلمون معتمدون لهذا الابن. اختر مفوَّضًا لمرة واحدة.</Notice>) : null}
      {r.mode === "one_time" ? (
        <>
          <TextField label="الاسم الكامل للمفوَّض" value={d.name} onChangeText={(name) => setD({ name })} />
          <TextField label="صلة القرابة أو العلاقة" value={d.relationship} onChangeText={(relationship) => setD({ relationship })} />
          <TextField label="رقم الجوال" value={d.phone} onChangeText={(phone) => setD({ phone })} keyboardType="phone-pad" ltr />
          <TextField label="آخر 4 أرقام من الهوية" value={d.id_last4} onChangeText={(id_last4) => setD({ id_last4: id_last4.replace(/\D/g, "").slice(0, 4) })} keyboardType="number-pad" ltr />
          <Pressable onPress={() => setD({ ack: !d.ack })} accessibilityRole="checkbox" accessibilityState={{ checked: d.ack }} style={styles.radioRow}>
            <View style={[styles.box, d.ack && styles.radioOn]} />
            <AppText variant="caption" style={styles.flex}>{`أُقرّ بتفويض هذا الشخص بتنفيذ هذا الطلب لـ ${kidName || "ابني"} لهذا الطلب فقط.`}</AppText>
          </Pressable>
        </>
      ) : null}
    </>
  );
};


/** مرفقات الاستئذان + تعديل المستلم، كما في الويب. */
const MineExtras: React.FC<{ x: PickupRequest; kidName: string; onChanged: () => void; setMsg: (m: { tone: "error" | "success"; text: string } | null) => void }> = ({ x, kidName, onChanged, setMsg }) => {
  const files = useLoad(() => (x.kind === "permission" ? fetchPickupFiles(x.id) : Promise.resolve([])), [x.id]);
  const [editing, setEditing] = useState(false);
  const [r, setR] = useState<Recipient>(EMPTY);
  const [busy, setBusy] = useState(false);
  const openFiles = x.kind === "permission" && ["submitted", "under_review"].includes(x.status);
  const canEdit = ["submitted", "under_review", "approved"].includes(x.status);
  const list = files.data ?? [];
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } setBusy(false); };
  const attach = () => run(async () => {
    const picked = await pickDocuments();
    for (const f of picked.slice(0, 3 - list.length)) await uploadPickupFile(x.id, f);
    if (picked.length) { setMsg({ tone: "success", text: "أُرفق المستند" }); files.reload(); }
  });
  const remove = (id: string) => run(async () => { await removePickupFile(id); files.reload(); });
  const open = (f: { storage_path: string; name: string }) => run(async () => { const u = await fileUrl(f); if (u) await Linking.openURL(u); });
  const save = () => run(async () => {
    const e = recipientError(r); if (e) { setMsg({ tone: "error", text: e }); return; }
    await updatePickupDelegate(x.id, r);
    setMsg({ tone: "success", text: x.kind === "permission" && x.status === "approved" ? "عُدّل المستلم وأُعيد الطلب للمراجعة" : "عُدّل المستلم" });
    setEditing(false); onChanged();
  });
  return (
    <>
      {list.map((f) => (
        <View key={f.id} style={styles.row}>
          <Pressable onPress={() => void open(f)} style={styles.flex}><AppText variant="caption" color="#2F5BD3">{f.name}</AppText></Pressable>
          {openFiles ? <Pressable onPress={() => void remove(f.id)} accessibilityRole="button"><AppText variant="caption" color="#C0392B">حذف</AppText></Pressable> : null}
        </View>
      ))}
      {openFiles && list.length < 3 ? <Button title="إرفاق مستند (اختياري)" onPress={() => void attach()} disabled={busy} /> : null}
      {openFiles ? <AppText variant="caption" color="#6B7F79">يراه المسؤول المخول فقط، لا الأمن ولا المعلم.</AppText> : null}
      {canEdit && !editing ? <Button title="تعديل المستلم" onPress={() => { setR(EMPTY); setEditing(true); }} /> : null}
      {editing ? (
        <>
          <AppText variant="caption" color="#6B7F79">تعديل المستلم بعد الاعتماد يعيد التحقق والاعتماد. التفويض السابق يُلغى.</AppText>
          <RecipientFields r={r} setR={setR} child={x.student_id} kidName={kidName} />
          <Button title="حفظ" onPress={() => void save()} disabled={busy} />
          <Button title="إغلاق" onPress={() => setEditing(false)} />
        </>
      ) : null}
    </>
  );
};

/** طلباتي: كل طلبات الاستلام والاستئذان مع الحالة وإمكانية الإلغاء. */
const GuardianMine: React.FC<{ onBack: () => void; tabs?: React.ReactNode }> = ({ onBack, tabs }) => {
  const mine = useLoad(fetchMyPickupRequests, []);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const cancel = async (id: string) => { try { await cancelPickup(id, null); setMsg({ tone: "success", text: "أُلغي الطلب" }); mine.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } };
  const rows = mine.data ?? [];
  return (
    <View style={styles.screen}>
      <GHeader title="طلباتي" subtitle="كل طلبات الاستلام والاستئذان" onBack={onBack} />
      {tabs}
      <ScrollView contentContainerStyle={styles.content}>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <DataState loading={mine.loading} error={mine.error} empty={!rows.length} emptyTitle="لا توجد طلبات" onRetry={mine.reload}>
          {rows.map((x) => (
            <View key={x.id} style={styles.reqCard}>
              <View style={styles.row}>
                <AppText weight="extrabold" color="#0F2A25" style={[styles.flex, { fontSize: 15 }]}>{`${PICKUP_KIND[x.kind] ?? x.kind} · ${x.students?.full_name ?? ""}`}</AppText>
                <GPill label={PICKUP_STATUS[x.status] ?? x.status} tone={["rejected", "cancelled"].includes(x.status) ? GTONE.danger : x.status === "handed_over" ? GTONE.mint : GTONE.amber} />
              </View>
              <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{`${pickDay(x.created_at)}${x.planned_at ? ` · ${pickTime(x.planned_at)}` : ""}`}</AppText>
              {x.kind === "permission" && x.reason ? <AppText variant="caption">{`السبب: ${x.reason}`}</AppText> : null}
              {x.pickup_name ? <AppText variant="caption">{`المستلم: ${x.pickup_name}`}</AppText> : null}
              {x.decision_note ? <AppText variant="caption" color="#6B7F79">{`ملاحظة الإدارة: ${x.decision_note}`}</AppText> : null}
              <MineExtras x={x} kidName={x.students?.full_name ?? ""} onChanged={mine.reload} setMsg={setMsg} />
              {CANCELLABLE.includes(x.status) ? <Button title="إلغاء الطلب" onPress={() => void cancel(x.id)} /> : null}
            </View>
          ))}
        </DataState>
      </ScrollView>
    </View>
  );
};

export type PickupPreview = { kids?: PickupChild[]; last?: PickupRequest | null; timeLabel?: string };

/** ولي الأمر: طلب استلام جديد ثم حالة آخر طلب، كما في التصميم (55). */
/** ولي الأمر: «الاستئذان» (انصراف مبكر) لابن مختار، بنفس نموذج الطالب (kind=permission). */
export const GuardianPermission: React.FC<{ onBack: () => void; initialChild?: string; tabs?: React.ReactNode }> = ({ onBack, initialChild, tabs }) => {
  const { active } = useAuth();
  const kids = useLoad(() => fetchPickupChildren(active?.schoolId ?? ""), [active?.schoolId]);
  const kidRows = kids.data ?? [];
  const today = riyadhToday();
  const [child, setChild] = useState(initialChild ?? "");
  useEffect(() => { if (kidRows.length && !kidRows.some((k) => k.student_id === child)) setChild(kidRows[0]!.student_id); }, [kidRows, child]);
  const [time, setTime] = useState("");
  const [rcp, setRcp] = useState<Recipient>(EMPTY);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [choose, chooseNode] = useChoose();
  const submit = async () => {
    if (!child) return;
    setMsg(null);
    if (!reason.trim()) return setMsg({ tone: "error", text: "سبب الاستئذان مطلوب" });
    const bad = recipientError(rcp);
    if (bad) return setMsg({ tone: "error", text: bad });
    setBusy(true);
    try {
      await submitPickup({ student: child, kind: "permission", reason: reason.trim(), planned: plannedAt(time, today), recipient: rcp });
      setMsg({ tone: "success", text: "أُرسل طلب الاستئذان إلى الإدارة" });
      setNotes(""); setReason("");
    } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <View style={styles.screen}>
      <GHeader title="الاستئذان" subtitle="طلب انصراف مبكر لابنك" onBack={onBack} />
      {tabs}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <DataState loading={kids.loading} error={kids.error} empty={!kids.loading && !kidRows.length} emptyTitle="لا يوجد أبناء مرتبطون" onRetry={kids.reload}>
        <View style={styles.reqCard}>
          {kidRows.length > 1 ? (
            <>
              <AppText weight="bold" color="#0F2A25" style={styles.fieldLabel}>الابن</AppText>
              <Pressable accessibilityRole="button" onPress={() => choose("الابن", kidRows.map((k) => k.student_id), setChild, (v) => kidRows.find((k) => k.student_id === v)?.name ?? v, child)} style={styles.select}>
                <ChevronDown size={18} color="#6B7F79" />
                <AppText weight="bold" color="#0F2A25" style={styles.selectText}>{kidRows.find((k) => k.student_id === child)?.name ?? ""}</AppText>
              </Pressable>
            </>
          ) : null}
          <AppText weight="bold" color="#0F2A25" style={styles.fieldLabel}>وقت الانصراف</AppText>
          <TimeField label="وقت الانصراف" value={time} onChange={setTime} />
          <AppText weight="bold" color="#0F2A25" style={styles.fieldLabel}>السبب</AppText>
          <ScaledTextInput value={reason} onChangeText={setReason} placeholder="مثال: موعد في المستشفى" placeholderTextColor="#8A9C96" maxLength={300} accessibilityLabel="السبب" style={styles.reasonInput} />
          <View style={styles.row}>{EARLY_REASONS.filter((x) => x !== "أخرى").map((x) => <Pressable key={x} accessibilityRole="button" onPress={() => setReason(x)} style={[styles.sugg, reason === x && styles.suggOn]}><AppText weight="bold" color={reason === x ? "#FFFFFF" : "#34544C"} style={{ fontSize: 12 }}>{x}</AppText></Pressable>)}</View>
          <RecipientFields r={rcp} setR={setRcp} child={child} kidName={kidRows.find((k) => k.student_id === child)?.name ?? ""} />
          {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
          <Button title="إرسال الطلب" icon={Send} onPress={() => void submit()} loading={busy} disabled={!child} />
        </View>
      </DataState>
      </ScrollView>
      {chooseNode}
    </View>
  );
};

export const GuardianPickup: React.FC<{ onBack: () => void; initialChild?: string; preview?: PickupPreview; tabs?: React.ReactNode }> = ({ onBack, initialChild, preview, tabs }) => {
  const { active } = useAuth();
  const kids = useLoad(() => fetchPickupChildren(active?.schoolId ?? ""), [active?.schoolId]);
  const kidRows = preview?.kids ?? kids.data ?? [];
  const [child, setChild] = useState(initialChild ?? "");
  useEffect(() => { if (kidRows.length && !kidRows.some((k) => k.student_id === child)) setChild(kidRows[0]!.student_id); }, [kidRows, child]);
  const mine = useLoad(fetchMyPickupRequests, []);
  const [who, setWho] = useState("self");
  const [r, setR] = useState<Recipient>(EMPTY);
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const kid = kidRows.find((k) => k.student_id === child);
  const d = r.delegate;
  const setD = (p: Partial<Recipient["delegate"]>) => setR({ ...r, delegate: { ...d, ...p } });
  const pick = (k: string) => { setWho(k); setR(k === "self" ? EMPTY : { ...r, mode: "one_time", delegate: { ...d, relationship: k === "driver" ? "سائق" : d.relationship === "سائق" ? "" : d.relationship } }); };
  const last = preview ? (preview.last ?? null) : (mine.data ?? []).find((x) => !child || x.student_id === child) ?? null;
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
  const st = last?.status ?? "";
  const done2 = ["approved", "arrived", "preparing", "ready", "handed_over"].includes(st);
  const done3 = ["ready", "arrived", "handed_over"].includes(st);
  const done4 = !!last?.handed_at;
  const steps = last ? [
    { t: "تم إرسال الطلب", sub: "إلى إدارة المدرسة", at: last.created_at, state: "done" as const },
    { t: "اعتمدت الإدارة الطلب", sub: "وكيل شؤون الطلاب", at: last.decided_at ?? null, state: (done2 ? "done" : "wait") as "done" | "wait" },
    { t: "الطالبة في طريقها لبوابة الاستلام", sub: "برفقة مشرفة الصف", at: last.en_route_at ?? null, state: (done3 ? "done" : done2 ? "now" : "wait") as "done" | "now" | "wait" },
    { t: "تم التسليم لولي الأمر", sub: "سيصلك إشعار فور التسليم", at: last.handed_at, state: (done4 ? "done" : "wait") as "done" | "wait" },
  ] : [];
  const badge = !last ? null : ["rejected", "cancelled"].includes(st)
    ? { label: PICKUP_STATUS[st] ?? st, tone: GTONE.danger }
    : st === "handed_over"
      ? { label: "تم التسليم", tone: GTONE.mint }
      : { label: "قيد التنفيذ", tone: GTONE.amber };
  const timeText = preview?.timeLabel ?? (time ? `${(() => { const h = Number.parseInt(time, 10); return `${h % 12 || 12}:${time.slice(3, 5)} ${h < 12 ? "ص" : "م"}`; })()} · انصراف مبكر` : "");
  return (
    <View style={styles.screen}>
      <GHeader title="الاستلام" subtitle="طلب استلام وتتبع الحالة" onBack={onBack} />
      {tabs}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <DataState loading={kids.loading && !preview} error={preview ? false : kids.error} empty={!kidRows.length} emptyTitle="لا يوجد أبناء موثّقون في حسابك بهذه المدرسة" onRetry={kids.reload}>
          <GSection title="طلب استلام جديد" />
          <View style={styles.reqCard}>
            <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>الابن</AppText>
            <GKids kids={kidRows.map((k) => ({ id: k.student_id, name: k.name }))} value={child} onChange={(id) => { setChild(id); setWho("self"); setR(EMPTY); }} />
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
            <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>وقت الاستلام</AppText>
            {preview?.timeLabel ? (
              <View style={styles.timeBox}>
                <Clock size={18} color="#0F5145" />
                <AppText weight="semibold" color="#0F2A25" style={{ fontSize: 14 }}>{timeText}</AppText>
              </View>
            ) : (
              <TimeField label="وقت الاستلام" value={time} onChange={setTime} optional placeholder="بدون وقت محدد (اختياري)" />
            )}
          </View>
          {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
          {last ? (
            <>
              <GSection title="حالة طلب اليوم" />
              <View style={styles.reqCardMint}>
                <View style={styles.row}>
                  <GAvatar letter={(last.students?.full_name ?? "؟").trim().slice(0, 1)} tone={GTONE.teal} size={60} />
                  <View style={styles.flex}>
                    <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16, lineHeight: 23 }}>{`استلام ${(last.students?.full_name ?? "").split(/\s+/)[0]} · ${last.pickup_name ?? "ولي الأمر"}`}</AppText>
                    <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{pickDay(last.created_at)}</AppText>
                  </View>
                  {badge ? <GPill label={badge.label} tone={badge.tone} /> : null}
                </View>
                <View style={{ gap: 2 }}>
                  {steps.map((s2, i) => (
                    <View key={i} style={styles.tlRow}>
                      <View style={styles.tlRail}>
                        {s2.state === "done" ? (
                          <View style={styles.stepDone}><Check size={15} color="#FFFFFF" /></View>
                        ) : s2.state === "now" ? (
                          <View style={styles.stepNowHalo}><View style={styles.stepNow}><View style={styles.stepNowDot} /></View></View>
                        ) : (
                          <View style={styles.stepWait} />
                        )}
                        {i < steps.length - 1 ? <View style={[styles.tlLine, s2.state === "done" && steps[i + 1]!.state !== "wait" ? styles.tlLineOn : null]} /> : null}
                      </View>
                      <View style={styles.flex}>
                        <AppText weight="extrabold" color={s2.state === "wait" ? "#9AAAA5" : "#0F2A25"} style={{ fontSize: 14, lineHeight: 20 }}>{s2.t}</AppText>
                        <AppText color={s2.state === "wait" ? "#9AAAA5" : "#6B7F79"} style={{ fontSize: 12, lineHeight: 18 }}>{s2.sub}</AppText>
                      </View>
                      {s2.at ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>{pickTime(s2.at)}</AppText> : null}
                    </View>
                  ))}
                </View>
                {/* زر الإلغاء محجوب مؤقتًا لمطابقة التصميم (55) — الميزة محفوظة */}
                {false && CANCELLABLE.includes(st) ? <Button title="إلغاء الطلب" variant="destructive" onPress={() => void cancel(last!.id)} /> : null}
              </View>
            </>
          ) : null}
          <View style={{ height: 4 }} />
          <GCta title="إرسال طلب الاستلام" icon={Car} onPress={() => void submit()} loading={busy} disabled={!kid?.can_pickup} />
        </DataState>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  reasonInput: { minHeight: 52, borderWidth: 1, borderColor: "#E7F0EB", borderRadius: 18, backgroundColor: "#FFFFFF", paddingHorizontal: 14, fontSize: 14.5, textAlign: "right" },
  sugg: { minHeight: 36, paddingHorizontal: 12, borderRadius: 12, backgroundColor: "#E8F3EE", justifyContent: "center" },
  suggOn: { backgroundColor: "#0F5145" },
  screen: { flex: 1, backgroundColor: "#F3F9F6" },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 16 },
  timeBox: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 54, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E7F0EB", paddingHorizontal: 16 },
  stepDone: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center" },
  stepNowHalo: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(15,81,69,0.14)", alignItems: "center", justifyContent: "center" },
  stepNow: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 2, borderColor: "#0F5145", alignItems: "center", justifyContent: "center" },
  stepNowDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#0F5145" },
  stepWait: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "#D8E6E0", backgroundColor: "#FFFFFF" },
  tlLineOn: { backgroundColor: "#0F5145" },
  reqCard: { backgroundColor: "#FFFFFF", borderRadius: 28, padding: SPACING.lg, gap: SPACING.md },
  reqCardMint: { backgroundColor: "#EDF6F1", borderRadius: 28, borderWidth: 1, borderColor: "#DEEDE5", padding: SPACING.lg, gap: SPACING.md },
  planCard: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#E4F2EC", borderRadius: 28, padding: 14 },
  planChip: { width: 56, height: 56, borderRadius: 18, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  planBadge: { position: "absolute", top: 14, end: 14, backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pathRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 7 },
  pathRail: { alignItems: "center", alignSelf: "center" },
  pathLink: { width: 3, height: 14, borderRadius: 2, backgroundColor: "#BFDCCF", marginTop: 3, marginBottom: -17 },
  pathTime: { fontSize: 12, lineHeight: 17, textAlign: "left" },
  pathChip: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", backgroundColor: "#F3F9F6", borderRadius: 999, padding: 4, gap: 4 },
  tabBtn: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  tabBtnOn: { backgroundColor: "#0F5145" },
  fieldLabel: { fontSize: 13, lineHeight: 19 },
  select: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E3EEE9", borderRadius: 18, paddingHorizontal: 14, minHeight: 52 },
  selectText: { flex: 1, fontSize: 14, lineHeight: 20 },
  textarea: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E3EEE9", borderRadius: 18, padding: 12, minHeight: 92, textAlignVertical: "top", fontSize: 14, lineHeight: 22, color: "#0F2A25", textAlign: "right" },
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

/** شاشة واحدة لولي الأمر: «الاستلام» و«الاستئذان» كتبويبين. */
export const GuardianPickupHub: React.FC<{ onBack: () => void; initialChild?: string }> = ({ onBack, initialChild }) => {
  const [tab, setTab] = useState<"pickup" | "permission" | "mine">("pickup");
  const tabs = (
    <View style={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm }}>
      <SegmentTabs label="الاستلام والاستئذان" value={tab} onChange={setTab} items={[{ key: "pickup", label: "الاستلام" }, { key: "permission", label: "الاستئذان" }, { key: "mine", label: "طلباتي" }]} />
    </View>
  );
  if (tab === "mine") return <GuardianMine onBack={onBack} tabs={tabs} />;
  return tab === "pickup" ? <GuardianPickup onBack={onBack} initialChild={initialChild} tabs={tabs} /> : <GuardianPermission onBack={onBack} initialChild={initialChild} tabs={tabs} />;
};
