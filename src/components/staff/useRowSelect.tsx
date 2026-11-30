import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "../ui";
import { useTheme } from "../../theme/ThemeProvider";
import { useT } from "../../i18n";

/** تحديد صفوف متعددة (نسخة useRowSelect بالويب): التصدير للصفوف المحددة إن وُجدت وإلا لكل الصفوف المعروضة. */
export function useRowSelect(count: number) {
  const th = useTheme(); const tr = useT();
  const [sel, setSel] = useState<Set<number>>(new Set());
  const valid = [...sel].filter((i) => i < count);
  const all = count > 0 && valid.length === count;
  const toggle = (i: number) => setSel((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const toggleAll = () => setSel(all ? new Set() : new Set(Array.from({ length: count }, (_, i) => i)));
  const pick = <T,>(rows: T[]): T[] => (valid.length ? rows.filter((_, i) => sel.has(i)) : rows);
  const Box: React.FC<{ on: boolean; label: string; onPress: () => void }> = ({ on, label, onPress }) => (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={onPress} hitSlop={8}
      style={{ width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? th.s.primary : th.isDark ? th.s.muted : "#9DB8AF", backgroundColor: on ? th.s.primary : th.s.surface, alignItems: "center", justifyContent: "center" }}>
        {on ? <AppText color="#FFFFFF" weight="bold" style={{ fontSize: 14, lineHeight: 18 }}>✓</AppText> : null}
      </View>
    </Pressable>
  );
  return {
    pick, count: valid.length, reset: () => setSel(new Set()),
    head: <Box on={all} label={tr("staff.selectAll")} onPress={toggleAll} />,
    cell: (i: number) => <Box on={sel.has(i)} label={tr("staff.select")} onPress={() => toggle(i)} />,
    has: (i: number) => sel.has(i),
  };
}
