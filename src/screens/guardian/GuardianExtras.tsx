import React, { useEffect, useState } from "react";
import { FamilyGifted } from "../staff/care/StaffGifted";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, Button, Notice, TextField } from "../../components/ui";
import { DataState, Panel, Pill } from "../../components/StudentKit";
import {
  ackCircular, createFamilyRequest, createVisit, fetchCirculars, fetchFamilyRequests, fetchSlots, fetchVisits, needsAck, openCircular,
  REQ_KIND, REQ_STATUS, VISIT_STATUS, visitAction, visitActions, type Circular, type FamilyRequest, type Visit,
} from "../../api/family";
import { fetchOverview, type FamilyChild } from "../../api/student";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { daysAgo, riyadhToday, schoolDate, schoolTime } from "../../lib/studentData";
import { CalendarCheck, CalendarDays, Check, Clock, CreditCard, DoorOpen, Download, FileText, Info, Megaphone, Plus, School, Send, Users, Wallet } from "../../lib/icons";
import { SBadge, SChips, SSection, SWell } from "../../components/student/SKit";
import { G as G0, GAvatar, GCta, GHeader, GKids, GPill, GSection, GTONE, GWell, type GTone } from "../../components/guardian/GSub";
import { COLORS, SPACING } from "../../theme/tokens";
import { t as tt } from "../../i18n";
import { getLang, localeOf } from "../../i18n/core";
import { lazy } from "../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
import { ChevronPrev } from "../../i18n/rtl";
const lz = (o: Intl.DateTimeFormatOptions) => { let l = ""; let f: Intl.DateTimeFormat | null = null; return () => { const c = getLang(); if (c !== l) { l = c; try { f = new Intl.DateTimeFormat(localeOf(c, true), o); } catch { f = null; } } return f; }; };
const dmFmt = lz({ timeZone: "Asia/Riyadh", day: "numeric", month: "long" });
const wdFmt = lz({ timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" });
const dayMonth = (v: string) => { const d = new Date(v); return dmFmt() && !Number.isNaN(d.getTime()) ? dmFmt()!.format(d) : schoolDate(v); };
const weekDay = (v: string) => { const d = new Date(v.length === 10 ? `${v}T12:00:00+03:00` : v); return wdFmt() && !Number.isNaN(d.getTime()) ? wdFmt()!.format(d) : schoolDate(v); };
const riyadhDay = (v: string) => { try { return new Date(v).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }); } catch { return v.slice(0, 10); } };
const mer = (t: string) => { const h = Number.parseInt(t, 10); return `${h % 12 || 12}:${t.slice(3, 5)} ${h < 12 ? tt("gExtras.1") : tt("gExtras.2")}`; };
const WK = lazy(() => ([tt("gExtras.3"), tt("gExtras.4"), tt("gExtras.5"), tt("gExtras.6"), tt("gExtras.7"), tt("gExtras.8"), tt("gExtras.9")]));
const wk = (d: string) => WK[new Date(d + "T00:00:00Z").getUTCDay()] ?? "";
const wdOnly = lz({ timeZone: "Asia/Riyadh", weekday: "long" });
const hmFmt = lz({ timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit", hour12: true });
const hm = (v: string) => { const d = new Date(v); return hmFmt() && !Number.isNaN(d.getTime()) ? hmFmt()!.format(d) : ""; };
const wdDay = (v: string) => { const d = new Date(v.length === 10 ? `${v}T12:00:00+03:00` : v); return wdOnly() && dmFmt() && !Number.isNaN(d.getTime()) ? `${wdOnly()!.format(d)} ${dmFmt()!.format(d)}` : weekDay(v); };

/* ---------- التعاميم ---------- */
const isUnreadCirc = (c: Circular, me: string | null) => !!c.circular_recipients?.find((x) => x.user_id === me && !x.opened_at);
export const Circulars: React.FC<{ onOpen?: (c: Circular, me: string | null) => void }> = ({ onOpen }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); 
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
    <DataState loading={q.loading} error={q.error} empty={!rows.length} emptyTitle={tt("gExtras.10")} onRetry={q.reload}>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <SChips lg label={tt("gExtras.11")} value={flt} onChange={setFlt} items={[
        { key: "all", label: tt("gExtras.12"), count: rows.length || undefined },
        { key: "unread", label: tt("gExtras.13"), count: rows.filter((c) => isUnreadCirc(c, me)).length || undefined },
        { key: "imp", label: tt("gExtras.14") }]} />
      <SSection title={tt("gExtras.15")} />
      <View style={[styles.list, { gap: SPACING.lg }]}>
        {rows.filter((c) => flt === "all" || (flt === "unread" ? isUnreadCirc(c, me) : needsAck(c, me))).map((c) => {
          const unread = isUnreadCirc(c, me);
          const need = needsAck(c, me);
          return (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.title} onPress={() => show(c)}>
            <Panel style={[styles.card, { borderRadius: 24, gap: SPACING.sm, paddingVertical: SPACING.lg }]}>
              <View style={styles.row}>
                <SWell icon={Megaphone} tone={need ? "amber" : "mint"} size={52} />
                <View style={[styles.flex, { gap: 2 }]}>
                  <AppText weight="extrabold" style={{ fontSize: 16, lineHeight: 24 }}>{c.title}</AppText>
                  <AppText color={COLORS.mutedForeground} style={{ fontSize: 12, lineHeight: 18 }}>{tt("gExtras.16", { v0: dayMonth(c.published_at ?? c.created_at) })}</AppText>
                </View>
                {unread ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dk(th, "#1FA67A", "bg") }} /> : null}
              </View>
              <AppText color={COLORS.mutedForeground} numberOfLines={open === c.id ? undefined : 2} style={{ fontSize: 13.5, lineHeight: 22 }}>{c.body ?? ""}</AppText>
              {need ? <View style={{ flexDirection: "row", justifyContent: "flex-end" }}><SBadge label={tt("gExtras.17")} tone="danger" icon={Info} /></View> : null}
              {open === c.id && need && !onOpen ? <Button title={tt("gExtras.18")} onPress={() => void ack(c)} /> : null}
            </Panel>
            </Pressable>
          );
        })}
      </View>
    </DataState>
  );
};

