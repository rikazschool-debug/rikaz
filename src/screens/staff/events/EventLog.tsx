/** سجل التغييرات (LogList بالويب). */
import React from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { ATT, LOG, fmtDT } from "../../../lib/staffCaps.events";
import { T } from "../../../theme/teacher";

export const LogList: React.FC<{ log: { action: string; at: string; by: string | null; details: Record<string, unknown>; internal?: boolean }[] }> = ({ log }) => {
  if (!log.length) return <DataState empty emptyTitle="لا يوجد سجل" />;
  const line = (t: string, k: number) => <AppText key={k} color={T.text2} style={{ fontSize: 12, lineHeight: 18 }}>{t}</AppText>;
  return (
    <View style={{ gap: 6 }}>
      {log.map((l, i) => {
        const d = l.details;
        const extra: string[] = [];
        if (l.internal) extra.push("(داخلي)");
        if (typeof d["reason"] === "string") extra.push(`السبب: ${d["reason"]}`);
        if (typeof d["text"] === "string") extra.push(String(d["text"]));
        if (typeof d["message"] === "string") extra.push(`رسالة للمتقدم: ${d["message"]}`);
        if (l.action === "notify") extra.push(d["status"] === "sent" ? "أُرسل داخل ركاز" : "لا توجد قناة إرسال مهيأة للمتقدم الخارجي (يتابع برابط المتابعة)");
        if (l.action === "attend") extra.push(`${ATT[String(d["from"] ?? "")] ?? "—"} ← ${ATT[String(d["to"] ?? "")] ?? "مسح"}`);
        if (typeof d["user"] === "string") extra.push(String(d["user"]));
        if (typeof d["student"] === "string") extra.push(`${d["student"]} · ${d["decision"] === "approved" ? "موافقة" : "رفض"}`);
        return (
          <View key={i} style={{ backgroundColor: "#F4F9F7", borderRadius: 12, padding: 8 }}>
            <AppText weight="bold" color={T.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${LOG[l.action] ?? l.action} · ${l.by ?? "المتقدم / النظام"}`}</AppText>
            {line(fmtDT(l.at), -1)}
            {extra.map(line)}
          </View>
        );
      })}
    </View>
  );
};
