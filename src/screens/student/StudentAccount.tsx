import React, { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { LogoutButton, PrivacyRows, VersionLine } from "../../components/guardian/GKit";
import { BadgeCheck, BookOpen, CircleCheck, ShieldCheck, Users, ExternalLink, GraduationCap, Home, IdCard, Lock, Mail, Repeat, UserRound, type LucideIcon } from "../../lib/icons";
import { AppText, Button, Notice } from "../../components/ui";
import { openSection, WEB_HINT } from "../../components/StudentKit";
import { SBadge, SScreen, SSection } from "../../components/student/SKit";
import { useAuth } from "../../hooks/useAuth";
import { maskNationalId, maskPhone } from "../../lib/mask";
import { displayableEmail } from "../../lib/identity";
import { useStudentProfile } from "./useStudentProfile";
import { fetchAttendance, fetchMyStudentId, fetchResults } from "../../api/student";
import { riyadhToday } from "../../lib/studentData";
import { Avatar } from "../../components/Avatar";
import { useLoad } from "../../hooks/useLoad";
import type { MyProfile } from "../../api/profile";
import { R, S, SHADOW } from "../../theme/student";
import { SPACING } from "../../theme/tokens";
import { useT } from "../../i18n";
import { ChevronNext } from "../../i18n/rtl";

const CHIPS = [{ bg: "#DDF1EB", fg: "#0F5145" }, { bg: "#E6EEFF", fg: "#2F5BD3" }, { bg: "#EDE4FB", fg: "#7A3FD6" }, { bg: "#DDF3E8", fg: "#17855E" }];
const InfoRow: React.FC<{ icon: LucideIcon; label: string; value: string | null | undefined; ltr?: boolean; end?: React.ReactNode; i?: number; pending?: boolean }> = ({ icon: Icon, label, value, ltr, end, i = 0, pending }) => {
  const t = useT();
  const c = CHIPS[i % CHIPS.length]!;
  return (
    <View style={[styles.info, i > 0 && styles.infoLine]} accessible accessibilityLabel={`${label}: ${value || (pending ? t("common.loading") : t("common.notRegistered"))}`}>
      <View style={[styles.infoWell, { backgroundColor: c.bg }]}><Icon size={22} color={c.fg} /></View>
      <View style={styles.flex}>
        <AppText weight="extrabold" color="#0F2A25" style={{ fontSize: 16, lineHeight: 24 }}>{label}</AppText>
        {value ? <AppText color="#6B7F79" style={[{ fontSize: 13.5, lineHeight: 20 }, ltr ? styles.ltr : undefined]} numberOfLines={2}>{value}</AppText> : null}
      </View>
      {end}
      {!value && pending ? <AppText color="#9AABA6" style={{ fontSize: 12.5, lineHeight: 18 }}>{t("common.loading")}</AppText> : null}
      {!value && !pending ? <View style={styles.missing}><AppText weight="bold" color="#C46A0A" style={{ fontSize: 12.5, lineHeight: 18 }}>{t("common.notRegistered")}</AppText></View> : null}
    </View>
  );
};

const ActionRow: React.FC<{ icon: LucideIcon; title: string; subtitle?: string; onPress: () => void; web?: boolean; tone?: "mint" | "blue" }> = ({ icon: Icon, title, subtitle, onPress, web, tone = "mint" }) => (
  <Pressable onPress={onPress} accessibilityRole={web ? "link" : "button"} accessibilityLabel={subtitle ? `${title}، ${subtitle}` : title} accessibilityHint={web ? WEB_HINT : undefined}
    style={({ pressed }) => [styles.action, pressed && { backgroundColor: S.mint }]}>
    <View style={[styles.actionWell, tone === "blue" && { backgroundColor: S.blueWash }]}><Icon size={22} color={tone === "blue" ? "#1E3A8A" : S.primary} /></View>
    <View style={styles.flex}>
      <AppText variant="bodyStrong" weight="bold" color={S.ink}>{title}</AppText>
      {subtitle ? <AppText variant="caption" color={S.text2} numberOfLines={2}>{subtitle}</AppText> : null}
    </View>
    {web ? <ExternalLink size={18} color={S.muted} /> : <ChevronNext size={20} color={S.muted} />}
  </Pressable>
);

/** بطاقة الطالب الداكنة: الاسم والصف ثم نسبتا الحضور والمعدل عند توفرهما. */
const HeroCard: React.FC<{ name: string; subtitle: string; attendancePct: number | null; gpa: number | null }> = ({ name, subtitle, attendancePct, gpa }) => {
  const t = useT();
  return (
  <View style={styles.heroCard}>
    <View pointerEvents="none" style={styles.heroCircA} />
    <View pointerEvents="none" style={styles.heroCircB} />
    <View style={styles.heroTop}>
      <View style={styles.heroAvatar}><Avatar name={name} size={84} bg="#FFFFFF" fg="#0F5145" fontSize={44} editable /></View>
      <View style={styles.flex}>
        <AppText weight="extrabold" color="#FFFFFF" numberOfLines={2} style={{ fontSize: 22, lineHeight: 30 }}>{name}</AppText>
        <AppText color="#BFD8CF" numberOfLines={2} style={{ fontSize: 13, lineHeight: 19 }}>{subtitle}</AppText>
        <View style={styles.heroBadge}><ShieldCheck size={14} color="#0F5145" /><AppText weight="bold" color="#0F5145" style={{ fontSize: 13, lineHeight: 18 }}>{t("common.student")}</AppText></View>
      </View>
    </View>
    {attendancePct !== null || gpa !== null ? (
      <View style={styles.heroStats}>
        {gpa !== null ? (
          <View style={styles.heroStat} accessible accessibilityLabel={`${t("account.gpa")}: ${gpa}%`}>
            <View style={styles.heroStatChip}><BookOpen size={20} color="#BFE3D8" /></View>
            <AppText color="#BFD8CF" style={{ fontSize: 12, lineHeight: 18 }}>{t("account.gpa")}</AppText>
            <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 26, lineHeight: 34 }}>{`${gpa.toFixed(1)}%`}</AppText>
          </View>
        ) : null}
        {attendancePct !== null ? (
          <View style={styles.heroStat} accessible accessibilityLabel={`${t("account.attendanceRate")}: ${attendancePct}%`}>
            <View style={styles.heroStatChip}><CircleCheck size={20} color="#BFE3D8" /></View>
            <AppText color="#BFD8CF" style={{ fontSize: 12, lineHeight: 18 }}>{t("account.attendanceRate")}</AppText>
            <AppText weight="extrabold" color="#FFFFFF" style={{ fontSize: 26, lineHeight: 34 }}>{`${attendancePct}%`}</AppText>
          </View>
        ) : null}
      </View>
    ) : null}
  </View>
  );
};

