/**
 * زيارات أولياء الأمور (للكادر).
 * المصدر في الويب: routes/_authenticated/app/family-visits.tsx + components/family-visits/shared.tsx.
 * الصلاحيات (من RPC gv_caps، والخادم هو الحكم في كل إجراء gv_act):
 *   guardian_visits.view → تبويب «زيارات المدرسة»؛ guardian_visits.manage → «استدعاء ولي أمر»؛
 *   guardian_visits.settings → «المواعيد والإغلاق»؛ guardian_visits.reception → «استقبال اليوم» (وصول/مغادرة/لم يحضر)؛
 *   caps.guardian → «طلب زيارة»؛ «زياراتي» و«تقويمي» لكل مستخدم (ما يخصه فقط، يحدده gv_list).
 * التحديث الفوري عبر gv_signals في الويب يُستبدل هنا بتحديث دوري كل 15 ثانية + السحب للتحديث.
 */
/**
 * زيارات أولياء الأمور (للكادر).
 * المصدر في الويب: routes/_authenticated/app/family-visits.tsx + components/family-visits/shared.tsx.
 * الصلاحيات (من RPC gv_caps، والخادم هو الحكم في كل إجراء gv_act):
 *   guardian_visits.view → تبويب «زيارات المدرسة»؛ guardian_visits.manage → «استدعاء ولي أمر»؛
 *   guardian_visits.settings → «المواعيد والإغلاق»؛ guardian_visits.reception → «استقبال اليوم» (وصول/مغادرة/لم يحضر)؛
 *   caps.guardian → «طلب زيارة»؛ «زياراتي» و«تقويمي» لكل مستخدم (ما يخصه فقط، يحدده gv_list).
 * التحديث الفوري عبر gv_signals في الويب يُستبدل هنا بتحديث دوري كل 15 ثانية + السحب للتحديث.
 */
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SBadge, SCard, SChips, SSearch, SSubPage } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffActions, StaffBtn, StaffList, clock, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { TimeField } from "../../../components/TimeField";
import { gvAct, gvCaps, gvClosureAdd, gvClosureDel, gvCreate, gvExpireDue, gvGet, gvGuardians, gvList, gvMyChildren, gvSettingsGet, gvSettingsSave, gvSlots, gvStudents, type GvDetail, type GvSettings, type GvSlot, type GvVisit } from "../../../api/staff-events";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { GV_DAYS, GV_EVENT, GV_REASONS, GV_SOURCE, GV_STATUS, addDays, awaitingText, dayName, freeByDay, gvTabs, num, weekStartOf, type GvTab } from "../../../lib/staffCaps.events";
import { PersonPick, PickField, Sheet, Toggle } from "../events/shared";
import { T } from "../../../theme/teacher";
import { t as tt } from "../../../i18n";
import { getLang, localeOf } from "../../../i18n/core";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
const POLL = 15_000;
const when = (d: string, t: string) => `${dayName(d)} ${num(d)} — ${num(t)}`;
const statusChip = (s: string) => { const [label, tone] = GV_STATUS[s] ?? [s, "muted" as const]; return { label, tone }; };

function usePoll(reload: () => void) { useEffect(() => { const t = setInterval(reload, POLL); return () => clearInterval(t); }, [reload]); }

