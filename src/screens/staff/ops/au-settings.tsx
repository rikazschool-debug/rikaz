// Ops (ws/14): automation settings — native mirror of web page.tsx (SettingsTab + SettingsForm). مدير النظام فقط.
// Permission: تبويب settings = owner في TAB_PERM؛ au_set_kill/au_settings_save يعيد الخادم فحصها.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { TimeField } from "../../../components/TimeField";
import { useLoad } from "../../../hooks/useLoad";
import { auMonitor, auSetKill, auSettingsSave, type Row } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { OpCheck, OpPanel, ShieldAlert } from "./shared";
import { DOW } from "./au-shared";

export function AuSettingsPanel({ orgId }: { orgId: string }) {
  const ask = useStaffAsk();
  const runner = useRunner();
  const m = useLoad(() => auMonitor(orgId), [orgId]);

  if (m.loading && !m.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 20 }}>جارٍ التحميل…</AppText>;
  if (m.error) return <Notice tone="error">تعذّر تحميل الإعدادات</Notice>;
  const st = m.data?.settings ?? {};

  const kill = async (on: boolean) => {
    const reason = on
      ? await ask.askText({ title: "سبب الإيقاف الطارئ (يظهر في سجل التدقيق):", required: true, confirm: "إيقاف كل الأتمتة" })
      : (await ask.confirm("استئناف الأتمتة للمجموعة؟ الأعمال المحفوظة تُستكمل بعد التحقق من شروطها.", undefined, "استئناف")) ? "" : null;
    if (reason === null) return;
    await runner.run(() => auSetKill(orgId, on, on ? reason : null), on ? "أوقفت كل قواعد الأتمتة للمجموعة" : "استؤنفت الأتمتة", m.reload);
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={[styl.kill, st.kill_switch ? styl.killOn : null]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <ShieldAlert size={16} color={st.kill_switch ? T.danger : T.ink} />
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>الإيقاف الطارئ للمجموعة</AppText>
        </View>
        <AppText variant="micro" color={T.text2}>{st.kill_switch ? `مفعّل — لا تُنفَّذ أي قاعدة. السبب: ${st.reason ?? "—"}` : "غير مفعّل. التفعيل يوقف كل القواعد فورًا، وتبقى الأحداث محفوظة لتُستكمل بعد الاستئناف."}</AppText>
        <View style={{ marginTop: 8 }}>
          <Button title={st.kill_switch ? "استئناف الأتمتة" : "إيقاف طارئ"} variant={st.kill_switch ? "secondary" : "primary"} disabled={runner.busy} onPress={() => void kill(!st.kill_switch)} />
        </View>
      </View>
      {runner.node}
      <SettingsForm orgId={orgId} s={st} onSaved={m.reload} />
      <OpPanel title="المشغّل المركزي وحدود المحرك">
        <View style={{ gap: 4 }}>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• المشغّل المركزي «rikaz-automation» كل دقيقة (على بيئة الاختبار)، وموعد الإنتاج لم يُعتمد بعد.</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• حتى {st.per_org_batch ?? 100} عملية لكل مجموعة في الدورة، مع توزيع عادل بين المجموعات.</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• حتى 15 خطوة و20 شرطًا لكل قاعدة، وتداخل حتى 3 مستويات.</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• 5 محاولات بمهلة متزايدة ثم عزل، وإعادة المحاولة يدوية من «العمليات الفاشلة».</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• منع التكرار لكل سجل وفترة ومستلم، وحارس للحلقات بعمق 3.</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• التنفيذ داخلي فقط: لا واتساب ولا بريد ولا Webhooks ولا ذكاء اصطناعي.</AppText>
        </View>
      </OpPanel>
      <OpPanel title="الصلاحيات">
        <View style={{ gap: 4 }}>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• الإعدادات والإيقاف الطارئ لمدير النظام فقط ولا تُفوَّض.</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• بقية الوظائف تُمنح من شجرة الصلاحيات، ولا تعمل إلا مع تفويض نشط محدد النطاق والمدة من تبويب «الصلاحيات والتفويض».</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• الاعتماد والتفعيل لمدير المدرسة أو الوكيل فقط، والقواعد عالية الخطورة لمدير النظام وحده، ولا يعتمد أحد قاعدة أنشأها.</AppText>
          <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>• مالك المنصة يملك إيقافًا عامًا لكل المجموعات، وكل إجراء يُسجَّل في «سجل التدقيق».</AppText>
        </View>
      </OpPanel>
      {ask.node}
    </View>
  );
}

