import React, { useState } from "react";
import { useExport } from "../../../components/staff/useExport";
import { StyleSheet, View } from "react-native";
import { SCard, SChips } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { T } from "../../../theme/teacher";
import { t as tr, localeOf } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

/**
 * تبويب «دليل الاختبار الميداني» (ws/16). مصدر الويب: src/components/attendance/field-test-guide.tsx.
 * نفس الخطوات الست وصيغة التقرير؛ لا يُحفظ شيء، والنتيجة تُنسخ كنص لسجل المدرسة.
 * فرق مقصود: «نسخ التقرير» تفتح ورقة المشاركة في النظام بدل الحافظة (لا حزمة حافظة في البناء)،
 * وسطر «واجهة المسح الأصلية» يعرض محرك expo-camera بدل BarcodeDetector/ZXing.
 */
const STEPS_f = () => ([
  { k: "camera", t: tr("wp10.GuideTab.1"), d: tr("wp10.GuideTab.2") },
  { k: "card", t: tr("wp10.GuideTab.3"), d: tr("wp10.GuideTab.4") },
  { k: "torch", t: tr("wp10.GuideTab.5"), d: tr("wp10.GuideTab.6") },
  { k: "multi", t: tr("wp10.GuideTab.7"), d: tr("wp10.GuideTab.8") },
  { k: "reader", t: tr("wp10.GuideTab.9"), d: tr("wp10.GuideTab.10") },
  { k: "leave", t: tr("wp10.GuideTab.11"), d: tr("wp10.GuideTab.12") },
] as const);
type Res = "" | "pass" | "fail" | "na";
const RES_LABEL_f = (): Record<Res, string> => ({ "": tr("wp10.GuideTab.13"), pass: tr("wp10.GuideTab.14"), fail: tr("wp10.GuideTab.15"), na: tr("wp10.GuideTab.16") });
const ENGINE = "expo-camera (qr · code128 · code39 · ean13)";

export const GuideTab: React.FC<{ schoolName: string }> = ({ schoolName }) => {
  const th = useTheme(); const st = use_st(th);
  const [device, setDevice] = useState("");
  const [res, setRes] = useState<Record<string, Res>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { run, node } = useRunner();
  const ex = useExport();
  const share = async () => {
    const lines = [
      tr("wp10.GuideTab.17", { p0: schoolName }),
      tr("wp10.GuideTab.18", { p0: new Date().toLocaleString(localeOf(), { timeZone: "Asia/Riyadh" }) }),
      tr("wp10.GuideTab.19", { p0: device || "—" }),
      tr("wp10.GuideTab.20", { p0: ENGINE }),
      "",
      ...STEPS_f().map((s, i) => `${i + 1}. ${s.t}: ${RES_LABEL_f()[res[s.k] ?? ""]}${notes[s.k] ? ` — ${notes[s.k]}` : ""}`),
    ];
    const rows: (string | number)[][] = STEPS_f().map((s, i) => [i + 1, s.t, RES_LABEL_f()[res[s.k] ?? ""] ?? "", notes[s.k] ?? ""]);
    await run(async () => { await ex.exportTable(tr("wp10.GuideTab.21", { p0: schoolName }), ["#", tr("wp10.GuideTab.22"), tr("wp10.GuideTab.23"), tr("wp10.GuideTab.24")], [["", tr("wp10.GuideTab.25"), device || "—", ""], ["", tr("wp10.GuideTab.26"), ENGINE, ""], ...rows]); }, tr("wp10.GuideTab.27"));
  };
  return (
    <View style={st.gap}>
      <SCard>
        <AppText weight="extrabold" color={th.s.ink} style={st.title}>{tr("wp10.GuideTab.28")}</AppText>
        <AppText color={th.s.text2} style={[st.line, { marginTop: 4 }]}>{tr("wp10.GuideTab.29")}</AppText>
        <View style={{ marginTop: 10 }}>
          <TextField label={tr("wp10.GuideTab.30")} value={device} onChangeText={setDevice} placeholder={tr("wp10.GuideTab.31")} />
        </View>
        <View style={{ marginTop: 10 }}>
          <AppText variant="label" color={th.s.ink}>{tr("wp10.GuideTab.32")}</AppText>
          <View style={st.engine}><AppText color={th.s.text2} style={st.line}>⁦{ENGINE}⁩</AppText></View>
        </View>
      </SCard>
      {STEPS_f().map((s, i) => (
        <SCard key={s.k}>
          <AppText weight="bold" color={th.s.ink} style={st.title}>⁦{i + 1}⁩. {s.t}</AppText>
          <AppText color={th.s.text2} style={[st.line, { marginTop: 4 }]}>{s.d}</AppText>
          <View style={{ marginTop: 8 }}>
            <SChips label={tr("wp10.GuideTab.33", { p0: s.t })} value={res[s.k] ?? ""} onChange={(v) => setRes({ ...res, [s.k]: v as Res })}
              items={(["", "pass", "fail", "na"] as const).map((k) => ({ key: k as string, label: RES_LABEL_f()[k] }))} />
          </View>
          <View style={{ marginTop: 8 }}>
            <TextField label={tr("wp10.GuideTab.34")} value={notes[s.k] ?? ""} onChangeText={(v) => setNotes({ ...notes, [s.k]: v })} />
          </View>
        </SCard>
      ))}
      {node}{ex.node}
      <Button title={tr("wp10.GuideTab.35")} onPress={() => void share()} />
      <Notice tone="info">{tr("wp10.GuideTab.36")}</Notice>
    </View>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  gap: { gap: 12 },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  engine: { borderWidth: 1, borderColor: dk(th, "#D6E3DD", "line"), borderRadius: 10, backgroundColor: dk(th, "#F5F8F6", "bg"), padding: 8, marginTop: 4 },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
