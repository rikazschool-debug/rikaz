import React, { useEffect, useRef, useState } from "react";
import { BackHandler, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Briefcase, ChevronRight, CircleHelp, ExternalLink, GraduationCap, IdCard, Info, Lock, Pencil, Send, ShieldCheck, Smartphone, Clock, Users } from "lucide-react-native";
import { OtpCodeInput } from "../components/OtpCodeInput";
import { FadeIn } from "../components/FadeIn";
import { AppText, Button, Notice } from "../components/ui";
import { E, EntryField, EntryScreen, GradButton, GradTile, HeroCard, RoleTabs } from "../components/entry/EntryKit";
import { CONFIG } from "../config";
import { digitsOnly, isValidNationalId, RESEND_SECONDS } from "../lib/identity";
import { loginErrorMessage, requestIdCode, studentSignIn, verifyIdCode } from "../api/auth";

type AccountEntry = "student" | "guardian" | "staff";
const TABS: { key: AccountEntry; label: string; icon: typeof Users }[] = [
  { key: "student", label: "طالب", icon: GraduationCap },
  { key: "guardian", label: "ولي أمر", icon: Users },
  { key: "staff", label: "الكادر", icon: Briefcase },
];

export const LoginScreen: React.FC = () => {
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
        <StatusBar style="dark" />
        <ScrollView style={st.flex} contentContainerStyle={[st.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <HeroCard>
            <View style={st.brandRow}>
              <GradTile icon={GraduationCap} />
              <View style={st.flex}>
                <AppText weight="extrabold" color={E.ink} style={st.brand}>ركاز</AppText>
                <AppText variant="caption" color={E.text2}>منصة المدرسة الذكية</AppText>
              </View>
            </View>
            <AppText weight="extrabold" color={E.ink} style={st.hello}>{student ? "أهلاً بك يا بطل" : "أهلاً بك في ركاز"}</AppText>
            <AppText color={E.text2} style={st.helloSub}>{student ? "سجّل دخولك برقم الهوية ورقم الطالب" : "سجّل دخولك للمتابعة"}</AppText>
          </HeroCard>

          <View style={st.card}>
            <RoleTabs items={TABS} value={entry} onChange={setEntry} />
            <FadeIn key={entry} style={st.gap}>
              {!showLoginForms ? <IdLoginUnavailable /> : (
                <>
                  {CONFIG.loginDesignPreviewEnabled && !CONFIG.idLoginEnabled ? <Notice tone="warning" title="معاينة تصميم فقط">أزرار الدخول وإرسال الرمز معطّلة حتى اكتمال اختبار الدخول.</Notice> : null}
                  {student ? (CONFIG.studentLoginEnabled ? <StudentForm key="student" /> : <Notice tone="warning" title="دخول الطالب متوقف مؤقتًا">يمكنك الدخول من منصة ركاز على الويب إلى حين تفعيله في التطبيق.</Notice>) : <CodeStart key={entry} portal={entry === "staff" ? "staff" : "guardian"} onSent={setOtp} />}
                </>
              )}
            </FadeIn>
          </View>

          <View style={st.footer}>
            <View style={st.helpRow}>
              <CircleHelp size={20} color={E.text2} />
              <AppText variant="caption" color={E.text2}>تحتاج مساعدة؟ <AppText variant="caption" weight="bold" color={E.primary}>تواصل مع إدارة المدرسة</AppText></AppText>
            </View>
            <AppText variant="micro" color={E.muted} align="center">
              بالمتابعة فإنك توافق على{" "}
              <AppText variant="micro" weight="bold" color={E.primary} style={st.underline} onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/privacy`)} accessibilityRole="link">سياسة الخصوصية</AppText>
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </EntryScreen>
  );
};

/** يبقى المسار الحقيقي معطلًا حتى قبول اختبارات الدخول؛ لا يستبدل حارس الإعداد. */
const IdLoginUnavailable: React.FC = () => (
  <View style={st.gap}>
    <Notice tone="warning" title="الدخول من التطبيق متوقف مؤقتًا">
      خدمات الدخول منشورة، ويظل التطبيق مغلقًا حتى قبول اختبار الطالب وولي الأمر. يمكنك الدخول من منصة ركاز على الويب.
    </Notice>
    <Button title="فتح منصة ركاز" variant="secondary" icon={ExternalLink} onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/auth`)} />
  </View>
);

