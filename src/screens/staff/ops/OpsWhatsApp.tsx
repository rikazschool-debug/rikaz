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
import { T } from "../../../theme/teacher";
import { Lock, OpEmpty, OpPanel, ltr } from "./shared";
import { WA_ACT_ST, WA_KIND, WA_ST, WA_TR_ST, waWhen } from "./wa-shared";
import { WaLinks } from "./wa-links";

const kindOf = (m: Row) => (m.kind !== "text" && WA_KIND[m.kind as string]) || null;

// ---------------------------------------------------------------- inbox
export function OpsWhatsApp({ orgId, initialOpen }: { orgId: string | null; initialOpen?: string }) {
  const me = useLoad(() => waMe(), []);
  const [box, setBox] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(initialOpen ?? null);
  const [links, setLinks] = useState(false);
  const m = me.data;
  const boxes = useMemo(() => (m ? [
    ...(m.owner ? [{ k: "", l: "كل المحادثات" }] : []),
    ...(m.owner || m.mine ? [{ k: "mine", l: "محادثاتي" }] : []),
    ...(m.owner || m.branch ? [{ k: "branch", l: "محادثات الفرع" }] : []),
    ...(m.owner ? [{ k: "unmapped", l: "أكواد غير مربوطة" }] : []),
  ] : []), [m]);
  const b = box ?? boxes[0]?.k ?? "";
  const list = useLoad(() => (m ? waConversationsList(q, b) : Promise.resolve([] as Row[])), [m, q, b]);

  if (me.loading && !me.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 24 }}>جارٍ التحميل…</AppText>;
  if (me.error) return <OpEmpty title="لا تملك صلاحية محادثات واتساب" />;
  if (!m) return null;
  if (links) return <WaLinks onBack={() => { setLinks(false); list.reload(); me.reload(); }} />;
  if (open) return <WaThread id={open} owner={!!m.owner} onBack={() => { setOpen(null); list.reload(); }} />;

  return (
    <View style={{ gap: 10 }}>
      <Notice>المزامنة مع WATI تتم تلقائيًا عبر منصة الويب؛ «تحديث» يعيد قراءة آخر ما وصل إلى ركاز.</Notice>
      <View style={st.syncRow}>
        <AppText variant="micro" color={T.text2} style={{ flex: 1 }}>
          آخر مزامنة للإسناد من WATI: {m.synced_at ? waWhen(m.synced_at as string) : "لم تتم بعد"}
          {m.sync_error ? (() => { const e = String(m.sync_error); return ` (${/abort|timeout/i.test(e) ? "تأخر رد WATI في آخر محاولة، وستُعاد المزامنة تلقائيًا" : e.slice(0, 60)})`; })() : ""}
        </AppText>
        {m.owner ? <Button variant="secondary" title="ربط موظفي وفرق واتساب" onPress={() => setLinks(true)} /> : null}
      </View>
      {boxes.length > 1 ? <SChips label="صناديق المحادثات" items={boxes.map((x) => ({ key: x.k, label: x.l }))} value={b} onChange={(k) => { setBox(k); setOpen(null); }} /> : null}
      <View style={st.searchRow}>
        <View style={{ flex: 1 }}><SSearch value={q} onChange={setQ} placeholder="بحث بالاسم أو الرقم" label="بحث في المحادثات" /></View>
        <Button variant="secondary" title="تحديث" onPress={() => { list.reload(); me.reload(); }} />
      </View>
      {list.error ? <Notice tone="error">تعذّر تحميل المحادثات</Notice> : null}
      {!list.loading && !list.error && !(list.data ?? []).length ? (
        <OpEmpty title="لا توجد محادثات هنا" />
      ) : (
        <View style={{ gap: 8 }}>
          {(list.data ?? []).map((c) => (
            <Pressable key={String(c.id)} onPress={() => setOpen(String(c.id))} style={st.conv}>
              <View style={st.convHead}>
                <AppText weight="semibold" color={T.ink} style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>{c.contact_name || c.wa_id || "بدون اسم"}</AppText>
                {Number(c.unread) > 0 ? (
                  <View style={st.unread}><AppText weight="bold" color="#FFFFFF" style={{ fontSize: 11 }}>{String(c.unread)}</AppText></View>
                ) : null}
              </View>
              {c.last_text ? <AppText color={T.text2} style={{ fontSize: 12 }} numberOfLines={1}>{String(c.last_text)}</AppText> : null}
              <View style={st.chipsRow}>
                <AppText variant="micro" color={T.text2}>{waWhen(c.last_at as string)}</AppText>
                {c.mine ? <SBadge label="مسندة إليّ" tone="mint" /> : c.assignee_name ? <SBadge label={String(c.assignee_name)} tone="muted" /> : null}
                {(c.branches ?? []).map((n: string) => <SBadge key={n} label={n} tone="muted" />)}
                {c.bot_branch ? <SBadge label={`اختار: ${c.bot_branch}`} tone="blue" /> : null}
                {c.unmapped_op ? <SBadge label="موظف WATI غير مربوط" tone="danger" /> : null}
                {c.unmapped_team ? <SBadge label="فريق WATI غير مربوط" tone="danger" /> : null}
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
  const t = useLoad(() => waMessagesList(id), [id]);
  const [tab, setTab] = useState<"msgs" | "contact">("msgs");
  if (t.loading && !t.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 24 }}>جارٍ التحميل…</AppText>;
  if (t.error || !t.data?.conversation) return (
    <View style={{ gap: 10 }}>
      <Button variant="secondary" title="رجوع للمحادثات" onPress={onBack} />
      <Notice tone="error">تعذّر تحميل المحادثة</Notice>
    </View>
  );
  const c = t.data.conversation;
  const msgs: Row[] = t.data.messages ?? [];
  return (
    <View style={{ gap: 10 }}>
      <View style={st.threadHead}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>{c.contact_name || c.wa_id}</AppText>
          {c.wa_id ? <AppText variant="micro" color={T.text2}>{ltr(`+${c.wa_id}`)}</AppText> : null}
        </View>
        <Button variant="secondary" title="رجوع" onPress={onBack} />
      </View>
      <View style={st.chipsRow}>
        {c.bot_branch ? <SBadge label={`الفرع الذي اختاره العميل: ${c.bot_branch}`} tone="blue" /> : null}
        <SBadge label={c.window_open ? "نافذة الرد مفتوحة (24 ساعة)" : "نافذة الرد مغلقة"} tone={c.window_open ? "mint" : "muted"} />
      </View>
      <SChips label="أقسام المحادثة" items={[{ key: "msgs", label: "الرسائل" }, { key: "contact", label: "جهة الاتصال" }]} value={tab} onChange={(k) => setTab(k as "msgs" | "contact")} />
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
                    <AppText variant="micro" color={T.text2} style={{ marginBottom: 2 }}>[{k}{msg.file_name ? ` — ${msg.file_name}` : ""}]</AppText>
                  ) : null}
                  {msg.choice ? <AppText variant="micro" color={T.text2} style={{ marginBottom: 2 }}>اختيار من قائمة البوت</AppText> : null}
                  {msg.body ? (
                    <AppText weight={msg.choice ? "bold" : "regular"} color={T.ink} style={{ fontSize: 13.5, lineHeight: 20 }}>{String(msg.body)}</AppText>
                  ) : msg.kind === "interactive" ? (
                    <AppText variant="micro" color={T.text2}>[اختيار من قائمة — لم يصل نصه]</AppText>
                  ) : null}
                  <View style={st.metaRow}>
                    <AppText variant="micro" color={T.text2}>{waWhen(msg.at as string)}</AppText>
                    {out && WA_ST[msg.status as string] ? <AppText variant="micro" color={T.text2}>{WA_ST[msg.status as string]}</AppText> : null}
                    {out && msg.operator_name ? <AppText variant="micro" color={T.text2}>{String(msg.operator_name)}</AppText> : null}
                  </View>
                  {msg.error ? <AppText variant="micro" color={T.danger} style={{ marginTop: 2 }}>{String(msg.error)}</AppText> : null}
                </View>
              );
            })}
            {!msgs.length ? <OpEmpty title="لا توجد رسائل بعد" /> : null}
          </View>
          <WaComposer conv={id} owner={owner} windowOpen={!!c.window_open} onNoteSaved={t.reload} />
        </>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- action bar (templates/bots — read-only mirror)