/* تفاصيل التعميم كصفحة مستقلة (موك أب 57b). المرفقات ورقم التعميم لا يوجد لهما حقل بيانات بعد. */
export const CircularDetail: React.FC<{ c: Circular; me: string | null; onBack?: () => void; onAcked?: () => void }> = ({ c, me, onBack, onAcked }) => { const th = useTheme(); const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); 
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
          <Pressable accessibilityRole="button" accessibilityLabel={tt("gExtras.19")} onPress={onBack} hitSlop={8}><ChevronPrev size={24} color={(th.isDark ? th.x.title : "#0F2A25")} /></Pressable>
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
          {imp ? <SBadge label={tt("gExtras.17")} tone="danger" icon={Info} /> : null}
          <SBadge label={tt("gExtras.20")} tone="mint" icon={School} />
          <SBadge label={tt("gExtras.21")} tone="blue" icon={Users} />
        </View>
      </Panel>
      <Panel style={[styles.card, { borderRadius: 28 }]}>
        <AppText weight="medium" style={{ fontSize: 14.5, lineHeight: 26 }}>{c.body ?? ""}</AppText>
      </Panel>
      {need ? <Button title={tt("gExtras.18")} icon={Check} onPress={() => void ack()} /> : null}
      {!need ? <Button title={tt("gExtras.22")} icon={Check} onPress={() => undefined} accessibilityHint={tt("gExtras.23")} /> : null}
    </View>
  );
};

/* ---------- طلبات ولي الأمر (التصميم 53) ---------- */
const reqClass = (s: string) => (s === "accepted" ? "accepted" : s === "rejected" ? "rejected" : "review") as "accepted" | "rejected" | "review";
const REQ_TONE: Record<string, GTone> = { review: GTONE.amber, accepted: GTONE.mint, rejected: GTONE.danger };
const reqIcon = (kind: string) => (kind === "leave" ? CalendarDays : kind === "early_leave" ? DoorOpen : FileText);
const QUICK: { k: string; label: string; icon: typeof CalendarDays; tone: GTone }[] = lazy(() => ([
  { k: "leave", label: tt("gExtras.24"), icon: CalendarDays, tone: GTONE.amber },
  { k: "early_leave", label: tt("gExtras.25"), icon: DoorOpen, tone: GTONE.teal },
  { k: "other", label: tt("gExtras.26"), icon: FileText, tone: GTONE.blue },
]));
const KIND_LABEL: Record<string, string> = lazy(() => ({ leave: tt("gExtras.24"), early_leave: tt("gExtras.25"), other: tt("gExtras.27") }));

const reqWhen = (r: FamilyRequest) => {
  if (r.date_from) {
    if (r.date_to && r.date_to !== r.date_from) return `${Number(r.date_from.slice(8, 10))} - ${dayMonth(r.date_to)}`;
    return wdDay(r.date_from);
  }
  if (r.body) return r.body;
  return wdDay(r.created_at);
};
const reqSent = (r: FamilyRequest) => (riyadhDay(r.created_at) === riyadhToday() ? tt("gExtras.28", { v0: hm(r.created_at) }) : tt("gExtras.29", { v0: dayMonth(r.created_at) }));

export type FamPreview = { rows?: FamilyRequest[]; form?: boolean; kind?: string; body?: string };

