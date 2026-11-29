// Ops (ws/14): automation access & delegation — native mirror of web access.tsx (AccessTab + DelegationForm). مدير النظام فقط.
// Permission: تبويب access = owner في TAB_PERM؛ au_policy_save/au_deleg_save/au_deleg_revoke يعيد الخادم فحصها.
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auAccess, auDelegRevoke, auDelegSave, auPolicySave, auRegistry, type Row } from "../../../api/staff-ops";
import { supabase } from "../../../api/client";
import { T } from "../../../theme/teacher";
import { dt, ltr, KeyRound, OpCheck, OpPanel, ShieldOff } from "./shared";
import { ACTS, DST, ROLE, serverMsg } from "./au-shared";

export function AuAccessPanel({ orgId }: { orgId: string }) {
  const ask = useStaffAsk();
  const runner = useRunner();
  const [form, setForm] = useState(false);
  const q = useLoad(() => auAccess(orgId), [orgId]);

  if (q.loading && !q.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 20 }}>جارٍ التحميل…</AppText>;
  if (q.error) return <Notice tone="error">{serverMsg("forbidden") === "لا تملك صلاحية هذا الإجراء ضمن نطاق تفويضك" ? "تعذّر تحميل الصلاحيات والتفويضات" : "تعذّر التحميل"}</Notice>;

  const perms = (q.data?.perms ?? []) as Row[], people = (q.data?.people ?? []) as Row[], dels = (q.data?.delegations ?? []) as Row[];
  const secs = [...new Map(perms.map((p) => [p.section, p.section_label])).entries()];
  const refresh = () => q.reload();

  const policy = (on: boolean) => void runner.run(async () => { try { await auPolicySave(orgId, on); } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); } }, "حُفظت سياسة الاعتماد", refresh);
  const revoke = async (d: Row) => {
    const r = await ask.askText({ title: `سبب سحب تفويض ${d.name}:`, required: true, confirm: "سحب التفويض" });
    if (r === null) return;
    let okMsg = "سُحب التفويض";
    const done = await runner.run(async () => {
      try {
        const x = await auDelegRevoke(d.id, r);
        okMsg = `سُحب التفويض — أُعيدت ${x.returned} قاعدة للتعديل${x.blocked_active ? `، وتوقف تنفيذ ${x.blocked_active} قاعدة مفعّلة حتى يعاد اعتمادها` : ""}`;
      } catch (e) {
        throw new Error(serverMsg(e instanceof Error ? e.message : String(e)));
      }
    }, "سُحب التفويض", refresh);
    if (done) runner.setMsg({ tone: "success", t: okMsg });
  };

  return (
    <View style={{ gap: 12 }}>
      <OpPanel title="كيف تعمل الصلاحيات">
        <View style={{ gap: 4 }}>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>١. امنح الوظائف من «الأدوار والصلاحيات» ضمن «مركز الأتمتة الذكية». لا يحصل أي دور عليها تلقائيًا.</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>٢. ثم أضف هنا تفويضًا يحدد المدارس والأقسام والأحداث والإجراءات والمستلمين والمدة. بدون تفويض نشط لا تعمل أي صلاحية.</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>٣. الاعتماد والتفعيل لمدير المدرسة أو الوكيل فقط. الإعدادات والإيقاف الطارئ والقواعد عالية الخطورة لك وحدك.</AppText>
        </View>
        <View style={{ marginTop: 8 }}>
          <OpCheck label="اشتراط معتمد غير منشئ القاعدة حتى لمدير النظام" checked={!!q.data?.separate_approver} onChange={policy} disabled={runner.busy} />
        </View>
      </OpPanel>
      {runner.node}
      <OpPanel title="مصفوفة الصلاحيات" count={people.length}>
        {people.length === 0 ? <AppText variant="micro" color={T.text2}>لم تُمنح صلاحيات مركز الأتمتة لأي موظف بعد.</AppText> : (
          <View style={{ gap: 10 }}>
            {people.map((p) => (
              <View key={p.user_id} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <KeyRound size={14} color={T.primary} />
                  <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{p.name ?? "—"}</AppText>
                  {p.live ? <SBadge label={DST["live"]!} tone="mint" /> : <SBadge label="لا يوجد تفويض — الصلاحيات معطلة" tone="danger" />}
                </View>
                <AppText variant="micro" color={T.text2}>{(p.roles as string[]).map((r) => ROLE[r] ?? r).join("، ")}</AppText>
                {secs.map(([k, l]) => {
                  const mine = perms.filter((x) => x.section === k && (p.perms as string[]).includes(x.key));
                  if (!mine.length) return null;
                  return (
                    <AppText key={String(k)} variant="micro" color={T.text2}>
                      <AppText weight="bold" color={T.ink} variant="micro">{String(l).replace("مركز الأتمتة — ", "")}: </AppText>
                      {mine.map((x) => String(x.label).replace(/ \(.*\)$/, "") + (["au_control.approve", "au_control.activate"].includes(x.key) && !p.senior ? " (غير فعّالة: تتطلب دور مدير مدرسة أو وكيل)" : "")).join("، ")}
                    </AppText>
                  );
                })}
                {(p.denied as string[]).length > 0 ? <AppText variant="micro" color={T.text2}>ممنوع صراحة: {(p.denied as string[]).length}</AppText> : null}
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      <OpPanel title="التفويضات" count={dels.length} end={<Button title="تفويض جديد" onPress={() => setForm((v) => !v)} />}>
        {form ? <DelegationForm orgId={orgId} people={people} onDone={() => { setForm(false); refresh(); }} /> : null}
        {dels.length === 0 ? <AppText variant="micro" color={T.text2}>لا توجد تفويضات.</AppText> : (
          <View style={{ gap: 10 }}>
            {dels.map((d) => (
              <View key={d.id} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{d.name}</AppText>
                  <SBadge label={DST[d.status] ?? d.status} tone={d.status === "live" ? "mint" : d.status === "revoked" ? "danger" : "muted"} />
                </View>
                <AppText variant="micro" color={T.text2}>
                  المدارس: {d.all_schools ? "جميع مدارسه" : (d.schools as string[]).join("، ")}{d.central ? " + الإدارة المركزية" : ""} · الأقسام: {d.sections?.length ? d.sections.length : "كل الأقسام"} · الأحداث: {d.events?.length ?? "كل الأحداث"} · الإجراءات: {d.actions ? (d.actions as string[]).map((a) => ACTS.find((x) => x[0] === a)?.[1] ?? a).join("، ") : "كلها"} · المستلمون: {d.recipients?.length ?? "كلهم"}
                </AppText>
                <AppText variant="micro" color={T.text2}>من {dt(d.starts_at)} إلى {d.ends_at ? dt(d.ends_at) : "دون نهاية"} · السبب: {d.reason} · منحه {d.created_by}{d.revoked_at ? ` · سُحب ${dt(d.revoked_at)} (${d.revoke_reason})` : ""}</AppText>
                {(d.status === "live" || d.status === "scheduled") ? (
                  <View style={{ flexDirection: "row", marginTop: 4 }}>
                    <Button title="سحب" variant="ghost" disabled={runner.busy} onPress={() => void revoke(d)} />
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      {ask.node}
    </View>
  );
}

function DelegationForm({ orgId, people, onDone }: { orgId: string; people: Row[]; onDone: () => void }) {
  const ask = useStaffAsk();
  const runner = useRunner();
  const [choose, chooseNode] = useChoose();
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const schoolsQ = useLoad(async () => {
    const r = await supabase.from("schools").select("id,name,is_active").eq("org_id", orgId).order("name");
    if (r.error) throw r.error;
    return (r.data ?? []) as { id: string; name: string; is_active: boolean }[];
  }, [orgId]);
  const [user, setUser] = useState(""); const [all, setAll] = useState(false); const [sch, setSch] = useState<string[]>([]); const [central, setCentral] = useState(false);
  const [secsSel, setSecsSel] = useState<string[]>([]); const [acts, setActs] = useState<string[]>(["notify"]); const [rcs, setRcs] = useState<string[]>([]);
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [reason, setReason] = useState("");
  const tog = (arr: string[], set: (v: string[]) => void, k: string) => set(arr.includes(k) ? arr.filter((x) => x !== k) : [...arr, k]);
  const sections = ((regQ.data?.sections ?? []) as Row[]).filter((s) => !String(s.key).startsWith("_") && ((regQ.data?.events ?? []) as Row[]).some((e) => e.section === s.key && ["wired", "tested"].includes(e.status)));
  const recips = (regQ.data?.recipients ?? []) as Row[];
  const userName = people.find((p) => p.user_id === user)?.name ?? "— اختر —";

  const save = async () => {
    if (!user) { runner.setMsg({ tone: "error", t: "اختر الموظف" }); return; }
    if (!all && sch.length === 0) { runner.setMsg({ tone: "error", t: "اختر مدرسة واحدة على الأقل أو «جميع مدارسه»" }); return; }
    if (!(await ask.confirm("منح هذا التفويض؟ يبدأ أثره فورًا (أو من تاريخ البداية) ويُسجَّل في سجل التدقيق.", undefined, "منح التفويض"))) return;
    await runner.run(async () => {
      try {
        await auDelegSave(orgId, {
          user, schools: all ? null : sch, central, sections: secsSel.length ? secsSel : null,
          actions: acts.length ? acts : null, recipients: rcs.length ? rcs : null,
          starts: from ? new Date(from + "T00:00:00").toISOString() : null, ends: to ? new Date(to + "T00:00:00").toISOString() : null, reason,
        });
      } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); }
    }, "أُضيف التفويض", onDone);
  };

  return (
    <View style={{ gap: 10, paddingVertical: 8 }}>
      <View>
        <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5, marginBottom: 4 }}>الموظف (ممن مُنحوا صلاحيات المركز في شجرة الصلاحيات)</AppText>
        <Button title={`الموظف: ${userName}`} variant="secondary" onPress={() =>
          choose("الموظف", people.map((p) => p.name), (l) => setUser(people.find((p) => p.name === l)?.user_id ?? ""), undefined, user ? userName : undefined)} />
        {people.length === 0 ? <AppText variant="micro" color={T.danger}>امنح صلاحيات المركز لموظف من «الأدوار والصلاحيات» أولًا.</AppText> : null}
      </View>
      <View style={{ gap: 4 }}>
        <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>المدارس</AppText>
        <OpCheck label="جميع مدارسه" checked={all} onChange={setAll} />
        {!all ? (schoolsQ.data ?? []).filter((s) => s.is_active).map((s) => (
          <OpCheck key={s.id} label={s.name} checked={sch.includes(s.id)} onChange={() => tog(sch, setSch, s.id)} />
        )) : null}
        <OpCheck label="أحداث الإدارة المركزية" checked={central} onChange={setCentral} />
      </View>
      <View style={{ gap: 4 }}>
        <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>الأقسام (فارغ = كل الأقسام)</AppText>
        {sections.map((s) => <OpCheck key={s.key} label={s.label} checked={secsSel.includes(s.key)} onChange={() => tog(secsSel, setSecsSel, s.key)} />)}
      </View>
      <View style={{ gap: 4 }}>
        <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>أنواع الإجراءات المسموحة</AppText>
        {ACTS.map(([k, l]) => <OpCheck key={k} label={l} checked={acts.includes(k)} onChange={() => tog(acts, setActs, k)} />)}
      </View>
      <View style={{ gap: 4 }}>
        <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>المستلمون المسموحون (فارغ = كل المستلمين المؤهلين)</AppText>
        {recips.map((r) => <OpCheck key={r.code} label={r.label} checked={rcs.includes(r.code)} onChange={() => tog(rcs, setRcs, r.code)} />)}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><DateField label="يبدأ (فارغ = الآن)" value={from} onChange={setFrom} /></View>
        <View style={{ flex: 1 }}><DateField label="ينتهي (فارغ = حتى السحب)" value={to} onChange={setTo} /></View>
      </View>
      <TextField label="السبب" value={reason} onChangeText={setReason} placeholder="مثال: متابعة تكليفات الفرع خلال الفصل الأول" />
      {runner.node}
      <Button title="منح التفويض" disabled={runner.busy} onPress={() => void save()} />
      {chooseNode}{ask.node}
    </View>
  );
}

export const auAccessLtr = ltr;
