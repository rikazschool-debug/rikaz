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
import { T } from "../../../theme/teacher";
import { ltr, newKey, OpEmpty, OpPanel } from "./shared";
import { contactError, EMPTY_CONTACT, SP_PRIO, SUPPORT_TOPICS, topicName, type TicketContact } from "./sp-shared";
import { ROLE_LABELS, type Role } from "../../../api/types";

type Sel = (label: string, title: string, opts: [string, string][], cur: string, set: (v: string) => void) => React.ReactNode;

function useSelPickers() {
  const [choose, chooseNode] = useChoose();
  const pick = (title: string, opts: [string, string][], cur: string, set: (v: string) => void) =>
    choose(title, opts.map((o) => o[0]), (l) => set(opts.find((o) => o[0] === l)?.[1] ?? ""), undefined, opts.find((o) => o[1] === cur)?.[0]);
  const sel: Sel = (label, title, opts, cur, set) => (
    <View style={{ gap: 4 }}>
      <AppText variant="label" color={T.ink}>{label}</AppText>
      <Button title={opts.find((o) => o[1] === cur)?.[0] ?? "اختر"} variant="secondary" onPress={() => pick(title, opts, cur, set)} />
    </View>
  );
  return { sel, chooseNode };
}

/** الحقول المشتركة لبيانات التواصل (TicketFields في الويب). */
export function SpTicketFields({ value, onChange, sel }: { value: TicketContact; onChange: (v: TicketContact) => void; sel: Sel }) {
  const topic = SUPPORT_TOPICS.find((t) => t.id === value.topic);
  return (
    <View style={st.fields}>
      {sel("التصنيف الرئيسي", "التصنيف الرئيسي", [["بدون تصنيف", ""], ...SUPPORT_TOPICS.map((t): [string, string] => [t.name, t.id])], value.topic, (v) => onChange({ ...value, topic: v, subtopic: "" }))}
      {topic ? sel("التصنيف الفرعي", "التصنيف الفرعي", [["اختر التصنيف الفرعي", ""], ...topic.children.map((c): [string, string] => [c, c])], value.subtopic, (v) => onChange({ ...value, subtopic: v })) : null}
      <TextField label="اسم صاحب التواصل" value={value.contact_name} onChangeText={(v) => onChange({ ...value, contact_name: v })} maxLength={100} />
      <TextField label="رقم الهاتف" value={value.contact_phone} onChangeText={(v) => onChange({ ...value, contact_phone: v })} maxLength={16} keyboardType="phone-pad" />
    </View>
  );
}