export const FamilyRequests: React.FC<{ kids: FamilyChild[]; onBack: () => void; preview?: FamPreview }> = ({ kids, onBack, preview }) => { const th = useTheme(); const G = { primary: th.isDark ? th.x.link : G0.primary, canvas: th.isDark ? th.s.canvas : G0.canvas, ink: th.isDark ? th.s.ink : G0.ink, muted: th.isDark ? th.s.text2 : G0.muted, faint: th.isDark ? th.s.muted : G0.faint, hairline: th.isDark ? th.s.hairline : G0.hairline, mintWell: th.isDark ? th.s.mint : G0.mintWell, bar: th.isDark ? "#2FBF8F" : G0.bar }; const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); 
  const { active } = useAuth();
  const q = useLoad(() => fetchFamilyRequests(active?.orgId ?? ""), [active?.orgId]);
  const [form, setForm] = useState(!!preview?.form);
  const [kid, setKid] = useState(kids[0]?.student_id ?? "");
  const [kind, setKind] = useState(preview?.kind ?? "leave");
  const [body, setBody] = useState(preview?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const rows = preview?.rows ?? q.data ?? [];
  const counts: Record<string, number> = { review: 0, accepted: 0, rejected: 0 };
  for (const r of rows) counts[reqClass(r.status)]! += 1;
  const submit = async () => {
    setBusy(true); setMsg(null);
    try { await createFamilyRequest(kid, kind, body.trim()); setMsg({ tone: "success", text: tt("gExtras.30") }); setForm(false); setBody(""); q.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <View style={styles.screen}>
      <GHeader title={form ? tt("gExtras.31") : tt("gExtras.32")} subtitle={form ? tt("gExtras.33") : tt("gExtras.34")} onBack={() => (form && !preview?.form ? setForm(false) : onBack())} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        {form ? (
          <>
            <AppText weight="bold" color={G.ink} style={styles.label}>{tt("gExtras.35")}</AppText>
            <GKids kids={kids.map((k) => ({ id: k.student_id, name: k.student ?? "" }))} value={kid} onChange={setKid} />
            <AppText weight="bold" color={G.ink} style={styles.label}>{tt("gExtras.36")}</AppText>
            <View style={styles.kinds}>
              {QUICK.map((t) => {
                const on = kind === t.k;
                return (
                  <Pressable key={t.k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setKind(t.k)}
                    style={[styles.kindChip, on && styles.kindChipOn]}>
                    {on ? <t.icon size={17} color={G.primary} /> : null}
                    <AppText weight={on ? "extrabold" : "semibold"} color={on ? G.primary : G.ink} style={{ fontSize: 14 }}>{KIND_LABEL[t.k] ?? t.label}</AppText>
                  </Pressable>
                );
              })}
            </View>
            <AppText weight="bold" color={G.ink} style={styles.label}>{tt("gExtras.37")}</AppText>
            <TextField label="" value={body} onChangeText={setBody} multiline maxLength={4000}
              colors={{ inputBackground: (th.isDark ? th.s.surface : "#FFFFFF"), border: dk(th, "#E7F0EB", "line"), foreground: G.ink, mutedForeground: G.faint }}
              inputStyle={{ borderRadius: 20, minHeight: 120, textAlignVertical: "top", paddingTop: 16, fontSize: 14, lineHeight: 24 }} />
          </>
        ) : (
          <>
            <View style={styles.hero}>
              <View style={styles.heroRow}>
                <View style={styles.flex}>
                  <AppText weight="extrabold" color={G.ink} style={{ fontSize: 18, lineHeight: 26 }}>{tt("gExtras.31")}</AppText>
                  <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tt("gExtras.38")}</AppText>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={tt("gExtras.31")} disabled={!kids.length} onPress={() => setForm(true)} style={styles.plus}>
                  <Plus size={28} color={dk(th, "#FFFFFF", "fg")} />
                </Pressable>
              </View>
              <View style={styles.tiles}>
                {QUICK.map((t) => (
                  <Pressable key={t.k} accessibilityRole="button" disabled={!kids.length} onPress={() => { setKind(t.k); setForm(true); }} style={styles.tile}>
                    <GWell icon={t.icon} tone={t.tone} size={56} />
                    <AppText weight="bold" color={G.ink} align="center" style={{ fontSize: 13, lineHeight: 18 }}>{t.label}</AppText>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={styles.stats}>
              {([["review", tt("gExtras.39"), dk(th, "#C2610C", "fg")], ["accepted", tt("gExtras.40"), (th.isDark ? th.x.link : "#0F5145")], ["rejected", tt("gExtras.41"), dk(th, "#C93B33", "fg")]] as const).map(([st, label, color]) => (
                <View key={st} style={styles.stat}>
                  <AppText weight="extrabold" color={color} style={{ fontSize: 24, lineHeight: 32 }}>{String(counts[st])}</AppText>
                  <AppText weight="semibold" color={G.muted} style={{ fontSize: 12, lineHeight: 18 }}>{label}</AppText>
                </View>
              ))}
            </View>
            <GSection title={tt("gExtras.42")} />
            <DataState loading={q.loading && !preview?.rows && !q.data} error={preview?.rows ? false : q.error} empty={!rows.length} emptyTitle={tt("gExtras.43")} onRetry={q.reload}>
              <View style={styles.group}>
                {rows.map((r, i) => {
                  const cls = reqClass(r.status);
                  return (
                    <View key={r.id} style={[styles.reqRow, i > 0 && styles.sep]}>
                      <GWell icon={reqIcon(r.kind)} tone={REQ_TONE[cls]!} size={52} />
                      <View style={styles.flex}>
                        <AppText weight="extrabold" color={G.ink} numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{r.title ?? REQ_KIND[r.kind] ?? r.kind}</AppText>
                        <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 18 }}>{`${(r.students?.full_name ?? "").split(/\s+/)[0]} · ${reqWhen(r)}`}</AppText>
                        <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 18 }}>{reqSent(r)}</AppText>
                        {r.response ? <AppText variant="caption" style={styles.note}>{tt("gExtras.44", { response: r.response })}</AppText> : null}
                        {r.rejection_reason ? <AppText variant="caption" color={COLORS.destructive}>{tt("gExtras.45", { rejection_reason: r.rejection_reason })}</AppText> : null}
                      </View>
                      <GPill label={REQ_STATUS[r.status] ?? tt("gExtras.39")} tone={REQ_TONE[cls]!} />
                    </View>
                  );
                })}
              </View>
            </DataState>
          </>
        )}
      </ScrollView>
      {form
        ? <GCta title={tt("gExtras.46")} icon={Send} onPress={() => void submit()} loading={busy} disabled={!kid || body.trim().length < 3} />
        : <GCta title={tt("gExtras.31")} icon={Plus} onPress={() => setForm(true)} disabled={!kids.length} />}
    </View>
  );
};

