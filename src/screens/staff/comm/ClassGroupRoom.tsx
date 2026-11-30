/**
 * مجموعة الشعبة (web: src/components/comm/classes.tsx، ClassesTab مع only=مجموعة الفصل).
 * مجموعة تلقائية لكل شعبة وسنة: الطلاب والمعلمون المكلفون وأولياء الأمور الموثقون والمدير مشرفًا.
 * العضوية والإعدادات تتغير عبر class_group_* فقط؛ المدير يدير الأعضاء بأسباب مسجلة، والمعلم يرى طلاب الشعبة.
 * بدء محادثة مع طالب من القائمة (start_student_conversation) معطّل في الويب (false &&) فلا يظهر هنا أيضًا.
 */
/**
 * مجموعة الشعبة (web: src/components/comm/classes.tsx، ClassesTab مع only=مجموعة الفصل).
 * مجموعة تلقائية لكل شعبة وسنة: الطلاب والمعلمون المكلفون وأولياء الأمور الموثقون والمدير مشرفًا.
 * العضوية والإعدادات تتغير عبر class_group_* فقط؛ المدير يدير الأعضاء بأسباب مسجلة، والمعلم يرى طلاب الشعبة.
 * بدء محادثة مع طالب من القائمة (start_student_conversation) معطّل في الويب (false &&) فلا يظهر هنا أيضًا.
 */
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { SBadge, SCard, SSearch, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice } from "../../../components/ui";
import { StaffActions, StaffBtn, useStaffAsk } from "../../../components/staff/StaffKit";
import { DataState } from "../../../components/StudentKit";
import { Thread } from "../../shared/Conversations";
import { useAuth } from "../../../hooks/useAuth";
import { errorText, useLoad } from "../../../hooks/useLoad";
import {
  classGroupAddMember, classGroupCandidates, classGroupMembers, classGroupRemoveMember, classGroupRestoreAuto, classGroupSetRole,
  courseRoster, mySectionGroups, sectionCourse, setClassGroupSettings, type Row,
} from "../../../api/staff-comm";
import { fetchConversations, type Conversation } from "../../../api/family";
import { Block, Hint, PresenceChip, Sheet, ToggleRow, ltr } from "./common";
import { lastSeenText, usePresenceConv } from "../../../hooks/usePresence";
import { fetchPresenceConv } from "../../../api/staff-comm";
import { T } from "../../../theme/teacher";
import { t as tt } from "../../../i18n";
import { lazy } from "../../../i18n/wp7.lazy";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
const POST_LABEL: Record<string, string> = lazy(() => ({ all: tt("cgRoom.1"), moderators: tt("cgRoom.2"), staff_guardians: tt("cgRoom.3") }));
const REASON: Record<string, string> = lazy(() => ({ principal: tt("cgRoom.4"), teacher: tt("cgRoom.5"), student: tt("cgRoom.6"), guardian: tt("cgRoom.7"), manual: tt("cgRoom.8") }));