export const StaffFamilyVisits: React.FC<{ onBack: () => void }> = ({ onBack }) => { const th = useTheme(); const T = th.s; 
  const { active } = useAuth();
  const school = active?.schoolId ?? null;
  const caps = useLoad(() => gvCaps(school), [school]);
  usePoll(caps.reload);
  const [tab, setTab] = useState<GvTab>("calendar");
  const [form, setForm] = useState<"" | "call" | "request">("");
  const [open, setOpen] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const bump = () => { setTick((x) => x + 1); caps.reload(); };
  const c = caps.data;
  const tabs = c ? gvTabs(c, !!c.guardian && !c.manage) : [];
  const cur = tabs.some(([k]) => k === tab) ? tab : "calendar";
  const openRow = (id: string) => setOpen(id);
  return (
    <SSubPage title={tt("fvisit.1")} subtitle={active?.schoolName ? tt("fvisit.2", { schoolName: active.schoolName }) : undefined} onBack={onBack} refreshing={caps.loading} onRefresh={bump}>
      {!c ? (caps.error ? <DataState error onRetry={caps.reload} /> : <DataState loading />) : (
        <>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{c.guardian && !c.manage ? tt("fvisit.3") : tt("fvisit.4")}</AppText>
          {!c.manage && !c.guardian && !c.settings && !c.reception ? <Notice tone="info">{tt("fvisit.5")}</Notice> : null}
          {c.guardian || (c.manage && school) ? (
            <StaffActions>
              {c.guardian ? <StaffBtn title={tt("fvisit.6")} onPress={() => setForm("request")} /> : null}
              {c.manage && school ? <StaffBtn title={tt("fvisit.7")} variant={c.guardian ? "secondary" : "primary"} onPress={() => setForm("call")} /> : null}
            </StaffActions>
          ) : null}
          <SChips label={tt("fvisit.8")} value={cur} onChange={setTab} items={tabs.map(([key, label]) => ({ key, label }))} />
          {cur === "calendar" ? <CalendarTab key={tick} open={openRow} /> : null}
          {cur === "mine" ? <ListTab key={tick} view="mine" school={school} open={openRow} guardian={!!c.guardian && !c.manage} /> : null}
          {cur === "school" && school ? <ListTab key={tick} view="school" school={school} open={openRow} guardian={false} /> : null}
          {cur === "reception" && school ? <ReceptionTab key={tick} school={school} open={openRow} /> : null}
          {cur === "settings" && school ? <SettingsTab school={school} /> : null}
          {open ? <Detail id={open} onClose={() => setOpen(null)} onChanged={bump} /> : null}
          {form === "request" ? <RequestForm onClose={() => setForm("")} onDone={(id) => { setForm(""); setTab("mine"); setOpen(id); bump(); }} /> : null}
          {form === "call" && school ? <CallForm school={school} onClose={() => setForm("")} onDone={(id) => { setForm(""); setTab("school"); setOpen(id); bump(); }} /> : null}
        </>
      )}
    </SSubPage>
  );
};

export const VisitCard: React.FC<{ r: GvVisit; open: (id: string) => void; side: "guardian" | "school" | null }> = ({ r, open, side }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const aw = awaitingText(r, side);
  return (
    <SCard onPress={() => open(r.id)} label={r.student}>
      <AppText weight="extrabold" color={T.ink} style={s.t}>{r.student}</AppText>
      <AppText color={T.text2} style={s.cap}>{`${r.guardian} · ${r.school}`}</AppText>
      <AppText color={T.ink} style={s.cap}>{when(r.slot_date, r.slot_time)}</AppText>
      {r.reason_cat ? <AppText color={T.text2} style={s.cap}>{GV_REASONS[r.reason_cat] ?? r.reason_cat}</AppText> : null}
      <View style={s.chips}>{aw ? <SBadge label={aw} tone="amber" /> : null}<SBadge label={statusChip(r.status).label} tone={statusChip(r.status).tone} /></View>
    </SCard>
  );
};

export const ListTab: React.FC<{ view: "mine" | "school"; school: string | null; open: (id: string) => void; guardian: boolean }> = ({ view, school, open, guardian }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const [q, setQ] = useState(""); const [dq, setDq] = useState(""); const [status, setStatus] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const list = useLoad(async () => { await gvExpireDue(view === "mine" ? null : school); return gvList(school, view, dq || null, status || null, null, null); }, [view, school, dq, status]);
  usePoll(list.reload);
  const side = view === "school" ? "school" : guardian ? "guardian" : null;
  return (
    <>
      {view === "school" ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder={tt("fvisit.9")} label={tt("fvisit.10")} />
          <PickField label={tt("fvisit.11")} value={status} options={["", "awaiting_school", ...Object.keys(GV_STATUS)]} placeholder={tt("fvisit.12")} fmt={(v) => (v === "" ? tt("fvisit.12") : v === "awaiting_school" ? tt("fvisit.13") : GV_STATUS[v]?.[0] ?? v)} onChange={setStatus} />
        </>
      ) : null}
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tt("fvisit.14")} onRetry={list.reload} render={(r) => <VisitCard key={r.id} r={r} open={open} side={side} />} />
      {view === "mine" && !list.loading && !list.data?.length ? <AppText color={T.text2} style={s.cap}>{tt("fvisit.15")}</AppText> : null}
    </>
  );
};

