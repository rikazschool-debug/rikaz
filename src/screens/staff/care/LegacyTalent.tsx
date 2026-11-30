/**
 * رعاية الموهوبين: «السجلات السابقة (محفوظة كما هي)»، أي EducationDesk kinds=["talent"] بالويب.
 * مصدر الويب: components/gifted/hub.tsx (details داخل تبويب الطلبة) + components/education/desk.tsx (القائمة والتصفية و RecordDetail).
 * الصلاحيات: من الخادم فقط: edu_find (can_create/can_export لكل قائمة)، edu_detail.can_edit لكل سجل؛ edu_follow يتحقق من الصلاحية.
 * متابعة الأهداف: صندوق اختيار لكل هدف (edu_follow بـ _goal/_completed) + إضافة متابعة نصية حرة (_goal=null). لا تغيير للأهداف.
 * لوحة المعلومات: edu_stats بنفس التصفية (EduDashboard بالويب، ونقر شريط يضبط التصفية). الإضافة: can_create؛ التعديل: can_edit وحالة غير مغلق (TalentEditor).
 * التصدير: can_export، كل الصفوف بصفحات 500 عبر edu_find بأعمدة الويب (useCareExport). الطباعة ويب فقط (قرار المالك) ولم تُنفذ.
 */
/**
 * رعاية الموهوبين: «السجلات السابقة (محفوظة كما هي)»، أي EducationDesk kinds=["talent"] بالويب.
 * مصدر الويب: components/gifted/hub.tsx (details داخل تبويب الطلبة) + components/education/desk.tsx (القائمة والتصفية و RecordDetail).
 * الصلاحيات: من الخادم فقط: edu_find (can_create/can_export لكل قائمة)، edu_detail.can_edit لكل سجل؛ edu_follow يتحقق من الصلاحية.
 * متابعة الأهداف: صندوق اختيار لكل هدف (edu_follow بـ _goal/_completed) + إضافة متابعة نصية حرة (_goal=null). لا تغيير للأهداف.
 * لوحة المعلومات: edu_stats بنفس التصفية (EduDashboard بالويب، ونقر شريط يضبط التصفية). الإضافة: can_create؛ التعديل: can_edit وحالة غير مغلق (TalentEditor).
 * التصدير: can_export، كل الصفوف بصفحات 500 عبر edu_find بأعمدة الويب (useCareExport). الطباعة ويب فقط (قرار المالك) ولم تُنفذ.
 */
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Award } from "../../../lib/icons";

import { AppText } from "../../../components/ui";
import { SSearch } from "../../../components/student/SKit";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, type StaffTone } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { careRpc as rpc, schoolDay } from "../../../api/staff-care";
import { EDU_AREAS, EDU_CATEGORIES, EDU_LABELS, EDU_LEVELS, EDU_PRIORITY, EDU_TEXT, EMPTY_FILTER, goalDone, isOverdue, planProgress, statusOptions, type EduFilter, type EduRecord } from "./model/edu";
import { FormBox, Note, Pick, Toggle, Fld, Sub, Kpi, KpiGrid, Bar, useCareExport, fmtDateTime, fmtDay, ltr } from "./careKit";
import { TalentEditor } from "./TalentEditor";
import { AlertTriangle, CalendarDays, CheckCircle2, ClipboardList, Flag } from "../../../lib/icons";
import { filterLabels, type EduStats } from "./model/edu";
import { t as tt } from "../../../i18n";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
type List = { rows: EduRecord[]; total: number; can_create: boolean; can_export: boolean };
const KIND = "talent" as const;
const TONE: Record<string, StaffTone> = { open: "blue", following: "mint", completed: "muted", closed: "muted" };

