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

const POLL = 15_000;
const when = (d: string, t: string) => `${dayName(d)} ${num(d)} — ${num(t)}`;
const statusChip = (s: string) => { const [label, tone] = GV_STATUS[s] ?? [s, "muted" as const]; return { label, tone }; };

function usePoll(reload: () => void) { useEffect(() => { const t = setInterval(reload, POLL); return () => clearInterval(t); }, [reload]); }

export const StaffFamilyVisits: React.FC<{ onBack: () => void }> = ({ onBack }) => {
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
    <SSubPage title="الزيارات" subtitle={active?.schoolName ? `إدارة المدارس · ${active.schoolName}` : undefined} onBack={onBack} refreshing={caps.loading} onRefresh={bump}>
      {!c ? (caps.error ? <DataState error onRetry={caps.reload} /> : <DataState loading />) : (
        <>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{c.guardian && !c.manage ? "اطلب زيارة للمدرسة لأحد أبنائك، وتابع الاستدعاءات والمواعيد المؤكدة." : "استدعاء أولياء الأمور، والرد على طلبات الزيارة، واستقبال الزوار. كل إجراء يتحقق منه الخادم."}</AppText>
          {!c.manage && !c.guardian && !c.settings && !c.reception ? <Notice tone="info">عرض فقط — ليست لديك صلاحية إدارة الزيارات.</Notice> : null}
          {c.guardian || (c.manage && school) ? (
            <StaffActions>
              {c.guardian ? <StaffBtn title="طلب زيارة" onPress={() => setForm("request")} /> : null}
              {c.manage && school ? <StaffBtn title="استدعاء ولي أمر" variant={c.guardian ? "secondary" : "primary"} onPress={() => setForm("call")} /> : null}
            </StaffActions>
          ) : null}
          <SChips label="أقسام الزيارات" value={cur} onChange={setTab} items={tabs.map(([key, label]) => ({ key, label }))} />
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

export const VisitCard: React.FC<{ r: GvVisit; open: (id: string) => void; side: "guardian" | "school" | null }> = ({ r, open, side }) => {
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

export const ListTab: React.FC<{ view: "mine" | "school"; school: string | null; open: (id: string) => void; guardian: boolean }> = ({ view, school, open, guardian }) => {
  const [q, setQ] = useState(""); const [dq, setDq] = useState(""); const [status, setStatus] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const list = useLoad(async () => { await gvExpireDue(view === "mine" ? null : school); return gvList(school, view, dq || null, status || null, null, null); }, [view, school, dq, status]);
  usePoll(list.reload);
  const side = view === "school" ? "school" : guardian ? "guardian" : null;
  return (
    <>
      {view === "school" ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder="اسم الطالب أو ولي الأمر" label="بحث" />
          <PickField label="الحالة" value={status} options={["", "awaiting_school", ...Object.keys(GV_STATUS)]} placeholder="كل الحالات" fmt={(v) => (v === "" ? "كل الحالات" : v === "awaiting_school" ? "بانتظار رد المدرسة" : GV_STATUS[v]?.[0] ?? v)} onChange={setStatus} />
        </>
      ) : null}
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد زيارات" onRetry={list.reload} render={(r) => <VisitCard key={r.id} r={r} open={open} side={side} />} />
      {view === "mine" && !list.loading && !list.data?.length ? <AppText color={T.text2} style={s.cap}>تظهر هنا الاستدعاءات وطلباتك والمقابلات المسندة إليك.</AppText> : null}
    </>
  );
};

type CalRow = GvVisit & { day: string; at: string; role: string };
export const CalendarTab: React.FC<{ open: (id: string) => void }> = ({ open }) => {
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
        <StaffBtn title="السابق" variant="secondary" onPress={() => setAnchor(addDays(anchor, -28))} />
        <StaffBtn title="اليوم" variant="secondary" onPress={() => setAnchor(weekStartOf(today))} />
        <StaffBtn title="التالي" variant="secondary" onPress={() => setAnchor(addDays(anchor, 28))} />
      </StaffActions>
      <AppText weight="bold" color={T.ink} style={s.cap}>{`${num(anchor)} — ${num(to)}`}</AppText>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : !items.length ? (
        <><DataState empty emptyTitle="لا زيارات مؤكدة في هذه الفترة" /><AppText color={T.text2} style={s.cap}>تظهر هنا كل زيارة مؤكدة تخصك، ويتحدث التقويم عند تغيير موعدها أو إلغائها.</AppText></>
      ) : (
        <View style={{ gap: 10 }}>
          {days.map((d) => (
            <SCard key={d}>
              <AppText weight="extrabold" color={d === today ? T.primary : T.ink} style={s.t}>{`${dayName(d)} ${num(d)}${d === today ? " — اليوم" : ""}`}</AppText>
              {items.filter((r) => r.day === d).map((r) => (
                <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.student} onPress={() => open(r.id)} style={s.item}>
                  <AppText weight="bold" color={T.ink} style={s.cap}>{`${num(r.at)} · ${r.student}`}</AppText>
                  <AppText color={T.text2} style={s.cap}>{r.role === "guardian" ? `${r.school}${r.host ? ` · يقابلك ${r.host}` : ""}` : `ولي الأمر: ${r.guardian}`}</AppText>
                  <View style={s.chips}>{r.status === "proposed" ? <SBadge label="تعديل مقترح بانتظار الاعتماد" tone="amber" /> : null}<SBadge label={statusChip(r.status).label} tone={statusChip(r.status).tone} /></View>
                </Pressable>
              ))}
            </SCard>
          ))}
        </View>
      )}
    </>
  );
};