export const ClassGroupRoom: React.FC<{ conv: string; title?: string; school: string; onBack: () => void; preview?: { groups: Row[]; convs: Conversation[]; members?: Row[]; roster?: Row[]; candidates?: Row[]; view?: "members" | "roster" | "settings" | "adding" } }> = ({ conv, title, school, onBack, preview }) => {
  const { active } = useAuth();
  const role = active?.role ?? "";
  const teacher = role === "teacher";
  const simple = role === "student" || role === "guardian";
  const groups = useLoad(() => (preview ? Promise.resolve(preview.groups) : mySectionGroups(school)), [school, !!preview]);
  const convs = useLoad(() => (preview ? Promise.resolve(preview.convs) : fetchConversations(school)), [school, !!preview]);
  const [view, setView] = useState<"chat" | "members" | "roster">(preview?.view === "members" ? "members" : preview?.view === "roster" ? "roster" : "chat");
  const [settings, setSettings] = useState(preview?.view === "settings");
  const g = (groups.data ?? []).find((x) => x["conversation_id"] === conv);
  const current = (convs.data ?? []).find((c) => c.id === conv);
  const course = useLoad(() => (teacher && g ? sectionCourse(g["section_id"]) : Promise.resolve("")), [teacher, g?.["section_id"]]);
  const refresh = () => { groups.reload(); convs.reload(); };

  if (groups.loading && !groups.data) return <SSubPage title={title ?? tt("cgRoom.9")} onBack={onBack}><DataState loading /></SSubPage>;
  if (groups.error) return <SSubPage title={title ?? tt("cgRoom.9")} onBack={onBack}><DataState error onRetry={groups.reload} /></SSubPage>;
  if (!g) return <SSubPage title={title ?? tt("cgRoom.9")} onBack={onBack}><DataState empty emptyTitle={tt("cgRoom.10")} emptyHint={tt("cgRoom.11")} /></SSubPage>;

  if (view === "members" && g["can_manage"]) return <Members conv={conv} preview={preview} onBack={() => setView("chat")} onChanged={refresh} />;
  if (view === "roster") return <Roster course={course.data ?? ""} preview={preview} onBack={() => setView("chat")} />;

  const chips = (
    <SCard>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <SBadge label={String(g["section_label"] ?? "")} tone="muted" />
          {g["children"] ? <SBadge label={tt("cgRoom.12", { v0: g["children"] })} tone="mint" /> : null}
          <SBadge label={tt("cgRoom.13", { v0: ltr(g["students"] ?? 0), v1: ltr(g["members"] ?? 0) })} tone="muted" />
          {POST_LABEL[g["post_policy"]] ? <SBadge label={POST_LABEL[g["post_policy"]]!} tone="muted" /> : null}
        </View>
        {Number(g["members"]) <= 1 ? <Hint>{tt("cgRoom.14")}</Hint> : null}
        {g["can_manage"] ? (
          <StaffActions>
            <StaffBtn title={tt("cgRoom.15")} variant="secondary" onPress={() => setSettings(true)} />
            <StaffBtn title={tt("cgRoom.16")} variant="secondary" onPress={() => setView("members")} />
          </StaffActions>
        ) : null}
      </View>
    </SCard>
  );
  const c: Conversation = current ?? { id: conv, title: title ?? String(g["section_label"] ?? tt("cgRoom.9")), kind: "group", group_type: "section" };
  return (
    <>
      {current || convs.loading ? (
        <Thread key={conv} conv={{ ...c, title: c.title ?? title ?? null }} onBack={onBack} eyebrow={tt("cgRoom.9")} onChanged={refresh} topSlot={chips}
          extraActions={[...(g["can_manage"] ? [{ label: tt("cgRoom.16"), run: () => setView("members") }, { label: tt("cgRoom.15"), run: () => setSettings(true) }] : []), ...(!simple && !g["can_manage"] ? [{ label: tt("cgRoom.17"), run: () => setView("roster") }] : [])]} />
      ) : (
        <SSubPage title={title ?? tt("cgRoom.9")} onBack={onBack}>
          {chips}
          <Notice tone="info" title={g["can_manage"] ? tt("cgRoom.18") : tt("cgRoom.19")}>
            {g["can_manage"] ? tt("cgRoom.20") : tt("cgRoom.21")}
          </Notice>
        </SSubPage>
      )}
      {settings ? <ClassSettings conv={{ id: conv, ...(current ?? {}), post_policy: g["post_policy"], allow_replies: current?.allow_replies ?? true, allow_attachments: (current as Row | undefined)?.["allow_attachments"] ?? true }} onClose={() => setSettings(false)} onDone={refresh} /> : null}
    </>
  );
};

