import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Modal, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import {
  AudioProfileType, AudioScenarioType, ChannelProfileType, ClientRoleType, createAgoraRtcEngine, RenderModeType, RtcSurfaceView, VideoMirrorModeType, VideoSourceType,
  type IRtcEngine,
} from "react-native-agora";
import { ChevronRight, Hand, LogOut, Maximize2, Mic, MicOff, MoreVertical, Users, Volume2, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Notice } from "../../components/ui";
import { Button, DataState, Panel, Pill, SubScreen, TC as COLORS } from "../../components/teacher/TInner";
import { fetchLiveToken, fetchRoster, liveBeat, liveEnd, liveHost, liveLeave, liveSelf, liveStart, type LivePerson, type LiveRoster } from "../../api/meeting";
import { errorText } from "../../hooks/useLoad";
import { SPACING } from "../../theme/tokens";

/** المشاركة عبر الشاشة تبث بمعرّف المستخدم + 100000 (انظر منصة الويب). */
const SCREEN_OFFSET = 100000;
/** تعزيز صوت الشاشة المشتركة عند الاستقبال: 100 = المستوى الأصلي و400 الحد الأقصى. 200 يرفعه بوضوح دون تشويه. */
const SHARE_VOLUME_BOOST = 200;
type Phase = "pre" | "joining" | "in" | "left";

const CONN_LABEL: Record<string, string> = { connected: "متصل", connecting: "جارٍ الاتصال…", reconnecting: "انقطع الاتصال، جارٍ إعادة الاتصال…", failed: "فشل الاتصال", disconnected: "غير متصل" };

/* ---------- عرض الاجتماع المباشر (نموذج 24) ---------- */
const PERSON_TONES = [["#E0E8FB", "#2F55C8"], ["#E0F1EB", "#0F5145"], ["#FBEBD3", "#C2570C"], ["#EAE4FB", "#6D3FD1"], ["#DDF1EF", "#0F8B7A"], ["#FBDCE6", "#C2285C"]] as const;
const WAVE = [18, 30, 42, 54, 40, 28, 44, 62, 44, 30, 20, 35, 52, 35, 20];

