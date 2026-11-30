/**
 * المجتمع المهني والمكتبة (للكادر).
 * المصدر في الويب: routes/_authenticated/app/collaboration.tsx + components/comm/collaboration.tsx (+ supervision/res للرف الإشرافي).
 * الصلاحيات: الوصول بـ RPC `_co_ok` (الخادم)؛ مشاركة مادة لمن له فرع نشط؛ تعديل المادة لكاتبها فقط؛ حذفها للكاتب أو org_owner؛ co_community للمحادثة المهنية.
 * لا مفاتيح صلاحية خاصة بالدور: الخادم هو الحكم، والواجهة تخفي/تعطّل فقط.
 */
import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { BookOpen, MessagesSquare, Paperclip, Trash2 } from "../../../lib/icons";
import { SBadge, SCard, SChips, SSearch, SSubPage, SPillTabs } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn, StaffActions, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { CO_CATEGORIES, CO_EMOJI, canCollaborate, fetchCommunity, fetchMaterialFiles, react, removeMaterial, type Material } from "../../../api/collab";
import { fetchLevels, fetchLibrary, fetchSupervisionShelf, removeMaterialFile, saveMaterial } from "../../../api/staff-events";
import { fileUrl, myUserId, type Conversation } from "../../../api/family";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad, errorText } from "../../../hooks/useLoad";
import { Thread } from "../../shared/Conversations";
import { PendingList, pickDocuments, pickImages, type PickedFile } from "../../shared/ChatMedia";
import { CO_ROLE, RES_KIND, canDeleteMaterial, fmtD, standardGrades } from "../../../lib/staffCaps.events";
import { internalNote } from "../eval/sv/resmodel";
import { PickField, Sheet } from "../events/shared";
import { useChoose } from "../../../components/ChoiceSheet";
import { T } from "../../../theme/teacher";

import { t as tr } from "../../../i18n";
import { usePal, type Pal } from "../../../theme/wp12Pal";
const SUP = "supervision";

export const StaffCollaboration: React.FC<{ onBack: () => void; initialTab?: "community" | "library"; initialCat?: string }> = ({ onBack, initialTab, initialCat }) => {
  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const ok = useLoad(() => (org ? canCollaborate(org) : Promise.resolve(false)), [org]);
  const [tab, setTab] = useState<"community" | "library">(initialTab ?? "community");
  const [conv, setConv] = useState<Conversation | null>(null);
  if (conv) return <Thread conv={conv} onBack={() => setConv(null)} eyebrow={tr("wp12.col.1")} />;
  return (
    <SSubPage title={tab === "library" ? tr("wp12.col.2") : tr("wp12.col.1")} subtitle={tr("wp12.col.3")} onBack={onBack}>
      {ok.loading && !ok.data ? <DataState loading /> : ok.error ? <DataState error onRetry={ok.reload} /> : !ok.data || !org ? <DataState empty emptyTitle={tr("wp12.col.4")} /> : (
        <>
          <SPillTabs label={tr("wp12.col.5")} value={tab} onChange={setTab} items={[{ key: "community", label: tr("wp12.col.1") }, { key: "library", label: tr("wp12.col.2") }]} />
          {tab === "community" ? <Community org={org} open={setConv} /> : <Library org={org} school={active?.schoolId ?? null} role={active?.role ?? ""} {...(initialCat ? { initialCat } : {})} />}
        </>
      )}
    </SSubPage>
  );
};

export const Community: React.FC<{ org: string; open: (c: Conversation) => void }> = ({ org, open }) => {
  const { T } = usePal(); const s = use_s();

  const { busy, run, node } = useRunner();
  return (
    <SCard>
      <View style={s.head}><MessagesSquare size={20} color={T.primary} /><AppText weight="extrabold" color={T.ink} style={s.t}>{tr("wp12.col.1")}</AppText></View>
      <AppText color={T.text2} style={s.cap}>{tr("wp12.col.6")}</AppText>
      {node}
      <StaffActions><StaffBtn title={busy ? tr("wp12.col.7") : tr("wp12.col.8")} disabled={busy} onPress={() => void run(async () => open(await fetchCommunity(org)), "")} /></StaffActions>
    </SCard>
  );
};