type CalRow = GvVisit & { day: string; at: string; role: string };
export const CalendarTab: React.FC<{ open: (id: string) => void }> = ({ open }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const today = riyadhToday();
  const [anchor, setAnchor] = useState(weekStartOf(today));
  const to = addDays(anchor, 27);
  const q = useLoad(() => gvList(null, "calendar", null, null, anchor, to) as unknown as Promise<CalRow[]>, [anchor]);
  usePoll(q.reload);
  const items = q.data ?? [];
  const days = [...new Set(items.map((r) => r.day))].sort();
  return (
    <>
      <StaffActions>
        <StaffBtn title={tt("fvisit.16")} variant="secondary" onPress={() => setAnchor(addDays(anchor, -28))} />
        <StaffBtn title={tt("fvisit.17")} variant="secondary" onPress={() => setAnchor(weekStartOf(today))} />
        <StaffBtn title={tt("fvisit.18")} variant="secondary" onPress={() => setAnchor(addDays(anchor, 28))} />
      </StaffActions>
      <AppText weight="bold" color={T.ink} style={s.cap}>{`${num(anchor)} — ${num(to)}`}</AppText>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : !items.length ? (
        <><DataState empty emptyTitle={tt("fvisit.19")} /><AppText color={T.text2} style={s.cap}>{tt("fvisit.20")}</AppText></>
      ) : (
        <View style={{ gap: 10 }}>
          {days.map((d) => (
            <SCard key={d}>
              <AppText weight="extrabold" color={d === today ? T.primary : T.ink} style={s.t}>{`${dayName(d)} ${num(d)}${d === today ? tt("fvisit.21") : ""}`}</AppText>
              {items.filter((r) => r.day === d).map((r) => (
                <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.student} onPress={() => open(r.id)} style={s.item}>
                  <AppText weight="bold" color={T.ink} style={s.cap}>{`${num(r.at)} · ${r.student}`}</AppText>
                  <AppText color={T.text2} style={s.cap}>{r.role === "guardian" ? `${r.school}${r.host ? tt("fvisit.22", { host: r.host }) : ""}` : tt("fvisit.23", { guardian: r.guardian })}</AppText>
                  <View style={s.chips}>{r.status === "proposed" ? <SBadge label={tt("fvisit.24")} tone="amber" /> : null}<SBadge label={statusChip(r.status).label} tone={statusChip(r.status).tone} /></View>
                </Pressable>
              ))}
            </SCard>
          ))}
        </View>
      )}
    </>
  );
};

export const ReceptionTab: React.FC<{ school: string; open: (id: string) => void }> = ({ school, open }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const [q, setQ] = useState(""); const [dq, setDq] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const list = useLoad(() => gvList(school, "reception", dq || null, null, null, null), [school, dq]);
  usePoll(list.reload);
  const { busy, run, node } = useRunner();
  const act = (r: GvVisit, a: string) => run(() => gvAct(r.id, r.rev, a), tt("fvisit.25"), list.reload);
  return (
    <>
      <AppText color={T.text2} style={s.cap}>{tt("fvisit.26", { v0: num(riyadhToday()) })}</AppText>
      <SSearch value={q} onChange={setQ} placeholder={tt("fvisit.27")} label={tt("fvisit.28")} />
      {node}
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tt("fvisit.29")} onRetry={list.reload} render={(r) => (
        <SCard key={r.id}>
          <Pressable accessibilityRole="button" accessibilityLabel={r.guardian} onPress={() => open(r.id)}>
            <AppText weight="extrabold" color={T.ink} style={s.t}>{`${num(r.slot_time)} · ${r.guardian}`}</AppText>
            <AppText color={T.text2} style={s.cap}>{tt("fvisit.32", { student: r.student, v1: r.section ? ` (${r.section})` : "", v2: r.guardian_id_tail ? tt("fvisit.30", { v0: num(r.guardian_id_tail) }) : "", v3: r.guardian_phone ? ` · ${num(r.guardian_phone)}` : "", v4: r.host ? tt("fvisit.31", { host: r.host }) : "" })}</AppText>
          </Pressable>
          <View style={s.chips}>
            <SBadge label={statusChip(r.status).label} tone={statusChip(r.status).tone} />
            {r.arrived_at ? <SBadge label={tt("fvisit.33", { v0: clock(r.arrived_at) })} tone="muted" /> : null}
            {r.left_at ? <SBadge label={tt("fvisit.34", { v0: clock(r.left_at) })} tone="muted" /> : null}
          </View>
          <StaffActions>
            {r.status === "confirmed" ? <StaffBtn title={tt("fvisit.35")} disabled={busy} onPress={() => void act(r, "arrive")} /> : null}
            {r.status === "confirmed" ? <StaffBtn title={tt("fvisit.36")} variant="secondary" disabled={busy} onPress={() => void act(r, "no_show")} /> : null}
            {r.status === "arrived" ? <StaffBtn title={tt("fvisit.37")} disabled={busy} onPress={() => void act(r, "depart")} /> : null}
          </StaffActions>
        </SCard>
      )} />
    </>
  );
};

