// Ops (ws/14): automation channels & messages — native mirror of web channels-tab.tsx (ChannelsTab).
// زر «تحديث من WATI» في الويب يستدعي auWaSync (TanStack server function، ويب فقط)؛ في التطبيق تُعرض القوالب والحالة قراءة فقط مع تنبيه.
// Permission key: au_view.runs (التبويب) عبر au_me.
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { SBadge } from "../../../components/student/SKit";
import { StaffBtn as Button } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { auChannelsInfo, auMsgsList, auWaTemplatesList, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, ltr, OpEmpty, OpPanel } from "./shared";
import { MSG_ST, READY } from "./au-shared";

export function AuChannelsPanel({ orgId, canSync }: { orgId: string; canSync: boolean }) {
  const [status, setStatus] = useState("");
  const [choose, chooseNode] = useChoose();
  const infoQ = useLoad(() => auChannelsInfo(orgId), [orgId]);
  const tplsQ = useLoad(() => auWaTemplatesList(orgId), [orgId]);
  const msgsQ = useLoad(() => auMsgsList(orgId, status || null), [orgId, status]);

  if (infoQ.loading && !infoQ.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 20 }}>جارٍ التحميل…</AppText>;
  if (infoQ.error) return <Notice tone="error">تعذّر تحميل القنوات</Notice>;
  const i = infoQ.data ?? {};

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {((i.channels ?? []) as Row[]).map((c) => (
          <View key={c.code} style={{ flexGrow: 1, flexBasis: "28%", backgroundColor: "#FFFFFF", borderRadius: 14, borderWidth: 1, borderColor: T.hairline, padding: 10, gap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
              <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{c.label}</AppText>
              <SBadge label={READY[c.readiness] ?? c.readiness} tone={c.readiness === "ready" ? "mint" : "muted"} />
            </View>
            {c.note ? <AppText variant="micro" color={T.text2}>{c.note}</AppText> : null}
          </View>
        ))}
      </View>
      <AppText variant="micro" color={T.text2}>
        الإرسال الحقيقي عبر واتساب: {i.wa_live ? "مفعّل" : "معطّل"}. الموافقة على التواصل: {i.consent_mode === "explicit" ? "موافقة صريحة لكل مستلم" : "الرقم المسجل يكفي ما لم يطلب صاحبه الإيقاف"}. لا تُكرر المطالبة نفسها إن أرسلتها خدمة الرسوم القائمة خلال {i.claim_gap_days ?? 3} أيام، ولا يبرر اختلاف القناة أو القالب تكرارها.
      </AppText>
      {canSync ? <AppText variant="micro" color={T.text2}>تحديث القوالب من حساب WATI يتم من منصة الويب (خدمة خادم).</AppText> : null}
      <OpPanel title="قوالب واتساب المعتمدة" end={i.synced_at ? <AppText variant="micro" color={T.text2}>آخر تحديث {dt(i.synced_at)}</AppText> : undefined}>
        {tplsQ.loading && !tplsQ.data ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>جارٍ التحميل…</AppText>
          : !((tplsQ.data?.items ?? []) as Row[]).length ? <OpEmpty title="لا توجد قوالب بعد" hint="حدّث القوالب من حساب WATI المرتبط من منصة الويب." /> : (
          <View style={{ gap: 8 }}>
            {((tplsQ.data?.items ?? []) as Row[]).map((t) => (
              <View key={t.name} style={{ gap: 2, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{ltr(t.name)}</AppText>
                <AppText variant="micro" color={T.text2} numberOfLines={2}>{t.body}</AppText>
                <AppText variant="micro" color={T.text2}>{ltr(((t.params ?? []) as string[]).map((p) => `{{${p}}}`).join(" ") || "—")}</AppText>
                <AppText variant="micro" color={t.usable ? T.primary : T.text2}>{t.usable ? "متاح للأتمتة" : t.reason}</AppText>
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      <OpPanel title="سجل الرسائل الخارجية" end={
        <Button title={`الحالة: ${status ? (MSG_ST[status] ?? status) : "كل الحالات"}`} variant="secondary" onPress={() =>
          choose("تصفية الحالة", ["كل الحالات", ...Object.values(MSG_ST)], (l) => setStatus(Object.keys(MSG_ST).find((k) => MSG_ST[k] === l) ?? ""), undefined, status ? MSG_ST[status] : "كل الحالات")} />
      }>
        {msgsQ.loading && !msgsQ.data ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>جارٍ التحميل…</AppText>
          : msgsQ.error ? <Notice tone="error">تعذّر تحميل الرسائل</Notice>
          : !(msgsQ.data ?? []).length ? <OpEmpty title="لا رسائل بعد" hint="تظهر هنا رسائل واتساب التي تنشئها القواعد (محاكاة حتى الموافقة على الإرسال)." /> : (
          <View style={{ gap: 8 }}>
            {(msgsQ.data ?? []).map((m) => (
              <View key={m.id} style={{ gap: 3, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: T.hairline }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>{m.recipient}</AppText>
                  <SBadge label={MSG_ST[m.status] ?? m.status} tone={["accepted", "delivered", "read"].includes(m.status) ? "mint" : m.status === "failed" ? "danger" : m.status === "unknown" ? "amber" : "muted"} />
                </View>
                <AppText variant="micro" color={T.text2}>{m.school} · {dt(m.at)}</AppText>
                <AppText variant="micro" color={T.text2}>القاعدة: {m.rule} · القالب: {ltr(m.template)}</AppText>
                {m.preview ? <AppText variant="micro" color={T.text2}>نص الرسالة: {m.preview}</AppText> : null}
              </View>
            ))}
          </View>
        )}
      </OpPanel>
      {chooseNode}
    </View>
  );
}
