import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Globe } from "../lib/icons";
import { AppText } from "../components/ui";
import { LANGS, setLanguage, useLang, useT, type Lang } from "./index";

/** مبدّل اللغة في «حسابي»: بطاقة بزرّين (العربية / English). تغيير الاتجاه يعيد تحميل التطبيق. أسماء اللغات تبقى بلغتها دائمًا. */
export const LanguageRow: React.FC = () => {
  const lang = useLang();
  const t = useT();
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (l: Lang) => {
    if (l === lang || busy) return;
    setBusy(true);
    const r = await setLanguage(l);
    setBusy(false);
    setNote(r === "manual" ? t("lang.reloadManual") : r === "done" ? t("lang.saved") : null);
  };
  return (
    <View style={s.card} accessibilityLabel={t("lang.title")}>
      <View style={s.head}>
        <View style={s.well}><Globe size={22} color="#0F5145" /></View>
        <View style={s.flex}>
          <AppText weight="extrabold" color="#0F2A25" style={s.title}>{t("lang.title")}</AppText>
          <AppText color="#6B7F79" style={s.sub}>{t("lang.sub")}</AppText>
        </View>
      </View>
      <View style={s.seg} accessibilityRole="radiogroup">
        {LANGS.map((l) => {
          const on = l === lang;
          return (
            <Pressable key={l} onPress={() => void pick(l)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[s.item, on && s.itemOn]}>
              <AppText weight="extrabold" color={on ? "#FFFFFF" : "#4F6B63"} style={s.itemText}>{t(l === "ar" ? "lang.ar" : "lang.en")}</AppText>
            </Pressable>
          );
        })}
      </View>
      {note ? <AppText color="#6B7F79" style={s.sub}>{note}</AppText> : null}
    </View>
  );
};

const s = StyleSheet.create({
  card: { backgroundColor: "#FFFFFF", borderRadius: 24, borderWidth: 1, borderColor: "#E6EFEA", padding: 16, gap: 14 },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  well: { width: 48, height: 48, borderRadius: 16, backgroundColor: "#E0F1EB", alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  title: { fontSize: 16, lineHeight: 24 },
  sub: { fontSize: 12.5, lineHeight: 18 },
  seg: { flexDirection: "row", backgroundColor: "#EEF4F1", borderRadius: 999, padding: 4, gap: 4 },
  item: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  itemOn: { backgroundColor: "#0F5145" },
  itemText: { fontSize: 14, lineHeight: 20 },
});
