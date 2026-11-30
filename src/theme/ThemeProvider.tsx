import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { StyleSheet, useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SecureStore from "expo-secure-store";
import { DARK_C, DARK_S, DARK_X, LIGHT_C, LIGHT_S, LIGHT_X, type ColorSet, type Extras, type Scheme, type StudentSet } from "./palettes";

export type ThemeMode = "light" | "dark" | "system";
export type Theme = {
  /** تفضيل المستخدم المحفوظ */ mode: ThemeMode;
  /** القيمة الفعلية بعد حل "system" */ scheme: Scheme; isDark: boolean;
  /** نفس مفاتيح COLORS */ c: ColorSet;
  /** نفس مفاتيح S (لوحة الطالب/المعلم/ولي الأمر) */ s: StudentSet;
  /** ألوان مساعدة */ x: Extras;
  setMode: (m: ThemeMode) => void;
};
const KEY = "rikaz.theme.mode";
const FALLBACK: Theme = { mode: "light", scheme: "light", isDark: false, c: LIGHT_C, s: LIGHT_S, x: LIGHT_X, setMode: () => undefined };
const Ctx = createContext<Theme>(FALLBACK);

export const ThemeProvider: React.FC<{ children: React.ReactNode; initialMode?: ThemeMode }> = ({ children, initialMode }) => {
  const sys = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(initialMode ?? "light");
  useEffect(() => {
    if (initialMode) return;
    SecureStore.getItemAsync(KEY).then((v) => { if (v === "light" || v === "dark" || v === "system") setModeState(v); }).catch(() => undefined);
  }, [initialMode]);
  const setMode = useCallback((m: ThemeMode) => { setModeState(m); SecureStore.setItemAsync(KEY, m).catch(() => undefined); }, []);
  const scheme: Scheme = mode === "system" ? (sys === "dark" ? "dark" : "light") : mode;
  const value = useMemo<Theme>(() => (scheme === "dark" ? { mode, scheme, isDark: true, c: DARK_C, s: DARK_S, x: DARK_X, setMode } : { mode, scheme, isDark: false, c: LIGHT_C, s: LIGHT_S, x: LIGHT_X, setMode }), [mode, scheme, setMode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

/** يعيد اللوحة الحالية. خارج الـ Provider يعيد الفاتح (آمن للاختبارات والشاشات القديمة). */
export const useTheme = (): Theme => useContext(Ctx);

/** أنماط تتبع الثيم: const st = useThemedStyles((t) => ({ card: { backgroundColor: t.s.surface } })). */
export function useThemedStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<unknown>>(factory: (t: Theme) => T): T {
  const t = useTheme();
  return useMemo(() => StyleSheet.create(factory(t)) as T, [t]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** شريط الحالة يتبع الثيم الفعلي: أيقونات داكنة على الفاتح وفاتحة على الداكن. */
export const ThemedStatusBar: React.FC = () => {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? "light" : "dark"} />;
};
