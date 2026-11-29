import React from "react";
import { Inbox } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { gtFamilyInbox, gtFamilyReview, type GtFamilyNote } from "../../../api/staff-finance";
import { openLink } from "./careKit";
import { NOTE_STATUS } from "./model/gifted";

/** «مشاركات الأسرة والطلبة» (منسق رعاية الموهوبين): gt_family_inbox ثم gt_family_review؛ القبول لا يُنشئ إنجازًا. */
export const GiftedFamilyInbox: React.FC<{ school: string }> = ({ school }) => {
  const q = useLoad(() => gtFamilyInbox(school), [school]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const decide = async (n: GtFamilyNote, d: "accepted" | "rejected") => {
    let note = "";
    if (d === "rejected") { const t = await ask.askText({ title: "سبب عدم القبول (يظهر للأسرة)", label: "السبب", required: true, text: true, confirm: "تسجيل" }); if (t == null) return; note = t; }
    await run(() => gtFamilyReview(n.id, d, note), d === "accepted" ? "قُبلت المشاركة. القبول لا يُنشئ إنجازًا؛ وثّقه من «المشروعات والإنجازات» إن لزم" : "سُجّل عدم القبول", q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <SSection title="مشاركات الأسرة والطلبة" />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 19 }}>ملاحظات وروابط شواهد يرسلها الطالب أو ولي الأمر الموثّق؛ لا تُحسب إنجازًا حتى توثّقه وتتحقق منه.</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data ?? []} emptyTitle="لا توجد مشاركات" onRetry={q.reload} render={(n: GtFamilyNote) => (
        <StaffRow key={n.id} icon={Inbox} tone={n.status === "pending" ? "amber" : n.status === "accepted" ? "mint" : "muted"}
          title={`${n.student} · ${n.by_role === "student" ? "من الطالب" : "من ولي الأمر"} · ${n.kind === "evidence" ? "شاهد" : "ملاحظة"}`}
          lines={[n.body, n.review_note ? `السبب: ${n.review_note}` : null, `${n.at.slice(0, 10)}`]} chips={[{ label: NOTE_STATUS[n.status] ?? n.status }]}>
          <StaffActions>
            {n.url ? <Button title="فتح الرابط" variant="ghost" onPress={() => openLink(n.url!)} /> : null}
            {n.status === "pending" ? <><Button title="قبول" disabled={busy} onPress={() => void decide(n, "accepted")} /><Button title="عدم قبول" variant="secondary" disabled={busy} onPress={() => void decide(n, "rejected")} /></> : null}
          </StaffActions>
        </StaffRow>
      )} />
    </>
  );
};
