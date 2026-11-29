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
import { T } from "../../../theme/teacher";

const open = async (f: EvtFile, fail: (m: string) => void) => { const u = await fileUrl(f); if (u) void Linking.openURL(u); else fail("تعذر فتح الملف"); };

const FileRow: React.FC<{ f: EvtFile; label?: string; onOpen: () => void; onRemove?: () => void }> = ({ f, label, onOpen, onRemove }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
    <Paperclip size={14} color={T.primary} />
    {label ? <AppText color={T.text2} style={{ fontSize: 11.5 }}>{label}</AppText> : null}
    <StaffBtn title={f.name} variant="ghost" onPress={onOpen} />
    <AppText color={T.text2} style={{ fontSize: 11.5 }}>{kb(f.size_bytes)}</AppText>
    {onRemove ? <StaffBtn title="حذف" variant="ghost" onPress={onRemove} /> : null}
  </View>
);

export const ItemFiles: React.FC<{ item: string; canEdit: boolean }> = ({ item, canEdit }) => {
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
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14, lineHeight: 22 }}>المرفقات</AppText>
      {!list.length ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>لا توجد مرفقات.</AppText> : list.map((f) => (
        <FileRow key={f.id} f={f} onOpen={() => void open(f, setErr)} onRemove={canEdit ? async () => {
          if (!(await ask.confirm(`حذف المرفق «${f.name}»؟`, undefined, "حذف"))) return;
          try { await evtFileRemove(f.id); q.reload(); } catch (e) { setErr(errorText(e)); }
        } : undefined} />
      ))}
      {err ? <Notice tone="error">{err}</Notice> : null}
      {canEdit && list.length < 10 ? <StaffActions><StaffBtn title={busy ? "جارٍ الرفع…" : "إضافة مرفق"} variant="secondary" disabled={busy} onPress={pick} /></StaffActions> : null}
      {node}{ask.node}
    </SCard>
  );
};

export const AppFiles: React.FC<{ app: string; labels: Record<string, string> }> = ({ app, labels }) => {
  const q = useLoad(() => evtAppFiles(app), [app]);
  const [err, setErr] = useState<string | null>(null);
  if (!q.data?.length) return null;
  return (
    <SCard>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14, lineHeight: 22 }}>ملفات الطلب</AppText>
      {q.data.map((f) => <FileRow key={f.id} f={f} label={labels[f.field ?? ""]} onOpen={() => void open(f, setErr)} />)}
      {err ? <Notice tone="error">{err}</Notice> : null}
    </SCard>
  );
};
