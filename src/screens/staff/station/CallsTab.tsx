import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useAudioPlayer } from "expo-audio";
import { AlertTriangle, Megaphone, Volume2 } from "../../../lib/icons";
import { SCard, SSection } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { clock as hm, StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, type StaffTone } from "../../../components/staff/StaffKit";
import { callNext, callResult, fetchCallQueue, type CallRow } from "../../../api/staff-station";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { riyadhToday } from "../../../lib/studentData";
import { T } from "../../../theme/teacher";

/**
 * تبويب «النداء» (ws/16). مصدر الويب: CallsTab في src/components/attendance/calls-settings.tsx.
 * نفس الاستدعاءات: call_queue (جدول)، call_next، call_result. الخادم يحكم الطابور.
 * النطق عبر expo-speech (على native-prep فقط)؛ عند فشله تبقى القراءة اليدوية —
 * يعرض التطبيق النداء بخط كبير، يقرأه الموظف بصوته عبر السماعات، ثم يؤكد النتيجة (تم/تعذّر).
 * صلاحية التبويب: gate.operate (انظر staffCaps.station).
 */
import * as Speech from "expo-speech";
import { t as tr } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
const sayArabic = (text: string) => new Promise<void>((resolve, reject) => {
  Speech.speak(text, { language: "ar-SA", rate: 0.85, onDone: () => resolve(), onStopped: () => resolve(), onError: (e) => reject(e instanceof Error ? e : new Error(tr("wp10.CallsTab.1"))) });
});
const BEEP_WAV = require("../../../../assets/sounds/call-beep.wav");
const CALL_STATUS_f = (): Record<string, string> => ({ queued: tr("wp10.CallsTab.2"), playing: tr("wp10.CallsTab.3"), played: tr("wp10.CallsTab.4"), failed: tr("wp10.CallsTab.5"), skipped: tr("wp10.CallsTab.6"), cancelled: tr("wp10.CallsTab.7") });
const CALL_TONE: Record<string, StaffTone> = { queued: "amber", playing: "blue", played: "mint", failed: "danger", skipped: "muted", cancelled: "muted" };

