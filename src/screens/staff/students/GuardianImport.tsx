/** استيراد أولياء الأمور والعلاقات: قالب → ربط الأعمدة → معاينة الخادم لكل صف (import_guardian_row dry) → استيراد صفًا صفًا → تقرير.
 *  مصدر الويب: components/guardian-import-dialog.tsx. الخادم يقرر إنشاء/ربط/موجود/تعارض؛ العلاقات المستوردة تبقى «بانتظار التوثيق». */
import React, { useState } from "react";
import { View } from "react-native";
import { Users } from "../../../lib/icons";
import { SSubPage } from "../../../components/student/SKit";
import { AppText } from "../../../components/ui";
import { StaffActions, StaffBtn, StaffRow, useRunner, type StaffTone } from "../../../components/staff/StaffKit";
import { errorText } from "../../../hooks/useLoad";
import { shareXlsx } from "../../../lib/exportFile";
import { fetchSchoolName, guardianCounts, guardianImportRow, type GOutcome } from "../../../api/staff-students-r5";
import { FormCard, Hint, PickField, Toggle } from "../hr-a/kit";
import { GUARDIAN_FIELDS, checkGuardianRows, parseGuardianSheets, type RawRow } from "./importLib";
import { pickWorkbook } from "./pickSheet";
import { ltr } from "./kit";
import type { Sheet } from "../hr-a/xlsxRead";

