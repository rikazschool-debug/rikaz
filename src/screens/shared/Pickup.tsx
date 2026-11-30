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
import { SPACING } from "../../theme/tokens";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { tintPair } from "../../theme/palettes";
import { useT, t as tI18n } from "../../i18n";
import { translate, localeOf, fmtTime, fmtDate } from "../../i18n/core";
import { lazyRecord } from "../../i18n/lazy";
import { useStartAlign } from "../../i18n/rtl";

// تصنيفات نوع الطلب وحالته: تُعرض من قاموس wpx2 (النص العربي نفسه)، لأن api/family خارج نطاق هذه الحزمة.
const PICKUP_KIND_L = lazyRecord("wpx2.pickup", ["kindQuick", "kindPermission"] as const);
const PICKUP_STATUS_L = lazyRecord("wpx2.pickup", ["stSubmitted", "stUnderReview", "stApproved", "stRejected", "stArrived", "stPreparing", "stReady", "stHanded", "stCancelled"] as const);
const PICKUP_KIND_K: Record<string, keyof typeof PICKUP_KIND_L> = { quick: "kindQuick", permission: "kindPermission" };
const PICKUP_STATUS_K: Record<string, keyof typeof PICKUP_STATUS_L> = { submitted: "stSubmitted", under_review: "stUnderReview", approved: "stApproved", rejected: "stRejected", arrived: "stArrived", preparing: "stPreparing", ready: "stReady", handed_over: "stHanded", cancelled: "stCancelled" };
const pickupKindLabel = (k: string) => PICKUP_KIND_L[PICKUP_KIND_K[k] ?? ""] ?? PICKUP_KIND[k] ?? k;
const pickupStatusLabel = (s: string) => PICKUP_STATUS_L[PICKUP_STATUS_K[s] ?? ""] ?? PICKUP_STATUS[s] ?? s;

/** سجل آخر 30 يومًا: الحضور، الخروج والعودة، طلبات الاستلام. */
export const Timeline: React.FC<{ studentId: string | null }> = ({ studentId }) => {
  const tr = useT();
  const th = useTheme(); const k = use_styles(th);
  const q = useLoad(() => (studentId ? fetchTimeline(studentId, daysAgo(30)) : Promise.resolve([])), [studentId]);
  return (
    <DataState loading={q.loading} error={q.error} missing={!q.loading && !studentId} empty={!q.data?.length} emptyTitle={tr("wpx2.pickup.1")} onRetry={q.reload}>
      <View style={k.tl}>
        {(q.data ?? []).map((t, i, all) => {
          const raw = t.kind === "pickup" ? { I: Clock, bg: "#FDEBD3", fg: "#C46A0A" } : t.kind === "gate" ? { I: DoorOpen, bg: "#E3ECFF", fg: "#2F5BD3" } : { I: Check, bg: "#DDF3E8", fg: "#17855E" };
          const tint = tintPair(th.isDark, raw.bg, raw.fg);
          return (
            <View key={`${t.at}-${i}`} style={k.tlRow}>
              <View style={k.tlRail}>
                <View style={[k.tlChip, { backgroundColor: tint.bg }]}><raw.I size={22} color={tint.fg} /></View>
                {i < all.length - 1 ? <View style={k.tlLine} /> : null}
              </View>
              <View style={k.flex}>
                <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 16, lineHeight: 24 }}>{t.label}</AppText>
                <AppText color={th.x.subtitle} style={{ fontSize: 13, lineHeight: 20 }}>{`${schoolTime(t.at)}${t.note ? ` · ${t.note}` : ""}`}</AppText>
              </View>
            </View>
          );
        })}
      </View>
    </DataState>
  );
};

const PATH_STYLE: Record<string, { I: typeof Check; bg: string; fg: string; title: () => string; sub: (r: TodayPathItem) => string }> = {
  attendance: { I: Check, bg: "#DDF3E8", fg: "#17855E", title: () => tI18n("wpx2.pickup.2"), sub: (r) => r.note ?? tI18n("wpx2.pickup.3") },
  gate: { I: DoorOpen, bg: "#E3ECFF", fg: "#2F5BD3", title: () => tI18n("wpx2.pickup.4"), sub: (r) => r.note ?? "" },
};
const pathDisplay = (r: TodayPathItem): { I: typeof Check; bg: string; fg: string; title: string; sub: string } => {
  if (r.kind === "pickup") {
    if (r.status === "under_review" || r.status === "submitted") return { I: Clock, bg: "#FDEBD3", fg: "#C46A0A", title: tI18n(r.reqKind === "permission" ? "wpx2.pickup.5" : "wpx2.pickup.6"), sub: tI18n("wpx2.pickup.7") };
    if (["rejected", "cancelled"].includes(r.status ?? "")) return { I: Clock, bg: "#FCE3E3", fg: "#C62828", title: tI18n("wpx2.pickup.8"), sub: r.note ?? "" };
    if (r.status === "handed_over") return { I: DoorOpen, bg: "#E3ECFF", fg: "#2F5BD3", title: tI18n("wpx2.pickup.9"), sub: r.note ?? "" };
    return { I: ShieldCheck, bg: "#EDE4FA", fg: "#6B2FD0", title: tI18n("wpx2.pickup.10"), sub: tI18n("wpx2.pickup.11") };
  }
  const b = PATH_STYLE[r.kind] ?? PATH_STYLE.attendance!;
  return { I: b.I, bg: b.bg, fg: b.fg, title: b.title(), sub: b.sub(r) };
};