export const LegacyTalent: React.FC<{ school: string; startOpen?: boolean }> = ({ school, startOpen }) => { const th = useTheme(); 
  const [open, setOpen] = useState(!!startOpen);
  const [f, setF] = useState<EduFilter>(EMPTY_FILTER);
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<"dashboard" | "records">("dashboard");
  const [editing, setEditing] = useState<"new" | EduRecord | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState("");
  const { shareTable, node: exportNode } = useCareExport();
  const stats = useLoad(() => (open && school ? rpc<EduStats>("edu_stats", { _school: school, _kind: KIND, _f: f }) : Promise.resolve(null)), [open, school, JSON.stringify(f)]);
  const list = useLoad(() => (open && school ? rpc<List>("edu_find", { _school: school, _kind: KIND, _f: f, _offset: page * 25, _limit: 25 }) : Promise.resolve(null)), [open, school, JSON.stringify(f), page]);
  const set = (p: Partial<EduFilter>) => { setF({ ...f, ...p }); setPage(0); };
  const today = schoolDay();
  const total = list.data?.total ?? 0;
  const filtered = JSON.stringify(f) !== JSON.stringify(EMPTY_FILTER);
  const doExport = async () => {
    setExporting(true); setExportMsg("");
    try {
      const all: EduRecord[] = []; let offset = 0; let tot = 0;
      do { const res = await rpc<List>("edu_find", { _school: school, _kind: KIND, _f: f, _offset: offset, _limit: 500 }); tot = res.total; all.push(...res.rows); offset += 500; if (!res.rows.length) break; } while (offset < tot);
      const s0 = stats.data;
      await shareTable(tt("legacy.1", { v0: EDU_LABELS[KIND] }), filterLabels(KIND, f), [tt("legacy.2"), tt("legacy.3"), tt("legacy.4"), EDU_AREAS[KIND].label, tt("legacy.5"), tt("legacy.6"), tt("legacy.7"), tt("legacy.8"), tt("legacy.9"), tt("legacy.10")],
        all.map((r) => [r.person, r.title, EDU_CATEGORIES[KIND][r.category] ?? r.category, EDU_AREAS[KIND].options[r.area] ?? "", EDU_PRIORITY[r.priority] ?? "", r.record_date, r.due_date ?? "", statusOptions(KIND)[r.status] ?? r.status, r.goals.length ? `${r.goals_done ?? 0}/${r.goals.length}` : "", r.course ?? ""]),
        s0 ? tt("legacy.11", { total: s0.total, open: s0.open, overdue: s0.overdue }) : "");
    } catch { setExportMsg(tt("legacy.12")); } finally { setExporting(false); }
  };
  const done = (id: string | null) => { setEditing(null); list.reload(); stats.reload(); if (id) setSel(id); };
  return (
    <FormBox title={tt("legacy.13")}>
      <Button title={open ? tt("legacy.14") : tt("legacy.15")} variant="secondary" onPress={() => { setOpen(!open); setSel(null); }} />
      {open && editing ? <TalentEditor school={school} {...(editing === "new" ? {} : { row: editing })} done={done} /> : null}
      {open && !editing && sel ? <RecordDetail id={sel} onBack={() => setSel(null)} onChanged={() => { list.reload(); stats.reload(); }} onEdit={setEditing} /> : null}
      {open && !editing && !sel ? (
        <>
          {list.data?.can_create ? <StaffActions><Button title={tt("legacy.16")} onPress={() => setEditing("new")} /></StaffActions> : null}
          <StaffActions>
            <Button title={tt("legacy.17")} variant={view === "dashboard" ? "primary" : "secondary"} onPress={() => setView("dashboard")} />
            <Button title={tt("legacy.18")} variant={view === "records" ? "primary" : "secondary"} onPress={() => setView("records")} />
          </StaffActions>
          <Note>{EDU_TEXT[KIND].hint}</Note>
          {view === "dashboard" && filtered ? <><Note>{tt("legacy.19", { v0: filterLabels(KIND, f).join(" · ") })}</Note><StaffActions><Button title={tt("legacy.20")} variant="ghost" onPress={() => { setF(EMPTY_FILTER); setPage(0); }} /></StaffActions></> : null}
          {view === "dashboard" && stats.data ? <Dashboard s={stats.data} f={f} pick={(k, x) => { set({ [k]: x } as Partial<EduFilter>); }} /> : null}
          {view === "dashboard" && !stats.data ? <Note tone={stats.error ? "danger" : "muted"}>{stats.error ? tt("legacy.21") : tt("legacy.22")}</Note> : null}
          {view === "records" ? <>
          <SSearch value={f.q} onChange={(q) => set({ q })} placeholder={tt("legacy.23")} label={tt("legacy.24")} />
          <Pick label={tt("legacy.4")} value={f.category} options={EDU_CATEGORIES[KIND]} onChange={(category) => set({ category })} empty={tt("legacy.25")} />
          <Pick label={EDU_AREAS[KIND].label} value={f.area} options={EDU_AREAS[KIND].options} onChange={(area) => set({ area })} empty={tt("legacy.26")} />
          <Pick label={tt("legacy.8")} value={f.status} options={statusOptions(KIND)} onChange={(status) => set({ status })} empty={tt("legacy.27")} />
          <Pick label={tt("legacy.5")} value={f.priority} options={EDU_PRIORITY} onChange={(priority) => set({ priority })} empty={tt("legacy.28")} />
          <Toggle label={tt("legacy.29")} value={f.overdue} onChange={(overdue) => set({ overdue })} />
          {filtered ? <StaffActions><Button title={tt("legacy.20")} variant="ghost" onPress={() => { setF(EMPTY_FILTER); setPage(0); }} /></StaffActions> : null}
          <StaffList loading={list.loading} error={list.error} rows={list.data?.rows ?? []} emptyTitle={filtered ? tt("legacy.30") : tt("legacy.31")} onRetry={list.reload} render={(r) => (
            <StaffRow key={r.id} icon={Award} tone={isOverdue(r, today) ? "amber" : TONE[r.status] ?? "muted"} title={r.title} onPress={() => setSel(r.id)} lines={[
              [r.person, EDU_CATEGORIES[KIND][r.category] ?? r.category].filter(Boolean).join(" · "),
              [statusOptions(KIND)[r.status] ?? r.status, EDU_PRIORITY[r.priority], r.goals.length ? tt("legacy.32", { v0: ltr(`${r.goals_done ?? 0}/${r.goals.length}`) }) : "", r.due_date ? tt("legacy.33", { v0: ltr(r.due_date) }) : "", isOverdue(r, today) ? tt("legacy.34") : ""].filter(Boolean).join(" · "),
            ]} />
          )} />
          {total > 25 ? (
            <StaffActions>
              <Button title={tt("legacy.35")} variant="secondary" disabled={!page} onPress={() => setPage(page - 1)} />
              <AppText color={(th.isDark ? th.x.link : "#0F5145")} weight="bold" style={{ fontSize: 13 }}>{ltr(`${page + 1} / ${Math.ceil(total / 25)}`)}</AppText>
              <Button title={tt("legacy.36")} variant="secondary" disabled={(page + 1) * 25 >= total} onPress={() => setPage(page + 1)} />
            </StaffActions>
          ) : null}
          {list.data?.can_export ? <StaffActions><Button title={exporting ? tt("legacy.37") : tt("legacy.38")} variant="secondary" disabled={exporting || !total} onPress={() => void doExport()} /></StaffActions> : null}
          {exportMsg ? <Note tone="danger">{exportMsg}</Note> : null}
          {exportNode}
          </> : null}
        </>
      ) : null}
    </FormBox>
  );
};