/** الخطوة الأولى لولي الأمر والكادر: رقم الهوية ثم إرسال الرمز. */
const CodeStart: React.FC<{ portal: "guardian" | "staff"; onSent: (s: { nid: string; id: string; masked: string }) => void }> = ({ portal, onSent }) => {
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
      <EntryField label="رقم الهوية الوطنية" icon={IdCard} value={nid} onChangeText={(v) => setNid(digitsOnly(v))} keyboardType="number-pad" maxLength={10} autoComplete="off" returnKeyType="send" onSubmitEditing={() => isValidNationalId(nid) && void send()} placeholder="1xxxxxxxxx" hint="سيصلك رمز التحقق على الجوال المرتبط بالهوية" hintIcon={Smartphone} error={nid.length === 10 && !isValidNationalId(nid) ? "تحقق من رقم الهوية أو الإقامة" : null} />
      {msg ? <Notice tone="error">{msg}</Notice> : null}
      <GradButton title="إرسال رمز التحقق" icon={Send} onPress={send} loading={busy} disabled={!CONFIG.idLoginEnabled || !isValidNationalId(nid)} />
    </View>
  );
};

const StudentForm: React.FC = () => {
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
      <EntryField label="رقم الهوية الوطنية" icon={IdCard} value={nid} onChangeText={(v) => setNid(digitsOnly(v))} keyboardType="number-pad" maxLength={10} autoComplete="off" returnKeyType="next" onSubmitEditing={() => noRef.current?.focus()} placeholder="1xxxxxxxxx" error={nid.length === 10 && !isValidNationalId(nid) ? "تحقق من رقم الهوية أو الإقامة" : null} />
      <EntryField ref={noRef} label="رقم الطالب" icon={GraduationCap} value={no} onChangeText={(v) => setNo(v.slice(0, 40))} maxLength={40} autoCapitalize="none" autoCorrect={false} returnKeyType="go" onSubmitEditing={() => isValidNationalId(nid) && no.trim() && void go()} hint="لا يحتاج الطالب إلى رمز تحقق" hintIcon={Info} />
      {msg ? <Notice tone="error">{msg}</Notice> : null}
      <GradButton title="تسجيل الدخول" icon={Lock} onPress={go} loading={busy} disabled={!CONFIG.studentLoginEnabled || !isValidNationalId(nid) || !no.trim()} />
    </View>
  );
};

const pad = (n: number) => String(n).padStart(2, "0");