const timeOf = (iso: string) => fmtTime(iso);
// اقتراحات سبب الاستئذان: أكواد ثابتة تُترجم تسمياتها عند العرض (وتُرسل التسمية المعروضة نصًا حرًا كما في السابق).
const EARLY_REASON_KEYS = ["wpx2.pickup.12", "wpx2.pickup.13", "wpx2.pickup.14", "wpx2.pickup.15"] as const;
const EARLY_SUGG = EARLY_REASON_KEYS.slice(0, 3);

/** الطالب: خطة استلام اليوم، مسار اليوم، ونموذج طلب جديد كما في التصميم. */
export const StudentPickup: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const tr = useT();
  const th = useTheme(); const k = use_styles(th);
  const align = useStartAlign();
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
  const todayLabel = fmtDate(new Date(), { weekday: "long", day: "numeric", month: "long" });
  const [choose, chooseNode] = useChoose();
  const submit = async () => {
    if (!me.data) return;
    setMsg(null);
    if (tab === "early" && !reason.trim()) return setMsg({ tone: "error", text: tr("wpx2.pickup.30") });
    setBusy(true);
    try {
      await submitPickup({ student: me.data, kind: tab === "early" ? "permission" : "quick", reason: tab === "early" ? reason.trim() : reason.trim() || null, planned: plannedAt(time, today), recipient: EMPTY });
      setMsg({ tone: "success", text: tr("wpx2.pickup.31") });
      setNotes(""); setReason("");
      path.reload();
    } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <SSubPage title={tr("wpx2.pickup.16")} subtitle={tr("wpx2.pickup.17", { date: todayLabel })} onBack={onBack}>
      {plan.data ? (
        <View style={k.planCard}>
          <View style={k.planChip}><Car size={26} color={th.s.primary} /></View>
          <View style={k.flex}>
            <AppText color={th.s.text2} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wpx2.pickup.18")}</AppText>
            <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 26, lineHeight: 34 }}>{plan.data.planned_at ? timeOf(plan.data.planned_at) : "—"}</AppText>
            {plan.data.pickup_name ? <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("wpx2.pickup.19", { name: plan.data.pickup_name })}</AppText> : null}
          </View>
          <View style={k.planBadge}><AppText weight="bold" color={th.s.primary} style={{ fontSize: 12 }}>{plan.data.status === "handed_over" ? tr("wpx2.pickup.20") : tr("wpx2.pickup.21")}</AppText></View>
        </View>
      ) : null}
      <SSection title={tr("wpx2.pickup.22")} />
      <DataState loading={me.loading || path.loading} error={path.error} missing={!me.loading && !me.data} empty={!path.loading && !path.data?.length} emptyTitle={tr("wpx2.pickup.23")} onRetry={path.reload}>
        <View style={k.tl}>
          {(path.data ?? []).map((r, i) => {
            const d = pathDisplay(r);
            const tint = tintPair(th.isDark, d.bg, d.fg);
            return (
              <View key={`${r.at}-${i}`} style={k.pathRow}>
                <View style={k.pathRail}>
                  <View style={[k.pathChip, { backgroundColor: tint.bg }]}><d.I size={20} color={tint.fg} /></View>
                  {i < (path.data ?? []).length - 1 ? <View style={k.pathLink} /> : null}
                </View>
                <View style={k.flex}>
                  <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 15, lineHeight: 22 }}>{d.title}</AppText>
                  {d.sub ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 18 }}>{d.sub}</AppText> : null}
                </View>
                <AppText weight="bold" color={th.s.primary} style={[k.pathTime, { textAlign: align === "right" ? "left" as const : "right" as const }]}>{timeOf(r.at)}</AppText>
              </View>
            );
          })}
        </View>
      </DataState>
      <SSection title={tr("wpx2.pickup.24")} />
      <View style={k.reqCard}>
        <View style={k.tabs}>
          {([["early", tr("wpx2.pickup.25")], ["recipient", tr("wpx2.pickup.26")]] as const).map(([tk, l]) => (
            <Pressable key={tk} accessibilityRole="button" accessibilityState={{ selected: tab === tk }} onPress={() => setTab(tk)} style={[k.tabBtn, tab === tk && k.tabBtnOn]}>
              <AppText weight="extrabold" color={tab === tk ? th.s.onPrimary : th.s.text2} style={{ fontSize: 14 }}>{l}</AppText>
            </Pressable>
          ))}
        </View>
        <AppText weight="bold" color={th.x.title} style={k.fieldLabel}>{tr("wpx2.pickup.27")}</AppText>
        <TimeField label={tr("wpx2.pickup.27")} value={time} onChange={setTime} />
        <AppText weight="bold" color={th.x.title} style={k.fieldLabel}>{tr("wpx2.pickup.28")}</AppText>
        <ScaledTextInput value={reason} onChangeText={setReason} placeholder={tr("wpx2.pickup.29")} placeholderTextColor={th.s.muted} maxLength={300} accessibilityLabel={tr("wpx2.pickup.28")} style={[k.reasonInput, { textAlign: align }]} />
        <View style={k.row}>{EARLY_SUGG.map((lk) => { const x = tr(lk); return <Pressable key={lk} accessibilityRole="button" onPress={() => setReason(x)} style={[k.sugg, reason === x && k.suggOn]}><AppText weight="bold" color={reason === x ? "#FFFFFF" : th.s.text2} style={{ fontSize: 12 }}>{x}</AppText></Pressable>; })}</View>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <Button title={tr("wpx2.pickup.32")} icon={Send} onPress={() => void submit()} loading={busy} disabled={!me.data} />
      </View>
      {chooseNode}
    </SSubPage>
  );
};

