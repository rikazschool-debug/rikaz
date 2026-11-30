import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { FileText, ImageIcon, X } from "../../lib/icons";
import { AppText, Button, Notice } from "../../components/ui";
import { SegmentTabs, SubScreen } from "../../components/teacher/TInner";
import { fetchConvFiles, signedFileUrl, type ConvFile } from "../../api/family";
import { VoicePlayer } from "./ChatMedia";
import { schoolDay } from "../../lib/chatDay";
import { t, useT } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { ChatImage, ImageViewer } from "../../components/ChatImage";

type Tab = "images" | "voice" | "files";
const kb = (n?: number | null) => (n ? t("wpx3.media.kb", { n: Math.max(1, Math.ceil(n / 1024)) }) : "");
const useStyles = () => { const th = useTheme(); return React.useMemo(() => mk_st(th), [th]); };

const Thumb: React.FC<{ f: ConvFile; onOpen: (path: string) => void }> = ({ f, onOpen }) => {
  const tr = useT(); const st = useStyles();
  return <View style={st.cell}><ChatImage path={f.storage_path} style={st.img} label={tr("wpx3.att.viewImage")} onOpen={onOpen} /></View>;
};

/** كل مرفقات المحادثة (صور، رسائل صوتية، ملفات) من الأحدث، بنفس دالة المنصة. */
export const ConvAttachments: React.FC<{ convId: string; title: string; onBack: () => void }> = ({ convId, title, onBack }) => {
  const tr = useT(); const th = useTheme(); const st = useStyles();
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
    <SubScreen title={tr("wpx3.att.title")} eyebrow={title} onBack={onBack}>
      <SegmentTabs label={tr("wpx3.att.typeLabel")} value={tab} onChange={setTab} items={[{ key: "images", label: tr("wpx3.att.images") }, { key: "voice", label: tr("wpx3.att.voice") }, { key: "files", label: tr("wpx3.att.files") }]} />
      {error ? <Notice tone="error">{tr("wpx3.att.error")}</Notice> : null}
      {!rows && !error ? <ActivityIndicator color={th.x.link} /> : null}
      {rows && !rows.length ? <AppText color={th.c.mutedForeground} style={st.empty}>{tr("wpx3.att.empty")}</AppText> : null}
      {rows?.length && tab === "images" ? <View style={st.grid}>{rows.map((f) => <Thumb key={f.id} f={f} onOpen={setView} />)}</View> : null}
      {rows?.length && tab === "voice" ? rows.map((f) => (
        <View key={f.id} style={st.row}>
          <View style={st.flex}><VoicePlayer path={f.storage_path} seconds={f.duration} tint={th.x.link} /></View>
          <View><AppText weight="bold" color={th.x.title} style={st.small}>{f.sender_name ?? ""}</AppText><AppText color={th.x.subtitle} style={st.small}>{schoolDay(f.created_at)}</AppText></View>
        </View>
      )) : null}
      {rows?.length && tab === "files" ? rows.map((f) => (
        <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={tr("wpx3.att.openFile", { name: f.name })} style={st.row}
          onPress={async () => { const u = f.storage_path ? await signedFileUrl(f.storage_path, f.name) : null; if (u) void Linking.openURL(u); }}>
          <View style={st.fileIcon}><FileText size={20} color={th.s.danger} /></View>
          <View style={st.flex}>
            <AppText weight="extrabold" color={th.x.title} numberOfLines={1} style={{ fontSize: 14 }}>{f.name}</AppText>
            <AppText color={th.x.subtitle} style={st.small}>{`${f.sender_name ?? ""} · ${schoolDay(f.created_at)}${f.size_bytes ? ` · ${kb(f.size_bytes)}` : ""}`}</AppText>
          </View>
        </Pressable>
      )) : null}
      {more && rows?.length ? <Button title={tr("wpx3.att.older")} variant="ghost" loading={busy} onPress={() => void older()} /> : null}
      <ImageViewer path={view} onClose={() => setView(null)} />
    </SubScreen>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  empty: { textAlign: "center", paddingVertical: 24 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  cell: { width: "32%", aspectRatio: 1 },
  img: { width: "100%", height: "100%", borderRadius: 12 },
  ph: { backgroundColor: th.c.muted, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: th.s.surface, borderRadius: 18, padding: 10, minHeight: 56 },
  fileIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: th.s.dangerWash, alignItems: "center", justifyContent: "center" },
  small: { fontSize: 12, lineHeight: 18 },
  viewer: { flex: 1, backgroundColor: "rgba(0,0,0,0.94)" },
  viewerIn: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  full: { width: "100%", height: 500 },
  close: { position: "absolute", top: 44, right: 16, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.18)" },
});
