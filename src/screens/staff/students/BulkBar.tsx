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
import { T } from "../../../theme/teacher";

/** نص الأثر في نافذة التأكيد؛ الأرقام من الخادم (pp_access_preview) لا من الواجهة. */
function effectText(action: string, p: AccessPreview) {
  const lines = [`السجلات المحددة: ${p.records} · لها حساب دخول: ${p.with_login} · بلا حساب (ستُرفض): ${p.without_login}`];
  if (action === "account_off") lines.push(`سيُعلَّق وصول ${p.memberships} حساب إلى هذه المدرسة بهذه الصفة فقط.`, "يبقى الدخول إلى المدارس الأخرى والصفات الأخرى (مثل ولي أمر) كما هو.");
  else if (action === "account_on") lines.push(`سيُعاد وصول ${p.memberships} حساب إلى هذه المدرسة بهذه الصفة.`);
  else if (action === "org_login_off") lines.push(`سيُوقف ${p.memberships} وصول في كل المؤسسة، منها ${p.other_schools} مدرسة أخرى و${p.other_roles} صفة أخرى.`, "لن يستطيع صاحب الحساب الدخول إلى أي فرع.");
  else lines.push(`سيُعاد ${p.memberships} وصول أوقفه «إيقاف الدخول على مستوى المؤسسة» فقط؛ التعليق الخاص بمدرسة يبقى.`);
  lines.push("لا يتغير السجل الدراسي أو الوظيفي. يُسجَّل المنفّذ والسبب.");
  return lines.join("\n");
}

