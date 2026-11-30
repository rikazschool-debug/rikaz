// Ops (ws/14): WATI code linking (owner only) — native mirror of web WaLinks + WatiId + BotBranches (support/whatsapp.tsx).
// كل القراءات والكتابات عبر RPCs مباشرة (wa_codes / wa_link_* / wa_bot_choices / wa_bot_link) — الخادم يعيد فحص الملكية.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Notice } from "../../../components/ui";
import { StaffBtn as Button, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import {
  waBotChoices, waBotLink, waCodes, waLinkOperator, waLinkOperatorEmail, waLinkTeam, waLinkTeamName, type Row,
} from "../../../api/staff-ops";
import { OpEmpty, OpPanel } from "./shared";
import { t as tr, useLang } from "../../../i18n";
import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { fmtDate, fmtNumber, isolate } from "../../../i18n/core";

const ltr = (v: unknown) => isolate(typeof v === "number" ? fmtNumber(v) : String(v ?? ""));

const hint = (arr: { n: string; k: number }[] | null | undefined) => (arr ?? []).map((x) => `${x.n} (${x.k})`).join(tr("wp2.wa.67"));

export function WaLinks({ onBack }: { onBack: () => void }) {
  const th = useTheme();
  useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const ask = useStaffAsk();
  const d = useLoad(() => waCodes(), []);
  const [err, setErr] = useState("");

  if (d.loading && !d.data) return <AppText color={th.s.text2} align="center" style={{ paddingVertical: 24 }}>{tr("wp2.wa.88")}</AppText>;
  if (d.error || !d.data) return (
    <View style={{ gap: 10 }}>
      <Button variant="secondary" title={tr("wp2.wa.19")} onPress={onBack} />
      <Notice tone="error">{tr("wp2.waLk.31")}</Notice>
    </View>
  );
  const data = d.data;

  const saveOp = async (c: Row) => {
    const opts = [tr("wp2.mqSet.14"), ...(data.staff as Row[]).map((s) => `${s.name} — ${s.school}`)];
    const cur = c.user_id ? (data.staff as Row[]).find((s) => s.user_id === c.user_id) : null;
    const pick = await ask.choose(tr("wp2.waLk.1", { p0: c.code }), opts, c.is_bot ? tr("wp2.waLk.2") : undefined);
    if (pick === null) return;
    const target = pick === tr("wp2.mqSet.14") ? null : (data.staff as Row[]).find((s) => `${s.name} — ${s.school}` === pick)?.user_id ?? null;
    if ((target ?? "") === (c.user_id ?? "")) return;
    if (!target && !(await ask.confirm(tr("wp2.waLk.3"), tr("wp2.waLk.4")))) return;
    try {
      await waLinkOperator(String(c.code), target ? String(target) : null);
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : tr("wp2.wa.36"));
    }
    void cur;
  };
  const saveTeam = async (c: Row) => {
    const opts = [tr("wp2.mqSet.14"), tr("wp2.auRul.54"), ...(data.schools as Row[]).map((s) => String(s.name))];
    const pick = await ask.choose(tr("wp2.waLk.5", { p0: c.wati_name ?? c.code }), opts);
    if (pick === null) return;
    const target = pick === tr("wp2.mqSet.14") ? null : pick === tr("wp2.auRul.54") ? String(data.org_id) : String((data.schools as Row[]).find((s) => s.name === pick)?.id ?? "") || null;
    const curId = c.central ? String(data.org_id) : c.school_id ?? "";
    if ((target ?? "") === (curId ?? "")) return;
    if (!target && !(await ask.confirm(tr("wp2.waLk.3"), tr("wp2.waLk.4")))) return;
    try {
      await waLinkTeam(String(c.code), target, c.names?.[0]?.n ?? null);
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : tr("wp2.wa.36"));
    }
  };
  const editOpEmail = async (c: Row) => {
    const v = await ask.askText({ title: tr("wp2.waLk.6"), label: tr("wp2.waLk.7"), required: true });
    if (!v) return;
    try {
      await waLinkOperatorEmail(String(c.code), v.trim());
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : tr("wp2.wa.36"));
    }
  };
  const editTeamName = async (c: Row) => {
    const v = await ask.askText({ title: tr("wp2.waLk.8"), label: tr("wp2.auRul.3"), required: true });
    if (!v) return;
    try {
      await waLinkTeamName(String(c.code), v.trim());
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : tr("wp2.wa.36"));
    }
  };

  const Hint = ({ k, v }: { k: string; v: string }) => (
    <AppText variant="micro" color={th.s.text2}><AppText variant="micro" color={th.s.ink}>{k}: </AppText>{v}</AppText>
  );

  return (
    <View style={{ gap: 10 }}>
      <View style={st.head}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={th.s.ink} style={{ fontSize: 15 }}>{tr("wp2.wa.8")}</AppText>
          <AppText color={th.s.text2} style={{ fontSize: 12, lineHeight: 17 }}>{tr("wp2.waLk.32")}</AppText>
        </View>
        <Button variant="secondary" title={tr("wp2.wa.20")} onPress={onBack} />
      </View>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <OpPanel title={tr("wp2.waLk.9")}>
        {!(data.operators as Row[]).length ? <OpEmpty title={tr("wp2.waLk.10")} /> : (data.operators as Row[]).map((c) => (
          <View key={String(c.code)} style={st.card}>
            <View style={st.cardHead}>
              <View style={{ flex: 1 }}>
                <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13.5 }}>{c.is_bot ? tr("wp2.waLk.11") : c.wati_name ?? tr("wp2.waLk.12")}</AppText>
                <AppText variant="micro" color={th.s.text2}>{ltr(c.code)}</AppText>
              </View>
              <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.64", { p0: String(c.count) })}</AppText>
            </View>
            {c.in_wati === false ? <AppText variant="micro" color={th.s.danger}>{tr("wp2.waLk.33")}</AppText> : null}
            {c.is_bot && c.user_id ? <AppText variant="micro" color={th.s.danger}>{tr("wp2.waLk.34")}</AppText> : null}
            {(c.samples ?? []).length ? <Hint k={tr("wp2.waLk.13")} v={(c.samples as string[]).join(tr("wp2.wa.67"))} /> : null}
            {(c.owners ?? []).length ? <Hint k={tr("wp2.wa.65")} v={hint(c.owners)} /> : null}
            {(c.operators ?? []).length ? <Hint k={tr("wp2.waLk.14")} v={hint(c.operators)} /> : null}
            <Button variant="secondary" title={c.user_id ? tr("wp2.waLk.15", { p0: c.user_name }) : tr("wp2.waLk.16")} onPress={() => void saveOp(c)} />
            {c.user_id && !c.is_bot ? (
              <>
                <AppText variant="micro" color={th.s.text2}>{c.email ? tr("wp2.waLk.17") : tr("wp2.waLk.18")}</AppText>
                <Button variant="ghost" title={tr("wp2.waLk.19")} onPress={() => void editOpEmail(c)} />
              </>
            ) : null}
          </View>
        ))}
      </OpPanel>
      <OpPanel title={tr("wp2.waLk.20")}>
        {!(data.teams as Row[]).length ? <OpEmpty title={tr("wp2.waLk.21")} /> : (data.teams as Row[]).map((c) => (
          <View key={String(c.code)} style={st.card}>
            <View style={st.cardHead}>
              <View style={{ flex: 1 }}>
                <AppText weight="semibold" color={th.s.ink} style={{ fontSize: 13.5 }}>{c.wati_name ?? c.handoff?.[0]?.n ?? c.names?.[0]?.n ?? tr("wp2.waLk.22")}</AppText>
                <AppText variant="micro" color={th.s.text2}>{ltr(c.code)}</AppText>
              </View>
              <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.65", { p0: String(c.count) })}</AppText>
            </View>
            {(c.handoff ?? []).length ? <Hint k={tr("wp2.waLk.23")} v={hint(c.handoff)} /> : null}
            {(c.members ?? []).length ? <Hint k={tr("wp2.waLk.24")} v={(c.members as string[]).join(tr("wp2.wa.67"))} /> : null}
            {(c.names ?? []).length ? <Hint k={tr("wp2.waLk.25")} v={hint(c.names)} /> : null}
            <Button variant="secondary" title={(c.central || c.school_id) ? tr("wp2.waLk.15", { p0: c.school_name ?? tr("wp2.auRul.54") }) : tr("wp2.waLk.26")} onPress={() => void saveTeam(c)} />
            {(c.central || c.school_id) ? <Button variant="ghost" title={tr("wp2.waLk.27")} onPress={() => void editTeamName(c)} /> : null}
          </View>
        ))}
      </OpPanel>
      <WaBotBranches />
      {ask.node}
    </View>
  );
}