/** الخطوة الثانية: إدخال الرمز المرسل. */
export const OtpStep: React.FC<{ initialCode?: string; initialLeft?: number; portal: "guardian" | "staff"; state: { nid: string; id: string; masked: string }; onBack: () => void; onResent: (id: string, masked: string) => void }> = ({ portal, state, onBack, onResent, initialCode = "", initialLeft = RESEND_SECONDS }) => {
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
        <StatusBar style="dark" />
        <ScrollView style={st.flex} contentContainerStyle={[st.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={st.topRow}>
            <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="رجوع" style={({ pressed }) => [st.back, pressed && { opacity: 0.8 }]}><ChevronRight size={22} color={E.ink} /></Pressable>
            <AppText weight="extrabold" color={E.ink} style={st.stepTitle}>التحقق من الهوية</AppText>
          </View>
          <View style={st.stepsHead}>
            <AppText variant="caption" weight="bold" color={E.ink}>الخطوة 2 من 2</AppText>
            <AppText variant="caption" color={E.text2}>رمز التحقق</AppText>
          </View>
          <View style={st.bars}><View style={st.bar} /><View style={st.bar} /></View>

          <HeroCard align="center">
            <View style={st.shield}><ShieldCheck size={30} color={E.primary} strokeWidth={2} /></View>
            <AppText weight="extrabold" color={E.ink} style={st.otpTitle}>أدخل رمز التحقق</AppText>
            <AppText variant="caption" color={E.text2} align="center">أرسلنا رمزاً من 6 أرقام إلى الجوال المرتبط بالهوية</AppText>
            <AppText weight="bold" color={E.ink} style={st.masked}>{`••••••  ${state.masked.replace(/•/g, "")}`}</AppText>
          </HeroCard>

          <OtpCodeInput ref={codeRef} value={code} onChangeText={(v) => { const c = digitsOnly(v, 6); setCode(c); if (c.length === 6 && busy === null && CONFIG.idLoginEnabled) void verify(c); }} />
          {msg ? <Notice tone="error">{msg}</Notice> : null}

          <View style={st.resend}>
            <View style={st.clockTile}><Clock size={24} color={E.amber} strokeWidth={2} /></View>
            <View style={st.flex}>
              <AppText weight="bold" color={E.ink} style={st.resendTitle}>إعادة إرسال الرمز</AppText>
              <AppText variant="caption" color={E.text2}>{left > 0 ? "يمكنك طلب رمز جديد بعد" : "يمكنك الآن طلب رمز جديد"}</AppText>
            </View>
            {left > 0 ? (
              <View style={st.timer}><AppText weight="bold" color={E.amber} style={st.timerText}>{`${pad(Math.floor(left / 60))}:${pad(left % 60)}`}</AppText></View>
            ) : (
              <Pressable onPress={resend} disabled={busy !== null} accessibilityRole="button" accessibilityLabel="إعادة إرسال الرمز" style={st.timer}><AppText weight="bold" color={E.amber} style={st.timerText}>إرسال</AppText></Pressable>
            )}
          </View>

          <GradButton title="تأكيد ومتابعة" onPress={() => void verify()} loading={busy === "verify"} disabled={!CONFIG.idLoginEnabled || code.length !== 6 || busy === "send"} />
          <Pressable onPress={onBack} accessibilityRole="button" style={st.editRow}>
            <Pencil size={18} color={E.primary} />
            <AppText weight="bold" color={E.primary}>تعديل رقم الهوية</AppText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </EntryScreen>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 18, width: "100%", maxWidth: 560, alignSelf: "center", flexGrow: 1 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 14 },
  brand: { fontSize: 34, lineHeight: 48 },
  hello: { fontSize: 25, lineHeight: 38 },
  helloSub: { fontSize: 14.5, lineHeight: 22 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 28, padding: 18, gap: 18, borderWidth: 1, borderColor: "#E4EEE9", shadowColor: "#0F5145", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 20, elevation: 4 },
  gap: { gap: 16 },
  footer: { marginTop: "auto", gap: 14, alignItems: "center", paddingTop: 40 },
  helpRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  underline: { textDecorationLine: "underline" },
  topRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  back: { width: 46, height: 46, borderRadius: 18, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#0F5145", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3 },
  stepTitle: { fontSize: 24, lineHeight: 36 },
  stepsHead: { flexDirection: "row", justifyContent: "space-between" },
  bars: { flexDirection: "row", gap: 8 },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: E.gradA },
  shield: { width: 60, height: 60, borderRadius: 20, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#0F5145", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 3, marginBottom: 6 },
  otpTitle: { fontSize: 22, lineHeight: 34 },
  masked: { fontSize: 15, lineHeight: 24, writingDirection: "ltr" },
  resend: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#FFFFFF", borderRadius: 24, padding: 14, borderWidth: 1, borderColor: "#E4EEE9" },
  clockTile: { width: 50, height: 50, borderRadius: 18, backgroundColor: E.amberWash, alignItems: "center", justifyContent: "center" },
  resendTitle: { fontSize: 16, lineHeight: 24 },
  timer: { backgroundColor: E.amberWash, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8 },
  timerText: { fontSize: 16, lineHeight: 22 },
  editRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 8 },
});