function SettingsForm({ orgId, s, onSaved }: { orgId: string; s: Row; onSaved: () => void }) {
  const runner = useRunner();
  const [qs, setQs] = useState<string>(s.quiet_start?.slice(0, 5) ?? ""); const [qe, setQe] = useState<string>(s.quiet_end?.slice(0, 5) ?? "");
  const [wd, setWd] = useState<number[]>(s.workdays ?? [0, 1, 2, 3, 4]); const [mx, setMx] = useState<string>(String(s.max_per_user_day ?? 20));
  const [fm, setFm] = useState<string>(String(s.family_max_day ?? 3)); const [dd, setDd] = useState<string>(String(s.cap_defer_days ?? 3));
  const [mr, setMr] = useState<boolean>(s.merge_rules ?? true);

  const save = () => void runner.run(() => auSettingsSave(orgId, {
    quiet_start: qs || null, quiet_end: qe || null, workdays: wd,
    max: Number(mx) || 20, family_max: Number(fm) || 3, cap_defer_days: Number(dd) || 0, merge_rules: mr,
  }), "حُفظت الإعدادات", onSaved);

  return (
    <OpPanel title="إعدادات التشغيل (توقيت الرياض)">
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}><TimeField showLabel label="بداية فترة منع الإشعارات" value={qs} onChange={setQs} /></View>
          <View style={{ flex: 1 }}><TimeField showLabel label="نهاية الفترة" value={qe} onChange={setQe} /></View>
        </View>
        <TextField label="الحد الأقصى لإشعارات الأتمتة لكل مستخدم يوميًا" value={mx} onChangeText={setMx} keyboardType="number-pad" ltr />
        <TextField label="الحد اليومي لإشعارات الأتمتة لولي الأمر" value={fm} onChangeText={setFm} keyboardType="number-pad" ltr />
        <TextField label="أيام تأجيل ما يتجاوز الحد قبل إلغائه" value={dd} onChangeText={setDd} keyboardType="number-pad" ltr />
        <OpCheck label="عند تعارض قاعدتين على السجل والشخص نفسيهما تُرسل الأعلى أولوية فقط" checked={mr} onChange={setMr} />
        <AppText variant="micro" color={T.text2}>ما يتجاوز الحد لا يُسقط: يؤجل إلى 7:00 صباح اليوم التالي ويُعاد التحقق من شرطه، ثم يُلغى بسبب موثق بعد مهلة التأجيل. التصعيد لا يخضع للحد.</AppText>
        <View style={{ gap: 6 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5 }}>أيام العمل (للقواعد التي تعمل في أيام العمل فقط)</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {DOW.map((l, i) => {
              const on = wd.includes(i);
              return <Button key={l} title={l} variant={on ? "primary" : "secondary"} onPress={() => setWd(on ? wd.filter((x) => x !== i) : [...wd, i].sort())} />;
            })}
          </View>
          <AppText variant="micro" color={T.text2}>الإجازات تُقرأ من إجازات الحضور الرسمية المسجلة في الموارد البشرية.</AppText>
        </View>
        {runner.node}
        <Button title="حفظ" disabled={runner.busy} onPress={save} />
      </View>
    </OpPanel>
  );
}

const styl = StyleSheet.create({
  kill: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: T.hairline, padding: 12, gap: 6 },
  killOn: { borderColor: T.danger, backgroundColor: "#FDF1EF" },
});