export const RecordDetail: React.FC<{ id: string; onBack: () => void; onChanged: () => void; onEdit?: (r: EduRecord) => void }> = ({ id, onBack, onChanged, onEdit }) => { const th = useTheme(); 
  const d = useLoad(() => rpc<EduRecord>("edu_detail", { _id: id }), [id]);
  const { busy, run, node } = useRunner();
  const [note, setNote] = useState("");
  const r = d.data;
  if (!r) return <StaffList loading={d.loading} error={d.error} rows={[]} emptyTitle="" onRetry={d.reload} render={() => null} />;
  const fu = r.followups ?? [];
  const p = planProgress(r.goals, fu);
  const text = EDU_TEXT[r.kind];
  const follow = (goal: number | null, completed: boolean | null) => run(
    () => rpc("edu_follow", { _id: id, _rev: r.rev, _goal: goal, _completed: completed, _note: note.trim() || (goal === null ? "" : completed ? tt("legacy.39") : tt("legacy.40")) }),
    "", () => { setNote(""); onChanged(); d.reload(); });
  const facts: [string, string][] = ([[tt("legacy.4"), EDU_CATEGORIES[r.kind][r.category] ?? r.category], [EDU_AREAS[r.kind].label, EDU_AREAS[r.kind].options[r.area] ?? ""], [tt("legacy.5"), EDU_PRIORITY[r.priority] ?? ""], [tt("legacy.6"), fmtDay(r.record_date)], [tt("legacy.7"), r.due_date ? fmtDay(r.due_date) : ""], [tt("legacy.8"), statusOptions(r.kind)[r.status] ?? r.status], [tt("legacy.10"), r.course ?? ""], [tt("legacy.41"), EDU_LEVELS[r.level] ?? ""], [tt("legacy.42"), r.rating ? ltr(`${r.rating} / 5`) : ""]] as [string, string][]).filter(([, x]) => x);
  return (
    <View style={{ gap: 10 }}>
      <Button title={tt("legacy.43")} variant="ghost" onPress={onBack} />
      <AppText weight="extrabold" color={(th.isDark ? th.x.title : "#0F2A25")} style={{ fontSize: 16, lineHeight: 24 }}>{r.title}</AppText>
      <Note>{`${EDU_LABELS[r.kind]} · ${r.person}`}</Note>
      {r.can_edit && r.status !== "closed" && onEdit ? <StaffActions><Button title={r.status === "draft" ? tt("legacy.44") : tt("legacy.45")} variant="secondary" onPress={() => onEdit(r)} /></StaffActions> : null}
      {!r.can_edit ? <Note>{tt("legacy.46")}</Note> : null}
      <FormBox title={tt("legacy.47")}>{facts.map(([k, x]) => <Note key={k}>{`${k}: ${x}`}</Note>)}</FormBox>
      <FormBox title={text.description}><AppText style={{ fontSize: 14, lineHeight: 24 }}>{r.description}</AppText></FormBox>
      {r.actions ? <FormBox title={text.actions}><AppText style={{ fontSize: 14, lineHeight: 24 }}>{r.actions}</AppText></FormBox> : null}
      {r.goals.length ? (
        <FormBox title={text.goals}>
          <Note>{tt("legacy.48", { v0: ltr(`${p.done} / ${p.total}`) })}</Note>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: dk(th, "#E3EEE9", "bg") }}><View style={{ height: 8, borderRadius: 4, backgroundColor: dk(th, "#0F5145", "bg"), width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} /></View>
          {r.goals.map((g, i) => {
            const on = goalDone(fu, i);
            return (
              <Pressable key={i} accessibilityRole="checkbox" accessibilityLabel={tt("legacy.49", { v0: i + 1 })} accessibilityState={{ checked: on, disabled: !r.can_edit || busy }} disabled={!r.can_edit || busy} onPress={() => void follow(i, !on)}
                style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 48, paddingVertical: 6 }}>
                <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? dk(th, "#0F5145", "line") : dk(th, "#9DB8AF", "line"), backgroundColor: on ? dk(th, "#0F5145", "bg") : (th.isDark ? th.s.surface : "#FFFFFF"), alignItems: "center", justifyContent: "center", marginTop: 2, opacity: !r.can_edit ? 0.5 : 1 }}>
                  {on ? <AppText color={dk(th, "#FFFFFF", "fg")} weight="bold" style={{ fontSize: 14, lineHeight: 18 }}>✓</AppText> : null}
                </View>
                <AppText style={{ flex: 1, fontSize: 14, lineHeight: 22 }}>{`${i + 1}. ${g}`}</AppText>
              </Pressable>
            );
          })}
        </FormBox>
      ) : null}
      <FormBox title={tt("legacy.50")}>
        {!fu.length ? <Note>{tt("legacy.51")}</Note> : fu.map((x) => (
          <View key={x.id} style={{ gap: 2, borderStartWidth: 2, borderStartColor: dk(th, "#D6E3DD", "line"), paddingStart: 10 }}>
            <AppText style={{ fontSize: 14, lineHeight: 22 }}>{x.note}</AppText>
            <Sub>{`${x.actor_name} · ${fmtDateTime(x.created_at)}`}</Sub>
          </View>
        ))}
        {r.can_edit ? (
          <>
            <Fld label={tt("legacy.52")} value={note} onChange={setNote} multi max={4000} placeholder={tt("legacy.52")} />
            <StaffActions><Button title={tt("legacy.53")} variant="secondary" disabled={busy || !note.trim()} onPress={() => void follow(null, null)} /></StaffActions>
          </>
        ) : null}
      </FormBox>
      {node}
    </View>
  );
};

