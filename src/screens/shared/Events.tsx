import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { Check, Clock, Info, MapPin, Plus, Trophy } from "../../lib/icons";
import { DataState, Panel, Pill } from "../../components/StudentKit";
import { SCard, SSection, SSubPage } from "../../components/student/SKit";
import { canConsent, fetchEvents, giveConsent, type FamilyEvent } from "../../api/family";
import { errorText, useLoad } from "../../hooks/useLoad";
import { dueLabel } from "../../lib/studentDay";
import { SPACING } from "../../theme/tokens";
import { tintPair } from "../../theme/palettes";
import { dk } from "../../theme/dk";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { localeOf, useT } from "../../i18n";
import { t as tg } from "../../i18n/pure";
import { lazyRecord } from "../../i18n/lazy";
import { lazyObj } from "../../i18n/lib";
import { ChevronNext, ChevronPrev } from "../../i18n/rtl";

const TINTS = [{ bg: "#DDF3E8", fg: "#17855E" }, { bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#E3ECFF", fg: "#2F5BD3" }, { bg: "#FCE4EE", fg: "#C0306C" }];
const rf = (o: Intl.DateTimeFormatOptions, v: string) => { try { return new Intl.DateTimeFormat(localeOf(undefined, true), { timeZone: "Asia/Riyadh", ...o }).format(new Date(v)); } catch { return ""; } };
const dtFull = (v: string) => rf({ dateStyle: "medium", timeStyle: "short" }, v);
const dayNum = (v: string) => rf({ day: "numeric" }, v);
const monthName = (v: string) => rf({ month: "long" }, v);
const timeOf = (v: string) => rf({ hour: "numeric", minute: "2-digit" }, v);
const weekDay = (v: string) => rf({ weekday: "long" }, v);
const CONSENT = lazyObj<Record<string, string>>(() => ({ approved: tg("wpx.ev.consentApproved"), declined: tg("wpx.ev.consentDeclined") }));
const APP_STATUS: Record<string, string> = lazyRecord("wpx.appStatus", ["new", "review", "info_needed", "accepted", "rejected", "cancelled"]);
const EVT_KIND: Record<string, string> = lazyRecord("wpx.evtKind", ["trip", "general", "course", "exhibition", "competition"]);
const EVT_STATUS: Record<string, string> = lazyRecord("wpx.evtStatus", ["draft", "published", "cancelled", "completed", "archived"]);

type Chip = "all" | "activity" | "event" | "trip";
const chipOf = (k: string): Chip => (k === "trip" ? "trip" : k === "general" || k === "event" ? "event" : "activity");
const CHIP_KEYS: Chip[] = ["all", "activity", "event", "trip"];
const CHIP_LABEL: Record<Chip, string> = { all: "wpx.ev.chipAll", activity: "wpx.ev.chipActivity", event: "wpx.ev.chipEvent", trip: "wpx.ev.chipTrip" };

/** الفعاليات والرحلات والدورات؛ موافقة الرحلات لولي الأمر فقط. */
export const Events: React.FC<{ onBack?: () => void; embedded?: boolean; initialChip?: Chip }> = ({ onBack, embedded, initialChip }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const q = useLoad(fetchEvents, []);
  const [tab, setTab] = useState<"events" | "courses" | "apps">("events");
  const [chip, setChip] = useState<Chip>(initialChip ?? "all");
  const events = q.data?.events ?? [];
  const shown = events.filter((e) => chip === "all" || chipOf(e.kind) === chip);
  const hero = shown[0];
  const rest = shown.slice(1);
  const registered = new Set((q.data?.apps ?? []).map((a) => a.item));
  const extraTabs = [
    ...(q.data?.courses.length ? [{ key: "courses" as const, label: tr("wpx.ev.tabCourses") }] : []),
    ...(q.data?.apps.length ? [{ key: "apps" as const, label: tr("wpx.ev.tabApps") }] : []),
  ];
  const chipBtn = (key: string, label: string, on: boolean, onPress: () => void) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label} style={[s.chip, on && s.chipOn]}>
      <AppText weight={on ? "extrabold" : "bold"} color={on ? t.s.primary : t.x.subtitle} style={s.chipTxt}>{label}</AppText>
    </Pressable>
  );
  const body = (
    <DataState loading={q.loading} error={q.error} onRetry={q.reload}>
      <View style={s.chips}>
        {CHIP_KEYS.map((c) => chipBtn(c, tr(CHIP_LABEL[c]), tab === "events" && chip === c, () => { setTab("events"); setChip(c); }))}
        {extraTabs.map((tb) => chipBtn(tb.key, tb.label, tab === tb.key, () => setTab(tb.key)))}
      </View>
      {tab === "events" ? (
        shown.length ? (
          <View style={s.list}>
            {hero ? <HeroCard e={hero} guardian={!!q.data?.guardian} registered={registered.has(hero.title)} onDone={q.reload} /> : null}
            {rest.length ? <SSection title={tr("wpx.ev.thisMonth")} /> : null}
            {rest.map((e, i) => <EventCard key={`${e.id}-${e.student_id ?? ""}`} idx={i} e={e} guardian={!!q.data?.guardian} registered={registered.has(e.title)} onDone={q.reload} />)}
          </View>
        ) : <DataState empty emptyTitle={tr("wpx.ev.emptyEvents")} />
      ) : null}
      {tab === "courses" ? (
        q.data?.courses.length ? (
          <View style={s.list}>
            {q.data.courses.map((c) => (
              <Panel key={c.id} style={s.card}>
                <AppText variant="bodyStrong" weight="extrabold">{c.title}</AppText>
                <AppText variant="micro" color={t.c.mutedForeground}>{[c.school, c.location, c.trainer].filter(Boolean).join(" · ")}</AppText>
                {c.description ? <AppText variant="caption">{c.description}</AppText> : null}
                {c.sessions?.[0] ? <AppText variant="caption">{tr("wpx.ev.courseStarts", { time: dtFull(c.sessions[0].starts_at) })}</AppText> : null}
                {c.reg_closes ? <AppText variant="micro" color={t.c.mutedForeground}>{tr("wpx.ev.courseRegCloses", { time: dtFull(c.reg_closes) })}</AppText> : null}
              </Panel>
            ))}
          </View>
        ) : <DataState empty emptyTitle={tr("wpx.ev.emptyCourses")} />
      ) : null}
      {tab === "apps" ? (
        q.data?.apps.length ? (
          <Panel style={panelBg(t)}>
            {q.data.apps.map((a, i) => (
              <View key={a.id} style={[s.app, i > 0 && s.border]}>
                <View style={s.flex}>
                  <AppText variant="bodyStrong" numberOfLines={2}>{a.item}</AppText>
                  <AppText variant="micro" color={t.c.mutedForeground}>{`${a.student ?? ""}${a.ref ? ` · ${a.ref}` : ""} · ${dtFull(a.created_at)}`}</AppText>
                </View>
                <Pill label={APP_STATUS[a.status] ?? a.status} tone={a.status === "accepted" ? "success" : a.status === "rejected" ? "danger" : "primary"} />
              </View>
            ))}
          </Panel>
        ) : <DataState empty emptyTitle={tr("wpx.ev.emptyApps")} />
      ) : null}
    </DataState>
  );
  if (embedded) return <View style={s.list}>{body}</View>;
  return <SSubPage title={tr("wpx.ev.title")} subtitle={tr("wpx.ev.subtitle")} onBack={onBack ?? (() => undefined)} refreshing={q.loading} onRefresh={q.reload}>{body}</SSubPage>;
};

