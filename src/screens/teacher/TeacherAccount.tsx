import React, { useState } from "react";
import { Alert, Linking, Platform, RefreshControl, StyleSheet, View } from "react-native";
import { BellRing, BookOpenCheck, ExternalLink, IdCard, LifeBuoy, LogOut, Mail, Repeat, School, ShieldCheck, Smartphone, UsersRound } from "lucide-react-native";
import { AppText, Button, Notice } from "../../components/ui";
import { openSection } from "../../components/StudentKit";
import { SBadge, SScreen, SSection } from "../../components/student/SKit";
import { GRow } from "../../components/guardian/GKit";
import { tStyles, useCompact } from "../../components/teacher/TKit";
import { fetchMyProfile } from "../../api/profile";
import { fetchMyTimetable } from "../../api/teacher";
import { CONFIG } from "../../config";
import { confirmAccountDeletion } from "../../lib/deletionPrompt";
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
export function TeacherAccount({ onSwitch, onNotifications }: { onSwitch: () => void; onNotifications: () => void }) {
  const { active, contexts, fullName, session, signOut } = useAuth();
  const p = useLoad(() => fetchMyProfile(active?.schoolId), [active?.schoolId]);
  const tt = useLoad(() => fetchMyTimetable(active?.schoolId ?? "", riyadhToday()), [active?.schoolId]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = p.data?.full_name || fullName || "المعلم";
  const load = weekLoad(tt.data ?? []);
  const email = displayableEmail(p.data?.email ?? session?.user?.email);
  const compact = useCompact();
  const value = (v: string | null | undefined) => <AppText color={T.ink} weight="semibold" style={st.value}>{v || "غير مسجل"}</AppText>;

  async function leave() { setBusy(true); setFailed(!(await signOut())); setBusy(false); }
  function askLeave() {
    if (Platform.OS === "web") { setConfirm(true); return; }
    Alert.alert("تسجيل الخروج", "هل تريد تسجيل الخروج من حسابك؟", [{ text: "إلغاء", style: "cancel" }, { text: "تسجيل الخروج", style: "destructive", onPress: () => void leave() }]);
  }

  return (
    <SScreen refresh={<RefreshControl refreshing={p.loading} onRefresh={() => { p.reload(); tt.reload(); }} tintColor={T.primary} />}>
      <View style={tStyles.hero}>
        <View style={tStyles.row}>
          <View style={st.avatar}><AppText weight="bold" color={T.primary} style={st.initial}>{name.charAt(0)}</AppText></View>
          <View style={tStyles.flex}>
            <AppText variant={compact ? "headline" : "title"} weight="bold" color={T.onPrimary} numberOfLines={2}>{name}</AppText>
            <AppText variant="caption" color={T.onPrimaryMuted} numberOfLines={2}>{`معلم · ${active?.schoolName ?? ""}`}</AppText>
          </View>
        </View>
        {active ? <SBadge label={contextLabel(active)} icon={ShieldCheck} /> : null}
        <View style={compact ? st.statsCol : tStyles.row}>
          <View style={[st.stat, compact && st.statRow]}><BookOpenCheck size={20} color={T.mintStrong} /><View style={tStyles.flex}><AppText variant="micro" color={T.onPrimaryMuted}>النصاب التدريسي</AppText><AppText variant="bodyStrong" weight="bold" color={T.onPrimary}>{tt.loading ? "…" : `${load.weekly} حصة / أسبوع`}</AppText></View></View>
          <View style={[st.stat, compact && st.statRow]}><UsersRound size={20} color={T.mintStrong} /><View style={tStyles.flex}><AppText variant="micro" color={T.onPrimaryMuted}>الشعب المسندة</AppText><AppText variant="bodyStrong" weight="bold" color={T.onPrimary}>{tt.loading ? "…" : `${load.sections.length} شعب`}</AppText></View></View>
        </View>
      </View>

      {p.error ? <Notice tone="warning">تعذر تحميل بياناتك الآن. اسحب للتحديث.</Notice> : null}
      <SSection title="البيانات المهنية والوظيفية" end={<AppText variant="micro" color={T.text2}>من منصة ركاز</AppText>} />
      <View style={tStyles.list}>
        <GRow first icon={IdCard} title="رقم الهوية الوطنية">{value(maskNationalId(p.data?.national_id))}</GRow>
        <GRow icon={School} title="المدرسة التابع لها" subtitle={active?.schoolName || "غير مسجلة"} />
        <GRow icon={UsersRound} title="الشعب والفصول المسندة" subtitle={load.sections.length ? load.sections.join("، ") : tt.loading ? "جارٍ التحميل…" : "لا توجد شعب في الجدول المنشور"} />
        {email ? <GRow icon={Mail} title="البريد الإلكتروني">{value(email)}</GRow> : null}
        <GRow icon={Smartphone} title="رقم الجوال المسجل">{value(maskPhone(p.data?.phone))}</GRow>
      </View>

      <SSection title="الحساب والصفة" />
      <View style={tStyles.list}>
        {contexts.length > 1 ? <GRow first icon={Repeat} title="تبديل الصفة" subtitle={`${contexts.length} صفات مرتبطة بحسابك`} onPress={onSwitch} /> : null}
        <GRow first={contexts.length <= 1} icon={ExternalLink} title="منصة ركاز على الويب" subtitle="الأقسام المتقدمة والتقارير" onPress={() => void Linking.openURL(CONFIG.platformUrl)} />
        <GRow icon={ShieldCheck} title="سياسة الخصوصية" onPress={() => void Linking.openURL(`${CONFIG.platformUrl}/privacy`)} />
        <GRow icon={IdCard} title="طلب حذف الحساب" subtitle="يُرسل الطلب إلى إدارة المدرسة" onPress={() => confirmAccountDeletion(active?.schoolId)} />
        <GRow icon={BellRing} title="الإشعارات والتنبيهات" onPress={onNotifications} />
        <GRow icon={LifeBuoy} title="الدعم الفني والمساعدة" onPress={() => openSection("support")} />
      </View>

      {failed ? <Notice tone="error">تعذر تسجيل الخروج. حاول مرة أخرى.</Notice> : null}
      {confirm ? (
        <View style={st.confirm}><AppText color={T.ink}>تأكيد تسجيل الخروج</AppText><Button title="إلغاء" variant="secondary" onPress={() => setConfirm(false)} /><Button title="تأكيد الخروج" variant="destructive" loading={busy} onPress={() => void leave()} /></View>
      ) : <Button title="تسجيل الخروج من الحساب" variant="destructive" icon={LogOut} loading={busy} onPress={askLeave} />}
    </SScreen>
  );
}

const st = StyleSheet.create({
  statsCol: { gap: SPACING.sm },
  statRow: { flexGrow: 0, flexShrink: 0, flexBasis: "auto" },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: T.surface, borderWidth: 3, borderColor: T.mintStrong, alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 30, lineHeight: 44 },
  stat: { flex: 1, flexDirection: "row", alignItems: "center", gap: SPACING.sm, backgroundColor: T.onPrimarySubtle, borderRadius: TR.tile, padding: SPACING.md, minWidth: 0 },
  value: { writingDirection: "ltr", flexShrink: 1 },
  confirm: { gap: SPACING.md },
});