/* ---------- الزيارات (التصميم 54) ---------- */
export type VisitTeacher = { id: string; name: string; subject: string; tone: GTone };
export type VisitPreview = { visits?: Visit[]; teachers?: VisitTeacher[]; teacher?: string; day?: string; time?: string; details?: string };

const visitBadge = (v: Visit): { label: string; tone: GTone } =>
  v.status === "confirmed" || v.status === "completed"
    ? { label: tt("gExtras.47"), tone: GTONE.mint }
    : ["rejected", "cancelled", "no_show", "expired"].includes(v.status)
      ? { label: VISIT_STATUS[v.status] ?? v.status, tone: GTONE.danger }
      : { label: VISIT_STATUS[v.status] ?? v.status, tone: GTONE.amber };

export const Visits: React.FC<{ kids: FamilyChild[]; onBack: () => void; preview?: VisitPreview }> = ({ kids, onBack, preview }) => { const th = useTheme(); const G = { primary: th.isDark ? th.x.link : G0.primary, canvas: th.isDark ? th.s.canvas : G0.canvas, ink: th.isDark ? th.s.ink : G0.ink, muted: th.isDark ? th.s.text2 : G0.muted, faint: th.isDark ? th.s.muted : G0.faint, hairline: th.isDark ? th.s.hairline : G0.hairline, mintWell: th.isDark ? th.s.mint : G0.mintWell, bar: th.isDark ? "#2FBF8F" : G0.bar }; const styles = React.useMemo(() => mk_styles(th), [th]); 
  const { active } = useAuth();
  const q = useLoad(() => fetchVisits(active?.schoolId ?? ""), [active?.schoolId]);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const visits = preview?.visits ?? q.data ?? [];
  const act = async (v: Visit, a: "confirm" | "decline" | "cancel", why?: string) => {
    setMsg(null);
    try { await visitAction(v, a, why); q.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); q.reload(); }
  };
  void act; void visitActions;
  return (
    <View style={styles.screen}>
      <GHeader title={tt("gExtras.48")} subtitle={tt("gExtras.49")} onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <DataState loading={q.loading && !preview?.visits && !q.data} error={preview?.visits ? false : q.error} empty={false} onRetry={q.reload}>
          {visits.length ? (
            <>
              <GSection title={tt("gExtras.50")} />
              {visits.map((v) => {
                const b = visitBadge(v);
                const date = v.conf_date ?? v.slot_date;
                const time = v.conf_time ?? v.slot_time;
                return (
                  <View key={v.id} style={styles.visitCard}>
                    <View style={styles.row}>
                      <GAvatar letter={(v.host ?? v.student ?? tt("gExtras.51")).trim().slice(0, 1)} tone={GTONE.amber} size={60} />
                      <View style={styles.flex}>
                        <AppText weight="extrabold" color={G.ink} style={{ fontSize: 16, lineHeight: 23 }}>{v.host ?? tt("gExtras.52", { v0: v.student ?? "" })}</AppText>
                        <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 18 }}>{[v.host_subject ? tt("gExtras.53", { host_subject: v.host_subject }) : null, v.student ? v.student.split(/\s+/)[0] : null].filter(Boolean).join(" · ")}</AppText>
                      </View>
                      <View style={[styles.badgeRow, { backgroundColor: b.tone.bg }]}>
                        {v.status === "confirmed" || v.status === "completed" ? <Check size={12} color={b.tone.fg} /> : null}
                        <AppText weight="bold" color={b.tone.fg} style={{ fontSize: 11.5, lineHeight: 16 }}>{b.label}</AppText>
                      </View>
                    </View>
                    <View style={styles.chipsRow}>
                      <View style={styles.infoChip}>
                        <CalendarDays size={17} color={G.primary} />
                        <AppText weight="bold" color={G.ink} style={{ fontSize: 13 }}>{wdDay(date)}</AppText>
                      </View>
                      <View style={styles.infoChip}>
                        <Clock size={17} color={G.primary} />
                        <AppText weight="bold" color={G.ink} style={{ fontSize: 13 }}>{mer(String(time).slice(0, 5))}</AppText>
                      </View>
                    </View>
                  </View>
                );
              })}
            </>
          ) : null}
          <GSection title={tt("gExtras.54")} />
          <VisitForm kids={kids} preview={preview} onDone={() => { setMsg({ tone: "success", text: tt("gExtras.55") }); q.reload(); }} />
        </DataState>
      </ScrollView>
    </View>
  );
};

