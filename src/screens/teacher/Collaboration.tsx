import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { BookOpen, Paperclip, Plus } from "../../lib/icons";
import { AppText, Notice } from "../../components/ui";
import { Button, TextField, Chips, DataState, Panel, SegmentTabs, SubScreen, TC as COLORS } from "../../components/teacher/TInner";
import { CO_CATEGORIES, CO_EMOJI, canCollaborate, fetchCommunity, fetchMaterialFiles, fetchMaterials, react, removeMaterial, shareMaterial, type Material } from "../../api/collab";
import { fileUrl, myUserId, type Conversation } from "../../api/family";
import { useAuth } from "../../hooks/useAuth";
import { errorText, useLoad } from "../../hooks/useLoad";
import { schoolDate } from "../../lib/studentData";
import { AttachBar, PendingList, type PickedFile } from "../shared/ChatMedia";
import { Thread } from "../shared/Conversations";
import { SPACING } from "../../theme/tokens";
import { t as tr } from "../../i18n";
import { useTheme, type Theme } from "../../theme/ThemeProvider";

const ROLE_f = (): Record<string, string> => ({ org_owner: tr("wp10.Collaboration.1"), principal: tr("wp10.Collaboration.2"), vice_principal: tr("wp10.Collaboration.3"), supervisor: tr("wp10.Collaboration.4"), teacher: tr("wp10.Collaboration.5") });

/** التعاون: المجتمع المهني بين فروع المجموعة، والمكتبة الرقمية للمواد المشتركة. */
export const Collaboration: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const th = useTheme(); const styles = use_styles(th);
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const ok = useLoad(() => (org ? canCollaborate(org) : Promise.resolve(false)), [org]);
  const [tab, setTab] = useState<"community" | "library">("library");
  const [conv, setConv] = useState<Conversation | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (conv) return <Thread conv={conv} onBack={() => setConv(null)} />;
  const openCommunity = async () => {
    setBusy(true); setErr(null);
    try { setConv(await fetchCommunity(org)); } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <SubScreen title={tr("wp10.Collaboration.6")} eyebrow={tr("wp10.Collaboration.7")} onBack={onBack}>
      <DataState loading={ok.loading} error={ok.error} empty={ok.data === false} emptyTitle={tr("wp10.Collaboration.8")} onRetry={ok.reload}>
        <SegmentTabs label={tr("wp10.Collaboration.6")} value={tab} onChange={setTab} items={[{ key: "library", label: tr("wp10.Collaboration.9") }, { key: "community", label: tr("wp10.Collaboration.10") }]} />
        {tab === "community" ? (
          <Panel style={styles.card}>
            <AppText variant="bodyStrong" weight="extrabold">{tr("wp10.Collaboration.10")}</AppText>
            <AppText variant="caption" color={th.s.text2}>{tr("wp10.Collaboration.11")}</AppText>
            {err ? <Notice tone="error">{err}</Notice> : null}
            <Button title={tr("wp10.Collaboration.12")} loading={busy} onPress={() => void openCommunity()} />
          </Panel>
        ) : <Library org={org} school={active?.schoolId ?? null} />}
      </DataState>
    </SubScreen>
  );
};