const EMPTY: Recipient = { mode: "self", person: "", delegate: { name: "", relationship: "", phone: "", id_last4: "", ack: false } };
const WHO: [string, string][] = [["self", "wpx2.pickup.33"], ["driver", "wpx2.pickup.34"], ["relative", "wpx2.pickup.35"]];

// ميلادي بأرقام لاتينية مثل الأصل، لكن بلغة الواجهة الحالية.
const fmtG = (v: string | Date, o: Intl.DateTimeFormatOptions) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", ...o }).format(d); };
const pickDay = (v: string) => `${fmtG(v, { weekday: "long" })} ${fmtG(v, { day: "numeric", month: "long" })}`;
const pickTime = (v: string) => fmtG(v, { hour: "numeric", minute: "2-digit", hour12: true });


const MODES: [Recipient["mode"], string][] = [["self", "wpx2.pickup.33"], ["authorized", "wpx2.pickup.36"], ["one_time", "wpx2.pickup.37"]];
/** اختيار المستلم كما في الويب: ولي الأمر، شخص معتمد سابقًا، أو مفوَّض لهذا الطلب فقط. */
const RecipientFields: React.FC<{ r: Recipient; setR: (r: Recipient) => void; child: string; kidName: string }> = ({ r, setR, child, kidName }) => {
  const tr = useT();
  const th = useTheme(); const k = use_styles(th);
  const auth = useLoad(() => (child ? fetchAuthorizedPickups(child) : Promise.resolve([])), [child]);
  const people = auth.data ?? [];
  const d = r.delegate;
  const setD = (x: Partial<Recipient["delegate"]>) => setR({ ...r, delegate: { ...d, ...x } });
  return (
    <>
      <AppText weight="bold" color={th.x.title} style={k.fieldLabel}>{tr("wpx2.pickup.38")}</AppText>
      <View style={k.row}>{MODES.map(([mk, lk]) => (
        <Pressable key={mk} accessibilityRole="button" accessibilityState={{ selected: r.mode === mk }} onPress={() => setR({ ...r, mode: mk, person: "" })} style={[k.who, r.mode === mk && k.whoOn]}>
          <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 13 }}>{tr(lk)}</AppText>
        </Pressable>
      ))}</View>
      {r.mode === "authorized" ? (people.length ? (
        <View style={k.row}>{people.map((x) => (
          <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ selected: r.person === x.id }} onPress={() => setR({ ...r, person: x.id })} style={[k.who, r.person === x.id && k.whoOn]}>
            <AppText weight="bold" color={th.x.title} style={{ fontSize: 13 }}>{`${x.full_name}${x.relationship ? ` (${x.relationship})` : ""}`}</AppText>
          </Pressable>
        ))}</View>
      ) : <Notice tone="error">{tr("wpx2.pickup.39")}</Notice>) : null}
      {r.mode === "one_time" ? (
        <>
          <TextField label={tr("wpx2.pickup.40")} value={d.name} onChangeText={(name) => setD({ name })} />
          <TextField label={tr("wpx2.pickup.41")} value={d.relationship} onChangeText={(relationship) => setD({ relationship })} />
          <TextField label={tr("wpx2.pickup.42")} value={d.phone} onChangeText={(phone) => setD({ phone })} keyboardType="phone-pad" ltr />
          <TextField label={tr("wpx2.pickup.43")} value={d.id_last4} onChangeText={(id_last4) => setD({ id_last4: id_last4.replace(/\D/g, "").slice(0, 4) })} keyboardType="number-pad" ltr />
          <Pressable onPress={() => setD({ ack: !d.ack })} accessibilityRole="checkbox" accessibilityState={{ checked: d.ack }} style={k.radioRow}>
            <View style={[k.box, d.ack && k.radioOn]} />
            <AppText variant="caption" style={k.flex}>{tr("wpx2.pickup.44", { name: kidName || tr("wpx2.pickup.45") })}</AppText>
          </Pressable>
        </>
      ) : null}
    </>
  );
};


