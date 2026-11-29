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
import { T } from "../../../theme/teacher";
import { OpEmpty, OpPanel, ltr } from "./shared";

const hint = (arr: { n: string; k: number }[] | null | undefined) => (arr ?? []).map((x) => `${x.n} (${x.k})`).join("، ");

export function WaLinks({ onBack }: { onBack: () => void }) {
  const ask = useStaffAsk();
  const d = useLoad(() => waCodes(), []);
  const [err, setErr] = useState("");

  if (d.loading && !d.data) return <AppText color={T.text2} align="center" style={{ paddingVertical: 24 }}>جارٍ التحميل…</AppText>;
  if (d.error || !d.data) return (
    <View style={{ gap: 10 }}>
      <Button variant="secondary" title="رجوع للمحادثات" onPress={onBack} />
      <Notice tone="error">تعذّر تحميل الأكواد</Notice>
    </View>
  );
  const data = d.data;

  const saveOp = async (c: Row) => {
    const opts = ["— غير مربوط —", ...(data.staff as Row[]).map((s) => `${s.name} — ${s.school}`)];
    const cur = c.user_id ? (data.staff as Row[]).find((s) => s.user_id === c.user_id) : null;
    const pick = await ask.choose(`ربط الكود ${c.code}`, opts, c.is_bot ? "هذا كود البوت (WATI) وليس موظفًا." : undefined);
    if (pick === null) return;
    const target = pick === "— غير مربوط —" ? null : (data.staff as Row[]).find((s) => `${s.name} — ${s.school}` === pick)?.user_id ?? null;
    if ((target ?? "") === (c.user_id ?? "")) return;
    if (!target && !(await ask.confirm("إلغاء ربط هذا الكود؟", "ستعود محادثاته للمالك فقط."))) return;
    try {
      await waLinkOperator(String(c.code), target ? String(target) : null);
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
    void cur;
  };
  const saveTeam = async (c: Row) => {
    const opts = ["— غير مربوط —", "الإدارة المركزية", ...(data.schools as Row[]).map((s) => String(s.name))];
    const pick = await ask.choose(`ربط الفريق ${c.wati_name ?? c.code}`, opts);
    if (pick === null) return;
    const target = pick === "— غير مربوط —" ? null : pick === "الإدارة المركزية" ? String(data.org_id) : String((data.schools as Row[]).find((s) => s.name === pick)?.id ?? "") || null;
    const curId = c.central ? String(data.org_id) : c.school_id ?? "";
    if ((target ?? "") === (curId ?? "")) return;
    if (!target && !(await ask.confirm("إلغاء ربط هذا الكود؟", "ستعود محادثاته للمالك فقط."))) return;
    try {
      await waLinkTeam(String(c.code), target, c.names?.[0]?.n ?? null);
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
  };
  const editOpEmail = async (c: Row) => {
    const v = await ask.askText({ title: "بريد الموظف في WATI (للتحويل)", label: "البريد", required: true });
    if (!v) return;
    try {
      await waLinkOperatorEmail(String(c.code), v.trim());
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
  };
  const editTeamName = async (c: Row) => {
    const v = await ask.askText({ title: "اسم الفريق كما في WATI (للتحويل)", label: "الاسم", required: true });
    if (!v) return;
    try {
      await waLinkTeamName(String(c.code), v.trim());
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
  };

  const Hint = ({ k, v }: { k: string; v: string }) => (
    <AppText variant="micro" color={T.text2}><AppText variant="micro" color={T.ink}>{k}: </AppText>{v}</AppText>
  );

  return (
    <View style={{ gap: 10 }}>
      <View style={st.head}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText weight="bold" color={T.ink} style={{ fontSize: 15 }}>ربط موظفي وفرق واتساب</AppText>
          <AppText color={T.text2} style={{ fontSize: 12, lineHeight: 17 }}>WATI لا يتيح أسماء موظفيه وفرقه عبر الواجهة، لذلك تظهر الأكواد مع أمثلة للتحقق. الإسناد نفسه يبقى من WATI.</AppText>
        </View>
        <Button variant="secondary" title="رجوع" onPress={onBack} />
      </View>
      {err ? <Notice tone="error">{err}</Notice> : null}
      <OpPanel title="موظفو WATI ← حسابات ركاز">
        {!(data.operators as Row[]).length ? <OpEmpty title="لا أكواد بعد — حدّث المزامنة من الويب" /> : (data.operators as Row[]).map((c) => (
          <View key={String(c.code)} style={st.card}>
            <View style={st.cardHead}>
              <View style={{ flex: 1 }}>
                <AppText weight="semibold" color={T.ink} style={{ fontSize: 13.5 }}>{c.is_bot ? "البوت (WATI)" : c.wati_name ?? "اسم غير معروف في WATI"}</AppText>
                <AppText variant="micro" color={T.text2}>{ltr(c.code)}</AppText>
              </View>
              <AppText variant="micro" color={T.text2}>{String(c.count)} محادثة</AppText>
            </View>
            {c.in_wati === false ? <AppText variant="micro" color={T.danger}>هذا الكود لم يعد موجودًا في حسابات WATI</AppText> : null}
            {c.is_bot && c.user_id ? <AppText variant="micro" color={T.danger}>هذا كود البوت وليس موظفًا — يُفضّل إلغاء ربطه</AppText> : null}
            {(c.samples ?? []).length ? <Hint k="أمثلة" v={(c.samples as string[]).join("، ")} /> : null}
            {(c.owners ?? []).length ? <Hint k="مالك جهة الاتصال" v={hint(c.owners)} /> : null}
            {(c.operators ?? []).length ? <Hint k="اسم المرسل في الردود" v={hint(c.operators)} /> : null}
            <Button variant="secondary" title={c.user_id ? `مربوط: ${c.user_name} — تغيير` : "ربط بحساب موظف"} onPress={() => void saveOp(c)} />
            {c.user_id && !c.is_bot ? (
              <>
                <AppText variant="micro" color={T.text2}>{c.email ? "بريد WATI مسجّل تلقائيًا — يمكن التحويل إليه" : "لا يوجد بريد في WATI لهذا الكود — لا يمكن التحويل إليه"}</AppText>
                <Button variant="ghost" title="تعديل بريد WATI" onPress={() => void editOpEmail(c)} />
              </>
            ) : null}
          </View>
        ))}
      </OpPanel>
      <OpPanel title="فرق WATI ← الفروع">
        {!(data.teams as Row[]).length ? <OpEmpty title="لا أكواد بعد" /> : (data.teams as Row[]).map((c) => (
          <View key={String(c.code)} style={st.card}>
            <View style={st.cardHead}>
              <View style={{ flex: 1 }}>
                <AppText weight="semibold" color={T.ink} style={{ fontSize: 13.5 }}>{c.wati_name ?? c.handoff?.[0]?.n ?? c.names?.[0]?.n ?? "فريق بلا اسم"}</AppText>
                <AppText variant="micro" color={T.text2}>{ltr(c.code)}</AppText>
              </View>
              <AppText variant="micro" color={T.text2}>{String(c.count)} محادثة</AppText>
            </View>
            {(c.handoff ?? []).length ? <Hint k="البوت حوّل إليه محادثات باسم" v={hint(c.handoff)} /> : null}
            {(c.members ?? []).length ? <Hint k="أعضاؤه في WATI" v={(c.members as string[]).join("، ")} /> : null}
            {(c.names ?? []).length ? <Hint k="اسم الفريق على جهات الاتصال" v={hint(c.names)} /> : null}
            <Button variant="secondary" title={(c.central || c.school_id) ? `مربوط: ${c.school_name ?? "الإدارة المركزية"} — تغيير` : "ربط بفرع"} onPress={() => void saveTeam(c)} />
            {(c.central || c.school_id) ? <Button variant="ghost" title="تعديل اسم الفريق في WATI" onPress={() => void editTeamName(c)} /> : null}
          </View>
        ))}
      </OpPanel>
      <WaBotBranches />
      {ask.node}
    </View>
  );
}

/** خيارات فروع البوت ← فروع ركاز (إعلامي فقط؛ لا يمنح صلاحية). */
function WaBotBranches() {
  const ask = useStaffAsk();
  const d = useLoad(() => waBotChoices(), []);
  const [err, setErr] = useState("");
  if (d.loading && !d.data) return null;
  if (d.error || !d.data) return <Notice tone="error">تعذّر تحميل خيارات البوت</Notice>;
  const data = d.data;
  const save = async (c: Row) => {
    const opts = ["— غير مربوط —", ...(data.schools as Row[]).map((s) => String(s.name))];
    const pick = await ask.choose(`ربط خيار «${c.title}»`, opts);
    if (pick === null) return;
    const target = pick === "— غير مربوط —" ? null : String((data.schools as Row[]).find((s) => s.name === pick)?.id ?? "") || null;
    if ((target ?? "") === (c.link?.school_id ?? "")) return;
    try {
      await waBotLink(c.id ?? null, String(c.title), target);
      d.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
  };
  return (
    <OpPanel title="خيارات فروع البوت ← فروع ركاز">
      <AppText variant="micro" color={T.text2}>يظهر الفرع الذي اختاره العميل بجانب المحادثة للعلم فقط؛ لا يمنح أي موظف صلاحية، ويبقى الإسناد من WATI.</AppText>
      {err ? <Notice tone="error">{err}</Notice> : null}
      {!(data.choices as Row[]).length ? <OpEmpty title="لم يصل أي اختيار من قائمة البوت بعد" /> : (data.choices as Row[]).map((c) => (
        <View key={String(c.key)} style={st.card}>
          <View style={st.cardHead}>
            <AppText weight="semibold" color={T.ink} style={{ flex: 1, fontSize: 13.5 }}>{String(c.title)}</AppText>
            <AppText variant="micro" color={T.text2}>{String(c.count)} اختيار</AppText>
          </View>
          {c.id ? <AppText variant="micro" color={T.text2}>{ltr(`id: ${c.id}`)}</AppText> : null}
          <Button variant="secondary" title={c.link?.school_id ? `مربوط: ${c.link.school} — تغيير` : "ربط بفرع"} onPress={() => void save(c)} />
        </View>
      ))}
      {ask.node}
    </OpPanel>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: T.hairline, padding: 12 },
  card: { borderWidth: 1, borderColor: T.hairline, borderRadius: 12, padding: 10, gap: 6 },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
});
