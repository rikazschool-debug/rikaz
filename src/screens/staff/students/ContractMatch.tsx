/** مطابقة العقود: رفع كشف الطلاب الكامل من «مدارس» لمدرسة وعام واحد، معاينة، ثم اعتماد عبر ct_apply.
 *  مصدر الويب: components/contract-match.tsx. الخادم (ct_preview / ct_apply) هو المصدر الوحيد للنتيجة؛ هذه الشاشة تقرأ الملف وتعرض الخطة. */
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { SSubPage } from "../../../components/student/SKit";
import { Notice } from "../../../components/ui";
import { StaffActions, StaffBtn, useRunner } from "../../../components/staff/StaffKit";
import { useLoad } from "../../../hooks/useLoad";
import { ctApply, ctPreview, fetchCtSchool, type CtPlan, type CtRow, type CtSide } from "../../../api/staff-students-r5";
import { FormCard, Hint, Line, PickField, Tiles, Toggle } from "../hr-a/kit";
import { CT_KEYS, ctHeaderMap, sha256Hex, type CtKey } from "./importLib";
import { pickWorkbook } from "./pickSheet";
import { ltr } from "./kit";

const LABEL: Record<CtKey, string> = { nid: "رقم الهوية / الإقامة", status: "حالة العقد", type: "نوع العقد", year: "العام الدراسي (اختياري)" };
const show = (s: CtSide) => [s.year, s.status, s.type].map((x) => x ?? "—").join(" · ");