export const ReceptionTab: React.FC<{ school: string; open: (id: string) => void }> = ({ school, open }) => {
  const [q, setQ] = useState(""); const [dq, setDq] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const list = useLoad(() => gvList(school, "reception", dq || null, null, null, null), [school, dq]);
  usePoll(list.reload);
  const { busy, run, node } = useRunner();
  const act = (r: GvVisit, a: string) => run(() => gvAct(r.id, r.rev, a), "تم التسجيل", list.reload);
  return (
    <>
      <AppText color={T.text2} style={s.cap}>{`زيارات اليوم المؤكدة فقط (${num(riyadhToday())}). سبب الزيارة وتفاصيلها لا تظهر هنا.`}</AppText>
      <SSearch value={q} onChange={setQ} placeholder="الاسم أو الجوال أو آخر أرقام الهوية" label="بحث في زيارات اليوم" />
      {node}
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا زيارات مؤكدة اليوم" onRetry={list.reload} render={(r) => (
        <SCard key={r.id}>
          <Pressable accessibilityRole="button" accessibilityLabel={r.guardian} onPress={() => open(r.id)}>
            <AppText weight="extrabold" color={T.ink} style={s.t}>{`${num(r.slot_time)} · ${r.guardian}`}</AppText>
            <AppText color={T.text2} style={s.cap}>{`ولي أمر ${r.student}${r.section ? ` (${r.section})` : ""}${r.guardian_id_tail ? ` · الهوية تنتهي بـ ${num(r.guardian_id_tail)}` : ""}${r.guardian_phone ? ` · ${num(r.guardian_phone)}` : ""}${r.host ? ` · يقابله ${r.host}` : ""}`}</AppText>
          </Pressable>
          <View style={s.chips}>
            <SBadge label={statusChip(r.status).label} tone={statusChip(r.status).tone} />
            {r.arrived_at ? <SBadge label={`وصل ${clock(r.arrived_at)}`} tone="muted" /> : null}
            {r.left_at ? <SBadge label={`غادر ${clock(r.left_at)}`} tone="muted" /> : null}
          </View>
          <StaffActions>
            {r.status === "confirmed" ? <StaffBtn title="تسجيل الوصول" disabled={busy} onPress={() => void act(r, "arrive")} /> : null}
            {r.status === "confirmed" ? <StaffBtn title="لم يحضر" variant="secondary" disabled={busy} onPress={() => void act(r, "no_show")} /> : null}
            {r.status === "arrived" ? <StaffBtn title="تسجيل المغادرة" disabled={busy} onPress={() => void act(r, "depart")} /> : null}
          </StaffActions>
        </SCard>
      )} />
    </>
  );
};

