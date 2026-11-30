import React from "react";
import { Inbox } from "../../../lib/icons";
import { AppText } from "../../../components/ui";
import { SSection } from "../../../components/student/SKit";
import { StaffActions, StaffBtn as Button, StaffList, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { gtFamilyInbox, gtFamilyReview, type GtFamilyNote } from "../../../api/staff-finance";
import { openLink } from "./careKit";
import { NOTE_STATUS } from "./model/gifted";
import { t as tt } from "../../../i18n";

import { useTheme, type Theme } from "../../../theme/ThemeProvider";
import { dk } from "../../../theme/dk";
/** «مشاركات الأسرة والطلبة» (منسق رعاية الموهوبين): gt_family_inbox ثم gt_family_review؛ القبول لا يُنشئ إنجازًا. */
/** «مشاركات الأسرة والطلبة» (منسق رعاية الموهوبين): gt_family_inbox ثم gt_family_review؛ القبول لا يُنشئ إنجازًا. */
export const GiftedFamilyInbox: React.FC<{ school: string }> = ({ school }) => { const th = useTheme(); 
  const q = useLoad(() => gtFamilyInbox(school), [school]);
  const ask = useStaffAsk(); const { busy, run, node } = useRunner();
  const decide = async (n: GtFamilyNote, d: "accepted" | "rejected") => {
    let note = "";
    if (d === "rejected") { const t = await ask.askText({ title: tt("giftIn.1"), label: tt("giftIn.2"), required: true, text: true, confirm: tt("giftIn.3") }); if (t == null) return; note = t; }
    await run(() => gtFamilyReview(n.id, d, note), d === "accepted" ? tt("giftIn.4") : tt("giftIn.5"), q.reload);
  };
  return (
    <>
      {ask.node}{node}
      <SSection title={tt("giftIn.6")} />
      <AppText color={(th.isDark ? th.x.subtitle : "#6B7F79")} style={{ fontSize: 12, lineHeight: 19 }}>{tt("giftIn.7")}</AppText>
      <StaffList loading={q.loading} error={q.error} rows={q.data ?? []} emptyTitle={tt("giftIn.8")} onRetry={q.reload} render={(n: GtFamilyNote) => (
        <StaffRow key={n.id} icon={Inbox} tone={n.status === "pending" ? "amber" : n.status === "accepted" ? "mint" : "muted"}
          title={`${n.student} · ${n.by_role === "student" ? tt("giftIn.9") : tt("giftIn.10")} · ${n.kind === "evidence" ? tt("giftIn.11") : tt("giftIn.12")}`}
          lines={[n.body, n.review_note ? tt("giftIn.13", { review_note: n.review_note }) : null, `${n.at.slice(0, 10)}`]} chips={[{ label: NOTE_STATUS[n.status] ?? n.status }]}>
          <StaffActions>
            {n.url ? <Button title={tt("giftIn.14")} variant="ghost" onPress={() => openLink(n.url!)} /> : null}
            {n.status === "pending" ? <><Button title={tt("giftIn.15")} disabled={busy} onPress={() => void decide(n, "accepted")} /><Button title={tt("giftIn.16")} variant="secondary" disabled={busy} onPress={() => void decide(n, "rejected")} /></> : null}
          </StaffActions>
        </StaffRow>
      )} />
    </>
  );
};
