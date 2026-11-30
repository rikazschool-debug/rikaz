import React, { useEffect, useRef, useState } from "react";
import { Alert, Image, Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from "expo-audio";
import { FileText, ImageIcon, Mic, Paperclip, Pause, Play, Send, Trash2, Upload, X } from "../../lib/icons";
import { AppText } from "../../components/ui";
import { signedFileUrl, type ChatFile, type ChatLimits } from "../../api/family";
import { clipSeconds, fileKind, fmtSec } from "../../lib/chatFiles";
import { SPACING } from "../../theme/tokens";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";
import { t, useT } from "../../i18n";
import { ChatImage, ImageViewer } from "../../components/ChatImage";

export type PickedFile = { key: string; uri: string; name: string; mime: string; size: number };
const kb = (n?: number | null) => (n ? t("wpx3.media.kb", { n: Math.max(1, Math.ceil(n / 1024)) }) : "");
/** أنماط تتبع الثيم (تُبنى مرة لكل لوحة). */
const useStyles = () => { const th = useTheme(); return React.useMemo(() => mk_styles(th), [th]); };

/* ---------- عرض المرفقات في الرسالة ---------- */
const ImageThumb: React.FC<{ f: ChatFile; onOpen: (path: string) => void }> = ({ f, onOpen }) => {
  const tr = useT(); const styles = useStyles();
  return <ChatImage path={f.storage_path} style={styles.img} label={tr("wpx3.media.imageLabel", { name: f.name })} onOpen={onOpen} />;
};


/** موجة صوتية ثابتة (زخرفية، مشتقة من معرّف الملف) تتلوّن مع التقدم */
const BARS = 28;
const hashBars = (seed: string) => { let h = 2166136261; const out: number[] = []; for (let i = 0; i < BARS; i++) { h = Math.imul(h ^ (seed.charCodeAt(i % Math.max(1, seed.length)) || 7) ^ i, 16777619); out.push(0.25 + ((h >>> 0) % 1000) / 1000 * 0.75); } return out; };
const Wave: React.FC<{ seed: string; progress: number; tint: string }> = ({ seed, progress, tint }) => {
  const styles = useStyles();
  const bars = React.useMemo(() => hashBars(seed), [seed]);
  return (
    <View style={styles.wave}>
      {bars.map((h, i) => <View key={i} style={[styles.wbar, { height: 4 + h * 20, backgroundColor: tint, opacity: i / BARS <= progress ? 1 : 0.35 }]} />)}
    </View>
  );
};

/** مشغل الرسالة الصوتية: الرابط يُجلب عند التشغيل فقط، ولا تشغيل تلقائي. */
export const VoicePlayer: React.FC<{ path?: string | null; uri?: string; seconds?: number | null; tint: string }> = ({ path, uri, seconds, tint }) => {
  const tr = useT(); const styles = useStyles();
  const [src, setSrc] = useState<string | null>(uri ?? null);
  const player = useAudioPlayer(src ? { uri: src } : null);
  const st = useAudioPlayerStatus(player);
  const want = useRef(false);
  useEffect(() => { if (want.current && st.isLoaded) { want.current = false; player.play(); } }, [st.isLoaded, player]);
  async function toggle() {
    if (st.playing) { player.pause(); return; }
    if (!src && path) { want.current = true; setSrc(await signedFileUrl(path)); return; }
    if (st.didJustFinish || (st.duration && st.currentTime >= st.duration)) player.seekTo(0);
    player.play();
  }
  return (
    <Pressable onPress={() => void toggle()} accessibilityRole="button" accessibilityLabel={st.playing ? tr("wpx3.media.voiceStop") : tr("wpx3.media.voicePlay")} style={styles.voice}>
      {st.playing ? <Pause size={18} color={tint} /> : <Play size={18} color={tint} />}
      <Wave seed={path ?? uri ?? "v"} progress={st.duration ? Math.min(1, st.currentTime / st.duration) : 0} tint={tint} />
      <AppText variant="micro" color={tint}>{fmtSec(st.playing || st.currentTime ? st.currentTime : seconds ?? st.duration ?? 0)}</AppText>
    </Pressable>
  );
};

export const MessageFiles: React.FC<{ files: ChatFile[]; mine: boolean }> = ({ files, mine }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
  const tint = mine ? th.x.bubbleMineText : th.x.link;
  const [viewing, setViewing] = useState<string | null>(null);
  return (
    <View style={styles.files}>
      <ImageViewer path={viewing} onClose={() => setViewing(null)} />
      {files.map((f) => {
        const k = fileKind(f);
        if (k === "voice") return <VoicePlayer key={f.id} path={f.storage_path} seconds={f.duration} tint={tint} />;
        if (k === "image") return <ImageThumb key={f.id} f={f} onOpen={setViewing} />;
        return (
          <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={tr("wpx3.media.openFile", { name: f.name })} style={[styles.fileCard, { backgroundColor: mine ? dk(th, "#FFFFFF", "bg") : th.s.well }]}
            onPress={async () => { const u = f.storage_path ? await signedFileUrl(f.storage_path, f.name) : null; if (u) void Linking.openURL(u); }}>
            <View style={[styles.fileIcon, { backgroundColor: mine ? dk(th, "#FCE4E6", "bg") : th.s.dangerWash }]}><FileText size={20} color={mine ? dk(th, "#D6453D", "fg") : th.s.danger} /></View>
            <View style={styles.flex}>
              <AppText weight="extrabold" color={mine ? dk(th, "#0F2A25", "fg") : th.x.title} numberOfLines={1} style={{ fontSize: 15, lineHeight: 22 }}>{f.name}</AppText>
              <AppText color={mine ? dk(th, "#6B7F79", "fg") : th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{kb(f.size_bytes)}</AppText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

/* ---------- إرفاق قبل الإرسال ---------- */
let seq = 0;
const nextKey = () => `f${++seq}`;
export async function pickDocuments(): Promise<PickedFile[]> {
  const r = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
  if (r.canceled) return [];
  return r.assets.map((a) => ({ key: nextKey(), uri: a.uri, name: a.name, mime: a.mimeType || "application/octet-stream", size: a.size ?? 0 }));
}
export async function pickImages(camera: boolean): Promise<PickedFile[] | "denied"> {
  const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return "denied";
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.6, allowsMultipleSelection: !camera };
  const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (r.canceled) return [];
  return r.assets.map((a, i) => ({ key: nextKey(), uri: a.uri, name: t("wpx3.media.imgFile", { ts: Date.now(), i }), mime: a.mimeType || "image/jpeg", size: a.fileSize ?? 0 }));
}

/** اسم قصير للعرض: «صورة» للصور بدل اسم الملف الطويل */
const shortName = (p: PickedFile, imgIndex: number, imgCount: number) => (p.mime.startsWith("image/") ? (imgCount > 1 ? t("wpx3.media.imgN", { n: imgIndex }) : t("wpx3.media.img")) : p.name);
export const PendingList: React.FC<{ items: PickedFile[]; onRemove: (k: string) => void }> = ({ items, onRemove }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
  const imgs = items.filter((x) => x.mime.startsWith("image/"));
  return (
  <View style={styles.pending}>
    {items.map((p) => {
      const label = shortName(p, imgs.indexOf(p) + 1, imgs.length);
      return (
      <View key={p.key} style={styles.pend}>
        {p.mime.startsWith("image/") ? <Image source={{ uri: p.uri }} style={styles.pendImg} /> : <FileText size={16} color={th.x.link} />}
        <AppText variant="micro" numberOfLines={1} style={styles.flex}>{label}</AppText>
        <Pressable onPress={() => onRemove(p.key)} accessibilityRole="button" accessibilityLabel={tr("wpx3.media.remove", { label })} hitSlop={8}><X size={16} color={th.c.mutedForeground} /></Pressable>
      </View>
      );
    })}
  </View>
  );
};

export const AttachBar: React.FC<{ disabled?: boolean; box?: boolean; onPick: (files: PickedFile[]) => void; onError: (m: string) => void }> = ({ disabled, box, onPick, onError }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
  const run = async (fn: () => Promise<PickedFile[] | "denied">) => {
    try { const r = await fn(); if (r === "denied") onError(tr("wpx3.media.denied")); else if (r.length) onPick(r); } catch { onError(tr("wpx3.media.openFail")); }
  };
  const pick = () => {
    if (Platform.OS === "web") return void run(pickDocuments);
    Alert.alert(tr("wpx3.media.attach"), tr("wpx3.media.chooseType"), [
      { text: tr("wpx3.media.file"), onPress: () => void run(pickDocuments) },
      { text: tr("wpx3.media.gallery"), onPress: () => void run(() => pickImages(false)) },
      { text: tr("wpx3.media.camera"), onPress: () => void run(() => pickImages(true)) },
      { text: tr("wpx3.media.cancel"), style: "cancel" },
    ]);
  };
  if (box) return (
    <Pressable onPress={pick} disabled={disabled} accessibilityRole="button" accessibilityLabel={tr("wpx3.media.attachBox")} style={({ pressed }) => [styles.attachBox, (disabled || pressed) && { opacity: 0.6 }]}>
      <Upload size={22} color={th.x.link} />
      <AppText weight="bold" color={th.x.link} style={{ fontSize: 14, lineHeight: 22 }}>{tr("wpx3.media.attachBox")}</AppText>
    </Pressable>
  );
  return (
    <View style={styles.bar}>
      <IconBtn icon={Paperclip} label={tr("wpx3.media.attachFile")} disabled={disabled} onPress={pick} />
    </View>
  );
};

const IconBtn: React.FC<{ icon: typeof Mic; label: string; onPress: () => void; disabled?: boolean; tone?: string }> = ({ icon: Icon, label, onPress, disabled, tone }) => {
  const th = useTheme(); const styles = useStyles();
  return (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => [styles.iconBtn, (disabled || pressed) && { opacity: 0.5 }]}>
    <Icon size={20} color={tone ?? th.x.link} />
  </Pressable>
  );
};

/* ---------- التسجيل الصوتي (حدود المدة والحجم من إعدادات المدرسة) ---------- */
export type VoiceClip = { uri: string; mime: string; size: number; seconds: number };
const REC_OPTS = { ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true };
export const VoiceRecorder: React.FC<{ limits: ChatLimits; disabled?: boolean; onSend: (c: VoiceClip) => Promise<void>; onError: (m: string) => void; onActive?: (active: boolean) => void }> = ({ limits, disabled, onSend, onError, onActive }) => {
  const tr = useT(); const th = useTheme(); const styles = useStyles();
  const rec = useAudioRecorder(REC_OPTS);
  const st = useAudioRecorderState(rec, 100);
  const [busy, setBusy] = useState(false);
  const [levels, setLevels] = useState<number[]>([]);
  const secs = Math.floor((st.durationMillis ?? 0) / 1000);
  const active = st.isRecording || busy;
  useEffect(() => { onActive?.(active); }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!st.isRecording) return;
    const db = typeof st.metering === "number" ? st.metering : -60;
    const lv = Math.max(0.08, Math.min(1, (db + 55) / 55));
    setLevels((x) => [...x.slice(-(BARS - 1)), lv]);
  }, [st.durationMillis]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (st.isRecording && secs >= limits.voice_max_sec) void finish(true); }, [secs, st.isRecording]); // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    const p = await requestRecordingPermissionsAsync();
    if (!p.granted) { onError(tr("wpx3.media.micDenied")); return; }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    setLevels([]);
    await rec.prepareToRecordAsync();
    rec.record();
  }
  /** send=true: إيقاف وإرسال مباشرة (مثل واتساب)، false: إلغاء وحذف */
  async function finish(send: boolean) {
    if (busy) return;
    const seconds = clipSeconds(secs, limits.voice_max_sec);
    setBusy(true);
    try {
      await rec.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (!send) return;
      const uri = rec.uri;
      if (!uri) { onError(tr("wpx3.media.saveFail")); return; }
      const size = (await (await fetch(uri)).blob()).size;
      if (size > limits.voice_max_bytes) { onError(tr("wpx3.media.tooBig", { mb: (limits.voice_max_bytes / 1048576).toFixed(1) })); return; }
      await onSend({ uri, mime: uri.endsWith(".webm") ? "audio/webm" : "audio/mp4", size, seconds });
    } catch { onError(tr("wpx3.media.recFail")); } finally { setBusy(false); setLevels([]); }
  }
  if (active) {
    const shown = levels.length ? levels : [];
    return (
      <View style={styles.rec} accessibilityLiveRegion="polite">
        <Pressable disabled={busy} accessibilityRole="button" accessibilityLabel={tr("wpx3.media.recCancel")} hitSlop={6} onPress={() => void finish(false)} style={styles.recBtn}><Trash2 size={19} color={th.c.destructive} /></Pressable>
        <View style={styles.recMid}>
          <View style={styles.dot} />
          <AppText weight="bold" color={th.x.title} style={styles.recTime}>{fmtSec(secs)}</AppText>
          <View style={styles.liveWave}>
            {Array.from({ length: BARS }).map((_, i) => {
              const v = shown[shown.length - BARS + i] ?? 0.08;
              return <View key={i} style={[styles.wbar, { height: 4 + v * 22, backgroundColor: th.x.link, opacity: shown[shown.length - BARS + i] === undefined ? 0.2 : 0.9 }]} />;
            })}
          </View>
        </View>
        <Pressable disabled={busy} accessibilityRole="button" accessibilityLabel={tr("wpx3.media.recSend")} onPress={() => void finish(true)} style={[styles.recSend, busy && { opacity: 0.5 }]}>
          {busy ? <AppText weight="bold" color="#fff" style={{ fontSize: 11 }}>…</AppText> : <Send size={18} color="#FFFFFF" />}
        </Pressable>
      </View>
    );
  }
  return <IconBtn icon={Mic} label={tr("wpx3.media.recLabel", { n: limits.voice_max_sec })} disabled={disabled} onPress={() => void start().catch(() => onError(tr("wpx3.media.startFail")))} />;
};

const mk_styles = (th: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  files: { gap: SPACING.xs, marginTop: SPACING.xs },
  img: { width: 200, height: 150, borderRadius: 12 },
  ph: { backgroundColor: th.c.muted, alignItems: "center", justifyContent: "center" },
  fileCard: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 18, backgroundColor: th.s.well, paddingHorizontal: 14, paddingVertical: 10, minWidth: 220 },
  fileIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  fileText: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, borderWidth: 1, borderColor: th.c.border, backgroundColor: th.c.card, paddingHorizontal: SPACING.md, minHeight: 36, maxWidth: 240 },
  chipMine: { backgroundColor: "rgba(255,255,255,0.15)", borderColor: "rgba(255,255,255,0.35)" },
  voice: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 40, minWidth: 180 },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "rgba(127,127,127,0.3)", overflow: "hidden" },
  prog: { height: 4 },
  bar: { flexDirection: "row", gap: SPACING.xs },
  attachBox: { borderWidth: 1.5, borderStyle: "dashed", borderColor: th.s.border, borderRadius: 22, paddingVertical: 22, alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: th.s.surface },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: th.s.mint },
  pending: { gap: SPACING.xs },
  pend: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, backgroundColor: th.c.card, borderWidth: 1, borderColor: th.c.border, borderRadius: 12, padding: SPACING.sm },
  pendImg: { width: 32, height: 32, borderRadius: 6 },
  clip: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, backgroundColor: th.c.card, borderWidth: 1, borderColor: th.c.border, borderRadius: 16, paddingHorizontal: SPACING.md, minHeight: 52 },
  wave: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 28, minWidth: 110 },
  wbar: { width: 2.5, borderRadius: 2 },
  rec: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48 },
  recBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: th.s.dangerWash },
  recMid: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, height: 44, borderRadius: 22, backgroundColor: th.s.well, paddingHorizontal: 12 },
  recTime: { fontSize: 14, minWidth: 38 },
  liveWave: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 28 },
  recSend: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: th.s.primary },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: th.c.destructive },
  sendVoice: { backgroundColor: th.c.primary, borderRadius: 12, paddingHorizontal: SPACING.md, minHeight: 40, justifyContent: "center" },
});