function WaActPanel({ conv, windowOpen }: { conv: string; windowOpen: boolean }) {
  const c = useLoad(() => waActCaps(conv), [conv]);
  const log = useLoad(() => waActLog(conv), [conv]);
  const [showLog, setShowLog] = useState(false);
  const d = c.data;
  if (!d || (!d.template && !d.bot)) return null;
  const un = d.unresolved as Row | null;
  return (
    <OpPanel title="القوالب والبوتات">
      {!windowOpen && d.template ? <AppText variant="micro" color={T.text2}>نافذة الرد الحر مغلقة — يمكن إرسال قالب معتمد من الويب.</AppText> : null}
      <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 17 }}>
        إرسال القوالب المعتمدة وتشغيل بوتات WATI يتم من منصة الويب (يتطلبان رمز WATI على الخادم).
      </AppText>
      {un ? (
        <Notice tone="warning">{un.kind === "bot" ? "تشغيل بوت" : "إرسال قالب"} «{String(un.ref_label)}» لم تتأكد نتيجته بعد — راجع المحادثة قبل أي محاولة جديدة.</Notice>
      ) : null}
      {(log.data ?? []).length ? (
        <>
          <Button variant="ghost" title={`${showLog ? "إخفاء" : "عرض"} سجل القوالب والبوتات (${(log.data ?? []).length})`} onPress={() => setShowLog((x) => !x)} />
          {showLog ? (log.data ?? []).map((x) => (
            <View key={String(x.id)} style={st.logRow}>
              <AppText color={T.ink} style={{ fontSize: 12.5 }}>
                {x.kind === "bot" ? "بوت" : "قالب"}: {String(x.label)} · <AppText color={x.status === "accepted" ? T.primary : T.danger} style={{ fontSize: 12.5 }}>{WA_ACT_ST[x.status as string] ?? String(x.status)}</AppText>
              </AppText>
              <AppText variant="micro" color={T.text2}>{String(x.by)} · {waWhen(x.at as string)}</AppText>
              {x.error && x.status !== "accepted" ? <AppText variant="micro" color={T.danger}>{String(x.error)}</AppText> : null}
            </View>
          )) : null}
        </>
      ) : null}
    </OpPanel>
  );
}