export const CallsTab: React.FC<{ schoolId: string; reloadKey: number }> = ({ schoolId, reloadKey }) => {
  const th = useTheme(); const st = use_st(th);
  const [on, setOn] = useState(false);
  const [fault, setFault] = useState<string | null>(null);
  const [now, setNow] = useState<CallRow | null>(null);
  const busy = useRef(false);
  const beep = useAudioPlayer(BEEP_WAV);
  const list = useLoad(() => fetchCallQueue(schoolId, riyadhToday()).then((r) => r ?? []), [schoolId, reloadKey]);
  const { busy: acting, run, node } = useRunner();

  const playBeep = useCallback(async () => {
    try { await beep.seekTo(0); beep.play(); } catch { /* الصوت اختياري */ }
  }, [beep]);

  const start = async () => {
    await playBeep();
    setOn(true);
    setFault(null);
  };
  const stop = () => { setOn(false); setNow(null); };

  // حلقة الجلسة: كل 3 ثوانٍ نسحب النداء التالي ونعرضه بخط كبير ليُقرأ يدويا.
  useEffect(() => {
    if (!on) return;
    const tick = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const rows = await callNext(schoolId);
        const item = rows?.[0];
        if (!item) return;
        setNow(item);
        setFault(null);
        await playBeep();
        // نطق عربي 3 مرات (مثل announcer.ts على الويب) ثم تسجيل النتيجة تلقائيًا؛ عند الفشل يبقى النداء ظاهرًا للقراءة اليدوية.
        try {
          for (let i = 0; i < 3; i++) { await sayArabic(item.announce); if (i < 2) await new Promise((r) => setTimeout(r, 900)); }
          await callResult(item.id, "played", null);
          setNow(null); list.reload();
        } catch (e) { setFault(tr("wp10.CallsTab.8") + errorText(e) + tr("wp10.CallsTab.9")); }
      } catch (e) {
        setFault(tr("wp10.CallsTab.10") + errorText(e) + tr("wp10.CallsTab.11"));
      } finally {
        busy.current = false;
      }
    };
    const t = setInterval(() => { if (!now) void tick(); }, 3000);
    void tick();
    return () => clearInterval(t);
  }, [on, schoolId, playBeep, now]);

  const finish = async (item: CallRow, action: "played" | "failed") => {
    await run(
      () => callResult(item.id, action, action === "failed" ? tr("wp10.CallsTab.12") : null),
      action === "played" ? tr("wp10.CallsTab.13") : tr("wp10.CallsTab.14"),
      () => { setNow(null); list.reload(); },
    );
  };
  const act = async (id: string, action: "repeat" | "skip") => {
    await run(() => callResult(id, action), action === "repeat" ? tr("wp10.CallsTab.15") : tr("wp10.CallsTab.16"), list.reload);
  };

  return (
    <View style={st.gap}>
      <SCard>
        <View style={st.headMeta}>
          <Volume2 size={20} color={th.isDark ? th.x.link : th.s.primary} />
          <AppText weight="extrabold" color={th.s.ink} style={st.title}>{tr("wp10.CallsTab.17")}</AppText>
        </View>
        <AppText color={th.s.text2} style={[st.line, { marginTop: 6 }]}>
          {tr("wp10.CallsTab.18")}
        </AppText>
        <View style={[st.headMeta, { marginTop: 10 }]}>
          {!on ? <Button title={tr("wp10.CallsTab.19")} onPress={() => void start()} /> : <Button title={tr("wp10.CallsTab.20")} variant="secondary" onPress={stop} />}
          <AppText weight="bold" color={on ? th.c.primary : th.s.text2} style={st.line}>{on ? tr("wp10.CallsTab.21") : tr("wp10.CallsTab.22")}</AppText>
        </View>
        {now ? (
          <View style={st.nowCard} accessibilityLiveRegion="assertive">
            <AppText weight="extrabold" color={th.isDark ? th.x.link : th.s.primary} style={{ fontSize: 17, lineHeight: 26 }}>{tr("wp10.CallsTab.23")} {now.announce}</AppText>
            <StaffActions>
              <Button title={tr("wp10.CallsTab.24")} disabled={acting} onPress={() => void finish(now, "played")} />
              <Button title={tr("wp10.CallsTab.25")} variant="secondary" disabled={acting} onPress={() => void finish(now, "failed")} />
            </StaffActions>
          </View>
        ) : null}
        {fault ? (
          <View style={[st.headMeta, st.fault]} accessibilityRole="alert">
            <AlertTriangle size={16} color={dk(th, "#B3261E", "fg")} />
            <AppText color={dk(th, "#B3261E", "fg")} style={st.line}>{fault}</AppText>
          </View>
        ) : null}
      </SCard>
      {node}
      <SSection title={tr("wp10.CallsTab.26")} icon={Megaphone} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle={tr("wp10.CallsTab.27")} onRetry={list.reload} render={(c) => (
        <StaffRow key={c.id} icon={Megaphone} tone={CALL_TONE[c.status] ?? "muted"} title={c.announce}
          lines={[tr("wp10.CallsTab.28", { p0: hm(c.created_at), p1: c.attempts, p2: c.last_error ? ` • ${c.last_error}` : "" })]}
          chips={[{ label: CALL_STATUS_f()[c.status] ?? c.status, tone: CALL_TONE[c.status] ?? "muted" }]}>
          <StaffActions>
            {["played", "failed", "skipped"].includes(c.status) ? <Button title={tr("wp10.CallsTab.29")} variant="ghost" disabled={acting} onPress={() => void act(c.id, "repeat")} /> : null}
            {["queued", "failed"].includes(c.status) ? <Button title={tr("wp10.CallsTab.30")} variant="ghost" disabled={acting} onPress={() => void act(c.id, "skip")} /> : null}
          </StaffActions>
        </StaffRow>
      )} />
    </View>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  gap: { gap: 12 },
  headMeta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  nowCard: { marginTop: 12, gap: 10, borderRadius: 14, backgroundColor: dk(th, "#E9F5F0", "bg"), padding: 14 },
  fault: { marginTop: 10, borderWidth: 1, borderColor: dk(th, "#B3261E", "line"), borderRadius: 12, backgroundColor: dk(th, "#FBECEA", "bg"), padding: 10, alignItems: "flex-start" },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