/** خانات الموعد: تاريخ بالتقويم + أوقات حرة من الخادم (إعدادات المدرسة والإغلاق والخانات المحجوزة مطبقة فيه). */
/** خانات الموعد: تاريخ بالتقويم + أوقات حرة من الخادم (إعدادات المدرسة والإغلاق والخانات المحجوزة مطبقة فيه). */
const SlotPicker: React.FC<{ school: string; exclude?: string; days?: number; value: { d: string; t: string } | null; onChange: (v: { d: string; t: string } | null) => void }> = ({ school, exclude, days = 20, value, onChange }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const from = riyadhToday();
  const to = addDays(from, days);
  const q = useLoad(() => gvSlots(school, from, to, exclude ?? null), [school, exclude]);
  usePoll(q.reload);
  const [day, setDay] = useState(value?.d ?? "");
  if (q.loading && !q.data) return <AppText color={T.text2} style={s.cap}>{tt("fvisit.38")}</AppText>;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const rows: GvSlot[] = q.data ?? [];
  if (!rows.length) return <Notice tone="info">{tt("fvisit.39")}</Notice>;
  const free = freeByDay(rows);
  const times = rows.filter((r) => r.day === day);
  return (
    <View style={{ gap: 8 }}>
      <DateField label={tt("fvisit.17")} value={day} min={from} max={to} onChange={(d) => { setDay(d); onChange(null); }} />
      <AppText color={T.text2} style={s.cap}>{tt("fvisit.42", { v0: free.size ? [...free.keys()].slice(0, 8).map((d) => `${dayName(d).slice(0, 4)} ${num(d.slice(5))}`).join(tt("fvisit.40")) : tt("fvisit.41") })}</AppText>
      {day ? (!times.length || !free.get(day) ? <Notice tone="info">{tt("fvisit.43")}</Notice> : (
        <View style={s.chips}>
          {times.map((r) => {
            const on = value?.d === day && value.t === r.at;
            return (
              <Pressable key={r.at} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !r.free }} disabled={!r.free} onPress={() => onChange({ d: day, t: r.at })} style={[s.slot, on && s.slotOn, !r.free && { opacity: 0.35 }]}>
                <AppText weight="bold" color={on ? dk(th, "#FFFFFF", "fg") : T.ink} style={{ fontSize: 13 }}>{num(r.at)}</AppText>
              </Pressable>
            );
          })}
        </View>
      )) : null}
    </View>
  );
};

const Field2: React.FC<{ k: string; v?: string | null; show?: boolean }> = ({ k, v, show = true }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); return (show ? <View><AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{k}</AppText><AppText color={T.ink} style={s.cap}>{v || "—"}</AppText></View> : null); };

