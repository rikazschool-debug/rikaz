// Ops (ws/14): new support ticket — native mirror of web OwnTicket (support/support.tsx) + InternalTicket (support/internal-ticket.tsx) + TicketFields.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useRunner } from "../../../components/staff/StaffKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { useLoad, errorText } from "../../../hooks/useLoad";
import {
  supportCategories, supportDraftFileCreate, supportFileRelease, supportMyChildren, supportNewAssignees, supportSubmit,
  uploadOpsFile, type Row, type SupportBranch,
} from "../../../api/staff-ops";
import { newKey, OpEmpty, OpPanel } from "./shared";
import { contactError, EMPTY_CONTACT, SP_PRIO, SUPPORT_TOPICS, subLabel, topicName, type TicketContact } from "./sp-shared";
import { ROLE_LABELS, type Role } from "../../../api/types";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

type Sel = (label: string, title: string, opts: [string, string][], cur: string, set: (v: string) => void) => React.ReactNode;

function useSelPickers() {  const th = useTheme(); useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const [choose, chooseNode] = useChoose();
  const pick = (title: string, opts: [string, string][], cur: string, set: (v: string) => void) =>
    choose(title, opts.map((o) => o[0]), (l) => set(opts.find((o) => o[0] === l)?.[1] ?? ""), undefined, opts.find((o) => o[1] === cur)?.[0]);
  const sel: Sel = (label, title, opts, cur, set) => (
    <View style={{ gap: 4 }}>
      <AppText variant="label" color={th.s.ink}>{label}</AppText>
      <Button title={opts.find((o) => o[1] === cur)?.[0] ?? tr("wp2.mqLive.9")} variant="secondary" onPress={() => pick(title, opts, cur, set)} />
    </View>
  );
  return { sel, chooseNode };
}

/** الحقول المشتركة لبيانات التواصل (TicketFields في الويب). */
export function SpTicketFields({ value, onChange, sel }: { value: TicketContact; onChange: (v: TicketContact) => void; sel: Sel }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const topic = SUPPORT_TOPICS.find((t) => t.id === value.topic);
  return (
    <View style={st.fields}>
      {sel(tr("wp2.spForm.1"), tr("wp2.spForm.1"), [[tr("wp2.spForm.2"), ""], ...SUPPORT_TOPICS.map((t): [string, string] => [t.name, t.id])], value.topic, (v) => onChange({ ...value, topic: v, subtopic: "" }))}
      {topic ? sel(tr("wp2.spForm.3"), tr("wp2.spForm.3"), [[tr("wp2.spForm.4"), ""], ...topic.children.map((c): [string, string] => [subLabel(c), c])], value.subtopic, (v) => onChange({ ...value, subtopic: v })) : null}
      <TextField label={tr("wp2.spDet.15")} value={value.contact_name} onChangeText={(v) => onChange({ ...value, contact_name: v })} maxLength={100} />
      <TextField label={tr("wp2.spDet.16")} value={value.contact_phone} onChangeText={(v) => onChange({ ...value, contact_phone: v })} maxLength={16} keyboardType="phone-pad" />
    </View>
  );
}

