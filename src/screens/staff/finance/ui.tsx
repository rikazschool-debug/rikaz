import React, { useState } from "react";
import { Share, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Paperclip, Trash2 } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { SCard } from "../../../components/student/SKit";
import { StaffBtn as Button, StaffActions, useRunner } from "../../../components/staff/StaffKit";
import { pcFileUrl, removePcFile, uploadPcFile, type Row } from "../../../api/staff-finance";
import { Linking } from "react-native";

export const Fact: React.FC<{ k: string; v?: React.ReactNode }> = ({ k, v }) => (
  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
    <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>{k}</AppText>
    <AppText weight="bold" color="#0F2A25" style={{ fontSize: 12.5, lineHeight: 19, flexShrink: 1, textAlign: "left" }}>{v ?? "—"}</AppText>
  </View>
);
export const Facts: React.FC<{ items: [string, React.ReactNode][] }> = ({ items }) => (
  <SCard style={{ gap: 8 }}>{items.map(([k, v]) => <Fact key={k} k={k} v={v} />)}</SCard>
);
export const Callout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View style={{ backgroundColor: "#F1F5F9", borderRadius: 16, padding: 12 }}><AppText color="#475569" style={{ fontSize: 12.5, lineHeight: 20 }}>{children}</AppText></View>
);

/** مرفقات سجل (عهدة/طلب/مصروف): عرض بروابط موقّعة قصيرة العمر، رفع وحذف حسب صلاحية الخادم. */
export const Attachments: React.FC<{ entity: "custody" | "request" | "expense" | "refund"; id: string; files: Row[]; editable: boolean; onChange: () => void; select?: string; onSelect?: (id: string) => void; label?: string }> = ({ entity, id, files, editable, onChange, select, onSelect, label }) => {
  const { busy, run, node } = useRunner();
  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    await run(async () => { const fid = await uploadPcFile(entity, id, { uri: a.uri, name: a.name, mime: a.mimeType || "application/octet-stream", size: a.size ?? 0 }); onSelect?.(fid); }, "رُفع الملف", onChange);
  };
  const open = async (f: Row) => { const u = await pcFileUrl(f.storage_path ?? f.path, f.name); if (u) void Linking.openURL(u); };
  return (
    <View style={{ gap: 8 }}>
      {label ? <AppText weight="bold" color="#0F2A25" style={{ fontSize: 13 }}>{label}</AppText> : null}
      {files.map((f) => (
        <View key={f.id} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Paperclip size={16} color="#0F5145" />
          <AppText color="#0F5145" weight="bold" style={{ fontSize: 12.5, flex: 1 }} onPress={() => void open(f)} numberOfLines={1}>{f.name}</AppText>
          {onSelect ? <Button title={select === f.id ? "محدد" : "اختيار"} variant={select === f.id ? "primary" : "secondary"} onPress={() => onSelect(f.id)} /> : null}
          {editable ? <Trash2 size={18} color="#E11D48" onPress={() => void run(() => removePcFile(f.id), "أُزيل الملف", onChange)} /> : null}
        </View>
      ))}
      {files.length === 0 ? <AppText color="#6B7F79" style={{ fontSize: 12 }}>لا مرفقات.</AppText> : null}
      {editable ? <StaffActions><Button title={busy ? "جارٍ الرفع…" : "إرفاق ملف"} variant="secondary" disabled={busy} onPress={() => void pick()} /></StaffActions> : null}
      {node}
    </View>
  );
};

export const useToggle = (v = false): [boolean, () => void] => { const [s, set] = useState(v); return [s, () => set(!s)]; };

/** تصدير عبر مشاركة النظام (بدون حزم جديدة): جدول نصي مفصول بفواصل يُرسل لأي تطبيق. */
export const shareTable = async (title: string, headers: string[], rows: (string | number)[][]) => {
  const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const text = [title, headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  await Share.share({ title, message: text });
};
