/**
 * الأنشطة والفعاليات (الرحلات، الفعاليات العامة، الدورات، الطلبات، النماذج، التقارير، التقويم، فعاليات أبنائي).
 * المصدر في الويب: routes/_authenticated/app/events.tsx + components/events/{item,calendar,section-forms,form-editor}.tsx.
 * الصلاحيات: evt_trips/evt_general/evt_courses (view/create/edit/publish/export/apps/link/consents/attend، tpl_view) من evt_caps وevt_get.caps،
 * والتفويض على الدورة (delegated). الخادم هو الحكم؛ الواجهة تُخفي الأزرار فقط. عرض فقط = بلا أزرار إنشاء/تعديل.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { SBadge, SCard, SChips, SSearch, SSubPage } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffActions, StaffBtn } from "../../../components/staff/StaffKit";
import { admCalendar, evtCalendar, evtCaps, evtGet, evtList, evtReport, type EvtRow, type Kind } from "../../../api/staff-events";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { Share, Linking } from "react-native";
import { CONFIG } from "../../../config";
import {
  CAL_KIND, EVT_TAB_LABELS, ITEM_STATUS, KIND, KIND_PLURAL, MODE, REG_STATE, addDays, calStatusLabel, canAny, dayName, evtTabs, fmtDT, hasEvents, isEvtKind, mergeCalendar, num, type EvtTab,
} from "../../../lib/staffCaps.events";
import { ExportBtn, PickField } from "./shared";
import { AppsList } from "./EventApps";
import { ItemDetail, ItemForm } from "./EventItem";
import { SectionForms } from "./EventForms";
import { EventFamily } from "./EventFamily";
import { useT, localeOf } from "../../../i18n";
import { useTheme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

const monthEnd = (m: string) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).toISOString().slice(0, 10);
const shiftMonth = (m: string, n: number) => { const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1)); return d.toISOString().slice(0, 7); };

const CourseLinks: React.FC<{ id: string }> = ({ id }) => {
  const tr = useT();
  const th = useTheme();
  const [msg, setMsg] = useState<string | null>(null);
  const get = async () => {
    try {
      const it = await evtGet(id);
      if (!it.token) { setMsg(tr("ev.noLinkPerm")); return null; }
      return `${CONFIG.platformUrl}/join/${it.token}`;
    } catch { setMsg(tr("ev.linkFailed")); return null; }
  };
  return (
    <View>
      <StaffActions>
        <StaffBtn title={tr("ev.copyLink")} variant="ghost" onPress={async () => { const u = await get(); if (u) void Share.share({ message: u }); }} />
        <StaffBtn title={tr("ev.previewLink")} variant="ghost" onPress={async () => { const u = await get(); if (u) void Linking.openURL(u); }} />
      </StaffActions>
      {msg ? <AppText color={dk(th, "#B42318", "fg")} style={{ fontSize: 12 }}>{msg}</AppText> : null}
    </View>
  );
};

const ItemList: React.FC<{ org: string; school: string | null; kind: Kind; open: (id: string) => void; tick: number }> = ({ org, school, kind, open, tick }) => {
  const tr = useT();
  const th = useTheme();
  const [status, setStatus] = useState("active");
  const [q, setQ] = useState(""); const [dq, setDq] = useState("");
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const list = useLoad(() => evtList(org, school, kind, status, dq), [org, school, kind, status, dq, tick]);
  useEffect(() => { const t = setInterval(list.reload, 30000); return () => clearInterval(t); }, [list.reload]);
  const ST = ["active", "", "draft", "published", "completed", "cancelled", "archived"];
  const STL: Record<string, string> = { active: tr("ev.st.active"), "": tr("ev.st.all"), draft: tr("ev.st.draft"), published: tr("ev.st.published"), completed: tr("ev.st.completed"), cancelled: tr("ev.st.cancelled"), archived: tr("ev.st.archived") };
  return (
    <View style={{ gap: 10 }}>
      <SSearch label={tr("ev.search")} value={q} onChange={setQ} placeholder={tr("ev.searchNamePh")} />
      <PickField label={tr("ev.status")} placeholder={tr("ev.all")} value={status} options={ST} fmt={(v) => STL[v] ?? v} onChange={setStatus} />
      {!list.data ? (list.error ? <DataState error onRetry={list.reload} /> : <DataState loading />) : !list.data.length ? <DataState empty emptyTitle={tr("ev.noneOfKind", { kind: KIND_PLURAL[kind] })} emptyHint={tr("ev.createHint")} /> : list.data.map((r) => {
        const [l, tok] = ITEM_STATUS[r.status] ?? [r.status, "muted" as const];
        return (
          <SCard key={r.id} onPress={() => open(r.id)} label={r.title}>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <AppText weight="extrabold" color={th.s.ink} style={{ flex: 1, fontSize: 14.5, lineHeight: 22 }}>{r.title}</AppText><SBadge label={l} tone={tok} />
            </View>
            <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`${KIND[r.kind]} · ${r.school}${r.first_at ? ` · ${fmtDT(r.first_at)}` : ""} · ${MODE[r.mode] ?? ""}`}</AppText>
            {r.kind === "course" ? <AppText color={th.s.ink} style={{ fontSize: 12 }}>{tr("ev.courseStats", { total: num(String(r.apps.total)), accepted: num(String(r.apps.accepted)), cap: r.capacity ? `/${num(String(r.capacity))}` : "" }) + (r.apps.new ? tr("ev.newSuffix", { n: num(String(r.apps.new)) }) : "") + (r.status === "published" ? ` · ${REG_STATE[r.reg_state] ?? ""}` : "")}</AppText> : null}
            {r.kind === "trip" && r.consents ? <AppText color={th.s.ink} style={{ fontSize: 12 }}>{tr("ev.tripConsents", { a: num(String(r.consents.approved)), d: num(String(r.consents.declined)) })}</AppText> : null}
            {r.kind === "course" ? <CourseLinks id={r.id} /> : null}
          </SCard>
        );
      })}
    </View>
  );
};

const Stat: React.FC<{ label: string; v: number; sub: string }> = ({ label, v, sub }) => { const th = useTheme(); return (
  <View style={{ flexGrow: 1, flexBasis: "46%" }}><SCard><AppText color={th.s.text2} style={{ fontSize: 12 }}>{label}</AppText><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 24 }}>{num(String(v))}</AppText><AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{sub}</AppText></SCard></View>
); };

const Summary: React.FC<{ org: string; school: string | null; showEvents: boolean; personalSchools: string[]; open: (id: string, kind: Kind) => void; schoolName?: string | undefined }> = ({ org, school, showEvents, personalSchools, open, schoolName }) => {
  const tr = useT();
  const all = useLoad(() => (showEvents ? evtList(org, school, null, "", "") : Promise.resolve([] as EvtRow[])), [org, school, showEvents]);
  const rows = all.data ?? [];
  const k = (kind: Kind) => rows.filter((r) => r.kind === kind && ["draft", "published"].includes(r.status));
  const pending = rows.filter((r) => r.kind === "course").reduce((s, r) => s + r.apps.new + r.apps.review + r.apps.info_needed, 0);
  return (
    <View style={{ gap: 12 }}>
      {showEvents ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {(["trip", "general", "course"] as Kind[]).map((kind) => <Stat key={kind} label={KIND_PLURAL[kind]} v={k(kind).length} sub={tr("ev.publishedCount", { n: num(String(k(kind).filter((r) => r.status === "published").length)) })} />)}
          <Stat label={tr("ev.pendingApps")} v={pending} sub={tr("ev.pendingAppsSub")} />
        </View>
      ) : null}
      <UnifiedCalendar org={org} evtSchool={school} showEvents={showEvents} personalSchools={personalSchools} openEvent={open} schoolName={schoolName} />
    </View>
  );
};


const TONE_DOT: Record<string, string> = { mint: "#0F7B5F", amber: "#D97706", blue: "#2563EB", violet: "#7C3AED", danger: "#DC2626", muted: "#94A3B8" };
/** شبكة الشهر (الأسبوع يبدأ السبت كما في الويب). الضغط على يوم يعرض أنشطته فقط. */
const MonthGrid: React.FC<{ month: string; today: string; byDay: Map<string, { kind: string }[]>; sel: string | null; onSel: (d: string | null) => void }> = ({ month, today, byDay, sel, onSel }) => {
  const tr = useT();
  const th = useTheme();
  const WK = tr("ev.wk").split(",");
  const lead = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 1) % 7;
  const n = Number(monthEnd(month).slice(8, 10));
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  while (cells.length % 7) cells.push(null);
  const rows: (string | null)[][] = []; for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row" }}>{WK.map((w, wi) => <AppText key={wi} color={th.s.text2} weight="bold" style={{ flex: 1, textAlign: "center", fontSize: 12 }}>{w}</AppText>)}</View>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 4 }}>
          {r.map((d, j) => {
            const its = d ? byDay.get(d) ?? [] : [];
            const kinds = [...new Set(its.map((x) => x.kind))].slice(0, 3);
            const on = d === sel;
            return d ? (
              <Pressable key={j} accessibilityRole="button" accessibilityLabel={tr("ev.dayA11y", { d, activities: its.length ? tr("ev.activitiesSuffix", { n: its.length }) : "" })} onPress={() => onSel(on ? null : d)}
                style={{ flex: 1, height: 46, borderRadius: 10, alignItems: "center", justifyContent: "center", gap: 3, backgroundColor: on ? th.s.primary : d === today ? dk(th, "#E3F3EC", "bg") : th.s.surface, borderWidth: 1, borderColor: dk(th, "#E2ECE7", "line") }}>
                <AppText weight="bold" color={on ? th.s.onPrimary : th.s.ink} style={{ fontSize: 13 }}>{String(Number(d.slice(8)))}</AppText>
                <View style={{ flexDirection: "row", gap: 3, height: 6 }}>{kinds.map((k) => <View key={k} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: on ? th.s.onPrimary : dk(th, TONE_DOT[CAL_KIND[k]?.tone ?? "muted"], "fg") }} />)}</View>
              </Pressable>
            ) : <View key={j} style={{ flex: 1, height: 46 }} />;
          })}
        </View>
      ))}
    </View>
  );
};

