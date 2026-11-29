import React from "react";
import { Car, Check, DoorOpen, ShieldCheck, UserCheck } from "../../lib/icons";
import { SSection, SSubPage } from "../../components/student/SKit";
import { AppText } from "../../components/ui";
import { clock as hm, StaffBtn as Button, StaffActions, StaffList, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../components/staff/StaffKit";
import { PICKUP_KIND, PICKUP_STATUS } from "../../api/family";
import { cancelPickupStaff, decideDelegate, decidePickup, fetchDelegateReviewRows, fetchPickupPending, fetchPickupQueue, handoverPickup, pickupArrived, pickupProgress, type PickupQueueRow } from "../../api/staff";
import { useAuth } from "../../hooks/useAuth";
import { useStaffCan } from "../../hooks/useStaffCan";
import { useLoad } from "../../hooks/useLoad";
import { schoolDate, riyadhToday } from "../../lib/studentData";

const STATUS_TONE: Record<string, StaffTone> = { approved: "mint", arrived: "blue", preparing: "amber", ready: "mint", handed_over: "muted", rejected: "danger", cancelled: "muted" };
const mode = (r: PickupQueueRow) => (r.delegate_mode === "one_time" ? `تفويض لهذا الطلب${r.phone_hint ? ` · جوال ${r.phone_hint}` : ""} · تحقق بآخر 4 أرقام من الهوية` : r.delegate_mode === "authorized" ? `مستلم معتمد${r.pickup_national_id ? ` · الهوية: ${r.pickup_national_id}` : ""}` : "ولي الأمر نفسه");

/** الخروج والاستئذان (للكادر الإداري): قرارات الاستئذان، اعتماد التفويضات، وطابور الاستلام اليوم. نفس RPCs الويب؛ الخادم هو الحكم. */
export const StaffPickup: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { active } = useAuth();
  const cap = useStaffCan();
  const canApprove = cap.approveAttendance;
  const gate = cap.gate;
  const school = active?.schoolId ?? "";
  const pending = useLoad(() => (canApprove ? fetchPickupPending(school) : Promise.resolve([])), [school, canApprove]);
  const deleg = useLoad(() => (canApprove ? fetchDelegateReviewRows(school).then((r) => r ?? []) : Promise.resolve([])), [school, canApprove]);
  const queue = useLoad(() => fetchPickupQueue(school).then((r) => r ?? []), [school]);
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const refresh = () => { pending.reload(); deleg.reload(); queue.reload(); };
  const arrived = async (r: PickupQueueRow) => {
    const who = `«${r.pickup_name ?? ""}»${r.relationship ? ` · ${r.relationship} للطالب` : ""}`;
    if (!(await ask.confirm("التحقق من هوية المستلم", `اطلب الهوية الأصلية وطابق الاسم ${who} مع الصورة والبيانات وفق إجراء المدرسة. لا تصوّر الهوية ولا تدوّن رقمها.`, "نعم، تحققت من الهوية"))) return;
    let last4: string | null = null;
    if (r.delegate_mode === "one_time") {
      last4 = await ask.askText({ title: "مطابقة الهوية", label: `آخر 4 أرقام من هوية ${r.pickup_name ?? "المستلم"}`, numeric: true, confirm: "تحقق" });
      if (!last4) return;
    }
    await run(async () => {
      const d = await pickupArrived(r.id, last4);
      if (d && d.ok === false) { refresh(); throw new Error(`${d.message ?? "غير مطابق"}${d.attempts_left != null ? ` — المحاولات المتبقية: ${d.attempts_left}` : ""}`); }
    }, "سُجّل وصول المستلم وأُضيف النداء", refresh);
  };
  return (
    <SSubPage title="الخروج والاستئذان" subtitle={schoolDate(riyadhToday())} onBack={onBack} refreshing={queue.loading} onRefresh={refresh}>
      {node}
      {canApprove ? (
        <>
          <SSection title="استئذانات بانتظار القرار" />
          <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>الاعتماد لا يعني خروج الطالب؛ يبدأ التنفيذ عند وصول المستلم.</AppText>
          <StaffList loading={pending.loading} error={pending.error} rows={pending.data} emptyTitle="لا توجد طلبات بانتظار القرار" onRetry={pending.reload} render={(r) => (
            <StaffRow key={r.id} icon={Car} tone="amber" title={r.student} chips={[{ label: PICKUP_KIND[r.kind] ?? r.kind }]}
              lines={[r.section, `ولي الأمر: ${r.guardian || "—"} · المستلم: ${r.pickup_name ?? "—"}`, `السبب: ${r.reason ?? "—"}${r.planned_at ? ` · الموعد: ${hm(r.planned_at)}` : ""}`]}>
              <StaffActions>
                <Button title="اعتماد" disabled={busy} onPress={() => run(() => decidePickup(r.id, true, null), "اعتُمد الاستئذان", refresh)} />
                <Button title="رفض" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "رفض الاستئذان", label: "سبب الرفض" }); if (t) await run(() => decidePickup(r.id, false, t), "رُفض الاستئذان", refresh); }} />
              </StaffActions>
            </StaffRow>
          )} />
          <SSection title="تفويضات بانتظار الاعتماد" />
          <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>اعتماد الشخص المفوَّض منفصل عن اعتماد خروج الطالب، وهو لهذا الطلب واليوم ولمرة واحدة فقط.</AppText>
          <StaffList loading={deleg.loading} error={deleg.error} rows={deleg.data} emptyTitle="لا توجد تفويضات معلقة" onRetry={deleg.reload} render={(r) => (
            <StaffRow key={r.id} icon={UserCheck} tone="blue" title={r.student_name} chips={[{ label: PICKUP_KIND[r.kind] ?? r.kind }, { label: PICKUP_STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] }]}
              lines={[r.section, `ولي الأمر: ${r.guardian_name} · المفوَّض: ${r.pickup_name}${r.relationship ? ` (${r.relationship})` : ""}`, `جوال: \u2066${r.phone ?? "—"}\u2069 · الهوية تنتهي بـ \u2066${r.id_last4 ?? "—"}\u2069${r.valid_until ? ` · صالح حتى ${hm(r.valid_until)}` : ""}`]}>
              <StaffActions>
                <Button title="اعتماد التفويض" disabled={busy} onPress={() => run(() => decideDelegate(r.id, true, null), "اعتُمد التفويض", refresh)} />
                <Button title="رفض" variant="secondary" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "رفض التفويض", label: "سبب رفض التفويض" }); if (t) await run(() => decideDelegate(r.id, false, t), "رُفض التفويض", refresh); }} />
              </StaffActions>
            </StaffRow>
          )} />
        </>
      ) : null}
      <SSection title={gate ? "الاستلام اليوم" : "طلبات تجهيز طلابك"} />
      <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>{gate ? "تحقق من هوية المستلم قبل «وصل المستلم»، وسلّم الطالب فقط بعد «جاهز»." : "أكّد جاهزية الطالب عند تجهيزه. لا تملك تعديل حركة البوابة."}</AppText>
      <StaffList loading={queue.loading} error={queue.error} rows={queue.data} emptyTitle="لا توجد طلبات استلام نشطة" onRetry={queue.reload} render={(r) => {
        const blocked = r.status === "approved" && r.delegate_mode === "one_time" && r.delegate_status !== "approved";
        return (
          <StaffRow key={r.id} icon={r.status === "ready" ? Check : r.status === "arrived" ? ShieldCheck : DoorOpen} tone={STATUS_TONE[r.status] ?? "muted"} title={r.student_name}
            chips={[{ label: PICKUP_KIND[r.kind] ?? r.kind }, { label: PICKUP_STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] }]}
            lines={[r.section, `المستلم: ${r.pickup_name ?? "—"}${r.relationship ? ` (${r.relationship})` : ""}`, mode(r)]}>
            <StaffActions>
              {gate && blocked ? <AppText weight="bold" color="#9A5B0A" style={{ fontSize: 12.5 }}>{r.delegate_status === "rejected" ? "رُفض التفويض — لا تسلّم" : "التفويض بانتظار الاعتماد"}</AppText> : null}
              {gate && r.status === "approved" && !blocked ? <Button title="وصل المستلم" disabled={busy} onPress={() => void arrived(r)} /> : null}
              {r.status === "arrived" ? <Button title="بدء التجهيز" variant="secondary" disabled={busy} onPress={() => run(() => pickupProgress(r.id, "preparing"), "جارٍ التجهيز", refresh)} /> : null}
              {["arrived", "preparing"].includes(r.status) ? <Button title="الطالب جاهز" variant="secondary" disabled={busy} onPress={() => run(() => pickupProgress(r.id, "ready"), "الطالب جاهز", refresh)} /> : null}
              {gate && r.status === "ready" ? <Button title="تأكيد التسليم" disabled={busy} onPress={async () => { if (await ask.confirm("تأكيد التسليم", `تسليم ${r.student_name} إلى ${r.pickup_name ?? "المستلم"}؟`)) await run(() => handoverPickup(r.id), "تم التسليم وسُجّل الخروج", refresh); }} /> : null}
              {gate ? <Button title="إلغاء" variant="ghost" disabled={busy} onPress={async () => { const t = await ask.askText({ title: "إلغاء الطلب", label: "سبب الإلغاء" }); if (t) await run(() => cancelPickupStaff(r.id, t), "أُلغي الطلب", refresh); }} /> : null}
            </StaffActions>
          </StaffRow>
        );
      }} />
      {ask.node}
    </SSubPage>
  );
};