/** مرفقات الاستئذان + تعديل المستلم، كما في الويب. */
const MineExtras: React.FC<{ x: PickupRequest; kidName: string; onChanged: () => void; setMsg: (m: { tone: "error" | "success"; text: string } | null) => void }> = ({ x, kidName, onChanged, setMsg }) => {
  const tr = useT();
  const th = useTheme(); const k = use_styles(th);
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
    if (picked.length) { setMsg({ tone: "success", text: tr("wpx2.pickup.46") }); files.reload(); }
  });
  const remove = (id: string) => run(async () => { await removePickupFile(id); files.reload(); });
  const open = (f: { storage_path: string; name: string }) => run(async () => { const u = await fileUrl(f); if (u) await Linking.openURL(u); });
  const save = () => run(async () => {
    const e = recipientError(r); if (e) { setMsg({ tone: "error", text: e }); return; }
    await updatePickupDelegate(x.id, r);
    setMsg({ tone: "success", text: tr(x.kind === "permission" && x.status === "approved" ? "wpx2.pickup.54" : "wpx2.pickup.55") });
    setEditing(false); onChanged();
  });
  return (
    <>
      {list.map((f) => (
        <View key={f.id} style={k.row}>
          <Pressable onPress={() => void open(f)} style={k.flex}><AppText variant="caption" color={th.s.blue}>{f.name}</AppText></Pressable>
          {openFiles ? <Pressable onPress={() => void remove(f.id)} accessibilityRole="button"><AppText variant="caption" color={th.s.danger}>{tr("wpx2.pickup.47")}</AppText></Pressable> : null}
        </View>
      ))}
      {openFiles && list.length < 3 ? <Button title={tr("wpx2.pickup.48")} onPress={() => void attach()} disabled={busy} /> : null}
      {openFiles ? <AppText variant="caption" color={th.x.subtitle}>{tr("wpx2.pickup.49")}</AppText> : null}
      {canEdit && !editing ? <Button title={tr("wpx2.pickup.50")} onPress={() => { setR(EMPTY); setEditing(true); }} /> : null}
      {editing ? (
        <>
          <AppText variant="caption" color={th.x.subtitle}>{tr("wpx2.pickup.51")}</AppText>
          <RecipientFields r={r} setR={setR} child={x.student_id} kidName={kidName} />
          <Button title={tr("wpx2.pickup.52")} onPress={() => void save()} disabled={busy} />
          <Button title={tr("wpx2.pickup.53")} onPress={() => setEditing(false)} />
        </>
      ) : null}
    </>
  );
};

