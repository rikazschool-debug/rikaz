// Ops (ws/14): WhatsApp inbox — native mirror of web support/whatsapp.tsx (+ whatsapp-actions/extras/transfer).
// Permission model: wa_me (owner/mine/branch) + wa_org_ok gate in OpsSupport; every RPC re-checks server-side.
// فروقات مقصودة عن الويب (دوال خادم WATI غير متاحة للتطبيق): إرسال الردود والمرفقات والقوالب وتشغيل البوت وتنفيذ التحويل
// ومزامنة WATI وفتح الوسائط وخصائص جهة الاتصال — تُعرض بياناتها عبر RPCs مع تنبيه أن التنفيذ من منصة الويب.
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText, Notice, TextField } from "../../../components/ui";
import { StaffBtn as Button, useStaffAsk } from "../../../components/staff/StaffKit";
import { SBadge, SChips, SSearch } from "../../../components/student/SKit";
import { useLoad } from "../../../hooks/useLoad";
import {
  waActCaps, waActLog, waContactCard, waConversationsList, waMe, waMessagesList, waNoteAdd,
  waQuickList, waQuickSave, waTagCanManage, waTagDefDelete, waTagDefSave, waTagDefsFor, waTagOrg, waTagSet,
  waTransferLog, waTransferOptions, type Row,
} from "../../../api/staff-ops";
import { Lock, OpEmpty, OpPanel } from "./shared";
import { WA_ACT_ST, WA_KIND, WA_ST, WA_TR_ST } from "./wa-shared";
import { WaLinks } from "./wa-links";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));
const waWhen = (value?: string | null): string => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getFullYear() > 2100) return "—";
  return fmtDate(date, { calendar: "gregory", dateStyle: "short", timeStyle: "short" });
};

const kindOf = (m: Row) => (m.kind !== "text" && WA_KIND[m.kind as string]) || null;

