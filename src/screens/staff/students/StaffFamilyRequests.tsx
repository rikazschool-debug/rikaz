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
import { useDebounced } from "./hooks";
import { Pager, Panel, Sheet, ltr } from "./kit";
import { T } from "../../../theme/teacher";

const date = (v: unknown) => (v ? new Date(String(v)).toLocaleString("ar-SA", { timeZone: "Asia/Riyadh" }) : "—");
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
  if (me.loading) return <SSubPage title="طلبات ولي الأمر" onBack={onBack}><DataState loading /></SSubPage>;
  if (me.error || !active || !org || !allowed) return <SSubPage title="طلبات ولي الأمر" onBack={onBack}><Notice tone="warning">لا تملك صلاحية الاطلاع على هذا القسم.</Notice></SSubPage>;
  const rows = list.data?.rows ?? [];
  const pick = (title: string, opts: { v: string; l: string }[], cur: string, set: (v: string) => void) => choose(title, opts.map((o) => o.v), (v) => { set(v); setPage(0); }, (v) => opts.find((o) => o.v === v)?.l ?? v, cur);
  return (
    <SSubPage title="طلبات ولي الأمر" subtitle="طلبات ولي الأمر لأبنائه الموثقين وردود الإدارة وسجل المعالجة." onBack={onBack} refreshing={list.loading} onRefresh={list.reload}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <StaffBtn title="طلبات جارية" variant={group === "processing" ? "primary" : "secondary"} onPress={() => { setGroup("processing"); setPage(0); }} />
        <StaffBtn title="طلبات سابقة" variant={group === "previous" ? "primary" : "secondary"} onPress={() => { setGroup("previous"); setPage(0); }} />
      </View>
      <SSearch value={input} onChange={(v) => { setInput(v); setPage(0); }} placeholder="اسم ولي الأمر أو الطالب أو هوية ولي الأمر" label="البحث في الطلبات" />
      <StaffActions>
        <StaffBtn title={`النوع: ${kind ? FAMILY_REQUEST_KINDS[kind] : "كل الأنواع"}`} variant="secondary" onPress={() => pick("نوع الطلب", [{ v: "", l: "كل الأنواع" }, ...Object.entries(FAMILY_REQUEST_KINDS).map(([v, l]) => ({ v, l }))], kind, setKind)} />
        <StaffBtn title={`المدرسة: ${schools.find((s) => s.id === school)?.name ?? "كل المدارس المصرح بها"}`} variant="secondary" onPress={() => pick("المدرسة", [{ v: "", l: "كل المدارس المصرح بها" }, ...schools.map((s) => ({ v: s.id, l: s.name }))], school, setSchool)} />
        <StaffBtn title={`الحالة: ${status ? FAMILY_STATES[status] : "كل الحالات"}`} variant="secondary" onPress={() => pick("حالة الطلب", [{ v: "", l: "كل الحالات" }, ...Object.entries(FAMILY_STATES).map(([v, l]) => ({ v, l }))], status, setStatus)} />
      </StaffActions>
      <StaffList loading={list.loading} error={list.error} rows={rows} emptyTitle="لا توجد طلبات مطابقة" onRetry={list.reload} render={(r) => (
        <StaffRow key={r["id"]} icon={ClipboardList} tone={TONE[r["status"] as keyof typeof TONE] ?? "muted"} title={r["students"]?.full_name ?? "—"} onPress={() => setDetail(r["id"])}
          lines={[`رقم الطلب: ${ltr(r["ref"])}`, r["schools"]?.name, date(r["created_at"])]} chips={[{ label: FAMILY_REQUEST_KINDS[r["kind"]] ?? r["kind"] }, { label: FAMILY_STATES[r["status"]] ?? r["status"], tone: TONE[r["status"] as keyof typeof TONE] ?? "muted" }]}>
          <StaffActions><StaffBtn title="التفاصيل" variant="secondary" onPress={() => setDetail(r["id"])} /></StaffActions>
        </StaffRow>
      )} />
      <Pager page={page} count={list.data?.count ?? 0} size={PAGE} onPage={setPage} />
      <Sheet visible={!!detail} title="تفاصيل الطلب" onClose={() => setDetail(null)} tall>{detail ? <Detail id={detail} decideSchools={decide} onChanged={list.reload} /> : null}</Sheet>
      {chooseNode}
    </SSubPage>
  );
};

const Detail: React.FC<{ id: string; decideSchools: string[]; onChanged: () => void }> = ({ id, decideSchools, onChanged }) => {
  const q = useLoad(() => fetchFamilyRequestDetail(id), [id]);
  const [status, setStatus] = useState("accepted"); const [response, setResponse] = useState(""); const [reason, setReason] = useState("");
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  if (q.loading && !q.data) return <DataState loading />;
  if (q.error) return <DataState error onRetry={q.reload} />;
  const r = q.data?.["request"] as Row | undefined;
  if (!r) return null;
  const can = r["status"] === "processing" && decideSchools.includes(r["school_id"]);
  const submit = async () => {
    if (!(await ask.confirm("تأكيد تسجيل قرار الإدارة؟", undefined, "تأكيد"))) return;
    await run(() => decideFamilyRequest(id, status, response, reason), "سُجّل القرار", () => { q.reload(); onChanged(); });
  };
  return (
    <>
      {node}
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{`${ltr(r["ref"])} · ${q.data?.["student"] ?? ""} · ${FAMILY_REQUEST_KINDS[r["kind"]] ?? r["kind"]}`}</AppText>
      <AppText color={T.ink} style={{ fontSize: 13.5, lineHeight: 22 }}>{r["body"]}</AppText>
      <AppText weight="bold" color={T.text2} style={{ fontSize: 13 }}>{FAMILY_STATES[r["status"]] ?? r["status"]}</AppText>
      {r["response"] ? <AppText color={T.ink} style={{ fontSize: 13 }}>{`رد الإدارة: ${r["response"]}`}</AppText> : null}
      {r["rejection_reason"] ? <AppText color={T.ink} style={{ fontSize: 13 }}>{`سبب الرفض: ${r["rejection_reason"]}`}</AppText> : null}
      {((q.data?.["history"] as Row[] | undefined) ?? []).length ? (
        <Panel title="سجل المعالجة">
          {((q.data?.["history"] as Row[]) ?? []).map((h) => (
            <View key={h["id"]} style={{ gap: 2 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{`${FAMILY_STATES[h["status"]] ?? h["status"]} · ${h["actor_name"] ?? "مستخدم معتمد"} · ${date(h["created_at"])}`}</AppText>
              {h["response"] ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{h["response"]}</AppText> : null}
              {h["rejection_reason"] ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>{h["rejection_reason"]}</AppText> : null}
            </View>
          ))}
        </Panel>
      ) : null}
      {can ? (
        <Panel title="قرار الإدارة">
          <SelectField label="قرار الإدارة" value={status} options={[{ value: "accepted", label: "مقبول" }, { value: "rejected", label: "مرفوض" }, { value: "processing", label: "جارٍ المعالجة" }]} onChange={setStatus} />
          <TextField label="رد الإدارة" value={response} onChangeText={setResponse} multiline />
          {status === "rejected" ? <TextField label="سبب الرفض" value={reason} onChangeText={setReason} multiline /> : null}
          <StaffActions><StaffBtn title="حفظ القرار" disabled={busy || response.trim().length < 3 || (status === "rejected" && reason.trim().length < 3)} onPress={() => void submit()} /></StaffActions>
        </Panel>
      ) : null}
      {ask.node}
    </>
  );
};
