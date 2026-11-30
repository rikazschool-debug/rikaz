import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Globe } from "../lib/icons";
import { AppText } from "../components/ui";
import { useTheme, useThemedStyles, type Theme } from "../theme/ThemeProvider";
import { dk } from "../theme/dk";
import { tintPair } from "../theme/palettes";
import { LANGS, setLanguage, useLang, useT, type Lang } from "./index";

/** مبدّل اللغة في «حسابي»: بطاقة بزرّين (العربية / English). تغيير الاتجاه يعيد تحميل التطبيق. أسماء اللغات تبقى بلغتها دائمًا. */
export const LanguageRow: React.FC = () => {
  const th = useTheme(); const s = useThemedStyles(mk_s); const wp = tintPair(th.isDark, "#E0F1EB", "#0F5145");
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
        <View style={[s.well, { backgroundColor: wp.bg }]}><Globe size={22} color={wp.fg} /></View>
        <View style={s.flex}>
          <AppText weight="extrabold" color={th.x.title} style={s.title}>{t("lang.title")}</AppText>
          <AppText color={th.x.subtitle} style={s.sub}>{t("lang.sub")}</AppText>
        </View>
      </View>
      <View style={s.seg} accessibilityRole="radiogroup">
        {LANGS.map((l) => {
          const on = l === lang;
          return (
            <Pressable key={l} onPress={() => void pick(l)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[s.item, on && s.itemOn]}>
              <AppText weight="extrabold" color={on ? th.x.fillText : dk(th, "#4F6B63", "fg")} style={s.itemText}>{t(l === "ar" ? "lang.ar" : "lang.en")}</AppText>
            </Pressable>
          );
        })}
      </View>
      {note ? <AppText color={th.x.subtitle} style={s.sub}>{note}</AppText> : null}
    </View>
  );
};

const mk_s = (th: Theme) => StyleSheet.create({
  card: { backgroundColor: th.s.surface, borderRadius: 24, borderWidth: 1, borderColor: th.x.hairlineSoft, padding: 16, gap: 14 },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  well: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  title: { fontSize: 16, lineHeight: 24 },
  sub: { fontSize: 12.5, lineHeight: 18 },
  seg: { flexDirection: "row", backgroundColor: dk(th, "#EEF4F1", "bg"), borderRadius: 999, padding: 4, gap: 4 },
  item: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  itemOn: { backgroundColor: th.x.bubbleMine },
  itemText: { fontSize: 14, lineHeight: 20 },
});