const UnifiedCalendar: React.FC<{ org: string; evtSchool: string | null; showEvents: boolean; personalSchools: string[]; openEvent: (id: string, kind: Kind) => void; schoolName?: string | undefined }> = ({ org, evtSchool, showEvents, personalSchools, openEvent, schoolName }) => {
  const tr = useT();
  const th = useTheme();
  const today = riyadhToday();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [kind, setKind] = useState("");
  const [selDay, setSelDay] = useState<string | null>(null);
  const first = `${month}-01`; const last = monthEnd(month);
  const q = useLoad(async () => {
    const [e, a] = await Promise.all([
      showEvents ? evtCalendar(org, evtSchool, first, last) : Promise.resolve([]),
      Promise.all(personalSchools.map((s) => admCalendar(s, first, last))).then((r) => r.flat()),
    ]);
    return mergeCalendar(e, a);
  }, [org, evtSchool, showEvents, personalSchools.join(","), month]);
  const items = (q.data ?? []).filter((r) => !kind || r.kind === kind || (kind === "events" && isEvtKind(r.kind)) || (kind === "admin" && !isEvtKind(r.kind)));
  const byDay = useMemo(() => { const m = new Map<string, typeof items>(); for (const i of items) m.set(i.day, [...(m.get(i.day) ?? []), i]); return m; }, [q.data, kind]); // eslint-disable-line react-hooks/exhaustive-deps
  const days = useMemo(() => { const m = new Map<string, typeof items>(); for (const i of items.filter((x) => !selDay || x.day === selDay)) m.set(i.day, [...(m.get(i.day) ?? []), i]); return [...m.entries()]; }, [q.data, kind, selDay]); // eslint-disable-line react-hooks/exhaustive-deps
  const kinds = [...(showEvents ? ["events"] : []), ...(personalSchools.length ? ["admin"] : [])];
  const kindOpts = ["", ...(showEvents && personalSchools.length ? kinds : []), ...Object.keys(CAL_KIND).filter((x) => (isEvtKind(x) ? showEvents : personalSchools.length > 0))];
  const KL = (v: string) => (v === "" ? tr("ev.allKinds") : v === "events" ? tr("ev.eventsOnly") : v === "admin" ? tr("ev.adminOnly") : CAL_KIND[v]?.label ?? v);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <StaffBtn title={tr("ev.prevMonth")} variant="secondary" onPress={() => { setSelDay(null); setMonth(shiftMonth(month, -1)); }} />
        <AppText weight="extrabold" color={th.s.ink} style={{ flex: 1, textAlign: "center", fontSize: 15 }}>{new Date(`${first}T12:00:00Z`).toLocaleDateString(localeOf(undefined, true), { month: "long", year: "numeric", timeZone: "UTC" })}</AppText>
        <StaffBtn title={tr("ev.nextMonth")} variant="secondary" onPress={() => { setSelDay(null); setMonth(shiftMonth(month, 1)); }} />
      </View>
      <MonthGrid month={month} today={today} byDay={byDay} sel={selDay} onSel={setSelDay} />
      <PickField label={tr("ev.kind")} placeholder={tr("ev.allKinds")} value={kind} options={kindOpts} fmt={KL} onChange={setKind} />
      <ExportBtn title={tr("ev.calExportTitle", { name: schoolName ?? "" })} head={[tr("ev.col.date"), tr("ev.col.day"), tr("ev.col.kind"), tr("ev.col.title"), tr("ev.col.time"), tr("ev.col.status")]} rows={items.map((i) => [i.day, dayName(i.day), CAL_KIND[i.kind]?.label ?? i.kind, i.title, i.start ? `${i.start}${i.end ? `–${i.end}` : ""}` : "", calStatusLabel(i.kind, i.status)])} disabled={!items.length} />
      {!q.data ? (q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />) : !days.length ? <DataState empty emptyTitle={tr("ev.noMonthActivities")} /> : days.map(([day, list]) => (
        <View key={day} style={{ gap: 6 }}>
          <AppText weight="extrabold" color={day === today ? th.s.primary : th.s.ink} style={{ fontSize: 13.5 }}>{`${dayName(day)} ${num(day)}${day === today ? tr("ev.todaySuffix") : ""}`}</AppText>
          {list.map((i) => {
            const ck = CAL_KIND[i.kind] ?? { label: i.kind, tone: "muted" as const };
            return (
              <SCard key={i.key} onPress={isEvtKind(i.kind) && showEvents ? () => openEvent(i.id, i.kind as Kind) : undefined} label={i.title}>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                  <AppText weight="bold" color={th.s.ink} style={{ flex: 1, fontSize: 13.5, lineHeight: 21 }}>{i.title}</AppText><SBadge label={ck.label} tone={ck.tone} />
                </View>
                <AppText color={th.s.text2} style={{ fontSize: 12 }}>{`${i.start ? `${num(i.start)}${i.end ? `–${num(i.end)}` : ""} · ` : ""}${calStatusLabel(i.kind, i.status)}${i.school ? ` · ${i.school}` : ""}`}</AppText>
              </SCard>
            );
          })}
        </View>
      ))}
    </View>
  );
};

