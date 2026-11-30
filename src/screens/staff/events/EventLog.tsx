/** سجل التغييرات (LogList بالويب). */
import React from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { ATT, LOG, fmtDT } from "../../../lib/staffCaps.events";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";
import { dk } from "../../../theme/dk";

export const LogList: React.FC<{ log: { action: string; at: string; by: string | null; details: Record<string, unknown>; internal?: boolean }[] }> = ({ log }) => {
  const tr = useT();
  const th = useTheme();
  const line = (txt: string, k: number) => <AppText key={k} color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{txt}</AppText>;
  if (!log.length) return <DataState empty emptyTitle={tr("evl.none")} />;
  return (
    <View style={{ gap: 6 }}>
      {log.map((l, i) => {
        const d = l.details;
        const extra: string[] = [];
        if (l.internal) extra.push(tr("evl.internal"));
        if (typeof d["reason"] === "string") extra.push(tr("evl.reason", { v: String(d["reason"]) }));
        if (typeof d["text"] === "string") extra.push(String(d["text"]));
        if (typeof d["message"] === "string") extra.push(tr("evl.message", { v: String(d["message"]) }));
        if (l.action === "notify") extra.push(d["status"] === "sent" ? tr("evl.sent") : tr("evl.noChannel"));
        if (l.action === "attend") extra.push(`${ATT[String(d["from"] ?? "")] ?? "—"} ← ${ATT[String(d["to"] ?? "")] ?? tr("evl.cleared")}`);
        if (typeof d["user"] === "string") extra.push(String(d["user"]));
        if (typeof d["student"] === "string") extra.push(tr("evl.studentDecision", { student: String(d["student"]), decision: d["decision"] === "approved" ? tr("evl.approved") : tr("evl.declined") }));
        return (
          <View key={i} style={{ backgroundColor: dk(th, "#F4F9F7", "bg"), borderRadius: 12, padding: 8 }}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("evl.row", { action: LOG[l.action] ?? l.action, by: l.by ?? tr("evl.system") })}</AppText>
            {line(fmtDT(l.at), -1)}
            {extra.map(line)}
          </View>
        );
      })}
    </View>
  );
};
