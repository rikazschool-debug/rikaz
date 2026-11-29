import React, { useState } from "react";
import { Alert, Linking, Platform, RefreshControl, StyleSheet, View } from "react-native";
import { BellRing, BookOpenCheck, Briefcase, ExternalLink, IdCard, LifeBuoy, LogOut, Mail, Repeat, School, ShieldCheck, Smartphone, UsersRound } from "../../lib/icons";
import { AppText, Button, Notice } from "../../components/ui";
import { openSection } from "../../components/StudentKit";
import { SBadge, SScreen, SSection } from "../../components/student/SKit";
import { GRow, LogoutButton, PrivacyRows, ProfileHero, VersionLine } from "../../components/guardian/GKit";
import { tStyles, useCompact } from "../../components/teacher/TKit";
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

/** «حسابي» للمعلم: بيانات my_profile مقنّعة، والنصاب والشعب من الجدول المنشور؛ لا تعديل للبيانات من التطبيق. */
export function TeacherAccount({ onSwitch, onNotifications, onHr, staffLabel, trustHr }: { onSwitch: () => void; onNotifications: () => void; onHr?: () => void; staffLabel?: string; trustHr?: boolean }) {
  const { active, contexts, fullName, session, signOut } = useAuth();
  const p = useLoad(() => fetchMyProfile(active?.schoolId), [active?.schoolId]);
  const hr = useLoad(() => (active?.orgId ? fetchMyEmployment(active.orgId) : Promise.resolve(null)), [active?.orgId]);
  const tt = useLoad(() => fetchMyTimetable(active?.schoolId ?? "", riyadhToday()), [active?.schoolId]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = p.data?.full_name || fullName || "المعلم";
  const load = weekLoad(tt.data ?? []);
  const email = displayableEmail(p.data?.email ?? session?.user?.email);
  const emp = hr.data && "employee" in hr.data ? hr.data.employee : null;
  const nid = maskNationalId(p.data?.national_id || emp?.national_id);
  const compact = useCompact();
  const value = (v: string | null | undefined) => v ? <AppText color={T.ink} weight="semibold" style={st.value}>{v}</AppText> : <View style={st.missing}><AppText variant="caption" weight="bold" color="#B45309">غير مسجل</AppText></View>;

  async function leave() { setBusy(true); setFailed(!(await signOut())); setBusy(false); }
  function askLeave() {
    if (Platform.OS === "web") { setConfirm(true); return; }
    Alert.alert("تسجيل الخروج", "هل تريد تسجيل الخروج من حسابك؟", [{ text: "إلغاء", style: "cancel" }, { text: "تسجيل الخروج", style: "destructive", onPress: () => void leave() }]);
  }

  return (
    <SScreen refresh={<RefreshControl refreshing={p.loading} onRefresh={() => { p.reload(); tt.reload(); }} tintColor={T.primary} />}>
      <ProfileHero name={name} subtitle={`${staffLabel ?? "معلم"} · ${active?.schoolName ?? ""}`} badge={active ? <SBadge label={contextLabel(active)} icon={ShieldCheck} /> : undefined}
        stats={staffLabel ? [] : [{ icon: BookOpenCheck, label: "النصاب الدراسي", value: tt.loading ? "…" : `${load.weekly} حصة / أسبوع` }, { icon: UsersRound, label: "الشعب المسندة", value: tt.loading ? "…" : `${load.sections.length} شعب` }]} />

      {p.error ? <Notice tone="warning">تعذر تحميل بياناتك الآن. اسحب للتحديث.</Notice> : null}
      <SSection title="البيانات المهنية والوظيفية" end={<AppText variant="micro" color={T.text2}>من منصة</AppText>} />
      <View style={tStyles.list}>
        {nid ? <GRow first icon={IdCard} title="رقم الهوية الوطنية">{value(nid)}</GRow> : null}
        <GRow first={!nid} tone="blue" icon={School} title="المدرسة التابع لها" subtitle={active?.schoolName || "غير مسجلة"} />
        {staffLabel ? null : (<GRow tone="violet" icon={UsersRound} title="الشعب والفصول المسندة" subtitle={load.sections.length ? load.sections.join("، ") : tt.loading ? "جارٍ التحميل…" : "لا توجد شعب في الجدول المنشور"} />)}
        {emp?.employee_no ? <GRow icon={Briefcase} tone="mint" title="الرقم الوظيفي">{value(emp.employee_no)}</GRow> : null}
        {emp?.job_title ? <GRow icon={Briefcase} tone="mint" title="المسمى الوظيفي">{value(emp.job_title)}</GRow> : null}
        {email ? <GRow icon={Mail} title="البريد الإلكتروني">{value(email)}</GRow> : null}
        {p.data?.phone ? <GRow icon={Smartphone} title="رقم الجوال المسجل">{value(maskPhone(p.data?.phone))}</GRow> : null}
      </View>

      {(hr.data || trustHr) && onHr ? (
        <View style={tStyles.list}><GRow first tone="mint" icon={Briefcase} title="ملفي الوظيفي" subtitle="الحضور والإجازات والراتب والعقد" onPress={onHr} /></View>
      ) : null}

      {contexts.length > 1 ? (
        <View style={tStyles.list}><GRow first icon={Repeat} title="تبديل الصفة" subtitle={`${contexts.length} صفات مرتبطة بحسابك`} onPress={onSwitch} /></View>
      ) : null}

      <PrivacyRows schoolId={active?.schoolId} />

      {failed ? <Notice tone="error">تعذر تسجيل الخروج. حاول مرة أخرى.</Notice> : null}
      {confirm ? (
        <View style={st.confirm}><AppText color={T.ink}>تأكيد تسجيل الخروج</AppText><Button title="إلغاء" variant="secondary" onPress={() => setConfirm(false)} /><Button title="تأكيد الخروج" variant="destructive" loading={busy} onPress={() => void leave()} /></View>
      ) : <LogoutButton busy={busy} onPress={askLeave} />}
      <VersionLine />
    </SScreen>
  );
}

const st = StyleSheet.create({
  statsCol: { gap: SPACING.sm },
  statRow: { flexGrow: 0, flexShrink: 0, flexBasis: "auto" },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: T.surface, borderWidth: 3, borderColor: T.mintStrong, alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 30, lineHeight: 44 },
  stat: { flex: 1, flexDirection: "row", alignItems: "center", gap: SPACING.sm, backgroundColor: T.onPrimarySubtle, borderRadius: TR.tile, padding: SPACING.md, minWidth: 0 },
  missing: { backgroundColor: "#FFF1DC", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 },
  value: { writingDirection: "ltr", flexShrink: 1 },
  confirm: { gap: SPACING.md },
});
