import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { AppText } from "../../../components/ui";
import { SCard } from "../../../components/student/SKit";
import { useChoose } from "../../../components/ChoiceSheet";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { accessPreview, bulkActions, bulkRun, BULK_LABEL, fetchSectionOptions, placeMany, type AccessPreview, type BulkOut, type PersonKind, type PpCaps, type Tag } from "../../../api/staff-students";
import { useLoad } from "../../../hooks/useLoad";
import { formatAcademicYearAr } from "./format";
import { Sheet } from "./kit";
import { useTheme, useThemedStyles, type Theme } from "../../../theme/ThemeProvider";

import { tr } from "../../../i18n/tr";
/** نص الأثر في نافذة التأكيد؛ الأرقام من الخادم (pp_access_preview) لا من الواجهة. */
function effectText(action: string, p: AccessPreview) {
  const lines = [tr("wp5.BulkBar.1", { records: p.records, with_login: p.with_login, without_login: p.without_login })];
  if (action === "account_off") lines.push(tr("wp5.BulkBar.2", { memberships: p.memberships }), tr("wp5.BulkBar.3"));
  else if (action === "account_on") lines.push(tr("wp5.BulkBar.4", { memberships: p.memberships }));
  else if (action === "org_login_off") lines.push(tr("wp5.BulkBar.5", { memberships: p.memberships, other_schools: p.other_schools, other_roles: p.other_roles }), tr("wp5.BulkBar.6"));
  else lines.push(tr("wp5.BulkBar.7", { memberships: p.memberships }));
  lines.push(tr("wp5.BulkBar.8"));
  return lines.join("\n");
}

