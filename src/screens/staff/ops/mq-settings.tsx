// Ops (ws/14): Maqsam settings — native mirror of web MqSettingsPanel + LinkCard + MqLinkedSettings (support/calls.tsx).
// ربط الحساب (اختبار/حفظ المفاتيح) والمزامنة اليدوية دوال خادم في الويب (server functions) — يعرض التطبيق الحالة والخرائط فقط.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SBadge } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad } from "../../../hooks/useLoad";
import { mqAgentMap, mqLinkInfo, mqNumberMap, mqNumberRegister, mqSetDialer, mqSettings, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { dt, ltr, OpPanel } from "./shared";

export function MqSettingsPanel({ orgId }: { orgId: string }) {
  const info = useLoad(() => mqLinkInfo(orgId), [orgId]);
  if (info.loading && !info.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 24 }}>جارٍ التحميل…</AppText>;
  if (info.error || !info.data) return <Notice tone="error">تعذّر تحميل معلومات الربط</Notice>;
  return (
    <View style={{ gap: 12 }}>
      <MqLinkCard orgId={orgId} info={info.data} onChange={info.reload} />
      {info.data.linked ? <MqLinkedSettings orgId={orgId} /> : null}
    </View>
  );
}

function MqLinkCard({ orgId, info, onChange }: { orgId: string; info: Row; onChange: () => void }) {
  const [dialer, setDialer] = useState<string>(info.dialer_url ?? "");
  const { run, node } = useRunner();
  return (
    <OpPanel title="ربط حساب Maqsam">
      {node}
      <AppText color={T.text2} style={{ fontSize: 13, lineHeight: 19 }}>
        {info.has_creds
          ? `الربط محفوظ مشفّرًا في الخادم (المفتاح المنتهي بـ ${info.key_hint}، حُدّث ${dt(info.creds_updated_at as string)}). استبدال المفاتيح وحفظها متاح من منصة الويب.`
          : info.linked
            ? "الحساب مربوط حاليًا بمفاتيح الإعداد الأولي. حفظ بيانات المؤسسة المشفرة متاح من منصة الويب."
            : "لا يوجد ربط بعد. ربط حساب Maqsam يتم من منصة الويب (إعدادات الاتصال)."}
      </AppText>
      <AppText color={T.ink} style={{ fontSize: 13 }}>
        آخر اتصال ناجح: <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{info.last_ok_at ? dt(info.last_ok_at as string) : "—"}</AppText>
        {info.last_test_ok === false ? <AppText color={T.danger} style={{ fontSize: 13 }}> — فشل آخر اختبار</AppText> : null}
      </AppText>
      {info.linked ? (
        <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: T.hairline, paddingTop: 10 }}>
          <TextField label="عنوان لوحة المكالمات للمؤسسة" value={dialer} onChangeText={setDialer} />
          <Button title="حفظ" variant="secondary" onPress={() => void run(() => mqSetDialer(orgId, dialer.trim()).then(onChange), "تم الحفظ")} />
        </View>
      ) : null}
    </OpPanel>
  );
}