import { tr } from "../../../i18n/tr";
import { lazy } from "../../../i18n/lazyobj";
type Line = { row: RawRow; payload: Record<string, string>; preview: GOutcome; result?: GOutcome };
type Cnt = { guardians: number; links: number };
const LABEL: Record<GOutcome["action"], string> = lazy(() => ({ create: tr("wp5.GuardianImport.1"), link: tr("wp5.GuardianImport.2"), exists: tr("wp5.GuardianImport.3"), conflict: tr("wp5.GuardianImport.4"), error: tr("wp5.GuardianImport.5"), skipped: tr("wp5.GuardianImport.6") }));
const TONE: Record<GOutcome["action"], StaffTone> = { create: "mint", link: "mint", exists: "muted", conflict: "danger", error: "danger", skipped: "muted" };
const colLetter = (c: number) => { let s = "", n = c + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const SHOWN = 200;

async function runRows(school: string, lines: Line[], dry: boolean, set: (i: number, o: GOutcome) => void) {
  // الكتابة تسلسلية ليُعاد استخدام ولي أمر أُنشئ في صف سابق لنفس الشخص
  const step = dry ? 10 : 1;
  for (let i = 0; i < lines.length; i += step) {
    await Promise.all(lines.slice(i, i + step).map(async (ln, k) => {
      try { set(i + k, await guardianImportRow(school, ln.payload, dry)); } catch (e) { set(i + k, { action: "error", reason: errorText(e) }); }
    }));
  }
}

export function GuardianImport({ school, onClose, onDone, initial }: { school: string; onClose: () => void; onDone: () => void; initial?: { name: string; sheets: Sheet[] } }) {
  const { busy, run, setMsg, node } = useRunner();
  const [wb, setWb] = useState<{ name: string; sheets: Sheet[] } | null>(initial ?? null);
  const [map, setMap] = useState<Record<string, number> | null>(null);
  const [heads, setHeads] = useState<string[]>([]);
  const [width, setWidth] = useState(0);
  const [lines, setLines] = useState<Line[] | null>(null);
  const [before, setBefore] = useState<Cnt | null>(null);
  const [after, setAfter] = useState<Cnt | null>(null);
  const [done, setDone] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [work, setWork] = useState(false);
  const [name, setName] = useState("");

  const preview = async (rows: RawRow[]) => {
    const sc = await fetchSchoolName(school);
    const checks = checkGuardianRows(rows, sc);
    const next: Line[] = rows.map((row, i) => ({ row, payload: checks[i]!.payload, preview: checks[i]!.errors.length ? { action: "error", reason: checks[i]!.errors.join(tr("wp5.GuardianImport.7")) } : { action: "skipped", reason: "…" } }));
    const todo = next.map((l, i) => [l, i] as const).filter(([l]) => l.preview.action !== "error");
    await runRows(school, todo.map(([l]) => l), true, (k, o) => { next[todo[k]![1]]!.preview = o; });
    setLines([...next]); setBefore(await guardianCounts(school)); setDone(false); setAfter(null);
  };
  const load = async (w: { name: string; sheets: Sheet[] }, override?: Record<string, number>) => {
    const p = parseGuardianSheets(w.sheets, override);
    if (p.problems.length) throw new Error(p.problems.join(tr("wp5.GuardianImport.8")));
    if (!p.rows.length) throw new Error(tr("wp5.GuardianImport.9"));
    if (p.rows.length > 2000) throw new Error(tr("wp5.GuardianImport.10"));
    setWb(w); setName(w.name); setMap(p.mapping); if (!override) { setHeads(p.heads); setWidth(p.width); }
    await preview(p.rows);
  };
  const reset = () => { setWb(null); setMap(null); setHeads([]); setWidth(0); setLines(null); setBefore(null); setAfter(null); setDone(false); setName(""); };
  const guarded = async (fn: () => Promise<void>) => { setWork(true); setMsg(null); try { await fn(); } catch (e) { setMsg({ tone: "error", t: errorText(e) }); reset(); } finally { setWork(false); } };
  const onPick = () => guarded(async () => { const w = await pickWorkbook(); if (w) await load(w); });
  React.useEffect(() => { if (initial) void guarded(() => load(initial)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const remap = (key: string, col: string) => {
    if (!wb || !map) return;
    const next = { ...map }; if (col === "") delete next[key]; else next[key] = Number(col);
    void (async () => { setWork(true); try { const p = parseGuardianSheets(wb.sheets, next); setMap(next); await preview(p.rows); } catch (e) { setMsg({ tone: "error", t: errorText(e) }); } finally { setWork(false); } })();
  };
  const write = (onlyFailed = false) => {
    if (!lines) return;
    void (async () => {
      setWork(true);
      const next = lines.map((l) => ({ ...l }));
      const pick = next.map((l, i) => [l, i] as const).filter(([l]) => (onlyFailed ? l.result?.action === "error" : ["create", "link"].includes(l.preview.action)));
      if (!onlyFailed) for (const l of next) if (!["create", "link"].includes(l.preview.action)) l.result = l.preview.action === "exists" ? { action: "skipped", reason: l.preview.reason } : l.preview;
      try {
        await runRows(school, pick.map(([l]) => l), false, (k, o) => { next[pick[k]![1]]!.result = o; });
        setLines(next); setDone(true); setAfter(await guardianCounts(school)); onDone();
        setMsg({ tone: "success", t: tr("wp5.GuardianImport.11") });
      } catch (e) { setMsg({ tone: "error", t: errorText(e) }); } finally { setWork(false); }
    })();
  };
  const template = () => run(() => shareXlsx(tr("wp5.GuardianImport.12"), [GUARDIAN_FIELDS.map((f) => f.label)]), tr("wp5.GuardianImport.13"));
  const safe = (s: unknown) => { const t = String(s ?? ""); return /^[=+\-@]/.test(t) ? `'${t}` : t; };
  const report = () => lines && run(() => shareXlsx(tr("wp5.GuardianImport.14"), [
    [tr("wp5.GuardianImport.15"), tr("wp5.GuardianImport.16"), tr("wp5.GuardianImport.17"), tr("wp5.GuardianImport.18"), "C‑Smart", tr("wp5.GuardianImport.19"), tr("wp5.GuardianImport.20"), tr("wp5.GuardianImport.21")],
    ...lines.map((l) => { const o = l.result ?? l.preview; return [`${l.row.sheet} · ${l.row.line}`, safe(l.payload["full_name"]), l.payload["national_id"], l.payload["student_nid"], l.payload["student_csmart"], LABEL[l.preview.action], l.result ? LABEL[l.result.action] : "—", safe(o.reason)]; }),
  ]), tr("wp5.GuardianImport.22"));

  const tally = (k: "preview" | "result") => { const t: Record<string, number> = {}; for (const l of lines ?? []) { const o = k === "preview" ? l.preview : l.result; if (o) t[o.action] = (t[o.action] ?? 0) + 1; } return t; };
  const pv = tally("preview"), rs = tally("result");
  const ready = (pv["create"] ?? 0) + (pv["link"] ?? 0);
  const colOpts = [{ value: "", label: tr("wp5.GuardianImport.23") }, ...Array.from({ length: width }, (_, c) => ({ value: String(c), label: `${colLetter(c)}${heads[c] ? ` — ${heads[c]}` : ""}` }))];
  const lock = busy || work;

  return (
    <SSubPage title={tr("wp5.GuardianImport.45")} onBack={onClose}>
      {node}
      <FormCard title={tr("wp5.GuardianImport.28")} hint={tr("wp5.GuardianImport.29")}>
        <StaffActions>
          <StaffBtn title={tr("wp5.GuardianImport.24")} variant="secondary" disabled={lock} onPress={() => void template()} />
          <StaffBtn title={tr("wp5.GuardianImport.25")} disabled={lock} onPress={() => void onPick()} />
          {lines ? <StaffBtn title={tr("wp5.GuardianImport.26")} variant="ghost" disabled={lock} onPress={() => void report()} /> : null}
        </StaffActions>
        {name ? <Hint>{name}</Hint> : null}
        {work ? <Hint>{tr("wp5.GuardianImport.27")}</Hint> : null}
      </FormCard>
      {map && lines ? (
        <>
          <FormCard title={tr("wp5.GuardianImport.32")}>
            <Toggle label={showMap ? tr("wp5.GuardianImport.30") : tr("wp5.GuardianImport.31")} value={showMap} onChange={setShowMap} />
            {showMap ? GUARDIAN_FIELDS.map((f) => (
              <PickField key={f.key} label={`${f.label}${f.required ? " *" : ""}`} value={map[f.key] === undefined ? "" : String(map[f.key])} options={colOpts} onChange={(v) => { if (!lock && !done) remap(f.key, v); }} />
            )) : null}
          </FormCard>
          <FormCard title={tr("wp5.GuardianImport.35", { length: lines.length })}>
            <AppText style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp5.GuardianImport.33", { v0: pv["create"] ?? 0, v1: pv["link"] ?? 0, v2: pv["exists"] ?? 0, v3: pv["conflict"] ?? 0, v4: pv["error"] ?? 0 })}</AppText>
            {before ? <Hint>{tr("wp5.GuardianImport.34", { guardians: before.guardians, links: before.links })}</Hint> : null}
          </FormCard>
          {done ? (
            <FormCard title={tr("wp5.GuardianImport.20")}>
              <AppText style={{ fontSize: 13, lineHeight: 21 }}>{tr("wp5.GuardianImport.36", { v0: rs["create"] ?? 0, v1: rs["link"] ?? 0, v2: (rs["conflict"] ?? 0) + (rs["error"] ?? 0), v3: rs["skipped"] ?? 0 })}</AppText>
              {after ? <Hint>{tr("wp5.GuardianImport.37", { guardians: after.guardians, links: after.links })}</Hint> : null}
            </FormCard>
          ) : null}
          <StaffActions>
            {!done ? <StaffBtn title={tr("wp5.GuardianImport.38", { ready })} disabled={lock || !ready} onPress={() => write()} /> : null}
            {done && (rs["error"] ?? 0) > 0 ? <StaffBtn title={tr("wp5.GuardianImport.39")} variant="secondary" disabled={lock} onPress={() => write(true)} /> : null}
          </StaffActions>
          <View style={{ gap: 8 }}>
            {lines.slice(0, SHOWN).map((l, i) => {
              const o = l.result ?? l.preview;
              return (
                <StaffRow key={i} icon={Users} tone={TONE[o.action]} title={l.payload["full_name"] || "—"}
                  chips={[{ label: tr("wp5.GuardianImport.40", { v0: LABEL[l.preview.action] }), tone: TONE[l.preview.action] }, ...(l.result ? [{ label: tr("wp5.GuardianImport.41", { v0: LABEL[l.result.action] }), tone: TONE[l.result.action] }] : [])]}
                  lines={[`${l.row.sheet} · ${l.row.line}`, tr("wp5.GuardianImport.42", { v0: ltr(l.payload["national_id"] || "—"), v1: ltr(l.payload["phone"] || "—") }), tr("wp5.GuardianImport.43", { v0: ltr(l.payload["student_nid"] || "—"), v1: ltr(l.payload["student_csmart"] || "—") }), o.reason]} />
              );
            })}
            {lines.length > SHOWN ? <Hint>{tr("wp5.GuardianImport.44", { SHOWN, length: lines.length })}</Hint> : null}
          </View>
        </>
      ) : null}
    </SSubPage>
  );
}