/** خانات الموعد: تاريخ بالتقويم + أوقات حرة من الخادم (إعدادات المدرسة والإغلاق والخانات المحجوزة مطبقة فيه). */
const SlotPicker: React.FC<{ school: string; exclude?: string; days?: number; value: { d: string; t: string } | null; onChange: (v: { d: string; t: string } | null) => void }> = ({ school, exclude, days = 20, value, onChange }) => {
  const from = riyadhToday();
  const to = addDays(from, days);
  const q = useLoad(() => gvSlots(school, from, to, exclude ?? null), [school, exclude]);
  usePoll(q.reload);
  const [day, setDay] = useState(value?.d ?? "");
  if (q.loading && !q.data) return <AppText color={T.text2} style={s.cap}>جارٍ تحميل المواعيد…</AppText>;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const rows: GvSlot[] = q.data ?? [];
  if (!rows.length) return <Notice tone="info">لا توجد مواعيد زيارة متاحة خلال الأسابيع القادمة. قد تكون المدرسة لم تضبط مواعيد الزيارة بعد.</Notice>;
  const free = freeByDay(rows);
  const times = rows.filter((r) => r.day === day);
  return (
    <View style={{ gap: 8 }}>
      <DateField label="اليوم" value={day} min={from} max={to} onChange={(d) => { setDay(d); onChange(null); }} />
      <AppText color={T.text2} style={s.cap}>{`أيام فيها مواعيد متاحة: ${free.size ? [...free.keys()].slice(0, 8).map((d) => `${dayName(d).slice(0, 4)} ${num(d.slice(5))}`).join("، ") : "لا يوجد"}`}</AppText>
      {day ? (!times.length || !free.get(day) ? <Notice tone="info">لا توجد مواعيد متاحة في هذا اليوم. اختر يومًا آخر.</Notice> : (
        <View style={s.chips}>
          {times.map((r) => {
            const on = value?.d === day && value.t === r.at;
            return (
              <Pressable key={r.at} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !r.free }} disabled={!r.free} onPress={() => onChange({ d: day, t: r.at })} style={[s.slot, on && s.slotOn, !r.free && { opacity: 0.35 }]}>
                <AppText weight="bold" color={on ? "#FFFFFF" : T.ink} style={{ fontSize: 13 }}>{num(r.at)}</AppText>
              </Pressable>
            );
          })}
        </View>
      )) : null}
    </View>
  );
};

const Field2: React.FC<{ k: string; v?: string | null; show?: boolean }> = ({ k, v, show = true }) => (show ? <View><AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{k}</AppText><AppText color={T.ink} style={s.cap}>{v || "—"}</AppText></View> : null);

