/** الكادر التعليمي والإداري: دليل الموارد البشرية للقراءة مع تعديل الإسناد والوسوم.
 *  مصدر الويب: src/routes/_authenticated/app/teachers.tsx (StaffPage) + components/staff-directory.tsx + staff-directory-model.ts + staff-directory-actions.tsx.
 *  مفاتيح الصلاحية: people_staff.view (أو مدير/مالك)، people_identity.view (عمود الهوية)؛ الإسناد والوسوم تحكمها أعلام staff_directory_tools لكل موظف (assignment_edit / tags_edit) والخادم هو الحكم. */
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { SCard, SSection } from "../../../components/student/SKit";
import { SSearch } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { SelectField } from "../../../components/SelectField";
import { StaffActions, StaffBtn, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { Check, UserRound, Users } from "../../../lib/icons";
import { useLoad } from "../../../hooks/useLoad";
import { fetchDirectory, fetchDirectoryTools, fetchHrIdentity, updateDirectory, type DirectoryRow, type StaffTools } from "../../../api/staff-teachers";
import { ACCOUNT_LABEL, staffCounts } from "../../../lib/staffCaps.teachers";
import { FilterButton, FormSheet, ltr, presenceChips, usePresenceMap, type FilterOpt } from "./parts";
import { t as tr } from "../../../i18n";
import { fmtNumber } from "../../../i18n/core";
import { lz } from "../../../i18n/lazy";

type FKey = "department" | "job_title" | "assignment_note" | "tag" | "account";
const FILTERS: [FKey, string, string][] = lz([["department", "§w11.126", "§w11.1173"], ["job_title", "§w11.1174", "§w11.1175"], ["assignment_note", "§w11.1176", "§w11.1177"], ["tag", "§w11.1178", ""], ["account", "§w11.1179", ""]]);
const NONE = "__null";
const nf = { format: (n: number) => fmtNumber(n) };

export const StaffDirectoryView: React.FC<{ school: string; idView: boolean }> = ({ school, idView }) => {
  const th = useTheme(); 
  const dir = useLoad(() => fetchDirectory(school), [school]);
  const tools = useLoad<StaffTools | null>(() => fetchDirectoryTools(school), [school]);
  const ident = useLoad(() => (idView ? fetchHrIdentity(school) : Promise.resolve(new Map<string, string | null>())), [school, idView]);
  const presence = usePresenceMap(school);
  const [s, setS] = useState("");
  const [filters, setFilters] = useState<Partial<Record<FKey, string[]>>>({});
  const [picked, setPicked] = useState<string[]>([]);
  const [mode, setMode] = useState<"assignment" | "tags" | null>(null);
  const { busy, run, setMsg, node } = useRunner();
  const ask = useStaffAsk();
  const T = tools.data;
  const tagView = T?.tag_view === true;
  const tagOpts = T?.tags ?? [];
  const all = dir.data ?? [];
  const idOf = (r: DirectoryRow) => ident.data?.get(r.employee_id) ?? "";
  const tagsOf = (id: string) => { const ids = T?.employees[id]?.tags ?? []; return tagOpts.filter((t) => ids.includes(t.id)); };
  const options = (k: FKey, empty: string): FilterOpt[] => {
    if (k === "account") return (Object.entries(ACCOUNT_LABEL) as [string, string][]).map(([value, label]) => ({ value, label }));
    if (k === "tag") return tagOpts.map((t) => ({ value: t.id, label: t.name }));
    const vals = [...new Set(all.map((r) => r[k]))].sort((a, b) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a.localeCompare(b, "ar")));
    return vals.map((v) => ({ value: v ?? NONE, label: v ?? empty }));
  };
  const rows = useMemo(() => {
    const term = s.trim();
    const sel = (k: FKey, v: string | null) => !filters[k]?.length || filters[k]!.includes(v ?? NONE);
    return all.filter((r) => sel("department", r.department) && sel("job_title", r.job_title) && sel("assignment_note", r.assignment_note) && sel("account", r.account)
      && (!tagView || !filters.tag?.length || (T?.employees[r.employee_id]?.tags ?? []).some((t) => filters.tag!.includes(t)))
      && (!term || [r.full_name, r.employee_no, r.job_title, r.assignment_note, idView ? ident.data?.get(r.employee_id) : ""].some((v) => (v ?? "").includes(term))));
  }, [all, s, filters, tagView, T, idView, ident.data]);
  const counts = staffCounts(all);
  const editable = (r: DirectoryRow) => !!T?.employees[r.employee_id]?.assignment_edit || !!T?.employees[r.employee_id]?.tags_edit;
  const anyEdit = all.some(editable);
  const pk = rows.filter((r) => picked.includes(r.employee_id));
  const canAssign = pk.length > 0 && pk.every((r) => T?.employees[r.employee_id]?.assignment_edit);
  const canTags = pk.length > 0 && pk.every((r) => T?.employees[r.employee_id]?.tags_edit);
  const toggle = (id: string) => setPicked((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const reloadAll = () => { dir.reload(); tools.reload(); ident.reload(); };
  return (
    <>
      {node}
      <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{tr("w11.1180")}</AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {Object.entries(counts).map(([label, n]) => (
          <View key={label} style={{ width: "48.5%" }}>
            <SCard><AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{label}</AppText><AppText weight="extrabold" color={th.x.title} style={{ fontSize: 22, lineHeight: 30 }}>{nf.format(n)}</AppText></SCard>
          </View>
        ))}
      </View>
      <SSearch value={s} onChange={setS} placeholder={tr("w11.1181")} label={tr("w11.1181")} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {FILTERS.filter(([k]) => k !== "tag" || tagView).map(([k, label, empty]) => (
          <FilterButton key={k} multi label={label} options={options(k, empty)} value={filters[k] ?? []} onChange={(v) => setFilters((o) => ({ ...o, [k]: v }))} />
        ))}
      </View>
      {tools.error ? <Notice tone="error">{tr("w11.1182")} <AppText weight="bold" color={th.x.link} onPress={tools.reload}>{tr("w11.1183")}</AppText></Notice> : null}
      {idView && ident.error ? <Notice tone="error">{tr("w11.1184")} <AppText weight="bold" color={th.x.link} onPress={ident.reload}>{tr("w11.1183")}</AppText></Notice> : null}
      {T && !anyEdit ? <Notice>{tr("w11.1185")}</Notice> : null}
      {pk.length > 0 ? (
        <SCard>
          <AppText weight="bold" color={th.x.title} style={{ fontSize: 13.5, lineHeight: 21, marginBottom: 8 }}>{tr("w11.1186")} {nf.format(pk.length)}</AppText>
          <StaffActions>
            {canAssign ? <StaffBtn title={tr("w11.1176")} variant="secondary" disabled={busy} onPress={() => setMode("assignment")} /> : null}
            {canTags ? <StaffBtn title={tr("w11.1178")} variant="secondary" disabled={busy} onPress={() => setMode("tags")} /> : null}
            <StaffBtn title={tr("w11.1187")} variant="ghost" onPress={() => setPicked([])} />
          </StaffActions>
        </SCard>
      ) : anyEdit && rows.length > 0 ? (
        <StaffActions><StaffBtn title={tr("w11.1188")} variant="ghost" onPress={() => setPicked(rows.filter(editable).map((r) => r.employee_id))} /></StaffActions>
      ) : null}
      <SSection title={tr("w11.1189")} />
      <StaffList loading={dir.loading} error={dir.error} rows={rows} emptyTitle={all.length ? tr("w11.1190") : tr("w11.1191")} onRetry={reloadAll} render={(r) => {
        const on = picked.includes(r.employee_id);
        const tg = tagView ? tagsOf(r.employee_id) : [];
        return (
          <StaffRow key={r.employee_id} icon={on ? Check : r.kind === "تعليمي" ? Users : UserRound} tone={on ? "blue" : r.account === "linked" ? "mint" : "muted"} title={r.full_name}
            onPress={anyEdit && editable(r) ? () => toggle(r.employee_id) : undefined}
            lines={[tr("w11.1192", { p0: ltr(r.employee_no) }), idView ? tr("w11.1193", { p0: ltr(idOf(r)) }) : null, tr("w11.1194", { p0: ltr(r.phone) }), tr("w11.1195", { p0: r.department || "—", p1: r.job_title || "—" }), tr("w11.1196", { p0: r.assignment_note || "—" })]}
            chips={[{ label: ACCOUNT_LABEL[r.account], tone: r.account === "linked" ? "mint" : "muted" }, ...tg.map((t) => ({ label: t.name, tone: "violet" as const })), ...presenceChips(presence?.get(r.employee_id))]} />
        );
      }} />
      <SheetAction school={school} mode={mode} ids={pk.map((r) => r.employee_id)} initial={pk.length === 1 ? pk[0]?.assignment_note ?? "" : ""} tags={tagOpts} busy={busy}
        onClose={() => setMode(null)} onDo={async (fn) => { let n = 0; const ok = await run(async () => { n = await fn(); }, "", () => { setMode(null); setPicked([]); reloadAll(); }); if (ok) setMsg({ tone: "success", t: tr("w11.1197", { p0: nf.format(n) }) }); return ok; }} />
      {ask.node}
    </>
  );
};

/** staff-directory-actions.tsx: «تعديل الإسناد» (السبب 3 أحرف على الأقل) أو «إدارة الوسوم» (إضافة/إزالة). */
const SheetAction: React.FC<{ school: string; mode: "assignment" | "tags" | null; ids: string[]; initial: string; tags: StaffTools["tags"]; busy: boolean; onClose: () => void; onDo: (fn: () => Promise<number>) => Promise<boolean> }> = ({ school, mode, ids, initial, tags, busy, onClose, onDo }) => {
  const th = useTheme(); 
  const [value, setValue] = useState(initial);
  const [reason, setReason] = useState("");
  const [tag, setTag] = useState("");
  const [op, setOp] = useState<"tag_add" | "tag_remove">("tag_add");
  React.useEffect(() => { if (mode) { setValue(initial); setReason(""); setTag(""); setOp("tag_add"); } }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const assignment = mode === "assignment";
  const choices = tags.filter((t) => op === "tag_remove" || (t.active && t.assignable));
  const valid = assignment ? reason.trim().length >= 3 : choices.some((t) => t.id === tag);
  const save = () => onDo(() => (assignment ? updateDirectory(school, ids, { action: "assignment", value: value.trim(), reason: reason.trim() }) : updateDirectory(school, ids, { action: op, tag })));
  return (
    <FormSheet visible={!!mode} title={assignment ? tr("w11.1198") : tr("w11.1199")} onClose={() => { if (!busy) onClose(); }}>
      <AppText color={th.x.subtitle} style={{ fontSize: 12.5, lineHeight: 19 }}>{ids.length} {tr("w11.1200")}{assignment ? tr("w11.1201") : ""}</AppText>
      {assignment ? (
        <>
          <TextField label={tr("w11.1202")} value={value} onChangeText={setValue} maxLength={500} />
          <TextField label={tr("w11.1203")} value={reason} onChangeText={setReason} maxLength={500} />
        </>
      ) : (
        <>
          <SelectField label={tr("w11.1204")} value={op} options={[{ value: "tag_add", label: tr("w11.1205") }, { value: "tag_remove", label: tr("w11.1206") }]} onChange={(v) => { setOp(v === "tag_remove" ? "tag_remove" : "tag_add"); setTag(""); }} />
          <SelectField label={tr("w11.1207")} value={tag || null} placeholder={choices.length ? tr("w11.1208") : tr("w11.1209")} options={choices.map((t) => ({ value: t.id, label: t.name }))} onChange={setTag} />
        </>
      )}
      <StaffActions><StaffBtn title={busy ? tr("w11.16") : tr("w11.17")} disabled={!valid || busy} onPress={() => void save()} /><StaffBtn title={tr("w11.18")} variant="secondary" disabled={busy} onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};