const VisitForm: React.FC<{ kids: FamilyChild[]; preview?: VisitPreview; onDone: () => void }> = ({ kids, preview, onDone }) => { const th = useTheme(); const G = { primary: th.isDark ? th.x.link : G0.primary, canvas: th.isDark ? th.s.canvas : G0.canvas, ink: th.isDark ? th.s.ink : G0.ink, muted: th.isDark ? th.s.text2 : G0.muted, faint: th.isDark ? th.s.muted : G0.faint, hairline: th.isDark ? th.s.hairline : G0.hairline, mintWell: th.isDark ? th.s.mint : G0.mintWell, bar: th.isDark ? "#2FBF8F" : G0.bar }; const styles = React.useMemo(() => mk_styles(th), [th]); 
  const [kid] = useState(kids[0]?.student_id ?? "");
  const school = kids.find((k) => k.student_id === kid)?.school_id ?? "";
  const slots = useLoad(() => (school ? fetchSlots(school, riyadhToday(), daysAgo(-42)) : Promise.resolve([])), [school]);
  const [teacher, setTeacher] = useState(preview?.teacher ?? preview?.teachers?.[0]?.id ?? "");
  const [day, setDay] = useState(preview?.day ?? "");
  const [time, setTime] = useState(preview?.time ?? "");
  const [details, setDetails] = useState(preview?.details ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (!preview?.day) { setDay(""); setTime(""); } }, [school]);
  const save = async () => {
    setBusy(true); setErr(null);
    try { await createVisit({ student: kid, reason: "academic", details: details.trim(), date: day, time }); onDone(); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  const teachers = preview?.teachers ?? [];
  const allDay = [...new Set((slots.data ?? []).map((x) => x.day))].slice(0, 5);
  return (
    <View style={{ gap: SPACING.md }}>
      {teachers.length ? (
        <>
          <AppText weight="bold" color={G.ink} style={styles.label}>{tt("gExtras.56")}</AppText>
          <View style={styles.teachers}>
            {teachers.map((t) => {
              const on = teacher === t.id;
              return (
                <Pressable key={t.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setTeacher(t.id)}
                  style={[styles.teacherCard, on && styles.teacherOn]}>
                  <GAvatar letter={t.name.trim().slice(0, 1)} tone={t.tone} size={56} />
                  <AppText weight="extrabold" color={G.ink} align="center" style={{ fontSize: 13.5, lineHeight: 19 }}>{t.name.split(/\s+/)[0]}</AppText>
                  <AppText color={G.muted} align="center" style={{ fontSize: 11, lineHeight: 16 }}>{t.subject}</AppText>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
      <AppText weight="bold" color={G.ink} style={styles.label}>{tt("gExtras.57")}</AppText>
      <DataState loading={slots.loading} error={slots.error} empty={!allDay.length} emptyTitle={tt("gExtras.58")} onRetry={slots.reload}>
        <View style={styles.days}>
          {allDay.map((d) => {
            const on = day === d;
            return (
              <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setDay(d); setTime(""); }}
                style={[styles.dayBox, on && styles.dayOn]}>
                <AppText color={on ? dk(th, "#FFFFFF", "fg") : G.muted} style={{ fontSize: 12, lineHeight: 18 }}>{wk(d)}</AppText>
                <AppText weight="extrabold" color={on ? dk(th, "#FFFFFF", "fg") : G.ink} style={{ fontSize: 20, lineHeight: 28 }}>{Number(d.slice(8))}</AppText>
              </Pressable>
            );
          })}
        </View>
        {day ? (
          <>
            <AppText weight="bold" color={G.ink} style={styles.label}>{tt("gExtras.59")}</AppText>
            <View style={styles.slotsWrap}>
              {(slots.data ?? []).filter((x) => x.day === day).map((x) => {
                const on = time === x.at;
                return (
                  <Pressable key={x.at} disabled={!x.free} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !x.free }}
                    onPress={() => setTime(x.at)} style={[styles.slot, on && styles.dayOn, !x.free && styles.slotOff]}>
                    <AppText weight="extrabold" color={on ? dk(th, "#FFFFFF", "fg") : (th.isDark ? th.x.title : "#0F2A25")} style={[{ fontSize: 14 }, !x.free && { textDecorationLine: "line-through", color: dk(th, "#9AAAA5", "fg") }]}>{mer(String(x.at))}</AppText>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </DataState>
      <AppText weight="bold" color={G.ink} style={styles.label}>{tt("gExtras.60")}</AppText>
      <TextField label="" value={details} onChangeText={setDetails}
        colors={{ inputBackground: (th.isDark ? th.s.surface : "#FFFFFF"), border: dk(th, "#E7F0EB", "line"), foreground: G.ink, mutedForeground: G.faint }}
        inputStyle={{ borderRadius: 18, fontSize: 14 }} />
      {err ? <Notice tone="error">{err}</Notice> : null}
      <View style={{ height: 8 }} />
      <GCta title={tt("gExtras.61")} icon={CalendarCheck} onPress={() => void save()} loading={busy} disabled={!kid || !day || !time} />
    </View>
  );
};

/* ---------- البيانات المالية للابن (التصميم 56) ---------- */
export type FinPreview = { kids?: { id: string; name: string }[] };

const acadYear = () => {
  const now = new Date();
  const y = Number(now.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh", year: "numeric" }));
  const m = Number(now.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh", month: "numeric" }));
  return m >= 8 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
};
const money = (n: number) => Number(n ?? 0).toLocaleString("en-US");

export const ChildFinance: React.FC<{ studentId: string; name: string; onBack: () => void; kids?: { id: string; name: string }[]; onSwitch?: (id: string) => void }> = ({ studentId, name, onBack, kids, onSwitch }) => { const th = useTheme(); const G = { primary: th.isDark ? th.x.link : G0.primary, canvas: th.isDark ? th.s.canvas : G0.canvas, ink: th.isDark ? th.s.ink : G0.ink, muted: th.isDark ? th.s.text2 : G0.muted, faint: th.isDark ? th.s.muted : G0.faint, hairline: th.isDark ? th.s.hairline : G0.hairline, mintWell: th.isDark ? th.s.mint : G0.mintWell, bar: th.isDark ? "#2FBF8F" : G0.bar }; const COLORS = th.c; const styles = React.useMemo(() => mk_styles(th), [th]); 
  const q = useLoad(() => fetchOverview(studentId), [studentId]);
  const f = q.data?.finance;
  const paid = (f?.payments ?? []).reduce((a, p) => a + Number(p.amount || 0), 0);
  const balance = Number(f?.balance ?? 0);
  const total = paid + balance;
  const dueInst = (f?.installments ?? []).find((i) => !i.paid_at);
  return (
    <View style={styles.screen}>
      <GHeader title={tt("gExtras.62")} subtitle={tt("gExtras.63", { v0: name.split(/\s+/)[0], v1: acadYear() })} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        {kids && kids.length > 1 ? <GKids kids={kids} value={studentId} onChange={(id) => onSwitch?.(id)} /> : null}
        <DataState loading={q.loading} error={q.error} empty={!f} emptyTitle={tt("gExtras.64")} onRetry={q.reload}>
          {f && !f.linked ? <Notice tone="info">{tt("gExtras.65")}</Notice> : null}
          {f?.linked ? (
            <View style={styles.finHero}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText weight="semibold" color={G.muted} style={{ fontSize: 13, lineHeight: 19 }}>{tt("gExtras.66")}</AppText>
                </View>
                {f.due ? (
                  <View style={[styles.badgeRow, { backgroundColor: GTONE.amber.bg }]}>
                    <Clock size={12} color={GTONE.amber.fg} />
                    <AppText weight="bold" color={GTONE.amber.fg} style={{ fontSize: 11.5, lineHeight: 16 }}>{tt("gExtras.67", { v0: dayMonth(f.due) })}</AppText>
                  </View>
                ) : null}
              </View>
              <View style={[styles.row, { gap: 6 }]}>
                <AppText weight="extrabold" color={G.ink} style={{ fontSize: 32, lineHeight: 42 }}>{money(balance)}</AppText>
                <AppText weight="bold" color={G.muted} style={{ fontSize: 14, lineHeight: 42 }}>{f.currency ?? tt("gExtras.68")}</AppText>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: total > 0 ? `${Math.min(100, Math.round((paid / total) * 100))}%` : "0%" }]} />
              </View>
              <View style={styles.row}>
                <AppText weight="semibold" color={G.ink} style={[styles.flex, { fontSize: 12.5 }]}>{tt("gExtras.69", { v0: money(paid), v1: f.currency ?? tt("gExtras.68") })}</AppText>
                <AppText weight="semibold" color={G.muted} style={{ fontSize: 12.5 }}>{tt("gExtras.70", { v0: money(total), v1: f.currency ?? tt("gExtras.68") })}</AppText>
              </View>
            </View>
          ) : null}
          {f?.installments?.length ? (
            <>
              <GSection title={tt("gExtras.71")} />
              <View style={styles.group}>
                {f.installments.map((it, i) => {
                  const isPaid = !!it.paid_at;
                  return (
                    <View key={i} style={[styles.reqRow, i > 0 && styles.sep]}>
                      <GWell icon={isPaid ? Check : Wallet} tone={isPaid ? GTONE.teal : GTONE.amber} size={52} round />
                      <View style={styles.flex}>
                        <AppText weight="extrabold" color={G.ink} style={{ fontSize: 15, lineHeight: 22 }}>{it.title}</AppText>
                        <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 18 }}>
                          {isPaid ? dayMonth(`${String(it.paid_at).slice(0, 10)}T00:00:00Z`).replace(/^\d+\s/, "") + ` ${String(it.paid_at).slice(0, 4)}` : it.due_date ? tt("gExtras.72", { v0: dayMonth(it.due_date), v1: String(it.due_date).slice(0, 4) }) : ""}
                        </AppText>
                      </View>
                      <View style={{ alignItems: "flex-start", gap: 4 }}>
                        <AppText weight="extrabold" color={G.ink} style={{ fontSize: 15 }}>{`${money(it.amount)} ${f.currency ?? tt("gExtras.68")}`}</AppText>
                        <GPill label={isPaid ? tt("gExtras.73") : tt("gExtras.74")} tone={isPaid ? GTONE.teal : GTONE.amber} />
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}
          {f?.payments?.length ? (
            <>
              <GSection title={tt("gExtras.75")} />
              <View style={styles.group}>
                {f.payments.map((p, i) => (
                  <View key={i} style={[styles.reqRow, i > 0 && styles.sep]}>
                    <GWell icon={FileText} tone={GTONE.blue} size={52} />
                    <View style={styles.flex}>
                      <AppText weight="extrabold" color={G.ink} style={{ fontSize: 15, lineHeight: 22 }}>{p.ref ? tt("gExtras.76", { ref: p.ref }) : tt("gExtras.77")}</AppText>
                      <AppText color={G.muted} style={{ fontSize: 12, lineHeight: 18 }}>{[p.method, `${dayMonth(p.paid_at)} ${new Date(p.paid_at).getUTCFullYear()}`].filter(Boolean).join(" · ")}</AppText>
                    </View>
                    <Download size={22} color={G.primary} />
                  </View>
                ))}
              </View>
            </>
          ) : null}
          {f?.banks?.length ? (
            <Panel style={styles.card}>
              <AppText variant="bodyStrong" weight="extrabold">{tt("gExtras.78")}</AppText>
              {f.banks.map((b, i) => <AppText key={i} variant="caption" selectable>{`${b.bank} — ${b.holder}\n${b.iban}`}</AppText>)}
            </Panel>
          ) : null}
          {f?.note ? <AppText variant="caption" color={COLORS.mutedForeground}>{f.note}</AppText> : null}
        </DataState>
      </ScrollView>
      {f?.linked && balance > 0 ? (
        <GCta title={tt("gExtras.79", { v0: money(dueInst && !dueInst.paid_at ? dueInst.amount : balance), v1: f.currency ?? tt("gExtras.68") })} icon={CreditCard}
          onPress={() => { const l = f.links?.[0]; if (l) void Linking.openURL(l.url); }} />
      ) : null}
    </View>
  );
};

const mk_styles = (th: Theme) => { const G = { primary: th.isDark ? th.x.link : G0.primary, canvas: th.isDark ? th.s.canvas : G0.canvas, ink: th.isDark ? th.s.ink : G0.ink, muted: th.isDark ? th.s.text2 : G0.muted, faint: th.isDark ? th.s.muted : G0.faint, hairline: th.isDark ? th.s.hairline : G0.hairline, mintWell: th.isDark ? th.s.mint : G0.mintWell, bar: th.isDark ? "#2FBF8F" : G0.bar }; const COLORS = th.c; return StyleSheet.create({
  screen: { flex: 1, backgroundColor: G.canvas },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 16 },
  label: { fontSize: 13, lineHeight: 19, marginBottom: -6 },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  list: { gap: SPACING.md },
  card: { paddingVertical: SPACING.md, gap: SPACING.xs },
  note: { backgroundColor: COLORS.muted, borderRadius: 10, padding: SPACING.sm, marginTop: 4 },
  group: { backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 24, overflow: "hidden" },
  reqRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  sep: { borderTopWidth: 1, borderTopColor: G.hairline },
  hero: { backgroundColor: dk(th, "#EDF6F1", "bg"), borderRadius: 24, padding: 16, gap: 14, borderWidth: 1, borderColor: dk(th, "#DEEDE5", "line") },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  plus: { width: 58, height: 58, borderRadius: 20, backgroundColor: G.primary, alignItems: "center", justifyContent: "center", shadowColor: (th.isDark ? th.x.link : "#0F5145"), shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  tiles: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 18, paddingVertical: 14, paddingHorizontal: 4, alignItems: "center", gap: 8, minHeight: 108, justifyContent: "center" },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, alignItems: "center", backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 20, paddingVertical: 14, gap: 2 },
  kinds: { flexDirection: "row", gap: 10 },
  kindChip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 50, borderRadius: 25, borderWidth: 1.5, borderColor: "transparent", backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), paddingHorizontal: 18, shadowColor: (th.isDark ? th.x.link : "#0F5145"), shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  kindChipOn: { borderColor: G.primary },
  chip: { minHeight: 40, borderRadius: 20, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF") },
  chipOn: { backgroundColor: dk(th, "#E6F4EE", "bg"), borderWidth: 1.5, borderColor: G.primary },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  visitCard: { backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 24, padding: 16, gap: 14 },
  chipsRow: { flexDirection: "row", gap: 10 },
  infoChip: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 52, borderRadius: 16, backgroundColor: dk(th, "#F4F9F6", "bg") },
  teachers: { flexDirection: "row", gap: 8 },
  teacherCard: { flex: 1, backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), borderRadius: 20, borderWidth: 1.5, borderColor: "transparent", paddingVertical: 14, paddingHorizontal: 2, alignItems: "center", gap: 6 },
  teacherOn: { borderColor: G.primary },
  days: { flexDirection: "row", gap: 8 },
  dayBox: { flex: 1, minHeight: 72, borderRadius: 18, backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), alignItems: "center", justifyContent: "center", gap: 2 },
  dayOn: { backgroundColor: G.primary },
  slotsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  slot: { width: "30%", flexGrow: 1, minHeight: 54, borderRadius: 16, backgroundColor: (th.isDark ? th.s.surface : "#FFFFFF"), alignItems: "center", justifyContent: "center" },
  slotOff: { backgroundColor: dk(th, "#EDF2F0", "bg") },
  finHero: { backgroundColor: dk(th, "#EDF6F1", "bg"), borderRadius: 24, padding: 18, gap: 8, borderWidth: 1, borderColor: dk(th, "#DEEDE5", "line") },
  track: { height: 8, borderRadius: 4, backgroundColor: dk(th, "#E3EEE9", "bg"), overflow: "hidden", marginVertical: 6 },
  fill: { height: 8, borderRadius: 4, backgroundColor: G.primary },
}); };

/** رعاية الموهبة للابن/الابنة: ملف الأسرة (gt_family) مع الموافقات والملاحظات. الخادم يتحقق من الربط. */
/** رعاية الموهبة للابن/الابنة: ملف الأسرة (gt_family) مع الموافقات والملاحظات. الخادم يتحقق من الربط. */
export const ChildGifted: React.FC<{ studentId: string; name: string; onBack: () => void; kids?: { id: string; name: string }[]; onSwitch?: (id: string) => void }> = ({ studentId, name, onBack, kids, onSwitch }) => { const th = useTheme(); const styles = React.useMemo(() => mk_styles(th), [th]); return (
  <View style={styles.screen}>
    <GHeader title={tt("gExtras.80")} subtitle={name.split(/\s+/)[0]} onBack={onBack} />
    <ScrollView contentContainerStyle={styles.content}>
      {kids && kids.length > 1 ? <GKids kids={kids} value={studentId} onChange={(id) => onSwitch?.(id)} /> : null}
      <FamilyGifted key={studentId} studentId={studentId} />
    </ScrollView>
  </View>
); };