const Reports: React.FC<{ org: string; school: string | null; schoolName?: string | undefined }> = ({ org, school, schoolName }) => {
  const tr = useT();
  const th = useTheme();
  const [kind, setKind] = useState("");
  const q = useLoad(() => evtReport(org, school, (kind || null) as Kind | null), [org, school, kind]);
  const rows = q.data ?? [];
  const head = [tr("ev.rep.name"), tr("ev.rep.kind"), tr("ev.rep.school"), tr("ev.rep.status"), tr("ev.rep.firstAt"), tr("ev.rep.apps"), tr("ev.rep.accepted"), tr("ev.rep.rejected"), tr("ev.rep.pending"), tr("ev.rep.capacity"), tr("ev.rep.seatsLeft"), tr("ev.rep.consents"), tr("ev.rep.attRate")];
  const body = rows.map((r) => [r.title, KIND[r.kind], r.school, ITEM_STATUS[r.status]?.[0] ?? r.status, r.first_at ? fmtDT(r.first_at) : "", r.apps.total, r.apps.accepted, r.apps.rejected, r.apps.new + r.apps.review + r.apps.info_needed,
    r.capacity ?? "", r.capacity ? Math.max(0, r.capacity - r.apps.accepted) : "", r.consents ? tr("ev.rep.consentsCell", { a: r.consents.approved, d: r.consents.declined }) : "", r.att.marked ? `${Math.round((100 * r.att.present) / r.att.marked)}%` : "—"]);
  return (
    <View style={{ gap: 10 }}>
      <PickField label={tr("ev.kind")} placeholder={tr("ev.allKinds")} value={kind} options={["", "trip", "general", "course"]} fmt={(v) => (v ? KIND[v as Kind] : tr("ev.allKinds"))} onChange={setKind} />
      <ExportBtn title={tr("ev.repTitle", { name: schoolName ?? tr("ev.allSchools") })} head={head} rows={body} disabled={!rows.length} />
      <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("ev.aggregateNote")}</AppText>
      {!q.data ? (q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />) : !rows.length ? <DataState empty emptyTitle={tr("ev.noData")} /> : rows.map((r) => {
        const [l, tok] = ITEM_STATUS[r.status] ?? [r.status, "muted" as const];
        return (
          <SCard key={r.id}>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}><AppText weight="bold" color={th.s.ink} style={{ flex: 1, fontSize: 14 }}>{r.title}</AppText><SBadge label={l} tone={tok} /></View>
            <AppText color={th.s.text2} style={{ fontSize: 12 }}>{`${KIND[r.kind]} · ${r.school}${r.first_at ? ` · ${fmtDT(r.first_at)}` : ""}`}</AppText>
            <AppText color={th.s.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("ev.appsLine", { total: num(String(r.apps.total)), accepted: num(String(r.apps.accepted)), rejected: num(String(r.apps.rejected)), pending: num(String(r.apps.new + r.apps.review + r.apps.info_needed)) }) + (r.capacity ? tr("ev.capacityLine", { cap: num(String(r.capacity)), left: num(String(Math.max(0, r.capacity - r.apps.accepted))) }) : "")}</AppText>
            {r.consents ? <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("ev.tripConsentsLine", { a: num(String(r.consents.approved)), d: num(String(r.consents.declined)) })}</AppText> : null}
            <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("ev.attRateLine", { p: r.att.marked ? tr("shell.pct", { n: num(String(Math.round((100 * r.att.present) / r.att.marked))) }) : "—" })}</AppText>
          </SCard>
        );
      })}
    </View>
  );
};