/** حسابي للطالب: الحقول نفسها في الملف الشخصي بالمنصة (قراءة فقط). */
export const StudentAccount: React.FC<{ onSwitch: () => void; preview?: { profile: MyProfile | null; attendancePct: number | null; gpa: number | null; school?: string; subjects?: number } }> = ({ onSwitch, preview }) => {
  const t = useT();
  const { fullName, active, contexts, signOut } = useAuth();
  const { profile: loadedProfile, failed } = useStudentProfile();
  const sid = useLoad(() => (preview || !active?.schoolId ? Promise.resolve(null) : fetchMyStudentId(active.schoolId)), [active?.schoolId, preview]);
  const att = useLoad(() => (sid.data ? fetchAttendance(sid.data, `${riyadhToday().slice(0, 8)}01`, riyadhToday()) : Promise.resolve(null)), [sid.data]);
  const res = useLoad(() => (sid.data && active?.schoolId ? fetchResults(active.schoolId, sid.data) : Promise.resolve([])), [sid.data, active?.schoolId]);
  const attRows = att.data?.rows ?? [];
  const present = attRows.filter((r) => r.status === "present" || r.status === "late").length;
  const liveAttendance = attRows.length ? Math.round((100 * present) / attRows.length) : null;
  const graded = (res.data ?? []).filter((r) => r.total !== null && r.max_total);
  const liveGpa = graded.length ? graded.reduce((sum, r) => sum + (100 * (r.total ?? 0)) / (r.max_total || 100), 0) / graded.length : null;
  const profile = preview ? preview.profile : loadedProfile;
  const pending = !preview && !loadedProfile && !failed;
  const school = preview?.school ?? active?.schoolName;
  const attendancePct = preview ? preview.attendancePct : liveAttendance;
  const gpa = preview ? preview.gpa : liveGpa;
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const name = profile?.full_name || fullName;
  const email = displayableEmail(profile?.email ?? undefined);

  async function doSignOut() {
    setBusy(true);
    setSignOutFailed(false);
    if (!(await signOut())) setSignOutFailed(true);
    setBusy(false);
  }
  function askSignOut() {
    if (Platform.OS === "web") return setConfirm(true);
    Alert.alert(t("account.signOut"), t("account.signOutMsg"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("account.signOut"), style: "destructive", onPress: () => void doSignOut() },
    ]);
  }

  return (
    <SScreen>
      <HeroCard name={name || t("account.studentDefault")} subtitle={[t("account.studentRole"), profile?.section, school].filter(Boolean).join(" · ")} attendancePct={attendancePct} gpa={gpa} />

      <SSection title={t("account.studentData")} />
      {failed ? <Notice tone="warning">{t("account.loadFailed")}</Notice> : null}
      <View style={styles.panel}>
        <InfoRow pending={pending} icon={IdCard} i={0} label={t("account.nationalId")} value={maskNationalId(profile?.national_id)} ltr />
        <InfoRow pending={pending} icon={Home} i={1} label={t("account.school")} value={school || null} />
        <InfoRow pending={pending} icon={Users} i={2} label={t("account.gradeSection")} value={[profile?.section, (preview?.subjects ?? res.data?.length) ? t("account.subjects", { n: preview?.subjects ?? res.data?.length ?? 0 }) : null].filter(Boolean).join(" · ") || null} />
      </View>

      {contexts.length > 1 ? (
        <>
          <SSection title={t("account.roleGroup")} />
          <View style={styles.actions}>
            <ActionRow icon={Repeat} title={t("account.switchRole")} subtitle={active?.schoolName ? t("account.studentAt", { school: active.schoolName }) : undefined} onPress={onSwitch} />
          </View>
        </>
      ) : null}

      <PrivacyRows schoolId={active?.schoolId} />

      {signOutFailed ? <Notice tone="error">{t("account.signOutFailed")}</Notice> : null}
      {confirm ? (
        <View style={styles.confirm}>
          <AppText variant="bodyStrong">{t("account.signOutConfirmTitle")}</AppText>
          <View style={styles.confirmRow}>
            <Button title={t("common.cancel")} variant="secondary" onPress={() => setConfirm(false)} style={styles.flex} />
            <Button title={t("account.signOutConfirm")} variant="destructive" loading={busy} onPress={() => void doSignOut()} style={styles.flex} />
          </View>
        </View>
      ) : (
        <LogoutButton busy={busy} onPress={askSignOut} />
      )}
      <VersionLine />
    </SScreen>
  );
};