const Bars: React.FC<{ title: string; data: Record<string, number>; labels: Record<string, string>; active: string; onPick: (k: string) => void }> = ({ title, data, labels, active, onPick }) => { const th = useTheme(); 
  const entries = Object.entries(labels).map(([k, l]) => [k, l, data[k] ?? 0] as const).filter(([, , n]) => n > 0);
  const max = Math.max(1, ...entries.map(([, , n]) => n));
  return (
    <FormBox title={title}>
      {!entries.length ? <Note>{tt("legacy.54")}</Note> : entries.map(([k, l, n]) => (
        <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${l}: ${n}`} accessibilityState={{ selected: active === k }} onPress={() => onPick(active === k ? "" : k)} style={{ gap: 4, minHeight: 44, justifyContent: "center" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <AppText weight={active === k ? "bold" : "regular"} color={active === k ? (th.isDark ? th.x.link : "#0F5145") : (th.isDark ? th.x.title : "#0F2A25")} style={{ fontSize: 13 }}>{l}</AppText>
            <AppText style={{ fontSize: 13 }}>{ltr(n)}</AppText>
          </View>
          <Bar ratio={n / max} label={l} />
        </Pressable>
      ))}
    </FormBox>
  );
};

/** EduDashboard بالويب (kind=talent): البطاقات، التصنيف، المجال، الحالة، آخر 6 أشهر، أكثر الطلاب سجلات. */
/** EduDashboard بالويب (kind=talent): البطاقات، التصنيف، المجال، الحالة، آخر 6 أشهر، أكثر الطلاب سجلات. */
const Dashboard: React.FC<{ s: EduStats; f: EduFilter; pick: (k: "category" | "status" | "area", v: string) => void }> = ({ s, f, pick }) => { const th = useTheme(); 
  const pct = s.goals_total ? Math.round((s.goals_done / s.goals_total) * 100) : 0;
  const maxMonth = Math.max(1, ...s.by_month.map((m) => m.n));
  return (
    <View style={{ gap: 10 }}>
      <KpiGrid>
        <Kpi icon={ClipboardList} label={tt("legacy.55")} value={s.total} />
        <Kpi icon={Flag} label={tt("legacy.56")} value={s.open} tone="blue" />
        <Kpi icon={AlertTriangle} label={tt("legacy.57")} value={s.overdue} tone={s.overdue ? "danger" : "muted"} />
        <Kpi icon={AlertTriangle} label={tt("legacy.58")} value={s.urgent} tone="amber" />
        <Kpi icon={CalendarDays} label={tt("legacy.59")} value={s.this_month} tone="violet" />
        <Kpi icon={CheckCircle2} label={tt("legacy.60")} value={`${s.goals_done}/${s.goals_total} (${pct}%)`} />
      </KpiGrid>
      <Bars title={tt("legacy.61")} data={s.by_category} labels={EDU_CATEGORIES[KIND]} active={f.category} onPick={(v) => pick("category", v)} />
      <Bars title={EDU_AREAS[KIND].label} data={s.by_area} labels={EDU_AREAS[KIND].options} active={f.area} onPick={(v) => pick("area", v)} />
      <Bars title={tt("legacy.62")} data={s.by_status} labels={statusOptions(KIND)} active={f.status} onPick={(v) => pick("status", v)} />
      <FormBox title={tt("legacy.63")}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 110 }}>
          {s.by_month.map((m) => (
            <View key={m.month} style={{ flex: 1, alignItems: "center", gap: 2, justifyContent: "flex-end" }}>
              <AppText style={{ fontSize: 10 }}>{m.n ? ltr(m.n) : ""}</AppText>
              <View style={{ width: "100%", height: (m.n / maxMonth) * 80 + 2, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: dk(th, "#0F5145", "bg") }} />
              <AppText color={(th.isDark ? th.x.subtitle : "#6B7F79")} style={{ fontSize: 10 }}>{ltr(m.month.slice(5))}</AppText>
            </View>
          ))}
        </View>
        {s.top_people.length ? <><Sub>{tt("legacy.64")}</Sub>{s.top_people.map((p) => <View key={p.name} style={{ flexDirection: "row", justifyContent: "space-between" }}><AppText style={{ fontSize: 13, flex: 1 }} numberOfLines={1}>{p.name}</AppText><AppText style={{ fontSize: 13 }}>{ltr(p.n)}</AppText></View>)}</> : null}
      </FormBox>
    </View>
  );
};