export const Library: React.FC<{ org: string; school: string | null; role: string; initialCat?: string }> = ({ org, school, role, initialCat }) => {
  const { T, P } = usePal(); const s = use_s();

  const [cat, setCat] = useState(initialCat ?? "activities");
  const [search, setSearch] = useState("");
  const [branch, setBranch] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Material | "new" | null>(null);
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const sup = cat === SUP;
  const q = useLoad(async () => {
    if (sup) return { me: "", rows: [] as Material[], count: 0, files: [] as Awaited<ReturnType<typeof fetchMaterialFiles>> };
    const [me, list] = await Promise.all([myUserId(), fetchLibrary(org, cat, search, branch, page)]);
    return { me: me ?? "", rows: list.rows as unknown as Material[], count: list.count, files: await fetchMaterialFiles(list.rows.map((r) => r.id)) };
  }, [org, cat, search, branch, page]);
  const shelf = useLoad(() => (sup ? fetchSupervisionShelf(org) : Promise.resolve([])), [org, sup]);
  const me = q.data?.me ?? "";
  const open = async (f: { storage_path: string; name: string }) => { const u = await fileUrl(f); if (u) void Linking.openURL(u); };
  const del = async (m: Material) => { if (await ask.confirm(tr("wp12.col.9"), undefined, tr("wp12.adm.118"))) await run(() => removeMaterial(m.id), tr("wp12.col.10"), q.reload); };
  const cats = [...Object.entries(CO_CATEGORIES).map(([key, label]) => ({ key, label })), { key: SUP, label: tr("wp12.col.11") }];
  return (
    <>
      <SSearch value={search} onChange={(v) => { setSearch(v); setPage(0); }} placeholder={tr("wp12.col.12")} label={tr("wp12.col.13")} />
      <TextField label={tr("wp12.col.14")} value={branch} onChangeText={(v) => { setBranch(v); setPage(0); }} placeholder={tr("wp12.col.15")} />
      <SChips label={tr("wp12.ads.260")} value={cat} onChange={(v) => { setCat(v); setPage(0); }} items={cats} />
      {school && !sup ? <StaffActions><StaffBtn title={tr("wp12.col.16")} onPress={() => setEditing("new")} /></StaffActions> : null}
      {node}
      {sup ? (
        shelf.loading && !shelf.data ? <DataState loading /> : shelf.error ? <DataState error onRetry={shelf.reload} /> : !shelf.data?.length ? <DataState empty emptyTitle={tr("wp12.col.17")} /> : (
          <View style={{ gap: 10 }}>
            <AppText color={T.text2} style={s.cap}>{internalNote()}</AppText>
            {shelf.data.map((r) => (
              <SCard key={r.id}>
                <View style={s.head}><BookOpen size={18} color={T.primary} /><AppText weight="extrabold" color={T.ink} style={[s.t, { flex: 1 }]}>{r.title}</AppText></View>
                {r.summary ? <AppText color={T.text2} style={s.cap} numberOfLines={5}>{r.summary}</AppText> : null}
                <View style={s.chips}><SBadge label={RES_KIND[r.kind] ?? r.kind} tone="blue" />{r.domain ? <SBadge label={r.domain} tone="muted" /> : null}{r.stages?.map((x) => <SBadge key={x} label={x} tone="muted" />)}</View>
              </SCard>
            ))}
          </View>
        )
      ) : q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : !q.data?.rows.length ? <DataState empty emptyTitle={tr("wp12.col.18")} /> : (
        <View style={{ gap: 10 }}>
          {q.data.rows.map((m) => (
            <SCard key={m.id} onPress={() => setEditing(m)} label={m.title}>
              <View style={s.head}><BookOpen size={18} color={T.primary} /><AppText weight="extrabold" color={T.ink} style={[s.t, { flex: 1 }]}>{m.title}</AppText></View>
              {m.description ? <AppText color={T.text2} style={s.cap} numberOfLines={3}>{m.description}</AppText> : null}
              <AppText color={T.text2} style={{ fontSize: 11.5, lineHeight: 17 }}>{[m.author_name, m.author_role && (CO_ROLE[m.author_role] ?? m.author_role), m.author_branch, fmtD(m.created_at)].filter(Boolean).join(" · ")}</AppText>
              {(m.stage_name || m.grade_name) ? <View style={s.chips}>{m.stage_name ? <SBadge label={m.stage_name} tone="muted" /> : null}{m.grade_name ? <SBadge label={m.grade_name} tone="muted" /> : null}</View> : null}
              {(q.data?.files ?? []).filter((f) => f.source_id === m.id).map((f) => (
                <Pressable key={f.id} accessibilityRole="link" accessibilityLabel={tr("wp12.col.19", { p0: f.name })} style={s.file} onPress={() => void open(f)}><Paperclip size={14} color={T.primary} /><AppText color={T.primary} numberOfLines={1} style={{ flex: 1, fontSize: 12.5 }}>{f.name}</AppText></Pressable>
              ))}
              <View style={s.chips}>
                {CO_EMOJI.map((e) => {
                  const n = m.co_reactions.filter((r) => r.emoji === e).length;
                  const mine = m.co_reactions.some((r) => r.user_id === me && r.emoji === e);
                  return <Pressable key={e} accessibilityRole="button" accessibilityLabel={tr("wp12.col.20", { e })} accessibilityState={{ selected: mine }} onPress={() => void run(() => react(m, me, e), "", q.reload)} style={[s.emoji, mine && s.emojiOn]}><AppText style={{ fontSize: 13 }}>{`${e} ${n || ""}`}</AppText></Pressable>;
                })}
                {canDeleteMaterial(m.author, me, role) ? <Pressable accessibilityRole="button" accessibilityLabel={tr("wp12.col.21")} disabled={busy} onPress={() => void del(m)} style={s.emoji}><Trash2 size={16} color={P.danger} /></Pressable> : null}
              </View>
            </SCard>
          ))}
          <View style={s.pager}>
            <StaffBtn title={tr("wp12.adm.450")} variant="secondary" disabled={!page} onPress={() => setPage((p) => p - 1)} />
            <AppText color={T.text2} style={{ fontSize: 12 }}>{`\u2066${page + 1}\u2069`}</AppText>
            <StaffBtn title={tr("wp12.adm.452")} variant="secondary" disabled={(page + 1) * 24 >= (q.data?.count ?? 0)} onPress={() => setPage((p) => p + 1)} />
          </View>
        </View>
      )}
      {editing ? <Editor key={editing === "new" ? "new" : editing.id} row={editing === "new" ? null : editing} org={org} school={school} category={sup ? "activities" : cat} me={me} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); q.reload(); }} existing={editing === "new" ? [] : (q.data?.files ?? []).filter((f) => f.source_id === editing.id)} /> : null}
      {ask.node}
    </>
  );
};