const styles = StyleSheet.create({
  heroCard: { backgroundColor: "#0F5145", borderRadius: 28, padding: 20, gap: 18, overflow: "hidden", ...SHADOW.l2 },
  heroCircA: { position: "absolute", bottom: -90, start: -50, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,255,255,0.06)" },
  heroCircB: { position: "absolute", top: -70, end: -30, width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(255,255,255,0.05)" },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 16 },
  heroAvatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: "#FFFFFF", borderWidth: 4, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  heroInitial: { fontSize: 40, lineHeight: 52 },
  heroBadge: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginTop: 10 },
  heroStats: { flexDirection: "row", gap: 12 },
  heroStat: { flex: 1, gap: 4, backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 20, padding: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.14)" },
  heroStatChip: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center", marginBottom: 4 },
  flex: { flex: 1 },
  ltr: { writingDirection: "ltr", textAlign: "right" },
  hero: { alignItems: "center", gap: SPACING.xs, backgroundColor: S.surface, borderRadius: R.card + 8, padding: SPACING.xl, overflow: "hidden", borderWidth: 1, borderColor: S.hairline, ...SHADOW.l1 },
  heroGlow: { position: "absolute", bottom: -120, end: -60, width: 260, height: 260, borderRadius: 130, backgroundColor: S.mint },
  photo: { width: 112, height: 112, borderRadius: 28, backgroundColor: S.primary, alignItems: "center", justifyContent: "center", marginBottom: SPACING.sm, ...SHADOW.l2 },
  initial: { fontSize: 52, lineHeight: 70 },
  chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: SPACING.sm, marginTop: SPACING.sm },
  panel: { backgroundColor: S.surface, borderRadius: R.card + 8, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, borderWidth: 1, borderColor: S.hairline, ...SHADOW.l1 },
  info: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.md },
  infoWell: { width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  infoLine: { borderTopWidth: 1, borderTopColor: "#E8F0EC" },
  missing: { backgroundColor: "#FDEBD3", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3 },
  actions: { gap: SPACING.md },
  action: { flexDirection: "row", alignItems: "center", gap: SPACING.md, backgroundColor: S.surface, borderRadius: R.card + 8, padding: SPACING.lg, minHeight: 80, borderWidth: 1, borderColor: S.hairline, ...SHADOW.l1 },
  actionWell: { width: 56, height: 56, borderRadius: 28, backgroundColor: S.mint, alignItems: "center", justifyContent: "center" },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, minHeight: 64, borderRadius: R.chip, backgroundColor: S.dangerWash, borderWidth: 1, borderColor: S.dangerBorder },
  confirm: { gap: SPACING.md, backgroundColor: S.dangerWash, borderRadius: 16, padding: SPACING.lg },
  confirmRow: { flexDirection: "row", gap: SPACING.md },
});
