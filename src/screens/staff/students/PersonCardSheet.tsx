import React, { useState } from "react";
import { View } from "react-native";
import { AppText, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { addNote, editNote, fetchCard, fetchRelations, fetchStudy, KIND_ONE, removeNote, REL, setPersonTag, type Card, type PersonKind, type Row, type Tag } from "../../../api/staff-students";
import { useLoad } from "../../../hooks/useLoad";

import { dateTimeAr, formatAcademicYearAr } from "./format";
import { Flags, KV, Panel, Sheet, TagChip } from "./kit";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
const STATUS: Record<string, string> = lazy(() => ({ active: tr("wp5.PersonCardSheet.1"), inactive: tr("wp5.PersonCardSheet.2"), ended: tr("wp5.PersonCardSheet.3"), suspended: tr("wp5.PersonCardSheet.2"), graduated: tr("wp5.PersonCardSheet.4"), transferred: tr("wp5.PersonCardSheet.5") }));
const EV_TITLE: Record<string, string> = lazy(() => ({ student_placement: tr("wp5.PersonCardSheet.6"), account_setup_completed: tr("wp5.PersonCardSheet.7"), account_staged: tr("wp5.PersonCardSheet.8"), account_created: tr("wp5.PersonCardSheet.9"), guardian_link: tr("wp5.PersonCardSheet.10"), student_transfer: tr("wp5.PersonCardSheet.11") }));
const when = (s: string) => dateTimeAr(s);

/** بطاقة الشخص (web: people/person-card.tsx). كل ما يظهر من pp_card ويطبّق الخادم نطاق المشاهد. ملخص الرسوم يتبع قسم المالية ولم يُبنَ هنا. */
export const PersonCardSheet: React.FC<{ kind: PersonKind; id: string | null; tags: Tag[]; onClose: () => void; onChanged: () => void }> = ({ kind, id, tags, onClose, onChanged }) => (
  <Sheet visible={!!id} title={tr("wp5.PersonCardSheet.12")} onClose={onClose} tall>{id ? <Body kind={kind} id={id} tags={tags} onChanged={onChanged} /> : null}</Sheet>
);

const Body: React.FC<{ kind: PersonKind; id: string; tags: Tag[]; onChanged: () => void }> = ({ kind, id, tags, onChanged }) => { const th = useTheme(); 
  const q = useLoad(() => fetchCard(kind, id), [kind, id]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const [choose, chooseNode] = useChoose();
  const c = q.data;
  const refresh = () => { q.reload(); onChanged(); };
  if (q.loading && !c) return <DataState loading />;
  if (q.error || !c) return <DataState error onRetry={q.reload} />;
  const free = tags.filter((t) => t.active && t.kinds.includes(kind) && !c.tags.some((x) => x.id === t.id));
  const setTag = (t: string, on: boolean) => run(() => setPersonTag(kind, id, t, on), on ? tr("wp5.PersonCardSheet.13") : tr("wp5.PersonCardSheet.14"), refresh);
  return (
    <>
      {node}
      <View>
        <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 15, lineHeight: 23 }}>{c.display_name || c.full_name}</AppText>
        <AppText color={th.s.text2} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${c.full_name} · ${KIND_ONE[kind]}${c.status ? ` · ${STATUS[c.status] ?? c.status}` : ""}`}</AppText>
      </View>
      <Panel title={tr("wp5.PersonCardSheet.22")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <KV k={tr("wp5.PersonCardSheet.15")} v={c.schools.map((s) => s.name).join(tr("wp5.PersonCardSheet.16"))} />
          {c.categories?.map((x, i) => <KV key={i} k={x.school} v={`${x.category ?? tr("wp5.PersonCardSheet.17")}${x.title ? ` — ${x.title}` : ""}`} />)}
          <KV k={tr("wp5.PersonCardSheet.18")} v={!c.has_login ? tr("wp5.PersonCardSheet.19") : c.account?.length ? c.account.map((a) => (a.active ? tr("wp5.PersonCardSheet.1") : tr("wp5.PersonCardSheet.2"))).join(tr("wp5.PersonCardSheet.16")) : tr("wp5.PersonCardSheet.20")} />
        </View>
        {kind === "student" ? <Study id={id} /> : null}
        <AppText color={th.x.subtitle} style={{ fontSize: 11.5, lineHeight: 17 }}>{tr("wp5.PersonCardSheet.21")}</AppText>
      </Panel>
      {kind === "guardian" || kind === "student" ? <Relations kind={kind} id={id} /> : null}
      <Panel title={tr("wp5.PersonCardSheet.29")} hint={tr("wp5.PersonCardSheet.30")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {c.tags.length ? c.tags.map((t) => <TagChip key={t.id} tag={t} onRemove={c.caps.tags_assign ? async () => { if (await ask.confirm(tr("wp5.PersonCardSheet.23", { name: t.name }), undefined, tr("wp5.PersonCardSheet.24"))) void setTag(t.id, false); } : undefined} />) : <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.PersonCardSheet.25")}</AppText>}
        </View>
        {c.caps.tags_assign && free.length > 0 ? <StaffActions><StaffBtn title={tr("wp5.PersonCardSheet.26")} variant="secondary" disabled={busy} onPress={() => choose(tr("wp5.PersonCardSheet.27"), free.map((t) => t.id), (v) => void setTag(v, true), (v) => free.find((t) => t.id === v)?.name ?? v)} /></StaffActions> : null}
        {c.caps.tags_assign && free.length === 0 && c.tags.length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp5.PersonCardSheet.28")}</AppText> : null}
      </Panel>
      {c.caps.notes_view ? <Notes c={c} kind={kind} id={id} onChange={refresh} ask={ask} /> : null}
      <Panel title={tr("wp5.PersonCardSheet.32")}>
        {c.events.length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.PersonCardSheet.31")}</AppText> : c.events.map((e, i) => (
          <View key={i}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13 }}>{EV_TITLE[e.title] ?? e.title}</AppText>
            <AppText color={th.x.subtitle} style={{ fontSize: 11.5, lineHeight: 17 }}>{`${when(e.at)} · ${e.by}${e.status ? ` · ${e.status}` : ""}`}</AppText>
          </View>
        ))}
      </Panel>
      {ask.node}{chooseNode}
    </>
  );
};

const Study: React.FC<{ id: string }> = ({ id }) => {
  const q = useLoad(() => fetchStudy(id), [id]);
  if (q.loading) return null;
  const e = q.data; const sec = e?.["sections"]; const gr = sec?.grades;
  const items: [string, string][] = e ? [[tr("wp5.PersonCardSheet.33"), e["academic_years"]?.name ? formatAcademicYearAr(String(e["academic_years"].name)) : "—"], [tr("wp5.PersonCardSheet.34"), gr?.stages?.name ?? "—"], [tr("wp5.PersonCardSheet.35"), gr?.name ?? "—"], [tr("wp5.PersonCardSheet.36"), sec?.name ?? "—"]] : [[tr("wp5.PersonCardSheet.37"), tr("wp5.PersonCardSheet.38")]];
  if (e && e["status"] !== "active") items.push([tr("wp5.PersonCardSheet.39"), tr("wp5.PersonCardSheet.40")]);
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{items.map(([k, v]) => <KV key={k} k={k} v={v} />)}</View>;
};

const Notes: React.FC<{ c: Card; kind: PersonKind; id: string; onChange: () => void; ask: ReturnType<typeof useStaffAsk> }> = ({ c, kind, id, onChange, ask }) => { const th = useTheme(); 
  const [body, setBody] = useState("");
  const [school, setSchool] = useState(c.caps.note_schools[0]?.id ?? "");
  const [choose, chooseNode] = useChoose();
  const { busy, run, node } = useRunner();
  const sName = c.caps.note_schools.find((s) => s.id === school)?.name;
  return (
    <Panel title={tr("wp5.PersonCardSheet.58")} hint={tr("wp5.PersonCardSheet.59")}>
      {node}
      {c.caps.notes_add ? (
        <View style={{ gap: 8 }}>
          <TextField label={tr("wp5.PersonCardSheet.41")} value={body} onChangeText={setBody} multiline maxLength={2000} placeholder={tr("wp5.PersonCardSheet.42")} />
          <StaffActions>
            {c.caps.note_schools.length > 1 ? <StaffBtn title={tr("wp5.PersonCardSheet.44", { v0: sName ?? tr("wp5.PersonCardSheet.43") })} variant="secondary" onPress={() => choose(tr("wp5.PersonCardSheet.45"), c.caps.note_schools.map((s) => s.id), setSchool, (v) => c.caps.note_schools.find((s) => s.id === v)?.name ?? v, school)} /> : null}
            <StaffBtn title={tr("wp5.PersonCardSheet.46")} disabled={busy || !body.trim()} onPress={() => run(() => addNote(kind, id, school || null, body), tr("wp5.PersonCardSheet.47"), () => { setBody(""); onChange(); })} />
          </StaffActions>
        </View>
      ) : null}
      {(c.notes ?? []).length === 0 ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{tr("wp5.PersonCardSheet.48")}</AppText> : c.notes!.map((n) => (
        <View key={n.id} style={{ backgroundColor: th.s.surface, borderRadius: 14, padding: 10, gap: 4 }}>
          <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 20 }}>{n.body}</AppText>
          <AppText color={th.x.subtitle} style={{ fontSize: 11.5, lineHeight: 17 }}>{`${n.by} · ${when(n.at)}${n.school ? ` · ${n.school}` : ""}${n.edited ? tr("wp5.PersonCardSheet.49") : ""}`}</AppText>
          {n.can_edit ? (
            <StaffActions>
              <StaffBtn title={tr("wp5.PersonCardSheet.50")} variant="secondary" disabled={busy} onPress={async () => { const v = await ask.askText({ title: tr("wp5.PersonCardSheet.51"), message: tr("wp5.PersonCardSheet.52"), label: tr("wp5.PersonCardSheet.41"), confirm: tr("wp5.PersonCardSheet.53") }); if (v) await run(() => editNote(n.id, v), tr("wp5.PersonCardSheet.54"), onChange); }} />
              <StaffBtn title={tr("wp5.PersonCardSheet.24")} variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("wp5.PersonCardSheet.55"), label: tr("wp5.PersonCardSheet.56"), confirm: tr("wp5.PersonCardSheet.24") }); if (r) await run(() => removeNote(n.id, r), tr("wp5.PersonCardSheet.57"), onChange); }} />
            </StaffActions>
          ) : null}
        </View>
      ))}
      {chooseNode}
    </Panel>
  );
};

const Relations: React.FC<{ kind: "guardian" | "student"; id: string }> = ({ kind, id }) => { const th = useTheme(); 
  const g = kind === "guardian";
  const q = useLoad(() => fetchRelations(kind, id), [kind, id]);
  return (
    <Panel title={`${g ? tr("wp5.PersonCardSheet.74") : tr("wp5.PersonCardSheet.75")}${q.data ? ` (${q.data.length})` : ""}`}>
      {q.loading && !q.data ? <DataState loading /> : q.error ? <DataState error onRetry={q.reload} /> : !q.data?.length ? <AppText color={th.x.subtitle} style={{ fontSize: 12.5 }}>{g ? tr("wp5.PersonCardSheet.60") : tr("wp5.PersonCardSheet.61")}</AppText> : q.data.map((l: Row) => {
        const flags = [{ label: REL[l["relationship"]] ?? l["relationship"] ?? "—" }, ...(l["verified"] ? [{ label: tr("wp5.PersonCardSheet.62"), tone: "mint" as const }] : []), ...(l["can_follow"] ? [{ label: tr("wp5.PersonCardSheet.63"), tone: "mint" as const }] : []), ...(l["can_pickup"] ? [{ label: tr("wp5.PersonCardSheet.64"), tone: "blue" as const }] : [])];
        if (g) {
          const s = l["students"] ?? {}; const e = (s.enrollments as Row[] | undefined)?.find((x) => x["status"] === "active"); const sec = e?.["sections"];
          return (
            <View key={l["id"]} style={{ backgroundColor: th.s.surface, borderRadius: 14, padding: 10, gap: 8 }}>
              <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{s.full_name}</AppText>
              <Flags items={flags} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <KV k={tr("wp5.PersonCardSheet.34")} v={sec?.grades?.stages?.name} /><KV k={tr("wp5.PersonCardSheet.35")} v={sec?.grades?.name} /><KV k={tr("wp5.PersonCardSheet.65")} v={sec?.name ?? (e ? "" : tr("wp5.PersonCardSheet.38"))} /><KV k={tr("wp5.PersonCardSheet.66")} v={STATUS[s.status] ?? s.status} />
                <KV k={tr("wp5.PersonCardSheet.67")} v={s.national_id} isLtr /><KV k={tr("wp5.PersonCardSheet.68")} v={s.csmart_no} isLtr />
              </View>
            </View>
          );
        }
        const p = l["guardians"] ?? {};
        return (
          <View key={l["id"]} style={{ backgroundColor: th.s.surface, borderRadius: 14, padding: 10, gap: 8 }}>
            <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{p.full_name}</AppText>
            <Flags items={flags} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <KV k={tr("wp5.PersonCardSheet.67")} v={p.national_id} isLtr /><KV k={tr("wp5.PersonCardSheet.69")} v={p.phone} isLtr /><KV k={tr("wp5.PersonCardSheet.70")} v={p.email} isLtr /><KV k={tr("wp5.PersonCardSheet.71")} v={p.user_id ? tr("wp5.PersonCardSheet.72") : tr("wp5.PersonCardSheet.73")} />
            </View>
          </View>
        );
      })}
    </Panel>
  );
};
