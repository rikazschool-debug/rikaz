import { ChevronNext, ChevronPrev } from "../../i18n/rtl";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Modal, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import {
  AudioProfileType, AudioScenarioType, ChannelProfileType, ClientRoleType, createAgoraRtcEngine, RenderModeType, RtcSurfaceView, VideoMirrorModeType, VideoSourceType,
  type IRtcEngine,
} from "react-native-agora";
import { ChevronRight, Hand, LogOut, Maximize2, Mic, MicOff, MoreVertical, Users, Volume2, X } from "../../lib/icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Notice } from "../../components/ui";
import { Button, DataState, Panel, Pill, SubScreen, TC as COLORS } from "../../components/teacher/TInner";
import { fetchLiveToken, fetchRoster, liveBeat, liveEnd, liveHost, liveLeave, liveSelf, liveStart, type LivePerson, type LiveRoster } from "../../api/meeting";
import { errorText } from "../../hooks/useLoad";
import { SPACING } from "../../theme/tokens";
import { t as tr } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

/** المشاركة عبر الشاشة تبث بمعرّف المستخدم + 100000 (انظر منصة الويب). */
const SCREEN_OFFSET = 100000;
/** تعزيز صوت الشاشة المشتركة عند الاستقبال: 100 = المستوى الأصلي و400 الحد الأقصى. 200 يرفعه بوضوح دون تشويه. */
const SHARE_VOLUME_BOOST = 200;
type Phase = "pre" | "joining" | "in" | "left";

const CONN_LABEL_f = (): Record<string, string> => ({ connected: tr("wp10.MeetingRoom.1"), connecting: tr("wp10.MeetingRoom.2"), reconnecting: tr("wp10.MeetingRoom.3"), failed: tr("wp10.MeetingRoom.4"), disconnected: tr("wp10.MeetingRoom.5") });

/* ---------- عرض الاجتماع المباشر (نموذج 24) ---------- */
const PERSON_TONES_f = (th: Theme) => ([[dk(th, "#E0E8FB", "bg"), dk(th, "#2F55C8", "fg")], [dk(th, "#E0F1EB", "bg"), th.s.primary], [dk(th, "#FBEBD3", "bg"), dk(th, "#C2570C", "fg")], [dk(th, "#EAE4FB", "bg"), dk(th, "#6D3FD1", "fg")], [dk(th, "#DDF1EF", "bg"), dk(th, "#0F8B7A", "fg")], [dk(th, "#FBDCE6", "bg"), dk(th, "#C2285C", "fg")]] as const);
const WAVE = [18, 30, 42, 54, 40, 28, 44, 62, 44, 30, 20, 35, 52, 35, 20];

