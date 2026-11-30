import { useCallback, useEffect, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { fetchMyAvatar, uploadMyAvatar } from "../api/avatar";
import { useAuth } from "./useAuth";
import { t as tg } from "../i18n";

type State = { path: string | null; url: string | null; loaded: boolean };
let cache: { key: string; state: State } | null = null;
const subs = new Set<(s: State) => void>();
const publish = (key: string, state: State) => { cache = { key, state }; subs.forEach((f) => f(state)); };

/** صورة المستخدم الحالية (مشتركة بين كل الشاشات) مع اختيار صورة جديدة ورفعها. */
export function useAvatar() {
  const { active } = useAuth();
  const schoolId = active?.schoolId ?? null;
  const key = schoolId ?? "";
  const [state, setState] = useState<State>(cache && cache.key === key ? cache.state : { path: null, url: null, loaded: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    subs.add(setState);
    return () => { subs.delete(setState); };
  }, []);
  useEffect(() => {
    if (!schoolId) return;
    if (cache && cache.key === key) { setState(cache.state); return; }
    let alive = true;
    fetchMyAvatar(schoolId).then((r) => alive && publish(key, { ...r, loaded: true })).catch(() => alive && publish(key, { path: null, url: null, loaded: true }));
    return () => { alive = false; };
  }, [schoolId, key]);

  const change = useCallback(async () => {
    setError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { setError(tg("avatar.permission")); return; }
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.5 });
      if (r.canceled || !r.assets[0]) return;
      setBusy(true);
      const a = r.assets[0];
      await uploadMyAvatar({ uri: a.uri, mime: a.mimeType === "image/png" ? "image/png" : "image/jpeg" }, state.path);
      const fresh = await fetchMyAvatar(schoolId);
      publish(key, { ...fresh, loaded: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : tg("avatar.failed"));
    } finally { setBusy(false); }
  }, [schoolId, key, state.path]);

  return { url: state.url, loaded: state.loaded, busy, error, change };
}
