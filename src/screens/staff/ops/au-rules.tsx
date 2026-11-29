// Ops (ws/14): automation rules — native mirror of web rules.tsx (RulesTab + Versions dialog).
// Permission keys: au_manage.create/designer/edit/clone/simulate/submit/archive, au_control.activate/pause/rerun — caps لكل قاعدة من الخادم (row.caps) والواجهة تعكسها فقط.
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge, SSearch } from "../../../components/student/SKit";
import { StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import {
  auRegistry, auRuleArchive, auRuleClone, auRuleGet, auRuleRestoreVersion, auRuleRunNow, auRuleSetActive,
  auRuleSimulate, auRuleSubmit, auRuleValidate, auRulesList, type AuMe, type Row,
} from "../../../api/staff-ops";
import { supabase } from "../../../api/client";
import { T } from "../../../theme/teacher";
import { dd, dt, ltr, ListTree, OpEmpty, OpMore } from "./shared";
import { AUDIT_ACT, can, RISK, RULE_ST, SCHED, serverMsg } from "./au-shared";

const PAGE = 15;

export function AuRulesPanel({ orgId, me, openDesigner }: { orgId: string; me: AuMe; openDesigner: () => void }) {
  const [f, setF] = useState({ q: "", status: "", section: "", school: "", sort: "updated" });
  const [limit, setLimit] = useState(PAGE);
  const [hist, setHist] = useState<string | null>(null);
  const [choose, chooseNode] = useChoose();
  const ask = useStaffAsk();
  const runner = useRunner();
  const regQ = useLoad(() => auRegistry(orgId), [orgId]);
  const schoolsQ = useLoad(async () => {
    const r = await supabase.from("schools").select("id,name,is_active").eq("org_id", orgId).order("name");
    if (r.error) throw r.error;
    return (r.data ?? []) as { id: string; name: string }[];
  }, [orgId]);
  const q = useLoad(() => auRulesList(orgId, { q: f.q.trim() || null, status: f.status || null, section: f.section || null, school: f.school || null, sort: f.sort }, limit, 0), [orgId, f, limit]);
  const rows = q.data?.rows ?? []; const total = q.data?.total ?? 0;
  const secs = ((regQ.data?.sections ?? []) as Row[]).filter((s) => ((regQ.data?.events ?? []) as Row[]).some((e) => e.section === s.key && ["wired", "tested"].includes(e.status)));
  const parentLabel = (k: unknown) => (k ? String(((regQ.data?.sections ?? []) as Row[]).find((s) => s.key === k)?.label ?? "") : "");
  const refresh = () => q.reload();

  const act = (fn: () => Promise<unknown>, ok: string) => runner.run(async () => { try { await fn(); } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); } }, ok, refresh);

  const pick = (title: string, opts: [string, string][], cur: string, key: keyof typeof f) =>
    choose(title, opts.map((o) => o[0]), (l) => { setF({ ...f, [key]: opts.find((o) => o[0] === l)?.[1] ?? "" }); setLimit(PAGE); }, undefined, opts.find((o) => o[1] === cur)?.[0]);
  const stName = f.status ? RULE_ST[f.status]?.[0] : "كل الحالات (دون المؤرشف)";
  const secName = secs.find((s) => s.key === f.section)?.label ?? "كل الأقسام";
  const schName = (schoolsQ.data ?? []).find((s) => s.id === f.school)?.name ?? "كل المدارس";
  const sortName = { updated: "الأحدث تعديلًا", name: "الاسم", priority: "الأولوية", last_run: "آخر تنفيذ" }[f.sort];

  const rowActions = (x: Row) => {
    const c = (x.caps ?? {}) as Record<string, boolean>;
    const out: React.ReactNode[] = [];
    const b = (l: string, onPress: () => void, variant: "secondary" | "primary" | "ghost" = "secondary") => out.push(<Button key={l} title={l} variant={variant} disabled={runner.busy} onPress={onPress} />);
    if (c.designer) b("فتح في المصمم", openDesigner);
    if (c.clone) b("نسخ إلى مسودة جديدة", () => void act(() => auRuleClone(x.id), "أُنشئت نسخة كمسودة"));
    if (c.versions || c.owner) b("الإصدارات والسجل", () => setHist(x.id));
    if (["draft", "needs_changes", "rejected"].includes(x.status) && (c.edit || c.create)) b("تحقق من القاعدة", () => void act(() => auRuleValidate(x.id), "اجتازت القاعدة التحقق — شغّل المحاكاة"));
    if (["validated", "simulated"].includes(x.status) && c.simulate) b("محاكاة على البيانات الحالية", () => void act(async () => { const r = await auRuleSimulate(x.id); if (!r.ok) throw new Error(String(r.error)); }, "تمت المحاكاة دون إرسال أي شيء"));
    if (x.status === "simulated" && c.submit) b("إرسال للاعتماد", () => { void (async () => {
      if (await ask.confirm("إرسال القاعدة للاعتماد؟", x.risk === "low" ? "خطورتها منخفضة فتذهب مباشرة إلى المعتمد." : "ستمر بالمراجعة أولًا ثم الاعتماد.", "إرسال")) void act(() => auRuleSubmit(x.id), "أُرسلت القاعدة");
    })(); });
    if ((x.status === "approved" || x.status === "paused") && c.activate) b("تفعيل", () => { void (async () => {
      if (await ask.confirm("التفعيل يجعل الإصدار المعتمد يعمل على بيانات المجموعة الفعلية. هل تريد التفعيل؟", undefined, "تفعيل")) void act(() => auRuleSetActive(x.id, true), "فُعّلت القاعدة");
    })(); });
    if (x.active && c.pause) b("إيقاف مؤقت", () => void act(() => auRuleSetActive(x.id, false), "أوقفت القاعدة"));
    if (x.active && c.rerun) b("تشغيل الآن", () => { void (async () => {
      if (await ask.confirm("تشغيل الإصدار المعتمد الآن على السجلات المطابقة؟", undefined, "تشغيل")) void act(() => auRuleRunNow(x.id), "أُضيف التشغيل إلى الطابور");
    })(); });
    if (c.archive) {
      if (x.status === "archived") b("استرجاع من الأرشيف", () => void act(() => auRuleArchive(x.id, false), "استُرجعت القاعدة كمسودة"));
      else b("أرشفة", () => { void (async () => {
        if (await ask.confirm("أرشفة القاعدة توقفها وتخفيها، مع الإبقاء على سجلات تنفيذها كاملة.", undefined, "أرشفة")) void act(() => auRuleArchive(x.id, true), "أُرشفت القاعدة");
      })(); });
    }
    return out;
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {can(me, "au_manage.create") && can(me, "au_manage.designer") ? <Button title="قاعدة جديدة" onPress={openDesigner} /> : null}
        <Button title={`الحالة: ${stName}`} variant="secondary" onPress={() => pick("الحالة", [["كل الحالات (دون المؤرشف)", ""], ...Object.entries(RULE_ST).map(([k, v]): [string, string] => [v[0], k])], f.status, "status")} />
        <Button title={`القسم: ${secName}`} variant="secondary" onPress={() => pick("القسم", [["كل الأقسام", ""], ...(secs.map((s): [string, string] => [s.label, s.key]))], f.section, "section")} />
        <Button title={`المدرسة: ${schName}`} variant="secondary" onPress={() => pick("المدرسة", [["كل المدارس", ""], ...((schoolsQ.data ?? []).map((s): [string, string] => [s.name, s.id]))], f.school, "school")} />
        <Button title={`الترتيب: ${sortName}`} variant="secondary" onPress={() => pick("الترتيب", [["الأحدث تعديلًا", "updated"], ["الاسم", "name"], ["الأولوية", "priority"], ["آخر تنفيذ", "last_run"]], f.sort, "sort")} />
      </View>
      <SSearch value={f.q} onChange={(v) => { setF({ ...f, q: v }); setLimit(PAGE); }} placeholder="بحث بالاسم أو الوصف" label="بحث في القواعد" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
        {Object.values(RULE_ST).map((v) => <AppText key={v[0]} variant="micro" color={T.text2}>{v[0]}: {v[2]}</AppText>)}
      </View>
      {runner.node}
      {!q.loading && !q.error && rows.length === 0 ? (
        <OpEmpty title="لا توجد قواعد مطابقة" hint="أنشئ قاعدة من المصمم المرئي؛ تُحفظ مسودة معطلة حتى تعتمدها وتفعّلها." />
      ) : (
        <StaffList loading={q.loading} error={q.error} rows={rows} emptyTitle="" onRetry={refresh} render={(x) => {
          const s = RULE_ST[x.status];
          return (
            <StaffRow key={String(x.id)} icon={ListTree} tone={x.status === "active" ? "mint" : ["needs_changes", "rejected"].includes(x.status) ? "danger" : "muted"}
              title={String(x.name)}
              lines={[
                x.description ? String(x.description) : null,
                `${parentLabel(x.parent) ? `${parentLabel(x.parent)} › ` : ""}${x.section_label} · ${x.event_label}`,
                `النطاق: ${x.schools?.length ? (x.schools as Row[]).map((s2) => s2.name).join("، ") : x.area === "central" ? "الإدارة المركزية" : "جميع المدارس"}`,
                `${SCHED[x.schedule] ?? x.schedule} · أولوية ${x.priority} · آخر ${dt(x.last_run_at)} / التالي ${x.next_run_at ? dt(x.next_run_at) : "—"}`,
                `ناجحة ${x.ok} / فاشلة ${x.failed} · آخر تعديل ${dt(x.updated_at)} · ${x.created_by ?? ""}`,
                x.review_note && ["needs_changes", "rejected"].includes(x.status) ? `الملاحظة: ${x.review_note}` : null,
                x.approved_version ? `إصدار معتمد ${x.approved_version}` : null,
              ]}
              chips={[
                ...(s ? [{ label: s[0], tone: (["active", "approved"].includes(x.status) ? "mint" : ["needs_changes", "rejected"].includes(x.status) ? "danger" : ["pending_review", "pending_approval"].includes(x.status) ? "amber" : "muted") as "mint" | "danger" | "amber" | "muted" }] : []),
                ...(RISK[x.risk] ? [{ label: `خطورة ${RISK[x.risk]![0]}`, tone: (x.risk === "high" ? "danger" : x.risk === "medium" ? "amber" : "muted") as "danger" | "amber" | "muted" }] : []),
              ]}
              onPress={() => setHist(x.id)}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>{rowActions(x)}</View>
            </StaffRow>
          );
        }} />
      )}
      {rows.length < total ? <OpMore title={`عرض المزيد (${rows.length} من ${total})`} onPress={() => setLimit((n) => n + PAGE)} /> : null}
      {hist ? <VersionsSheet id={hist} onClose={() => setHist(null)} onRestored={refresh} /> : null}
      {chooseNode}{ask.node}
    </View>
  );
}