/** شريط التحديد والإجراءات الجماعية (web: people/bulk-bar.tsx). الخادم يعيد التحقق من النطاق والصلاحية لكل سجل (pp_bulk). تصدير المحددين وإنشاء الحسابات الجماعي غير متاحين في التطبيق. */
export const BulkBar: React.FC<{
  kind: PersonKind; school: string; caps: PpCaps; tags: Tag[]; canPlace: boolean; count: number; all: boolean; total: number; pageCount: number; names: (id: string) => string | undefined;
  onPage: () => void; onAll: () => void; onClear: () => void; resolveIds: () => Promise<string[]>; onDone: () => void;
}> = ({ kind, school, caps, tags, canPlace, count, all, total, pageCount, names, onPage, onAll, onClear, resolveIds, onDone }) => {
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
    if (action.startsWith("tag") && !tag) return void ask.confirm("اختر الوسم", "حدّد الوسم أولا ثم نفّذ.", "حسنا");
    if (action === "place") {
      const target = (secs.data ?? []).find((s) => s.id === section);
      if (!target) return void ask.confirm("اختر الشعبة", "حدّد الشعبة أولا ثم نفّذ.", "حسنا");
      if (!(await ask.confirm(`تسكين ${n} طالب في ${target.grade} / ${target.name}؟`, "يُنهي التسكين السابق في السنة نفسها؛ يُرفض الطالب غير المصرح به أو عند امتلاء الشعبة دون فقد تسكينه السابق.", "تنفيذ"))) return;
      await run(async () => { const results = await placeMany(await resolveIds(), section); setReport({ title: label, out: { repeat: false, ok: results.filter((r) => r.status === "ok").length, refused: 0, failed: results.filter((r) => r.status === "failed").length, results } }); }, "اكتمل التسكين الجماعي", onDone);
      return;
    }
    if (action.startsWith("tag")) {
      if (!(await ask.confirm(`${label} لـ ${n} سجل؟`, undefined, "تنفيذ"))) return;
      await run(async () => { setReport({ title: label, out: await bulkRun(school, kind, await resolveIds(), action, tag, null) }); }, "اكتمل الإجراء الجماعي", onDone);
      return;
    }
    let ids: string[] = []; let p: AccessPreview | null = null;
    const okp = await run(async () => { ids = await resolveIds(); p = await accessPreview(school, kind, ids, action); }, "جاهز للتأكيد");
    if (!okp || !p) return;
    const reason = await ask.askText({ title: label, message: effectText(action, p), label: "اكتب السبب", confirm: "تنفيذ" });
    if (!reason) return;
    await run(async () => { setReport({ title: label, out: await bulkRun(school, kind, ids, action, null, reason) }); }, "اكتمل الإجراء الجماعي", onDone);
  };
  return (
    <SCard>
      <AppText weight="extrabold" color={T.ink} style={{ fontSize: 14 }}>{all ? `جميع النتائج (${total})` : `${count} محدد`}</AppText>
      <StaffActions>
        <StaffBtn title={`تحديد هذه الصفحة (${pageCount})`} variant="secondary" onPress={onPage} />
        {!all && total > pageCount ? <StaffBtn title={`تحديد جميع النتائج (${total})`} variant="secondary" onPress={onAll} /> : null}
        <StaffBtn title="إلغاء التحديد" variant="ghost" onPress={onClear} />
      </StaffActions>
      {actions.length ? (
        <StaffActions>
          <StaffBtn title={action ? BULK_LABEL[action]! : "اتخاذ إجراء"} variant="secondary" disabled={busy} onPress={() => choose("الإجراء الجماعي", actions, setAction, (v) => BULK_LABEL[v] ?? v, action)} />
          {action === "place" ? <StaffBtn title={section ? (() => { const s = (secs.data ?? []).find((x) => x.id === section); return s ? `${s.grade} / ${s.name}` : "الشعبة"; })() : secs.loading ? "جارٍ التحميل…" : "اختر الشعبة"} variant="secondary" disabled={busy || secs.loading} onPress={() => choose("شعبة التسكين الجماعي", (secs.data ?? []).map((s) => s.id), setSection, (v) => { const s = (secs.data ?? []).find((x) => x.id === v); return s ? `${formatAcademicYearAr(s.year)} · ${s.grade} / ${s.name}` : v; }, section)} /> : null}
          {action.startsWith("tag") ? <StaffBtn title={tag ? usable.find((t) => t.id === tag)?.name ?? "الوسم" : "الوسم…"} variant="secondary" onPress={() => choose("الوسم", usable.filter((t) => t.active || action === "tag_remove").map((t) => t.id), setTag, (v) => { const t = usable.find((x) => x.id === v); return `${t?.name ?? v}${t?.active ? "" : " (معطل)"}`; }, tag)} /> : null}
          <StaffBtn title={busy ? "جارٍ التنفيذ…" : "تنفيذ"} disabled={busy || !action} onPress={() => void exec()} />
        </StaffActions>
      ) : null}
      {node}
      <Sheet visible={!!report} title={`نتيجة: ${report?.title ?? ""}`} onClose={() => setReport(null)}>
        {report ? (<>
          {report.out.repeat ? <AppText color={T.text2} style={{ fontSize: 12.5 }}>نُفذ هذا الطلب سابقًا؛ عُرضت نتيجته دون تكرار الأثر.</AppText> : null}
          <AppText weight="bold" color={T.ink} style={{ fontSize: 13.5 }}>{`نجح ${report.out.ok} · رُفض ${report.out.refused} · تعذّر ${report.out.failed}`}</AppText>
          {report.out.results.map((r) => (
            <View key={r.id} style={{ gap: 2 }}>
              <AppText color={T.ink} style={{ fontSize: 13 }}>{`${names(r.id) ?? "سجل"} — ${r.status === "ok" ? "نجح" : r.status === "refused" ? "رُفض" : "تعذّر"}`}</AppText>
              {r.reason ? <AppText color="#6B7F79" style={{ fontSize: 11.5, lineHeight: 17 }}>{r.reason}</AppText> : null}
            </View>
          ))}
        </>) : null}
      </Sheet>
      {ask.node}{chooseNode}
    </SCard>
  );
};