/** تذكرة شخصية (mode own) — لولي الأمر/الموظف/المالك. */
export function SpOwnTicket({ orgId, schoolId, role, onDone, onCancel, onInternal }: {
  orgId: string | null; schoolId: string | null; role: string; onDone: (id: string) => void; onCancel: () => void; onInternal?: () => void;
}) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const canPlatform = role === "org_owner" || role === "principal";
  const [scope, setScope] = useState<"school" | "platform">(role === "org_owner" ? "platform" : "school");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [prio, setPrio] = useState("normal");
  const [cat, setCat] = useState("");
  const [student, setStudent] = useState("");
  const [contact, setContact] = useState<TicketContact>({ ...EMPTY_CONTACT });
  const [err, setErr] = useState<string | null>(null);
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const { sel, chooseNode } = useSelPickers();
  const cats = useLoad(() => (orgId ? supportCategories(scope, orgId) : Promise.resolve([] as Row[])), [scope, orgId]);
  const kids = useLoad(() => (role === "guardian" && schoolId ? supportMyChildren(schoolId) : Promise.resolve([] as Row[])), [role, schoolId]);

  const submit = () =>
    run(async () => {
      if (!schoolId) throw new Error("no-school");
      const cerr = contactError(contact);
      if (cerr) { setErr(cerr); return null; }
      if (title.trim().length < 3 || body.trim().length < 5) { setErr(tr("wp2.spForm.5")); return null; }
      setErr(null);
      const id = await supportSubmit({ mode: "own", scope, school: schoolId, title, body, priority: prio, category: cat || null, student: student || null, client_key: key, ...contact });
      onDone(id);
      return id;
    }, tr("wp2.spForm.6"));

  return (
    <OpPanel title={tr("wp2.spForm.7")} end={onInternal ? <Button title={tr("wp2.spForm.8")} variant="secondary" onPress={onInternal} /> : null}>
      {node}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {cats.error || kids.error ? <Notice tone="error">{errorText(null, tr("wp2.spForm.9"))}</Notice> : null}
      {canPlatform ? sel(tr("wp2.spForm.10"), tr("wp2.spForm.10"), [...(role !== "org_owner" ? ([[tr("wp2.spForm.11"), "school"]] as [string, string][]) : []), [tr("wp2.spForm.12"), "platform"]], scope, (v) => { setScope(v as "school" | "platform"); setCat(""); }) : null}
      <TextField label={tr("wp2.wa.53")} value={title} onChangeText={setTitle} maxLength={200} />
      <TextField label={tr("wp2.mqLive.10")} value={body} onChangeText={setBody} maxLength={8000} multiline />
      <SpTicketFields value={contact} onChange={setContact} sel={sel} />
      {sel(tr("wp2.auTpl.24"), tr("wp2.auTpl.24"), [[tr("wp2.mqLive.11"), ""], ...((cats.data ?? []).filter((c) => c.is_active).map((c): [string, string] => [String(c.name), String(c.id)]))], cat, setCat)}
      {sel(tr("wp2.auRul.4"), tr("wp2.auRul.4"), Object.entries(SP_PRIO).map(([k, v]): [string, string] => [v, k]), prio, setPrio)}
      {role === "guardian" ? sel(tr("wp2.spForm.13"), tr("wp2.spDet.20"), [[tr("wp2.spForm.14"), ""], ...((kids.data ?? []).map((k): [string, string] => [String(k.full_name), String(k.id)]))], student, setStudent) : null}
      <AppText variant="micro" color={th.s.text2}>{tr("wp2.spForm.40")}</AppText>
      <View style={st.actions}>
        <Button title={tr("wp2.spForm.15")} onPress={() => void submit()} disabled={busy} />
        <Button title={tr("wp2.wa.56")} variant="secondary" onPress={onCancel} />
      </View>
      {chooseNode}
    </OpPanel>
  );
}

type DraftFile = { key: string; id?: string; name: string; state: "uploading" | "ok" | "failed" };