// ---------------------------------------------------------------- composer (reply = web-only; internal note + quick replies work)
function WaComposer({ conv, owner, windowOpen, onNoteSaved }: { conv: string; owner: boolean; windowOpen: boolean; onNoteSaved: () => void }) {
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
      await ask.info("حُفظت الملاحظة الداخلية", "لم تُرسل للعميل.");
      onNoteSaved();
    } catch (e) {
      await ask.info("تعذّر الحفظ", e instanceof Error ? e.message : "حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[st.composer, note ? st.composerNote : null]}>
      <SChips label="نمط الكتابة" items={[{ key: "reply", label: "رد واتساب" }, { key: "note", label: "ملاحظة داخلية" }]} value={mode} onChange={(k) => setMode(k as "reply" | "note")} />
      <AppText variant="micro" color={T.text2}>
        {note ? "لا تُرسل للعميل — يراها الموظفون المخوّلون بهذه المحادثة فقط، مع اسمك ووقتها." : "تُرسل إلى العميل عبر WATI."}
      </AppText>
      {note ? (
        <>
          <TextField label=" " value={text} onChangeText={setText} multiline placeholder="اكتب ملاحظة داخلية للفريق…" />
          <Button title={busy ? "جارٍ الحفظ…" : "حفظ الملاحظة"} disabled={busy || !text.trim()} onPress={() => void saveNote()} />
        </>
      ) : (
        <>
          {qr ? (
            <View style={st.quickBox}>
              <View style={st.quickHead}>
                <AppText weight="bold" color={T.text2} style={{ flex: 1, fontSize: 12 }}>الردود الجاهزة (في ركاز فقط)</AppText>
                {owner ? <Button variant="ghost" title="إدارة" onPress={() => setManage(true)} /> : null}
              </View>
              {!list.length ? <AppText variant="micro" color={T.text2}>لا توجد ردود جاهزة{owner ? " — أضفها من «إدارة»." : "."}</AppText> :
                list.map((x) => (
                  <Pressable key={String(x.id)} onPress={() => { setText(String(x.body)); setQr(false); }} style={st.quickRow}>
                    <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>{String(x.title)}</AppText>
                    <AppText variant="micro" color={T.text2} numberOfLines={1}>{String(x.body)}</AppText>
                  </Pressable>
                ))}
            </View>
          ) : null}
          {manage ? <WaQuickManage list={quick.data ?? []} onClose={() => { setManage(false); quick.reload(); }} /> : null}
          <TextField label=" " value={text} onChangeText={setText} multiline placeholder="اكتب الرد…" editable={false} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><Button variant="secondary" title="الردود الجاهزة" onPress={() => setQr((x) => !x)} /></View>
            <View style={{ flex: 1 }}><Button title="إرسال" disabled onPress={() => undefined} /></View>
          </View>
          <Notice>
            إرسال الردود والمرفقات والرسائل الصوتية عبر WATI يتم من منصة الويب حاليًا (يتطلب رمز WATI على الخادم).
            {!windowOpen ? " نافذة الرد الحر مغلقة أصلًا — مرّ أكثر من 24 ساعة على آخر رسالة من العميل." : ""}
          </Notice>
        </>
      )}
      {ask.node}
    </View>
  );
}

