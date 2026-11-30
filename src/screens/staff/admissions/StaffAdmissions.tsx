/**
 * القبول والتسجيل (للكادر الإداري).
 * مصدر الويب: src/components/admissions/page.tsx (+ shared.ts, search.ts) في smart-school-management.
 * مفاتيح الصلاحية: admissions.view · view_branch (عرض) · create (طلب جديد) · contact (استلام/إسناد لي/تواصل/ملاحظة) · edit (حالة/استكمال)
 *  · decide (قبول/عدم قبول) · assign (إسناد) · transfer (تحويل فرع) · link (ربط بسجل طالب) · export · settings (الإعدادات والربط).
 * تُحسم لكل فرع من ad_me ومن caps داخل ad_get؛ الخادم هو الحكم.
 */
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { BarChart3, ClipboardList, SlidersHorizontal, UserCheck, Users } from "../../../lib/icons";
import { SChips, SPillTabs, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, type StaffTone } from "../../../components/staff/StaffKit";
import { academicYearOptions, adCreate, adList, adSummary, fetchAdAcademic, fetchAdMe, uuid, type AdMe, type Row, type Sch } from "../../../api/staff-admissions";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { useAuth } from "../../../hooks/useAuth";
import { T } from "../../../theme/teacher";
import { adCanCreate, adCanSettings, adHasAccess, uniqSchools } from "./caps";
import { day, FormSheet, kitStyles, ltr, PickField, StatTile } from "./kit";
import { AdmissionsDetail } from "./AdmissionsDetail";
import { AdmissionsSettings } from "./AdmissionsSettings";
import { STATUS } from "./adLabels";

import { t as tr } from "../../../i18n";
import { tp } from "../../../i18n/plural";
import { usePal } from "../../../theme/wp12Pal";
const tone = (s: string): StaffTone => (s === "accepted" ? "mint" : s === "rejected" || s === "withdrawn" || s === "closed" ? "muted" : s === "new" ? "blue" : s === "incomplete" ? "amber" : "violet");
type Tab = "summary" | "apps" | "settings";
type Flt = { status?: string; assignee?: string; due?: string; pending?: string; linked?: string };

export const StaffAdmissions: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const me = useLoad(() => fetchAdMe(org), [org]);
  const [tab, setTab] = useState<Tab>("apps");
  const [flt, setFlt] = useState<Flt>({});
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const m = me.data;
  const body = (() => {
    if (me.loading && !m) return <DataState loading />;
    if (me.error || !m) return <DataState error onRetry={me.reload} />;
    if (!m.enabled) return <Notice tone="info" title={tr("wp12.ads.103")}>{tr("wp12.ads.102")}</Notice>;
    if (!adHasAccess(m) && !m.owner) return <Notice tone="info" title={tr("wp12.ads.105")}>{tr("wp12.ads.104")}</Notice>;
    if (open) return <AdmissionsDetail id={open} onBack={() => setOpen(null)} />;
    const tabs = [{ key: "summary" as Tab, label: tr("wp12.ads.106") }, { key: "apps" as Tab, label: tr("wp12.ads.107") }, ...(adCanSettings(m) ? [{ key: "settings" as Tab, label: tr("wp12.ads.108") }] : [])];
    return (
      <>
        <SPillTabs items={tabs} value={tab} onChange={(t) => { setTab(t); setFlt({}); }} label={tr("wp12.ads.109")} />
        {tab === "summary" ? <Summary org={org} me={m} go={(f) => { setFlt(f); setTab("apps"); }} />
          : tab === "settings" ? <AdmissionsSettings org={org} />
          : <AppList key={JSON.stringify(flt)} org={org} me={m} flt={flt} clear={() => setFlt({})} onOpen={setOpen} onNew={() => setCreating(true)} />}
        {m && creating ? <NewApp org={org} schools={m.caps!.create} onClose={() => setCreating(false)} onDone={(id) => { setCreating(false); setOpen(id); }} /> : null}
      </>
    );
  })();
  return <SSubPage title={open ? tr("wp12.ads.110") : tab === "apps" ? tr("wp12.ads.111") : tab === "summary" ? tr("wp12.ads.106") : tr("wp12.ads.108")} subtitle={tr("wp12.ads.112")} onBack={open ? () => setOpen(null) : onBack} refreshing={me.loading} onRefresh={me.reload}>{body}</SSubPage>;
};