export const Detail: React.FC<{ id: string; onClose: () => void; onChanged: () => void }> = ({ id, onClose, onChanged }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const q = useLoad(() => gvGet(id), [id]);
  usePoll(q.reload);
  const [mode, setMode] = useState<"" | "propose" | "confirm" | "host">("");
  const [slot, setSlot] = useState<{ d: string; t: string } | null>(null);
  const [host, setHost] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const v: GvDetail | null = q.data;
  const act = async (a: string, body: Record<string, unknown> = {}) => {
    if (!v) return;
    const ok = await run(() => gvAct(id, v.rev, a, body), tt("fvisit.44"));
    if (ok) { setMode(""); setSlot(null); setNote(null); q.reload(); onChanged(); } else q.reload();
  };
  const withReason = async (a: string, title: string) => { const r = await ask.askText({ title, label: tt("fvisit.45") }); if (r) await act(a, { reason: r }); };
  const side = v?.side ?? null;
  const live = !!v && ["pending", "proposed", "confirmed"].includes(v.status);
  const awaitingMe = !!v && !!side && ["pending", "proposed"].includes(v.status) && v.awaiting === side;
  const today = !!v && v.slot_date === riyadhToday();
  return (
    <Sheet visible title={v ? tt("fvisit.46", { student: v.student }) : tt("fvisit.47")} onClose={onClose} footer={<StaffBtn title={tt("fvisit.48")} variant="secondary" onPress={onClose} />}>
      {!v ? (q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />) : (
        <>
          <View style={s.chips}><SBadge label={statusChip(v.status).label} tone={statusChip(v.status).tone} />{awaitingText(v, side) ? <SBadge label={awaitingText(v, side)!} tone="amber" /> : null}</View>
          <Field2 k={tt("fvisit.49")} v={v.school} />
          <Field2 k={tt("fvisit.50")} v={`${v.guardian}${v.guardian_phone ? ` · ${num(v.guardian_phone)}` : ""}`} />
          <Field2 k={v.status === "proposed" ? tt("fvisit.51") : tt("fvisit.52")} v={when(v.slot_date, v.slot_time)} />
          <Field2 show={v.status === "proposed"} k={tt("fvisit.53")} v={v.conf_date ? when(v.conf_date, v.conf_time ?? "") : tt("fvisit.54")} />
          <Field2 k={tt("fvisit.55")} v={v.host ?? tt("fvisit.56")} />
          <Field2 k={tt("fvisit.57")} v={GV_SOURCE[v.source]} />
          <Field2 show={v.level !== "reception"} k={tt("fvisit.45")} v={GV_REASONS[v.reason_cat ?? ""]} />
          <Field2 show={v.level !== "reception" && !!v.details} k={tt("fvisit.58")} v={v.details} />
          <Field2 show={!!v.decision_reason} k={tt("fvisit.59")} v={v.decision_reason} />
          {node}
          <StaffActions>
            {awaitingMe ? <StaffBtn title={v.status === "proposed" ? tt("fvisit.60") : tt("fvisit.61")} disabled={busy} onPress={() => (side === "school" && !v.host_id ? setMode("confirm") : void act("confirm"))} /> : null}
            {side && (awaitingMe || v.status === "confirmed") ? <StaffBtn title={side === "guardian" ? tt("fvisit.62") : tt("fvisit.63")} variant="secondary" onPress={() => setMode(mode === "propose" ? "" : "propose")} /> : null}
            {awaitingMe && v.status === "proposed" && v.conf_date ? <StaffBtn title={tt("fvisit.64")} variant="secondary" disabled={busy} onPress={() => void act("keep")} /> : null}
            {awaitingMe ? <StaffBtn title={side === "guardian" ? tt("fvisit.65") : tt("fvisit.66")} variant="secondary" disabled={busy} onPress={() => void withReason("decline", side === "guardian" ? tt("fvisit.67") : tt("fvisit.68"))} /> : null}
            {side && live && !awaitingMe ? <StaffBtn title={tt("fvisit.69")} variant="secondary" disabled={busy} onPress={() => void withReason("cancel", tt("fvisit.70"))} /> : null}
            {side === "school" && live ? <StaffBtn title={tt("fvisit.71")} variant="ghost" onPress={() => setMode(mode === "host" ? "" : "host")} /> : null}
            {v.reception && today && v.status === "confirmed" ? <StaffBtn title={tt("fvisit.35")} disabled={busy} onPress={() => void act("arrive")} /> : null}
            {v.reception && today && v.status === "confirmed" ? <StaffBtn title={tt("fvisit.36")} variant="secondary" disabled={busy} onPress={() => void act("no_show")} /> : null}
            {v.reception && v.status === "arrived" ? <StaffBtn title={tt("fvisit.37")} disabled={busy} onPress={() => void act("depart")} /> : null}
          </StaffActions>
          {mode === "propose" ? (
            <View style={{ gap: 8 }}>
              <AppText weight="bold" color={T.ink} style={s.cap}>{tt("fvisit.72")}</AppText>
              <SlotPicker school={v.school_id} exclude={v.id} value={slot} onChange={setSlot} />
              <StaffActions><StaffBtn title={tt("fvisit.73")} disabled={!slot || busy} onPress={() => slot && void act("propose", { slot_date: slot.d, slot_time: slot.t })} /></StaffActions>
            </View>
          ) : null}
          {mode === "confirm" || mode === "host" ? (
            <View style={{ gap: 8 }}>
              <PersonPick purpose="visit_host" school={v.school_id} single value={host} onChange={setHost} label={tt("fvisit.74")} />
              <StaffActions><StaffBtn title={mode === "confirm" ? tt("fvisit.61") : tt("fvisit.75")} disabled={!host[0] || busy} onPress={() => void act(mode === "confirm" ? "confirm" : "host", { host_id: host[0] })} /></StaffActions>
            </View>
          ) : null}
          {v.can_note ? (
            <View style={{ gap: 6 }}>
              <TextField label={tt("fvisit.76")} value={note ?? v.internal_note ?? ""} onChangeText={setNote} multiline maxLength={1000} />
              {note !== null && note !== (v.internal_note ?? "") ? <StaffActions><StaffBtn title={tt("fvisit.77")} variant="secondary" disabled={busy} onPress={() => void act("note", { note })} /></StaffActions> : null}
            </View>
          ) : null}
          {v.events.length ? (
            <View style={{ gap: 6 }}>
              <AppText weight="extrabold" color={T.ink} style={s.t}>{tt("fvisit.78")}</AppText>
              {v.events.map((e, i) => (
                <View key={i} style={s.log}>
                  <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{new Date(e.at).toLocaleString(localeOf(getLang(), true), { timeZone: "Asia/Riyadh", dateStyle: "short", timeStyle: "short" })}</AppText>
                  <AppText weight="bold" color={T.ink} style={s.cap}>{`${GV_EVENT[e.action] ?? e.action}${e.by ? ` · ${e.by}` : ""}`}</AppText>
                  {typeof e.details["slot_date"] === "string" ? <AppText color={T.text2} style={s.cap}>{tt("fvisit.79", { v0: num(String(e.details["slot_date"])), v1: num(String(e.details["slot_time"] ?? "")) })}</AppText> : null}
                  {typeof e.details["reason"] === "string" ? <AppText color={T.text2} style={s.cap}>{tt("fvisit.80", { v0: String(e.details["reason"]) })}</AppText> : null}
                </View>
              ))}
            </View>
          ) : null}
        </>
      )}
      {ask.node}
    </Sheet>
  );
};