function MqLinkedSettings({ orgId }: { orgId: string }) {
  const q = useLoad(() => mqSettings(orgId), [orgId]);
  const [number, setNumber] = useState("");
  const [numberSchool, setNumberSchool] = useState("");
  const { run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  if (q.loading && !q.data) return <AppText color={T.text2} align="center">جارٍ التحميل…</AppText>;
  if (q.error || !q.data) return <Notice tone="error">تعذّر تحميل إعدادات Maqsam</Notice>;
  const s = q.data;

  return (
    <>
      {node}
      <OpPanel title="المزامنة">
        <AppText color={T.ink} style={{ fontSize: 13 }}>
          آخر مزامنة: {s.last_sync_at ? `${dt(s.last_sync_at as string)} (${s.last_sync_count ?? 0} سجل)` : "لم تتم"}
          {s.last_sync_ok === false ? ` — فشلت آخر محاولة: ${s.last_sync_error ?? ""}` : ""}
        </AppText>
        <AppText color={T.ink} style={{ fontSize: 13 }}>مكالمات بانتظار المراجعة (فرع غير محدد أو تطابقات متعددة): <AppText weight="bold" color={T.ink} style={{ fontSize: 13 }}>{s.review}</AppText></AppText>
        <AppText variant="micro" color={T.text2}>تتم المزامنة من الخادم تلقائيًا؛ زر «مزامنة الآن» متاح في منصة الويب.</AppText>
      </OpPanel>

      <OpPanel title="موظفو Maqsam ↔ مستخدمو ركاز">
        {!(s.agents as Row[]).length ? <AppText variant="micro" color={T.text2}>لا يوجد موظفون بعد — شغّل المزامنة.</AppText> : null}
        {(s.agents as Row[]).map((a) => (
          <View key={String(a.identifier)} style={st.mapRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <AppText color={T.ink} style={{ fontSize: 13 }}>{a.name}</AppText>
                {a.active === false ? <SBadge label="غير نشط" tone="muted" /> : null}
              </View>
              <AppText variant="micro" color={T.text2}>{ltr(a.email)}</AppText>
            </View>
            <Button variant="secondary" title={a.user_id ? String((s.staff as Row[]).find((p) => p.id === a.user_id)?.name ?? "مربوط") : "— غير مربوط —"}
              onPress={() => choose(`ربط ${a.name}`, ["— غير مربوط —", ...(s.staff as Row[]).map((p) => String(p.name))], (l) => {
                const p = (s.staff as Row[]).find((x) => x.name === l);
                void run(() => mqAgentMap(orgId, String(a.identifier), p ? String(p.id) : null).then(q.reload), "تم الربط");
              })} />
          </View>
        ))}
      </OpPanel>

      <OpPanel title="أرقام الخدمة ↔ الفروع">
        {!(s.numbers as Row[]).length ? <AppText variant="micro" color={T.text2}>تظهر الأرقام بعد أول مزامنة.</AppText> : null}
        {(s.numbers as Row[]).map((n) => (
          <View key={String(n.number)} style={st.mapRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText color={T.ink} style={{ fontSize: 13 }}>{ltr(n.number)}</AppText>
              <AppText variant="micro" color={T.text2}>{n.calls} مكالمة</AppText>
            </View>
            <Button variant="secondary" title={n.school_id ? String((s.schools as Row[]).find((x) => x.id === n.school_id)?.name ?? "—") : "— بلا فرع (للمراجعة) —"}
              onPress={() => choose(`فرع ${n.number}`, ["— بلا فرع (للمراجعة) —", ...(s.schools as Row[]).map((x) => String(x.name))], (l) => {
                const x = (s.schools as Row[]).find((y) => y.name === l);
                void run(() => mqNumberMap(orgId, String(n.number), x ? String(x.id) : null).then(q.reload), "تم الحفظ");
              })} />
          </View>
        ))}
        <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: T.hairline, paddingTop: 10 }}>
          <TextField label="إضافة رقم خدمة" placeholder="رقم الخدمة الدولي المملوك للمؤسسة" value={number} maxLength={16} onChangeText={setNumber} keyboardType="phone-pad" />
          <Button variant="secondary" title={numberSchool ? String((s.schools as Row[]).find((x) => x.id === numberSchool)?.name ?? "—") : "رقم مشترك — بلا فرع"}
            onPress={() => choose("فرع رقم الخدمة الجديد", ["رقم مشترك — بلا فرع", ...(s.schools as Row[]).map((x) => String(x.name))], (l) => {
              const x = (s.schools as Row[]).find((y) => y.name === l);
              setNumberSchool(x ? String(x.id) : "");
            })} />
          <Button title="إضافة رقم خدمة" disabled={!number.trim()}
            onPress={() => void run(async () => { await mqNumberRegister(orgId, number.trim(), numberSchool || null); setNumber(""); q.reload(); }, "حُفظ رقم الخدمة دون إجراء مكالمة")} />
          <AppText variant="micro" color={T.text2}>أضف الرقم الفعلي من حساب مقسم. هذه الخطوة تسجله في ركاز فقط ولا تشتري رقمًا أو تغيّر توجيه المكالمات.</AppText>
        </View>
        <AppText variant="micro" color={T.text2}>رقم مشترك بين أكثر من فرع: اتركه بلا فرع ليحدد المخوَّل الفرع لكل مكالمة.</AppText>
      </OpPanel>
      {chooseNode}
    </>
  );
}

const st = StyleSheet.create({
  mapRow: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, borderTopColor: T.hairline, paddingTop: 8 },
});