export const StaffEvents: React.FC<{ onBack: () => void; initialTab?: EvtTab }> = ({ onBack, initialTab }) => {
  const tr = useT();
  const th = useTheme();
  const { active } = useAuth();
  const org = active?.orgId ?? null;
  const caps = useLoad(() => (org ? evtCaps(org) : Promise.reject(new Error("no org"))), [org]);
  const [tab, setTab] = useState<EvtTab | null>(initialTab ?? null);
  const [school, setSchool] = useState("");
  const [creating, setCreating] = useState<Kind | null>(null);
  const [item, setItem] = useState<string | null>(null);
  const [appStatus, setAppStatus] = useState("");
  const [appOpen, setAppOpen] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const bump = () => { setTick((x) => x + 1); caps.reload(); };
  const c = caps.data;
  const role = active?.role ?? "";
  const staff = hasEvents(c);
  const tabs = c ? evtTabs(c, role, !!active?.schoolId) : [];
  const cur: EvtTab | undefined = tab && tabs.includes(tab) ? tab : tabs[0];
  const familyRole = role === "guardian" || role === "student";
  const personalOnly = !!c && !staff && !familyRole && !!active?.schoolId;
  const branch = school || (c?.owner ? "" : active?.schoolId ?? "");
  const createSchool = branch || (c && c.schools.length === 1 ? c.schools[0]!.id : "");
  const kindTab = cur === "trip" || cur === "general" || cur === "course" ? cur : null;
  const canCreate = (k: Kind) => !!c?.schools.find((s) => s.id === createSchool)?.[k]?.["create"];
  const personalSchools = familyRole ? [] : branch ? [branch] : c?.owner ? c.schools.map((s) => s.id) : active?.schoolId ? [active.schoolId] : [];
  return (
    <SSubPage title={tr("ev.pageTitle")} subtitle={personalOnly ? active?.schoolName ?? undefined : staff ? tr("ev.manageSub", { name: (c?.owner ? active?.orgName : active?.schoolName) ?? "" }) : undefined} onBack={item ? () => { setItem(null); setAppOpen(null); } : creating ? () => setCreating(null) : onBack} refreshing={caps.loading} onRefresh={bump}>
      {!c ? (caps.error ? <DataState error onRetry={caps.reload} /> : <DataState loading />) : !tabs.length ? <DataState empty emptyTitle={tr("ev.noneForYou")} emptyHint={tr("ev.noAccessHint")} /> : (
        <>
          {staff && c.schools.length > 1 ? <PickField label={tr("ev.school")} value={branch} options={[...(c.owner ? [""] : []), ...c.schools.map((s) => s.id)]} fmt={(v) => (v ? c.schools.find((s) => s.id === v)?.name ?? "" : tr("ev.allSchools"))} onChange={setSchool} /> : null}
          {staff && kindTab && !item && !creating ? (canCreate(kindTab) ? (
            <StaffActions><StaffBtn title={kindTab === "course" ? tr("ev.newCourse") : kindTab === "trip" ? tr("ev.newTrip") : tr("ev.newEvent")} onPress={() => setCreating(kindTab)} /></StaffActions>
          ) : !createSchool ? <AppText color={th.s.text2} style={{ fontSize: 12 }}>{tr("ev.pickSchoolToCreate")}</AppText> : <Notice tone="info">{tr("ev.viewOnly")}</Notice>) : null}
          {creating && createSchool ? (
            <ItemForm kind={creating} school={createSchool} onClose={() => setCreating(null)} onDone={(id) => { setCreating(null); setItem(id); setTick((x) => x + 1); }} />
          ) : item ? (
            <ItemDetail key={item} id={item} app={appOpen} onChanged={() => setTick((x) => x + 1)} onClose={() => { setItem(null); setAppOpen(null); }} />
          ) : (
            <>
              {tabs.length > 1 ? <SChips label={tr("ev.sections")} value={cur!} onChange={(v: EvtTab) => setTab(v)} items={tabs.map((k) => ({ key: k, label: EVT_TAB_LABELS[k] }))} /> : null}
              {cur === "summary" && org ? <Summary org={org} school={branch || null} showEvents={staff} schoolName={c.owner && !branch ? active?.orgName : active?.schoolName ?? undefined} personalSchools={personalSchools} open={(id) => setItem(id)} /> : null}
              {kindTab && org ? <ItemList org={org} school={branch || null} kind={kindTab} tick={tick} open={setItem} /> : null}
              {cur === "apps" && org ? <AppsList org={org} school={branch || null} status={appStatus} setStatus={setAppStatus} showItem open={(_id, it) => { setAppOpen(_id); setItem(it); }} refreshKey={tick} /> : null}
              {cur === "forms" && org ? <SectionForms org={org} /> : null}
              {cur === "reports" && org ? <Reports org={org} school={branch || null} schoolName={c.schools.find((s) => s.id === branch)?.name} /> : null}
              {cur === "family" ? <EventFamily /> : null}
              {staff && cur === "summary" ? <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("ev.visitsNote")}</AppText> : null}
            </>
          )}
        </>
      )}
    </SSubPage>
  );
};
void addDays; void canAny;
