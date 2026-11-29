import React, { useState } from "react";
import { ShieldCheck } from "../../../lib/icons";
import { StaffActions, StaffBtn as Button, StaffRow, useRunner, useStaffAsk } from "../../../components/staff/StaffKit";
import { DateField } from "../../../components/DateField";
import { useLoad } from "../../../hooks/useLoad";
import { hrBulk, hrIdReadiness, type HrBulkRes, type HrMe } from "../../../api/staff-hr-a";
import { FormCard, Hint, PickField, ltr } from "./kit";

const STATE = { ready: ["جاهز", "mint"], missing: ["ناقص", "amber"], conflict: ["تعارض", "danger"] } as const;

/** جاهزية الدخول بالهوية — الموظفون غير المعلمين (hr_id_readiness؛ الخادم يحدد النطاق والإخفاء والحالة). */
export function IdReadiness({ org, school, onOpen }: { org: string; school: string; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const q = useLoad(() => hrIdReadiness(org, school || null), [org, school]);
  const rows = q.data ?? [];
  const bad = rows.filter((r) => r.state !== "ready").length;
  return (
    <FormCard title="جاهزية الدخول بالهوية — الموظفون غير المعلمين">
      <Hint tone={q.error ? "danger" : undefined}>{q.loading ? "…" : q.error ? "تعذّر تحميل الجاهزية" : `${rows.length - bad} جاهز · ${bad} يحتاج استكمال`}</Hint>
      {rows.length > 0 ? <StaffActions><Button title={open ? "إخفاء" : "عرض التفاصيل"} variant="secondary" onPress={() => setOpen(!open)} /></StaffActions> : null}
      {open ? rows.map((r) => (
        <StaffRow key={r.id} icon={ShieldCheck} tone={STATE[r.state][1]} title={r.full_name} onPress={() => onOpen(r.id)}
          chips={[{ label: STATE[r.state][0], tone: STATE[r.state][1] }]}
          lines={[`${r.job_title ?? "بلا مسمى"}${r.national_id ? ` · ${ltr(r.national_id)}` : ""}`, ...(r.problem ? [`${r.state === "missing" ? "ينقص: " : ""}${r.problem}`] : [])]} />
      )) : null}
    </FormCard>
  );
}

const LABEL: Record<string, string> = { transfer: "نقل إلى فرع آخر", suspend: "إيقاف الموظف", activate: "إعادة للعمل", archive: "حذف (نقل إلى الأرشيف)", restore: "استعادة من الأرشيف" };

/** إجراءات جماعية على الملفات المحددة؛ hr_employee_bulk يعيد فحص كل موظف ويبلغ لكل شخص. */
export function BulkActions({ org, m, ids, archived, onDone }: { org: string; m: HrMe; ids: string[]; archived: boolean; onDone: () => void }) {
  const ask = useStaffAsk();
  const { busy, run, node } = useRunner();
  const acts = archived ? ["restore"] : ["transfer", "suspend", "activate", "archive"];
  const [act, setAct] = useState(acts[0]!);
  const [school, setSchool] = useState(""); const [date, setDate] = useState("");
  const [res, setRes] = useState<HrBulkRes | null>(null);
  const a = acts.includes(act) ? act : acts[0]!;
  const exec = async () => {
    if (a === "transfer" && !school) { await ask.info("اختر الفرع المنقول إليه"); return; }
    const reason = await ask.askText({ title: `${LABEL[a]} — ${ids.length} موظف`, label: `السبب${a === "archive" ? " (يبقى الملف في أرشيف الموظفين ويمكن استعادته)" : ""}`, confirm: "تنفيذ", required: true });
    if (!reason) return;
    await run(async () => {
      const r = await hrBulk(org, ids, a, { school_id: school || null, date: date || null }, reason);
      setRes(r);
      if (!r.some((x) => x.ok)) throw new Error("لم يُنفَّذ على أي موظف");
      onDone();
    }, "تم التنفيذ");
  };
  return (
    <FormCard title={`الإجراءات الجماعية — المحدد ${ids.length}`}>
      {ask.node}{node}
      <PickField label="الإجراء" value={a} onChange={setAct} options={acts.map((k) => ({ value: k, label: LABEL[k]! }))} />
      {a === "transfer" ? (
        <>
          <PickField label="الفرع الجديد" value={school} onChange={setSchool} options={[{ value: "", label: "اختر الفرع" }, ...m.schools.map((s) => ({ value: s.id, label: s.name }))]} />
          <DateField label="تاريخ النقل (فارغ = اليوم)" value={date} onChange={setDate} />
          <Hint>تاريخ بداية العمل في الفرع الجديد.</Hint>
        </>
      ) : null}
      <StaffActions><Button title={busy ? "…" : "تنفيذ"} disabled={!ids.length || busy} onPress={exec} /></StaffActions>
      {res && res.some((x) => !x.ok) ? (
        <>
          <Hint tone="danger">لم يُنفَّذ على:</Hint>
          {res.filter((x) => !x.ok).map((x) => <Hint key={x.id}>{x.name || x.id}: {x.error}</Hint>)}
          <StaffActions><Button title="إخفاء" variant="ghost" onPress={() => setRes(null)} /></StaffActions>
        </>
      ) : null}
    </FormCard>
  );
}