const ClassSettings: React.FC<{ conv: Row; onClose: () => void; onDone: () => void }> = ({ conv, onClose, onDone }) => { const th = useTheme(); const T = th.s; 
  const [cur, setCur] = useState<Row>(conv);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; t: string } | null>(null);
  const run = async (patch: { post?: string; replies?: boolean; files?: boolean }) => {
    setBusy(true); setMsg(null);
    try {
      await setClassGroupSettings(cur, patch);
      setCur({ ...cur, ...(patch.post !== undefined ? { post_policy: patch.post } : {}), ...(patch.replies !== undefined ? { allow_replies: patch.replies } : {}), ...(patch.files !== undefined ? { allow_attachments: patch.files } : {}) });
      setMsg({ tone: "success", t: tt("cgRoom.22") }); onDone();
    } catch (e) { setMsg({ tone: "error", t: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <Sheet visible title={tt("cgRoom.15")} onClose={onClose}>
      <View style={{ gap: 6, paddingBottom: 12 }}>
        <AppText weight="bold" color={T.text2} style={{ fontSize: 12.5 }}>{tt("cgRoom.23")}</AppText>
        {Object.entries(POST_LABEL).map(([k, l]) => <ToggleRow key={k} radio label={l} on={cur["post_policy"] === k} disabled={busy} onChange={() => void run({ post: k })} />)}
        <ToggleRow label={tt("cgRoom.24")} on={!!cur["allow_replies"]} disabled={busy} onChange={(v) => void run({ replies: v })} />
        <ToggleRow label={tt("cgRoom.25")} on={!!cur["allow_attachments"]} disabled={busy} onChange={(v) => void run({ files: v })} />
        <Hint>{tt("cgRoom.26")}</Hint>
        {msg ? <Notice tone={msg.tone}>{msg.t}</Notice> : null}
      </View>
    </Sheet>
  );
};

const Members: React.FC<{ conv: string; onBack: () => void; onChanged: () => void; preview?: { members?: Row[]; candidates?: Row[]; view?: string } }> = ({ conv, onBack, onChanged, preview }) => { const th = useTheme(); const T = th.s; 
  const ask = useStaffAsk();
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(preview?.view === "adding");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; t: string } | null>(null);
  const m = useLoad(() => (preview?.members ? Promise.resolve(preview.members) : classGroupMembers(conv)), [conv]);
  const presence = usePresenceConv(preview ? null : conv, fetchPresenceConv);
  const cand = useLoad(() => (preview?.candidates ? Promise.resolve(preview.candidates) : adding ? classGroupCandidates(conv, q.trim()) : Promise.resolve([] as Row[])), [conv, adding, q]);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ tone: "success", t: ok }); onChanged(); m.reload(); cand.reload(); } catch (e) { setMsg({ tone: "error", t: errorText(e) }); } finally { setBusy(false); }
  };
  const term = q.trim();
  const active = (m.data ?? []).filter((x) => !x["removed"] && (!term || String(x["full_name"]).includes(term)));
  const removed = (m.data ?? []).filter((x) => x["removed"]);
  return (
    <SSubPage title={tt("cgRoom.27")} subtitle={tt("cgRoom.28", { v0: ltr(active.length) })} onBack={onBack}>
      <StaffActions><StaffBtn title={adding ? tt("cgRoom.16") : tt("cgRoom.29")} variant="secondary" onPress={() => setAdding(!adding)} /></StaffActions>
      <SSearch value={q} onChange={setQ} placeholder={tt("cgRoom.30")} label={tt("cgRoom.30")} />
      {msg ? <Notice tone={msg.tone}>{msg.t}</Notice> : null}
      {adding ? (
        <DataState loading={cand.loading && !cand.data} error={cand.error} empty={!(cand.data ?? []).length} emptyTitle={tt("cgRoom.31")} onRetry={cand.reload}>
          {(cand.data ?? []).map((c) => (
            <SCard key={c["user_id"]}>
              <View style={{ gap: 6 }}>
                <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{c["full_name"]}</AppText>
                {c["label"] ? <Hint>{c["label"]}</Hint> : null}
                <StaffActions><StaffBtn title={tt("cgRoom.32")} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tt("cgRoom.33", { v0: c["full_name"] }), label: tt("cgRoom.34"), confirm: tt("cgRoom.32") }); if (r) await run(() => classGroupAddMember(conv, c["user_id"], r), tt("cgRoom.35")); }} /></StaffActions>
              </View>
            </SCard>
          ))}
          <Hint>{tt("cgRoom.36")}</Hint>
        </DataState>
      ) : (
        <DataState loading={m.loading && !m.data} error={m.error} empty={!active.length && !removed.length} emptyTitle={tt("cgRoom.37")} onRetry={m.reload}>
          {active.map((x) => {
            const reasons = (x["reasons"] ?? []) as string[];
            return (
              <SCard key={x["user_id"]}>
                <View style={{ gap: 6 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5, flex: 1 }}>{x["full_name"]}</AppText>
                    {x["role"] === "moderator" ? <SBadge label={tt("cgRoom.38")} tone="mint" /> : null}
                  </View>
                  <PresenceChip p={presence.get(x["user_id"]) ?? (preview?.members ? (x["presence"] as { online: boolean; last_seen: string | null } | undefined) : undefined)} text={(q) => (q.online ? tt("cgRoom.39") : lastSeenText(q.last_seen))} />
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{reasons.map((r) => <SBadge key={r} label={REASON[r] ?? r} tone="muted" />)}</View>
                  {!reasons.includes("principal") ? (
                    <StaffActions>
                      <StaffBtn title={x["role"] === "moderator" ? tt("cgRoom.40") : tt("cgRoom.41")} variant="ghost" disabled={busy} onPress={() => void run(() => classGroupSetRole(conv, x["user_id"], x["role"] === "moderator" ? "member" : "moderator"), tt("cgRoom.42"))} />
                      <StaffBtn title={tt("cgRoom.43")} variant="ghost" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tt("cgRoom.44", { v0: x["full_name"] }), label: tt("cgRoom.34"), confirm: tt("cgRoom.43") }); if (r) await run(() => classGroupRemoveMember(conv, x["user_id"], r), tt("cgRoom.45")); }} />
                      {x["overridden"] ? <StaffBtn title={tt("cgRoom.46")} variant="ghost" disabled={busy} onPress={() => void run(() => classGroupRestoreAuto(conv, x["user_id"]), tt("cgRoom.47"))} /> : null}
                    </StaffActions>
                  ) : null}
                </View>
              </SCard>
            );
          })}
          {removed.length ? <AppText weight="bold" color={T.text2} style={{ fontSize: 12.5 }}>{tt("cgRoom.48")}</AppText> : null}
          {removed.map((x) => (
            <SCard key={`r${x["user_id"]}`}>
              <View style={{ gap: 6 }}>
                <AppText color={T.text2} style={{ fontSize: 13.5 }}>{x["full_name"]}</AppText>
                <Hint>{tt("cgRoom.49", { v0: x["override_reason"] ?? "" })}</Hint>
                <StaffActions><StaffBtn title={tt("cgRoom.50")} variant="secondary" disabled={busy} onPress={() => void run(() => classGroupRestoreAuto(conv, x["user_id"]), tt("cgRoom.51"))} /></StaffActions>
              </View>
            </SCard>
          ))}
        </DataState>
      )}
      {ask.node}
    </SSubPage>
  );
};

