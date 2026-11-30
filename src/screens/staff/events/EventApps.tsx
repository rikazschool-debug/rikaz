/**
 * طلبات المشاركة في الدورات: القائمة بالفلاتر + تفاصيل الطلب والقرارات.
 * المصدر في الويب: components/events/item.tsx (AppsList, AppDetail).
 * الصلاحيات: evt_courses.apps (القائمة والمراجعة: review/info/note) و evt_courses.decide عبر caps الطلب (قبول/رفض/إلغاء/إعادة نظر)؛ الخادم يتحقق في evt_app_act.
 * عرض فقط: من لا يملك review/decide لا يرى أزرارًا ولا نموذج ملاحظة.
 */
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { SBadge, SCard } from "../../../components/student/SKit";
import { DataState } from "../../../components/StudentKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffActions, StaffBtn, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { evtAppAct, evtAppGet, evtAppNote, evtApps, type AppFull, type AppRow } from "../../../api/staff-events";
import { useLoad } from "../../../hooks/useLoad";
import { APP_STATUS, CATEGORY, SOURCE, answerText, fmtDT, num } from "../../../lib/staffCaps.events";
import { ExportBtn, Kv, PickField, Sheet } from "./shared";
import { AppFiles } from "./EventFiles";
import { LogList } from "./EventLog";
import { SSearch } from "../../../components/student/SKit";
import { useTheme } from "../../../theme/ThemeProvider";
import { useT } from "../../../i18n";

const chip = (s: string) => { const [label, tone] = APP_STATUS[s] ?? [s, "muted" as const]; return { label, tone }; };
export const AppPill: React.FC<{ s: string }> = ({ s }) => <SBadge label={chip(s).label} tone={chip(s).tone} />;