/** إدارة الردود الجاهزة (مالك فقط) — wa_quick_save0 كما في الويب. */
function WaQuickManage({ list, onClose }: { list: Row[]; onClose: () => void }) {
  const ask = useStaffAsk();
  const [ed, setEd] = useState<Row | null>(null);
  const save = async () => {
    if (!ed) return;
    try {
      await waQuickSave(ed.id ?? null, String(ed.title ?? ""), String(ed.body ?? ""), ed.is_active ?? true);
      setEd(null);
      onClose();
    } catch (e) {
      await ask.info("تعذّر الحفظ", e instanceof Error ? e.message : "حاول مرة أخرى.");
    }
  };
  return (
    <View style={st.quickBox}>
      <View style={st.quickHead}>
        <AppText weight="bold" color={T.ink} style={{ flex: 1, fontSize: 13 }}>إدارة الردود الجاهزة</AppText>
        <Button variant="ghost" title="إغلاق" onPress={onClose} />
      </View>
      {ed ? (
        <View style={{ gap: 8 }}>
          <TextField label="العنوان" value={String(ed.title ?? "")} onChangeText={(v) => setEd({ ...ed, title: v })} />
          <TextField label="نص الرد" value={String(ed.body ?? "")} onChangeText={(v) => setEd({ ...ed, body: v })} multiline />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><Button title="حفظ" onPress={() => void save()} /></View>
            <View style={{ flex: 1 }}><Button variant="ghost" title="إلغاء" onPress={() => setEd(null)} /></View>
          </View>
          <Button variant="secondary" title={ed.is_active ?? true ? "تعطيل الرد" : "تفعيل الرد"} onPress={() => setEd({ ...ed, is_active: !(ed.is_active ?? true) })} />
        </View>
      ) : (
        <>
          {list.map((x) => (
            <Pressable key={String(x.id)} onPress={() => setEd(x)} style={st.quickRow}>
              <AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>{String(x.title)}{x.is_active ? "" : " (معطّل)"}</AppText>
              <AppText variant="micro" color={T.text2} numberOfLines={1}>{String(x.body)}</AppText>
            </Pressable>
          ))}
          <Button variant="secondary" title="رد جديد" onPress={() => setEd({ is_active: true })} />
        </>
      )}
      {ask.node}
    </View>
  );
}

