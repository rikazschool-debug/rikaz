// Ops (ws/14): purchase-need panel for a maintenance request — native mirror of web NeedPanel (maintenance/need-panel.tsx).
import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { mtNeedCreate, mtNeedInfo, mtPartsSuggest } from "../../../api/staff-ops";
import { useTheme } from "../../../theme/ThemeProvider";
import { fmtNumber, useT } from "../../../i18n";
import { OpPanel, newKey } from "./shared";
import { NEED_STATUS } from "./mt-shared";

type Line = { description: string; qty: string };

export function MtNeedPanel({ id }: { id: string }) {
  const tr = useT();
  const th = useTheme();
  const q = useLoad(() => mtNeedInfo(id), [id]);
  const [mode, setMode] = useState<null | "suggest" | "create">(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const d = q.data;
  const money = (n: number | null | undefined) => (n == null ? "—" : `${fmtNumber(Number(n))} ${tr("mt.nd.sar")}`);
  if (q.loading) return <OpPanel title={tr("mt.nd.title")}><AppText variant="micro" color={th.s.text2}>{tr("common.loading")}</AppText></OpPanel>;
  if (!d || (!d.need && !d.can_create && !d.can_suggest && !d.parts.length)) return null;
  const start = (m: "suggest" | "create") => { setLines(d.parts.length ? d.parts.map((p) => ({ description: p.description, qty: String(p.qty) })) : [{ description: "", qty: "1" }]); setMode(m); };
  const submit = () =>
    run(async () => {
      const clean = lines.filter((l) => l.description.trim()).map((l) => ({ description: l.description.trim(), qty: l.qty }));
      if (!clean.length) throw new Error(tr("mt.nd.errLine"));
      if (mode === "suggest") await mtPartsSuggest(id, clean);
      else await mtNeedCreate(id, clean, key);
    }, mode === "suggest" ? tr("mt.nd.suggestedMsg") : tr("mt.nd.createdMsg"), () => { setMode(null); q.reload(); });
  return (
    <OpPanel title={tr("mt.nd.title")}>
      {node}
      {d.need ? (
        <View style={{ backgroundColor: th.s.well, borderRadius: 12, padding: 12, gap: 4 }}>
          <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{d.need.ref} — {NEED_STATUS[d.need.status] ?? d.need.status}</AppText>
          {d.need.estimate !== null ? <AppText variant="micro" color={th.s.text2}>{tr("mt.nd.est", { est: money(d.need.estimate), spent: money(d.need.spent) })}</AppText> : null}
        </View>
      ) : (
        <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 18 }}>{tr("mt.nd.none")}</AppText>
      )}
      {d.parts.length > 0 && !mode ? (
        <View style={{ gap: 2 }}>
          <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 12.5 }}>{tr("mt.nd.suggested")}</AppText>
          {d.parts.map((p, i) => <AppText key={i} color={th.s.text2} style={{ fontSize: 12.5 }}>• {p.description} × {p.qty}</AppText>)}
        </View>
      ) : null}
      {mode ? (
        <View style={{ gap: 8 }}>
          {lines.map((l, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 6, alignItems: "flex-end" }}>
              <View style={{ flex: 1 }}><TextField label={tr("mt.nd.line", { n: i + 1 })} placeholder={tr("mt.nd.itemPh")} value={l.description} onChangeText={(v) => setLines(lines.map((x, j) => (j === i ? { ...x, description: v } : x)))} /></View>
              <View style={{ width: 72 }}><TextField label={tr("mt.nd.qty")} value={l.qty} onChangeText={(v) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: v } : x)))} keyboardType="decimal-pad" /></View>
              <Button title={tr("mt.nd.delete")} variant="ghost" onPress={() => setLines(lines.filter((_, j) => j !== i))} />
            </View>
          ))}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button title={tr("mt.nd.addLine")} variant="secondary" onPress={() => setLines([...lines, { description: "", qty: "1" }])} />
            <Button title={mode === "suggest" ? tr("mt.nd.sendMgr") : tr("mt.nd.create")} disabled={busy} onPress={() => void submit()} />
            <Button title={tr("common.cancel")} variant="ghost" onPress={() => setMode(null)} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {d.can_suggest && !d.need ? <Button title={tr("mt.nd.suggest")} variant="secondary" onPress={() => start("suggest")} /> : null}
          {d.can_create ? <Button title={tr("mt.nd.convert")} onPress={() => start("create")} /> : null}
        </View>
      )}
    </OpPanel>
  );
}