/** شريط التحديد والإجراءات الجماعية (web: people/bulk-bar.tsx). الخادم يعيد التحقق من النطاق والصلاحية لكل سجل (pp_bulk). تصدير المحددين وإنشاء الحسابات الجماعي غير متاحين في التطبيق. */
export const BulkBar: React.FC<{
  kind: PersonKind; school: string; caps: PpCaps; tags: Tag[]; canPlace: boolean; count: number; all: boolean; total: number; pageCount: number; names: (id: string) => string | undefined;
  onPage: () => void; onAll: () => void; onClear: () => void; resolveIds: () => Promise<string[]>; onDone: () => void;
}> = ({ kind, school, caps, tags, canPlace, count, all, total, pageCount, names, onPage, onAll, onClear, resolveIds, onDone }) => { const th = useTheme(); 
  const [action, setAction] = useState("");
  const [tag, setTag] = useState("");
  const [section, setSection] = useState("");
  const [report, setReport] = useState<{ title: string; out: BulkOut } | null>(null);
  const [choose, chooseNode] = useChoose();
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const usable = tags.filter((t) => t.kinds.includes(kind));
  const actions = bulkActions(kind, caps, usable.length > 0, canPlace);
  const secs = useLoad(() => (kind === "student" && canPlace && action === "place" ? fetchSectionOptions(school) : Promise.resolve([])), [school, kind, canPlace, action]);
  useEffect(() => { setReport(null); }, [school]);
  const n = all ? total : count;
  const exec = async () => {
    if (!action || busy) return;
    const label = `${BULK_LABEL[action]}${action.startsWith("tag") ? ` «${usable.find((t) => t.id === tag)?.name}»` : ""}`;
    if (action.startsWith("tag") && !tag) return void ask.confirm(tr("wp5.BulkBar.9"), tr("wp5.BulkBar.10"), tr("wp5.BulkBar.11"));
    if (action === "place") {
      const target = (secs.data ?? []).find((s) => s.id === section);
      if (!target) return void ask.confirm(tr("wp5.BulkBar.12"), tr("wp5.BulkBar.13"), tr("wp5.BulkBar.11"));
      if (!(await ask.confirm(tr("wp5.BulkBar.14", { n, grade: target.grade, name: target.name }), tr("wp5.BulkBar.15"), tr("wp5.BulkBar.16")))) return;
      await run(async () => { const results = await placeMany(await resolveIds(), section); setReport({ title: label, out: { repeat: false, ok: results.filter((r) => r.status === "ok").length, refused: 0, failed: results.filter((r) => r.status === "failed").length, results } }); }, tr("wp5.BulkBar.17"), onDone);
      return;
    }
    if (action.startsWith("tag")) {
      if (!(await ask.confirm(tr("wp5.BulkBar.18", { label, n }), undefined, tr("wp5.BulkBar.16")))) return;
      await run(async () => { setReport({ title: label, out: await bulkRun(school, kind, await resolveIds(), action, tag, null) }); }, tr("wp5.BulkBar.19"), onDone);
      return;
    }
    let ids: string[] = []; let p: AccessPreview | null = null;
    const okp = await run(async () => { ids = await resolveIds(); p = await accessPreview(school, kind, ids, action); }, tr("wp5.BulkBar.20"));
    if (!okp || !p) return;
    const reason = await ask.askText({ title: label, message: effectText(action, p), label: tr("wp5.BulkBar.21"), confirm: tr("wp5.BulkBar.16") });
    if (!reason) return;
    await run(async () => { setReport({ title: label, out: await bulkRun(school, kind, ids, action, null, reason) }); }, tr("wp5.BulkBar.19"), onDone);
  };
  return (
    <SCard>
      <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14 }}>{all ? tr("wp5.BulkBar.22", { total }) : tr("wp5.BulkBar.23", { count })}</AppText>
      <StaffActions>
        <StaffBtn title={tr("wp5.BulkBar.24", { pageCount })} variant="secondary" onPress={onPage} />
        {!all && total > pageCount ? <StaffBtn title={tr("wp5.BulkBar.25", { total })} variant="secondary" onPress={onAll} /> : null}
        <StaffBtn title={tr("wp5.BulkBar.26")} variant="ghost" onPress={onClear} />
      </StaffActions>
      {actions.length ? (
        <StaffActions>
          <StaffBtn title={action ? BULK_LABEL[action]! : tr("wp5.BulkBar.27")} variant="secondary" disabled={busy} onPress={() => choose(tr("wp5.BulkBar.28"), actions, setAction, (v) => BULK_LABEL[v] ?? v, action)} />
          {action === "place" ? <StaffBtn title={section ? (() => { const s = (secs.data ?? []).find((x) => x.id === section); return s ? `${s.grade} / ${s.name}` : tr("wp5.BulkBar.29"); })() : secs.loading ? tr("wp5.BulkBar.30") : tr("wp5.BulkBar.12")} variant="secondary" disabled={busy || secs.loading} onPress={() => choose(tr("wp5.BulkBar.31"), (secs.data ?? []).map((s) => s.id), setSection, (v) => { const s = (secs.data ?? []).find((x) => x.id === v); return s ? `${formatAcademicYearAr(s.year)} · ${s.grade} / ${s.name}` : v; }, section)} /> : null}
          {action.startsWith("tag") ? <StaffBtn title={tag ? usable.find((t) => t.id === tag)?.name ?? tr("wp5.BulkBar.32") : tr("wp5.BulkBar.33")} variant="secondary" onPress={() => choose(tr("wp5.BulkBar.32"), usable.filter((t) => t.active || action === "tag_remove").map((t) => t.id), setTag, (v) => { const t = usable.find((x) => x.id === v); return `${t?.name ?? v}${t?.active ? "" : tr("wp5.BulkBar.34")}`; }, tag)} /> : null}
          <StaffBtn title={busy ? tr("wp5.BulkBar.35") : tr("wp5.BulkBar.16")} disabled={busy || !action} onPress={() => void exec()} />
        </StaffActions>
      ) : null}
      {node}
      <Sheet visible={!!report} title={tr("wp5.BulkBar.42", { v0: report?.title ?? "" })} onClose={() => setReport(null)}>
        {report ? (<>
          {report.out.repeat ? <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("wp5.BulkBar.36")}</AppText> : null}
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 13.5 }}>{tr("wp5.BulkBar.37", { ok: report.out.ok, refused: report.out.refused, failed: report.out.failed })}</AppText>
          {report.out.results.map((r) => (
            <View key={r.id} style={{ gap: 2 }}>
              <AppText color={th.s.ink} style={{ fontSize: 13 }}>{`${names(r.id) ?? tr("wp5.BulkBar.38")} — ${r.status === "ok" ? tr("wp5.BulkBar.39") : r.status === "refused" ? tr("wp5.BulkBar.40") : tr("wp5.BulkBar.41")}`}</AppText>
              {r.reason ? <AppText color={th.x.subtitle} style={{ fontSize: 11.5, lineHeight: 17 }}>{r.reason}</AppText> : null}
            </View>
          ))}
        </>) : null}
      </Sheet>
      {ask.node}{chooseNode}
    </SCard>
  );
};
