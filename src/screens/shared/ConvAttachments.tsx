import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { FileText, ImageIcon, X } from "../../lib/icons";
import { AppText, Button, Notice } from "../../components/ui";
import { SegmentTabs, SubScreen } from "../../components/teacher/TInner";
import { fetchConvFiles, signedFileUrl, type ConvFile } from "../../api/family";
import { VoicePlayer } from "./ChatMedia";
import { schoolDay } from "../../lib/chatDay";
import { COLORS } from "../../theme/tokens";

type Tab = "images" | "voice" | "files";
const kb = (n?: number | null) => (n ? `${Math.max(1, Math.ceil(n / 1024))} ك.ب` : "");

const Thumb: React.FC<{ f: ConvFile; onOpen: (url: string) => void }> = ({ f, onOpen }) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { if (f.storage_path) void signedFileUrl(f.storage_path).then(setUrl); }, [f.storage_path]);
  return (
    <Pressable accessibilityRole="imagebutton" accessibilityLabel="عرض الصورة" onPress={() => url && onOpen(url)} style={st.cell}>
      {url ? <Image source={{ uri: url }} style={st.img} resizeMode="cover" /> : <View style={[st.img, st.ph]}><ImageIcon size={20} color={COLORS.mutedForeground} /></View>}
    </Pressable>
  );
};

/** كل مرفقات المحادثة (صور، رسائل صوتية، ملفات) من الأحدث، بنفس دالة المنصة. */
export const ConvAttachments: React.FC<{ convId: string; title: string; onBack: () => void }> = ({ convId, title, onBack }) => {
  const [tab, setTab] = useState<Tab>("images");
  const [rows, setRows] = useState<ConvFile[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setRows(null); setError(false);
    fetchConvFiles(convId, tab).then((r) => { if (alive) { setRows(r); setMore(r.length >= 30); } }).catch(() => alive && setError(true));
    return () => { alive = false; };
  }, [convId, tab]);

  const older = async () => {
    const last = rows?.[rows.length - 1];
    if (!last || busy) return;
    setBusy(true);
    try { const r = await fetchConvFiles(convId, tab, last.created_at); setRows((x) => [...(x ?? []), ...r]); setMore(r.length >= 30); } catch { setError(true); } finally { setBusy(false); }
  };

  return (
    <SubScreen title="المرفقات" eyebrow={title} onBack={onBack}>
      <SegmentTabs label="نوع المرفق" value={tab} onChange={setTab} items={[{ key: "images", label: "الصور" }, { key: "voice", label: "الصوتيات" }, { key: "files", label: "الملفات" }]} />
      {error ? <Notice tone="error">تعذّر تحميل المرفقات.</Notice> : null}
      {!rows && !error ? <ActivityIndicator color={COLORS.primary} /> : null}
      {rows && !rows.length ? <AppText color={COLORS.mutedForeground} style={st.empty}>لا توجد مرفقات في هذا القسم.</AppText> : null}
      {rows?.length && tab === "images" ? <View style={st.grid}>{rows.map((f) => <Thumb key={f.id} f={f} onOpen={setView} />)}</View> : null}
      {rows?.length && tab === "voice" ? rows.map((f) => (
        <View key={f.id} style={st.row}>
          <View style={st.flex}><VoicePlayer path={f.storage_path} seconds={f.duration} tint={COLORS.primary} /></View>
          <View><AppText weight="bold" color="#0F2A25" style={st.small}>{f.sender_name ?? ""}</AppText><AppText color="#6B7F79" style={st.small}>{schoolDay(f.created_at)}</AppText></View>
        </View>
      )) : null}
      {rows?.length && tab === "files" ? rows.map((f) => (
        <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={`فتح الملف ${f.name}`} style={st.row}
          onPress={async () => { const u = f.storage_path ? await signedFileUrl(f.storage_path, f.name) : null; if (u) void Linking.openURL(u); }}>
          <View style={st.fileIcon}><FileText size={20} color="#D6453D" /></View>
          <View style={st.flex}>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} style={{ fontSize: 14 }}>{f.name}</AppText>
            <AppText color="#6B7F79" style={st.small}>{`${f.sender_name ?? ""} · ${schoolDay(f.created_at)}${f.size_bytes ? ` · ${kb(f.size_bytes)}` : ""}`}</AppText>
          </View>
        </Pressable>
      )) : null}
      {more && rows?.length ? <Button title="عرض الأقدم" variant="ghost" loading={busy} onPress={() => void older()} /> : null}
      <Modal visible={!!view} transparent animationType="fade" onRequestClose={() => setView(null)}>
        <View style={st.viewer}>
          <ScrollView maximumZoomScale={4} minimumZoomScale={1} contentContainerStyle={st.viewerIn} centerContent>
            {view ? <Image source={{ uri: view }} style={st.full} resizeMode="contain" /> : null}
          </ScrollView>
          <Pressable accessibilityRole="button" accessibilityLabel="إغلاق" onPress={() => setView(null)} style={st.close}><X size={22} color="#fff" /></Pressable>
        </View>
      </Modal>
    </SubScreen>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  empty: { textAlign: "center", paddingVertical: 24 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  cell: { width: "32%", aspectRatio: 1 },
  img: { width: "100%", height: "100%", borderRadius: 12 },
  ph: { backgroundColor: COLORS.muted, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 18, padding: 10, minHeight: 56 },
  fileIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#FCE4E6", alignItems: "center", justifyContent: "center" },
  small: { fontSize: 12, lineHeight: 18 },
  viewer: { flex: 1, backgroundColor: "rgba(0,0,0,0.94)" },
  viewerIn: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  full: { width: "100%", height: 500 },
  close: { position: "absolute", top: 44, right: 16, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.18)" },
});