export const MeetingLiveView: React.FC<{
  title: string; roster: LiveRoster; speaking: Set<number>; micOn: boolean; elapsed: string;
  onBack: () => void; onMenu: () => void; onToggleMic: () => void; onHand: () => void; onExit: () => void;
  onMuteAll?: () => void; onPerson?: (p: LivePerson) => void; peopleShown: boolean; onTogglePeople: () => void;
  conn?: string; msg?: string | null; micReq?: boolean; screenShare?: React.ReactNode;
}> = ({ title, roster, speaking, micOn, elapsed, onBack, onMenu, onToggleMic, onHand, onExit, onMuteAll, onPerson, peopleShown, onTogglePeople, conn, msg, micReq, screenShare }) => {
  const th = useTheme(); const lv = use_lv(th);
  const insets = useSafeAreaInsets();
  const host = roster.me.role === "host";
  const people = roster.people.filter((p) => p.present);
  const hands = people.filter((p) => p.hand_at).length;
  const speaker = people.find((p) => p.uid != null && speaking.has(p.uid)) ?? null;
  return (
    <View style={lv.flex}>
      <View style={[lv.wrap, { paddingTop: insets.top + 8 }]}>
        <View style={lv.head}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr("wp10.MeetingRoom.6")} hitSlop={10} style={lv.headBtn}><ChevronPrev size={22} color={th.x.title} /></Pressable>
          <View style={lv.flex}>
            <AppText weight="extrabold" color={th.x.title} numberOfLines={1} accessibilityRole="header" style={{ fontSize: 19, lineHeight: 26 }}>{title}</AppText>
            <AppText color={th.x.subtitle} numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{tr("wp10.MeetingRoom.7", { p0: elapsed, p1: people.length })}</AppText>
          </View>
          <Pressable onPress={onMenu} accessibilityRole="button" accessibilityLabel={tr("wp10.MeetingRoom.8")} hitSlop={10} style={lv.headBtn}><MoreVertical size={20} color={th.x.title} /></Pressable>
        </View>
      </View>
      <ScrollView style={lv.flex} contentContainerStyle={lv.content}>
        {conn && conn !== "connected" ? <Notice tone="warning">{CONN_LABEL_f()[conn] ?? conn}</Notice> : null}
        {micReq ? <Notice tone="info">{tr("wp10.MeetingRoom.9")}</Notice> : null}
        {msg ? <Notice tone="warning">{msg}</Notice> : null}
        <View style={lv.hero}>
          <View style={lv.heroRow}>
            <View style={lv.liveBadge}><Mic size={12} color={dk(th, "#D6453D", "fg")} /><AppText weight="bold" color={dk(th, "#D6453D", "fg")} style={{ fontSize: 11.5, lineHeight: 17 }}>{tr("wp10.MeetingRoom.10")}</AppText></View>
            <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("wp10.MeetingRoom.11", { p0: people.length })}</AppText>
          </View>
          <View style={lv.wave}>
            {WAVE.map((h, i) => <View key={i} style={[lv.bar, { height: h }]} />)}
          </View>
          <AppText weight="extrabold" color={th.x.title} align="center" style={{ fontSize: 15, lineHeight: 22 }}>{speaker ? tr("wp10.MeetingRoom.12", { p0: speaker.full_name }) : tr("wp10.MeetingRoom.13")}</AppText>
        </View>
        {screenShare}
        <View style={lv.secRow}>
          <View style={lv.secStart}><View style={lv.secBar} /><AppText weight="extrabold" color={th.x.title} accessibilityRole="header" style={{ fontSize: 18, lineHeight: 25 }}>{tr("wp10.MeetingRoom.14")}</AppText></View>
          {hands > 0 ? <View style={lv.handsRow}><Hand size={14} color={th.x.subtitle} /><AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp10.MeetingRoom.15", { p0: hands })}</AppText></View> : null}
        </View>
        {peopleShown ? (
          <View style={lv.grid}>
            {people.map((p, i) => {
              const tone = PERSON_TONES_f(th)[i % PERSON_TONES_f(th).length]!;
              const talking = p.uid != null && speaking.has(p.uid);
              const muted = p.host_muted;
              return (
                <Pressable key={p.user_id} onPress={() => onPerson?.(p)} accessibilityRole="button" accessibilityLabel={p.full_name} style={({ pressed }) => [lv.card, pressed && { backgroundColor: dk(th, "#F4FAF7", "bg") }]}>
                  <View style={[lv.avWrap, talking && lv.avRing]}>
                    <View style={[lv.av, { backgroundColor: tone[0] }]}><AppText weight="extrabold" color={tone[1]} style={{ fontSize: 24, lineHeight: 32 }}>{(p.full_name.trim() || tr("wp10.MeetingRoom.16")).charAt(0)}</AppText></View>
                    <View style={[lv.micBadge, muted ? lv.micOffBg : lv.micOnBg]}>{muted ? <MicOff size={12} color={dk(th, "#D6453D", "fg")} /> : <Mic size={12} color={th.isDark ? th.x.link : th.s.primary} />}</View>
                  </View>
                  <AppText weight="extrabold" color={th.x.title} numberOfLines={1} align="center" style={{ fontSize: 14.5, lineHeight: 21 }}>{p.full_name}</AppText>
                  {talking ? <AppText weight="bold" color={dk(th, "#12A594", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp10.MeetingRoom.17")}</AppText>
                    : p.is_host ? <View style={lv.hostPill}><AppText weight="bold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 11, lineHeight: 16 }}>{tr("wp10.MeetingRoom.18")}</AppText></View>
                    : muted ? <AppText color={dk(th, "#8A9C96", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp10.MeetingRoom.19")}</AppText>
                    : <AppText color={dk(th, "#8A9C96", "fg")} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp10.MeetingRoom.20")}</AppText>}
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
      <View style={[lv.dockWrap, { paddingBottom: insets.bottom + 10 }]}>
        <View style={lv.dock}>
          <DockBtn label={host ? tr("wp10.MeetingRoom.21") : tr("wp10.MeetingRoom.22")} danger icon={<LogOut size={20} color={dk(th, "#D6453D", "fg")} />} onPress={onExit} />
          <DockBtn label={tr("wp10.MeetingRoom.14")} icon={<Users size={20} color={th.isDark ? th.x.link : th.s.primary} />} onPress={onTogglePeople} />
          <DockBtn label={roster.people.find((p) => p.user_id === roster.me.user_id)?.hand_at ? tr("wp10.MeetingRoom.23") : tr("wp10.MeetingRoom.24")} icon={<Hand size={20} color={th.isDark ? th.x.link : th.s.primary} />} onPress={onHand} />
          {host ? <DockBtn label={tr("wp10.MeetingRoom.25")} icon={<Volume2 size={20} color={th.isDark ? th.x.link : th.s.primary} />} onPress={onMuteAll} /> : null}
          <DockBtn big active={micOn} label={micOn ? tr("wp10.MeetingRoom.26") : tr("wp10.MeetingRoom.27")} icon={micOn ? <Mic size={22} color={th.s.onPrimary} /> : <MicOff size={22} color={th.isDark ? th.x.link : th.s.primary} />} onPress={onToggleMic} />
        </View>
      </View>
    </View>
  );
};

const DockBtn: React.FC<{ label: string; icon: React.ReactNode; onPress?: () => void; danger?: boolean; big?: boolean; active?: boolean }> = ({ label, icon, onPress, danger, big, active }) => {
  const th = useTheme(); const lv = use_lv(th);
  return (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={lv.dockBtn}>
    <View style={[lv.dockCircle, big && lv.dockBig, danger && lv.dockDanger, big && !active && lv.dockIdle]}>{icon}</View>
    <AppText color={danger ? dk(th, "#D6453D", "fg") : dk(th, "#5B6E68", "fg")} style={{ fontSize: 11, lineHeight: 16 }}>{label}</AppText>
  </Pressable>
);
};

const mk_lv = (th: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  wrap: { paddingHorizontal: 16, paddingBottom: 6, width: "100%", maxWidth: 600, alignSelf: "center" },
  head: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 36, backgroundColor: th.s.surface, shadowColor: th.isDark ? th.s.primary : "#0F5145", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  headBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: dk(th, "#E8F3EE", "bg"), alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 20, gap: 14, width: "100%", maxWidth: 600, alignSelf: "center" },
  hero: { backgroundColor: dk(th, "#E9F4EF", "bg"), borderRadius: 28, padding: 22, borderWidth: 1, borderColor: dk(th, "#D5E8E0", "line"), gap: 16 },
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  liveBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: dk(th, "#FDE8E8", "bg"), borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  wave: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 66 },
  bar: { width: 7, borderRadius: 4, backgroundColor: dk(th, "#12A594", "bg") },
  secRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 },
  secStart: { flexDirection: "row", alignItems: "center", gap: 8 },
  secBar: { width: 4, height: 20, borderRadius: 2, backgroundColor: th.s.primary },
  handsRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: { flexBasis: "47%", flexGrow: 1, backgroundColor: th.s.surface, borderRadius: 22, paddingVertical: 18, paddingHorizontal: 12, alignItems: "center", gap: 5, shadowColor: th.isDark ? th.s.primary : "#0F5145", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  avWrap: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  avRing: { borderWidth: 2.5, borderColor: dk(th, "#12A594", "line") },
  av: { width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center" },
  micBadge: { position: "absolute", bottom: 0, start: 0, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  micOnBg: { backgroundColor: dk(th, "#D9EDE4", "bg") },
  micOffBg: { backgroundColor: th.s.surface, borderWidth: 1, borderColor: dk(th, "#F1D8D8", "line") },
  hostPill: { backgroundColor: dk(th, "#D9EDE4", "bg"), borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  dockWrap: { paddingHorizontal: 16, paddingTop: 6 },
  dock: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: th.s.surface, borderRadius: 28, paddingHorizontal: 14, paddingVertical: 10, shadowColor: th.isDark ? th.s.primary : "#0F5145", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  dockBtn: { alignItems: "center", gap: 4, minWidth: 52 },
  dockCircle: { width: 46, height: 46, borderRadius: 23, backgroundColor: dk(th, "#E8F3EE", "bg"), alignItems: "center", justifyContent: "center" },
  dockBig: { width: 54, height: 54, borderRadius: 27, backgroundColor: th.s.primary },
  dockIdle: { backgroundColor: dk(th, "#E8F3EE", "bg") },
  dockDanger: { backgroundColor: dk(th, "#FDE8E8", "bg") },
});
const use_lv = (th: Theme) => React.useMemo(() => mk_lv(th), [th]);

async function ensureMic(): Promise<boolean> {
  if (Platform.OS !== "android") return true;
  const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  return r === PermissionsAndroid.RESULTS.GRANTED;
}

/** غرفة اجتماع افتراضي: صوت جماعي ومشاهدة الشاشة المشتركة. المشاركة من الهاتف غير مدعومة (من الويب فقط). */
export const MeetingRoom: React.FC<{ meetingId: string; title: string; onBack: () => void }> = ({ meetingId, title, onBack }) => {
  const th = useTheme(); const styles = use_styles(th);
  const [roster, setRoster] = useState<LiveRoster | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const [phase, setPhase] = useState<Phase>("pre");
  const [conn, setConn] = useState("connecting");
  const [micOn, setMicOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [leftReason, setLeftReason] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState<Set<number>>(new Set());
  const [screenUid, setScreenUid] = useState<number | null>(null);
  const [shareFull, setShareFull] = useState(false);
  const [peopleShown, setPeopleShown] = useState(true);
  const [elapsed, setElapsed] = useState("0:00");
  const joinedAt = useRef<number | null>(null);
  const insets = useSafeAreaInsets();
  const engine = useRef<IRtcEngine | null>(null);
  const publishing = useRef(false);
  const phaseRef = useRef<Phase>("pre");
  phaseRef.current = phase;

  const loadRoster = useCallback(async () => {
    try { setRoster(await fetchRoster(meetingId)); setLoadErr(false); }
    catch { setLoadErr(true); if (phaseRef.current === "in") void teardown(tr("wp10.MeetingRoom.28"), false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetingId]);

  const teardown = useCallback(async (reason: string | null, tellServer: boolean) => {
    const e = engine.current;
    engine.current = null;
    publishing.current = false;
    if (e) { try { e.leaveChannel(); } catch { /* already left */ } try { e.unregisterEventHandler({}); } catch { /* ignore */ } try { e.release(); } catch { /* ignore */ } }
    if (tellServer) await liveLeave(meetingId).catch(() => undefined);
    setMicOn(false); setScreenUid(null); setShareFull(false); setSpeaking(new Set()); setLeftReason(reason); setPhase("left");
  }, [meetingId]);

  // roster polling while the screen is open
  useEffect(() => {
    void loadRoster();
    const t = setInterval(() => void loadRoster(), 6000);
    return () => clearInterval(t);
  }, [loadRoster]);

  // heartbeat keeps attendance accurate and reports removal or end
  useEffect(() => {
    if (phase !== "in") return;
    const t = setInterval(async () => {
      try { const b = await liveBeat(meetingId); if (!b.ok) void teardown(b.reason === "ended" ? tr("wp10.MeetingRoom.29") : tr("wp10.MeetingRoom.28"), false); }
      catch { /* network blip: Agora reconnects by itself and the next beat retries */ }
    }, 15000);
    return () => clearInterval(t);
  }, [phase, meetingId, teardown]);

  // release the microphone and the connection if the screen closes
  useEffect(() => () => {
    const e = engine.current;
    if (e) { engine.current = null; try { e.leaveChannel(); e.release(); } catch { /* ignore */ } void liveLeave(meetingId).catch(() => undefined); }
  }, [meetingId]);

  // مدة البث منذ الانضمام
  useEffect(() => {
    if (phase !== "in") return;
    joinedAt.current ??= Date.now();
    const t = setInterval(() => {
      const sec = Math.floor((Date.now() - (joinedAt.current ?? Date.now())) / 1000);
      setElapsed(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`);
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  // server-side state: end, removal, host mute
  const me = roster?.people.find((p) => p.user_id === roster.me.user_id);
  useEffect(() => {
    if (phase !== "in" || !roster) return;
    if (roster.meeting.live_status === "ended") void teardown(tr("wp10.MeetingRoom.30"), false);
    else if (me?.banned) void teardown(tr("wp10.MeetingRoom.31"), false);
    else if (me?.host_muted && publishing.current && engine.current) {
      engine.current.updateChannelMediaOptions({ publishMicrophoneTrack: false });
      publishing.current = false; setMicOn(false); setMsg(tr("wp10.MeetingRoom.32"));
    }
  }, [roster, me, phase, teardown]);

  async function join() {
    setBusy(true); setMsg(null);
    try {
      if (!(await ensureMic())) { setMsg(tr("wp10.MeetingRoom.33")); }
      const t = await fetchLiveToken(meetingId, "join");
      const e = createAgoraRtcEngine();
      engine.current = e;
      e.initialize({ appId: t.appId, channelProfile: ChannelProfileType.ChannelProfileCommunication });
      // وضوح أعلى للصوت (48kHz) لصوت الشاشة المشتركة والميكروفون معًا.
      e.setAudioProfile(AudioProfileType.AudioProfileMusicHighQuality, AudioScenarioType.AudioScenarioDefault);
      e.registerEventHandler({
        onJoinChannelSuccess: () => setConn("connected"),
        onConnectionStateChanged: (_c, state, reason) => {
          // provider-side enforcement (removal or end) disconnects the client with "banned by server"
          if ((reason as number) === 3) { void teardown(tr("wp10.MeetingRoom.34"), false); return; }
          setConn(({ 1: "disconnected", 2: "connecting", 3: "connected", 4: "reconnecting", 5: "failed" } as Record<number, string>)[state as number] ?? "connecting");
        },
        onUserJoined: (_c, uid) => {
          if (uid >= SCREEN_OFFSET) {
            setScreenUid(uid);
            // صوت المشاركة يصل منخفضًا أحيانًا: نرفعه محليًا ونضبط العرض ليتسع دون قص.
            e.adjustUserPlaybackSignalVolume(uid, SHARE_VOLUME_BOOST);
            e.setRemoteRenderMode(uid, RenderModeType.RenderModeFit, VideoMirrorModeType.VideoMirrorModeDisabled);
          }
        },
        onUserOffline: (_c, uid) => { if (uid >= SCREEN_OFFSET) setScreenUid((s) => (s === uid ? null : s)); },
        onAudioVolumeIndication: (_c, speakers) => setSpeaking(new Set(speakers.filter((s) => (s.volume ?? 0) > 20).map((s) => (s.uid === 0 ? t.uid : s.uid ?? -1)))),
        onTokenPrivilegeWillExpire: async () => {
          try { const r = await fetchLiveToken(meetingId, "renew"); engine.current?.renewToken(r.token); }
          catch (err) { void teardown(errorText(err, tr("wp10.MeetingRoom.35")), true); }
        },
        onError: () => undefined,
      });
      e.enableAudio();
      e.enableVideo();
      e.enableLocalVideo(false);
      e.enableAudioVolumeIndication(500, 3, true);
      e.joinChannel(t.token, t.channel, t.uid, {
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        publishMicrophoneTrack: false, publishCameraTrack: false,
        autoSubscribeAudio: true, autoSubscribeVideo: true,
      });
      setPhase("in");
      void loadRoster();
    } catch (err) {
      await teardown(null, false);
      setPhase("pre");
      setMsg(errorText(err, tr("wp10.MeetingRoom.36")));
    } finally { setBusy(false); }
  }

  async function toggleMic() {
    const e = engine.current; if (!e) return;
    setMsg(null);
    if (micOn) { e.updateChannelMediaOptions({ publishMicrophoneTrack: false }); publishing.current = false; setMicOn(false); return; }
    if (me?.host_muted) return setMsg(tr("wp10.MeetingRoom.37"));
    try {
      if (!(await ensureMic())) return setMsg(tr("wp10.MeetingRoom.38"));
      // a mute lifted by the host needs a fresh token carrying the publish-audio privilege
      const r = await fetchLiveToken(meetingId, "renew");
      if (!r.publishAudio) return setMsg(tr("wp10.MeetingRoom.39"));
      e.renewToken(r.token);
      e.updateChannelMediaOptions({ publishMicrophoneTrack: true });
      publishing.current = true; setMicOn(true);
      if (me?.mic_req_at) void liveSelf(meetingId, "ack_mic").catch(() => undefined);
    } catch (err) { setMsg(errorText(err, tr("wp10.MeetingRoom.40"))); }
  }

  async function hand() {
    try { await liveSelf(meetingId, me?.hand_at ? "lower" : "hand"); void loadRoster(); }
    catch (err) { setMsg(errorText(err)); }
  }

  async function hostAct(action: "mute" | "ask_unmute" | "remove" | "allow_back", user: string) {
    setMsg(null);
    try { await liveHost(meetingId, action, user); await loadRoster(); }
    catch (err) { setMsg(errorText(err)); }
  }

  const confirm = (title: string, ok: string, run: () => void) =>
    Alert.alert(title, undefined, [{ text: tr("wp10.MeetingRoom.41"), style: "cancel" }, { text: ok, style: "destructive", onPress: run }]);

  async function endAll() {
    try { await liveEnd(meetingId); await teardown(tr("wp10.MeetingRoom.42"), false); }
    catch (err) { setMsg(errorText(err)); }
  }

  async function start() {
    setBusy(true); setMsg(null);
    try { await liveStart(meetingId); await loadRoster(); }
    catch (err) { setMsg(errorText(err, tr("wp10.MeetingRoom.43"))); }
    finally { setBusy(false); }
  }

  const exit = () => { if (phase === "in") void teardown(null, true).then(onBack); else onBack(); };
  const host = roster?.me.role === "host";
  const live = roster?.meeting.live_status === "live";
  const present = roster?.people.filter((p) => p.present).length ?? 0;
  const byUid = new Map((roster?.people ?? []).filter((p) => p.uid != null).map((p) => [p.uid as number, p]));
  void present;

  const muteAll = async () => {
    if (!roster) return;
    for (const p of roster.people.filter((x) => x.present && !x.is_host && !x.host_muted && !x.banned)) {
      await liveHost(meetingId, "mute", p.user_id).catch(() => undefined);
    }
    await loadRoster();
  };
  const personAct = (p: LivePerson) => {
    if (!host || p.is_host) return;
    const btns: { text: string; style?: "cancel" | "destructive"; onPress?: () => void }[] = [];
    if (p.banned) btns.push({ text: tr("wp10.MeetingRoom.44"), onPress: () => void hostAct("allow_back", p.user_id) });
    else {
      btns.push(p.host_muted
        ? { text: tr("wp10.MeetingRoom.45"), onPress: () => void hostAct("ask_unmute", p.user_id) }
        : { text: tr("wp10.MeetingRoom.46"), onPress: () => void hostAct("mute", p.user_id) });
      btns.push({ text: tr("wp10.MeetingRoom.47"), style: "destructive", onPress: () => confirm(tr("wp10.MeetingRoom.48", { p0: p.full_name }), tr("wp10.MeetingRoom.49"), () => void hostAct("remove", p.user_id)) });
    }
    btns.push({ text: tr("wp10.MeetingRoom.41"), style: "cancel" });
    Alert.alert(p.full_name, undefined, btns);
  };
  const menu = () => {
    const btns: { text: string; style?: "cancel" | "destructive"; onPress?: () => void }[] = [];
    if (host) btns.push({ text: tr("wp10.MeetingRoom.50"), style: "destructive", onPress: () => confirm(tr("wp10.MeetingRoom.51"), tr("wp10.MeetingRoom.21"), () => void endAll()) });
    btns.push({ text: tr("wp10.MeetingRoom.22"), onPress: exit });
    btns.push({ text: tr("wp10.MeetingRoom.41"), style: "cancel" });
    Alert.alert(tr("wp10.MeetingRoom.8"), undefined, btns);
  };
  const endPress = () => { if (host) confirm(tr("wp10.MeetingRoom.51"), tr("wp10.MeetingRoom.21"), () => void endAll()); else exit(); };

  if (roster && phase === "in") {
    return (
      <MeetingLiveView
        title={roster.meeting.title ?? title} roster={roster} speaking={speaking} micOn={micOn} elapsed={elapsed}
        onBack={exit} onMenu={menu} onToggleMic={() => void toggleMic()} onHand={() => void hand()} onExit={endPress}
        onMuteAll={host ? () => void muteAll() : undefined} onPerson={personAct}
        peopleShown={peopleShown} onTogglePeople={() => setPeopleShown((v) => !v)}
        conn={conn} msg={msg} micReq={!!me?.mic_req_at && !micOn}
        screenShare={screenUid != null ? (
          <Panel style={styles.box}>
            <View style={styles.shareHead}>
              <AppText variant="label" weight="bold" style={styles.flex}>{tr("wp10.MeetingRoom.52", { p0: byUid.get(screenUid - SCREEN_OFFSET)?.full_name ?? tr("wp10.MeetingRoom.20") })}</AppText>
              <Pressable style={styles.fullBtn} onPress={() => setShareFull(true)} accessibilityRole="button" accessibilityLabel={tr("wp10.MeetingRoom.53")}>
                <Maximize2 size={14} color={th.s.onPrimary} />
                <AppText variant="micro" weight="bold" color={th.s.onPrimary}>{tr("wp10.MeetingRoom.54")}</AppText>
              </Pressable>
            </View>
            {!shareFull ? <RtcSurfaceView style={styles.video} canvas={{ uid: screenUid, sourceType: VideoSourceType.VideoSourceRemote, renderMode: RenderModeType.RenderModeFit }} /> : null}
            <Modal visible={shareFull} animationType="fade" statusBarTranslucent onRequestClose={() => setShareFull(false)}>
              <View style={styles.fullWrap}>
                {shareFull ? <RtcSurfaceView style={styles.fullVideo} canvas={{ uid: screenUid, sourceType: VideoSourceType.VideoSourceRemote, renderMode: RenderModeType.RenderModeFit }} /> : null}
                <Pressable style={[styles.fullClose, { top: insets.top + SPACING.sm }]} onPress={() => setShareFull(false)} accessibilityRole="button" accessibilityLabel={tr("wp10.MeetingRoom.55")}>
                  <X size={16} color={th.s.onPrimary} />
                  <AppText variant="micro" weight="bold" color={th.s.onPrimary}>{tr("wp10.MeetingRoom.56")}</AppText>
                </Pressable>
              </View>
            </Modal>
          </Panel>
        ) : null}
      />
    );
  }

  return (
    <SubScreen title={roster?.meeting.title ?? title} eyebrow={tr("wp10.MeetingRoom.57")} onBack={exit}>
      {!roster ? <DataState loading={!loadErr} error={loadErr} onRetry={() => void loadRoster()} /> : phase === "left" ? (
        <Panel style={styles.box}>
          <AppText variant="bodyStrong" weight="bold" align="center">{tr("wp10.MeetingRoom.58")}</AppText>
          {leftReason ? <AppText variant="caption" color={th.s.text2} align="center">{leftReason}</AppText> : null}
          {live && !me?.banned && !leftReason ? <Button title={tr("wp10.MeetingRoom.59")} onPress={() => setPhase("pre")} /> : null}
          <Button title={tr("wp10.MeetingRoom.6")} variant="secondary" onPress={onBack} />
        </Panel>
      ) : phase !== "in" ? (
        <Panel style={styles.box}>
          <AppText variant="bodyStrong" weight="bold">{tr("wp10.MeetingRoom.60")}</AppText>
          <AppText variant="caption" color={th.s.text2}>{tr("wp10.MeetingRoom.61")}</AppText>
          {msg ? <Notice tone="warning">{msg}</Notice> : null}
          {live ? <Button title={busy ? tr("wp10.MeetingRoom.62") : tr("wp10.MeetingRoom.63")} loading={busy} onPress={() => void join()} />
            : host ? <Button title={tr("wp10.MeetingRoom.64")} loading={busy} onPress={() => void start()} />
            : <AppText variant="caption" color={th.s.text2}>{tr("wp10.MeetingRoom.65")}</AppText>}
        </Panel>
      ) : null}
    </SubScreen>
  );
};

const mk_styles = (th: Theme) => StyleSheet.create({
  stack: { gap: SPACING.md },
  box: { gap: SPACING.sm },
  row: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs },
  actions: { gap: SPACING.sm },
  flex: { flex: 1 },
  person: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.xs },
  hostRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs, width: "100%" },
  video: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000" },
  shareHead: { flexDirection: "row", alignItems: "center", gap: SPACING.xs },
  fullBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: th.s.primary, borderRadius: 999, paddingHorizontal: SPACING.sm, paddingVertical: 6 },
  fullWrap: { flex: 1, backgroundColor: "#000", justifyContent: "center" },
  fullVideo: { width: "100%", height: "100%" },
  fullClose: { position: "absolute", start: SPACING.md, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 999, paddingHorizontal: SPACING.md, paddingVertical: 8 },
});
const use_styles = (th: Theme) => React.useMemo(() => mk_styles(th), [th]);
export default MeetingRoom;
