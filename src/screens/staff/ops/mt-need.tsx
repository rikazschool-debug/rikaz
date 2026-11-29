// Ops (ws/14): purchase-need panel for a maintenance request — native mirror of web NeedPanel (maintenance/need-panel.tsx).
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { mtNeedCreate, mtNeedInfo, mtPartsSuggest } from "../../../api/staff-ops";
import { T } from "../../../theme/teacher";
import { OpPanel, newKey } from "./shared";
import { NEED_STATUS } from "./mt-shared";

type Line = { description: string; qty: string };
const money = (n: number | null | undefined) => (n == null ? "—" : `${Number(n).toLocaleString("ar-SA")} ر.س`);

export function MtNeedPanel({ id }: { id: string }) {
  const q = useLoad(() => mtNeedInfo(id), [id]);
  const [mode, setMode] = useState<null | "suggest" | "create">(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const d = q.data;
  if (q.loading) return <OpPanel title="احتياج الشراء"><AppText variant="micro" color={T.text2}>جارٍ التحميل…</AppText></OpPanel>;
  if (!d || (!d.need && !d.can_create && !d.can_suggest && !d.parts.length)) return null;
  const start = (m: "suggest" | "create") => { setLines(d.parts.length ? d.parts.map((p) => ({ description: p.description, qty: String(p.qty) })) : [{ description: "", qty: "1" }]); setMode(m); };
  const submit = () =>
    run(async () => {
      const clean = lines.filter((l) => l.description.trim()).map((l) => ({ description: l.description.trim(), qty: l.qty }));
      if (!clean.length) throw new Error("أضف بندًا واحدًا على الأقل");
      if (mode === "suggest") await mtPartsSuggest(id, clean);
      else await mtNeedCreate(id, clean, key);
    }, mode === "suggest" ? "أُرسلت البنود المقترحة لمدير المدرسة" : "أُنشئ احتياج الشراء؛ اعتمده من شاشة المشتريات", () => { setMode(null); q.reload(); });
  return (
    <OpPanel title="احتياج الشراء">
      {node}
      {d.need ? (
        <View style={{ backgroundColor: T.well, borderRadius: 12, padding: 12, gap: 4 }}>
          <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>{d.need.ref} — {NEED_STATUS[d.need.status] ?? d.need.status}</AppText>
          {d.need.estimate !== null ? <AppText variant="micro" color={T.text2}>التقدير: {money(d.need.estimate)} · المصروف المعتمد: {money(d.need.spent)}</AppText> : null}
        </View>
      ) : (
        <AppText color={T.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>لا يوجد احتياج شراء مرتبط. الصيانة لا تتعامل مع المال؛ الشراء يتم عبر المشتريات بعد اعتماد المدير.</AppText>
      )}
      {d.parts.length > 0 && !mode ? (
        <View style={{ gap: 2 }}>
          <AppText weight="semibold" color={T.ink} style={{ fontSize: 12.5 }}>البنود المقترحة من فريق الصيانة</AppText>
          {d.parts.map((p, i) => <AppText key={i} color={T.text2} style={{ fontSize: 12.5 }}>• {p.description} × {p.qty}</AppText>)}
        </View>
      ) : null}
      {mode ? (
        <View style={{ gap: 8 }}>
          {lines.map((l, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 6, alignItems: "flex-end" }}>
              <View style={{ flex: 1 }}><TextField label={`البند ${i + 1}`} placeholder="الصنف أو القطعة" value={l.description} onChangeText={(v) => setLines(lines.map((x, j) => (j === i ? { ...x, description: v } : x)))} /></View>
              <View style={{ width: 72 }}><TextField label="الكمية" value={l.qty} onChangeText={(v) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: v } : x)))} keyboardType="decimal-pad" /></View>
              <Button title="حذف" variant="ghost" onPress={() => setLines(lines.filter((_, j) => j !== i))} />
            </View>
          ))}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button title="بند" variant="secondary" onPress={() => setLines([...lines, { description: "", qty: "1" }])} />
            <Button title={mode === "suggest" ? "إرسال للمدير" : "إنشاء احتياج الشراء"} disabled={busy} onPress={() => void submit()} />
            <Button title="إلغاء" variant="ghost" onPress={() => setMode(null)} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {d.can_suggest && !d.need ? <Button title="اقتراح بنود شراء" variant="secondary" onPress={() => start("suggest")} /> : null}
          {d.can_create ? <Button title="تحويل إلى احتياج شراء" onPress={() => start("create")} /> : null}
        </View>
      )}
    </OpPanel>
  );
}
