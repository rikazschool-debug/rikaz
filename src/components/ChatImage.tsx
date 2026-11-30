import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Image, Modal, PanResponder, Pressable, StyleSheet, View, type ImageStyle, type StyleProp } from "react-native";
import { ImageIcon, X } from "../lib/icons";
import { AppText } from "./ui";
import { forgetImageUrl, signedImageUrl } from "../api/family";
import { useTheme, type Theme } from "../theme/ThemeProvider";
import { useT } from "../i18n";

/** بعد أول فشل للنسخة المصغّرة (التحويل غير مفعّل في التخزين) نتوقف عن طلبها ونحمّل الأصل مباشرة. */
let thumbsWork = true;

/** صورة محادثة: مكان محجوز فاتح مع مؤشر حتى تكتمل، نسخة مصغّرة ثم الأصل عند الفشل، وإعادة محاولة بالضغط. لا تفتح الويب أبدًا. */
export const ChatImage: React.FC<{ path?: string | null; style: StyleProp<ImageStyle>; onOpen?: (path: string) => void; label?: string }> = ({ path, style, onOpen, label }) => {
  const th = useTheme(); const st = use_st(th); const tr = useT();
  const [url, setUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [thumb, setThumb] = useState(thumbsWork);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setUrl(null); setLoaded(false); setFailed(false);
    if (!path) { setFailed(true); return; }
    void signedImageUrl(path, thumb).then((u) => { if (!alive) return; if (u) setUrl(u); else if (thumb) { thumbsWork = false; setThumb(false); } else setFailed(true); });
    return () => { alive = false; };
  }, [path, thumb, attempt]);
  const onError = useCallback(() => {
    if (thumb) { thumbsWork = false; setThumb(false); return; }
    if (path) forgetImageUrl(path);
    setFailed(true);
  }, [thumb, path]);
  return (
    <Pressable accessibilityRole="imagebutton" accessibilityLabel={label ?? tr("image.alt")} onPress={() => { if (failed) { setThumb(thumbsWork); setAttempt((n) => n + 1); } else if (path && onOpen) onOpen(path); }}>
      <View style={[style as object, st.ph]}>
        {url && !failed ? <Image source={{ uri: url }} style={[st.fill, loaded ? null : { opacity: 0 }]} resizeMode="cover" onLoad={() => setLoaded(true)} onError={onError} /> : null}
        {!loaded && !failed ? <ActivityIndicator color={th.x.link} style={st.center} /> : null}
        {failed ? <View style={st.center}><ImageIcon size={22} color={th.c.mutedForeground} /><AppText variant="micro" color={th.c.mutedForeground}>{tr("image.retry")}</AppText></View> : null}
      </View>
    </Pressable>
  );
};

/** عارض ملء الشاشة داخل التطبيق: تكبير بإصبعين، تحريك، ضغطتان للتكبير/الإرجاع، وإغلاق. */
export const ImageViewer: React.FC<{ path: string | null; onClose: () => void }> = ({ path, onClose }) => {
  const th = useTheme(); const st = use_st(th); const tr = useT();
  const [url, setUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const g = useRef({ s: 1, x: 0, y: 0, d0: 0, s0: 1, x0: 0, y0: 0, last: 0 }).current;
  const apply = () => { scale.setValue(g.s); tx.setValue(g.x); ty.setValue(g.y); };
  const reset = () => { g.s = 1; g.x = 0; g.y = 0; apply(); };
  useEffect(() => {
    let alive = true;
    setUrl(null); setLoaded(false); setFailed(false); reset();
    if (path) void signedImageUrl(path, false).then((u) => { if (alive) { if (u) setUrl(u); else setFailed(true); } });
    return () => { alive = false; };
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      g.s0 = g.s; g.x0 = g.x; g.y0 = g.y; g.d0 = 0;
      const now = Date.now();
      if (e.nativeEvent.touches.length === 1 && now - g.last < 280) { if (g.s > 1) reset(); else { g.s = 2.5; apply(); } }
      g.last = now;
    },
    onPanResponderMove: (e, gs) => {
      const t = e.nativeEvent.touches;
      if (t.length >= 2) {
        const d = Math.hypot(t[0]!.pageX - t[1]!.pageX, t[0]!.pageY - t[1]!.pageY);
        if (!g.d0) { g.d0 = d; g.s0 = g.s; }
        g.s = Math.max(1, Math.min(5, g.s0 * (d / g.d0)));
      } else if (g.s > 1) { g.x = g.x0 + gs.dx; g.y = g.y0 + gs.dy; }
      apply();
    },
    onPanResponderRelease: () => { g.d0 = 0; if (g.s <= 1.02) reset(); },
  })).current;
  return (
    <Modal visible={!!path} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={st.viewer}>
        <View style={st.stage} {...pan.panHandlers}>
          {url && !failed ? (
            <Animated.Image source={{ uri: url }} resizeMode="contain" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
              style={[st.full, { transform: [{ translateX: tx }, { translateY: ty }, { scale }] }]} />
          ) : null}
          {!loaded && !failed ? <ActivityIndicator color="#fff" style={st.center} /> : null}
          {failed ? <View style={st.center}><AppText color="#fff">{tr("image.failed")}</AppText></View> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("common.close")} onPress={onClose} hitSlop={10} style={st.close}><X size={22} color="#fff" /></Pressable>
      </View>
    </Modal>
  );
};

const mk_st = (t: Theme) => StyleSheet.create({
  ph: { backgroundColor: t.c.muted, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  center: { position: "absolute", alignItems: "center", justifyContent: "center", gap: 4 },
  viewer: { flex: 1, backgroundColor: "rgba(0,0,0,0.96)" },
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  full: { width: "100%", height: "100%" },
  close: { position: "absolute", top: 44, end: 16, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.2)" },
});
const use_st = (t: Theme) => React.useMemo(() => mk_st(t), [t]);
