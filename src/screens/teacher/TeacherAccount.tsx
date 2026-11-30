import React, { useState } from "react";
import { Alert, Linking, Platform, RefreshControl, StyleSheet, View } from "react-native";
import { BellRing, BookOpenCheck, Briefcase, ExternalLink, IdCard, LifeBuoy, LogOut, Mail, Repeat, School, ShieldCheck, Smartphone, UsersRound } from "../../lib/icons";
import { AppText, Button, Notice } from "../../components/ui";
import { openSection } from "../../components/StudentKit";
import { SBadge, SScreen, SSection } from "../../components/student/SKit";
import { GRow, LogoutButton, PrivacyRows, ProfileHero, VersionLine } from "../../components/guardian/GKit";
import { useTStyles, useCompact } from "../../components/teacher/TKit";
import { fetchMyEmployment } from "../../api/hr";
import { fetchMyProfile } from "../../api/profile";
import { fetchMyTimetable } from "../../api/teacher";
import { CONFIG } from "../../config";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { contextLabel } from "../../lib/contexts";
import { displayableEmail } from "../../lib/identity";
import { maskNationalId, maskPhone } from "../../lib/mask";
import { riyadhToday } from "../../lib/studentData";
import { weekLoad } from "../../lib/teacherDay";
import { T, TR } from "../../theme/teacher";
import { SPACING } from "../../theme/tokens";
import { t as tr, getLang } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";
import { dk } from "../../theme/dk";