const Roster: React.FC<{ course: string; onBack: () => void; preview?: { roster?: Row[] } }> = ({ course, onBack, preview }) => { const th = useTheme(); const T = th.s; 
  const [q, setQ] = useState("");
  const r = useLoad(() => (preview?.roster ? Promise.resolve(preview.roster) : course ? courseRoster(course) : Promise.resolve([] as Row[])), [course]);
  const list = useMemo(() => (r.data ?? []).filter((s) => !q.trim() || String(s["full_name"]).includes(q.trim())), [r.data, q]);
  return (
    <SSubPage title={tt("cgRoom.17")} subtitle={tt("cgRoom.52", { v0: ltr(r.data?.length ?? 0) })} onBack={onBack}>
      <SSearch value={q} onChange={setQ} placeholder={tt("cgRoom.53")} label={tt("cgRoom.53")} />
      <DataState loading={r.loading && !r.data} error={r.error} empty={!list.length} emptyTitle={r.data?.length ? tt("cgRoom.54") : tt("cgRoom.55")} onRetry={r.reload}>
        {list.map((s) => (
          <SCard key={s["student_id"]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText weight={s["unread"] > 0 ? "extrabold" : "semibold"} color={T.ink} style={{ fontSize: 13.5 }}>{s["full_name"]}</AppText>
                {!s["has_account"] ? <Hint>{tt("cgRoom.56")}</Hint> : null}
              </View>
              {s["unread"] > 0 ? <SBadge label={ltr(s["unread"])} tone="mint" /> : null}
            </View>
          </SCard>
        ))}
      </DataState>
    </SSubPage>
  );
};
