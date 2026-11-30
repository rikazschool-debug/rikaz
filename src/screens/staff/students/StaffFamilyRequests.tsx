/** طلبات ولي الأمر (إدارة). مصدر الويب: components/family/requests.tsx بوضع staff (يُعرض داخل القبول والتسجيل) + admissions/shared (ad_me).
 *  الصلاحيات: ad_me.caps.view | view_branch (الاطلاع)، caps.decide (تسجيل القرار لمدرسة الطلب). التصدير غير متاح في التطبيق. الخادم هو الحكم. */
import React, { useState } from "react";
import { View } from "react-native";
import { ClipboardList } from "../../../lib/icons";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SSearch, SSubPage } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { SelectField } from "../../../components/SelectField";
import { useChoose } from "../../../components/ChoiceSheet";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { decideFamilyRequest, FAMILY_REQUEST_KINDS, FAMILY_STATES, fetchAdMe, fetchFamilyRequestDetail, fetchFamilyRequests, PAGE, type AdSchool, type Row } from "../../../api/staff-students";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { dateTimeAr } from "./format";
import { useDebounced } from "./hooks";
import { Pager, Panel, Sheet, ltr } from "./kit";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";

import { tr } from "../../../i18n/tr";
const date = (v: unknown) => dateTimeAr(v ? String(v) : null);
const TONE = { processing: "amber", accepted: "mint", rejected: "danger" } as const;

export const StaffFamilyRequests: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const me = useLoad(() => (org ? fetchAdMe(org) : Promise.resolve(null)), [org]);
  const [group, setGroup] = useState<"processing" | "previous">("processing");
  const [school, setSchool] = useState(""); const [kind, setKind] = useState(""); const [status, setStatus] = useState("");
  const [input, setInput] = useState(""); const search = useDebounced(input.trim());
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<string | null>(null);
  const [choose, chooseNode] = useChoose();
  const schools: AdSchool[] = [...new Map([...(me.data?.caps?.view ?? []), ...(me.data?.caps?.view_branch ?? [])].map((s) => [s.id, s])).values()];
  const allowed = !!me.data?.enabled && !!me.data.caps && (me.data.caps.view.length > 0 || me.data.caps.view_branch.length > 0 || !!me.data.org_level);
  const list = useLoad(() => (org && allowed ? fetchFamilyRequests(org, { search, kind, school, group, status, page }) : Promise.resolve(null)), [org, allowed, search, kind, school, group, status, page]);
  const decide = me.data?.caps?.decide.map((s) => s.id) ?? [];
  if (me.loading) return <SSubPage title={tr("wp5.StaffFamilyRequests.1")} onBack={onBack}><DataState loading /></SSubPage>;
  if (me.error || !active || !org || !allowed) return <SSubPage title={tr("wp5.StaffFamilyRequests.1")} onBack={onBack}><Notice tone="warning">{tr("wp5.StaffFamilyRequests.2")}</Notice></SSubPage>;
  const rows = list.data?.rows ?? [];
  const pick = (title: string, opts: { v: string; l: string }[], cur: string, set: (v: string) => void) => choose(title, opts.map((o) => o.v), (v) => { set(v); setPage(0); }, (v) => opts.find((o) => o.v === v)?.l ?? v, cur);
  return (
    <SSubPage title={tr("wp5.StaffFamilyRequests.1")} subtitle={tr("wp5.StaffFamilyRequests.20")} onBack={onBack} refreshing={list.loading} onRefresh={list.reload}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <StaffBtn title={tr("wp5.StaffFamilyRequests.3")} variant={group === "processing" ? "primary" : "secondary"} onPress={() => { setGroup("processing"); setPage(0); }} />
        <StaffBtn title={tr("wp5.StaffFamilyRequests.4")} variant={group === "previous" ? "primary" : "secondary"} onPress={() => { setGroup("previous"); setPage(0); }} />
      </View>
      <SSearch value={input} onChange={(v) => { setInput(v); setPage(0); }} placeholder={tr("wp5.StaffFamilyRequests.5")} label={tr("wp5.StaffFamilyRequests.6")} />
      <StaffActions>
        <StaffBtn title={tr("wp5.StaffFamilyRequests.8", { v0: kind ? FAMILY_REQUEST_KINDS[kind] : tr("wp5.StaffFamilyRequests.7") })} variant="secondary" onPress={() => pick(tr("wp5.StaffFamilyRequests.9"), [{ v: "", l: tr("wp5.StaffFamilyRequests.7") }, ...Object.entries(FAMILY_REQUEST_KINDS).map(([v, l]) => ({ v, l }))], kind, setKind)} />
        <StaffBtn title={tr("wp5.StaffFamilyRequests.11", { v0: schools.find((s) => s.id === school)?.name ?? tr("wp5.StaffFamilyRequests.10") })} variant="secondary" onPress={() => pick(tr("wp5.StaffFamilyRequests.12"), [{ v: "", l: tr("wp5.StaffFamilyRequests.10") }, ...schools.map((s) => ({ v: s.id, l: s.name }))], school, setSchool)} />
        <StaffBtn title={tr("wp5.StaffFamilyRequests.14", { v0: status ? FAMILY_STATES[status] : tr("wp5.StaffFamilyRequests.13") })} variant="secondary" onPress={() => pick(tr("wp5.StaffFamilyRequests.15"), [{ v: "", l: tr("wp5.StaffFamilyRequests.13") }, ...Object.entries(FAMILY_STATES).map(([v, l]) => ({ v, l }))], status, setStatus)} />
      </StaffActions>
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle={tr("wp5.StaffFamilyRequests.16")} onRetry={list.reload} render={(r) => (
        <StaffRow key={r["id"]} icon={ClipboardList} tone={TONE[r["status"] as keyof typeof TONE] ?? "muted"} title={r["students"]?.full_name ?? "—"} onPress={() => setDetail(r["id"])}
          lines={[tr("wp5.StaffFamilyRequests.18", { v0: ltr(r["ref"]) }), r["schools"]?.name, date(r["created_at"])]} chips={[{ label: FAMILY_REQUEST_KINDS[r["kind"]] ?? r["kind"] }, { label: FAMILY_STATES[r["status"]] ?? r["status"], tone: TONE[r["status"] as keyof typeof TONE] ?? "muted" }]}>
          <StaffActions><StaffBtn title={tr("wp5.StaffFamilyRequests.17")} variant="secondary" onPress={() => setDetail(r["id"])} /></StaffActions>
        </StaffRow>
      )} />
      <Pager page={page} count={list.data?.count ?? 0} size={PAGE} onPage={setPage} />
      <Sheet visible={!!detail} title={tr("wp5.StaffFamilyRequests.19")} onClose={() => setDetail(null)} tall>{detail ? <Detail id={detail} decideSchools={decide} onChanged={list.reload} /> : null}</Sheet>
      {chooseNode}
    </SSubPage>
  );
};

