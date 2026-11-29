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
const sayArabic = (text: string) => new Promise<void>((resolve, reject) => {
  Speech.speak(text, { language: "ar-SA", rate: 0.85, onDone: () => resolve(), onStopped: () => resolve(), onError: (e) => reject(e instanceof Error ? e : new Error("خطأ في النطق")) });
});
const BEEP_WAV = require("../../../../assets/sounds/call-beep.wav");
const CALL_STATUS: Record<string, string> = { queued: "في الطابور", playing: "يُنادى الآن", played: "شُغّل", failed: "فشل التشغيل", skipped: "تخطّي", cancelled: "أُلغي" };
const CALL_TONE: Record<string, StaffTone> = { queued: "amber", playing: "blue", played: "mint", failed: "danger", skipped: "muted", cancelled: "muted" };

export const CallsTab: React.FC<{ schoolId: string; reloadKey: number }> = ({ schoolId, reloadKey }) => {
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
        } catch (e) { setFault("تعذّر النطق على هذا الجهاز: " + errorText(e) + " — اقرأ النداء يدويًا ثم أكّد النتيجة."); }
      } catch (e) {
        setFault("انقطع الاتصال بالخادم: " + errorText(e) + " — نادِ يدويًا من القائمة حتى يعود الاتصال.");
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
      () => callResult(item.id, action, action === "failed" ? "تعذّر النداء اليدوي" : null),
      action === "played" ? "سُجّل النداء" : "سُجّل تعذّر النداء",
      () => { setNow(null); list.reload(); },
    );
  };
  const act = async (id: string, action: "repeat" | "skip") => {
    await run(() => callResult(id, action), action === "repeat" ? "أُعيد النداء" : "تُخطّي النداء", list.reload);
  };

  return (
    <View style={st.gap}>
      <SCard>
        <View style={st.headMeta}>
          <Volume2 size={20} color="#0F5145" />
          <AppText weight="extrabold" color={T.ink} style={st.title}>شاشة النداء</AppText>
        </View>
        <AppText color={T.text2} style={[st.line, { marginTop: 6 }]}>
          شغّلها على الجهاز المتصل بالسماعات. يُنادى طالب واحد في كل مرة: اسمه وصفه ونقطة الاستلام فقط — دون سبب الاستئذان أو بيانات الأسرة. اقرأ النداء الظاهر بصوت واضح ثم أكّد النتيجة؛ نجاح النداء لا يثبت أن الطالب سمعه.
        </AppText>
        <View style={[st.headMeta, { marginTop: 10 }]}>
          {!on ? <Button title="بدء الجلسة واختبار الصوت" onPress={() => void start()} /> : <Button title="إيقاف الجلسة" variant="secondary" onPress={stop} />}
          <AppText weight="bold" color={on ? "#0F5145" : T.text2} style={st.line}>{on ? "الجلسة تعمل" : "متوقفة"}</AppText>
        </View>
        {now ? (
          <View style={st.nowCard} accessibilityLiveRegion="assertive">
            <AppText weight="extrabold" color="#0F5145" style={{ fontSize: 17, lineHeight: 26 }}>يُنادى الآن: {now.announce}</AppText>
            <StaffActions>
              <Button title="تم النداء" disabled={acting} onPress={() => void finish(now, "played")} />
              <Button title="تعذّر النداء" variant="secondary" disabled={acting} onPress={() => void finish(now, "failed")} />
            </StaffActions>
          </View>
        ) : null}
        {fault ? (
          <View style={[st.headMeta, st.fault]} accessibilityRole="alert">
            <AlertTriangle size={16} color="#B3261E" />
            <AppText color="#B3261E" style={st.line}>{fault}</AppText>
          </View>
        ) : null}
      </SCard>
      {node}
      <SSection title="نداءات اليوم" icon={Megaphone} />
      <StaffList loading={list.loading} error={list.error} rows={list.data} emptyTitle="لا توجد نداءات اليوم" onRetry={list.reload} render={(c) => (
        <StaffRow key={c.id} icon={Megaphone} tone={CALL_TONE[c.status] ?? "muted"} title={c.announce}
          lines={[`⁦${hm(c.created_at)}⁩ • محاولات ⁦${c.attempts}⁩${c.last_error ? ` • ${c.last_error}` : ""}`]}
          chips={[{ label: CALL_STATUS[c.status] ?? c.status, tone: CALL_TONE[c.status] ?? "muted" }]}>
          <StaffActions>
            {["played", "failed", "skipped"].includes(c.status) ? <Button title="إعادة النداء" variant="ghost" disabled={acting} onPress={() => void act(c.id, "repeat")} /> : null}
            {["queued", "failed"].includes(c.status) ? <Button title="تخطٍّ" variant="ghost" disabled={acting} onPress={() => void act(c.id, "skip")} /> : null}
          </StaffActions>
        </StaffRow>
      )} />
    </View>
  );
};

const st = StyleSheet.create({
  gap: { gap: 12 },
  headMeta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  title: { fontSize: 14.5, lineHeight: 22 },
  line: { fontSize: 12.5, lineHeight: 19 },
  nowCard: { marginTop: 12, gap: 10, borderRadius: 14, backgroundColor: "#E9F5F0", padding: 14 },
  fault: { marginTop: 10, borderWidth: 1, borderColor: "#B3261E", borderRadius: 12, backgroundColor: "#FBECEA", padding: 10, alignItems: "flex-start" },
});
