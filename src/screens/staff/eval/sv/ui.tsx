// مساعدات مشتركة لتبويبات الإشراف (مفتاح تبديل، مجموعة، معرّف المستخدم).
import React from "react";
import { View } from "react-native";
import { SChips } from "../../../../components/student/SKit";
import { useLoad } from "../../../../hooks/useLoad";
import { supabase } from "../../../../api/client";

import { tr } from "../../../../i18n/tr";
export const Tog: React.FC<{ label: string; on: boolean; set: (v: boolean) => void; yes?: string; no?: string }> = ({ label, on, set, yes = tr("wp5.sv-ui.1"), no = tr("wp5.sv-ui.2") }) => (
  <View style={{ gap: 4 }}><SChips items={[{ key: "n", label: `${label}: ${no}` }, { key: "y", label: yes }]} value={on ? "y" : "n"} onChange={(v) => set(v === "y")} label={label} /></View>
);
export function useUid(): string { return useLoad(async () => (await supabase.auth.getUser()).data.user?.id ?? "", []).data ?? ""; }
export const opts = (m: Record<string, string>, all?: string) => [...(all ? [{ value: "", label: all }] : []), ...Object.entries(m).map(([value, label]) => ({ value, label }))];