export const MeetingLiveView: React.FC<{
  title: string; roster: LiveRoster; speaking: Set<number>; micOn: boolean; elapsed: string;
  onBack: () => void; onMenu: () => void; onToggleMic: () => void; onHand: () => void; onExit: () => void;
  onMuteAll?: () => void; onPerson?: (p: LivePerson) => void; peopleShown: boolean; onTogglePeople: () => void;
  conn?: string; msg?: string | null; micReq?: boolean; screenShare?: React.ReactNode;
}> = ({ title, roster, speaking, micOn, elapsed, onBack, onMenu, onToggleMic, onHand, onExit, onMuteAll, onPerson, peopleShown, onTogglePeople, conn, msg, micReq, screenShare }) => {
  const insets = useSafeAreaInsets();
  const host = roster.me.role === "host";
  const people = roster.people.filter((p) => p.present);
  const hands = people.filter((p) => p.hand_at).length;
  const speaker = people.find((p) => p.uid != null && speaking.has(p.uid)) ?? null;
  return (
    <View style={lv.flex}>
      <View style={[lv.wrap, { paddingTop: insets.top + 8 }]}>
        <View style={lv.head}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="رجوع" hitSlop={10} style={lv.headBtn}><ChevronRight size={22} color="#0F2A25" /></Pressable>
          <View style={lv.flex}>
            <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} accessibilityRole="header" style={{ fontSize: 19, lineHeight: 26 }}>{title}</AppText>
            <AppText color="#6B7F79" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{`مباشر · ${elapsed} · ${people.length} مشاركًا`}</AppText>
          </View>
          <Pressable onPress={onMenu} accessibilityRole="button" accessibilityLabel="خيارات الاجتماع" hitSlop={10} style={lv.headBtn}><MoreVertical size={20} color="#0F2A25" /></Pressable>
        </View>
      </View>
      <ScrollView style={lv.flex} contentContainerStyle={lv.content}>
        {conn && conn !== "connected" ? <Notice tone="warning">{CONN_LABEL[conn] ?? conn}</Notice> : null}
        {micReq ? <Notice tone="info">يطلب المضيف تشغيل الميكروفون.</Notice> : null}
        {msg ? <Notice tone="warning">{msg}</Notice> : null}
        <View style={lv.hero}>
          <View style={lv.heroRow}>
            <View style={lv.liveBadge}><Mic size={12} color="#D6453D" /><AppText weight="bold" color="#D6453D" style={{ fontSize: 11.5, lineHeight: 17 }}>اجتماع صوتي مباشر</AppText></View>
            <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>{`${people.length} مشاركًا`}</AppText>
          </View>
          <View style={lv.wave}>
            {WAVE.map((h, i) => <View key={i} style={[lv.bar, { height: h }]} />)}
          </View>
          <AppText weight="extrabold" color="#0F2A25" align="center" style={{ fontSize: 15, lineHeight: 22 }}>{speaker ? `يتحدث الآن: ${speaker.full_name}` : "لا أحد يتحدث الآن"}</AppText>
        </View>
        {screenShare}
        <View style={lv.secRow}>
          <View style={lv.secStart}><View style={lv.secBar} /><AppText weight="extrabold" color="#0F2A25" accessibilityRole="header" style={{ fontSize: 18, lineHeight: 25 }}>المشاركون</AppText></View>
          {hands > 0 ? <View style={lv.handsRow}><Hand size={14} color="#6B7F79" /><AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{`طلبات الكلمة (${hands})`}</AppText></View> : null}
        </View>
        {peopleShown ? (
          <View style={lv.grid}>
            {people.map((p, i) => {
              const tone = PERSON_TONES[i % PERSON_TONES.length]!;
              const talking = p.uid != null && speaking.has(p.uid);
              const muted = p.host_muted;
              return (
                <Pressable key={p.user_id} onPress={() => onPerson?.(p)} accessibilityRole="button" accessibilityLabel={p.full_name} style={({ pressed }) => [lv.card, pressed && { backgroundColor: "#F4FAF7" }]}>
                  <View style={[lv.avWrap, talking && lv.avRing]}>
                    <View style={[lv.av, { backgroundColor: tone[0] }]}><AppText weight="extrabold" color={tone[1]} style={{ fontSize: 24, lineHeight: 32 }}>{(p.full_name.trim() || "؟").charAt(0)}</AppText></View>
                    <View style={[lv.micBadge, muted ? lv.micOffBg : lv.micOnBg]}>{muted ? <MicOff size={12} color="#D6453D" /> : <Mic size={12} color="#0F5145" />}</View>
                  </View>
                  <AppText weight="extrabold" color="#0F2A25" numberOfLines={1} align="center" style={{ fontSize: 14.5, lineHeight: 21 }}>{p.full_name}</AppText>
                  {talking ? <AppText weight="bold" color="#12A594" style={{ fontSize: 12, lineHeight: 18 }}>يتحدث الآن</AppText>
                    : p.is_host ? <View style={lv.hostPill}><AppText weight="bold" color="#0F5145" style={{ fontSize: 11, lineHeight: 16 }}>المضيف</AppText></View>
                    : muted ? <AppText color="#8A9C96" style={{ fontSize: 12, lineHeight: 18 }}>مكتوم</AppText>
                    : <AppText color="#8A9C96" style={{ fontSize: 12, lineHeight: 18 }}>مشارك</AppText>}
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
      <View style={[lv.dockWrap, { paddingBottom: insets.bottom + 10 }]}>
        <View style={lv.dock}>
          <DockBtn label={host ? "إنهاء" : "مغادرة"} danger icon={<LogOut size={20} color="#D6453D" />} onPress={onExit} />
          <DockBtn label="المشاركون" icon={<Users size={20} color="#0F5145" />} onPress={onTogglePeople} />
          <DockBtn label={roster.people.find((p) => p.user_id === roster.me.user_id)?.hand_at ? "خفض اليد" : "رفع اليد"} icon={<Hand size={20} color="#0F5145" />} onPress={onHand} />
          {host ? <DockBtn label="كتم الجميع" icon={<Volume2 size={20} color="#0F5145" />} onPress={onMuteAll} /> : null}
          <DockBtn big active={micOn} label={micOn ? "كتم نفسي" : "تشغيل صوتي"} icon={micOn ? <Mic size={22} color="#FFFFFF" /> : <MicOff size={22} color="#0F5145" />} onPress={onToggleMic} />
        </View>
      </View>
    </View>
  );
};

const DockBtn: React.FC<{ label: string; icon: React.ReactNode; onPress?: () => void; danger?: boolean; big?: boolean; active?: boolean }> = ({ label, icon, onPress, danger, big, active }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={lv.dockBtn}>
    <View style={[lv.dockCircle, big && lv.dockBig, danger && lv.dockDanger, big && !active && lv.dockIdle]}>{icon}</View>
    <AppText color={danger ? "#D6453D" : "#5B6E68"} style={{ fontSize: 11, lineHeight: 16 }}>{label}</AppText>
  </Pressable>
);

const lv = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { paddingHorizontal: 16, paddingBottom: 6, width: "100%", maxWidth: 600, alignSelf: "center" },
  head: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 36, backgroundColor: "#FFFFFF", shadowColor: "#0F5145", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  headBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 20, gap: 14, width: "100%", maxWidth: 600, alignSelf: "center" },
  hero: { backgroundColor: "#E9F4EF", borderRadius: 28, padding: 22, borderWidth: 1, borderColor: "#D5E8E0", gap: 16 },
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  liveBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#FDE8E8", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  wave: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 66 },
  bar: { width: 7, borderRadius: 4, backgroundColor: "#12A594" },
  secRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 },
  secStart: { flexDirection: "row", alignItems: "center", gap: 8 },
  secBar: { width: 4, height: 20, borderRadius: 2, backgroundColor: "#0F5145" },
  handsRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: { flexBasis: "47%", flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 22, paddingVertical: 18, paddingHorizontal: 12, alignItems: "center", gap: 5, shadowColor: "#0F5145", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  avWrap: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  avRing: { borderWidth: 2.5, borderColor: "#12A594" },
  av: { width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center" },
  micBadge: { position: "absolute", bottom: 0, start: 0, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  micOnBg: { backgroundColor: "#D9EDE4" },
  micOffBg: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#F1D8D8" },
  hostPill: { backgroundColor: "#D9EDE4", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  dockWrap: { paddingHorizontal: 16, paddingTop: 6 },
  dock: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#FFFFFF", borderRadius: 28, paddingHorizontal: 14, paddingVertical: 10, shadowColor: "#0F5145", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  dockBtn: { alignItems: "center", gap: 4, minWidth: 52 },
  dockCircle: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#E8F3EE", alignItems: "center", justifyContent: "center" },
  dockBig: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#0F5145" },
  dockIdle: { backgroundColor: "#E8F3EE" },
  dockDanger: { backgroundColor: "#FDE8E8" },
});

async function ensureMic(): Promise<boolean> {
  if (Platform.OS !== "android") return true;
  const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  return r === PermissionsAndroid.RESULTS.GRANTED;
}

/** غرفة اجتماع افتراضي: صوت جماعي ومشاهدة الشاشة المشتركة. المشاركة من الهاتف غير مدعومة (من الويب فقط). */
export const MeetingRoom: React.FC<{ meetingId: string; title: string; onBack: () => void }> = ({ meetingId, title, onBack }) => {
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
    catch { setLoadErr(true); if (phaseRef.current === "in") void teardown("أزالك المضيف من الاجتماع أو لم يعد لديك وصول إليه.", false); }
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
      try { const b = await liveBeat(meetingId); if (!b.ok) void teardown(b.reason === "ended" ? "انتهى الاجتماع." : "أزالك المضيف من الاجتماع أو لم يعد لديك وصول إليه.", false); }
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
    if (roster.meeting.live_status === "ended") void teardown("أنهى المضيف الاجتماع للجميع.", false);
    else if (me?.banned) void teardown("أزالك المضيف من الاجتماع.", false);
    else if (me?.host_muted && publishing.current && engine.current) {
      engine.current.updateChannelMediaOptions({ publishMicrophoneTrack: false });
      publishing.current = false; setMicOn(false); setMsg("كتمك المضيف.");
    }
  }, [roster, me, phase, teardown]);

  async function join() {
    setBusy(true); setMsg(null);
    try {
      if (!(await ensureMic())) { setMsg("رُفض إذن الميكروفون. فعّله من إعدادات الهاتف ثم أعد المحاولة. يمكنك الانضمام للاستماع فقط."); }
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
          if ((reason as number) === 3) { void teardown("أوقف المضيف أو النظام وصولك إلى الاجتماع.", false); return; }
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
          catch (err) { void teardown(errorText(err, "انتهت صلاحية الدخول ولم تُجدّد."), true); }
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
      setMsg(errorText(err, "تعذّر الانضمام إلى الاجتماع."));
    } finally { setBusy(false); }
  }

  async function toggleMic() {
    const e = engine.current; if (!e) return;
    setMsg(null);
    if (micOn) { e.updateChannelMediaOptions({ publishMicrophoneTrack: false }); publishing.current = false; setMicOn(false); return; }
    if (me?.host_muted) return setMsg("كتمك المضيف. انتظر طلبه بتشغيل الميكروفون.");
    try {
      if (!(await ensureMic())) return setMsg("رُفض إذن الميكروفون. فعّله من إعدادات الهاتف.");
      // a mute lifted by the host needs a fresh token carrying the publish-audio privilege
      const r = await fetchLiveToken(meetingId, "renew");
      if (!r.publishAudio) return setMsg("لا يسمح لك المضيف بالتحدث الآن.");
      e.renewToken(r.token);
      e.updateChannelMediaOptions({ publishMicrophoneTrack: true });
      publishing.current = true; setMicOn(true);
      if (me?.mic_req_at) void liveSelf(meetingId, "ack_mic").catch(() => undefined);
    } catch (err) { setMsg(errorText(err, "تعذّر تشغيل الميكروفون.")); }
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
    Alert.alert(title, undefined, [{ text: "إلغاء", style: "cancel" }, { text: ok, style: "destructive", onPress: run }]);

  async function endAll() {
    try { await liveEnd(meetingId); await teardown("أنهيت الاجتماع للجميع.", false); }
    catch (err) { setMsg(errorText(err)); }
  }

  async function start() {
    setBusy(true); setMsg(null);
    try { await liveStart(meetingId); await loadRoster(); }
    catch (err) { setMsg(errorText(err, "تعذّر بدء الاجتماع.")); }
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
    if (p.banned) btns.push({ text: "السماح بالعودة", onPress: () => void hostAct("allow_back", p.user_id) });
    else {
      btns.push(p.host_muted
        ? { text: "طلب تشغيل الميكروفون", onPress: () => void hostAct("ask_unmute", p.user_id) }
        : { text: "كتم", onPress: () => void hostAct("mute", p.user_id) });
      btns.push({ text: "إزالة من الاجتماع", style: "destructive", onPress: () => confirm(`إزالة ${p.full_name} من الاجتماع ومنع عودته؟`, "إزالة", () => void hostAct("remove", p.user_id)) });
    }
    btns.push({ text: "إلغاء", style: "cancel" });
    Alert.alert(p.full_name, undefined, btns);
  };
  const menu = () => {
    const btns: { text: string; style?: "cancel" | "destructive"; onPress?: () => void }[] = [];
    if (host) btns.push({ text: "إنهاء الاجتماع للجميع", style: "destructive", onPress: () => confirm("إنهاء الاجتماع للجميع؟ ستُغلق الاتصالات لكل المشاركين.", "إنهاء", () => void endAll()) });
    btns.push({ text: "مغادرة", onPress: exit });
    btns.push({ text: "إلغاء", style: "cancel" });
    Alert.alert("خيارات الاجتماع", undefined, btns);
  };
  const endPress = () => { if (host) confirm("إنهاء الاجتماع للجميع؟ ستُغلق الاتصالات لكل المشاركين.", "إنهاء", () => void endAll()); else exit(); };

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
              <AppText variant="label" weight="bold" style={styles.flex}>{`شاشة ${byUid.get(screenUid - SCREEN_OFFSET)?.full_name ?? "مشارك"}`}</AppText>
              <Pressable style={styles.fullBtn} onPress={() => setShareFull(true)} accessibilityRole="button" accessibilityLabel="تكبير شاشة المشاركة">
                <Maximize2 size={14} color="#fff" />
                <AppText variant="micro" weight="bold" color="#fff">ملء الشاشة</AppText>
              </Pressable>
            </View>
            {!shareFull ? <RtcSurfaceView style={styles.video} canvas={{ uid: screenUid, sourceType: VideoSourceType.VideoSourceRemote, renderMode: RenderModeType.RenderModeFit }} /> : null}
            <Modal visible={shareFull} animationType="fade" statusBarTranslucent onRequestClose={() => setShareFull(false)}>
              <View style={styles.fullWrap}>
                {shareFull ? <RtcSurfaceView style={styles.fullVideo} canvas={{ uid: screenUid, sourceType: VideoSourceType.VideoSourceRemote, renderMode: RenderModeType.RenderModeFit }} /> : null}
                <Pressable style={[styles.fullClose, { top: insets.top + SPACING.sm }]} onPress={() => setShareFull(false)} accessibilityRole="button" accessibilityLabel="إغلاق ملء الشاشة">
                  <X size={16} color="#fff" />
                  <AppText variant="micro" weight="bold" color="#fff">إغلاق</AppText>
                </Pressable>
              </View>
            </Modal>
          </Panel>
        ) : null}
      />
    );
  }

  return (
    <SubScreen title={roster?.meeting.title ?? title} eyebrow="اجتماع افتراضي" onBack={exit}>
      {!roster ? <DataState loading={!loadErr} error={loadErr} onRetry={() => void loadRoster()} /> : phase === "left" ? (
        <Panel style={styles.box}>
          <AppText variant="bodyStrong" weight="bold" align="center">غادرت الاجتماع</AppText>
          {leftReason ? <AppText variant="caption" color={COLORS.mutedForeground} align="center">{leftReason}</AppText> : null}
          {live && !me?.banned && !leftReason ? <Button title="العودة إلى الاجتماع" onPress={() => setPhase("pre")} /> : null}
          <Button title="رجوع" variant="secondary" onPress={onBack} />
        </Panel>
      ) : phase !== "in" ? (
        <Panel style={styles.box}>
          <AppText variant="bodyStrong" weight="bold">قبل الانضمام</AppText>
          <AppText variant="caption" color={COLORS.mutedForeground}>تنضم بميكروفون مكتوم؛ لا يُشغَّل الصوت إلا بضغطك. الصوت والمشاهدة فقط على الهاتف، ومشاركة الشاشة من الويب.</AppText>
          {msg ? <Notice tone="warning">{msg}</Notice> : null}
          {live ? <Button title={busy ? "جارٍ الانضمام…" : "انضمام"} loading={busy} onPress={() => void join()} />
            : host ? <Button title="بدء الاجتماع" loading={busy} onPress={() => void start()} />
            : <AppText variant="caption" color={COLORS.mutedForeground}>لم يبدأ المضيف الاجتماع بعد. تتحدث هذه الشاشة تلقائيًا عند البدء.</AppText>}
        </Panel>
      ) : null}
    </SubScreen>
  );
};

const styles = StyleSheet.create({
  stack: { gap: SPACING.md },
  box: { gap: SPACING.sm },
  row: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs },
  actions: { gap: SPACING.sm },
  flex: { flex: 1 },
  person: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.xs },
  hostRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs, width: "100%" },
  video: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000" },
  shareHead: { flexDirection: "row", alignItems: "center", gap: SPACING.xs },
  fullBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: COLORS.primary, borderRadius: 999, paddingHorizontal: SPACING.sm, paddingVertical: 6 },
  fullWrap: { flex: 1, backgroundColor: "#000", justifyContent: "center" },
  fullVideo: { width: "100%", height: "100%" },
  fullClose: { position: "absolute", start: SPACING.md, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 999, paddingHorizontal: SPACING.md, paddingVertical: 8 },
});
export default MeetingRoom;