/** نموذج موافقة ولي الأمر داخل بطاقة الفعالية. */
const ConsentForm: React.FC<{ e: FamilyEvent; onDone: () => void; onCancel: () => void }> = ({ e, onDone, onCancel }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [ack, setAck] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const decide = async (decision: "approved" | "declined") => {
    setErr(null);
    if (decision === "approved" && e.need_emergency && (!name.trim() || !phone.trim())) return setErr(tr("wpx.ev.errEmergency"));
    if (decision === "approved" && e.need_medical && !ack) return setErr(tr("wpx.ev.errMedical"));
    setBusy(true);
    try { await giveConsent(e, decision, { emergency_name: name, emergency_phone: phone, medical_ack: ack, medical_note: note }); onDone(); } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };
  return (
    <View style={s.list}>
      {e.need_emergency ? <><TextField label={tr("wpx.ev.emName")} value={name} onChangeText={setName} /><TextField label={tr("wpx.ev.emPhone")} value={phone} onChangeText={setPhone} keyboardType="phone-pad" ltr /></> : null}
      {e.need_medical ? (
        <>
          <Pressable onPress={() => setAck(!ack)} accessibilityRole="checkbox" accessibilityState={{ checked: ack }} style={s.row}>
            <View style={[s.box, ack && s.on]} />
            <AppText variant="caption" style={s.flex}>{tr("wpx.ev.medAck")}</AppText>
          </Pressable>
          <TextField label={tr("wpx.ev.medNote")} value={note} onChangeText={setNote} />
        </>
      ) : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
      <View style={s.row}>
        <View style={s.flex}><Button title={tr("wpx.ev.approve")} onPress={() => void decide("approved")} loading={busy} /></View>
        <View style={s.flex}><Button title={tr("wpx.ev.decline")} variant="destructive" onPress={() => void decide("declined")} disabled={busy} /></View>
        <Button title={tr("common.cancel")} variant="ghost" onPress={onCancel} />
      </View>
    </View>
  );
};

const timeRange = (e: FamilyEvent) => {
  const s = e.sessions?.[0];
  if (!s) return "";
  return s.ends_at ? `${timeOf(s.starts_at)} – ${timeOf(s.ends_at)}` : timeOf(s.starts_at);
};

const consentNote = (e: FamilyEvent, tr: (k: string, p?: Record<string, string | number>) => string) => {
  if (!e.consent_required) return null;
  const status = e.consent ? CONSENT[e.consent.decision] ?? e.consent.decision : tr("wpx.ev.consentPending");
  return e.consent_deadline ? tr("wpx.ev.consentStatusDeadline", { status, time: dtFull(e.consent_deadline) }) : tr("wpx.ev.consentStatus", { status });
};

/** البطاقة المميزة لأقرب فعالية. */
const HeroCard: React.FC<{ e: FamilyEvent; guardian: boolean; registered: boolean; onDone: () => void }> = ({ e, guardian, registered, onDone }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState(false);
  const can = guardian && canConsent(e);
  const first = e.sessions?.[0];
  const note = consentNote(e, tr);
  const reg = tintPair(t.isDark, "#DDF3E8", "#17855E");
  return (
    <View style={s.hero}>
      <View style={s.heroCircle} pointerEvents="none" />
      <View style={s.heroTop}>
        {first ? <AppText color={t.x.subtitle} style={s.heroDate}>{`${weekDay(first.starts_at)} ${dayNum(first.starts_at)} ${monthName(first.starts_at)}`}</AppText> : <View />}
        <View style={s.heroBadge}><AppText weight="bold" color="#FFFFFF" style={s.heroBadgeTxt}>{tr("wpx.ev.featured")}</AppText></View>
      </View>
      <View style={s.heroMid}>
        <View style={s.heroIcon}><Trophy size={30} color={t.isDark ? t.s.amber : "#D97E0F"} /></View>
        <View style={s.heroTexts}>
          <AppText weight="extrabold" color={t.x.title} style={s.heroTitle}>{e.title}</AppText>
          <AppText color={t.x.subtitle} style={s.heroMeta}>{[e.location, timeRange(e)].filter(Boolean).join(" · ")}</AppText>
        </View>
      </View>
      {registered ? <View style={[s.regPill, { backgroundColor: reg.bg }]}><Check size={15} color={reg.fg} strokeWidth={3} /><AppText weight="bold" color={reg.fg} style={s.regTxt}>{tr("wpx.ev.registered")}</AppText></View> : null}
      {note ? <AppText variant="caption" weight="bold" color={e.consent ? t.c.primary : t.s.amberText}>{note}</AppText> : null}
      {e.status === "cancelled" ? <Notice tone="warning">{e.cancel_reason ? tr("wpx.ev.cancelledReason", { reason: e.cancel_reason }) : tr("wpx.ev.cancelled")}</Notice> : null}
      {info && e.description ? <AppText variant="caption">{e.description}</AppText> : null}
      {e.description || can ? (
        <View style={s.heroActions}>
          {e.description ? (
            <Pressable onPress={() => setInfo(!info)} accessibilityRole="button" accessibilityLabel={tr("wpx.ev.detailsA11y")} style={s.infoBtn}><Info size={22} color={t.s.primary} /></Pressable>
          ) : null}
          {can ? <View style={s.flex}><Button title={e.consent ? tr("wpx.ev.editConsent") : tr("wpx.ev.register")} onPress={() => setOpen(!open)} /></View> : null}
        </View>
      ) : null}
      {can && open ? <ConsentForm e={e} onDone={() => { setOpen(false); onDone(); }} onCancel={() => setOpen(false)} /> : null}
    </View>
  );
};

const EventCard: React.FC<{ e: FamilyEvent; idx: number; guardian: boolean; registered: boolean; onDone: () => void }> = ({ e, idx, guardian, registered, onDone }) => {
  const tr = useT();
  const t = useTheme(); const s = use_s(t);
  const [open, setOpen] = useState(false);
  const can = guardian && canConsent(e);
  const first = e.sessions?.[0];
  const note = consentNote(e, tr);
  const tint = tintPair(t.isDark, TINTS[idx % TINTS.length]!.bg, TINTS[idx % TINTS.length]!.fg);
  const reg = tintPair(t.isDark, "#DDF3E8", "#17855E");
  return (
    <SCard style={s.card}>
      <View style={s.row}>
        {first ? (
          <View style={[s.date, { backgroundColor: tint.bg }]}>
            <AppText weight="extrabold" color={tint.fg} style={{ fontSize: 26, lineHeight: 32 }}>{dayNum(first.starts_at)}</AppText>
            <AppText weight="bold" color={tint.fg} style={{ fontSize: 13, lineHeight: 18 }}>{monthName(first.starts_at)}</AppText>
          </View>
        ) : null}
        <View style={s.flex}>
          <AppText weight="extrabold" color={t.x.title} style={{ fontSize: 17, lineHeight: 24 }}>{e.title}</AppText>
          {[e.student, e.location].filter(Boolean).length ? <View style={s.meta}><MapPin size={16} color={t.s.muted} /><AppText color={t.x.subtitle} numberOfLines={1} style={s.metaTxt}>{[e.student, e.location].filter(Boolean).join(" · ")}</AppText></View> : null}
          {first ? <View style={s.meta}><Clock size={16} color={t.s.muted} /><AppText color={t.x.subtitle} style={s.metaTxt}>{timeRange(e)}</AppText></View> : null}
        </View>
        {registered ? (
          <View style={[s.regPill, { backgroundColor: reg.bg }]}><Check size={15} color={reg.fg} strokeWidth={3} /><AppText weight="bold" color={reg.fg} style={s.regTxt}>{tr("wpx.ev.registered")}</AppText></View>
        ) : can ? (
          <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={e.consent ? tr("wpx.ev.editConsent") : tr("wpx.ev.signUp")} style={s.regBtn}><AppText weight="bold" color="#FFFFFF" style={s.regBtnTxt}>{e.consent ? tr("wpx.ev.editConsent") : tr("wpx.ev.signUp")}</AppText></Pressable>
        ) : e.status === "cancelled" ? (
          <Pill label={EVT_STATUS[e.status] ?? e.status} tone="danger" />
        ) : null}
      </View>
      {e.sessions && e.sessions.length > 1 ? e.sessions.slice(1).map((s2, i) => <AppText key={i} variant="caption">{`${s2.title ? `${s2.title}: ` : ""}${dtFull(s2.starts_at)}`}</AppText>) : null}
      {e.description ? <AppText variant="caption">{e.description}</AppText> : null}
      {e.conditions ? <AppText variant="micro" color={t.c.mutedForeground}>{tr("wpx.ev.conditions", { conditions: e.conditions })}</AppText> : null}
      {e.status === "cancelled" && e.cancel_reason ? <Notice tone="warning">{tr("wpx.ev.cancelledReason", { reason: e.cancel_reason })}</Notice> : null}
      {note ? (
        <AppText variant="caption" weight="bold" color={e.consent ? t.c.primary : t.s.amberText}>{note}</AppText>
      ) : null}
      {can && open ? <ConsentForm e={e} onDone={() => { setOpen(false); onDone(); }} onCancel={() => setOpen(false)} /> : null}
    </SCard>
  );
};

/** Panel من StudentKit يبقى أبيض في الداكن؛ نغطيه بلون السطح هنا (الفاتح يبقى مطابقًا). */
const panelBg = (t: { isDark: boolean; s: { surface: string; border: string } }) => (t.isDark ? { backgroundColor: t.s.surface, borderColor: t.s.border } : null);

const mk_s = (t: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  list: { gap: SPACING.md },
  chips: { flexDirection: "row", gap: SPACING.sm },
  chip: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 12, borderRadius: 24, backgroundColor: t.s.surface, borderWidth: 1.5, borderColor: "transparent" },
  chipOn: { borderColor: t.s.primary },
  chipTxt: { fontSize: 14.5, lineHeight: 20 },
  date: { width: 72, height: 78, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaTxt: { fontSize: 13.5, lineHeight: 20, flexShrink: 1 },
  card: { borderRadius: 28, padding: 14, gap: 10 },
  app: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md },
  border: { borderTopWidth: 1, borderTopColor: t.c.border },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: t.c.border },
  on: { borderColor: t.c.primary, backgroundColor: t.c.primary },
  hero: { borderRadius: 28, backgroundColor: t.isDark ? t.s.surface : "#E9F5EE", padding: 18, gap: SPACING.sm, overflow: "hidden" },
  heroCircle: { position: "absolute", top: -70, start: -50, width: 220, height: 220, borderRadius: 110, backgroundColor: t.isDark ? t.s.mint : "#DDEFE4" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroDate: { fontSize: 13, lineHeight: 18 },
  heroBadge: { backgroundColor: t.s.primary, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  heroBadgeTxt: { fontSize: 12.5, lineHeight: 18 },
  heroMid: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroTexts: { flex: 1, alignItems: "flex-start", gap: 2 },
  heroIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: t.isDark ? t.s.well : "#FBEED3", alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 21, lineHeight: 30 },
  heroMeta: { fontSize: 13.5, lineHeight: 20 },
  heroActions: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, marginTop: 4 },
  infoBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: t.s.surface, alignItems: "center", justifyContent: "center" },
  regPill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7, alignSelf: "flex-start" },
  regTxt: { fontSize: 13.5, lineHeight: 18 },
  regBtn: { backgroundColor: t.s.primary, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 10 },
  regBtnTxt: { fontSize: 14, lineHeight: 20 },
});
const use_s = (t: Theme) => React.useMemo(() => mk_s(t), [t]);


