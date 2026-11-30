import React, { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useAudioPlayer } from "expo-audio";
import { Camera, Check, CheckCircle2, CircleAlert, ScanLine, Search, WifiOff, X } from "../../../lib/icons";
import { SCard, SSection, SSearch, SPillTabs } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { clock as hm, StaffBtn } from "../../../components/staff/StaffKit";
import { checkinStudent, scanAttendance, searchStudents, serverNow, type ScanResult, type SearchStudent } from "../../../api/staff-station";
import { errorText } from "../../../hooks/useLoad";
import { T } from "../../../theme/teacher";
import { t as tr, localeOf } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";

/**
 * تبويب «مسح الحضور والبحث» (ws/16). مصدر الويب: src/components/attendance/scanner.tsx + student-search.tsx.
 * نفس القواعد: scan_attendance/checkin_student/att_search_students/server_now؛ الخادم يحسم كل نتيجة،
 * والواجهة فقط تزيل تكرار الإطارات ولا تعرض رمز البطاقة كاملا.
 * صلاحية التبويب: gate.scan (انظر staffCaps.station).
 */
const OK_WAV = require("../../../../assets/sounds/scan-ok.wav");
const BAD_WAV = require("../../../../assets/sounds/scan-bad.wav");
const REPEAT_MS = 2000; // نفس البطاقة تُتجاهل ثانيتين (ما زالت أمام الكاميرا)
const BARCODE_TYPES = ["code128", "qr", "code39", "ean13"] as const;