/** تذكرة شخصية (mode own) — لولي الأمر/الموظف/المالك. */
export function SpOwnTicket({ orgId, schoolId, role, onDone, onCancel, onInternal }: {
  orgId: string | null; schoolId: string | null; role: string; onDone: (id: string) => void; onCancel: () => void; onInternal?: () => void;
}) {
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
      if (title.trim().length < 3 || body.trim().length < 5) { setErr("اكتب عنوانًا واضحًا ووصفًا للمشكلة"); return null; }
      setErr(null);
      const id = await supportSubmit({ mode: "own", scope, school: schoolId, title, body, priority: prio, category: cat || null, student: student || null, client_key: key, ...contact });
      onDone(id);
      return id;
    }, "أُرسلت التذكرة");

  return (
    <OpPanel title="تذكرة جديدة" end={onInternal ? <Button title="إنشاء تذكرة داخلية" variant="secondary" onPress={onInternal} /> : null}>
      {node}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {cats.error || kids.error ? <Notice tone="error">{errorText(null, "تعذّر تحميل بيانات النموذج")}</Notice> : null}
      {canPlatform ? sel("الجهة", "الجهة", [...(role !== "org_owner" ? ([["دعم المدرسة (داخلي)", "school"]] as [string, string][]) : []), ["دعم منصة ركاز", "platform"]], scope, (v) => { setScope(v as "school" | "platform"); setCat(""); }) : null}
      <TextField label="العنوان" value={title} onChangeText={setTitle} maxLength={200} />
      <TextField label="الوصف" value={body} onChangeText={setBody} maxLength={8000} multiline />
      <SpTicketFields value={contact} onChange={setContact} sel={sel} />
      {sel("التصنيف", "التصنيف", [["بدون", ""], ...((cats.data ?? []).filter((c) => c.is_active).map((c): [string, string] => [String(c.name), String(c.id)]))], cat, setCat)}
      {sel("الأولوية", "الأولوية", Object.entries(SP_PRIO).map(([k, v]): [string, string] => [v, k]), prio, setPrio)}
      {role === "guardian" ? sel("الابن المعني (اختياري)", "الابن المعني", [["لا يخص ابنًا محددًا", ""], ...((kids.data ?? []).map((k): [string, string] => [String(k.full_name), String(k.id)]))], student, setStudent) : null}
      <AppText variant="micro" color={T.text2}>يمكنك إرفاق ملفات بعد إنشاء التذكرة من صفحة تفاصيلها.</AppText>
      <View style={st.actions}>
        <Button title="إرسال التذكرة" onPress={() => void submit()} disabled={busy} />
        <Button title="إلغاء" variant="secondary" onPress={onCancel} />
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

  if (!branches.length) return <OpEmpty title="لا تملك إنشاء تذاكر داخلية" hint="يحدد مالك المؤسسة من ينشئ التذاكر الداخلية لكل فرع." />;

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
    if (!school) return setErr("اختر المدرسة أو الفرع أولًا");
    if (title.trim().length < 3) return setErr("اكتب عنوانًا واضحًا");
    if (body.trim().length < 5) return setErr("اكتب وصفًا للمشكلة");
    if (uploading || failed) return setErr("انتظر اكتمال رفع الملفات أو أزل الفاشل منها");
    setErr(null); setReview(true);
  };
  const submit = () =>
    run(async () => {
      const id = await supportSubmit({ mode: "internal", school, title, body, priority: prio, category: cat || null, assignee: who?.user_id ?? null, client_key: key, dept: null, files: files.flatMap((f) => (f.id ? [f.id] : [])), ...contact });
      onDone(id);
      return id;
    }, who ? `أُنشئت التذكرة وأُسندت إلى ${who.name}` : "أُنشئت التذكرة في قائمة غير المسندة");

  return (
    <OpPanel title="تذكرة داخلية لفرع" end={<Button title={owner ? "تذكرة لدعم المنصة" : "تذكرة أخرى"} variant="secondary" onPress={onOwn} />}>
      {node}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {cats.error ? <Notice tone="error">{errorText(null, "تعذّر تحميل التصنيفات")}</Notice> : null}
      {pickBranch && !review
        ? sel("المدرسة / الفرع", "المدرسة / الفرع", [["اختر", ""], ...branches.map((s): [string, string] => [s.name, s.id])], school, (v) => void changeSchool(v))
        : null}
      {!pickBranch ? <AppText variant="label" color={T.ink}>المدرسة / الفرع: {schoolName ?? "—"}</AppText> : null}
      {!review ? (
        <>
          <TextField label="العنوان" value={title} onChangeText={setTitle} maxLength={200} />
          <TextField label="الوصف" value={body} onChangeText={setBody} maxLength={8000} multiline />
          <SpTicketFields value={contact} onChange={setContact} sel={sel} />
          {sel("تصنيف المشكلة", "تصنيف المشكلة", [["بدون", ""], ...((cats.data ?? []).filter((c) => c.is_active).map((c): [string, string] => [String(c.name), String(c.id)]))], cat, setCat)}
          {sel("الأولوية", "الأولوية", Object.entries(SP_PRIO).map(([k, v]): [string, string] => [v, k]), prio, setPrio)}
          {school && canAssign ? sel("إسناد إلى موظف", "إسناد إلى موظف",
            [["بدون إسناد", ""], ...((newAssignees.data ?? []).map((a): [string, string] => [`${a.name} · ${ROLE_LABELS[a.role as Role] ?? a.role}`, String(a.user_id)]))],
            who?.user_id ?? "", (v) => setWho((newAssignees.data ?? []).map((a) => ({ user_id: String(a.user_id), name: String(a.name), role: String(a.role) })).find((a) => a.user_id === v) ?? null)) : null}
          {school && canAssign && newAssignees.data && !newAssignees.data.length ? <AppText variant="micro" color={T.text2}>لا يوجد موظفون نشطون في هذا الفرع.</AppText> : null}
          <View style={st.files}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <AppText variant="label" color={T.ink} style={{ flex: 1 }}>المرفقات</AppText>
              <Button title="إرفاق ملف" variant="secondary" onPress={() => void addFile()} disabled={!school} />
            </View>
            {files.map((f) => (
              <View key={f.key} style={st.fileRow}>
                <AppText color={T.ink} style={{ flex: 1, fontSize: 12.5 }}>{f.name}</AppText>
                <AppText color={f.state === "failed" ? T.danger : T.text2} style={{ fontSize: 11 }}>{f.state === "uploading" ? "يُرفع…" : f.state === "ok" ? "جاهز" : "فشل الرفع"}</AppText>
                <Button title="إزالة" variant="secondary" onPress={() => void removeFile(f)} />
              </View>
            ))}
          </View>
          <View style={st.actions}>
            <Button title="متابعة للمراجعة" onPress={check} disabled={uploading || failed} />
            <Button title="إلغاء" variant="secondary" onPress={onCancel} />
          </View>
          {uploading || failed ? <AppText variant="micro" color={T.text2}>{uploading ? "بانتظار اكتمال رفع الملفات" : "أعد رفع الملف الفاشل أو أزله"}</AppText> : null}
        </>
      ) : (
        <View style={st.review} accessibilityLabel="ملخص التذكرة">
          <AppText weight="bold" color={T.ink} style={{ fontSize: 14 }}>راجع قبل الحفظ</AppText>
          <AppText color={T.ink} style={{ fontSize: 13 }}>الفرع: {schoolName ?? "—"}</AppText>
          <AppText color={T.ink} style={{ fontSize: 13 }}>التصنيف: {contact.topic ? `${topicName(contact.topic)} — ${contact.subtopic}` : "بدون تصنيف"}</AppText>
          <AppText color={T.ink} style={{ fontSize: 13 }}>صاحب التواصل: {contact.contact_name || "—"} · الهاتف: {ltr(contact.contact_phone || "—")}</AppText>
          <AppText color={T.ink} style={{ fontSize: 13 }}>المسؤول: {who ? `${who.name} · ${ROLE_LABELS[who.role as Role] ?? who.role}` : "بلا مسؤول (قائمة غير المسندة)"}</AppText>
          <AppText color={T.ink} style={{ fontSize: 13 }}>المرفقات: {files.length ? files.map((f) => f.name).join("، ") : "لا يوجد"}</AppText>
          <View style={st.actions}>
            <Button title="تأكيد وإنشاء التذكرة" onPress={() => void submit()} disabled={busy} />
            <Button title="تعديل" variant="secondary" onPress={() => setReview(false)} disabled={busy} />
          </View>
        </View>
      )}
      {chooseNode}
    </OpPanel>
  );
}

const st = StyleSheet.create({
  fields: { gap: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: T.hairline, paddingVertical: 12 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  files: { gap: 6 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: T.well, borderRadius: 10, padding: 8 },
  review: { gap: 6, backgroundColor: T.well, borderRadius: 12, padding: 12 },
});