/** خيارات فروع البوت ← فروع ركاز (إعلامي فقط؛ لا يمنح صلاحية). */
function WaBotBranches() {  const th = useTheme(); useLang();
  const st = React.useMemo(() => mk_st(th), [th]);

  const ask = useStaffAsk();
  const d = useLoad(() => waBotChoices(), []);
  const [err, setErr] = useState("");
  if (d.loading && !d.data) return null;
  if (d.error || !d.data) return <Notice tone="error">{tr("wp2.waLk.35")}</Notice>;
  const data = d.data;
  const save = async (c: Row) => {
    const opts = [tr("wp2.mqSet.14"), ...(data.schools as Row[]).map((s) => String(s.name))];
    const pick = await ask.choose(tr("wp2.waLk.28", { p0: c.title }), opts);
    if (pick === null) return;
    const target = pick === tr("wp2.mqSet.14") ? null : String((data.schools as Row[]).find((s) => s.name === pick)?.id ?? "") || null;
    if ((target ?? "") === (c.link?.school_id ?? "")) return;
    try {
      await waBotLink(c.id ?? null, String(c.title), target);
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : tr("wp2.wa.36"));
    }
  };
  return (
    <OpPanel title={tr("wp2.waLk.29")}>
      <AppText variant="micro" color={th.s.text2}>{tr("wp2.waLk.36")}</AppText>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {!(data.choices as Row[]).length ? <OpEmpty title={tr("wp2.waLk.30")} /> : (data.choices as Row[]).map((c) => (
        <View key={String(c.key)} style={st.card}>
          <View style={st.cardHead}>
            <AppText weight="semibold" color={th.s.ink} style={{ flex: 1, fontSize: 13.5 }}>{String(c.title)}</AppText>
            <AppText variant="micro" color={th.s.text2}>{tr("wp2.extra.66", { p0: String(c.count) })}</AppText>
          </View>
          {c.id ? <AppText variant="micro" color={th.s.text2}>{ltr(`id: ${c.id}`)}</AppText> : null}
          <Button variant="secondary" title={c.link?.school_id ? tr("wp2.waLk.15", { p0: c.link.school }) : tr("wp2.waLk.26")} onPress={() => void save(c)} />
        </View>
      ))}
      {ask.node}
    </OpPanel>
  );
}

const mk_st = (th: Theme) => StyleSheet.create({
  head: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: th.s.surface, borderRadius: 16, borderWidth: 1, borderColor: th.s.hairline, padding: 12 },
  card: { borderWidth: 1, borderColor: th.s.hairline, borderRadius: 12, padding: 10, gap: 6 },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
});