// ---------------------------------------------------------------- contact card + transfer
export function WaContact({ conv, reloadThread }: { conv: string; reloadThread: () => void }) {
  const card = useLoad(() => waContactCard(conv), [conv]);
  if (card.loading && !card.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 24 }}>…</AppText>;
  if (card.error || !card.data) return <Notice tone="error">تعذّر تحميل بيانات جهة الاتصال</Notice>;
  const c = card.data;
  const Line = ({ k, v }: { k: string; v?: React.ReactNode }) => (
    <View style={st.line}><AppText color={T.text2} style={{ fontSize: 13 }}>{k}</AppText><AppText weight="semibold" color={T.ink} style={{ fontSize: 13 }}>{v || "—"}</AppText></View>
  );
  return (
    <View style={{ gap: 10 }}>
      <OpPanel title="جهة الاتصال" end={<AppText variant="micro" color={T.text2}>من WATI</AppText>}>
        <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>{c.name || "بدون اسم"}</AppText>
        <AppText variant="micro" color={T.text2}>{ltr(`+${c.phone}`)}</AppText>
      </OpPanel>
      <OpPanel title="الإسناد" end={<AppText variant="micro" color={T.text2}>من WATI</AppText>}>
        <Line k="الموظف" v={c.assignee?.name ?? (c.assignee_code ? "كود غير مربوط" : "غير مسندة")} />
        <Line k="مالك جهة الاتصال" v={c.contact_owner} />
        <Line k="الفرع" v={(c.branches ?? []).join("، ")} />
        <Line k="الفرق" v={(c.contact_teams ?? []).join("، ")} />
      </OpPanel>
      <WaTransfer conv={conv} />
      {(c.students ?? []).length ? (
        <OpPanel title="الطلاب المرتبطون">
          {(c.students as Row[]).map((s) => (
            <View key={String(s.id)}>
              <AppText color={T.ink} style={{ fontSize: 13.5 }}>{String(s.name)}</AppText>
              <AppText variant="micro" color={T.text2}>{String(s.school)}{s.relationship ? ` · ${s.relationship}` : ""}</AppText>
            </View>
          ))}
        </OpPanel>
      ) : null}
      {Array.isArray(c.tickets) ? (
        <OpPanel title="تذاكر الدعم">
          {!(c.tickets as Row[]).length ? <AppText variant="micro" color={T.text2}>لا توجد</AppText> :
            (c.tickets as Row[]).map((t) => (
              <AppText key={String(t.id)} color={T.ink} style={{ fontSize: 13 }}>{ltr(t.ref)} {String(t.title)}</AppText>
            ))}
        </OpPanel>
      ) : null}
      <WaTags conv={conv} tags={(c.tags ?? []) as Row[]} onChanged={() => { card.reload(); }} />
      <OpPanel title="ملاحظات داخلية" end={<AppText variant="micro" color={T.text2}>في ركاز فقط</AppText>}>
        {!(c.notes ?? []).length ? <AppText variant="micro" color={T.text2}>لا توجد ملاحظات. اكتبها من تبويب «ملاحظة داخلية» أسفل المحادثة.</AppText> :
          (c.notes as Row[]).map((n) => (
            <View key={String(n.id)} style={st.noteRow}>
              <AppText color={T.ink} style={{ fontSize: 13, lineHeight: 19 }}>{String(n.body)}</AppText>
              <AppText variant="micro" color={T.text2} style={{ marginTop: 2 }}>{String(n.by)} · {waWhen(n.at as string)}</AppText>
            </View>
          ))}
      </OpPanel>
    </View>
  );
}

