import { ChevronNext, ChevronPrev } from "../i18n/rtl";
import React, { useEffect, useRef, useState } from "react";
import { BackHandler, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Briefcase, CircleHelp, ExternalLink, GraduationCap, IdCard, Info, Lock, Pencil, Send, ShieldCheck, Smartphone, Clock, Users } from "../lib/icons";
import { OtpCodeInput } from "../components/OtpCodeInput";
import { FadeIn } from "../components/FadeIn";
import { AppText, Button, Notice } from "../components/ui";
import { E, EntryField, EntryScreen, GradButton, GradTile, HeroCard, RoleTabs } from "../components/entry/EntryKit";
import { CONFIG } from "../config";
import { digitsOnly, isValidNationalId, RESEND_SECONDS } from "../lib/identity";
import { loginErrorMessage, requestIdCode, studentSignIn, verifyIdCode } from "../api/auth";
import { useT } from "../i18n";

import { t as tr } from "../i18n";
import { useTheme, ThemedStatusBar, type Theme } from "../theme/ThemeProvider";
import { dk } from "../theme/dk";

type AccountEntry = "student" | "guardian" | "staff";
const TABS: { key: AccountEntry; labelKey: string; icon: typeof Users }[] = [
  { key: "student", labelKey: "login.student", icon: GraduationCap },
  { key: "guardian", labelKey: "login.guardian", icon: Users },
  { key: "staff", labelKey: "login.staff", icon: Briefcase },
];

export const LoginScreen: React.FC = () => {
  const th = useTheme(); const st = use_st(th);
  const t = useT();
  const [entry, setEntry] = useState<AccountEntry>("guardian");
  const [otp, setOtp] = useState<{ nid: string; id: string; masked: string } | null>(null);
  const insets = useSafeAreaInsets();
  const showLoginForms = CONFIG.idLoginEnabled || CONFIG.loginDesignPreviewEnabled;

  useEffect(() => {
    if (!otp) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setOtp(null); return true; });
    return () => sub.remove();
  }, [otp]);

  if (otp) return <OtpStep portal={entry === "staff" ? "staff" : "guardian"} state={otp} onBack={() => setOtp(null)} onResent={(id, masked) => setOtp({ ...otp, id, masked })} />;

  const student = entry === "student";
  return (
    <EntryScreen>
      <KeyboardAvoidingView style={st.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ThemedStatusBar />
        <ScrollView style={st.flex} contentContainerStyle={[st.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <HeroCard>
            <View style={st.brandRow}>
              <GradTile icon={GraduationCap} />
              <View style={st.flex}>
                <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={st.brand}>{t("login.brand")}</AppText>
                <AppText variant="caption" color={dk(th, "#6B7F79", "fg")}>{t("login.tagline")}</AppText>
              </View>
            </View>
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={st.hello}>{student ? t("login.helloStudent") : t("login.hello")}</AppText>
            <AppText color={dk(th, "#6B7F79", "fg")} style={st.helloSub}>{student ? t("login.subStudent") : t("login.sub")}</AppText>
          </HeroCard>

          <View style={st.card}>
            <RoleTabs items={TABS.map((x) => ({ ...x, label: t(x.labelKey) }))} value={entry} onChange={setEntry} />
            <FadeIn key={entry} style={st.gap}>
              {!showLoginForms ? <IdLoginUnavailable /> : (
                <>
                  {CONFIG.loginDesignPreviewEnabled && !CONFIG.idLoginEnabled ? <Notice tone="warning" title={tr("wp10.LoginScreen.1")}>{tr("wp10.LoginScreen.2")}</Notice> : null}
                  {student ? (CONFIG.studentLoginEnabled ? <StudentForm key="student" /> : <Notice tone="warning" title={t("login.studentPaused")}>{t("login.studentPausedMsg")}</Notice>) : <CodeStart key={entry} portal={entry === "staff" ? "staff" : "guardian"} onSent={setOtp} />}
                </>
              )}
            </FadeIn>
          </View>

          <View style={st.footer}>
            <View style={st.helpRow}>
              <CircleHelp size={20} color={dk(th, "#6B7F79", "fg")} />
              <AppText variant="caption" color={dk(th, "#6B7F79", "fg")}>{t("login.help")} <AppText variant="caption" weight="bold" color={th.isDark ? th.x.link : th.s.primary}>{t("login.contactSchool")}</AppText></AppText>
            </View>
            <AppText variant="micro" color={dk(th, "#8A9A94", "fg")} align="center">
              {t("login.agree")}{" "}
              <AppText variant="micro" weight="bold" color={th.isDark ? th.x.link : th.s.primary} style={st.underline} onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/privacy`)} accessibilityRole="link">{t("login.privacy")}</AppText>
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </EntryScreen>
  );
};

/** يبقى المسار الحقيقي معطلًا حتى قبول اختبارات الدخول؛ لا يستبدل حارس الإعداد. */
const IdLoginUnavailable: React.FC = () => {
  const th = useTheme(); const st = use_st(th); const t = useT(); return (
  <View style={st.gap}>
    <Notice tone="warning" title={t("login.unavailable")}>
      {t("login.unavailableMsg")}
    </Notice>
    <Button title={t("login.openPlatform")} variant="secondary" icon={ExternalLink} onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/auth`)} />
  </View>
  );
};