const fmtFull = (d: Date) => d.toLocaleString(localeOf(), { timeZone: "Asia/Riyadh", weekday: "long", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

type ClockState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; offset: number };

/** فرق ساعة الخادم؛ لا يُسجَّل الحضور على ساعة الجهاز أبدا. */
function useServerClock() {
  const [state, setState] = useState<ClockState>({ status: "loading" });
  const [now, setNow] = useState(() => Date.now());
  const load = useCallback(async () => {
    setState({ status: "loading" });
    const t0 = Date.now();
    try {
      const data = await serverNow();
      if (!data) return setState({ status: "error", message: tr("wp10.ScanTab.1") });
      setState({ status: "ready", offset: new Date(data).getTime() - (t0 + Date.now()) / 2 });
    } catch {
      setState({ status: "error", message: tr("wp10.ScanTab.2") });
    }
  }, []);
  useEffect(() => {
    void load();
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [load]);
  return { state, retry: load, time: state.status === "ready" ? new Date(now + state.offset) : null };
}

type Flash = { kind: "ok" | "dup" | "bad"; text: string; n: number };

export const ScanTab: React.FC<{ schoolId: string; schoolName: string }> = ({ schoolId, schoolName }) => {
  const th = useTheme(); const st = use_st(th);
  const [mode, setMode] = useState<"reader" | "camera">("reader");
  const [last, setLast] = useState<ScanResult | null>(null);
  const [count, setCount] = useState(0);
  const [online, setOnline] = useState(true);
  const [sound, setSound] = useState(true);
  const [pending, setPending] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const flashT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const verifiedRef = useRef(false);
  const recent = useRef(new Map<string, number>());
  const { state: clockState, retry: retryClock, time: clockTime } = useServerClock();
  const verified = clockState.status === "ready";
  const okSnd = useAudioPlayer(OK_WAV);
  const badSnd = useAudioPlayer(BAD_WAV);

  const beep = useCallback((ok: boolean) => {
    try {
      const p = ok ? okSnd : badSnd;
      p.seekTo(0);
      p.play();
    } catch { /* الصوت اختياري */ }
  }, [okSnd, badSnd]);

  const showFlash = useCallback((kind: Flash["kind"], text: string) => {
    if (flashT.current) clearTimeout(flashT.current);
    setFlash({ kind, text, n: Date.now() });
    flashT.current = setTimeout(() => setFlash(null), kind === "bad" ? 1800 : 1200);
  }, []);
  useEffect(() => () => { if (flashT.current) clearTimeout(flashT.current); }, []);
  useEffect(() => { verifiedRef.current = verified; }, [verified]);

  const queue = useRef<Promise<void>>(Promise.resolve());
  const submit = useCallback((raw: string) => {
    // نضع المسحات في طابور بدل إسقاطها أثناء انتظار رد الخادم
    const p = queue.current.then(() => submitOne(raw));
    queue.current = p.catch(() => undefined);
    return p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId, sound]);
  const submitRef = useRef(submit);
  submitRef.current = submit;

  const submitOne = async (raw: string) => {
    const token = raw.trim().replace(/\s+/g, "");
    if (!token) return;
    if (!verifiedRef.current) {
      setLast({ result: "error", message: tr("wp10.ScanTab.3") });
      showFlash("bad", tr("wp10.ScanTab.4"));
      return;
    }
    const seen = recent.current.get(token);
    const t = Date.now();
    if (seen && t - seen < REPEAT_MS) return; // البطاقة نفسها ما زالت أمام الكاميرا/القارئ
    recent.current.set(token, t);
    setPending(true);
    try {
      const r = await scanAttendance(schoolId, token);
      setOnline(true);
      setLast(r);
      const ok = ["present", "late"].includes(r?.result ?? "");
      showFlash(ok ? "ok" : r?.result === "duplicate" ? "dup" : "bad", ok ? String(r?.name ?? tr("wp10.ScanTab.5")) : String(r?.message ?? tr("wp10.ScanTab.6")));
      if (ok) setCount((c) => c + 1);
      if (sound) beep(["present", "late", "duplicate"].includes(r?.result ?? ""));
    } catch (e) {
      recent.current.delete(token);
      const net = /fetch|network|failed/i.test((e as { message?: string })?.message ?? "");
      if (net) setOnline(false);
      setLast({ result: "error", message: net ? tr("wp10.ScanTab.7") : errorText(e) });
      showFlash("bad", net ? tr("wp10.ScanTab.8") : tr("wp10.ScanTab.6"));
      if (sound) beep(false);
    } finally {
      setPending(false);
    }
  };

  const tone = last?.result === "present" ? st.okCard : last?.result === "late" ? st.lateCard : last?.result === "duplicate" ? st.dupCard : st.badCard;
  return (
    <View style={st.gap}>
      <SCard>
        <View style={st.headRow}>
          <AppText weight="extrabold" color={th.s.ink} style={st.title}>{schoolName}</AppText>
          <View style={st.headMeta}>
            {online ? <Check size={16} color={th.isDark ? th.x.link : th.s.primary} /> : <WifiOff size={16} color={dk(th, "#B3261E", "fg")} />}
            <AppText color={online ? th.c.primary : dk(th, "#B3261E", "fg")} style={st.line}>{online ? tr("wp10.ScanTab.9") : tr("wp10.ScanTab.10")}</AppText>
          </View>
        </View>
        <View style={st.headRow}>
          {clockState.status === "ready" && clockTime ? (
            <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.11")} {fmtFull(clockTime)}</AppText>
          ) : clockState.status === "loading" ? (
            <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.12")}</AppText>
          ) : (
            <View style={st.headMeta}>
              <AppText color={dk(th, "#B3261E", "fg")} style={st.line}>{clockState.status === "error" ? clockState.message : ""} {tr("wp10.ScanTab.13")}</AppText>
              <StaffBtn title={tr("wp10.ScanTab.14")} variant="secondary" onPress={() => void retryClock()} />
            </View>
          )}
        </View>
        <View style={st.headRow}>
          <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.15")}{count}⁩</AppText>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: sound }} onPress={() => setSound((s) => !s)} style={st.soundRow} hitSlop={8}>
            <View style={[st.checkbox, sound && st.checkboxOn]}>{sound ? <Check size={14} color="#FFFFFF" /> : null}</View>
            <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.16")}</AppText>
          </Pressable>
        </View>
      </SCard>

      <SPillTabs label={tr("wp10.ScanTab.17")} value={mode} onChange={setMode} items={[{ key: "reader", label: tr("wp10.ScanTab.18") }, { key: "camera", label: tr("wp10.ScanTab.19") }]} />

      {!verified ? <Notice tone="warning">{tr("wp10.ScanTab.20")}</Notice> : null}

      {mode === "reader" ? <ReaderPanel onCode={submit} /> : <CameraPanel onCode={(c) => void submitRef.current(c)} />}

      {pending ? (
        <View style={st.pending} accessibilityLiveRegion="polite">
          <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.21")}</AppText>
        </View>
      ) : null}

      {last ? (
        <View style={[st.resultCard, tone]} accessibilityLiveRegion="assertive">
          <View style={st.avatar}><AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 20, lineHeight: 26 }}>{String(last.name ?? tr("wp10.ScanTab.22")).slice(0, 1)}</AppText></View>
          <View style={st.flex}>
            {last.name ? <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 16, lineHeight: 24 }}>{last.name}</AppText> : null}
            {last.student_id ? <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.23")}{String(last.student_id).slice(0, 8)}⁩ • {last.section ?? "—"}</AppText> : null}
            <View style={st.headMeta}>
              {["present", "late"].includes(last.result ?? "") ? <CheckCircle2 size={18} color={th.isDark ? th.x.link : th.s.primary} /> : <CircleAlert size={18} color={dk(th, "#B3261E", "fg")} />}
              <AppText weight="bold" color={th.s.ink} style={st.line}>{["present", "late"].includes(last.result ?? "") ? tr("wp10.ScanTab.24", { p0: last.message ?? "" }) : last.message ?? ""}</AppText>
            </View>
            {last.at ? <AppText color={th.s.text2} style={st.hint}>{last.result === "duplicate" ? tr("wp10.ScanTab.25") : tr("wp10.ScanTab.26")}: ⁦{hm(last.at)}⁩</AppText> : null}
          </View>
        </View>
      ) : null}

      <AppText color={th.s.text2} style={st.hint}>{tr("wp10.ScanTab.27")}</AppText>

      <StudentSearchCheckin schoolId={schoolId} />

      <Modal visible={!!flash} transparent animationType="fade" onRequestClose={() => setFlash(null)}>
        <View pointerEvents="none" style={st.flashWrap}>
          {flash ? (
            <View style={[st.flashCard, flash.kind === "ok" ? st.flashOk : flash.kind === "dup" ? st.flashDup : st.flashBad]}>
              {flash.kind === "bad" ? <CircleAlert size={96} color="#FFFFFF" /> : <CheckCircle2 size={96} color={flash.kind === "ok" ? "#FFFFFF" : th.c.primary} />}
              <AppText weight="extrabold" align="center" color={flash.kind === "dup" ? dk(th, "#0F2A25", "fg") : "#FFFFFF"} style={{ fontSize: 20, lineHeight: 30, maxWidth: 260 }}>
                {flash.kind === "dup" ? tr("wp10.ScanTab.28") : flash.text}
              </AppText>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
};

/** قارئ الباركود الخارجي (وضع لوحة المفاتيح): يكتب الرمز ويضغط Enter تلقائيا. */
function ReaderPanel({ onCode }: { onCode: (c: string) => Promise<void> }) {
  const th = useTheme(); const st = use_st(th);
  const [code, setCode] = useState("");
  const ref = useRef<React.ElementRef<typeof TextField>>(null);
  return (
    <SCard>
      <View style={st.headMeta}>
        <ScanLine size={20} color={th.isDark ? th.x.link : th.s.primary} />
        <AppText weight="extrabold" color={th.s.ink} style={st.title}>{tr("wp10.ScanTab.29")}</AppText>
      </View>
      <AppText color={th.s.text2} style={[st.line, { marginBottom: 10 }]}>{tr("wp10.ScanTab.30")}</AppText>
      <TextField
        ref={ref}
        label={tr("wp10.ScanTab.31")}
        ltr
        secureTextEntry
        autoFocus
        autoComplete="off"
        autoCapitalize="none"
        placeholder={tr("wp10.ScanTab.32")}
        value={code}
        onChangeText={setCode}
        onSubmitEditing={() => { const c = code; setCode(""); void onCode(c).then(() => ref.current?.focus()); }}
        returnKeyType="done"
        blurOnSubmit={false}
      />
    </SCard>
  );
}

/** مسح الكاميرا عبر expo-camera (code128/qr/code39/ean13 كما في الويب). */
function CameraPanel({ onCode }: { onCode: (c: string) => void }) {
  const th = useTheme(); const st = use_st(th);
  const [permission, requestPermission] = useCameraPermissions();
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [torch, setTorch] = useState(false);
  const [weak, setWeak] = useState(false);
  const lastHit = useRef(Date.now());
  const weakT = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (weakT.current) { clearInterval(weakT.current); weakT.current = null; }
    setRunning(false);
    setTorch(false);
    setWeak(false);
  }, []);
  useEffect(() => stop, [stop]);

  const start = async () => {
    setErr(null);
    setWeak(false);
    if (!permission?.granted) {
      const r = await requestPermission();
      if (!r.granted) {
        setErr(tr("wp10.ScanTab.33"));
        return;
      }
    }
    lastHit.current = Date.now();
    setRunning(true);
    weakT.current = setInterval(() => setWeak(Date.now() - lastHit.current > 8000), 2000);
  };

  return (
    <SCard>
      <View style={st.headMeta}>
        <Camera size={20} color={th.isDark ? th.x.link : th.s.primary} />
        <AppText weight="extrabold" color={th.s.ink} style={st.title}>{tr("wp10.ScanTab.19")}</AppText>
      </View>
      <View style={[st.headMeta, { marginTop: 10 }]}>
        {!running ? <StaffBtn title={tr("wp10.ScanTab.34")} onPress={() => void start()} /> : <StaffBtn title={tr("wp10.ScanTab.35")} variant="secondary" onPress={stop} />}
        {running ? <StaffBtn title={torch ? tr("wp10.ScanTab.36") : tr("wp10.ScanTab.37")} variant="secondary" onPress={() => setTorch((t) => !t)} /> : null}
        {running ? <AppText color={th.s.text2} style={st.hint}>{tr("wp10.ScanTab.38")}</AppText> : null}
      </View>
      {err ? <View style={{ marginTop: 10 }}><Notice tone="error">{err}</Notice></View> : null}
      {running ? (
        <View style={st.camWrap}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
            onBarcodeScanned={(r) => { lastHit.current = Date.now(); setWeak(false); if (r?.data) onCode(r.data); }}
          />
          <View pointerEvents="none" style={st.shadeTop} />
          <View pointerEvents="none" style={st.shadeBottom} />
          <View pointerEvents="none" style={st.shadeLeft} />
          <View pointerEvents="none" style={st.shadeRight} />
          <View pointerEvents="none" style={st.camFrame} />
        </View>
      ) : null}
      {running && weak ? <AppText color={dk(th, "#9A5B0A", "fg")} style={[st.line, { marginTop: 10 }]}>{tr("wp10.ScanTab.39")}</AppText> : null}
    </SCard>
  );
}

