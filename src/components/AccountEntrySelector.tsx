import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ClipboardList, GraduationCap, UserRound, type LucideIcon } from "../lib/icons";
import { AppText } from "./ui";
import { t as tg, useT } from "../i18n";
import { LOGIN_COLORS, RADIUS, SPACING, TOUCH } from "../theme/tokens";

export type AccountEntry = "student" | "guardian" | "staff";

const OPTIONS: { key: AccountEntry; labelKey: string; icon: LucideIcon }[] = [
  { key: "student", labelKey: "entry.student", icon: GraduationCap },
  { key: "guardian", labelKey: "entry.guardian", icon: UserRound },
  { key: "staff", labelKey: "entry.staff", icon: ClipboardList },
];

export const ENTRY_CONTENT: Record<AccountEntry, { eyebrow: string; title: string; description: string }> = {
  // خصائص getter كي تتبع اللغة الحالية عند كل رسم
  student: { get eyebrow() { return tg("entry.studentEyebrow"); }, get title() { return tg("entry.studentTitle"); }, get description() { return tg("entry.studentDesc"); } },
  guardian: { get eyebrow() { return tg("entry.guardianEyebrow"); }, get title() { return tg("entry.guardianTitle"); }, get description() { return tg("entry.guardianDesc"); } },
  staff: { get eyebrow() { return tg("entry.staffEyebrow"); }, get title() { return tg("entry.staffTitle"); }, get description() { return tg("entry.staffDesc"); } },
};

export const ENTRY_ICON: Record<AccountEntry, LucideIcon> = { student: GraduationCap, guardian: UserRound, staff: ClipboardList };

/** تبويبات نوع الحساب (أيقونة + اسم، والمحدد بخط سفلي): الاختيار لا يمنح صلاحية، فالأدوار تأتي من عضويات الخادم. */
export function AccountEntrySelector({ value, onChange }: { value: AccountEntry; onChange: (value: AccountEntry) => void }) {
  const tr = useT();
  return (
    <View style={styles.row} accessibilityRole="tablist" accessibilityLabel={tr("entry.accountType")}>
      {OPTIONS.map((o) => {
        const on = o.key === value;
        const Icon = o.icon;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={tr(o.labelKey)}
            hitSlop={TOUCH.hitSlop}
            style={({ pressed }) => [styles.tab, pressed && !on && styles.tabPressed]}
          >
            <Icon size={20} color={on ? LOGIN_COLORS.primary : LOGIN_COLORS.mutedForeground} strokeWidth={on ? 2.2 : 1.8} />
            <AppText variant="label" weight={on ? "bold" : "medium"} align="center" color={on ? LOGIN_COLORS.primary : LOGIN_COLORS.mutedForeground} numberOfLines={1}>
              {tr(o.labelKey)}
            </AppText>
            <View style={[styles.underline, on && styles.underlineOn]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: LOGIN_COLORS.border },
  tab: { flex: 1, minHeight: TOUCH.min + SPACING.lg, alignItems: "center", justifyContent: "flex-end", gap: SPACING.xs, paddingTop: SPACING.sm },
  tabPressed: { backgroundColor: LOGIN_COLORS.surfaceLow, borderTopLeftRadius: RADIUS.sm, borderTopRightRadius: RADIUS.sm },
  underline: { alignSelf: "stretch", height: 3, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: "transparent", marginBottom: -1 },
  underlineOn: { backgroundColor: LOGIN_COLORS.primary },
});