export const CallForm: React.FC<{ school: string; onClose: () => void; onDone: (id: string) => void }> = ({ school, onClose, onDone }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const [q, setQ] = useState(""); const [dq, setDq] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const [student, setStudent] = useState<{ id: string; name: string } | null>(null);
  const [guardian, setGuardian] = useState("");
  const [cat, setCat] = useState("academic"); const [details, setDetails] = useState("");
  const [host, setHost] = useState<string[]>([]); const [slot, setSlot] = useState<{ d: string; t: string } | null>(null);
  const students = useLoad(() => (student ? Promise.resolve([]) : gvStudents(school, dq)), [school, dq, student?.id]);
  const guardians = useLoad(() => (student ? gvGuardians(student.id) : Promise.resolve([])), [student?.id]);
  const { busy, run, node } = useRunner();
  const save = () => run(async () => onDone(await gvCreate({ source: "school", student_id: student?.id, guardian_id: guardian, reason_cat: cat, details, host_id: host[0], slot_date: slot?.d, slot_time: slot?.t })), tt("fvisit.81"));
  return (
    <Sheet visible title={tt("fvisit.7")} onClose={onClose} footer={<><StaffBtn title={busy ? tt("fvisit.82") : tt("fvisit.83")} disabled={!student || !guardian || !host[0] || !slot || busy} onPress={() => void save()} /><StaffBtn title={tt("fvisit.84")} variant="secondary" onPress={onClose} /></>}>
      <AppText weight="bold" color={T.ink} style={s.cap}>{tt("fvisit.85")}</AppText>
      {student ? (
        <StaffActions><AppText weight="bold" color={T.ink} style={s.cap}>{student.name}</AppText><StaffBtn title={tt("fvisit.86")} variant="ghost" onPress={() => { setStudent(null); setGuardian(""); }} /></StaffActions>
      ) : (
        <>
          <TextField label={tt("fvisit.87")} value={q} onChangeText={setQ} />
          {students.loading && !students.data ? <DataState loading /> : students.error ? <DataState error onRetry={students.reload} /> : !students.data?.length ? <DataState empty emptyTitle={tt("fvisit.88")} /> : (
            <View style={{ gap: 4 }}>{students.data.slice(0, 25).map((x) => (
              <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={x.name} onPress={() => setStudent(x)} style={s.item}><AppText weight="bold" color={T.ink} style={s.cap}>{x.name}</AppText><AppText color={T.text2} style={s.cap}>{x.section ?? ""}</AppText></Pressable>
            ))}</View>
          )}
        </>
      )}
      {student ? (
        <>
          <AppText weight="bold" color={T.ink} style={s.cap}>{tt("fvisit.89")}</AppText>
          {guardians.loading && !guardians.data ? <DataState loading /> : !guardians.data?.length ? <AppText color={T.text2} style={s.cap}>{tt("fvisit.90")}</AppText> : guardians.data.map((g) => (
            <Toggle key={g.id} label={`${g.name}${g.relationship ? ` (${g.relationship})` : ""}${g.has_account ? "" : tt("fvisit.91")}`} value={guardian === g.id} disabled={!g.has_account} onChange={(on) => setGuardian(on ? g.id : "")} />
          ))}
        </>
      ) : null}
      <PickField label={tt("fvisit.92")} value={cat} options={Object.keys(GV_REASONS)} fmt={(k) => GV_REASONS[k] ?? k} onChange={setCat} />
      <TextField label={tt("fvisit.58")} value={details} onChangeText={setDetails} multiline maxLength={1000} />
      <PersonPick purpose="visit_host" school={school} single value={host} onChange={setHost} label={tt("fvisit.55")} />
      <AppText weight="bold" color={T.ink} style={s.cap}>{tt("fvisit.51")}</AppText>
      <SlotPicker school={school} value={slot} onChange={setSlot} />
      {node}
    </Sheet>
  );
};

