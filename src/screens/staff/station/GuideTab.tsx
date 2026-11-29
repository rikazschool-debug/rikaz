import React, { useState } from "react";
import { useExport } from "../../../components/staff/useExport";
import { StyleSheet, View } from "react-native";
import { SCard, SChips } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { T } from "../../../theme/teacher";

/**
 * تبويب «دليل الاختبار الميداني» (ws/16). مصدر الويب: src/components/attendance/field-test-guide.tsx.
 * نفس الخطوات الست وصيغة التقرير؛ لا يُحفظ شيء، والنتيجة تُنسخ كنص لسجل المدرسة.
 * فرق مقصود: «نسخ التقرير» تفتح ورقة المشاركة في النظام بدل الحافظة (لا حزمة حافظة في البناء)،
 * وسطر «واجهة المسح الأصلية» يعرض محرك expo-camera بدل BarcodeDetector/ZXing.
 */
const STEPS = [
  { k: "camera", t: "تشغيل الكاميرا ومنح الإذن", d: "من «مسح الحضور والبحث» اختر «كاميرا الهاتف» ثم «تشغيل الكاميرا» واسمح بالإذن. جرّب الرفض مرة للتأكد من ظهور رسالة واضحة." },
  { k: "card", t: "مسح بطاقة مطبوعة", d: "ثبّت البطاقة داخل الإطار على بعد 10–20 سم. يجب أن تظهر «قُرئت البطاقة — بانتظار تأكيد الخادم» ثم «أكد الخادم تسجيل الحضور» مع الاسم والصف." },
  { k: "torch", t: "اختبار الإضاءة (إن ظهر الزر)", d: "زر الإضاءة يظهر أثناء تشغيل الكاميرا. في إضاءة ضعيفة شغّله وأعد المسح. إن لم يعمل فسجّل «غير مدعوم»." },
  { k: "multi", t: "عدة طلاب وتكرار بطاقة", d: "امسح 3 بطاقات مختلفة متتالية، ثم أعد مسح الأولى: يجب أن تظهر «مسجّل مسبقًا» بوقت التسجيل الأول ولا يزيد العدّاد." },
  { k: "reader", t: "القارئ الخارجي", d: "وصّل قارئ الباركود (USB/Bluetooth بوضع لوحة المفاتيح) واختر «قارئ باركود». امسح بطاقة: يكتب القارئ الرمز ويضغط Enter تلقائيًا." },
  { k: "leave", t: "إيقاف الكاميرا عند المغادرة", d: "أثناء تشغيل الكاميرا انتقل لتبويب آخر أو اخرج من الشاشة: يجب أن ينطفئ مؤشر الكاميرا في الهاتف." },
] as const;
type Res = "" | "pass" | "fail" | "na";
const RES_LABEL: Record<Res, string> = { "": "— النتيجة —", pass: "نجح", fail: "فشل", na: "غير مدعوم/لم يُجرب" };
const ENGINE = "expo-camera (qr · code128 · code39 · ean13)";

export const GuideTab: React.FC<{ schoolName: string }> = ({ schoolName }) => {
  const [device, setDevice] = useState("");
  const [res, setRes] = useState<Record<string, Res>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { run, node } = useRunner();
  const ex = useExport();
  const share = async () => {
    const lines = [
      `تقرير اختبار ميداني — ${schoolName}`,
      `التاريخ: ${new Date().toLocaleString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh" })}`,
      `الجهاز: ${device || "—"}`,
      `واجهة المسح: ${ENGINE}`,
      "",
      ...STEPS.map((s, i) => `${i + 1}. ${s.t}: ${RES_LABEL[res[s.k] ?? ""]}${notes[s.k] ? ` — ${notes[s.k]}` : ""}`),
    ];
    const rows: (string | number)[][] = STEPS.map((s, i) => [i + 1, s.t, RES_LABEL[res[s.k] ?? ""] ?? "", notes[s.k] ?? ""]);
    await run(async () => { await ex.exportTable(`تقرير اختبار ميداني - ${schoolName}`, ["#", "الخطوة", "النتيجة", "ملاحظة"], [["", "الجهاز", device || "—", ""], ["", "واجهة المسح", ENGINE, ""], ...rows]); }, "جاهز — أرسل التقرير لسجل المدرسة أو للإدارة");
  };
  return (
    <View style={st.gap}>
      <SCard>
        <AppText weight="extrabold" color={T.ink} style={st.title}>دليل الاختبار الميداني للكاميرا والقارئ</AppText>
        <AppText color={T.text2} style={[st.line, { marginTop: 4 }]}>استخدم بطاقات طلاب حقيقية مطبوعة. لا يُحفظ هنا شيء؛ شارك النتيجة في النهاية. صيغة البطاقة: ⁦Code 128⁩.</AppText>
        <View style={{ marginTop: 10 }}>
          <TextField label="الجهاز (الطراز ونظام التشغيل)" value={device} onChangeText={setDevice} placeholder="مثال: iPhone 13 — iOS 18" />
        </View>
        <View style={{ marginTop: 10 }}>
          <AppText variant="label" color={T.ink}>واجهة المسح الأصلية</AppText>
          <View style={st.engine}><AppText color={T.text2} style={st.line}>⁦{ENGINE}⁩</AppText></View>
        </View>
      </SCard>
      {STEPS.map((s, i) => (
        <SCard key={s.k}>
          <AppText weight="bold" color={T.ink} style={st.title}>⁦{i + 1}⁩. {s.t}</AppText>
          <AppText color={T.text2} style={[st.line, { marginTop: 4 }]}>{s.d}</AppText>
          <View style={{ marginTop: 8 }}>
            <SChips label={`نتيجة ${s.t}`} value={res[s.k] ?? ""} onChange={(v) => setRes({ ...res, [s.k]: v as Res })}
              items={(["", "pass", "fail", "na"] as const).map((k) => ({ key: k as string, label: RES_LABEL[k] }))} />
          </View>
          <View style={{ marginTop: 8 }}>
            <TextField label="ملاحظة (اختياري)" value={notes[s.k] ?? ""} onChangeText={(v) => setNotes({ ...notes, [s.k]: v })} />
          </View>
        </SCard>
      ))}
      {node}{ex.node}
      <Button title="مشاركة تقرير الاختبار" onPress={() => void share()} />
      <Notice tone="info">يُفضَّل حفظ التقرير في سجل المدرسة أو إرساله للإدارة.</Notice>
    </View>
  );
};

const st = StyleSheet.create({
  gap: { gap: 12 },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  engine: { borderWidth: 1, borderColor: "#D6E3DD", borderRadius: 10, backgroundColor: "#F5F8F6", padding: 8, marginTop: 4 },
});
