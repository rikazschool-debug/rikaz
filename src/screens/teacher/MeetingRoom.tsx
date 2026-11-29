import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Modal, PermissionsAndroid, Platform, Pressable, StyleSheet, View } from "react-native";
import {
  AudioProfileType, AudioScenarioType, ChannelProfileType, ClientRoleType, createAgoraRtcEngine, RenderModeType, RtcSurfaceView, VideoMirrorModeType, VideoSourceType,
  type IRtcEngine,
} from "react-native-agora";
import { Maximize2, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, Notice } from "../../components/ui";
import { Button, DataState, Panel, Pill, SubScreen, TC as COLORS } from "../../components/teacher/TInner";
import { fetchLiveToken, fetchRoster, liveBeat, liveEnd, liveHost, liveLeave, liveSelf, liveStart, type LiveRoster } from "../../api/meeting";
import { errorText } from "../../hooks/useLoad";
import { SPACING } from "../../theme/tokens";

/** المشاركة عبر الشاشة تبث بمعرّف المستخدم + 100000 (انظر منصة الويب). */
const SCREEN_OFFSET = 100000;
/** تعزيز صوت الشاشة المشتركة عند الاستقبال: 100 = المستوى الأصلي و400 الحد الأقصى. 200 يرفعه بوضوح دون تشويه. */
const SHARE_VOLUME_BOOST = 200;
type Phase = "pre" | "joining" | "in" | "left";

const CONN_LABEL: Record<string, string> = { connected: "متصل", connecting: "جارٍ الاتصال…", reconnecting: "انقطع الاتصال، جارٍ إعادة الاتصال…", failed: "فشل الاتصال", disconnected: "غير متصل" };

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
      ) : (
        <View style={styles.stack}>
          <Panel style={styles.box}>
            <View style={styles.row}>
              <Pill label={CONN_LABEL[conn] ?? conn} tone={conn === "connected" ? "success" : "accent"} />
              {host ? <Pill label="أنت المضيف" tone="primary" /> : null}
            </View>
            {me?.mic_req_at && !micOn ? <Notice tone="info">يطلب المضيف تشغيل الميكروفون.</Notice> : null}
            {msg ? <Notice tone="warning">{msg}</Notice> : null}
            <View style={styles.actions}>
              <Button title={micOn ? "كتم" : "تشغيل الميكروفون"} variant={micOn ? "primary" : "secondary"} onPress={() => void toggleMic()} />
              {!host ? <Button title={me?.hand_at ? "خفض اليد" : "رفع اليد"} variant="secondary" onPress={() => void hand()} /> : null}
              <Button title="مغادرة" variant="secondary" onPress={exit} />
              {host ? <Button title="إنهاء الاجتماع للجميع" variant="secondary" onPress={() => confirm("إنهاء الاجتماع للجميع؟ ستُغلق الاتصالات لكل المشاركين.", "إنهاء", () => void endAll())} /> : null}
            </View>
          </Panel>
          {screenUid != null ? (
            <Panel style={styles.box}>
              <View style={styles.shareHead}>
                <AppText variant="label" weight="bold" style={styles.flex}>{`شاشة ${byUid.get(screenUid - SCREEN_OFFSET)?.full_name ?? "مشارك"}`}</AppText>
                <Pressable style={styles.fullBtn} onPress={() => setShareFull(true)} accessibilityRole="button" accessibilityLabel="تكبير شاشة المشاركة">
                  <Maximize2 size={14} color="#fff" />
                  <AppText variant="micro" weight="bold" color="#fff">ملء الشاشة</AppText>
                </Pressable>
              </View>
              {!shareFull ? <RtcSurfaceView style={styles.video} canvas={{ uid: screenUid, sourceType: VideoSourceType.VideoSourceRemote, renderMode: RenderModeType.RenderModeFit }} /> : null}
            </Panel>
          ) : null}
          <Modal visible={shareFull && screenUid != null} animationType="fade" statusBarTranslucent onRequestClose={() => setShareFull(false)}>
            <View style={styles.fullWrap}>
              {shareFull && screenUid != null ? (
                <RtcSurfaceView style={styles.fullVideo} canvas={{ uid: screenUid, sourceType: VideoSourceType.VideoSourceRemote, renderMode: RenderModeType.RenderModeFit }} />
              ) : null}
              <Pressable style={[styles.fullClose, { top: insets.top + SPACING.sm }]} onPress={() => setShareFull(false)} accessibilityRole="button" accessibilityLabel="إغلاق ملء الشاشة">
                <X size={16} color="#fff" />
                <AppText variant="micro" weight="bold" color="#fff">إغلاق</AppText>
              </Pressable>
            </View>
          </Modal>
          <Panel style={styles.box}>
            <AppText variant="bodyStrong" weight="bold">{`المشاركون (${present} حاضر من ${roster.people.length})`}</AppText>
            {roster.people.map((p) => (
              <View key={p.user_id} style={styles.person}>
                <View style={styles.flex}>
                  <AppText variant="body" weight="bold" numberOfLines={1}>{p.full_name}</AppText>
                  <AppText variant="micro" color={COLORS.mutedForeground}>{p.present ? "حاضر" : "غير متصل"}</AppText>
                </View>
                {p.is_host ? <Pill label="المضيف" tone="primary" /> : null}
                {p.uid != null && p.present && speaking.has(p.uid) ? <Pill label="يتحدث" tone="accent" /> : null}
                {p.host_muted ? <Pill label="مكتوم" tone="danger" /> : null}
                {p.hand_at ? <Pill label="رفع يده" tone="accent" /> : null}
                {p.banned ? <Pill label="مُزال" tone="danger" /> : null}
                {host && !p.is_host ? (
                  <View style={styles.hostRow}>
                    {!p.banned ? (p.host_muted
                      ? <Button title="طلب تشغيل الميكروفون" variant="secondary" onPress={() => void hostAct("ask_unmute", p.user_id)} />
                      : <Button title="كتم" variant="secondary" onPress={() => void hostAct("mute", p.user_id)} />) : null}
                    {p.banned
                      ? <Button title="السماح بالعودة" variant="secondary" onPress={() => void hostAct("allow_back", p.user_id)} />
                      : <Button title="إزالة" variant="secondary" onPress={() => confirm(`إزالة ${p.full_name} من الاجتماع ومنع عودته؟`, "إزالة", () => void hostAct("remove", p.user_id))} />}
                  </View>
                ) : null}
              </View>
            ))}
          </Panel>
        </View>
      )}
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