const Summary: React.FC<{ org: string; me: AdMe; go: (f: Flt) => void }> = ({ org, me, go }) => {
  const { P } = usePal();

  const [school, setSchool] = useState("");
  const schools = uniqSchools([me.caps!.view, me.caps!.view_branch, me.caps!.students]);
  const q = useLoad(() => adSummary(org, school || null), [org, school]);
  const d = q.data;
  const st = d?.["students"] as Row | null | undefined;
  const missingCap = Number(st?.["missing_capacity"]) > 0;
  const src = (n: string) => (n === "manual" ? tr("wp12.ads.16") : n === "wordpress" ? tr("wp12.ads.17") : n);
  return (
    <>
      {schools.length > 1 ? <PickField label={tr("wp12.ads.10")} value={school} onChange={setSchool} options={[{ value: "", label: tr("wp12.ads.113") }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
      {q.loading && !d ? <DataState loading /> : q.error || !d ? <DataState error onRetry={q.reload} /> : (
        <>
          <View style={kitStyles.grid}>
            <StatTile label={tr("wp12.ads.114")} value={Number(d["new"] ?? 0)} onPress={() => go({ status: "new" })} />
            <StatTile label={tr("wp12.ads.115")} value={Number(d["unassigned"] ?? 0)} tone="warn" onPress={() => go({ assignee: "none" })} />
            <StatTile label={tr("wp12.adm.49")} value={Number(d["mine"] ?? 0)} onPress={() => go({ assignee: "me" })} />
            <StatTile label={tr("wp12.ads.116")} value={Number(d["following"] ?? 0)} onPress={() => go({ status: "following" })} />
            <StatTile label={tr("wp12.ads.117")} value={Number(d["incomplete"] ?? 0)} tone="warn" onPress={() => go({ status: "incomplete" })} />
            <StatTile label={tr("wp12.ads.118")} value={Number(d["evaluating"] ?? 0)} onPress={() => go({ status: "evaluating" })} />
            <StatTile label={tr("wp12.ads.119")} value={Number(d["waitlist"] ?? 0)} onPress={() => go({ status: "waitlist" })} />
            <StatTile label={tr("wp12.adm.234")} value={Number(d["accepted"] ?? 0)} onPress={() => go({ status: "accepted" })} />
            <StatTile label={tr("wp12.ads.120")} value={Number(d["rejected"] ?? 0)} onPress={() => go({ status: "rejected" })} />
            <StatTile label={tr("wp12.ads.121")} value={Number(d["due"] ?? 0)} tone="warn" onPress={() => go({ due: "due" })} />
            <StatTile label={tr("wp12.ads.122")} value={Number(d["overdue"] ?? 0)} tone="danger" onPress={() => go({ due: "overdue" })} />
            <StatTile label={tr("wp12.ads.123")} value={Number(d["linked"] ?? 0)} onPress={() => go({ linked: "1" })} />
            {me.org_level ? <StatTile label={tr("wp12.ads.124")} value={Number(d["pending_branch"] ?? 0)} tone="warn" onPress={() => go({ pending: "1" })} /> : null}
          </View>
          {(["by_branch", "by_stage", "by_source"] as const).map((k) => (
            <View key={k} style={{ gap: 6 }}>
              <StaffRow icon={k === "by_branch" ? Users : k === "by_stage" ? ClipboardList : BarChart3} title={{ by_branch: tr("wp12.ads.125"), by_stage: tr("wp12.ads.126"), by_source: tr("wp12.ads.127") }[k]}
                lines={((d[k] as Row[] | undefined) ?? []).length ? ((d[k] as Row[]) ?? []).map((r) => `${k === "by_source" ? src(String(r["name"])) : r["name"]}: ${ltr(r["n"])}`) : [tr("wp12.ads.128")]} />
            </View>
          ))}
          <StaffRow icon={UserCheck} tone="blue" title={tr("wp12.ads.129")} lines={[tr("wp12.ads.130", { p0: ltr(d["avg_take_h"] ?? "—") }), tr("wp12.ads.131", { p0: ltr(d["avg_contact_h"] ?? "—") }), tr("wp12.ads.132", { p0: ltr(d["avg_decide_d"] ?? "—") })]} />
          {st ? (
            <>
              <SSection title={tr("wp12.ads.133")} />
              <AppText color={P.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp12.ads.134")}</AppText>
              <View style={kitStyles.grid}>
                <StatTile label={tr("wp12.ads.135")} value={Number(st["total"] ?? 0)} />
                <StatTile label={tr("wp12.ads.136")} value={Number(st["enrolled"] ?? 0)} />
                <StatTile label={tr("wp12.ads.137")} value={missingCap ? tr("wp12.ads.117") : Number(st["capacity"] ?? 0)} hint={missingCap ? tp("wp12.ads.138", Number(st["missing_capacity"]), { p0: st["missing_capacity"] }) : undefined} />
                <StatTile label={tr("wp12.ads.139")} value={missingCap ? "—" : Math.max(0, Number(st["capacity"]) - Number(st["enrolled"]))} />
              </View>
            </>
          ) : null}
        </>
      )}
    </>
  );
};

const AppList: React.FC<{ org: string; me: AdMe; flt: Flt; clear: () => void; onOpen: (id: string) => void; onNew: () => void }> = ({ org, me, flt, clear, onOpen, onNew }) => {
  const { T, P } = usePal();

  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [status, setStatus] = useState(flt.status ?? "");
  const [school, setSchool] = useState("");
  const [page, setPage] = useState(1);
  const schools = uniqSchools([me.caps!.view, me.caps!.view_branch]);
  useEffect(() => { const t = setTimeout(() => { setDq(q.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const f: Row = useMemo(() => ({ ...(dq ? { q: dq } : {}), ...(status ? { status } : {}), ...(school ? { school } : {}), ...(flt.assignee ? { assignee: flt.assignee } : {}), ...(flt.due ? { due: flt.due } : {}), ...(flt.pending ? { pending: "1" } : {}), ...(flt.linked ? { linked: flt.linked } : {}) }), [dq, status, school, flt]);
  const list = useLoad(() => adList(org, f, 25, (page - 1) * 25), [org, JSON.stringify(f), page]);
  const chips = [flt.assignee === "me" && tr("wp12.adm.49"), flt.assignee === "none" && tr("wp12.ads.115"), flt.due === "due" && tr("wp12.ads.140"), flt.due === "overdue" && tr("wp12.ads.122"), flt.pending && tr("wp12.ads.124"), flt.linked === "1" && tr("wp12.ads.141")].filter(Boolean) as string[];
  const total = list.data?.total ?? 0;
  return (
    <>
      {adCanCreate(me) ? <StaffActions><Button title={tr("wp12.adm.36")} onPress={onNew} /></StaffActions> : null}
      <SSearch value={q} onChange={setQ} placeholder={tr("wp12.ads.142")} label={tr("wp12.adm.79")} />
      <SChips label={tr("wp12.adm.52")} value={status || "all"} onChange={(v) => { setStatus(v === "all" ? "" : v); setPage(1); }}
        items={[{ key: "all", label: tr("wp12.adm.83") }, { key: "open", label: tr("wp12.adm.54") }, ...Object.entries(STATUS).map(([k, v]) => ({ key: k, label: v }))]} />
      {schools.length > 1 ? <PickField label={tr("wp12.ads.10")} value={school} onChange={(v) => { setSchool(v); setPage(1); }} options={[{ value: "", label: tr("wp12.adm.83") }, ...schools.map((s) => ({ value: s.id, label: s.name }))]} /> : null}
      {chips.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>{chips.map((c) => <AppText key={c} weight="bold" color={P.green} style={{ fontSize: 12 }}>{c}</AppText>)}<Button title={tr("wp12.adm.267")} variant="ghost" onPress={clear} /></View> : null}
      <AppText color={P.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tp("wp12.ads.143", Number(total), { p0: ltr(total) })}</AppText>
      <StaffList loading={list.loading} error={list.error} rows={list.data?.rows} emptyTitle={tr("wp12.ads.144")} onRetry={list.reload} render={(r) => {
        const overdue = !!r["overdue"];
        return (
          <StaffRow key={r["id"]} icon={ClipboardList} tone={tone(r["status"])} title={`${r["student_name"]}${r["student_id"] ? tr("wp12.ads.145") : ""}`} onPress={() => onOpen(r["id"])}
            chips={[{ label: STATUS[r["status"]] ?? r["status"], tone: tone(r["status"]) }, ...(overdue ? [{ label: tr("wp12.ads.146"), tone: "danger" as StaffTone }] : [])]}
            lines={[tr("wp12.ads.3", { p0: ltr(r["ref"]) }), `${r["guardian_name"] ?? "—"} · ${ltr(r["guardian_phone"])}`, `${r["school_name"] ?? tr("wp12.ads.124")} · ${r["stage"] ?? tr("wp12.adm.11")}`, tr("wp12.ads.147", { p0: r["assignee_name"] ?? tr("wp12.ads.21"), p1: ltr(day(r["next_follow"])) })]} />
        );
      }} />
      {total > 25 ? (
        <StaffActions>
          <Button title={tr("wp12.adm.450")} variant="secondary" disabled={page <= 1} onPress={() => setPage(page - 1)} />
          <AppText color={T.text2} style={{ fontSize: 12.5 }}>{tr("wp12.ads.148", { p0: ltr(page), p1: ltr(Math.ceil(total / 25)) })}</AppText>
          <Button title={tr("wp12.adm.452")} variant="secondary" disabled={page >= Math.ceil(total / 25)} onPress={() => setPage(page + 1)} />
        </StaffActions>
      ) : null}
    </>
  );
};

const NewApp: React.FC<{ org: string; schools: Sch[]; onClose: () => void; onDone: (id: string) => void }> = ({ org, schools, onClose, onDone }) => {
  const { P } = usePal();

  const [key] = useState(() => uuid());
  const [d, setD] = useState<Record<string, string>>({ school: schools[0]?.id ?? "" });
  const school = d["school"] ?? "";
  const ac = useLoad(() => (school ? fetchAdAcademic(school) : Promise.resolve(null)), [school]);
  const { busy, run, node } = useRunner();
  const a = ac.data;
  const years = a ? academicYearOptions(a.currentYear) : [];
  const stageId = a?.stages.find((x) => x["name"] === d["stage"])?.["id"];
  const grades = (a?.grades ?? []).filter((g) => !stageId || g["stage_id"] === stageId);
  const year = d["year_label"] ?? years[0] ?? "";
  const set = (k: string) => (v: string) => setD((p) => ({ ...p, [k]: v }));
  const save = () => run(async () => {
    const { school: s, ...rest } = d;
    const body: Row = { ...rest, ...(year ? { year_label: year } : {}) };
    Object.keys(body).forEach((k) => { if (body[k] === "") delete body[k]; });
    const id = await adCreate(org, s ?? "", body, key);
    onDone(id);
  }, tr("wp12.ads.149"));
  return (
    <FormSheet visible title={tr("wp12.ads.150")} onClose={onClose}>
      {node}
      <PickField label={tr("wp12.ads.10")} value={school} options={schools.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => setD({ school: v })} />
      <TextField label={tr("wp12.ads.151")} value={d["student_name"] ?? ""} onChangeText={set("student_name")} />
      <TextField label={tr("wp12.ads.152")} value={d["guardian_name"] ?? ""} onChangeText={set("guardian_name")} />
      <TextField label={tr("wp12.ads.153")} value={d["guardian_phone"] ?? ""} onChangeText={set("guardian_phone")} keyboardType="phone-pad" ltr placeholder="05xxxxxxxx" />
      <TextField label={tr("wp12.ads.154")} value={d["email"] ?? ""} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" ltr />
      <PickField label={tr("wp12.ads.12")} value={d["stage"] ?? ""} disabled={!a} onChange={(v) => setD((p) => { const n: Record<string, string> = { ...p, stage: v }; delete n["grade"]; return n; })}
        placeholder={ac.loading ? tr("wp12.ads.155") : a?.stages.length ? tr("wp12.ads.156") : tr("wp12.ads.157")} options={(a?.stages ?? []).map((x) => ({ value: x["name"], label: x["name"] }))} />
      <PickField label={tr("wp12.ads.13")} value={d["grade"] ?? ""} disabled={!a || !d["stage"]} onChange={set("grade")}
        placeholder={!d["stage"] ? tr("wp12.ads.158") : grades.length ? tr("wp12.ads.159") : tr("wp12.ads.160")} options={grades.map((g) => ({ value: g["name"], label: g["name"] }))} />
      <PickField label={tr("wp12.ads.14")} value={year} disabled={!years.length} onChange={set("year_label")} placeholder={tr("wp12.ads.161")} options={years.map((y, i) => ({ value: y, label: `${y}${i === 0 ? tr("wp12.ads.162") : ""}` }))} />
      {ac.error ? <Notice tone="error">{errorText(null)}</Notice> : null}
      <TextField label={tr("wp12.ads.163")} value={d["notes"] ?? ""} onChangeText={set("notes")} multiline />
      <AppText color={P.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp12.ads.164")}</AppText>
      <StaffActions><Button title={tr("wp12.ads.165")} disabled={busy} onPress={save} /><Button title={tr("wp12.adm.121")} variant="secondary" onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};


/** للمعاينة في harness فقط. */
export const PREVIEW_PARTS = { Summary, NewApp };