/** تحويل المحادثة: الخيارات والسجل من wa_transfer_options/wa_transfer_log؛ التنفيذ في WATI من الويب (دالة خادم). */
function WaTransfer({ conv }: { conv: string }) {
  const opts = useLoad(() => waTransferOptions(conv), [conv]);
  const log = useLoad(() => waTransferLog(conv), [conv]);
  const [showLog, setShowLog] = useState(false);
  const o = opts.data;
  if (!o) return null;
  const un = o.unresolved as Row | null;
  return (
    <OpPanel title="تحويل المحادثة" end={<AppText variant="micro" color={T.text2}>يُنفَّذ في WATI</AppText>}>
      {un ? (
        <Notice tone="warning">تحويل سابق «{WA_TR_ST[un.status as string] ?? String(un.status)}»{un.error ? ` — ${un.error}` : ""}. التحقق منه يتم من منصة الويب.</Notice>
      ) : null}
      {o.can && !un ? <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 17 }}>تنفيذ التحويل داخل WATI يتم من منصة الويب حاليًا؛ يظهر هنا أثره فور تأكيده.</AppText> : null}
      {(log.data ?? []).length ? (
        <>
          <Button variant="ghost" title={`${showLog ? "إخفاء" : "عرض"} سجل التحويل (${(log.data ?? []).length})`} onPress={() => setShowLog((x) => !x)} />
          {showLog ? (log.data ?? []).map((t) => (
            <View key={String(t.id)} style={st.logRow}>
              <AppText weight="semibold" color={T.ink} style={{ fontSize: 12.5 }}>
                {t.from_user ?? "—"} ← {t.to_user ?? t.to_team ?? "—"} <AppText color={t.status === "done" ? T.primary : T.danger} style={{ fontSize: 12.5 }}>· {WA_TR_ST[t.status as string] ?? String(t.status)}</AppText>
              </AppText>
              <AppText variant="micro" color={T.text2}>{(t.from_schools ?? []).join("، ") || "—"} ← {String(t.to_school ?? "")} · {String(t.by)} · {waWhen(t.at as string)}</AppText>
              {t.note ? <AppText variant="micro" color={T.text2}>ملاحظة: {String(t.note)}</AppText> : null}
              {t.error && t.status !== "done" ? <AppText variant="micro" color={T.danger}>{String(t.error)}</AppText> : null}
            </View>
          )) : null}
        </>
      ) : null}
    </OpPanel>
  );
}

