/** تفاصيل طلب القبول: بيانات، إجراءات حسب caps الطلب، تسجيل تواصل، ربط بسجل طالب، خط زمني. مصدر الويب: AppDetail في components/admissions/page.tsx. */
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Clock, FileText, UserCheck } from "../../../lib/icons";
import { SSection } from "../../../components/student/SKit";
import { AppText, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { DateField } from "../../../components/DateField";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { adAct, adGet, adLinkCandidates, formatAcademicYear, type Row } from "../../../api/staff-admissions";
import { useLoad } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";
import { ACTION, CHANNEL, OUTCOME, STATUS } from "./adLabels";
import { day, fmt, FormSheet, KV, ltr, PickField } from "./kit";

import { t as tr } from "../../../i18n";
import { usePal } from "../../../theme/wp12Pal";
const tone = (s: string): StaffTone => (s === "accepted" ? "mint" : s === "rejected" || s === "withdrawn" || s === "closed" ? "muted" : s === "new" ? "blue" : s === "incomplete" ? "amber" : "violet");

export const AdmissionsDetail: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const { T, P } = usePal();

  const q = useLoad(() => adGet(id), [id]);
  const [data, setData] = useState<Row | null>(null);
  useEffect(() => { if (q.data) setData(q.data); }, [q.data]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [contact, setContact] = useState<Record<string, string>>({ channel: "call", outcome: "reached" });
  const [linkQ, setLinkQ] = useState("");
  const [cands, setCands] = useState<Row[]>([]);
  const [editing, setEditing] = useState(false);
  const [grade, setGrade] = useState("");
  const [year, setYear] = useState("");
  const a = (data?.["app"] ?? null) as Row | null;
  const c = (data?.["caps"] ?? {}) as Record<string, boolean>;
  useEffect(() => {
    if (linkQ.trim().length < 2 || !c["link"]) { setCands([]); return; }
    let alive = true;
    const t = setTimeout(() => { adLinkCandidates(id, linkQ).then((r) => alive && setCands(r ?? [])).catch(() => alive && setCands([])); }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [linkQ, id, c["link"]]);
  if ((q.loading && !data) || (!data && !q.error)) return <DataState loading />;
  if (q.error || !a) return <DataState error onRetry={q.reload} />;
  const ev = (data!["events"] as Row[]) ?? [];
  const closed = ["accepted", "rejected", "withdrawn", "closed"].includes(a["status"]);
  const act = (action: string, p: Row = {}, ok = tr("wp12.ads.1")) => run(async () => {
    try { setData(await adAct(id, a["rev"], action, p)); } catch (e) { q.reload(); throw e; }
  }, ok);
  const withReason = async (action: string, title: string, p: Row = {}) => { const r = await ask.askText({ title, label: title, required: true }); if (r) await act(action, { ...p, reason: r }); };
  const opts = (rows: Row[] | undefined) => (rows ?? []).map((u) => ({ value: String(u["id"]), label: String(u["name"]) }));
  return (
    <>
      {node}
      <StaffActions><Button title={tr("wp12.ads.2")} variant="ghost" onPress={onBack} /></StaffActions>
      <StaffRow icon={FileText} tone={tone(a["status"])} title={a["student_name"]} chips={[{ label: STATUS[a["status"]] ?? a["status"], tone: tone(a["status"]) }]}
        lines={[tr("wp12.ads.3", { p0: ltr(a["ref"]) }), a["missing"] ? tr("wp12.ads.4", { p0: a["missing"] }) : null]} />
      <SSection title={tr("wp12.ads.5")} />
      <View style={{ backgroundColor: P.surface, borderRadius: 20, padding: 14, gap: 2 }}>
        <KV k={tr("wp12.ads.6")} v={a["student_name"]} /><KV k={tr("wp12.ads.7")} v={a["guardian_name"] ?? "—"} /><KV k={tr("wp12.ads.8")} v={ltr(a["guardian_phone"])} /><KV k={tr("wp12.ads.9")} v={a["email"] ?? "—"} />
        <KV k={tr("wp12.ads.10")} v={a["school_name"] ?? tr("wp12.ads.11", { p0: a["raw_school"] ?? "—" })} /><KV k={tr("wp12.ads.12")} v={a["stage"] ?? tr("wp12.adm.11")} /><KV k={tr("wp12.ads.13")} v={a["grade"] ?? tr("wp12.adm.11")} />
        <KV k={tr("wp12.ads.14")} v={a["year_label"] ? formatAcademicYear(a["year_label"]) : tr("wp12.adm.11")} /><KV k={tr("wp12.ads.15")} v={a["source"] === "manual" ? tr("wp12.ads.16") : tr("wp12.ads.17")} />
        <KV k={tr("wp12.ads.18")} v={fmt(a["submitted_at"])} /><KV k={tr("wp12.ads.19")} v={fmt(a["received_at"])} /><KV k={tr("wp12.ads.20")} v={a["assignee_name"] ?? tr("wp12.ads.21")} />
        <KV k={tr("wp12.ads.22")} v={ltr(day(a["next_follow"]))} /><KV k={tr("wp12.ads.23")} v={a["student_label"] ?? tr("wp12.ads.24")} />
      </View>
      {a["notes"] ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp12.ads.25", { p0: a["notes"] })}</AppText> : null}
      {a["decision_note"] ? <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 20 }}>{tr("wp12.ads.26", { p0: a["decision_note"] })}</AppText> : null}

      {Object.entries(c).some(([k, v]) => k !== "view" && v) ? <SSection title={tr("wp12.adm.20")} /> : <AppText color={P.muted} style={{ fontSize: 12.5 }}>{tr("wp12.ads.27")}</AppText>}
      <StaffActions>
        {a["status"] === "new" && c["contact"] ? <Button title={tr("wp12.ads.28")} disabled={busy} onPress={() => act("receive")} /> : null}
        {!a["assignee"] && c["contact"] && a["school_id"] ? <Button title={tr("wp12.ads.29")} variant="secondary" disabled={busy} onPress={() => act("claim")} /> : null}
        {c["decide"] && !closed ? <>
          <Button title={tr("wp12.adm.240")} disabled={busy} onPress={async () => { const n = await ask.askText({ title: tr("wp12.ads.30"), label: tr("wp12.ads.31"), required: false, confirm: tr("wp12.ads.32") }); if (n !== null) await act("decide", { decision: "accepted", note: n }); }} />
          <Button title={tr("wp12.ads.33")} variant="secondary" disabled={busy} onPress={() => withReason("decide", tr("wp12.ads.34"), { decision: "rejected" })} />
        </> : null}
        {closed && (c["edit"] || c["decide"]) ? <Button title={tr("wp12.ads.35")} variant="secondary" disabled={busy} onPress={() => withReason("reopen", tr("wp12.ads.36"))} /> : null}
        {c["edit"] ? <Button title={tr("wp12.ads.37")} variant="ghost" disabled={busy} onPress={() => { setGrade(a["grade"] ?? ""); setYear(a["year_label"] ?? ""); setEditing(true); }} /> : null}
      </StaffActions>
      {c["edit"] && !closed ? (
        <PickField label={tr("wp12.ads.38")} value="" placeholder={tr("wp12.ads.39")} options={["following", "incomplete", "evaluating", "waitlist", "withdrawn", "closed"].map((s) => ({ value: s, label: STATUS[s]! }))}
          onChange={async (s) => {
            if (s === "incomplete") { const m = await ask.askText({ title: tr("wp12.ads.40"), label: tr("wp12.ads.41"), required: true }); if (m) await act("status", { status: s, missing: m }); }
            else if (s === "withdrawn" || s === "closed") await withReason("status", tr("wp12.ads.42") + STATUS[s], { status: s });
            else await act("status", { status: s });
          }} />
      ) : null}
      {c["assign"] ? <PickField label={tr("wp12.adm.207")} value="" placeholder={tr("wp12.ads.43")} options={[...opts(data!["assignees"] as Row[]), { value: "-", label: tr("wp12.ads.44") }]} onChange={(v) => act("assign", { user: v === "-" ? null : v })} /> : null}
      {c["transfer"] ? <PickField label={tr("wp12.adm.26")} value="" placeholder={tr("wp12.ads.45")} options={opts(data!["branches"] as Row[])} onChange={(v) => withReason("transfer", tr("wp12.adm.6"), { school: v })} /> : null}
      {c["set_branch"] ? <PickField label={tr("wp12.ads.46")} value="" placeholder={tr("wp12.ads.47")} options={opts(data!["branches"] as Row[])} onChange={(v) => act("set_branch", { school: v })} /> : null}

      {c["contact"] ? (
        <>
          <SSection title={tr("wp12.ads.48")} />
          <PickField label={tr("wp12.ads.49")} value={contact["channel"] ?? "call"} onChange={(v) => setContact({ ...contact, channel: v })} options={Object.entries(CHANNEL).map(([k, v]) => ({ value: k, label: v }))} />
          <PickField label={tr("wp12.ads.50")} value={contact["outcome"] ?? "reached"} onChange={(v) => setContact({ ...contact, outcome: v })} options={Object.entries(OUTCOME).map(([k, v]) => ({ value: k, label: v }))} />
          <DateField label={tr("wp12.ads.51")} value={contact["next_follow"] ?? ""} onChange={(v) => setContact({ ...contact, next_follow: v })} />
          <TextField label={tr("wp12.adm.432")} value={contact["note"] ?? ""} onChangeText={(v) => setContact({ ...contact, note: v })} />
          <StaffActions>
            <Button title={tr("wp12.ads.52")} disabled={busy} onPress={async () => { const p = Object.fromEntries(Object.entries(contact).filter(([, v]) => v !== "")); await act("contact", p); setContact({ channel: "call", outcome: "reached" }); }} />
            <Button title={tr("wp12.ads.53")} variant="secondary" disabled={busy} onPress={async () => { const n = await ask.askText({ title: tr("wp12.ads.54"), label: tr("wp12.ads.55"), required: true }); if (n) await act("note", { note: n }); }} />
          </StaffActions>
        </>
      ) : null}

      {c["link"] ? (
        <>
          <SSection title={tr("wp12.ads.56")} />
          <AppText color={P.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp12.ads.57")}</AppText>
          <TextField label={tr("wp12.ads.58")} value={linkQ} onChangeText={setLinkQ} />
          {a["student_id"] ? <StaffActions><Button title={tr("wp12.ads.59")} variant="secondary" disabled={busy} onPress={() => withReason("unlink", tr("wp12.ads.60"))} /></StaffActions> : null}
          {cands.map((s) => (
            <StaffRow key={s["id"]} icon={UserCheck} tone="blue" title={s["name"]} lines={[s["national_id"] ? ltr(s["national_id"]) : null]}>
              <StaffActions><Button title={tr("wp12.ads.61")} disabled={busy} onPress={() => (a["student_id"] ? withReason("link", tr("wp12.ads.62"), { student: s["id"] }) : act("link", { student: s["id"] }))} /></StaffActions>
            </StaffRow>
          ))}
        </>
      ) : null}

      <SSection title={tr("wp12.ads.63", { p0: ltr(ev.length) })} />
      {ev.map((e) => (
        <StaffRow key={e["id"]} icon={Clock} tone="muted" title={ACTION[e["action"]] ?? e["action"]}
          chips={[...(e["channel"] ? [{ label: `${CHANNEL[e["channel"]] ?? e["channel"]} · ${OUTCOME[e["outcome"]] ?? e["outcome"] ?? ""}` }] : []), ...(e["after"]?.["status"] ? [{ label: `← ${STATUS[e["after"]["status"]] ?? e["after"]["status"]}` }] : [])]}
          lines={[
            e["after"]?.["assignee"] !== undefined ? `← ${e["after"]["assignee"] ?? tr("wp12.ads.21")}` : null, e["after"]?.["school"] ? `← ${e["after"]["school"]}` : null, e["after"]?.["student"] ? `← ${e["after"]["student"]}` : null,
            e["after"]?.["next_follow"] ? tr("wp12.ads.64", { p0: ltr(e["after"]["next_follow"]) }) : null, e["body"],
            e["action"] === "edit" && e["before"] ? tr("wp12.ads.65", { p0: Object.entries(e["before"] as Row).filter(([k, v]) => v !== (e["after"] as Row)?.[k]).map(([k, v]) => `${k}=${v ?? "—"}`).join(tr("wp12.adm.94")) || "—" }) : null,
            `${e["actor"] ?? tr("wp12.ads.66")} · ${fmt(e["at"])}`]} />
      ))}
      <FormSheet visible={editing} title={tr("wp12.ads.37")} onClose={() => setEditing(false)}>
        <TextField label={tr("wp12.ads.67")} value={grade} onChangeText={setGrade} />
        <TextField label={tr("wp12.ads.14")} value={year} onChangeText={setYear} />
        <StaffActions><Button title={tr("wp12.adm.120")} disabled={busy} onPress={async () => { await act("edit", { grade, year_label: year }); setEditing(false); }} /><Button title={tr("wp12.adm.121")} variant="secondary" onPress={() => setEditing(false)} /></StaffActions>
      </FormSheet>
      {ask.node}
    </>
  );
};