/** الخطوة الأولى لولي الأمر والكادر: رقم الهوية ثم إرسال الرمز. */
const CodeStart: React.FC<{ portal: "guardian" | "staff"; onSent: (s: { nid: string; id: string; masked: string }) => void }> = ({ portal, onSent }) => {
  const th = useTheme(); const st = use_st(th);
  const t = useT();
  const [nid, setNid] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function send() {
    if (!CONFIG.idLoginEnabled) return;
    setBusy(true); setMsg(null);
    try { const r = await requestIdCode(nid, portal); onSent({ nid, id: r.challenge, masked: r.masked }); }
    catch (e) { setMsg(loginErrorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <View style={st.gap}>
      <EntryField label={t("login.nid")} icon={IdCard} value={nid} onChangeText={(v) => setNid(digitsOnly(v))} keyboardType="number-pad" maxLength={10} autoComplete="off" returnKeyType="send" onSubmitEditing={() => isValidNationalId(nid) && void send()} placeholder="1xxxxxxxxx" hint={t("login.nidHint")} hintIcon={Smartphone} error={nid.length === 10 && !isValidNationalId(nid) ? t("login.nidError") : null} />
      {msg ? <Notice tone="error">{msg}</Notice> : null}
      <GradButton title={t("login.sendCode")} icon={Send} onPress={send} loading={busy} disabled={!CONFIG.idLoginEnabled || !isValidNationalId(nid)} />
    </View>
  );
};

const StudentForm: React.FC = () => {
  const th = useTheme(); const st = use_st(th);
  const t = useT();
  const [nid, setNid] = useState("");
  const [no, setNo] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const noRef = useRef<TextInput>(null);
  async function go() {
    if (!CONFIG.studentLoginEnabled) return;
    setBusy(true); setMsg(null);
    try { await studentSignIn(nid, no); } catch (e) { setMsg(loginErrorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <View style={st.gap}>
      <EntryField label={t("login.nid")} icon={IdCard} value={nid} onChangeText={(v) => setNid(digitsOnly(v))} keyboardType="number-pad" maxLength={10} autoComplete="off" returnKeyType="next" onSubmitEditing={() => noRef.current?.focus()} placeholder="1xxxxxxxxx" error={nid.length === 10 && !isValidNationalId(nid) ? t("login.nidError") : null} />
      <EntryField ref={noRef} label={t("login.studentNo")} icon={GraduationCap} value={no} onChangeText={(v) => setNo(v.slice(0, 40))} maxLength={40} autoCapitalize="none" autoCorrect={false} returnKeyType="go" onSubmitEditing={() => isValidNationalId(nid) && no.trim() && void go()} hint={t("login.noOtp")} hintIcon={Info} />
      {msg ? <Notice tone="error">{msg}</Notice> : null}
      <GradButton title={t("login.signIn")} icon={Lock} onPress={go} loading={busy} disabled={!CONFIG.studentLoginEnabled || !isValidNationalId(nid) || !no.trim()} />
    </View>
  );
};

const pad = (n: number) => String(n).padStart(2, "0");

/** الخطوة الثانية: إدخال الرمز المرسل. */
export const OtpStep: React.FC<{ initialCode?: string; initialLeft?: number; portal: "guardian" | "staff"; state: { nid: string; id: string; masked: string }; onBack: () => void; onResent: (id: string, masked: string) => void }> = ({ portal, state, onBack, onResent, initialCode = "", initialLeft = RESEND_SECONDS }) => {
  const th = useTheme(); const st = use_st(th);
  const t = useT();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [left, setLeft] = useState(initialLeft);
  const codeRef = useRef<TextInput>(null);
  useEffect(() => { setTimeout(() => codeRef.current?.focus(), 250); }, []);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  async function resend() {
    setBusy("send"); setMsg(null);
    try { const r = await requestIdCode(state.nid, portal); onResent(r.challenge, r.masked); setCode(""); setLeft(RESEND_SECONDS); }
    catch (e) { setMsg(loginErrorMessage(e)); } finally { setBusy(null); }
  }
  async function verify(value = code) {
    if (!CONFIG.idLoginEnabled) return;
    setBusy("verify"); setMsg(null);
    try { await verifyIdCode(state.id, value, portal); } catch (e) { setMsg(loginErrorMessage(e)); } finally { setBusy(null); }
  }
  return (
    <EntryScreen>
      <KeyboardAvoidingView style={st.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ThemedStatusBar />
        <ScrollView style={st.flex} contentContainerStyle={[st.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={st.topRow}>
            <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t("common.back")} style={({ pressed }) => [st.back, pressed && { opacity: 0.8 }]}><ChevronPrev size={22} color={dk(th, "#0F2A25", "fg")} /></Pressable>
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={st.stepTitle}>{t("login.verifyTitle")}</AppText>
          </View>
          <View style={st.stepsHead}>
            <AppText variant="caption" weight="bold" color={dk(th, "#0F2A25", "fg")}>{t("login.step2")}</AppText>
            <AppText variant="caption" color={dk(th, "#6B7F79", "fg")}>{t("login.code")}</AppText>
          </View>
          <View style={st.bars}><View style={st.bar} /><View style={st.bar} /></View>

          <HeroCard align="center">
            <View style={st.shield}><ShieldCheck size={30} color={th.isDark ? th.x.link : th.s.primary} strokeWidth={2} /></View>
            <AppText weight="extrabold" color={dk(th, "#0F2A25", "fg")} style={st.otpTitle}>{t("login.enterCode")}</AppText>
            <AppText variant="caption" color={dk(th, "#6B7F79", "fg")} align="center">{t("login.codeSent")}</AppText>
            <AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={st.masked}>{`••••••  ${state.masked.replace(/•/g, "")}`}</AppText>
          </HeroCard>

          <OtpCodeInput ref={codeRef} value={code} onChangeText={(v) => { const c = digitsOnly(v, 6); setCode(c); if (c.length === 6 && busy === null && CONFIG.idLoginEnabled) void verify(c); }} />
          {msg ? <Notice tone="error">{msg}</Notice> : null}

          <View style={st.resend}>
            <View style={st.clockTile}><Clock size={24} color={th.s.amberText} strokeWidth={2} /></View>
            <View style={st.flex}>
              <AppText weight="bold" color={dk(th, "#0F2A25", "fg")} style={st.resendTitle}>{t("login.resend")}</AppText>
              <AppText variant="caption" color={dk(th, "#6B7F79", "fg")}>{left > 0 ? t("login.resendAfter") : t("login.resendNow")}</AppText>
            </View>
            {left > 0 ? (
              <View style={st.timer}><AppText weight="bold" color={th.s.amberText} style={st.timerText}>{`${pad(Math.floor(left / 60))}:${pad(left % 60)}`}</AppText></View>
            ) : (
              <Pressable onPress={resend} disabled={busy !== null} accessibilityRole="button" accessibilityLabel={t("login.resend")} style={st.timer}><AppText weight="bold" color={th.s.amberText} style={st.timerText}>{t("login.send")}</AppText></Pressable>
            )}
          </View>

          <GradButton title={t("login.confirm")} onPress={() => void verify()} loading={busy === "verify"} disabled={!CONFIG.idLoginEnabled || code.length !== 6 || busy === "send"} />
          <Pressable onPress={onBack} accessibilityRole="button" style={st.editRow}>
            <Pencil size={18} color={th.isDark ? th.x.link : th.s.primary} />
            <AppText weight="bold" color={th.isDark ? th.x.link : th.s.primary}>{t("login.editNid")}</AppText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </EntryScreen>
  );
};

const mk_st = (th: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 18, width: "100%", maxWidth: 560, alignSelf: "center", flexGrow: 1 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 14 },
  brand: { fontSize: 34, lineHeight: 48 },
  hello: { fontSize: 25, lineHeight: 38 },
  helloSub: { fontSize: 14.5, lineHeight: 22 },
  card: { backgroundColor: th.s.surface, borderRadius: 28, padding: 18, gap: 18, borderWidth: 1, borderColor: dk(th, "#E4EEE9", "line"), shadowColor: "#0F5145", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 20, elevation: 4 },
  gap: { gap: 16 },
  footer: { marginTop: "auto", gap: 14, alignItems: "center", paddingTop: 40 },
  helpRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  underline: { textDecorationLine: "underline" },
  topRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  back: { width: 46, height: 46, borderRadius: 18, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center", shadowColor: "#0F5145", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3 },
  stepTitle: { fontSize: 24, lineHeight: 36 },
  stepsHead: { flexDirection: "row", justifyContent: "space-between" },
  bars: { flexDirection: "row", gap: 8 },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: E.gradA },
  shield: { width: 60, height: 60, borderRadius: 20, backgroundColor: th.s.surface, alignItems: "center", justifyContent: "center", shadowColor: "#0F5145", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 3, marginBottom: 6 },
  otpTitle: { fontSize: 22, lineHeight: 34 },
  masked: { fontSize: 15, lineHeight: 24, writingDirection: "ltr" },
  resend: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: th.s.surface, borderRadius: 24, padding: 14, borderWidth: 1, borderColor: dk(th, "#E4EEE9", "line") },
  clockTile: { width: 50, height: 50, borderRadius: 18, backgroundColor: dk(th, "#FFEBD3", "bg"), alignItems: "center", justifyContent: "center" },
  resendTitle: { fontSize: 16, lineHeight: 24 },
  timer: { backgroundColor: dk(th, "#FFEBD3", "bg"), borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8 },
  timerText: { fontSize: 16, lineHeight: 22 },
  editRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 8 },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