const Library: React.FC<{ org: string; school: string | null }> = ({ org, school }) => {
  const th = useTheme(); const styles = use_styles(th);
  const [cat, setCat] = useState("activities");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [share, setShare] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const q = useLoad(async () => {
    const [me, list] = await Promise.all([myUserId(), fetchMaterials(org, cat, search, page)]);
    return { me: me ?? "", ...list, files: await fetchMaterialFiles(list.rows.map((r) => r.id)) };
  }, [org, cat, search, page]);
  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setMsg(null);
    try { await fn(); if (ok) setMsg({ tone: "success", text: ok }); q.reload(); } catch (e) { setMsg({ tone: "error", text: errorText(e) }); }
  };
  if (share && school) return <ShareForm org={org} school={school} category={cat} onClose={() => setShare(false)} onDone={(t) => { setShare(false); setMsg({ tone: "success", text: t }); q.reload(); }} />;
  return (
    <View style={styles.gap}>
      <Chips label={tr("wp10.Collaboration.13")} value={cat} onChange={(v) => { setCat(v); setPage(0); }} items={Object.entries(CO_CATEGORIES).map(([key, label]) => ({ key, label }))} />
      <TextField label={tr("wp10.Collaboration.14")} value={search} onChangeText={(v) => { setSearch(v); setPage(0); }} />
      {school ? <Button title={tr("wp10.Collaboration.15")} icon={Plus} variant="secondary" onPress={() => setShare(true)} /> : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <DataState loading={q.loading && !q.data} error={q.error} empty={!q.data?.rows.length} emptyTitle={tr("wp10.Collaboration.16")} onRetry={q.reload}>
        {(q.data?.rows ?? []).map((m: Material) => (
          <Panel key={m.id} style={styles.card}>
            <View style={styles.head}><BookOpen size={18} color={th.isDark ? th.x.link : th.s.primary} /><AppText variant="bodyStrong" weight="extrabold" style={styles.flex}>{m.title}</AppText></View>
            {m.description ? <AppText variant="body" numberOfLines={6}>{m.description}</AppText> : null}
            <AppText variant="micro" color={th.s.text2}>{[m.author_name, m.author_role && (ROLE_f()[m.author_role] ?? ""), m.author_branch, schoolDate(m.created_at.slice(0, 10))].filter(Boolean).join(" · ")}</AppText>
            {(q.data?.files ?? []).filter((f) => f.source_id === m.id).map((f) => (
              <Pressable key={f.id} accessibilityRole="link" accessibilityLabel={tr("wp10.Collaboration.17", { p0: f.name })} style={styles.file} onPress={async () => { const u = await fileUrl(f); if (u) void Linking.openURL(u); else setMsg({ tone: "error", text: tr("wp10.Collaboration.18") }); }}>
                <Paperclip size={14} color={th.isDark ? th.x.link : th.s.primary} /><AppText variant="caption" color={th.isDark ? th.x.link : th.s.primary} numberOfLines={1} style={styles.flex}>{f.name}</AppText>
              </Pressable>
            ))}
            <View style={styles.emojis}>
              {CO_EMOJI.map((e) => {
                const n = m.co_reactions.filter((r) => r.emoji === e).length;
                const mine = m.co_reactions.some((r) => r.user_id === q.data?.me && r.emoji === e);
                return (
                  <Pressable key={e} accessibilityRole="button" accessibilityLabel={tr("wp10.Collaboration.19", { p0: e })} accessibilityState={{ selected: mine }} onPress={() => void act(() => react(m, q.data!.me, e))} style={[styles.emoji, mine && styles.emojiOn]}>
                    <AppText variant="caption">{`${e} ${n || ""}`}</AppText>
                  </Pressable>
                );
              })}
            </View>
            {m.author === q.data?.me ? <Button title={tr("wp10.Collaboration.20")} variant="destructive" onPress={() => void act(() => removeMaterial(m.id), tr("wp10.Collaboration.21"))} /> : null}
          </Panel>
        ))}
        <View style={styles.pager}>
          <Button title={tr("wp10.Collaboration.22")} variant="ghost" disabled={!page} onPress={() => setPage((p) => p - 1)} />
          <Button title={tr("wp10.Collaboration.23")} variant="ghost" disabled={!q.data?.more} onPress={() => setPage((p) => p + 1)} />
        </View>
      </DataState>
    </View>
  );
};

const ShareForm: React.FC<{ org: string; school: string; category: string; onClose: () => void; onDone: (t: string) => void }> = ({ org, school, category, onClose, onDone }) => {
  const th = useTheme(); const styles = use_styles(th);
  const [cat, setCat] = useState(category);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const failed = await shareMaterial({ org, school, me: (await myUserId()) ?? "", title, description: desc, category: cat, files });
      onDone(failed ? tr("wp10.Collaboration.24") : tr("wp10.Collaboration.25"));
    } catch (e) { setErr(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Panel style={styles.card}>
      <AppText variant="bodyStrong" weight="extrabold">{tr("wp10.Collaboration.15")}</AppText>
      <Chips label={tr("wp10.Collaboration.13")} value={cat} onChange={setCat} items={Object.entries(CO_CATEGORIES).map(([key, label]) => ({ key, label }))} />
      <TextField label={tr("wp10.Collaboration.26")} value={title} onChangeText={setTitle} maxLength={200} />
      <TextField label={tr("wp10.Collaboration.27")} value={desc} onChangeText={setDesc} multiline maxLength={4000} />
      <PendingList items={files} onRemove={(k) => setFiles(files.filter((f) => f.key !== k))} />
      <AttachBar disabled={busy} onPick={(fs) => setFiles([...files, ...fs])} onError={setErr} />
      {err ? <Notice tone="error">{err}</Notice> : null}
      <Button title={tr("wp10.Collaboration.28")} loading={busy} disabled={!title.trim() || busy} onPress={() => void save()} />
      <Button title={tr("wp10.Collaboration.29")} variant="ghost" disabled={busy} onPress={onClose} />
    </Panel>
  );
};

const mk_styles = (th: Theme) => StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: SPACING.md },
  card: { paddingVertical: SPACING.md, gap: SPACING.sm },
  head: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  file: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, minHeight: 40, borderWidth: 1, borderColor: th.s.border, borderRadius: 999, paddingHorizontal: SPACING.md },
  emojis: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs },
  emoji: { minHeight: 36, minWidth: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: th.s.border, borderRadius: 999, paddingHorizontal: SPACING.sm },
  emojiOn: { borderColor: th.s.primary, backgroundColor: th.s.mint },
  pager: { flexDirection: "row", justifyContent: "space-between" },
});
const use_styles = (th: Theme) => React.useMemo(() => mk_styles(th), [th]);
