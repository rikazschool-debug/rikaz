/** مرفقات الفعالية وملفات الطلب. المصدر: components/events/files.tsx. تُفتح الملفات برابط موقّع قصير (fileUrl) والخادم يتحقق من can_read_file. */
import React, { useState } from "react";
import { Linking, View } from "react-native";
import { Paperclip } from "../../../lib/icons";
import { AppText, Notice } from "../../../components/ui";
import { SCard } from "../../../components/student/SKit";
import { StaffActions, StaffBtn, useStaffAsk } from "../../../components/staff/StaffKit";
import { evtAppFiles, evtFileRemove, evtFiles, uploadItemFile, type EvtFile } from "../../../api/staff-events";
import { fileUrl } from "../../../api/family";
import { errorText, useLoad } from "../../../hooks/useLoad";
import { kb } from "../../../lib/staffCaps.events";
import { usePickFiles } from "./shared";
import { useTheme } from "../../../theme/ThemeProvider";
import { t as t0, useT } from "../../../i18n";

const open = async (f: EvtFile, fail: (m: string) => void) => { const u = await fileUrl(f); if (u) void Linking.openURL(u); else fail(t0("evf.openFailed")); };

const FileRow: React.FC<{ f: EvtFile; label?: string; onOpen: () => void; onRemove?: () => void }> = ({ f, label, onOpen, onRemove }) => { const tr = useT(); const th = useTheme(); return (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
    <Paperclip size={14} color={th.s.primary} />
    {label ? <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{label}</AppText> : null}
    <StaffBtn title={f.name} variant="ghost" onPress={onOpen} />
    <AppText color={th.s.text2} style={{ fontSize: 11.5 }}>{kb(f.size_bytes)}</AppText>
    {onRemove ? <StaffBtn title={tr("evf.delete")} variant="ghost" onPress={onRemove} /> : null}
  </View>
); };

export const ItemFiles: React.FC<{ item: string; canEdit: boolean }> = ({ item, canEdit }) => {
  const tr = useT();
  const th = useTheme();
  const q = useLoad(() => evtFiles(item), [item]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ask = useStaffAsk();
  const list = q.data ?? [];
  const [pick, node] = usePickFiles(async (files) => {
    setBusy(true); setErr(null);
    for (const f of files) { try { await uploadItemFile(item, f); } catch (e) { setErr(`${f.name}: ${errorText(e)}`); } }
    setBusy(false); q.reload();
  }, setErr);
  if (!canEdit && !list.length) return null;
  return (
    <SCard>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14, lineHeight: 22 }}>{tr("evf.attachments")}</AppText>
      {!list.length ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("evf.none")}</AppText> : list.map((f) => (
        <FileRow key={f.id} f={f} onOpen={() => void open(f, setErr)} onRemove={canEdit ? async () => {
          if (!(await ask.confirm(tr("evf.removeConfirm", { name: f.name }), undefined, tr("evf.delete")))) return;
          try { await evtFileRemove(f.id); q.reload(); } catch (e) { setErr(errorText(e)); }
        } : undefined} />
      ))}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {canEdit && list.length < 10 ? <StaffActions><StaffBtn title={busy ? tr("evf.uploading") : tr("evf.add")} variant="secondary" disabled={busy} onPress={pick} /></StaffActions> : null}
      {node}{ask.node}
    </SCard>
  );
};

export const AppFiles: React.FC<{ app: string; labels: Record<string, string> }> = ({ app, labels }) => {
  const tr = useT();
  const th = useTheme();
  const q = useLoad(() => evtAppFiles(app), [app]);
  const [err, setErr] = useState<string | null>(null);
  if (!q.data?.length) return null;
  return (
    <SCard>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14, lineHeight: 22 }}>{tr("evf.appFiles")}</AppText>
      {q.data.map((f) => <FileRow key={f.id} f={f} label={labels[f.field ?? ""]} onOpen={() => void open(f, setErr)} />)}
      {err ? <Notice tone="error">{err}</Notice> : null}
    </SCard>
  );
};