export const AppsList: React.FC<{ org: string; school?: string | null; item?: string | null; status: string; setStatus: (s: string) => void; showItem?: boolean; open: (id: string, item: string) => void; refreshKey?: number }> = ({ org, school, item, status, setStatus, showItem, open, refreshKey }) => {
  const tr = useT();
  const th = useTheme();
  const [q, setQ] = useState(""); const [dq, setDq] = useState(""); const [cat, setCat] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [page, setPage] = useState(0);
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  useEffect(() => setPage(0), [dq, cat, from, to, status, school, item]);
  const list = useLoad(() => evtApps({ org, school: school ?? null, item: item ?? null, status, cat, q: dq, from, to, page }), [org, school, item, status, cat, dq, from, to, page, refreshKey]);
  const rows: AppRow[] = list.data?.rows ?? [];
  const head = [tr("eva.col.ref"), tr("eva.col.course"), tr("ev.school"), tr("eva.col.participant"), tr("eva.col.category"), tr("eva.col.source"), tr("ev.status"), tr("eva.col.sentAt")];
  const body = rows.map((a) => [a.ref, a.item, a.school, a.name, CATEGORY[a.category] ?? a.category, SOURCE[a.source] ?? a.source, APP_STATUS[a.status]?.[0] ?? a.status, fmtDT(a.created_at)]);
  return (
    <>
      <SSearch value={q} onChange={setQ} placeholder={tr("eva.searchPh")} label={tr("ev.search")} />
      <PickField label={tr("ev.status")} value={status} options={["", ...Object.keys(APP_STATUS)]} placeholder={tr("eva.allStatuses")} fmt={(v) => (v ? APP_STATUS[v]?.[0] ?? v : tr("eva.allStatuses"))} onChange={setStatus} />
      <PickField label={tr("eva.col.category")} value={cat} options={["", "internal", "external"]} placeholder={tr("eva.allCats")} fmt={(v) => (v ? CATEGORY[v] ?? v : tr("eva.allCats"))} onChange={setCat} />
      <DateField label={tr("eva.fromDate")} value={from} onChange={setFrom} />
      <DateField label={tr("eva.toDate")} value={to} onChange={setTo} />
      <StaffActions><ExportBtn title={tr("fam.appsTitle")} head={head} rows={body} /></StaffActions>
      {list.loading && !list.data ? <DataState loading /> : list.error ? <DataState error onRetry={list.reload} /> : !rows.length ? <><DataState empty emptyTitle={tr("eva.none")} /><AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("eva.noneHint")}</AppText></> : (
        <View style={{ gap: 10 }}>
          {rows.map((a) => (
            <SCard key={a.id} onPress={() => open(a.id, a.item_id)} label={a.name}>
              <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14.5, lineHeight: 22 }}>{a.name}</AppText>
              <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{num(a.ref)}</AppText>
              {showItem ? <AppText color={th.s.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${a.item} · ${a.school}`}</AppText> : null}
              <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 18 }}>{`${CATEGORY[a.category] ?? ""} · ${SOURCE[a.source] ?? ""} · ${fmtDT(a.created_at)}`}</AppText>
              <View style={{ flexDirection: "row", marginTop: 6 }}><AppPill s={a.status} /></View>
            </SCard>
          ))}
          <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("eva.count", { n: num(String(list.data?.total ?? 0)) })}</AppText>
          <StaffActions>
            <StaffBtn title={tr("eva.prev")} variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)} />
            <StaffBtn title={tr("eva.next")} variant="secondary" disabled={(page + 1) * 50 >= (list.data?.total ?? 0)} onPress={() => setPage(page + 1)} />
          </StaffActions>
        </View>
      )}
    </>
  );
};

export const AppDetail: React.FC<{ id: string; onClose: () => void; onChanged: () => void }> = ({ id, onClose, onChanged }) => {
  const tr = useT();
  const th = useTheme();
  const q = useLoad(() => evtAppGet(id), [id]);
  const [note, setNote] = useState("");
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const a: AppFull | null = q.data;
  const act = async (action: string, internal?: string | null, message?: string | null) => {
    if (!a) return;
    const ok = await run(async () => { const r = await evtAppAct(id, a.rev, action, internal ?? null, message ?? null); if (r?.already) throw new Error(tr("eva.already")); }, tr("eva.done"));
    q.reload(); onChanged(); return ok;
  };
  const isOpen = !!a && ["new", "review", "info_needed"].includes(a.status);
  return (
    <Sheet visible title={a ? a.name : tr("eva.detailTitle")} onClose={onClose} footer={<StaffBtn title={tr("eva.allApps")} variant="secondary" onPress={onClose} />}>
      {!a ? (q.error ? <DataState error onRetry={q.reload} /> : <DataState loading />) : (
        <>
          <View style={{ flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" }}><AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{num(a.ref)}</AppText><AppPill s={a.status} /></View>
          <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 19 }}>{`${a.item.title} · ${a.item.school} · ${CATEGORY[a.category] ?? ""} · ${SOURCE[a.source] ?? ""} · ${tr("eva.sentAt", { at: fmtDT(a.created_at) })}${tr("eva.formVer", { v: num(String(a.form_version)) })}${a.form_version !== a.current_version ? tr("eva.currentVer", { v: num(String(a.current_version)) }) : ""}`}</AppText>
          {node}
          {!a.caps.review && !a.caps.decide ? <Notice tone="info">{tr("eva.viewOnly")}</Notice> : null}
          <StaffActions>
            {a.caps.review && a.status === "new" ? <StaffBtn title={tr("eva.startReview")} variant="secondary" disabled={busy} onPress={() => void act("review")} /> : null}
            {a.caps.review && ["new", "review"].includes(a.status) ? <StaffBtn title={tr("eva.askInfo")} variant="secondary" disabled={busy} onPress={async () => { const m = await ask.askText({ title: tr("eva.askInfo"), label: tr("eva.askInfoLabel"), confirm: tr("eva.askInfo") }); if (m) await act("info", null, m); }} /> : null}
            {a.caps.decide && isOpen ? <StaffBtn title={tr("eva.accept")} disabled={busy} onPress={async () => { if (await ask.confirm(tr("eva.acceptTitle"), tr("eva.acceptBody", { name: a.name, seats: a.item.capacity ? tr("eva.seats", { a: num(String(a.item.accepted)), c: num(String(a.item.capacity)) }) : "" }), tr("eva.accept"))) await act("accept"); }} /> : null}
            {a.caps.decide && isOpen ? <StaffBtn title={tr("eva.reject")} variant="secondary" disabled={busy} onPress={async () => {
              const r = await ask.askText({ title: tr("eva.rejectTitle"), label: tr("eva.rejectReason"), confirm: tr("eva.next") }); if (!r) return;
              const m = await ask.askText({ title: tr("eva.msgTitle"), label: tr("eva.msgLabel"), confirm: tr("eva.rejectTitle"), required: false }); if (m === null) return;
              await act("reject", r, m || null);
            }} /> : null}
            {a.caps.decide && a.status === "accepted" ? <StaffBtn title={tr("eva.cancelReg")} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("eva.cancelReg"), label: tr("eva.cancelReason"), confirm: tr("eva.cancelReg") }); if (r) await act("cancel", r); }} /> : null}
            {a.caps.decide && ["accepted", "rejected", "cancelled"].includes(a.status) ? <StaffBtn title={tr("eva.reconsider")} variant="secondary" disabled={busy} onPress={async () => { const r = await ask.askText({ title: tr("eva.reconsider"), label: tr("eva.reconsiderReason"), confirm: tr("eva.backToReview") }); if (r) await act("reconsider", r); }} /> : null}
          </StaffActions>
          {a.applicant_message ? <Notice tone="info">{tr("eva.lastMsg", { m: a.applicant_message })}</Notice> : null}
          {a.reason_internal ? <Notice tone="warning">{tr("eva.internalReason", { r: a.reason_internal })}</Notice> : null}
          <SCard>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14, lineHeight: 22 }}>{tr("eva.answersTitle")}</AppText>
            <View style={{ gap: 8, marginTop: 6 }}>
              {a.student ? <Kv k={tr("eva.studentKv")} v={a.student} /> : null}
              {a.fields.filter((f) => f.kind !== "section").map((f) => <Kv key={f.id} k={f.label} v={answerText(f, a.answers[f.id])} />)}
            </View>
          </SCard>
          <AppFiles app={a.id} labels={Object.fromEntries(a.fields.map((f) => [f.id, f.label]))} />
          <SCard>
            <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14, lineHeight: 22 }}>{tr("eva.notesTitle")}</AppText>
            {a.notes.length ? a.notes.map((n, i) => <AppText key={i} color={th.s.ink} style={{ fontSize: 12.5, lineHeight: 19 }}>{`${n.body} — ${n.by} · ${fmtDT(n.at)}`}</AppText>) : <AppText color={th.s.text2} style={{ fontSize: 12.5 }}>{tr("eva.noNotes")}</AppText>}
            {a.caps.review ? (
              <>
                <TextField label={tr("eva.noteLabel")} value={note} onChangeText={setNote} maxLength={2000} multiline />
                <StaffActions><StaffBtn title={tr("eva.add")} disabled={!note.trim() || busy} onPress={async () => { if (await run(() => evtAppNote(id, note), tr("eva.noteAdded"))) { setNote(""); q.reload(); } }} /></StaffActions>
              </>
            ) : null}
          </SCard>
          <AppText weight="extrabold" color={th.s.ink} style={{ fontSize: 14, lineHeight: 22 }}>{tr("eva.logTitle")}</AppText>
          <LogList log={a.log} />
        </>
      )}
      {ask.node}
    </Sheet>
  );
};