export const Detail: React.FC<{ id: string; onClose: () => void; onChanged: () => void }> = ({ id, onClose, onChanged }) => {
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
    const ok = await run(() => gvAct(id, v.rev, a, body), "تم الحفظ");
    if (ok) { setMode(""); setSlot(null); setNote(null); q.reload(); onChanged(); } else q.reload();
  };
  const withReason = async (a: string, title: string) => { const r = await ask.askText({ title, label: "السبب" }); if (r) await act(a, { reason: r }); };
  const side = v?.side ?? null;
  const live = !!v && ["pending", "proposed", "confirmed"].includes(v.status);
  const awaitingMe = !!v && !!side && ["pending", "proposed"].includes(v.status) && v.awaiting === side;
  const today = !!v && v.slot_date === riyadhToday();
  return (
    <Sheet visible title={v ? `زيارة ${v.student}` : "تفاصيل الزيارة"} onClose={onClose} footer={<StaffBtn title="إغلاق" variant="secondary" onPress={onClose} />}>
      {!v ? (q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />) : (
        <>
          <View style={s.chips}><SBadge label={statusChip(v.status).label} tone={statusChip(v.status).tone} />{awaitingText(v, side) ? <SBadge label={awaitingText(v, side)!} tone="amber" /> : null}</View>
          <Field2 k="المدرسة" v={v.school} />
          <Field2 k="ولي الأمر" v={`${v.guardian}${v.guardian_phone ? ` · ${num(v.guardian_phone)}` : ""}`} />
          <Field2 k={v.status === "proposed" ? "الموعد المقترح" : "الموعد"} v={when(v.slot_date, v.slot_time)} />
          <Field2 show={v.status === "proposed"} k="آخر موعد مؤكد" v={v.conf_date ? when(v.conf_date, v.conf_time ?? "") : "لا يوجد موعد مؤكد بعد"} />
          <Field2 k="المسؤول الذي سيقابله" v={v.host ?? "تحدده المدرسة عند التأكيد"} />
          <Field2 k="المصدر" v={GV_SOURCE[v.source]} />
          <Field2 show={v.level !== "reception"} k="السبب" v={GV_REASONS[v.reason_cat ?? ""]} />
          <Field2 show={v.level !== "reception" && !!v.details} k="التفاصيل" v={v.details} />
          <Field2 show={!!v.decision_reason} k="آخر سبب/ملاحظة على القرار" v={v.decision_reason} />
          {node}
          <StaffActions>
            {awaitingMe ? <StaffBtn title={v.status === "proposed" ? "قبول الموعد المقترح" : "تأكيد الموعد"} disabled={busy} onPress={() => (side === "school" && !v.host_id ? setMode("confirm") : void act("confirm"))} /> : null}
            {side && (awaitingMe || v.status === "confirmed") ? <StaffBtn title={side === "guardian" ? "طلب تغيير الموعد" : "اقتراح موعد بديل"} variant="secondary" onPress={() => setMode(mode === "propose" ? "" : "propose")} /> : null}
            {awaitingMe && v.status === "proposed" && v.conf_date ? <StaffBtn title="رفض التعديل والإبقاء على الموعد المؤكد" variant="secondary" disabled={busy} onPress={() => void act("keep")} /> : null}
            {awaitingMe ? <StaffBtn title={side === "guardian" ? "اعتذار" : "رفض الطلب"} variant="secondary" disabled={busy} onPress={() => void withReason("decline", side === "guardian" ? "سبب الاعتذار عن الزيارة" : "سبب رفض طلب الزيارة")} /> : null}
            {side && live && !awaitingMe ? <StaffBtn title="إلغاء الزيارة" variant="secondary" disabled={busy} onPress={() => void withReason("cancel", "سبب إلغاء الزيارة")} /> : null}
            {side === "school" && live ? <StaffBtn title="تغيير المسؤول" variant="ghost" onPress={() => setMode(mode === "host" ? "" : "host")} /> : null}
            {v.reception && today && v.status === "confirmed" ? <StaffBtn title="تسجيل الوصول" disabled={busy} onPress={() => void act("arrive")} /> : null}
            {v.reception && today && v.status === "confirmed" ? <StaffBtn title="لم يحضر" variant="secondary" disabled={busy} onPress={() => void act("no_show")} /> : null}
            {v.reception && v.status === "arrived" ? <StaffBtn title="تسجيل المغادرة" disabled={busy} onPress={() => void act("depart")} /> : null}
          </StaffActions>
          {mode === "propose" ? (
            <View style={{ gap: 8 }}>
              <AppText weight="bold" color={T.ink} style={s.cap}>اختر الموعد البديل</AppText>
              <SlotPicker school={v.school_id} exclude={v.id} value={slot} onChange={setSlot} />
              <StaffActions><StaffBtn title="إرسال الموعد المقترح" disabled={!slot || busy} onPress={() => slot && void act("propose", { slot_date: slot.d, slot_time: slot.t })} /></StaffActions>
            </View>
          ) : null}
          {mode === "confirm" || mode === "host" ? (
            <View style={{ gap: 8 }}>
              <PersonPick purpose="visit_host" school={v.school_id} single value={host} onChange={setHost} label="المسؤول الذي سيقابل ولي الأمر" />
              <StaffActions><StaffBtn title={mode === "confirm" ? "تأكيد الموعد" : "حفظ المسؤول"} disabled={!host[0] || busy} onPress={() => void act(mode === "confirm" ? "confirm" : "host", { host_id: host[0] })} /></StaffActions>
            </View>
          ) : null}
          {v.can_note ? (
            <View style={{ gap: 6 }}>
              <TextField label="ملاحظة داخلية (لا يراها ولي الأمر ولا الاستقبال)" value={note ?? v.internal_note ?? ""} onChangeText={setNote} multiline maxLength={1000} />
              {note !== null && note !== (v.internal_note ?? "") ? <StaffActions><StaffBtn title="حفظ الملاحظة" variant="secondary" disabled={busy} onPress={() => void act("note", { note })} /></StaffActions> : null}
            </View>
          ) : null}
          {v.events.length ? (
            <View style={{ gap: 6 }}>
              <AppText weight="extrabold" color={T.ink} style={s.t}>سجل الزيارة</AppText>
              {v.events.map((e, i) => (
                <View key={i} style={s.log}>
                  <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{new Date(e.at).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", dateStyle: "short", timeStyle: "short" })}</AppText>
                  <AppText weight="bold" color={T.ink} style={s.cap}>{`${GV_EVENT[e.action] ?? e.action}${e.by ? ` · ${e.by}` : ""}`}</AppText>
                  {typeof e.details["slot_date"] === "string" ? <AppText color={T.text2} style={s.cap}>{`الموعد: ${num(String(e.details["slot_date"]))} ${num(String(e.details["slot_time"] ?? ""))}`}</AppText> : null}
                  {typeof e.details["reason"] === "string" ? <AppText color={T.text2} style={s.cap}>{`السبب: ${String(e.details["reason"])}`}</AppText> : null}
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

export const CallForm: React.FC<{ school: string; onClose: () => void; onDone: (id: string) => void }> = ({ school, onClose, onDone }) => {
  const [q, setQ] = useState(""); const [dq, setDq] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const [student, setStudent] = useState<{ id: string; name: string } | null>(null);
  const [guardian, setGuardian] = useState("");
  const [cat, setCat] = useState("academic"); const [details, setDetails] = useState("");
  const [host, setHost] = useState<string[]>([]); const [slot, setSlot] = useState<{ d: string; t: string } | null>(null);
  const students = useLoad(() => (student ? Promise.resolve([]) : gvStudents(school, dq)), [school, dq, student?.id]);
  const guardians = useLoad(() => (student ? gvGuardians(student.id) : Promise.resolve([])), [student?.id]);
  const { busy, run, node } = useRunner();
  const save = () => run(async () => onDone(await gvCreate({ source: "school", student_id: student?.id, guardian_id: guardian, reason_cat: cat, details, host_id: host[0], slot_date: slot?.d, slot_time: slot?.t })), "أُرسل الاستدعاء لولي الأمر");
  return (
    <Sheet visible title="استدعاء ولي أمر" onClose={onClose} footer={<><StaffBtn title={busy ? "جارٍ الإرسال…" : "إرسال الاستدعاء"} disabled={!student || !guardian || !host[0] || !slot || busy} onPress={() => void save()} /><StaffBtn title="إلغاء" variant="secondary" onPress={onClose} /></>}>
      <AppText weight="bold" color={T.ink} style={s.cap}>الطالب</AppText>
      {student ? (
        <StaffActions><AppText weight="bold" color={T.ink} style={s.cap}>{student.name}</AppText><StaffBtn title="تغيير" variant="ghost" onPress={() => { setStudent(null); setGuardian(""); }} /></StaffActions>
      ) : (
        <>
          <TextField label="ابحث باسم الطالب أو رقم الهوية" value={q} onChangeText={setQ} />
          {students.loading && !students.data ? <DataState loading /> : students.error ? <DataState error onRetry={students.reload} /> : !students.data?.length ? <DataState empty emptyTitle="لا يوجد طلاب مطابقون" /> : (
            <View style={{ gap: 4 }}>{students.data.slice(0, 25).map((x) => (
              <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={x.name} onPress={() => setStudent(x)} style={s.item}><AppText weight="bold" color={T.ink} style={s.cap}>{x.name}</AppText><AppText color={T.text2} style={s.cap}>{x.section ?? ""}</AppText></Pressable>
            ))}</View>
          )}
        </>
      )}
      {student ? (
        <>
          <AppText weight="bold" color={T.ink} style={s.cap}>ولي الأمر المرتبط</AppText>
          {guardians.loading && !guardians.data ? <DataState loading /> : !guardians.data?.length ? <AppText color={T.text2} style={s.cap}>لا يوجد ولي أمر موثّق مرتبط بهذا الطالب.</AppText> : guardians.data.map((g) => (
            <Toggle key={g.id} label={`${g.name}${g.relationship ? ` (${g.relationship})` : ""}${g.has_account ? "" : " — ليس له حساب في المنصة"}`} value={guardian === g.id} disabled={!g.has_account} onChange={(on) => setGuardian(on ? g.id : "")} />
          ))}
        </>
      ) : null}
      <PickField label="تصنيف السبب" value={cat} options={Object.keys(GV_REASONS)} fmt={(k) => GV_REASONS[k] ?? k} onChange={setCat} />
      <TextField label="التفاصيل" value={details} onChangeText={setDetails} multiline maxLength={1000} />
      <PersonPick purpose="visit_host" school={school} single value={host} onChange={setHost} label="المسؤول الذي سيقابله" />
      <AppText weight="bold" color={T.ink} style={s.cap}>الموعد المقترح</AppText>
      <SlotPicker school={school} value={slot} onChange={setSlot} />
      {node}
    </Sheet>
  );
};

export const RequestForm: React.FC<{ onClose: () => void; onDone: (id: string) => void }> = ({ onClose, onDone }) => {
  const kids = useLoad(() => gvMyChildren(), []);
  const [kid, setKid] = useState(""); const [cat, setCat] = useState("academic"); const [details, setDetails] = useState("");
  const [slot, setSlot] = useState<{ d: string; t: string } | null>(null);
  const [review, setReview] = useState(false);
  const { busy, run, node } = useRunner();
  const k = kids.data?.find((x) => x.student_id === kid);
  useEffect(() => { if (!kid && kids.data?.length === 1) setKid(kids.data[0]!.student_id); }, [kids.data, kid]);
  const save = () => run(async () => onDone(await gvCreate({ source: "guardian", student_id: kid, reason_cat: cat, details, slot_date: slot?.d, slot_time: slot?.t })), "أُرسل طلب الزيارة للمدرسة");
  return (
    <Sheet visible title="طلب زيارة للمدرسة" onClose={onClose} footer={review ? <><StaffBtn title={busy ? "جارٍ الإرسال…" : "تأكيد الإرسال"} disabled={busy} onPress={() => void save()} /><StaffBtn title="تعديل" variant="secondary" disabled={busy} onPress={() => setReview(false)} /></> : <><StaffBtn title="مراجعة الطلب" disabled={!kid || details.trim().length < 3 || !slot} onPress={() => setReview(true)} /><StaffBtn title="إلغاء" variant="secondary" onPress={onClose} /></>}>
      {kids.loading && !kids.data ? <DataState loading /> : kids.error ? <DataState error onRetry={kids.reload} /> : !kids.data?.length ? <AppText color={T.text2} style={s.cap}>لا يوجد أبناء مرتبطون بحسابك ومفعّلون.</AppText> : review && k && slot ? (
        <>
          <Notice tone="info" title="راجع تفاصيل الطلب قبل الإرسال">سيصل الطلب للمدرسة بانتظار تأكيد الموعد.</Notice>
          <Field2 k="الابن / الابنة" v={k.student} /><Field2 k="المدرسة" v={k.school} /><Field2 k="تصنيف السبب" v={GV_REASONS[cat] ?? cat} />
          <Field2 k="الموعد" v={`${dayName(slot.d)} ${num(slot.d)} — الساعة ${num(slot.t)}`} /><Field2 k="تفاصيل السبب" v={details} />
        </>
      ) : (
        <>
          <PickField label="الابن / الابنة" value={kid} options={kids.data.map((x) => x.student_id)} fmt={(id) => { const x = kids.data!.find((y) => y.student_id === id); return x ? `${x.student} — ${x.school}` : id; }} onChange={(v) => { setKid(v); setSlot(null); }} />
          {k ? <AppText color={T.text2} style={s.cap}>{`المدرسة: ${k.school}`}</AppText> : null}
          <PickField label="تصنيف السبب" value={cat} options={Object.keys(GV_REASONS)} fmt={(x) => GV_REASONS[x] ?? x} onChange={setCat} />
          <TextField label="تفاصيل السبب" value={details} onChangeText={setDetails} multiline maxLength={1000} />
          {k ? <><AppText weight="bold" color={T.ink} style={s.cap}>اختر اليوم والموعد</AppText><SlotPicker key={k.school_id} school={k.school_id} days={41} value={slot} onChange={setSlot} /></> : null}
        </>
      )}
      {node}
    </Sheet>
  );
};

export const SettingsTab: React.FC<{ school: string }> = ({ school }) => {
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
        <AppText weight="extrabold" color={T.ink} style={s.t}>المواعيد الصباحية</AppText>
        {!f.configured ? <AppText color={T.text2} style={s.cap}>لم تُحفظ مواعيد لهذه المدرسة بعد، فلن تظهر خانات للحجز حتى تحفظها. التوقيت المعتمد: الرياض.</AppText> : null}
        <Toggle label="استقبال الزيارات مفعّل" value={f.enabled} onChange={(v) => setF({ ...f, enabled: v })} />
        <AppText weight="bold" color={T.ink} style={s.cap}>أيام الزيارة</AppText>
        {GV_DAYS.map((d, i) => <Toggle key={d} label={d} value={f.days.includes(i)} onChange={(on) => toggleDay(i, on)} />)}
        <TimeField showLabel label="من" value={f.start_time.slice(0, 5)} onChange={(v) => setF({ ...f, start_time: v })} />
        <TimeField showLabel label="إلى" value={f.end_time.slice(0, 5)} onChange={(v) => setF({ ...f, end_time: v })} />
        <TextField label="مدة الخانة (دقيقة)" value={String(f.slot_minutes)} keyboardType="number-pad" ltr maxLength={3} onChangeText={(v) => setF({ ...f, slot_minutes: Number(v.replace(/\D/g, "")) || 0 })} />
        <StaffActions><StaffBtn title="حفظ المواعيد" disabled={busy} onPress={() => void run(() => gvSettingsSave(school, f), "حُفظت مواعيد الزيارة", q.reload)} /></StaffActions>
      </SCard>
      <SCard>
        <AppText weight="extrabold" color={T.ink} style={s.t}>أيام الإغلاق والإجازات</AppText>
        <DateField label="التاريخ" value={cd} min={riyadhToday()} onChange={setCd} />
        <TextField label="السبب" value={cr} onChangeText={setCr} placeholder="إجازة، اختبارات…" maxLength={120} />
        <StaffActions><StaffBtn title="إضافة" disabled={!cd || busy} onPress={() => void run(() => gvClosureAdd(school, cd, cr), "أُضيف يوم الإغلاق", () => { setCd(""); setCr(""); q.reload(); })} /></StaffActions>
        {!f.closures.length ? <AppText color={T.text2} style={s.cap}>لا أيام إغلاق قادمة.</AppText> : f.closures.map((c) => (
          <View key={c.id} style={s.item}>
            <AppText weight="bold" color={T.ink} style={s.cap}>{`${dayName(c.on_date)} ${num(c.on_date)}`}</AppText>
            {c.reason ? <AppText color={T.text2} style={s.cap}>{c.reason}</AppText> : null}
            <StaffActions><StaffBtn title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("حذف يوم الإغلاق؟", undefined, "حذف")) await run(() => gvClosureDel(c.id), "حُذف يوم الإغلاق", q.reload); }} /></StaffActions>
          </View>
        ))}
      </SCard>
      {node}
      {ask.node}
    </>
  );
};

const s = StyleSheet.create({
  t: { fontSize: 14.5, lineHeight: 22 },
  cap: { fontSize: 12.5, lineHeight: 19 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6, alignItems: "center" },
  item: { borderWidth: 1, borderColor: "#E3EEE9", borderRadius: 14, padding: 10, marginTop: 8, gap: 2 },
  slot: { minWidth: 64, minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: "#D6E3DD", alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  slotOn: { backgroundColor: "#0F5145", borderColor: "#0F5145" },
  log: { backgroundColor: "#F4F9F7", borderRadius: 12, padding: 8 },
});