export const RequestForm: React.FC<{ onClose: () => void; onDone: (id: string) => void }> = ({ onClose, onDone }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const kids = useLoad(() => gvMyChildren(), []);
  const [kid, setKid] = useState(""); const [cat, setCat] = useState("academic"); const [details, setDetails] = useState("");
  const [slot, setSlot] = useState<{ d: string; t: string } | null>(null);
  const [review, setReview] = useState(false);
  const { busy, run, node } = useRunner();
  const k = kids.data?.find((x) => x.student_id === kid);
  useEffect(() => { if (!kid && kids.data?.length === 1) setKid(kids.data[0]!.student_id); }, [kids.data, kid]);
  const save = () => run(async () => onDone(await gvCreate({ source: "guardian", student_id: kid, reason_cat: cat, details, slot_date: slot?.d, slot_time: slot?.t })), tt("fvisit.93"));
  return (
    <Sheet visible title={tt("fvisit.94")} onClose={onClose} footer={review ? <><StaffBtn title={busy ? tt("fvisit.82") : tt("fvisit.95")} disabled={busy} onPress={() => void save()} /><StaffBtn title={tt("fvisit.96")} variant="secondary" disabled={busy} onPress={() => setReview(false)} /></> : <><StaffBtn title={tt("fvisit.97")} disabled={!kid || details.trim().length < 3 || !slot} onPress={() => setReview(true)} /><StaffBtn title={tt("fvisit.84")} variant="secondary" onPress={onClose} /></>}>
      {kids.loading && !kids.data ? <DataState loading /> : kids.error ? <DataState error onRetry={kids.reload} /> : !kids.data?.length ? <AppText color={T.text2} style={s.cap}>{tt("fvisit.98")}</AppText> : review && k && slot ? (
        <>
          <Notice tone="info" title={tt("fvisit.99")}>{tt("fvisit.100")}</Notice>
          <Field2 k={tt("fvisit.101")} v={k.student} /><Field2 k={tt("fvisit.49")} v={k.school} /><Field2 k={tt("fvisit.92")} v={GV_REASONS[cat] ?? cat} />
          <Field2 k={tt("fvisit.52")} v={tt("fvisit.102", { v0: dayName(slot.d), v1: num(slot.d), v2: num(slot.t) })} /><Field2 k={tt("fvisit.103")} v={details} />
        </>
      ) : (
        <>
          <PickField label={tt("fvisit.101")} value={kid} options={kids.data.map((x) => x.student_id)} fmt={(id) => { const x = kids.data!.find((y) => y.student_id === id); return x ? `${x.student} — ${x.school}` : id; }} onChange={(v) => { setKid(v); setSlot(null); }} />
          {k ? <AppText color={T.text2} style={s.cap}>{tt("fvisit.104", { school: k.school })}</AppText> : null}
          <PickField label={tt("fvisit.92")} value={cat} options={Object.keys(GV_REASONS)} fmt={(x) => GV_REASONS[x] ?? x} onChange={setCat} />
          <TextField label={tt("fvisit.103")} value={details} onChangeText={setDetails} multiline maxLength={1000} />
          {k ? <><AppText weight="bold" color={T.ink} style={s.cap}>{tt("fvisit.105")}</AppText><SlotPicker key={k.school_id} school={k.school_id} days={41} value={slot} onChange={setSlot} /></> : null}
        </>
      )}
      {node}
    </Sheet>
  );
};