/** طلباتي: كل طلبات الاستلام والاستئذان مع الحالة وإمكانية الإلغاء. */
const GuardianMine: React.FC<{ onBack: () => void; tabs?: React.ReactNode }> = ({ onBack, tabs }) => {
  const tr = useT();
  const th = useTheme(); const k = use_styles(th);
  const mine = useLoad(fetchMyPickupRequests, []);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const cancel = async (id: string) => { try { await cancelPickup(id, null); setMsg({ tone: "success", text: tr("wpx2.pickup.58") }); mine.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } };
  const rows = mine.data ?? [];
  return (
    <View style={k.screen}>
      <GHeader title={tr("wpx2.pickup.56")} subtitle={tr("wpx2.pickup.57")} onBack={onBack} />
      {tabs}
      <ScrollView contentContainerStyle={k.content}>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <DataState loading={mine.loading} error={mine.error} empty={!rows.length} emptyTitle={tr("wpx2.pickup.59")} onRetry={mine.reload}>
          {rows.map((x) => (
            <View key={x.id} style={k.reqCard}>
              <View style={k.row}>
                <AppText weight="extrabold" color={th.x.title} style={[k.flex, { fontSize: 15 }]}>{`${pickupKindLabel(x.kind)} · ${x.students?.full_name ?? ""}`}</AppText>
                <GPill label={pickupStatusLabel(x.status)} tone={["rejected", "cancelled"].includes(x.status) ? GTONE.danger : x.status === "handed_over" ? GTONE.mint : GTONE.amber} />
              </View>
              <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{`${pickDay(x.created_at)}${x.planned_at ? ` · ${pickTime(x.planned_at)}` : ""}`}</AppText>
              {x.kind === "permission" && x.reason ? <AppText variant="caption">{tr("wpx2.pickup.60", { reason: x.reason })}</AppText> : null}
              {x.pickup_name ? <AppText variant="caption">{tr("wpx2.pickup.19", { name: x.pickup_name })}</AppText> : null}
              {x.decision_note ? <AppText variant="caption" color={th.x.subtitle}>{tr("wpx2.pickup.61", { note: x.decision_note })}</AppText> : null}
              <MineExtras x={x} kidName={x.students?.full_name ?? ""} onChanged={mine.reload} setMsg={setMsg} />
              {CANCELLABLE.includes(x.status) ? <Button title={tr("wpx2.pickup.62")} onPress={() => void cancel(x.id)} /> : null}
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
  const tr = useT();
  const th = useTheme(); const k = use_styles(th);
  const align = useStartAlign();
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
    if (!reason.trim()) return setMsg({ tone: "error", text: tr("wpx2.pickup.30") });
    const bad = recipientError(rcp);
    if (bad) return setMsg({ tone: "error", text: bad });
    setBusy(true);
    try {
      await submitPickup({ student: child, kind: "permission", reason: reason.trim(), planned: plannedAt(time, today), recipient: rcp });
      setMsg({ tone: "success", text: tr("wpx2.pickup.67") });
      setNotes(""); setReason("");
    } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <View style={k.screen}>
      <GHeader title={tr("wpx2.pickup.63")} subtitle={tr("wpx2.pickup.64")} onBack={onBack} />
      {tabs}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={k.content}>
      <DataState loading={kids.loading} error={kids.error} empty={!kids.loading && !kidRows.length} emptyTitle={tr("wpx2.pickup.65")} onRetry={kids.reload}>
        <View style={k.reqCard}>
          {kidRows.length > 1 ? (
            <>
              <AppText weight="bold" color={th.x.title} style={k.fieldLabel}>{tr("wpx2.pickup.66")}</AppText>
              <Pressable accessibilityRole="button" onPress={() => choose(tr("wpx2.pickup.66"), kidRows.map((x) => x.student_id), setChild, (v) => kidRows.find((x) => x.student_id === v)?.name ?? v, child)} style={k.select}>
                <ChevronDown size={18} color={th.x.subtitle} />
                <AppText weight="bold" color={th.x.title} style={k.selectText}>{kidRows.find((x) => x.student_id === child)?.name ?? ""}</AppText>
              </Pressable>
            </>
          ) : null}
          <AppText weight="bold" color={th.x.title} style={k.fieldLabel}>{tr("wpx2.pickup.27")}</AppText>
          <TimeField label={tr("wpx2.pickup.27")} value={time} onChange={setTime} />
          <AppText weight="bold" color={th.x.title} style={k.fieldLabel}>{tr("wpx2.pickup.28")}</AppText>
          <ScaledTextInput value={reason} onChangeText={setReason} placeholder={tr("wpx2.pickup.29")} placeholderTextColor={th.s.muted} maxLength={300} accessibilityLabel={tr("wpx2.pickup.28")} style={[k.reasonInput, { textAlign: align }]} />
          <View style={k.row}>{EARLY_SUGG.map((lk) => { const x = tr(lk); return <Pressable key={lk} accessibilityRole="button" onPress={() => setReason(x)} style={[k.sugg, reason === x && k.suggOn]}><AppText weight="bold" color={reason === x ? "#FFFFFF" : th.s.text2} style={{ fontSize: 12 }}>{x}</AppText></Pressable>; })}</View>
          <RecipientFields r={rcp} setR={setRcp} child={child} kidName={kidRows.find((x) => x.student_id === child)?.name ?? ""} />
          {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
          <Button title={tr("wpx2.pickup.32")} icon={Send} onPress={() => void submit()} loading={busy} disabled={!child} />
        </View>
      </DataState>
      </ScrollView>
      {chooseNode}
    </View>
  );
};

export const GuardianPickup: React.FC<{ onBack: () => void; initialChild?: string; preview?: PickupPreview; tabs?: React.ReactNode }> = ({ onBack, initialChild, preview, tabs }) => {
  const tr = useT();
  const th = useTheme(); const k = use_styles(th);
  const align = useStartAlign();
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
  const drvAr = translate("wpx2.pickup.94", undefined, "ar");
  const drvLabel = tr("wpx2.pickup.94");
  const pick = (pk: string) => { setWho(pk); setR(pk === "self" ? EMPTY : { ...r, mode: "one_time", delegate: { ...d, relationship: pk === "driver" ? drvLabel : d.relationship === drvAr || d.relationship === drvLabel ? "" : d.relationship } }); };
  const last = preview ? (preview.last ?? null) : (mine.data ?? []).find((x) => !child || x.student_id === child) ?? null;
  const submit = async () => {
    setMsg(null);
    const bad = recipientError(r) ?? (time && !plannedAt(time, riyadhToday()) ? tr("wpx2.pickup.78") : null);
    if (bad) return setMsg({ tone: "error", text: bad });
    setBusy(true);
    try {
      await submitPickup({ student: child, kind: "quick", reason: null, planned: time ? plannedAt(time, riyadhToday()) : null, recipient: r });
      setMsg({ tone: "success", text: tr("wpx2.pickup.79") });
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
    { t: tr("wpx2.pickup.84"), sub: tr("wpx2.pickup.85"), at: last.created_at, state: "done" as const },
    { t: tr("wpx2.pickup.86"), sub: tr("wpx2.pickup.87"), at: last.decided_at ?? null, state: (done2 ? "done" : "wait") as "done" | "wait" },
    { t: tr("wpx2.pickup.88"), sub: tr("wpx2.pickup.89"), at: last.en_route_at ?? null, state: (done3 ? "done" : done2 ? "now" : "wait") as "done" | "now" | "wait" },
    { t: tr("wpx2.pickup.90"), sub: tr("wpx2.pickup.91"), at: last.handed_at, state: (done4 ? "done" : "wait") as "done" | "wait" },
  ] : [];
  const badge = !last ? null : ["rejected", "cancelled"].includes(st)
    ? { label: pickupStatusLabel(st), tone: GTONE.danger }
    : st === "handed_over"
      ? { label: tr("wpx2.pickup.82"), tone: GTONE.mint }
      : { label: tr("wpx2.pickup.83"), tone: GTONE.amber };
  const timeText = preview?.timeLabel ?? (time ? tr("wpx2.pickup.93", { time: (() => { const h = Number.parseInt(time, 10); return `${h % 12 || 12}:${time.slice(3, 5)} ${tr(h < 12 ? "wpx2.pickup.95" : "wpx2.pickup.96")}`; })() }) : "");
  return (
    <View style={k.screen}>
      <GHeader title={tr("wpx2.pickup.68")} subtitle={tr("wpx2.pickup.69")} onBack={onBack} />
      {tabs}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={k.content}>
        <DataState loading={kids.loading && !preview} error={preview ? false : kids.error} empty={!kidRows.length} emptyTitle={tr("wpx2.pickup.70")} onRetry={kids.reload}>
          <GSection title={tr("wpx2.pickup.71")} />
          <View style={k.reqCard}>
            <AppText weight="bold" color={th.x.title} style={{ fontSize: 13 }}>{tr("wpx2.pickup.66")}</AppText>
            <GKids kids={kidRows.map((x) => ({ id: x.student_id, name: x.name }))} value={child} onChange={(id) => { setChild(id); setWho("self"); setR(EMPTY); }} />
            {kid && !kid.can_pickup ? <Notice tone="error">{tr("wpx2.pickup.72")}</Notice> : null}
            <AppText weight="bold" color={th.x.title} style={{ fontSize: 13 }}>{tr("wpx2.pickup.38")}</AppText>
            <View style={k.row}>{WHO.map(([wk, lk]) => (
              <Pressable key={wk} accessibilityRole="button" accessibilityState={{ selected: who === wk }} onPress={() => pick(wk)} style={[k.who, who === wk && k.whoOn]}>
                <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 14 }}>{tr(lk)}</AppText>
              </Pressable>
            ))}</View>
            {who !== "self" ? (
              <>
                <TextField label={tr("wpx2.pickup.73")} value={d.name} onChangeText={(name) => setD({ name })} />
                {who === "relative" ? <TextField label={tr("wpx2.pickup.74")} value={d.relationship} onChangeText={(relationship) => setD({ relationship })} /> : null}
                <TextField label={tr("wpx2.pickup.42")} value={d.phone} onChangeText={(phone) => setD({ phone })} keyboardType="phone-pad" ltr />
                <TextField label={tr("wpx2.pickup.43")} value={d.id_last4} onChangeText={(id_last4) => setD({ id_last4: id_last4.replace(/\D/g, "").slice(0, 4) })} keyboardType="number-pad" ltr />
                <Pressable onPress={() => setD({ ack: !d.ack })} accessibilityRole="checkbox" accessibilityState={{ checked: d.ack }} style={k.radioRow}>
                  <View style={[k.box, d.ack && k.radioOn]} />
                  <AppText variant="caption" style={k.flex}>{tr("wpx2.pickup.75", { name: kid?.name ?? tr("wpx2.pickup.45") })}</AppText>
                </Pressable>
              </>
            ) : null}
            <AppText weight="bold" color={th.x.title} style={{ fontSize: 13 }}>{tr("wpx2.pickup.76")}</AppText>
            {preview?.timeLabel ? (
              <View style={k.timeBox}>
                <Clock size={18} color={th.s.primary} />
                <AppText weight="semibold" color={th.x.title} style={{ fontSize: 14 }}>{timeText}</AppText>
              </View>
            ) : (
              <TimeField label={tr("wpx2.pickup.76")} value={time} onChange={setTime} optional placeholder={tr("wpx2.pickup.77")} />
            )}
          </View>
          {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
          {last ? (
            <>
              <GSection title={tr("wpx2.pickup.80")} />
              <View style={k.reqCardMint}>
                <View style={k.row}>
                  <GAvatar letter={(last.students?.full_name ?? tr("r1104.1")).trim().slice(0, 1)} tone={GTONE.teal} size={60} />
                  <View style={k.flex}>
                    <AppText weight="extrabold" color={th.x.title} style={{ fontSize: 16, lineHeight: 23 }}>{tr("wpx2.pickup.81", { name: (last.students?.full_name ?? "").split(/\s+/)[0], by: last.pickup_name ?? tr("wpx2.pickup.33") })}</AppText>
                    <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{pickDay(last.created_at)}</AppText>
                  </View>
                  {badge ? <GPill label={badge.label} tone={badge.tone} /> : null}
                </View>
                <View style={{ gap: 2 }}>
                  {steps.map((s2, i) => (
                    <View key={i} style={k.tlRow}>
                      <View style={k.tlRail}>
                        {s2.state === "done" ? (
                          <View style={k.stepDone}><Check size={15} color={th.s.onPrimary} /></View>
                        ) : s2.state === "now" ? (
                          <View style={k.stepNowHalo}><View style={k.stepNow}><View style={k.stepNowDot} /></View></View>
                        ) : (
                          <View style={k.stepWait} />
                        )}
                        {i < steps.length - 1 ? <View style={[k.tlLine, s2.state === "done" && steps[i + 1]!.state !== "wait" ? k.tlLineOn : null]} /> : null}
                      </View>
                      <View style={k.flex}>
                        <AppText weight="extrabold" color={s2.state === "wait" ? th.s.muted : th.x.title} style={{ fontSize: 14, lineHeight: 20 }}>{s2.t}</AppText>
                        <AppText color={s2.state === "wait" ? th.s.muted : th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{s2.sub}</AppText>
                      </View>
                      {s2.at ? <AppText color={th.x.subtitle} style={{ fontSize: 12 }}>{pickTime(s2.at)}</AppText> : null}
                    </View>
                  ))}
                </View>
                {/* زر الإلغاء محجوب مؤقتًا لمطابقة التصميم (55) — الميزة محفوظة */}
                {false && CANCELLABLE.includes(st) ? <Button title={tr("wpx2.pickup.62")} variant="destructive" onPress={() => void cancel(last!.id)} /> : null}
              </View>
            </>
          ) : null}
          <View style={{ height: 4 }} />
          <GCta title={tr("wpx2.pickup.92")} icon={Car} onPress={() => void submit()} loading={busy} disabled={!kid?.can_pickup} />
        </DataState>
      </ScrollView>
    </View>
  );
};

const mk_styles = (t: Theme) => StyleSheet.create({
  reasonInput: { minHeight: 52, borderWidth: 1, borderColor: t.s.border, borderRadius: 18, backgroundColor: t.s.surface, paddingHorizontal: 14, fontSize: 14.5, color: t.s.ink },
  sugg: { minHeight: 36, paddingHorizontal: 12, borderRadius: 12, backgroundColor: t.s.mint, justifyContent: "center" },
  suggOn: { backgroundColor: t.s.primary },
  screen: { flex: 1, backgroundColor: t.s.canvas },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 16 },
  timeBox: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 54, borderRadius: 18, backgroundColor: t.s.surface, borderWidth: 1, borderColor: t.s.border, paddingHorizontal: 16 },
  stepDone: { width: 30, height: 30, borderRadius: 15, backgroundColor: t.s.primary, alignItems: "center", justifyContent: "center" },
  stepNowHalo: { width: 38, height: 38, borderRadius: 19, backgroundColor: t.s.onPrimarySubtle, alignItems: "center", justifyContent: "center" },
  stepNow: { width: 28, height: 28, borderRadius: 14, backgroundColor: t.s.surface, borderWidth: 2, borderColor: t.s.primary, alignItems: "center", justifyContent: "center" },
  stepNowDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: t.s.primary },
  stepWait: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: t.s.border, backgroundColor: t.s.surface },
  tlLineOn: { backgroundColor: t.s.primary },
  reqCard: { backgroundColor: t.s.surface, borderRadius: 28, padding: SPACING.lg, gap: SPACING.md },
  reqCardMint: { backgroundColor: t.s.mint, borderRadius: 28, borderWidth: 1, borderColor: t.s.hairline, padding: SPACING.lg, gap: SPACING.md },
  planCard: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: t.s.mint, borderRadius: 28, padding: 14 },
  planChip: { width: 56, height: 56, borderRadius: 18, backgroundColor: t.s.surface, alignItems: "center", justifyContent: "center" },
  planBadge: { position: "absolute", top: 14, end: 14, backgroundColor: t.s.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pathRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 7 },
  pathRail: { alignItems: "center", alignSelf: "center" },
  pathLink: { width: 3, height: 14, borderRadius: 2, backgroundColor: t.s.mintStrong, marginTop: 3, marginBottom: -17 },
  pathTime: { fontSize: 12, lineHeight: 17 },
  pathChip: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", backgroundColor: t.s.canvas, borderRadius: 999, padding: 4, gap: 4 },
  tabBtn: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  tabBtnOn: { backgroundColor: t.s.primary },
  fieldLabel: { fontSize: 13, lineHeight: 19 },
  select: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: t.s.surface, borderWidth: 1, borderColor: t.s.border, borderRadius: 18, paddingHorizontal: 14, minHeight: 52 },
  selectText: { flex: 1, fontSize: 14, lineHeight: 20 },
  textarea: { backgroundColor: t.s.surface, borderWidth: 1, borderColor: t.s.border, borderRadius: 18, padding: 12, minHeight: 92, textAlignVertical: "top", fontSize: 14, lineHeight: 22, color: t.s.ink },
  kid: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, borderRadius: 24, backgroundColor: t.s.canvas, paddingHorizontal: 12 },
  kidOn: { backgroundColor: t.s.primary },
  kidAv: { width: 30, height: 30, borderRadius: 15, backgroundColor: t.s.mint, alignItems: "center", justifyContent: "center" },
  who: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: "transparent", backgroundColor: t.s.canvas, alignItems: "center", justifyContent: "center" },
  whoOn: { borderColor: t.s.primary, backgroundColor: t.s.surface },
  step: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: t.s.border, alignItems: "center", justifyContent: "center" },
  stepOn: { backgroundColor: t.s.primary, borderColor: t.s.primary },
  tl: { backgroundColor: t.s.surface, borderRadius: 28, padding: 16, gap: 4, shadowColor: t.s.primary, shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  tlRow: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  tlRail: { alignItems: "center", width: 48 },
  tlChip: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  tlLine: { width: 3, height: 14, borderRadius: 2, backgroundColor: t.s.border, marginVertical: 4 },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  list: { gap: SPACING.md },
  form: { paddingVertical: SPACING.lg, gap: SPACING.sm, borderRadius: 28 },
  item: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md },
  border: { borderTopWidth: 1, borderTopColor: t.s.border },
  mark: { width: 10, height: 10, borderRadius: 5 },
  radioRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 44 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: t.s.border },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: t.s.border },
  radioOn: { borderColor: t.s.primary, backgroundColor: t.s.primary },
});
const use_styles = (t: Theme) => React.useMemo(() => mk_styles(t), [t]);

/** شاشة واحدة لولي الأمر: «الاستلام» و«الاستئذان» كتبويبين. */
export const GuardianPickupHub: React.FC<{ onBack: () => void; initialChild?: string }> = ({ onBack, initialChild }) => {
  const tr = useT();
  const [tab, setTab] = useState<"pickup" | "permission" | "mine">("pickup");
  const tabs = (
    <View style={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm }}>
      <SegmentTabs label={tr("wpx2.pickup.16")} value={tab} onChange={setTab} items={[{ key: "pickup", label: tr("wpx2.pickup.68") }, { key: "permission", label: tr("wpx2.pickup.63") }, { key: "mine", label: tr("wpx2.pickup.56") }]} />
    </View>
  );
  if (tab === "mine") return <GuardianMine onBack={onBack} tabs={tabs} />;
  return tab === "pickup" ? <GuardianPickup onBack={onBack} initialChild={initialChild} tabs={tabs} /> : <GuardianPermission onBack={onBack} initialChild={initialChild} tabs={tabs} />;
};
