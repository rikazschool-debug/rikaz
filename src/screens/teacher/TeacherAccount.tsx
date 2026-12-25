import React, { useMemo, useState } from "react";
import { Alert, Linking, Platform, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Briefcase, IdCard, Layers, LogOut, School, ShieldCheck, Smartphone, Trash2, UsersRound } from "../../lib/icons";
import { AppText, Button, Notice } from "../../components/ui";
import { Avatar } from "../../components/Avatar";
import { VersionLine } from "../../components/guardian/GKit";
import { Card, Chip, Head, Page, Row, RowGroup, Section, Well, v5 } from "../../components/teacher/V5";
import { fetchMyEmployment } from "../../api/hr";
import { fetchMyProfile } from "../../api/profile";
import { fetchMyTimetable } from "../../api/teacher";
import { CONFIG } from "../../config";
import { useAuth } from "../../hooks/useAuth";
import { useLoad } from "../../hooks/useLoad";
import { confirmAccountDeletion } from "../../lib/deletionPrompt";
import { maskNationalId, maskPhone } from "../../lib/mask";
import { riyadhToday } from "../../lib/studentData";
import { weekLoad } from "../../lib/teacherDay";
import { TRADIUS, TSPACE, useTeacherTokens, type TeacherPalette } from "../../theme/teacher";
import { t as tr, getLang } from "../../i18n";