type EFile = { id: string; name: string; storage_path: string };
export const Editor: React.FC<{ row: Material | null; org: string; school: string | null; category: string; me: string; existing: EFile[]; onClose: () => void; onSaved: () => void }> = ({ row, org, school, category, me, existing, onClose, onSaved }) => {
  const { T } = usePal(); const s = use_s();

  const canEdit = !row || row.author === me;
  const [title, setTitle] = useState(row?.title ?? "");
  const [desc, setDesc] = useState(row?.description ?? "");
  const [cat, setCat] = useState(row?.category ?? category);
  const [stage, setStage] = useState(row?.stage_name ?? "");
  const [grade, setGrade] = useState(row?.grade_name ?? "");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [kept, setKept] = useState<EFile[]>(existing);
  const [err, setErr] = useState<string | null>(null);
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  const lv = useLoad(() => (school ? fetchLevels(school) : Promise.resolve({ stages: [], grades: [] })), [school]);
  const stageId = lv.data?.stages.find((x) => x.name === stage)?.id;
  const gradeOpts = stage ? [...new Set([...(lv.data?.grades ?? []).filter((g) => g.stage_id === stageId).map((g) => g.name), ...standardGrades(stage)])] : [];
  const stageOpts = [...(lv.data?.stages ?? []).map((x) => x.name)];
  const pick = () => choose(tr("wp12.col.22"), [tr("wp12.col.23"), tr("wp12.col.24"), tr("wp12.col.25")], async (v) => {
    setErr(null);
    try {
      if (v === tr("wp12.col.23")) setFiles([...files, ...(await pickDocuments())]);
      else { const r = await pickImages(v === tr("wp12.col.25")); if (r === "denied") setErr(tr("wp12.col.26")); else setFiles([...files, ...r]); }
    } catch (e) { setErr(errorText(e)); }
  });
  const save = () => run(async () => {
    const r = await saveMaterial({ ...(row ? { id: row.id } : {}), org, school, me, title, description: desc, category: cat, stage, grade, files });
    if (r.failed) throw new Error(tr("wp12.col.27"));
    onSaved();
  }, tr("wp12.col.28"));
  return (
    <Sheet visible title={row ? tr("wp12.col.29") : tr("wp12.col.16")} onClose={onClose}
      footer={<>{canEdit ? <StaffBtn title={busy ? tr("wp12.adm.350") : tr("wp12.adm.120")} disabled={busy || title.trim().length < 2} onPress={() => void save()} /> : null}<StaffBtn title={tr("wp12.adm.60")} variant="secondary" onPress={onClose} /></>}>
      {row ? <AppText color={T.text2} style={s.cap}>{[row.author_name, row.author_role && (CO_ROLE[row.author_role] ?? row.author_role), row.author_branch].filter(Boolean).join(" · ")}</AppText> : <Notice tone="info">{tr("wp12.col.30")}</Notice>}
      {!canEdit ? <Notice tone="info">{tr("wp12.col.31")}</Notice> : null}
      <TextField label={tr("wp12.col.32")} hint={tr("wp12.col.33")} value={title} onChangeText={setTitle} editable={canEdit} maxLength={200} placeholder={tr("wp12.col.34")} />
      <TextField label={tr("wp12.col.35")} value={desc} onChangeText={setDesc} editable={canEdit} multiline maxLength={4000} placeholder={tr("wp12.col.36")} />
      <PickField label={tr("wp12.ads.260")} value={cat} options={Object.keys(CO_CATEGORIES)} fmt={(k) => CO_CATEGORIES[k] ?? k} onChange={setCat} disabled={!canEdit} />
      <PickField label={tr("wp12.col.37")} value={stage} options={["", ...stageOpts]} fmt={(v) => v || tr("wp12.col.38")} placeholder={tr("wp12.col.38")} onChange={(v) => { setStage(v); setGrade(""); }} disabled={!canEdit} />
      <PickField label={tr("wp12.col.39")} value={grade} options={["", ...gradeOpts]} fmt={(v) => v || tr("wp12.ads.159")} placeholder={stage ? tr("wp12.ads.159") : tr("wp12.ads.158")} onChange={setGrade} disabled={!canEdit || !stage} />
      <AppText color={T.text2} style={s.cap}>{tr("wp12.col.40")}</AppText>
      {kept.map((f) => (
        <View key={f.id} style={s.fileRow}><Paperclip size={14} color={T.primary} /><AppText numberOfLines={1} style={{ flex: 1, fontSize: 12.5 }} color={T.ink}>{f.name}</AppText>
          {canEdit ? <StaffBtn title={tr("wp12.adm.118")} variant="ghost" disabled={busy} onPress={() => void run(() => removeMaterialFile(f.id).then(() => setKept((k) => k.filter((x) => x.id !== f.id))), tr("wp12.adm.460"))} /> : null}</View>
      ))}
      {canEdit ? (
        <>
          <PendingList items={files} onRemove={(k) => setFiles(files.filter((f) => f.key !== k))} />
          <StaffActions><StaffBtn title={tr("wp12.col.22")} variant="secondary" disabled={busy} onPress={pick} /></StaffActions>
          <AppText color={T.text2} style={s.cap}>{tr("wp12.col.41")}</AppText>
        </>
      ) : null}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {node}
      {chooseNode}
    </Sheet>
  );
};

const mk_s = ({ T, P }: Pal) => StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  t: { fontSize: 14.5, lineHeight: 22 },
  cap: { fontSize: 12.5, lineHeight: 19 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6, alignItems: "center" },
  file: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, borderWidth: 1, borderColor: P.borderTile, borderRadius: 999, paddingHorizontal: 12, marginTop: 6 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  emoji: { minHeight: 36, minWidth: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: P.borderTile, borderRadius: 999, paddingHorizontal: 10 },
  emojiOn: { borderColor: P.greenFill, backgroundColor: P.chipOn },
  pager: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
const use_s = () => { const pal = usePal(); return React.useMemo(() => mk_s(pal), [pal]); };
