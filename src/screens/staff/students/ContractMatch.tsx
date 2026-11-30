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

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
const LABEL: Record<CtKey, string> = lazy(() => ({ nid: tr("wp5.ContractMatch.1"), status: tr("wp5.ContractMatch.2"), type: tr("wp5.ContractMatch.3"), year: tr("wp5.ContractMatch.4") }));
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
      if (!g.length) throw new Error(tr("wp5.ContractMatch.5"));
      const f = ctHeaderMap(g);
      setGrid(g); setFname(w.name); setHdr(f.row); setMap(f.map);
    } catch (e) { setMsg({ tone: "error", t: e instanceof Error ? e.message : tr("wp5.ContractMatch.6") }); }
  };
  const preview = async () => {
    if (!year) return setMsg({ tone: "error", t: tr("wp5.ContractMatch.7") });
    if (map.nid === undefined || map.status === undefined || map.type === undefined) return setMsg({ tone: "error", t: tr("wp5.ContractMatch.8") });
    if (!rows.length) return setMsg({ tone: "error", t: tr("wp5.ContractMatch.9") });
    setOkMsg(null);
    if (await run(async () => { setPlan(await ctPreview(school, year, rows)); setFull(false); }, "")) setMsg(null);
  };
  const apply = async () => {
    if (!plan) return;
    if (await run(async () => {
      const hash = sha256Hex(JSON.stringify(rows.map((r) => [r.nid, r.status, r.type, r.year])));
      const d = await ctApply(school, year, rows, hash, full);
      setOkMsg(d?.already ? tr("wp5.ContractMatch.10") : tr("wp5.ContractMatch.11", { matched: d.matched, missing: d.missing }));
      reset(); setPlan(null); onDone();
    }, "")) setMsg(null);
  };

  const changedM = plan?.matched.filter((m) => m.changed && !m.newer) ?? [];
  const changedX = plan?.missing.filter((m) => m.changed && !m.newer) ?? [];
  const newer = [...(plan?.matched ?? []), ...(plan?.missing ?? [])].filter((m) => m.newer);
  const blocked = !plan || plan.empty || plan.year_mismatch.length > 0 || (changedX.length > 0 && !full) || changedM.length + changedX.length === 0;
  const yearName = info.data?.years.find((y) => y.id === year)?.name;
  const schoolName = info.data?.name ?? "…";
  const colOpts = [{ value: "", label: "—" }, ...(grid?.[hdr] ?? []).map((h, i) => ({ value: String(i), label: h || tr("wp5.ContractMatch.12", { v0: i + 1 }) }))];

  return (
    <SSubPage title={tr("wp5.ContractMatch.47")} onBack={onClose}>
      {node}
      {okMsg ? <Notice tone="success">{okMsg}</Notice> : null}
      <FormCard title={tr("wp5.ContractMatch.18")}>
        <Line k={tr("wp5.ContractMatch.13")} v={schoolName} />
        <PickField label={tr("wp5.ContractMatch.14")} value={year} placeholder={tr("wp5.ContractMatch.15")} options={(info.data?.years ?? []).map((y) => ({ value: y.id, label: `${y.name}${y.is_current ? tr("wp5.ContractMatch.16") : ""}` }))} onChange={(v) => { setYear(v); setPlan(null); }} />
        {info.data && !info.data.years.length ? <Hint tone="danger">{tr("wp5.ContractMatch.17")}</Hint> : null}
      </FormCard>
      <FormCard title={tr("wp5.ContractMatch.21")} hint={tr("wp5.ContractMatch.22")}>
        <StaffActions><StaffBtn title={fname ? tr("wp5.ContractMatch.19") : tr("wp5.ContractMatch.20")} disabled={busy} onPress={() => void pick()} /></StaffActions>
        {fname ? <Hint>{fname}</Hint> : null}
      </FormCard>
      {grid ? (
        <FormCard title={tr("wp5.ContractMatch.26")} hint={map.nid === undefined ? tr("wp5.ContractMatch.27") : undefined}>
          <PickField label={tr("wp5.ContractMatch.23")} value={String(hdr)} options={grid.slice(0, 15).map((_, i) => ({ value: String(i), label: String(i + 1) }))} onChange={(v) => { setHdr(+v); setPlan(null); }} />
          {CT_KEYS.map((k) => (
            <PickField key={k} label={LABEL[k]} value={map[k] === undefined ? "" : String(map[k])} options={colOpts} onChange={(v) => { setMap({ ...map, [k]: v === "" ? undefined : +v }); setPlan(null); }} />
          ))}
          <Hint>{tr("wp5.ContractMatch.24", { length: rows.length })}</Hint>
          <StaffActions><StaffBtn title={tr("wp5.ContractMatch.25")} disabled={busy} onPress={() => void preview()} /></StaffActions>
        </FormCard>
      ) : null}
      {plan ? (
        <View style={{ gap: 12 }}>
          <Notice tone="info">{tr("wp5.ContractMatch.28", { schoolName, v1: yearName ?? "" })}</Notice>
          {plan.empty ? <Notice tone="warning">{tr("wp5.ContractMatch.29")}</Notice> : null}
          {plan.year_mismatch.length > 0 ? <Notice tone="warning">{tr("wp5.ContractMatch.31", { v0: plan.year_mismatch.join(tr("wp5.ContractMatch.30")), year: plan.year })}</Notice> : null}
          <Tiles onPick={() => undefined} items={[{ key: "m", label: tr("wp5.ContractMatch.32"), n: plan.matched.length }, { key: "x", label: tr("wp5.ContractMatch.33"), n: plan.missing.length }, { key: "u", label: tr("wp5.ContractMatch.34"), n: plan.unknown.length }, { key: "p", label: tr("wp5.ContractMatch.35"), n: plan.problems.length + plan.no_id_rows, warn: plan.problems.length + plan.no_id_rows > 0 }]} />
          {newer.length > 0 ? <Notice tone="warning">{tr("wp5.ContractMatch.36", { length: newer.length, v1: newer.map((m) => m.name).join(tr("wp5.ContractMatch.30")) })}</Notice> : null}
          {plan.problems.length > 0 ? (
            <FormCard title={tr("wp5.ContractMatch.38")}>
              {plan.problems.map((p, i) => <Hint key={i}>{tr("wp5.ContractMatch.37", { line: p.line, v1: ltr(p.nid), why: p.why })}</Hint>)}
            </FormCard>
          ) : null}
          {plan.unknown.length > 0 ? (
            <FormCard title={tr("wp5.ContractMatch.40")}>
              {plan.unknown.map((p, i) => <Hint key={i}>{tr("wp5.ContractMatch.39", { line: p.line, v1: ltr(p.nid) })}</Hint>)}
            </FormCard>
          ) : null}
          {changedM.length + changedX.length > 0 ? (
            <FormCard title={tr("wp5.ContractMatch.42")} hint={tr("wp5.ContractMatch.43")}>
              {changedM.map((m) => <Line key={m.id} k={m.name} v={`${show(m.old)}  ←  ${show(m.new)}`} />)}
              {changedX.map((m) => <Line key={m.id} k={m.name} v={tr("wp5.ContractMatch.41", { v0: show(m.old) })} />)}
            </FormCard>
          ) : null}
          {changedX.length > 0 ? <Toggle label={tr("wp5.ContractMatch.44", { schoolName, v1: yearName ?? "", length: changedX.length })} value={full} onChange={setFull} /> : null}
          {changedM.length + changedX.length === 0 && !plan.empty ? <Hint>{tr("wp5.ContractMatch.45")}</Hint> : null}
          <StaffActions><StaffBtn title={tr("wp5.ContractMatch.46", { v0: changedM.length + changedX.length })} disabled={blocked || busy} onPress={() => void apply()} /></StaffActions>
        </View>
      ) : null}
    </SSubPage>
  );
}