/** «حسابي» للمعلم: بيانات my_profile مقنّعة، والنصاب والشعب من الجدول المنشور؛ لا تعديل للبيانات من التطبيق. */
export function TeacherAccount({ onSwitch, onNotifications, onHr, staffLabel, trustHr }: { onSwitch: () => void; onNotifications: () => void; onHr?: () => void; staffLabel?: string; trustHr?: boolean }) {
  const tStyles = useTStyles(); const th = useTheme(); const st = use_st(th);
  const { active, contexts, fullName, session, signOut } = useAuth();
  const p = useLoad(() => fetchMyProfile(active?.schoolId), [active?.schoolId]);
  const hr = useLoad(() => (active?.orgId ? fetchMyEmployment(active.orgId) : Promise.resolve(null)), [active?.orgId]);
  const tt = useLoad(() => fetchMyTimetable(active?.schoolId ?? "", riyadhToday()), [active?.schoolId]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = p.data?.full_name || fullName || tr("wp10.TeacherAccount.1");
  const load = weekLoad(tt.data ?? []);
  const email = displayableEmail(p.data?.email ?? session?.user?.email);
  const emp = hr.data && "employee" in hr.data ? hr.data.employee : null;
  const nid = maskNationalId(p.data?.national_id || emp?.national_id);
  const compact = useCompact();
  const value = (v: string | null | undefined) => v ? <AppText color={th.s.ink} weight="semibold" style={st.value}>{v}</AppText> : <View style={st.missing}><AppText variant="caption" weight="bold" color={th.s.amberText}>{tr("wp10.TeacherAccount.2")}</AppText></View>;

  async function leave() { setBusy(true); setFailed(!(await signOut())); setBusy(false); }
  function askLeave() {
    if (Platform.OS === "web") { setConfirm(true); return; }
    Alert.alert(tr("wp10.TeacherAccount.3"), tr("wp10.TeacherAccount.4"), [{ text: tr("wp10.TeacherAccount.5"), style: "cancel" }, { text: tr("wp10.TeacherAccount.3"), style: "destructive", onPress: () => void leave() }]);
  }

  return (
    <SScreen refresh={<RefreshControl refreshing={p.loading} onRefresh={() => { p.reload(); tt.reload(); }} tintColor={th.s.primary} />}>
      <ProfileHero name={name} subtitle={`${staffLabel ?? tr("wp10.TeacherAccount.6")} · ${active?.schoolName ?? ""}`} badge={active ? <SBadge label={contextLabel(active)} icon={ShieldCheck} /> : undefined}
        stats={staffLabel ? [] : [{ icon: BookOpenCheck, label: tr("wp10.TeacherAccount.7"), value: tt.loading ? "…" : tr("wp10.TeacherAccount.8", { p0: load.weekly }) }, { icon: UsersRound, label: tr("wp10.TeacherAccount.9"), value: tt.loading ? "…" : tr("wp10.TeacherAccount.10", { p0: load.sections.length }) }]} />

      {p.error ? <Notice tone="warning">{tr("wp10.TeacherAccount.11")}</Notice> : null}
      <SSection title={tr("wp10.TeacherAccount.12")} end={<AppText variant="micro" color={th.s.text2}>{tr("wp10.TeacherAccount.13")}</AppText>} />
      <View style={tStyles.list}>
        {nid ? <GRow first icon={IdCard} title={tr("wp10.TeacherAccount.14")}>{value(nid)}</GRow> : null}
        <GRow first={!nid} tone="blue" icon={School} title={tr("wp10.TeacherAccount.15")} subtitle={active?.schoolName || tr("wp10.TeacherAccount.16")} />
        {staffLabel ? null : (<GRow tone="violet" icon={UsersRound} title={tr("wp10.TeacherAccount.17")} subtitle={load.sections.length ? load.sections.join(getLang() === "ar" ? "، " : ", ") : tt.loading ? tr("wp10.TeacherAccount.18") : tr("wp10.TeacherAccount.19")} />)}
        {emp?.employee_no ? <GRow icon={Briefcase} tone="mint" title={tr("wp10.TeacherAccount.20")}>{value(emp.employee_no)}</GRow> : null}
        {emp?.job_title ? <GRow icon={Briefcase} tone="mint" title={tr("wp10.TeacherAccount.21")}>{value(emp.job_title)}</GRow> : null}
        {email ? <GRow icon={Mail} title={tr("wp10.TeacherAccount.22")}>{value(email)}</GRow> : null}
        {p.data?.phone ? <GRow icon={Smartphone} title={tr("wp10.TeacherAccount.23")}>{value(maskPhone(p.data?.phone))}</GRow> : null}
      </View>

      {(hr.data || trustHr) && onHr ? (
        <View style={tStyles.list}><GRow first tone="mint" icon={Briefcase} title={tr("wp10.TeacherAccount.24")} subtitle={tr("wp10.TeacherAccount.25")} onPress={onHr} /></View>
      ) : null}

      {contexts.length > 1 ? (
        <View style={tStyles.list}><GRow first icon={Repeat} title={tr("wp10.TeacherAccount.26")} subtitle={tr("wp10.TeacherAccount.27", { p0: contexts.length })} onPress={onSwitch} /></View>
      ) : null}

      <PrivacyRows schoolId={active?.schoolId} />

      {failed ? <Notice tone="error">{tr("wp10.TeacherAccount.28")}</Notice> : null}
      {confirm ? (
        <View style={st.confirm}><AppText color={th.s.ink}>{tr("wp10.TeacherAccount.29")}</AppText><Button title={tr("wp10.TeacherAccount.5")} variant="secondary" onPress={() => setConfirm(false)} /><Button title={tr("wp10.TeacherAccount.30")} variant="destructive" loading={busy} onPress={() => void leave()} /></View>
      ) : <LogoutButton busy={busy} onPress={askLeave} />}
      <VersionLine />
    </SScreen>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  statsCol: { gap: SPACING.sm },
  statRow: { flexGrow: 0, flexShrink: 0, flexBasis: "auto" },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: th.s.surface, borderWidth: 3, borderColor: th.s.mintStrong, alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 30, lineHeight: 44 },
  stat: { flex: 1, flexDirection: "row", alignItems: "center", gap: SPACING.sm, backgroundColor: th.s.onPrimarySubtle, borderRadius: TR.tile, padding: SPACING.md, minWidth: 0 },
  missing: { backgroundColor: dk(th, "#FFF1DC", "bg"), borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 },
  value: { writingDirection: "ltr", flexShrink: 1 },
  confirm: { gap: SPACING.md },
});
const use_st = (th: Theme) => React.useMemo(() => mk_st(th), [th]);