/** «حسابي» المعتمد: هوية مختصرة، النصاب والشعب، البيانات المهنية من المنصة، ملفي الوظيفي كبطاقة مستقلة، ثم الخصوصية والخروج. */
export function TeacherAccount({ onSwitch, onNotifications, onHr, staffLabel, trustHr }: { onSwitch: () => void; onNotifications: () => void; onHr?: () => void; staffLabel?: string; trustHr?: boolean }) {
  const p = useTeacherTokens();
  const st = useMemo(() => mk(p), [p]);
  const { active, contexts, fullName, signOut } = useAuth();
  const pr = useLoad(() => fetchMyProfile(active?.schoolId), [active?.schoolId]);
  const hr = useLoad(() => (active?.orgId ? fetchMyEmployment(active.orgId) : Promise.resolve(null)), [active?.orgId]);
  const tt = useLoad(() => fetchMyTimetable(active?.schoolId ?? "", riyadhToday()), [active?.schoolId]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = pr.data?.full_name || fullName || tr("wp10.TeacherAccount.1");
  const load = weekLoad(tt.data ?? []);
  const emp = hr.data && "employee" in hr.data ? hr.data.employee : null;
  const nid = maskNationalId(pr.data?.national_id || emp?.national_id);
  const job = emp?.job_title || pr.data?.section || "";
  const sections = load.sections.length ? load.sections.join(getLang() === "ar" ? "، " : ", ") : tt.loading ? tr("wp10.TeacherAccount.18") : tr("wp10.TeacherAccount.19");
  const missing = (v?: string | null) => (!v ? <Chip label={tr("wp10.TeacherAccount.2")} tone="amber" /> : undefined);

  async function leave() { setBusy(true); setFailed(!(await signOut())); setBusy(false); }
  function askLeave() {
    if (Platform.OS === "web") { setConfirm(true); return; }
    Alert.alert(tr("wp10.TeacherAccount.3"), tr("wp10.TeacherAccount.4"), [{ text: tr("wp10.TeacherAccount.5"), style: "cancel" }, { text: tr("wp10.TeacherAccount.3"), style: "destructive", onPress: () => void leave() }]);
  }

  return (
    <Page refresh={<RefreshControl refreshing={pr.loading} onRefresh={() => { pr.reload(); tt.reload(); hr.reload(); }} tintColor={p.primary} />}>
      <Head title={tr("wp10.TeacherAccount.4")} />

      <View style={st.identity}>
        <View style={st.flex}>
          <AppText {...v5("h1")} color={p.ink} numberOfLines={1}>{name}</AppText>
          <AppText {...v5("caption")} color={p.text2} numberOfLines={2}>{[staffLabel ?? job ?? tr("wp10.TeacherAccount.6"), active?.schoolName].filter(Boolean).join(" · ")}</AppText>
        </View>
        <Avatar name={name} size={56} radius={28} bg={p.mint} fg={p.primary} fontSize={22} />
      </View>

      <View style={st.stats}>
        <View style={st.stat}>
          <AppText {...v5("micro")} color={p.text2} numberOfLines={1}>{tr("wp10.TeacherAccount.7")}</AppText>
          <AppText {...v5("h2")} color={p.ink} numberOfLines={1}>{tt.loading ? "…" : tr("wp10.TeacherAccount.8", { p0: load.weekly })}</AppText>
        </View>
        <View style={st.stat}>
          <AppText {...v5("micro")} color={p.text2} numberOfLines={1}>{tr("wp10.TeacherAccount.9")}</AppText>
          <AppText {...v5("h2")} color={p.ink} numberOfLines={1}>{tt.loading ? "…" : tr("wp10.TeacherAccount.10", { p0: load.sections.length })}</AppText>
        </View>
      </View>

      {pr.error ? <Notice tone="warning">{tr("wp10.TeacherAccount.11")}</Notice> : null}

      <Section title={tr("wp10.TeacherAccount.12")} end={<AppText {...v5("micro")} color={p.muted}>{tr("wp10.TeacherAccount.13")}</AppText>} />
      <RowGroup>
        {nid ? <Row first icon={IdCard} title={tr("wp10.TeacherAccount.14")} value={nid} /> : null}
        <Row first={!nid} icon={School} tone="mint" title={tr("wp10.TeacherAccount.15")} value={active?.schoolName || tr("wp10.TeacherAccount.16")} />
        {staffLabel ? null : <Row icon={UsersRound} tone="mint" title={tr("wp10.TeacherAccount.17")} value={sections} />}
        {emp?.employee_no ? <Row icon={Briefcase} tone="mint" title={tr("wp10.TeacherAccount.20")} value={emp.employee_no} /> : null}
        {emp?.job_title ? <Row icon={Briefcase} tone="mint" title={tr("wp10.TeacherAccount.21")} value={emp.job_title} /> : null}
        {pr.data?.phone ? <Row icon={Smartphone} tone="mint" title={tr("wp10.TeacherAccount.23")} value={maskPhone(pr.data.phone) ?? ""} /> : null}
      </RowGroup>

      {(hr.data || trustHr) && onHr ? (
        <Card tone="mint" onPress={onHr} label={tr("wp10.TeacherAccount.24")} style={st.hrCard}>
          <View style={st.hrWell}><Layers size={22} color={p.primary} /></View>
          <View style={st.flex}>
            <AppText {...v5("label")} color={p.ink} numberOfLines={1}>{tr("wp10.TeacherAccount.24")}</AppText>
            <AppText {...v5("caption")} color={p.text2} numberOfLines={1}>{tr("wp10.TeacherAccount.25")}</AppText>
          </View>
          <AppText color={p.muted} style={{ fontSize: 18 }}>‹</AppText>
        </Card>
      ) : null}

      <Section title={tr("privacy.title")} />
      <RowGroup>
        <Row first icon={ShieldCheck} title={tr("privacy.policy")} subtitle={tr("privacy.policySub")} chevron onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/privacy`)} />
        <Row icon={Trash2} tone="danger" danger title={tr("privacy.delete")} subtitle={tr("privacy.deleteSub")} chevron onPress={() => confirmAccountDeletion(active?.schoolId ?? undefined)} />
      </RowGroup>

      {contexts.length > 1 ? (
        <RowGroup><Row first icon={UsersRound} title={tr("wp10.TeacherAccount.26")} subtitle={tr("wp10.TeacherAccount.27", { p0: contexts.length })} chevron onPress={onSwitch} /></RowGroup>
      ) : null}

      {failed ? <Notice tone="error">{tr("wp10.TeacherAccount.28")}</Notice> : null}
      {confirm ? (
        <View style={st.confirm}>
          <AppText {...v5("caption")} color={p.text2} align="center">{tr("wp10.TeacherAccount.29")}</AppText>
          <Button title={tr("wp10.TeacherAccount.5")} variant="secondary" onPress={() => setConfirm(false)} />
          <Button title={tr("wp10.TeacherAccount.30")} variant="destructive" loading={busy} onPress={() => void leave()} />
        </View>
      ) : (
        <Pressable onPress={askLeave} disabled={busy} accessibilityRole="button" accessibilityLabel={tr("account.signOut")}
          style={({ pressed }) => [st.logout, { backgroundColor: p.dangerWash }, pressed && st.pressed]}>
          <LogOut size={19} color={p.dangerInk} />
          <AppText {...v5("label")} color={p.dangerInk}>{tr("account.signOut")}</AppText>
        </Pressable>
      )}
      <VersionLine />
    </Page>
  );
}

const mk = (p: TeacherPalette) => StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.86 },
  identity: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, backgroundColor: p.surface, borderRadius: TRADIUS.card, borderWidth: 1, borderColor: p.hairline, padding: TSPACE.lg },
  stats: { flexDirection: "row", gap: TSPACE.md },
  stat: { flex: 1, minWidth: 0, backgroundColor: p.surface, borderRadius: TRADIUS.tile, borderWidth: 1, borderColor: p.hairline, padding: TSPACE.md, gap: 4, alignItems: "center" },
  hrCard: { flexDirection: "row", alignItems: "center", gap: TSPACE.md, padding: TSPACE.md },
  hrWell: { width: 46, height: 46, borderRadius: 16, backgroundColor: p.surface, alignItems: "center", justifyContent: "center" },
  confirm: { gap: TSPACE.md },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: TSPACE.sm, minHeight: 52, borderRadius: TRADIUS.control },
});
