import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Check, ChevronLeft, ChevronRight, Clock, Info, MapPin, Plus, Trophy } from "lucide-react-native";
import { DataState, Panel, Pill } from "../../components/StudentKit";
import { SCard, SSection, SSubPage } from "../../components/student/SKit";
import { APP_STATUS, canConsent, EVT_KIND, EVT_STATUS, fetchEvents, giveConsent, type FamilyEvent } from "../../api/family";
import { errorText, useLoad } from "../../hooks/useLoad";
import { schoolTime } from "../../lib/studentData";
import { dueLabel } from "../../lib/studentDay";
import { COLORS, SPACING } from "../../theme/tokens";

const TINTS = [{ bg: "#DDF3E8", fg: "#17855E" }, { bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#E3ECFF", fg: "#2F5BD3" }, { bg: "#FCE4EE", fg: "#C0306C" }];
const rf = (o: Intl.DateTimeFormatOptions, v: string) => { try { return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", ...o }).format(new Date(v)); } catch { return ""; } };
const dayNum = (v: string) => rf({ day: "numeric" }, v);
const monthName = (v: string) => rf({ month: "long" }, v);
const timeOf = (v: string) => rf({ hour: "numeric", minute: "2-digit" }, v);
const weekDay = (v: string) => rf({ weekday: "long" }, v);
const CONSENT: Record<string, string> = { approved: "موافق", declined: "غير موافق" };

type Chip = "all" | "activity" | "event" | "trip";
const chipOf = (k: string): Chip => (k === "trip" ? "trip" : k === "general" || k === "event" ? "event" : "activity");
const CHIPS: { key: Chip; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "activity", label: "أنشطة" },
  { key: "event", label: "فعاليات" },
  { key: "trip", label: "رحلات" },
];

/** الفعاليات والرحلات والدورات؛ موافقة الرحلات لولي الأمر فقط. */
export const Events: React.FC<{ onBack?: () => void; embedded?: boolean }> = ({ onBack, embedded }) => {
  const q = useLoad(fetchEvents, []);
  const [tab, setTab] = useState<"events" | "courses" | "apps">("events");
  const [chip, setChip] = useState<Chip>("all");
  const events = q.data?.events ?? [];
  const shown = events.filter((e) => chip === "all" || chipOf(e.kind) === chip);
  const hero = shown[0];
  const rest = shown.slice(1);
  const registered = new Set((q.data?.apps ?? []).map((a) => a.item));
  const extraTabs = [
    ...(q.data?.courses.length ? [{ key: "courses" as const, label: "الدورات" }] : []),
    ...(q.data?.apps.length ? [{ key: "apps" as const, label: "طلباتي" }] : []),
  ];
  const chipBtn = (key: string, label: string, on: boolean, onPress: () => void) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label} style={[styles.chip, on && styles.chipOn]}>
      <AppText weight={on ? "extrabold" : "bold"} color={on ? "#0F5145" : "#6B7F79"} style={styles.chipTxt}>{label}</AppText>
    </Pressable>
  );
  const body = (
    <DataState loading={q.loading} error={q.error} onRetry={q.reload}>
      <View style={styles.chips}>
        {CHIPS.map((c) => chipBtn(c.key, c.label, tab === "events" && chip === c.key, () => { setTab("events"); setChip(c.key); }))}
        {extraTabs.map((t) => chipBtn(t.key, t.label, tab === t.key, () => setTab(t.key)))}
      </View>
      {tab === "events" ? (
        shown.length ? (
          <View style={styles.list}>
            {hero ? <HeroCard e={hero} guardian={!!q.data?.guardian} registered={registered.has(hero.title)} onDone={q.reload} /> : null}
            {rest.length ? <SSection title="هذا الشهر" /> : null}
            {rest.map((e, i) => <EventCard key={`${e.id}-${e.student_id ?? ""}`} idx={i} e={e} guardian={!!q.data?.guardian} registered={registered.has(e.title)} onDone={q.reload} />)}
          </View>
        ) : <DataState empty emptyTitle="لا توجد فعاليات حاليًا" />
      ) : null}
      {tab === "courses" ? (
        q.data?.courses.length ? (
          <View style={styles.list}>
            {q.data.courses.map((c) => (
              <Panel key={c.id} style={styles.card}>
                <AppText variant="bodyStrong" weight="extrabold">{c.title}</AppText>
                <AppText variant="micro" color={COLORS.mutedForeground}>{[c.school, c.location, c.trainer].filter(Boolean).join(" · ")}</AppText>
                {c.description ? <AppText variant="caption">{c.description}</AppText> : null}
                {c.sessions?.[0] ? <AppText variant="caption">{`تبدأ ${schoolTime(c.sessions[0].starts_at)}`}</AppText> : null}
                {c.reg_closes ? <AppText variant="micro" color={COLORS.mutedForeground}>{`يغلق التسجيل ${schoolTime(c.reg_closes)}`}</AppText> : null}
              </Panel>
            ))}
          </View>
        ) : <DataState empty emptyTitle="لا توجد دورات متاحة" />
      ) : null}
      {tab === "apps" ? (
        q.data?.apps.length ? (
          <Panel>
            {q.data.apps.map((a, i) => (
              <View key={a.id} style={[styles.app, i > 0 && styles.border]}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={2}>{a.item}</AppText>
                  <AppText variant="micro" color={COLORS.mutedForeground}>{`${a.student ?? ""}${a.ref ? ` · ${a.ref}` : ""} · ${schoolTime(a.created_at)}`}</AppText>
                </View>
                <Pill label={APP_STATUS[a.status] ?? a.status} tone={a.status === "accepted" ? "success" : a.status === "rejected" ? "danger" : "primary"} />
              </View>
            ))}
          </Panel>
        ) : <DataState empty emptyTitle="لا توجد طلبات تسجيل" />
      ) : null}
    </DataState>
  );
  if (embedded) return <View style={styles.list}>{body}</View>;
  return <SSubPage title="الأنشطة والفعاليات" subtitle="الفعاليات القادمة في المدرسة" onBack={onBack ?? (() => undefined)} refreshing={q.loading} onRefresh={q.reload}>{body}</SSubPage>;
};

/** نموذج موافقة ولي الأمر داخل بطاقة الفعالية. */
const ConsentForm: React.FC<{ e: FamilyEvent; onDone: () => void; onCancel: () => void }> = ({ e, onDone, onCancel }) => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [ack, setAck] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const decide = async (decision: "approved" | "declined") => {
    setErr(null);
    if (decision === "approved" && e.need_emergency && (!name.trim() || !phone.trim())) return setErr("اكتب اسم ورقم جهة الطوارئ");
    if (decision === "approved" && e.need_medical && !ack) return setErr("الإقرار الصحي مطلوب");
    setBusy(true);
    try { await giveConsent(e, decision, { emergency_name: name, emergency_phone: phone, medical_ack: ack, medical_note: note }); onDone(); } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <View style={styles.list}>
      {e.need_emergency ? <><TextField label="اسم جهة الطوارئ" value={name} onChangeText={setName} /><TextField label="رقم جهة الطوارئ" value={phone} onChangeText={setPhone} keyboardType="phone-pad" ltr /></> : null}
      {e.need_medical ? (
        <>
          <Pressable onPress={() => setAck(!ack)} accessibilityRole="checkbox" accessibilityState={{ checked: ack }} style={styles.row}>
            <View style={[styles.box, ack && styles.on]} />
            <AppText variant="caption" style={styles.flex}>أُقرّ بأن ابني لائق صحيًا للمشاركة، وسأبلغ المدرسة بأي حالة تستدعي الانتباه.</AppText>
          </Pressable>
          <TextField label="ملاحظة صحية (اختياري)" value={note} onChangeText={setNote} />
        </>
      ) : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
      <View style={styles.row}>
        <View style={styles.flex}><Button title="موافق" onPress={() => void decide("approved")} loading={busy} /></View>
        <View style={styles.flex}><Button title="غير موافق" variant="destructive" onPress={() => void decide("declined")} disabled={busy} /></View>
        <Button title="إلغاء" variant="ghost" onPress={onCancel} />
      </View>
    </View>
  );
};

const timeRange = (e: FamilyEvent) => {
  const s = e.sessions?.[0];
  if (!s) return "";
  return s.ends_at ? `${timeOf(s.starts_at)} – ${timeOf(s.ends_at)}` : timeOf(s.starts_at);
};

const consentNote = (e: FamilyEvent) =>
  e.consent_required ? `موافقة ولي الأمر: ${e.consent ? CONSENT[e.consent.decision] ?? e.consent.decision : "لم ترد بعد"}${e.consent_deadline ? ` · آخر موعد ${schoolTime(e.consent_deadline)}` : ""}` : null;

/** البطاقة المميزة لأقرب فعالية. */
const HeroCard: React.FC<{ e: FamilyEvent; guardian: boolean; registered: boolean; onDone: () => void }> = ({ e, guardian, registered, onDone }) => {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState(false);
  const can = guardian && canConsent(e);
  const first = e.sessions?.[0];
  const note = consentNote(e);
  return (
    <View style={styles.hero}>
      <View style={styles.heroCircle} pointerEvents="none" />
      <View style={styles.heroTop}>
        {first ? <AppText color="#6B7F79" style={styles.heroDate}>{`${weekDay(first.starts_at)} ${dayNum(first.starts_at)} ${monthName(first.starts_at)}`}</AppText> : <View />}
        <View style={styles.heroBadge}><AppText weight="bold" color="#FFFFFF" style={styles.heroBadgeTxt}>فعالية مميزة</AppText></View>
      </View>
      <View style={styles.heroMid}>
        <View style={styles.heroIcon}><Trophy size={30} color="#D97E0F" /></View>
        <View style={styles.heroTexts}>
          <AppText weight="extrabold" color="#0F2A25" style={styles.heroTitle}>{e.title}</AppText>
          <AppText color="#6B7F79" style={styles.heroMeta}>{[e.location, timeRange(e)].filter(Boolean).join(" · ")}</AppText>
        </View>
      </View>
      {registered ? <View style={styles.regPill}><Check size={15} color="#17855E" strokeWidth={3} /><AppText weight="bold" color="#17855E" style={styles.regTxt}>مسجّل</AppText></View> : null}
      {note ? <AppText variant="caption" weight="bold" color={e.consent ? COLORS.primary : "#B45309"}>{note}</AppText> : null}
      {e.status === "cancelled" ? <Notice tone="warning">{`أُلغيت${e.cancel_reason ? `: ${e.cancel_reason}` : ""}`}</Notice> : null}
      {info && e.description ? <AppText variant="caption">{e.description}</AppText> : null}
      {e.description || can ? (
        <View style={styles.heroActions}>
          {e.description ? (
            <Pressable onPress={() => setInfo(!info)} accessibilityRole="button" accessibilityLabel="تفاصيل الفعالية" style={styles.infoBtn}><Info size={22} color="#0F5145" /></Pressable>
          ) : null}
          {can ? <View style={styles.flex}><Button title={e.consent ? "تعديل الموافقة" : "تسجيل المشاركة"} onPress={() => setOpen(!open)} /></View> : null}
        </View>
      ) : null}
      {can && open ? <ConsentForm e={e} onDone={() => { setOpen(false); onDone(); }} onCancel={() => setOpen(false)} /> : null}
    </View>
  );
};

const EventCard: React.FC<{ e: FamilyEvent; idx: number; guardian: boolean; registered: boolean; onDone: () => void }> = ({ e, idx, guardian, registered, onDone }) => {
  const [open, setOpen] = useState(false);
  const can = guardian && canConsent(e);
  const first = e.sessions?.[0];
  const note = consentNote(e);
  return (
    <SCard style={styles.card}>
      <View style={styles.row}>
        {first ? (
          <View style={[styles.date, { backgroundColor: TINTS[idx % TINTS.length]!.bg }]}>
            <AppText weight="extrabold" color={TINTS[idx % TINTS.length]!.fg} style={{ fontSize: 26, lineHeight: 32 }}>{dayNum(first.starts_at)}</AppText>
            <AppText weight="bold" color={TINTS[idx % TINTS.length]!.fg} style={{ fontSize: 13, lineHeight: 18 }}>{monthName(first.starts_at)}</AppText>
          </View>
        ) : null}
        <View style={styles.flex}>
          <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 17, lineHeight: 24 }}>{e.title}</AppText>
          {[e.student, e.location].filter(Boolean).length ? <View style={styles.meta}><MapPin size={16} color="#8A9C96" /><AppText color="#6B7F79" numberOfLines={1} style={styles.metaTxt}>{[e.student, e.location].filter(Boolean).join(" · ")}</AppText></View> : null}
          {first ? <View style={styles.meta}><Clock size={16} color="#8A9C96" /><AppText color="#6B7F79" style={styles.metaTxt}>{timeRange(e)}</AppText></View> : null}
        </View>
        {registered ? (
          <View style={styles.regPill}><Check size={15} color="#17855E" strokeWidth={3} /><AppText weight="bold" color="#17855E" style={styles.regTxt}>مسجّل</AppText></View>
        ) : can ? (
          <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={e.consent ? "تعديل الموافقة" : "سجّل"} style={styles.regBtn}><AppText weight="bold" color="#FFFFFF" style={styles.regBtnTxt}>{e.consent ? "تعديل الموافقة" : "سجّل"}</AppText></Pressable>
        ) : e.status === "cancelled" ? (
          <Pill label={EVT_STATUS[e.status] ?? e.status} tone="danger" />
        ) : null}
      </View>
      {e.sessions && e.sessions.length > 1 ? e.sessions.slice(1).map((s, i) => <AppText key={i} variant="caption">{`${s.title ? `${s.title}: ` : ""}${schoolTime(s.starts_at)}`}</AppText>) : null}
      {e.description ? <AppText variant="caption">{e.description}</AppText> : null}
      {e.conditions ? <AppText variant="micro" color={COLORS.mutedForeground}>{`الشروط: ${e.conditions}`}</AppText> : null}
      {e.status === "cancelled" && e.cancel_reason ? <Notice tone="warning">{`أُلغيت: ${e.cancel_reason}`}</Notice> : null}
      {note ? (
        <AppText variant="caption" weight="bold" color={e.consent ? COLORS.primary : "#B45309"}>{note}</AppText>
      ) : null}
      {can && open ? <ConsentForm e={e} onDone={() => { setOpen(false); onDone(); }} onCancel={() => setOpen(false)} /> : null}
    </SCard>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  list: { gap: SPACING.md },
  chips: { flexDirection: "row", gap: SPACING.sm },
  chip: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 12, borderRadius: 24, backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: "transparent" },
  chipOn: { borderColor: "#0F5145" },
  chipTxt: { fontSize: 14.5, lineHeight: 20 },
  date: { width: 72, height: 78, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaTxt: { fontSize: 13.5, lineHeight: 20, flexShrink: 1 },
  card: { borderRadius: 28, padding: 14, gap: 10 },
  app: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md },
  border: { borderTopWidth: 1, borderTopColor: COLORS.border },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: COLORS.border },
  on: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  hero: { borderRadius: 28, backgroundColor: "#E9F5EE", padding: 18, gap: SPACING.sm, overflow: "hidden" },
  heroCircle: { position: "absolute", top: -70, start: -50, width: 220, height: 220, borderRadius: 110, backgroundColor: "#DDEFE4" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroDate: { fontSize: 13, lineHeight: 18 },
  heroBadge: { backgroundColor: "#0F5145", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  heroBadgeTxt: { fontSize: 12.5, lineHeight: 18 },
  heroMid: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroTexts: { flex: 1, alignItems: "flex-start", gap: 2 },
  heroIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: "#FBEED3", alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 21, lineHeight: 30 },
  heroMeta: { fontSize: 13.5, lineHeight: 20 },
  heroActions: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, marginTop: 4 },
  infoBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  regPill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#DDF3E8", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7, alignSelf: "flex-start" },
  regTxt: { fontSize: 13.5, lineHeight: 18 },
  regBtn: { backgroundColor: "#0F5145", borderRadius: 16, paddingHorizontal: 18, paddingVertical: 10 },
  regBtnTxt: { fontSize: 14, lineHeight: 20 },
});