export const Detail: React.FC<{ id: string; decideSchools: string[]; onChanged: () => void }> = ({ id, decideSchools, onChanged }) => { const th = useTheme(); 
  const q = useLoad(() => fetchFamilyRequestDetail(id), [id]);
  const [status, setStatus] = useState("accepted"); const [response, setResponse] = useState(""); const [reason, setReason] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const r = q.data?.["request"] as Row | undefined;
  if (!r) return null;
  const can = r["status"] === "processing" && decideSchools.includes(r["school_id"]);
  const submit = async () => {
    if (!(await ask.confirm(tr("wp5.StaffFamilyRequests.21"), undefined, tr("wp5.StaffFamilyRequests.22")))) return;
    await run(() => decideFamilyRequest(id, status, response, reason), tr("wp5.StaffFamilyRequests.23"), () => { q.reload(); onChanged(); });
  };
  return (
    <>
      {node}
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{`${ltr(r["ref"])} · ${q.data?.["student"] ?? ""} · ${FAMILY_REQUEST_KINDS[r["kind"]] ?? r["kind"]}`}</AppText>
      <AppText color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 22 }}>{r["body"]}</AppText>
      <AppText weight="bold" color={th.s.text2} style={{ fontSize: 13 }}>{FAMILY_STATES[r["status"]] ?? r["status"]}</AppText>
      {r["response"] ? <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp5.StaffFamilyRequests.24", { v0: r["response"] })}</AppText> : null}
      {r["rejection_reason"] ? <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp5.StaffFamilyRequests.25", { v0: r["rejection_reason"] })}</AppText> : null}
      {((q.data?.["history"] as Row[] | undefined) ?? []).length ? (
        <Panel title={tr("wp5.StaffFamilyRequests.27")}>
          {((q.data?.["history"] as Row[]) ?? []).map((h) => (
            <View key={h["id"]} style={{ gap: 2 }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5 }}>{`${FAMILY_STATES[h["status"]] ?? h["status"]} · ${h["actor_name"] ?? tr("wp5.StaffFamilyRequests.26")} · ${date(h["created_at"])}`}</AppText>
              {h["response"] ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{h["response"]}</AppText> : null}
              {h["rejection_reason"] ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{h["rejection_reason"]}</AppText> : null}
            </View>
          ))}
        </Panel>
      ) : null}
      {can ? (
        <Panel title={tr("wp5.StaffFamilyRequests.28")}>
          <SelectField label={tr("wp5.StaffFamilyRequests.28")} value={status} options={[{ value: "accepted", label: tr("wp5.StaffFamilyRequests.29") }, { value: "rejected", label: tr("wp5.StaffFamilyRequests.30") }, { value: "processing", label: tr("wp5.StaffFamilyRequests.31") }]} onChange={setStatus} />
          <TextField label={tr("wp5.StaffFamilyRequests.32")} value={response} onChangeText={setResponse} multiline />
          {status === "rejected" ? <TextField label={tr("wp5.StaffFamilyRequests.33")} value={reason} onChangeText={setReason} multiline /> : null}
          <StaffActions><StaffBtn title={tr("wp5.StaffFamilyRequests.34")} disabled={busy || response.trim().length < 3 || (status === "rejected" && reason.trim().length < 3)} onPress={() => void submit()} /></StaffActions>
        </Panel>
      ) : null}
      {ask.node}
    </>
  );
};
