import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "../ui";

/** تحديد صفوف متعددة (نسخة useRowSelect بالويب): التصدير للصفوف المحددة إن وُجدت وإلا لكل الصفوف المعروضة. */
export function useRowSelect(count: number) {
  const [sel, setSel] = useState<Set<number>>(new Set());
  const valid = [...sel].filter((i) => i < count);
  const all = count > 0 && valid.length === count;
  const toggle = (i: number) => setSel((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const toggleAll = () => setSel(all ? new Set() : new Set(Array.from({ length: count }, (_, i) => i)));
  const pick = <T,>(rows: T[]): T[] => (valid.length ? rows.filter((_, i) => sel.has(i)) : rows);
  const Box: React.FC<{ on: boolean; label: string; onPress: () => void }> = ({ on, label, onPress }) => (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={onPress} hitSlop={8}
      style={{ width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? "#0F5145" : "#9DB8AF", backgroundColor: on ? "#0F5145" : "#FFFFFF", alignItems: "center", justifyContent: "center" }}>
        {on ? <AppText color="#FFFFFF" weight="bold" style={{ fontSize: 14, lineHeight: 18 }}>✓</AppText> : null}
      </View>
    </Pressable>
  );
  return {
    pick, count: valid.length, reset: () => setSel(new Set()),
    head: <Box on={all} label="تحديد الكل" onPress={toggleAll} />,
    cell: (i: number) => <Box on={sel.has(i)} label="تحديد" onPress={() => toggle(i)} />,
    has: (i: number) => sel.has(i),
  };
}