// ---------------------------------------------------------------- inbox
export function OpsWhatsApp({ orgId, initialOpen }: { orgId: string | null; initialOpen?: string }) {
  const th = useTheme();
  const lang = useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const me = useLoad(() => waMe(), []);
  const [box, setBox] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(initialOpen ?? null);
  const [links, setLinks] = useState(false);
  const m = me.data;
  const boxes = useMemo(() => (m ? [
    ...(m.owner ? [{ k: "", l: tr("wp2.wa.1") }] : []),
    ...(m.owner || m.mine ? [{ k: "mine", l: tr("wp2.wa.2") }] : []),
    ...(m.owner || m.branch ? [{ k: "branch", l: tr("wp2.wa.3") }] : []),
    ...(m.owner ? [{ k: "unmapped", l: tr("wp2.wa.4") }] : []),
  ] : []), [m, lang]);
  const b = box ?? boxes[0]?.k ?? "";
  const list = useLoad(() => (m ? waConversationsList(q, b) : Promise.resolve([] as Row[])), [m, q, b]);

  if (me.loading && !me.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("wp2.wa.88")}</AppText>;
  if (me.error) return <OpEmpty title={tr("wp2.wa.5")} />;
  if (!m) return null;
  if (links) return <WaLinks onBack={() => { setLinks(false); list.reload(); me.reload(); }} />;
  if (open) return <WaThread id={open} owner={!!m.owner} onBack={() => { setOpen(null); list.reload(); }} />;

  return (
    <View style={{ gap: 10 }}>
      <Notice>{tr("wp2.wa.89")}</Notice>
      <View style={st.syncRow}>
        <AppText variant="micro" color={th.s.text2} style={{ flex: 1 }}>{tr("wp2.extra.1", { p0: m.synced_at ? waWhen(m.synced_at as string) : tr("wp2.wa.6"), p1: m.sync_error ? (() => { const e = String(m.sync_error); return ` (${/abort|timeout/i.test(e) ? tr("wp2.wa.7") : e.slice(0, 60)})`; })() : "" })}</AppText>
        {m.owner ? <Button variant="secondary" title={tr("wp2.wa.8")} onPress={() => setLinks(true)} /> : null}
      </View>
      {boxes.length > 1 ? <SChips label={tr("wp2.wa.9")} items={boxes.map((x) => ({ key: x.k, label: x.l }))} value={b} onChange={(k) => { setBox(k); setOpen(null); }} /> : null}
      <View style={st.searchRow}>
        <View style={{ flex: 1 }}><SSearch value={q} onChange={setQ} placeholder={tr("wp2.wa.10")} label={tr("wp2.wa.11")} /></View>
        <Button variant="secondary" title={tr("wp2.wa.12")} onPress={() => { list.reload(); me.reload(); }} />
      </View>
      {list.error ? <Notice tone="error">{tr("wp2.wa.90")}</Notice> : null}
      {!list.loading && !list.error && !(list.data ?? []).length ? (
        <OpEmpty title={tr("wp2.wa.13")} />
      ) : (
        <View style={{ gap: 8 }}>
          {(list.data ?? []).map((c) => (
            <Pressable key={String(c.id)} onPress={() => setOpen(String(c.id))} style={st.conv}>
              <View style={st.convHead}>
                <AppText weight="semibold" color={th.s.ink} style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>{c.contact_name || c.wa_id || tr("wp2.wa.14")}</AppText>
                {Number(c.unread) > 0 ? (
                  <View style={st.unread}><AppText weight="bold" color={th.x.fillText} style={{ fontSize: 11 }}>{String(c.unread)}</AppText></View>
                ) : null}
              </View>
              {c.last_text ? <AppText color={th.s.text2} style={{ fontSize: 12 }} numberOfLines={1}>{String(c.last_text)}</AppText> : null}
              <View style={st.chipsRow}>
                <AppText variant="micro" color={th.s.text2}>{waWhen(c.last_at as string)}</AppText>
                {c.mine ? <SBadge label={tr("wp2.wa.15")} tone="mint" /> : c.assignee_name ? <SBadge label={String(c.assignee_name)} tone="muted" /> : null}
                {(c.branches ?? []).map((n: string) => <SBadge key={n} label={n} tone="muted" />)}
                {c.bot_branch ? <SBadge label={tr("wp2.wa.16", { p0: c.bot_branch })} tone="blue" /> : null}
                {c.unmapped_op ? <SBadge label={tr("wp2.wa.17")} tone="danger" /> : null}
                {c.unmapped_team ? <SBadge label={tr("wp2.wa.18")} tone="danger" /> : null}
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- thread
function WaThread({ id, owner, onBack }: { id: string; owner: boolean; onBack: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const t = useLoad(() => waMessagesList(id), [id]);
  const [tab, setTab] = useState<"msgs" | "contact">("msgs");
  if (t.loading && !t.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("wp2.wa.88")}</AppText>;
  if (t.error || !t.data?.conversation) return (
    <View style={{ gap: 10 }}>
      <Button variant="secondary" title={tr("wp2.wa.19")} onPress={onBack} />
      <Notice tone="error">{tr("wp2.wa.91")}</Notice>
    </View>
  );
  const c = t.data.conversation;
  const msgs: Row[] = t.data.messages ?? [];
  return (
    <View style={{ gap: 10 }}>
      <View style={st.threadHead}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 15 }}>{c.contact_name || c.wa_id}</AppText>
          {c.wa_id ? <AppText variant="micro" color={th.s.text2}>{ltr(`+${c.wa_id}`)}</AppText> : null}
        </View>
        <Button variant="secondary" title={tr("wp2.wa.20")} onPress={onBack} />
      </View>
      <View style={st.chipsRow}>
        {c.bot_branch ? <SBadge label={tr("wp2.wa.21", { p0: c.bot_branch })} tone="blue" /> : null}
        <SBadge label={c.window_open ? tr("wp2.wa.22") : tr("wp2.wa.23")} tone={c.window_open ? "mint" : "muted"} />
      </View>
      <SChips label={tr("wp2.wa.24")} items={[{ key: "msgs", label: tr("wp2.wa.25") }, { key: "contact", label: tr("wp2.wa.26") }]} value={tab} onChange={(k) => setTab(k as "msgs" | "contact")} />
      {tab === "contact" ? (
        <WaContact conv={id} reloadThread={t.reload} />
      ) : (
        <>
          <WaActPanel conv={id} windowOpen={!!c.window_open} />
          <View style={{ gap: 8 }}>
            {msgs.map((msg) => {
              const k = kindOf(msg);
              const out = msg.direction === "out";
              return (
                <View key={String(msg.id)} style={[st.bubble, out ? st.bubbleOut : st.bubbleIn]}>
                  {k ? (
                    <AppText variant="micro" color={th.s.text2} style={{ marginBottom: 2 }}>[{k}{msg.file_name ? ` — ${msg.file_name}` : ""}]</AppText>
                  ) : null}
                  {msg.choice ? <AppText variant="micro" color={th.s.text2} style={{ marginBottom: 2 }}>{tr("wp2.wa.92")}</AppText> : null}
                  {msg.body ? (
                    <AppText weight={msg.choice ? "bold" : "regular"} color={th.s.ink} style={{ fontSize: 13.5, lineHeight: 20 }}>{String(msg.body)}</AppText>
                  ) : msg.kind === "interactive" ? (
                    <AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.93")}</AppText>
                  ) : null}
                  <View style={st.metaRow}>
                    <AppText variant="micro" color={th.s.text2}>{waWhen(msg.at as string)}</AppText>
                    {out && WA_ST[msg.status as string] ? <AppText variant="micro" color={th.s.text2}>{WA_ST[msg.status as string]}</AppText> : null}
                    {out && msg.operator_name ? <AppText variant="micro" color={th.s.text2}>{String(msg.operator_name)}</AppText> : null}
                  </View>
                  {msg.error ? <AppText variant="micro" color={th.s.danger} style={{ marginTop: 2 }}>{String(msg.error)}</AppText> : null}
                </View>
              );
            })}
            {!msgs.length ? <OpEmpty title={tr("wp2.wa.27")} /> : null}
          </View>
          <WaComposer conv={id} owner={owner} windowOpen={!!c.window_open} onNoteSaved={t.reload} />
        </>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- action bar (templates/bots — read-only mirror)
function WaActPanel({ conv, windowOpen }: { conv: string; windowOpen: boolean }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const c = useLoad(() => waActCaps(conv), [conv]);
  const log = useLoad(() => waActLog(conv), [conv]);
  const [showLog, setShowLog] = useState(false);
  const d = c.data;
  if (!d || (!d.template && !d.bot)) return null;
  const un = d.unresolved as Row | null;
  return (
    <OpPanel title={tr("wp2.wa.28")}>
      {!windowOpen && d.template ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.94")}</AppText> : null}
      <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 17 }}>
        {tr("wp2.wa.95")}
      </AppText>
      {un ? (
        <Notice tone="warning">{tr("wp2.extra.2", { p0: un.kind === "bot" ? tr("wp2.wa.29") : tr("wp2.wa.30"), p1: String(un.ref_label) })}</Notice>
      ) : null}
      {(log.data ?? []).length ? (
        <>
          <Button variant="ghost" title={tr("wp2.wa.31", { p0: showLog ? tr("wp2.wa.86") : tr("wp2.wa.87"), p1: (log.data ?? []).length })} onPress={() => setShowLog((x) => !x)} />
          {showLog ? (log.data ?? []).map((x) => (
            <View key={String(x.id)} style={st.logRow}>
              <AppText color={th.s.ink} style={{ fontSize: 12.5 }}>
                {x.kind === "bot" ? tr("wp2.wa.32") : tr("wp2.wa.33")}: {String(x.label)} · <AppText color={x.status === "accepted" ? th.s.primary : th.s.danger} style={{ fontSize: 12.5 }}>{WA_ACT_ST[x.status as string] ?? String(x.status)}</AppText>
              </AppText>
              <AppText variant="micro" color={th.s.text2}>{String(x.by)} · {waWhen(x.at as string)}</AppText>
              {x.error && x.status !== "accepted" ? <AppText variant="micro" color={th.s.danger}>{String(x.error)}</AppText> : null}
            </View>
          )) : null}
        </>
      ) : null}
    </OpPanel>
  );
}

// ---------------------------------------------------------------- composer (reply = web-only; internal note + quick replies work)
function WaComposer({ conv, owner, windowOpen, onNoteSaved }: { conv: string; owner: boolean; windowOpen: boolean; onNoteSaved: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const ask = useStaffAsk();
  const [mode, setMode] = useState<"reply" | "note">("reply");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState(false);
  const [manage, setManage] = useState(false);
  const quick = useLoad(() => waQuickList(), []);
  const note = mode === "note";
  const list = (quick.data ?? []).filter((x) => x.is_active);

  const saveNote = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    try {
      await waNoteAdd(conv, body);
      setText("");
      await ask.info(tr("wp2.wa.34"), tr("wp2.wa.35"));
      onNoteSaved();
    } catch (e) {
      await ask.info(tr("wp2.wa.36"), e instanceof Error ? e.message : tr("wp2.wa.37"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[st.composer, note ? st.composerNote : null]}>
      <SChips label={tr("wp2.wa.38")} items={[{ key: "reply", label: tr("wp2.wa.39") }, { key: "note", label: tr("wp2.wa.40") }]} value={mode} onChange={(k) => setMode(k as "reply" | "note")} />
      <AppText variant="micro" color={th.s.text2}>
        {note ? tr("wp2.wa.41") : tr("wp2.wa.42")}
      </AppText>
      {note ? (
        <>
          <TextField label=" " value={text} onChangeText={setText} multiline placeholder={tr("wp2.wa.43")} />
          <Button title={busy ? tr("wp2.wa.44") : tr("wp2.wa.45")} disabled={busy || !text.trim()} onPress={() => void saveNote()} />
        </>
      ) : (
        <>
          {qr ? (
            <View style={st.quickBox}>
              <View style={st.quickHead}>
                <AppText weight="bold" color={th.s.text2} style={{ flex: 1, fontSize: 12 }}>{tr("wp2.wa.96")}</AppText>
                {owner ? <Button variant="ghost" title={tr("wp2.wa.46")} onPress={() => setManage(true)} /> : null}
              </View>
              {!list.length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.3", { p0: owner ? tr("wp2.wa.47") : "." })}</AppText> :
                list.map((x) => (
                  <Pressable key={String(x.id)} onPress={() => { setText(String(x.body)); setQr(false); }} style={st.quickRow}>
                    <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{String(x.title)}</AppText>
                    <AppText variant="micro" color={th.s.text2} numberOfLines={1}>{String(x.body)}</AppText>
                  </Pressable>
                ))}
            </View>
          ) : null}
          {manage ? <WaQuickManage list={quick.data ?? []} onClose={() => { setManage(false); quick.reload(); }} /> : null}
          <TextField label=" " value={text} onChangeText={setText} multiline placeholder={tr("wp2.wa.48")} editable={false} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><Button variant="secondary" title={tr("wp2.wa.49")} onPress={() => setQr((x) => !x)} /></View>
            <View style={{ flex: 1 }}><Button title={tr("wp2.wa.50")} disabled onPress={() => undefined} /></View>
          </View>
          <Notice>{tr("wp2.extra.4", { p0: !windowOpen ? tr("wp2.wa.51") : "" })}</Notice>
        </>
      )}
      {ask.node}
    </View>
  );
}

/** إدارة الردود الجاهزة (مالك فقط) — wa_quick_save0 كما في الويب. */
function WaQuickManage({ list, onClose }: { list: Row[]; onClose: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const ask = useStaffAsk();
  const [ed, setEd] = useState<Row | null>(null);
  const save = async () => {
    if (!ed) return;
    try {
      await waQuickSave(ed.id ?? null, String(ed.title ?? ""), String(ed.body ?? ""), ed.is_active ?? true);
      setEd(null);
      onClose();
    } catch (e) {
      await ask.info(tr("wp2.wa.36"), e instanceof Error ? e.message : tr("wp2.wa.37"));
    }
  };
  return (
    <View style={st.quickBox}>
      <View style={st.quickHead}>
        <AppText weight="bold" color={th.s.ink} style={{ flex: 1, fontSize: 13 }}>{tr("wp2.wa.97")}</AppText>
        <Button variant="ghost" title={tr("wp2.wa.52")} onPress={onClose} />
      </View>
      {ed ? (
        <View style={{ gap: 8 }}>
          <TextField label={tr("wp2.wa.53")} value={String(ed.title ?? "")} onChangeText={(v) => setEd({ ...ed, title: v })} />
          <TextField label={tr("wp2.wa.54")} value={String(ed.body ?? "")} onChangeText={(v) => setEd({ ...ed, body: v })} multiline />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><Button title={tr("wp2.wa.55")} onPress={() => void save()} /></View>
            <View style={{ flex: 1 }}><Button variant="ghost" title={tr("wp2.wa.56")} onPress={() => setEd(null)} /></View>
          </View>
          <Button variant="secondary" title={ed.is_active ?? true ? tr("wp2.wa.57") : tr("wp2.wa.58")} onPress={() => setEd({ ...ed, is_active: !(ed.is_active ?? true) })} />
        </View>
      ) : (
        <>
          {list.map((x) => (
            <Pressable key={String(x.id)} onPress={() => setEd(x)} style={st.quickRow}>
              <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{String(x.title)}{x.is_active ? "" : tr("wp2.wa.59")}</AppText>
              <AppText variant="micro" color={th.s.text2} numberOfLines={1}>{String(x.body)}</AppText>
            </Pressable>
          ))}
          <Button variant="secondary" title={tr("wp2.wa.60")} onPress={() => setEd({ is_active: true })} />
        </>
      )}
      {ask.node}
    </View>
  );
}

// ---------------------------------------------------------------- contact card + transfer
export function WaContact({ conv, reloadThread }: { conv: string; reloadThread: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const card = useLoad(() => waContactCard(conv), [conv]);
  if (card.loading && !card.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>…</AppText>;
  if (card.error || !card.data) return <Notice tone="error">{tr("wp2.wa.98")}</Notice>;
  const c = card.data;
  const Line = ({ k, v }: { k: string; v?: React.ReactNode }) => (
    <View style={st.line}><AppText color={th.s.text2} style={{ fontSize: 13 }}>{k}</AppText><AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13 }}>{v || "—"}</AppText></View>
  );
  return (
    <View style={{ gap: 10 }}>
      <OpPanel title={tr("wp2.wa.26")} end={<AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.99")}</AppText>}>
        <AppText weight="bold" color={th.s.ink} style={{ fontSize: 15 }}>{c.name || tr("wp2.wa.14")}</AppText>
        <AppText variant="micro" color={th.s.text2}>{ltr(`+${c.phone}`)}</AppText>
      </OpPanel>
      <OpPanel title={tr("wp2.wa.61")} end={<AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.99")}</AppText>}>
        <Line k={tr("wp2.wa.62")} v={c.assignee?.name ?? (c.assignee_code ? tr("wp2.wa.63") : tr("wp2.wa.64"))} />
        <Line k={tr("wp2.wa.65")} v={c.contact_owner} />
        <Line k={tr("wp2.wa.66")} v={(c.branches ?? []).join(tr("wp2.wa.67"))} />
        <Line k={tr("wp2.wa.68")} v={(c.contact_teams ?? []).join(tr("wp2.wa.67"))} />
      </OpPanel>
      <WaTransfer conv={conv} />
      {(c.students ?? []).length ? (
        <OpPanel title={tr("wp2.wa.69")}>
          {(c.students as Row[]).map((s) => (
            <View key={String(s.id)}>
              <AppText color={th.s.ink} style={{ fontSize: 13.5 }}>{String(s.name)}</AppText>
              <AppText variant="micro" color={th.s.text2}>{String(s.school)}{s.relationship ? ` · ${s.relationship}` : ""}</AppText>
            </View>
          ))}
        </OpPanel>
      ) : null}
      {Array.isArray(c.tickets) ? (
        <OpPanel title={tr("wp2.wa.70")}>
          {!(c.tickets as Row[]).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.100")}</AppText> :
            (c.tickets as Row[]).map((t) => (
              <AppText key={String(t.id)} color={th.s.ink} style={{ fontSize: 13 }}>{ltr(t.ref)} {String(t.title)}</AppText>
            ))}
        </OpPanel>
      ) : null}
      <WaTags conv={conv} tags={(c.tags ?? []) as Row[]} onChanged={() => { card.reload(); }} />
      <OpPanel title={tr("wp2.wa.71")} end={<AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.101")}</AppText>}>
        {!(c.notes ?? []).length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.102")}</AppText> :
          (c.notes as Row[]).map((n) => (
            <View key={String(n.id)} style={st.noteRow}>
              <AppText color={th.s.ink} style={{ fontSize: 13, lineHeight: 19 }}>{String(n.body)}</AppText>
              <AppText variant="micro" color={th.s.text2} style={{ marginTop: 2 }}>{String(n.by)} · {waWhen(n.at as string)}</AppText>
            </View>
          ))}
      </OpPanel>
    </View>
  );
}

/** تحويل المحادثة: الخيارات والسجل من wa_transfer_options/wa_transfer_log؛ التنفيذ في WATI من الويب (دالة خادم). */
function WaTransfer({ conv }: { conv: string }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const opts = useLoad(() => waTransferOptions(conv), [conv]);
  const log = useLoad(() => waTransferLog(conv), [conv]);
  const [showLog, setShowLog] = useState(false);
  const o = opts.data;
  if (!o) return null;
  const un = o.unresolved as Row | null;
  return (
    <OpPanel title={tr("wp2.wa.72")} end={<AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.103")}</AppText>}>
      {un ? (
        <Notice tone="warning">{tr("wp2.extra.5", { p0: WA_TR_ST[un.status as string] ?? String(un.status), p1: un.error ? ` — ${un.error}` : "" })}</Notice>
      ) : null}
      {o.can && !un ? <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 17 }}>{tr("wp2.wa.104")}</AppText> : null}
      {(log.data ?? []).length ? (
        <>
          <Button variant="ghost" title={tr("wp2.wa.73", { p0: showLog ? tr("wp2.wa.86") : tr("wp2.wa.87"), p1: (log.data ?? []).length })} onPress={() => setShowLog((x) => !x)} />
          {showLog ? (log.data ?? []).map((t) => (
            <View key={String(t.id)} style={st.logRow}>
              <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 12.5 }}>
                {t.from_user ?? "—"} ← {t.to_user ?? t.to_team ?? "—"} <AppText color={t.status === "done" ? th.s.primary : th.s.danger} style={{ fontSize: 12.5 }}>· {WA_TR_ST[t.status as string] ?? String(t.status)}</AppText>
              </AppText>
              <AppText variant="micro" color={th.s.text2}>{(t.from_schools ?? []).join(tr("wp2.wa.67")) || "—"} ← {String(t.to_school ?? "")} · {String(t.by)} · {waWhen(t.at as string)}</AppText>
              {t.note ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.6", { p0: String(t.note) })}</AppText> : null}
              {t.error && t.status !== "done" ? <AppText variant="micro" color={th.s.danger}>{String(t.error)}</AppText> : null}
            </View>
          )) : null}
        </>
      ) : null}
    </OpPanel>
  );
}

/** الوسوم: wa_tag_defs_for + wa_tag_set (تُحفظ في ركاز؛ دفعها إلى WATI يتم من الويب) + إدارة المعجم للمالك. */
function WaTags({ conv, tags, onChanged }: { conv: string; tags: Row[]; onChanged: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const ask = useStaffAsk();
  const defs = useLoad(() => waTagDefsFor(conv), [conv]);
  const own = useLoad(() => waTagOrg(conv), [conv]);
  const canManage = useLoad(() => waTagCanManage(conv), [conv]);
  const [managing, setManaging] = useState(false);

  const toggle = async (name: string, on: boolean) => {
    try {
      await waTagSet(conv, name, on);
      onChanged();
    } catch (e) {
      await ask.info(tr("wp2.wa.74"), e instanceof Error ? e.message : tr("wp2.wa.37"));
    }
  };
  const add = async () => {
    const rest = (defs.data ?? []).filter((d) => !tags.some((t) => t.name === d.name)).map((d) => String(d.name));
    if (!rest.length) return;
    const pick = await ask.choose(tr("wp2.wa.75"), rest);
    if (pick) await toggle(pick, true);
  };
  const manage = async (fn: "save" | "delete", id: string | null, name?: string) => {
    if (!own.data) return;
    try {
      if (fn === "save") await waTagDefSave(own.data, id, name!);
      else await waTagDefDelete(own.data, id!);
      defs.reload();
      onChanged();
    } catch (e) {
      await ask.info(tr("wp2.wa.36"), e instanceof Error ? e.message : tr("wp2.wa.37"));
    }
  };

  return (
    <OpPanel title={tr("wp2.wa.76")} end={<AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.105")}</AppText>}>
      <View style={st.chipsRow}>
        {tags.map((t) => (
          <Pressable key={String(t.name)} onPress={() => void toggle(String(t.name), false)}>
            <View style={[st.tagChip, t.sync === "ok" ? st.tagSynced : st.tagLocal]}>
              <AppText color={th.s.ink} style={{ fontSize: 12 }}>{String(t.name)}</AppText>
              {t.sync !== "ok" ? <Lock size={11} color={th.s.text2} /> : null}
              <AppText color={th.s.danger} style={{ fontSize: 12 }}> ×</AppText>
            </View>
          </Pressable>
        ))}
        {(defs.data ?? []).some((d) => !tags.some((t) => t.name === d.name)) ? (
          <Button variant="secondary" title={tr("wp2.wa.77")} onPress={() => void add()} />
        ) : null}
      </View>
      {defs.data && !defs.data.length ? <AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.106")}</AppText> : null}
      <AppText variant="micro" color={th.s.text2}>{tr("wp2.wa.107")}</AppText>
      {canManage.data ? (
        <>
          <Button variant="ghost" title={tr("wp2.wa.78", { p0: managing ? tr("wp2.wa.86") : tr("wp2.wa.87") })} onPress={() => setManaging((x) => !x)} />
          {managing ? (
            <View style={{ gap: 6 }}>
              {(defs.data ?? []).map((d) => (
                <View key={String(d.id)} style={st.defRow}>
                  <AppText color={th.s.ink} style={{ flex: 1, fontSize: 13 }}>{String(d.name)}</AppText>
                  <Button variant="ghost" title={tr("wp2.wa.79")} onPress={() => void (async () => {
                    const nm = (await ask.askText({ title: tr("wp2.wa.80"), required: true }))?.trim();
                    if (nm && nm !== d.name) await manage("save", String(d.id), nm);
                  })()} />
                  <Button variant="ghost" title={tr("wp2.wa.81")} onPress={() => void (async () => {
                    if (await ask.confirm(tr("wp2.wa.82", { p0: d.name }), tr("wp2.wa.83"), tr("wp2.wa.81"))) await manage("delete", String(d.id));
                  })()} />
                </View>
              ))}
              <Button variant="secondary" title={tr("wp2.wa.84")} onPress={() => void (async () => {
                const nm = (await ask.askText({ title: tr("wp2.wa.85"), required: true }))?.trim();
                if (nm) await manage("save", null, nm);
              })} />
            </View>
          ) : null}
        </>
      ) : null}
      {ask.node}
    </OpPanel>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  syncRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: th.s.surface, borderRadius: 14, borderWidth: 1, borderColor: th.s.hairline, padding: 10 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  conv: { backgroundColor: th.s.surface, borderRadius: 16, borderWidth: 1, borderColor: th.s.hairline, padding: 12, gap: 4 },
  convHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  unread: { backgroundColor: th.s.primary, borderRadius: 999, minWidth: 22, height: 22, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  threadHead: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: th.s.surface, borderRadius: 16, borderWidth: 1, borderColor: th.s.hairline, padding: 12 },
  bubble: { maxWidth: "82%", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  bubbleOut: { alignSelf: "flex-start", backgroundColor: th.s.mint },
  bubbleIn: { alignSelf: "flex-end", backgroundColor: th.s.well },
  metaRow: { flexDirection: "row", gap: 8, marginTop: 2 },
  logRow: { borderWidth: 1, borderColor: th.s.hairline, borderRadius: 10, padding: 8, gap: 2 },
  composer: { backgroundColor: th.s.surface, borderRadius: 16, borderWidth: 1, borderColor: th.s.hairline, padding: 12, gap: 8 },
  composerNote: { backgroundColor: dk(th, "#FFFBEB", "bg"), borderColor: dk(th, "#FDE68A", "line") },
  quickBox: { borderWidth: 1, borderColor: th.s.hairline, borderRadius: 12, padding: 8, gap: 6, backgroundColor: th.s.surface },
  quickHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  quickRow: { borderTopWidth: 1, borderTopColor: th.s.hairline, paddingVertical: 6, gap: 1 },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  noteRow: { borderWidth: 1, borderColor: dk(th, "#FDE68A", "line"), backgroundColor: dk(th, "#FFFBEB", "bg"), borderRadius: 10, padding: 8 },
  tagChip: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  tagSynced: { borderColor: th.s.primary, backgroundColor: th.s.mint },
  tagLocal: { borderColor: th.s.text2, borderStyle: "dashed" },
  defRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});