/** الإصدارات والسجل — Versions في الويب، كورقة سفلية. */
function VersionsSheet({ id, onClose, onRestored }: { id: string; onClose: () => void; onRestored: () => void }) {
  const ask = useStaffAsk();
  const runner = useRunner();
  const q = useLoad(() => auRuleGet(id), [id]);
  const restore = async (v: number) => {
    if (!(await ask.confirm(`استبدال المسودة الحالية بمحتوى الإصدار ${v}؟ الإصدار المعتمد الحالي لا يتغير حتى تعتمد من جديد.`, undefined, "استرجاع"))) return;
    await runner.run(async () => { try { await auRuleRestoreVersion(id, v); } catch (e) { throw new Error(serverMsg(e instanceof Error ? e.message : String(e))); } }, "استُرجع الإصدار إلى المسودة", () => { q.reload(); onRestored(); });
  };
  const d = q.data;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel="إغلاق">
        <Pressable style={st.sheet} onPress={() => undefined}>
          <View style={st.grab} />
          <AppText weight="extrabold" color={T.ink} style={{ fontSize: 16 }}>{d?.name ?? "الإصدارات"}</AppText>
          {q.loading && !d ? <AppText color={T.text2} align="center" style={{ paddingVertical: 16 }}>جارٍ التحميل…</AppText>
            : q.error ? <Notice tone="error">تعذّر تحميل القاعدة</Notice> : d ? (
            <ScrollView style={{ maxHeight: 480 }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
              <AppText variant="micro" color={T.text2}>المسودة تُعدَّل بحرية. الإصدار المعتمد نسخة ثابتة لا تتغير. استرجاع إصدار سابق يعيده مسودة تمر بالتحقق والمحاكاة والاعتماد من جديد.</AppText>
              {runner.node}
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>الإصدارات</AppText>
                {(d.versions as Row[]).length === 0 ? <AppText variant="micro" color={T.text2}>لا توجد إصدارات معتمدة بعد.</AppText> : (
                  (d.versions as Row[]).map((v) => (
                    <View key={v.version} style={st.ver}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={{ flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                          <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>الإصدار {v.version}</AppText>
                          {v.is_live ? <SBadge label="مفعّل" tone="mint" /> : v.is_approved ? <SBadge label="المعتمد الحالي" tone="muted" /> : null}
                        </View>
                        <AppText variant="micro" color={T.text2}>اعتمده {v.approved_by ?? "—"} · {dt(v.approved_at)} · {((v.definition?.steps ?? []) as Row[]).length} خطوة</AppText>
                      </View>
                      {d.caps?.restore ? <Button title="استرجاع إلى المسودة" variant="secondary" disabled={runner.busy} onPress={() => void restore(v.version)} /> : null}
                    </View>
                  ))
                )}
              </View>
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>سجل القاعدة</AppText>
                {(d.audit as Row[]).map((a, i) => (
                  <View key={i} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                    <AppText color={T.ink} style={{ fontSize: 12, flex: 1 }}>{AUDIT_ACT[a.action] ?? a.action}{a.details?.version ? ` — الإصدار ${a.details.version}` : ""}</AppText>
                    <AppText variant="micro" color={T.text2}>{a.by ?? "—"} · {dt(a.at)}</AppText>
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : null}
          <Button title="إغلاق" variant="secondary" onPress={onClose} />
          {ask.node}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,42,37,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 22, gap: 12 },
  grab: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#D6E3DD" },
  ver: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: T.hairline, borderRadius: 12, padding: 10 },
});