export const SettingsTab: React.FC<{ school: string }> = ({ school }) => { const th = useTheme(); const T = th.s; const s = React.useMemo(() => mk_s(th), [th]); 
  const q = useLoad(() => gvSettingsGet(school), [school]);
  const [f, setF] = useState<GvSettings | null>(null);
  useEffect(() => { if (q.data) setF(q.data); }, [q.data]);
  const [cd, setCd] = useState(""); const [cr, setCr] = useState("");
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  if (q.error) return <DataState error onRetry={q.reload} />;
  if (!f) return <DataState loading />;
  const toggleDay = (i: number, on: boolean) => setF({ ...f, days: on ? [...f.days, i] : f.days.filter((x) => x !== i) });
  return (
    <>
      <SCard>
        <AppText weight="extrabold" color={T.ink} style={s.t}>{tt("fvisit.106")}</AppText>
        {!f.configured ? <AppText color={T.text2} style={s.cap}>{tt("fvisit.107")}</AppText> : null}
        <Toggle label={tt("fvisit.108")} value={f.enabled} onChange={(v) => setF({ ...f, enabled: v })} />
        <AppText weight="bold" color={T.ink} style={s.cap}>{tt("fvisit.109")}</AppText>
        {GV_DAYS.map((d, i) => <Toggle key={d} label={d} value={f.days.includes(i)} onChange={(on) => toggleDay(i, on)} />)}
        <TimeField showLabel label={tt("fvisit.110")} value={f.start_time.slice(0, 5)} onChange={(v) => setF({ ...f, start_time: v })} />
        <TimeField showLabel label={tt("fvisit.111")} value={f.end_time.slice(0, 5)} onChange={(v) => setF({ ...f, end_time: v })} />
        <TextField label={tt("fvisit.112")} value={String(f.slot_minutes)} keyboardType="number-pad" ltr maxLength={3} onChangeText={(v) => setF({ ...f, slot_minutes: Number(v.replace(/\D/g, "")) || 0 })} />
        <StaffActions><StaffBtn title={tt("fvisit.113")} disabled={busy} onPress={() => void run(() => gvSettingsSave(school, f), tt("fvisit.114"), q.reload)} /></StaffActions>
      </SCard>
      <SCard>
        <AppText weight="extrabold" color={T.ink} style={s.t}>{tt("fvisit.115")}</AppText>
        <DateField label={tt("fvisit.116")} value={cd} min={riyadhToday()} onChange={setCd} />
        <TextField label={tt("fvisit.45")} value={cr} onChangeText={setCr} placeholder={tt("fvisit.117")} maxLength={120} />
        <StaffActions><StaffBtn title={tt("fvisit.118")} disabled={!cd || busy} onPress={() => void run(() => gvClosureAdd(school, cd, cr), tt("fvisit.119"), () => { setCd(""); setCr(""); q.reload(); })} /></StaffActions>
        {!f.closures.length ? <AppText color={T.text2} style={s.cap}>{tt("fvisit.120")}</AppText> : f.closures.map((c) => (
          <View key={c.id} style={s.item}>
            <AppText weight="bold" color={T.ink} style={s.cap}>{`${dayName(c.on_date)} ${num(c.on_date)}`}</AppText>
            {c.reason ? <AppText color={T.text2} style={s.cap}>{c.reason}</AppText> : null}
            <StaffActions><StaffBtn title={tt("fvisit.121")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tt("fvisit.122"), undefined, tt("fvisit.121"))) await run(() => gvClosureDel(c.id), tt("fvisit.123"), q.reload); }} /></StaffActions>
          </View>
        ))}
      </SCard>
      {node}
      {ask.node}
    </>
  );
};

const mk_s = (th: Theme) => { const T = th.s;  return StyleSheet.create({
  t: { fontSize: 14.5, lineHeight: 22 },
  cap: { fontSize: 12.5, lineHeight: 19 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6, alignItems: "center" },
  item: { borderWidth: 1, borderColor: dk(th, "#E3EEE9", "line"), borderRadius: 14, padding: 10, marginTop: 8, gap: 2 },
  slot: { minWidth: 64, minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: dk(th, "#D6E3DD", "line"), alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  slotOn: { backgroundColor: dk(th, "#0F5145", "bg"), borderColor: dk(th, "#0F5145", "line") },
  log: { backgroundColor: dk(th, "#F4F9F7", "bg"), borderRadius: 12, padding: 8 },
}); };