/** تذكرة داخلية لفرع (mode internal) — مالك/مدير بصلاحية support.create، مع مراجعة قبل الحفظ ومرفقات مسودة. */
export function SpInternalTicket({ orgId, role, branches, assignable, onDone, onCancel, onOwn }: {
  orgId: string | null; role: string; branches: SupportBranch[]; assignable: SupportBranch[];
  onDone: (id: string) => void; onCancel: () => void; onOwn: () => void;
}) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const owner = role === "org_owner";
  const pickBranch = branches.length > 1;
  const [school, setSchool] = useState(pickBranch ? "" : (branches[0]?.id ?? ""));
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [prio, setPrio] = useState("normal");
  const [cat, setCat] = useState("");
  const [contact, setContact] = useState<TicketContact>({ ...EMPTY_CONTACT });
  const [who, setWho] = useState<{ user_id: string; name: string; role: string } | null>(null);
  const [files, setFiles] = useState<DraftFile[]>([]);
  const [review, setReview] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [key] = useState(newKey);
  const { busy, run, node } = useRunner();
  const { sel, chooseNode } = useSelPickers();
  const cats = useLoad(() => (orgId ? supportCategories("school", orgId) : Promise.resolve([] as Row[])), [orgId]);
  const canAssign = assignable.some((b) => b.id === school);
  const newAssignees = useLoad(() => (school && canAssign ? supportNewAssignees(school) : Promise.resolve([] as Row[])), [school, canAssign]);
  const schoolName = branches.find((s) => s.id === school)?.name;
  const uploading = files.some((f) => f.state === "uploading");
  const failed = files.some((f) => f.state === "failed");

  if (!branches.length) return <OpEmpty title={tr("wp2.spForm.16")} hint={tr("wp2.spForm.17")} />;

  const changeSchool = async (v: string) => {
    for (const f of files) if (f.id) await supportFileRelease(f.id).catch(() => undefined);
    setSchool(v); setWho(null); setFiles([]);
  };
  const patch = (k: string, p: Partial<DraftFile>) => setFiles((fs) => fs.map((f) => (f.key === k ? { ...f, ...p } : f)));
  const addFile = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true });
    if (picked.canceled || !picked.assets[0] || !school) return;
    const a = picked.assets[0];
    const f: DraftFile = { key: newKey(), name: a.name, state: "uploading" };
    setFiles((fs) => [...fs, f]);
    let recId: string | undefined;
    const res = await uploadOpsFile(
      { uri: a.uri, name: a.name, mime: a.mimeType ?? "application/octet-stream", size: a.size ?? 0 },
      async () => {
        const rec = await supportDraftFileCreate(school, { name: a.name, mime: a.mimeType ?? "application/octet-stream", size: a.size ?? 0 });
        recId = rec.id;
        return rec;
      },
      supportFileRelease,
    );
    patch(f.key, res === "ok" ? { state: "ok", id: recId } : { state: "failed" });
  };
  const removeFile = async (f: DraftFile) => {
    if (f.id) await supportFileRelease(f.id).catch(() => undefined);
    setFiles((fs) => fs.filter((x) => x.key !== f.key));
  };

  const check = () => {
    const cerr = contactError(contact);
    if (cerr) return setErr(cerr);
    if (!school) return setErr(tr("wp2.spForm.18"));
    if (title.trim().length < 3) return setErr(tr("wp2.spForm.19"));
    if (body.trim().length < 5) return setErr(tr("wp2.spForm.20"));
    if (uploading || failed) return setErr(tr("wp2.spForm.21"));
    setErr(null); setReview(true);
  };
  const submit = () =>
    run(async () => {
      const id = await supportSubmit({ mode: "internal", school, title, body, priority: prio, category: cat || null, assignee: who?.user_id ?? null, client_key: key, dept: null, files: files.flatMap((f) => (f.id ? [f.id] : [])), ...contact });
      onDone(id);
      return id;
    }, who ? tr("wp2.spForm.22", { p0: who.name }) : tr("wp2.spForm.23"));

  return (
    <OpPanel title={tr("wp2.spForm.24")} end={<Button title={owner ? tr("wp2.spForm.25") : tr("wp2.spForm.26")} variant="secondary" onPress={onOwn} />}>
      {node}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {cats.error ? <Notice tone="error">{errorText(null, tr("wp2.spForm.27"))}</Notice> : null}
      {pickBranch && !review
        ? sel(tr("wp2.spForm.28"), tr("wp2.spForm.28"), [[tr("wp2.mqLive.9"), ""], ...branches.map((s): [string, string] => [s.name, s.id])], school, (v) => void changeSchool(v))
        : null}
      {!pickBranch ? <AppText variant="label" color={th.s.ink}>{tr("wp2.extra.53", { p0: schoolName ?? "—" })}</AppText> : null}
      {!review ? (
        <>
          <TextField label={tr("wp2.wa.53")} value={title} onChangeText={setTitle} maxLength={200} />
          <TextField label={tr("wp2.mqLive.10")} value={body} onChangeText={setBody} maxLength={8000} multiline />
          <SpTicketFields value={contact} onChange={setContact} sel={sel} />
          {sel(tr("wp2.spForm.29"), tr("wp2.spForm.29"), [[tr("wp2.mqLive.11"), ""], ...((cats.data ?? []).filter((c) => c.is_active).map((c): [string, string] => [String(c.name), String(c.id)]))], cat, setCat)}
          {sel(tr("wp2.auRul.4"), tr("wp2.auRul.4"), Object.entries(SP_PRIO).map(([k, v]): [string, string] => [v, k]), prio, setPrio)}
          {school && canAssign ? sel(tr("wp2.mqLive.14"), tr("wp2.mqLive.14"),
            [[tr("wp2.mqLive.15"), ""], ...((newAssignees.data ?? []).map((a): [string, string] => [`${a.name} · ${ROLE_LABELS[a.role as Role] ?? a.role}`, String(a.user_id)]))],
            who?.user_id ?? "", (v) => setWho((newAssignees.data ?? []).map((a) => ({ user_id: String(a.user_id), name: String(a.name), role: String(a.role) })).find((a) => a.user_id === v) ?? null)) : null}
          {school && canAssign && newAssignees.data && !newAssignees.data.length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.spForm.41")}</AppText> : null}
          <View style={st.files}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <AppText variant="label" color={th.s.ink} style={{ flex: 1 }}>{tr("wp2.mtDet.78")}</AppText>
              <Button title={tr("wp2.spDet.57")} variant="secondary" onPress={() => void addFile()} disabled={!school} />
            </View>
            {files.map((f) => (
              <View key={f.key} style={st.fileRow}>
                <AppText color={th.s.ink} style={{ flex: 1, fontSize: 12.5 }}>{f.name}</AppText>
                <AppText color={f.state === "failed" ? th.s.danger : th.s.text2} style={{ fontSize: 11 }}>{f.state === "uploading" ? tr("wp2.spForm.30") : f.state === "ok" ? tr("wp2.spForm.31") : tr("wp2.spForm.32")}</AppText>
                <Button title={tr("wp2.mtBus.34")} variant="secondary" onPress={() => void removeFile(f)} />
              </View>
            ))}
          </View>
          <View style={st.actions}>
            <Button title={tr("wp2.spForm.33")} onPress={check} disabled={uploading || failed} />
            <Button title={tr("wp2.wa.56")} variant="secondary" onPress={onCancel} />
          </View>
          {uploading || failed ? <AppText variant="micro" color={th.s.text2}>{uploading ? tr("wp2.spForm.34") : tr("wp2.spForm.35")}</AppText> : null}
        </>
      ) : (
        <View style={st.review} accessibilityLabel={tr("wp2.spForm.36")}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 14 }}>{tr("wp2.spForm.42")}</AppText>
          <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.extra.54", { p0: schoolName ?? "—" })}</AppText>
          <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.extra.55", { p0: contact.topic ? `${topicName(contact.topic)} — ${subLabel(contact.subtopic)}` : tr("wp2.spForm.2") })}</AppText>
          <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.extra.56", { p0: contact.contact_name || "—", p1: ltr(contact.contact_phone || "—") })}</AppText>
          <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.extra.57", { p0: who ? `${who.name} · ${ROLE_LABELS[who.role as Role] ?? who.role}` : tr("wp2.spForm.37") })}</AppText>
          <AppText color={th.s.ink} style={{ fontSize: 13 }}>{tr("wp2.extra.58", { p0: files.length ? files.map((f) => f.name).join(tr("wp2.wa.67")) : tr("wp2.spForm.38") })}</AppText>
          <View style={st.actions}>
            <Button title={tr("wp2.spForm.39")} onPress={() => void submit()} disabled={busy} />
            <Button title={tr("wp2.wa.79")} variant="secondary" onPress={() => setReview(false)} disabled={busy} />
          </View>
        </View>
      )}
      {chooseNode}
    </OpPanel>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  fields: { gap: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: th.s.hairline, paddingVertical: 12 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  files: { gap: 6 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: th.s.well, borderRadius: 10, padding: 8 },
  review: { gap: 6, backgroundColor: th.s.well, borderRadius: 12, padding: 12 },
});