/** تسجيل الحضور بالبحث بالاسم أو رقم الطالب؛ نفس قواعد مسح البطاقة. */
function StudentSearchCheckin({ schoolId }: { schoolId: string }) {
  const th = useTheme(); const st = use_st(th);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<SearchStudent[]>([]);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<(ScanResult & { name?: string | null }) | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setItems([]); return; }
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const data = await searchStudents(schoolId, term);
        if (alive) setItems(data ?? []);
      } catch { if (alive) setItems([]); }
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [q, schoolId]);

  const checkin = async (s: SearchStudent) => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await checkinStudent(schoolId, s.id);
      setLast({ ...(data ?? {}), name: s.full_name, section: s.section });
    } catch (e) {
      setLast({ result: "error", name: s.full_name, message: errorText(e) });
    }
    setBusy(false);
    setQ("");
    setItems([]);
  };
  const ok = last && ["present", "late"].includes(last.result ?? "");

  return (
    <View style={st.gap}>
      <SSection title={tr("wp10.ScanTab.40")} icon={Search} />
      <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.41")}</AppText>
      <SSearch value={q} onChange={setQ} placeholder={tr("wp10.ScanTab.42")} label={tr("wp10.ScanTab.43")} />
      {q.trim().length >= 2 && !items.length ? <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.44")}</AppText> : null}
      {items.length ? (
        <View style={{ gap: 8 }}>
          {items.map((s) => (
            <SCard key={s.id} style={st.pickCard}>
              <View style={st.flex}>
                <AppText weight="bold" color={th.s.ink} style={st.title}>{s.full_name}</AppText>
                <AppText color={th.s.text2} style={st.line}>{tr("wp10.ScanTab.45")}{s.code ?? "—"}⁩ • {s.section ?? "—"}</AppText>
              </View>
              <StaffBtn title={tr("wp10.ScanTab.46")} disabled={busy} onPress={() => void checkin(s)} />
            </SCard>
          ))}
        </View>
      ) : null}
      {last ? (
        <View style={[st.searchResult, ok ? st.okCard : last.result === "duplicate" ? st.dupCard : st.badCard]} accessibilityLiveRegion="polite">
          {ok ? <CheckCircle2 size={18} color={th.isDark ? th.x.link : th.s.primary} /> : <CircleAlert size={18} color={dk(th, "#B3261E", "fg")} />}
          <AppText weight="bold" color={th.s.ink} style={st.line}>{last.name} — {last.message ?? ""}</AppText>
        </View>
      ) : null}
    </View>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  gap: { gap: 12 },
  flex: { flex: 1, gap: 2 },
  headRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 },
  headMeta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  hint: { fontSize: 11.5, lineHeight: 17 },
  soundRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: dk(th, "#B9CCC6", "line"), alignItems: "center", justifyContent: "center", backgroundColor: th.s.surface },
  checkboxOn: { backgroundColor: th.s.primary, borderColor: dk(th, "#0F5145", "line") },
  pending: { borderWidth: 1, borderStyle: "dashed", borderColor: dk(th, "#B9CCC6", "line"), borderRadius: 14, padding: 12 },
  resultCard: { flexDirection: "row", gap: 12, borderWidth: 2, borderRadius: 16, padding: 14, alignItems: "flex-start" },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center" },
  okCard: { borderColor: dk(th, "#0F5145", "line"), backgroundColor: dk(th, "#E9F5F0", "bg") },
  lateCard: { borderColor: dk(th, "#C77700", "line"), backgroundColor: dk(th, "#FBF3E2", "bg") },
  dupCard: { borderColor: dk(th, "#B9CCC6", "line"), backgroundColor: dk(th, "#F1F5F3", "bg") },
  badCard: { borderColor: dk(th, "#B3261E", "line"), backgroundColor: dk(th, "#FBECEA", "bg") },
  camWrap: { marginTop: 12, alignSelf: "center", width: "100%", aspectRatio: 4 / 3, maxHeight: 340, borderRadius: 18, overflow: "hidden", backgroundColor: dk(th, "#0B1F1A", "bg") },
  shadeTop: { position: "absolute", top: 0, left: 0, right: 0, bottom: "50%", marginBottom: 48, backgroundColor: "rgba(0,0,0,0.35)" },
  shadeBottom: { position: "absolute", bottom: 0, left: 0, right: 0, top: "50%", marginTop: 48, backgroundColor: "rgba(0,0,0,0.35)" },
  shadeLeft: { position: "absolute", left: 0, top: "50%", marginTop: -48, height: 96, width: 28, backgroundColor: "rgba(0,0,0,0.35)" },
  shadeRight: { position: "absolute", right: 0, top: "50%", marginTop: -48, height: 96, width: 28, backgroundColor: "rgba(0,0,0,0.35)" },
  camFrame: { position: "absolute", left: 28, right: 28, top: "50%", height: 96, marginTop: -48, borderRadius: 14, borderWidth: 3, borderColor: "rgba(15,81,69,0.85)" },
  pickCard: { flexDirection: "row", alignItems: "center", gap: 10 },
  searchResult: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 2, borderRadius: 14, padding: 12 },
  flashWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  flashCard: { borderRadius: 24, paddingHorizontal: 36, paddingVertical: 28, alignItems: "center", gap: 12, elevation: 8, shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  flashOk: { backgroundColor: th.s.primary },
  flashDup: { backgroundColor: dk(th, "#DCE7E3", "bg") },
  flashBad: { backgroundColor: dk(th, "#B3261E", "bg") },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