export function ContractMatch({ school, onClose, onDone, initial }: { school: string; onClose: () => void; onDone: () => void; initial?: { name: string; grid: string[][] } }) {
  const { busy, run, setMsg, node } = useRunner();
  const info = useLoad(() => fetchCtSchool(school), [school]);
  const [year, setYear] = useState("");
  const [grid, setGrid] = useState<string[][] | null>(initial?.grid ?? null);
  const [fname, setFname] = useState(initial?.name ?? "");
  const [hdr, setHdr] = useState(() => (initial ? ctHeaderMap(initial.grid).row : 0));
  const [map, setMap] = useState<Partial<Record<CtKey, number>>>(() => (initial ? ctHeaderMap(initial.grid).map : {}));
  const [plan, setPlan] = useState<CtPlan | null>(null);
  const [full, setFull] = useState(false);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const reset = () => { setGrid(null); setFname(""); setMap({}); setPlan(null); setFull(false); };
  const rows: CtRow[] = useMemo(() => {
    if (!grid || map.nid === undefined) return [];
    return grid.slice(hdr + 1).filter((r) => r.some((c) => String(c ?? "").trim())).map((r, i) => ({
      line: String(hdr + i + 2), nid: r[map.nid!] ?? "", status: map.status !== undefined ? r[map.status] ?? "" : "",
      type: map.type !== undefined ? r[map.type] ?? "" : "", year: map.year !== undefined ? r[map.year] ?? "" : "",
    }));
  }, [grid, hdr, map]);

  const pick = async () => {
    reset(); setOkMsg(null); setMsg(null);
    try {
      const w = await pickWorkbook(); if (!w) return;
      const g = w.sheets[0]!.txt.map((r) => r.map((c) => String(c ?? "")));
      if (!g.length) throw new Error("الملف فارغ");
      const f = ctHeaderMap(g);
      setGrid(g); setFname(w.name); setHdr(f.row); setMap(f.map);
    } catch (e) { setMsg({ tone: "error", t: e instanceof Error ? e.message : "تعذّرت قراءة الملف" }); }
  };
  const preview = async () => {
    if (!year) return setMsg({ tone: "error", t: "اختر العام الدراسي" });
    if (map.nid === undefined || map.status === undefined || map.type === undefined) return setMsg({ tone: "error", t: "حدّد أعمدة الهوية وحالة العقد ونوع العقد" });
    if (!rows.length) return setMsg({ tone: "error", t: "الملف فارغ — لا توجد صفوف بعد العناوين" });
    setOkMsg(null);
    if (await run(async () => { setPlan(await ctPreview(school, year, rows)); setFull(false); }, "")) setMsg(null);
  };
  const apply = async () => {
    if (!plan) return;
    if (await run(async () => {
      const hash = sha256Hex(JSON.stringify(rows.map((r) => [r.nid, r.status, r.type, r.year])));
      const d = await ctApply(school, year, rows, hash, full);
      setOkMsg(d?.already ? "هذا الكشف اعتُمد سابقًا لنفس العام — لم يتغير شيء" : `اعتُمدت المطابقة: ${d.matched} مطابق، ${d.missing} غير موجود في الكشف`);
      reset(); setPlan(null); onDone();
    }, "")) setMsg(null);
  };

  const changedM = plan?.matched.filter((m) => m.changed && !m.newer) ?? [];
  const changedX = plan?.missing.filter((m) => m.changed && !m.newer) ?? [];
  const newer = [...(plan?.matched ?? []), ...(plan?.missing ?? [])].filter((m) => m.newer);
  const blocked = !plan || plan.empty || plan.year_mismatch.length > 0 || (changedX.length > 0 && !full) || changedM.length + changedX.length === 0;
  const yearName = info.data?.years.find((y) => y.id === year)?.name;
  const schoolName = info.data?.name ?? "…";
  const colOpts = [{ value: "", label: "—" }, ...(grid?.[hdr] ?? []).map((h, i) => ({ value: String(i), label: h || `عمود ${i + 1}` }))];

  return (
    <SSubPage title="مطابقة العقود" onBack={onClose}>
      {node}
      {okMsg ? <Notice tone="success">{okMsg}</Notice> : null}
      <FormCard title="المدرسة والعام">
        <Line k="المدرسة" v={schoolName} />
        <PickField label="العام الدراسي" value={year} placeholder="اختر العام" options={(info.data?.years ?? []).map((y) => ({ value: y.id, label: `${y.name}${y.is_current ? " (الحالي)" : ""}` }))} onChange={(v) => { setYear(v); setPlan(null); }} />
        {info.data && !info.data.years.length ? <Hint tone="danger">لا توجد أعوام دراسية لهذه المدرسة — أضفها من «الإعداد الأكاديمي».</Hint> : null}
      </FormCard>
      <FormCard title="ملف كشف العقود" hint="من منصة مدارس، افتح حسابات الطلاب، وحدّد العام الدراسي المطلوب، ثم صدّر كشف الطلاب الكامل للمدرسة. اختر نفس العام الدراسي هنا وارفع ملف Excel لمطابقة العقود برقم الهوية أو الإقامة.">
        <StaffActions><StaffBtn title={fname ? "تغيير الملف" : "اختيار ملف Excel"} disabled={busy} onPress={() => void pick()} /></StaffActions>
        {fname ? <Hint>{fname}</Hint> : null}
      </FormCard>
      {grid ? (
        <FormCard title="أعمدة الملف" hint={map.nid === undefined ? "لم يُتعرّف على العناوين، حدّدها يدويًا" : undefined}>
          <PickField label="صف العناوين" value={String(hdr)} options={grid.slice(0, 15).map((_, i) => ({ value: String(i), label: String(i + 1) }))} onChange={(v) => { setHdr(+v); setPlan(null); }} />
          {CT_KEYS.map((k) => (
            <PickField key={k} label={LABEL[k]} value={map[k] === undefined ? "" : String(map[k])} options={colOpts} onChange={(v) => { setMap({ ...map, [k]: v === "" ? undefined : +v }); setPlan(null); }} />
          ))}
          <Hint>{`${rows.length} صفًا بعد العناوين`}</Hint>
          <StaffActions><StaffBtn title="معاينة المطابقة" disabled={busy} onPress={() => void preview()} /></StaffActions>
        </FormCard>
      ) : null}
      {plan ? (
        <View style={{ gap: 12 }}>
          <Notice tone="info">{`النطاق: ${schoolName} — العام ${yearName ?? ""} (كل طلاب المدرسة؛ غير الموجودين = الطلاب المنتظمون فقط)`}</Notice>
          {plan.empty ? <Notice tone="warning">الملف فارغ أو لا يحتوي أرقام هوية — لا يمكن الاعتماد.</Notice> : null}
          {plan.year_mismatch.length > 0 ? <Notice tone="warning">{`العام في الملف (${plan.year_mismatch.join("، ")}) لا يطابق العام المختار (${plan.year}) — الاعتماد موقوف.`}</Notice> : null}
          <Tiles onPick={() => undefined} items={[{ key: "m", label: "مطابقون", n: plan.matched.length }, { key: "x", label: "غير موجودين في الملف", n: plan.missing.length }, { key: "u", label: "هويات غير موجودة في ركاز", n: plan.unknown.length }, { key: "p", label: "أخطاء للمراجعة", n: plan.problems.length + plan.no_id_rows, warn: plan.problems.length + plan.no_id_rows > 0 }]} />
          {newer.length > 0 ? <Notice tone="warning">{`تنبيه: ${newer.length} طالب لديهم بيانات عقد من عام أحدث — لن تُستبدل بهذا الكشف: ${newer.map((m) => m.name).join("، ")}`}</Notice> : null}
          {plan.problems.length > 0 ? (
            <FormCard title="أخطاء (لن تُطبّق على أصحابها)">
              {plan.problems.map((p, i) => <Hint key={i}>{`سطر ${p.line}: ${ltr(p.nid)} — ${p.why}`}</Hint>)}
            </FormCard>
          ) : null}
          {plan.unknown.length > 0 ? (
            <FormCard title="هويات غير موجودة في ركاز (لن يُنشأ طالب)">
              {plan.unknown.map((p, i) => <Hint key={i}>{`سطر ${p.line}: ${ltr(p.nid)}`}</Hint>)}
            </FormCard>
          ) : null}
          {changedM.length + changedX.length > 0 ? (
            <FormCard title="التغييرات (قبل ← بعد)" hint="العام · الحالة · النوع">
              {changedM.map((m) => <Line key={m.id} k={m.name} v={`${show(m.old)}  ←  ${show(m.new)}`} />)}
              {changedX.map((m) => <Line key={m.id} k={m.name} v={`${show(m.old)}  ←  يحتاج تحديث · لا يوجد · لا يوجد`} />)}
            </FormCard>
          ) : null}
          {changedX.length > 0 ? <Toggle label={`أؤكد أن هذا الملف هو الكشف الكامل لـ${schoolName} للعام ${yearName ?? ""}. سيتغير ${changedX.length} طالب إلى «يحتاج تحديث / لا يوجد».`} value={full} onChange={setFull} /> : null}
          {changedM.length + changedX.length === 0 && !plan.empty ? <Hint>لا يوجد ما يتغير.</Hint> : null}
          <StaffActions><StaffBtn title={`اعتماد المطابقة (${changedM.length + changedX.length} طالب)`} disabled={blocked || busy} onPress={() => void apply()} /></StaffActions>
        </View>
      ) : null}
    </SSubPage>
  );
}