/* ---------- نسخة الكادر (شاشة 25): الأنشطة والفعاليات مع الفعالية القادمة وبطاقات التواريخ ---------- */
const dateOf = (e: FamilyEvent) => e.sessions[0]?.starts_at ?? "";
const MTINTS = [{ bg: "#FCE4EE", fg: "#C0306C" }, { bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#DDF3E8", fg: "#17855E" }, { bg: "#FBF1CC", fg: "#A16207" }];

export const EventsManage: React.FC<{ onBack?: () => void; previewEvents?: FamilyEvent[] }> = ({ onBack, previewEvents }) => {
  const tr = useT();
  const t = useTheme(); const m = use_m(t);
  const q = useLoad(fetchEvents, []);
  const [kind, setKind] = useState("all");
  const all = previewEvents ?? q.data?.events ?? [];
  const list = all.filter((e) => kind === "all" || e.kind === kind);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const up = all.filter((e) => dateOf(e).slice(0, 10) >= today);
  const feat = up[0] ?? all[0];
  const chips = [{ key: "all", label: tr("wpx.ev.chipAll") }, { key: "exhibition", label: tr("wpx.ev.chipExhibition") }, { key: "competition", label: tr("wpx.ev.chipCompetition") }, { key: "general", label: tr("wpx.ev.chipGeneral") }];
  return (
    <ScrollView style={m.flex} contentContainerStyle={m.page}>
      <View style={m.headRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("wpx.ev.addA11y")} style={m.addBtn}><Plus size={18} color="#FFFFFF" /></Pressable>
        <View style={m.headCard}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr("common.back")} style={m.backBtn}><ChevronPrev size={18} color={t.s.primary} /></Pressable>
          <View style={m.headTxt}>
            <AppText weight="extrabold" color={t.x.title} style={m.headTitle}>{tr("wpx.ev.title")}</AppText>
            <AppText color={t.x.subtitle} style={m.headSub}>{tr("wpx.ev.mSubtitle")}</AppText>
          </View>
        </View>
      </View>
      {feat ? (
        <View style={m.feat}>
          <View style={m.featTile}><Trophy size={26} color={t.isDark ? t.s.amber : "#D97E0F"} /></View>
          <View style={m.featBody}>
            <AppText color={t.x.subtitle} style={m.featKick}>{tr("wpx.ev.nextEvent", { label: dueLabel(dateOf(feat), Date.now()).label })}</AppText>
            <AppText weight="extrabold" color={t.x.title} style={m.featTitle}>{feat.title}</AppText>
            <AppText color={t.x.subtitle} style={m.featMeta}>{weekDay(dateOf(feat))} {dayNum(dateOf(feat))} {monthName(dateOf(feat))} · {timeOf(dateOf(feat))}</AppText>
          </View>
        </View>
      ) : null}
      <View style={m.chipRow}>
        {chips.map((c) => (
          <Pressable key={c.key} onPress={() => setKind(c.key)} accessibilityRole="button" accessibilityState={{ selected: kind === c.key }} accessibilityLabel={c.label} style={[m.chip, kind === c.key && m.chipOn]}>
            <AppText weight={kind === c.key ? "extrabold" : "bold"} color={kind === c.key ? t.x.title : t.x.subtitle} style={m.chipTxt}>{c.label}</AppText>
          </Pressable>
        ))}
      </View>
      <View style={m.secRow}><View style={m.secBar} /><AppText weight="extrabold" color={t.x.title} style={m.secTitle}>{tr("wpx.ev.upcoming")}</AppText></View>
      {q.loading && !previewEvents ? <DataState loading /> : null}
      {q.error && !previewEvents ? <DataState error>{errorText(q.error)}</DataState> : null}
      {list.map((e, i) => {
        const tn = tintPair(t.isDark, MTINTS[i % MTINTS.length]!.bg, MTINTS[i % MTINTS.length]!.fg);
        return (
          <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={e.title} style={m.card}>
            <View style={m.cardBody}>
              <AppText weight="extrabold" color={t.x.title} style={m.cardTitle}>{e.title}</AppText>
              <AppText color={t.x.subtitle} style={m.cardSub}>{EVT_KIND[e.kind] ?? e.kind} · {e.location}</AppText>
            </View>
            <View style={[m.dateBox, { backgroundColor: tn.bg, borderColor: tn.bg }]}>
              <AppText weight="extrabold" color={tn.fg} style={m.dateNum}>{dayNum(dateOf(e))}</AppText>
              <AppText weight="bold" color={tn.fg} style={m.dateMon}>{monthName(dateOf(e))}</AppText>
            </View>
            <ChevronNext size={18} color={t.s.muted} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const mk_m = (t: Theme) => StyleSheet.create({
  flex: { flex: 1, backgroundColor: t.s.canvas },
  page: { padding: 16, gap: 14 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  addBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: t.s.primary, alignItems: "center", justifyContent: "center" },
  headCard: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: t.s.surface, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  headTxt: { flex: 1, gap: 2 },
  headTitle: { fontSize: 16 },
  headSub: { fontSize: 10 },
  feat: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: t.isDark ? t.s.surface : "#EFF6F3", borderRadius: 22, padding: 16 },
  featTile: { width: 60, height: 60, borderRadius: 18, backgroundColor: t.isDark ? t.s.well : "#FBEFD3", alignItems: "center", justifyContent: "center" },
  featBody: { flex: 1, gap: 3 },
  featKick: { fontSize: 10 },
  featTitle: { fontSize: 17 },
  featMeta: { fontSize: 11 },
  chipRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1.5, borderColor: "transparent" },
  chipOn: { borderColor: t.x.title, backgroundColor: t.s.surface },
  chipTxt: { fontSize: 12 },
  secRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 4 },
  secBar: { width: 4, height: 18, borderRadius: 2, backgroundColor: dk(t, "#0F8B7A", "bg") },
  secTitle: { fontSize: 15 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: t.s.surface, borderRadius: 22, padding: 16 },
  cardBody: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 14 },
  cardSub: { fontSize: 11 },
  dateBox: { width: 62, height: 70, borderRadius: 18, borderWidth: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  dateNum: { fontSize: 22 },
  dateMon: { fontSize: 10 },
});
const use_m = (t: Theme) => React.useMemo(() => mk_m(t), [t]);