/** الوسوم: wa_tag_defs_for + wa_tag_set (تُحفظ في ركاز؛ دفعها إلى WATI يتم من الويب) + إدارة المعجم للمالك. */
function WaTags({ conv, tags, onChanged }: { conv: string; tags: Row[]; onChanged: () => void }) {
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
      await ask.info("تعذّر حفظ الوسم", e instanceof Error ? e.message : "حاول مرة أخرى.");
    }
  };
  const add = async () => {
    const rest = (defs.data ?? []).filter((d) => !tags.some((t) => t.name === d.name)).map((d) => String(d.name));
    if (!rest.length) return;
    const pick = await ask.choose("اختر وسمًا معتمدًا", rest);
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
      await ask.info("تعذّر الحفظ", e instanceof Error ? e.message : "حاول مرة أخرى.");
    }
  };

  return (
    <OpPanel title="الوسوم" end={<AppText variant="micro" color={T.text2}>ركاز + إرسال إلى WATI</AppText>}>
      <View style={st.chipsRow}>
        {tags.map((t) => (
          <Pressable key={String(t.name)} onPress={() => void toggle(String(t.name), false)}>
            <View style={[st.tagChip, t.sync === "ok" ? st.tagSynced : st.tagLocal]}>
              <AppText color={T.ink} style={{ fontSize: 12 }}>{String(t.name)}</AppText>
              {t.sync !== "ok" ? <Lock size={11} color={T.text2} /> : null}
              <AppText color={T.danger} style={{ fontSize: 12 }}> ×</AppText>
            </View>
          </Pressable>
        ))}
        {(defs.data ?? []).some((d) => !tags.some((t) => t.name === d.name)) ? (
          <Button variant="secondary" title="+ وسم" onPress={() => void add()} />
        ) : null}
      </View>
      {defs.data && !defs.data.length ? <AppText variant="micro" color={T.text2}>لا توجد وسوم معتمدة بعد؛ ينشئها مدير النظام.</AppText> : null}
      <AppText variant="micro" color={T.text2}>لا يتيح WATI قراءة وسومه عبر الربط؛ الوسوم المعروضة هي المضافة من ركاز. الوسم بقفل = محفوظ في ركاز فقط. دفع الوسوم إلى WATI يتم من منصة الويب.</AppText>
      {canManage.data ? (
        <>
          <Button variant="ghost" title={`${managing ? "إخفاء" : "عرض"} إدارة الوسوم (على مستوى المجموعة)`} onPress={() => setManaging((x) => !x)} />
          {managing ? (
            <View style={{ gap: 6 }}>
              {(defs.data ?? []).map((d) => (
                <View key={String(d.id)} style={st.defRow}>
                  <AppText color={T.ink} style={{ flex: 1, fontSize: 13 }}>{String(d.name)}</AppText>
                  <Button variant="ghost" title="تعديل" onPress={() => void (async () => {
                    const nm = (await ask.askText({ title: "الاسم الجديد للوسم", required: true }))?.trim();
                    if (nm && nm !== d.name) await manage("save", String(d.id), nm);
                  })()} />
                  <Button variant="ghost" title="حذف" onPress={() => void (async () => {
                    if (await ask.confirm(`حذف الوسم «${d.name}»؟`, "سيُزال من كل المحادثات.", "حذف")) await manage("delete", String(d.id));
                  })()} />
                </View>
              ))}
              <Button variant="secondary" title="إضافة وسم" onPress={() => void (async () => {
                const nm = (await ask.askText({ title: "وسم جديد", required: true }))?.trim();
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

const st = StyleSheet.create({
  syncRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FFFFFF", borderRadius: 14, borderWidth: 1, borderColor: T.hairline, padding: 10 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  conv: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: T.hairline, padding: 12, gap: 4 },
  convHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  unread: { backgroundColor: T.primary, borderRadius: 999, minWidth: 22, height: 22, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  threadHead: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: T.hairline, padding: 12 },
  bubble: { maxWidth: "82%", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  bubbleOut: { alignSelf: "flex-start", backgroundColor: T.mint },
  bubbleIn: { alignSelf: "flex-end", backgroundColor: T.well },
  metaRow: { flexDirection: "row", gap: 8, marginTop: 2 },
  logRow: { borderWidth: 1, borderColor: T.hairline, borderRadius: 10, padding: 8, gap: 2 },
  composer: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: T.hairline, padding: 12, gap: 8 },
  composerNote: { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" },
  quickBox: { borderWidth: 1, borderColor: T.hairline, borderRadius: 12, padding: 8, gap: 6, backgroundColor: "#FFFFFF" },
  quickHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  quickRow: { borderTopWidth: 1, borderTopColor: T.hairline, paddingVertical: 6, gap: 1 },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  noteRow: { borderWidth: 1, borderColor: "#FDE68A", backgroundColor: "#FFFBEB", borderRadius: 10, padding: 8 },
  tagChip: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  tagSynced: { borderColor: T.primary, backgroundColor: T.mint },
  tagLocal: { borderColor: T.text2, borderStyle: "dashed" },
  defRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});