/* ---------- نسخة الكادر (شاشة 25): الأنشطة والفعاليات مع الفعالية القادمة وبطاقات التواريخ ---------- */
const dateOf = (e: FamilyEvent) => e.sessions[0]?.starts_at ?? "";
const MTINTS = [{ bg: "#FCE4EE", fg: "#C0306C" }, { bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#DDF3E8", fg: "#17855E" }, { bg: "#FBF1CC", fg: "#A16207" }];

export const EventsManage: React.FC<{ onBack?: () => void; previewEvents?: FamilyEvent[] }> = ({ onBack, previewEvents }) => {
  const q = useLoad(fetchEvents, []);
  const [kind, setKind] = useState("all");
  const all = previewEvents ?? q.data?.events ?? [];
  const list = all.filter((e) => kind === "all" || e.kind === kind);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const up = all.filter((e) => dateOf(e).slice(0, 10) >= today);
  const feat = up[0] ?? all[0];
  const chips = [{ key: "all", label: "الكل" }, { key: "exhibition", label: "معارض" }, { key: "competition", label: "مسابقات" }, { key: "general", label: "عامة" }];
  return (
    <SSubPage title="الأنشطة والفعاليات" onBack={() => onBack?.()}>
      <View style={mstyles.headRow}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="رجوع" style={mstyles.addBtn}><ChevronRight size={16} color="#FFFFFF" /></Pressable>
        <AppText weight="extrabold" style={mstyles.headTitle}>إدارة الأنشطة</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="إضافة فعالية" style={mstyles.addBtn}><Plus size={16} color="#FFFFFF" /></Pressable>
      </View>
      {feat ? (
        <View style={mstyles.feat}>
          <View style={mstyles.featTop}>
            <AppText weight="extrabold" style={mstyles.featTitle}>{feat.title}</AppText>
            <View style={mstyles.featDate}><AppText weight="extrabold" style={mstyles.featDateTxt}>{dueLabel(dateOf(feat), Date.now()).label}</AppText></View>
          </View>
          <View style={mstyles.featMeta}>
            <Clock size={12} color="#BCEBE4" /><AppText weight="bold" style={mstyles.featMetaTxt}>{timeOf(dateOf(feat))}</AppText>
            <MapPin size={12} color="#BCEBE4" /><AppText weight="bold" style={mstyles.featMetaTxt}>{feat.location}</AppText>
          </View>
        </View>
      ) : null}
      <View style={mstyles.chipRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="تصفية" style={mstyles.filtBtn}><ChevronLeft size={14} color="#0F5145" /></Pressable>
        {chips.map((c) => (
          <Pressable key={c.key} onPress={() => setKind(c.key)} accessibilityRole="button" accessibilityState={{ selected: kind === c.key }} accessibilityLabel={c.label} style={[mstyles.chip, kind === c.key && mstyles.chipOn]}>
            <AppText weight={kind === c.key ? "extrabold" : "bold"} color={kind === c.key ? "#0F5145" : "#6B7F79"} style={mstyles.chipTxt}>{c.label}</AppText>
          </Pressable>
        ))}
      </View>
      {q.loading && !previewEvents ? <DataState loading /> : null}
      {q.error && !previewEvents ? <DataState error>{errorText(q.error)}</DataState> : null}
      {list.map((e, i) => {
        const t = MTINTS[i % MTINTS.length];
        return (
          <View key={e.id} style={mstyles.card}>
            <View style={mstyles.cardRow}>
              <Pressable accessibilityRole="button" accessibilityLabel="خيارات" style={mstyles.optBtn}><View style={mstyles.optDot} /><View style={mstyles.optDot} /><View style={mstyles.optDot} /></Pressable>
              <View style={mstyles.cardBody}>
                <View style={mstyles.cardHead}>
                  <View style={[mstyles.kindTag, { backgroundColor: t.bg }]}><AppText weight="extrabold" color={t.fg} style={mstyles.kindTxt}>{EVT_KIND[e.kind] ?? e.kind}</AppText></View>
                  <AppText weight="extrabold" style={mstyles.cardTitle}>{e.title}</AppText>
                </View>
                <View style={mstyles.metaRow}><Clock size={11} color="#9DB4AE" /><AppText color="#6B7F79" style={mstyles.meta}>{weekDay(dateOf(e))} {timeOf(dateOf(e))}</AppText></View>
                <View style={mstyles.metaRow}><MapPin size={11} color="#9DB4AE" /><AppText color="#6B7F79" style={mstyles.meta}>{e.location}</AppText></View>
              </View>
              <View style={mstyles.dateBox}>
                <AppText weight="extrabold" color="#0F5145" style={mstyles.dateNum}>{dayNum(dateOf(e))}</AppText>
                <AppText weight="bold" color="#0F5145" style={mstyles.dateMon}>{monthName(dateOf(e))}</AppText>
              </View>
            </View>
          </View>
        );
      })}
    </SSubPage>
  );
};

const mstyles = StyleSheet.create({
  headRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20 },
  headTitle: { flex: 1, fontSize: 16, color: "#0F5145", textAlign: "center" },
  addBtn: { width: 34, height: 34, borderRadius: 12, backgroundColor: "#0F5145", alignItems: "center", justifyContent: "center" },
  feat: { backgroundColor: "#0F5145", borderRadius: 20, padding: 18, marginHorizontal: 20, gap: 10 },
  featTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  featTitle: { flex: 1, fontSize: 15, color: "#FFFFFF" },
  featDate: { backgroundColor: "#FFFFFF", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5 },
  featDateTxt: { fontSize: 10, color: "#0F5145" },
  featMeta: { flexDirection: "row", alignItems: "center", gap: 6 },
  featMetaTxt: { fontSize: 10, color: "#BCEBE4" },
  chipRow: { flexDirection: "row-reverse", alignItems: "center", gap: 8, paddingHorizontal: 20 },
  filtBtn: { width: 34, height: 34, borderRadius: 12, borderWidth: 1, borderColor: "#C9DAD5", backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  chip: { paddingHorizontal: 16, height: 34, borderRadius: 12, borderWidth: 1, borderColor: "#C9DAD5", backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
  chipTxt: { fontSize: 11 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: "#E3EDE9", padding: 18, marginHorizontal: 20 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  dateBox: { width: 70, height: 78, borderRadius: 18, backgroundColor: "#EFF8F5", borderWidth: 1, borderColor: "#D7EBE4", alignItems: "center", justifyContent: "center", gap: 2 },
  dateNum: { fontSize: 24 },
  dateMon: { fontSize: 10 },
  cardBody: { flex: 1, gap: 6 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  kindTag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  kindTxt: { fontSize: 9 },
  cardTitle: { flex: 1, fontSize: 13 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { fontSize: 10 },
  optBtn: { width: 24, alignItems: "center", gap: 4 },
  optDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: "#9DB4AE" },
});
