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

type Line = { row: RawRow; payload: Record<string, string>; preview: GOutcome; result?: GOutcome };
type Cnt = { guardians: number; links: number };
const LABEL: Record<GOutcome["action"], string> = { create: "إنشاء", link: "ربط بقائم", exists: "مربوط مسبقًا", conflict: "تعارض", error: "خطأ", skipped: "متخطى" };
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
    const next: Line[] = rows.map((row, i) => ({ row, payload: checks[i]!.payload, preview: checks[i]!.errors.length ? { action: "error", reason: checks[i]!.errors.join("، ") } : { action: "skipped", reason: "…" } }));
    const todo = next.map((l, i) => [l, i] as const).filter(([l]) => l.preview.action !== "error");
    await runRows(school, todo.map(([l]) => l), true, (k, o) => { next[todo[k]![1]]!.preview = o; });
    setLines([...next]); setBefore(await guardianCounts(school)); setDone(false); setAfter(null);
  };
  const load = async (w: { name: string; sheets: Sheet[] }, override?: Record<string, number>) => {
    const p = parseGuardianSheets(w.sheets, override);
    if (p.problems.length) throw new Error(p.problems.join("؛ "));
    if (!p.rows.length) throw new Error("لم يُعثر على صفوف بيانات تحت العناوين");
    if (p.rows.length > 2000) throw new Error("الحد الأقصى 2000 صف في الدفعة");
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
        setMsg({ tone: "success", t: "اكتمل الاستيراد — راجع التقرير" });
      } catch (e) { setMsg({ tone: "error", t: errorText(e) }); } finally { setWork(false); }
    })();
  };
  const template = () => run(() => shareXlsx("قالب-أولياء-الأمور-والعلاقات", [GUARDIAN_FIELDS.map((f) => f.label)]), "جهّزنا القالب للمشاركة");
  const safe = (s: unknown) => { const t = String(s ?? ""); return /^[=+\-@]/.test(t) ? `'${t}` : t; };
  const report = () => lines && run(() => shareXlsx("نتائج-أولياء-الأمور", [
    ["الورقة · السطر", "ولي الأمر", "هوية ولي الأمر", "هوية الابن", "C‑Smart", "المعاينة", "النتيجة", "السبب"],
    ...lines.map((l) => { const o = l.result ?? l.preview; return [`${l.row.sheet} · ${l.row.line}`, safe(l.payload["full_name"]), l.payload["national_id"], l.payload["student_nid"], l.payload["student_csmart"], LABEL[l.preview.action], l.result ? LABEL[l.result.action] : "—", safe(o.reason)]; }),
  ]), "جهّزنا التقرير للمشاركة");

  const tally = (k: "preview" | "result") => { const t: Record<string, number> = {}; for (const l of lines ?? []) { const o = k === "preview" ? l.preview : l.result; if (o) t[o.action] = (t[o.action] ?? 0) + 1; } return t; };
  const pv = tally("preview"), rs = tally("result");
  const ready = (pv["create"] ?? 0) + (pv["link"] ?? 0);
  const colOpts = [{ value: "", label: "— بدون —" }, ...Array.from({ length: width }, (_, c) => ({ value: String(c), label: `${colLetter(c)}${heads[c] ? ` — ${heads[c]}` : ""}` }))];
  const lock = busy || work;

  return (
    <SSubPage title="استيراد أولياء الأمور وعلاقات الأبناء" onBack={onClose}>
      {node}
      <FormCard title="الملف" hint="صف لكل علاقة: كرّر بيانات ولي الأمر في أكثر من صف لربطه بعدة أبناء، ويُعاد استخدام سجله برقم هويته. الابن يُحدَّد بهويته أو رقمه في C‑Smart ويجب أن يكون مستوردًا مسبقًا. كل علاقة جديدة تبقى «بانتظار التوثيق» حتى يعتمدها مدير الطلاب، ولا يرى ولي الأمر بيانات الابن قبل ذلك.">
        <StaffActions>
          <StaffBtn title="تنزيل القالب الفارغ" variant="secondary" disabled={lock} onPress={() => void template()} />
          <StaffBtn title="اختيار ملف .xlsx" disabled={lock} onPress={() => void onPick()} />
          {lines ? <StaffBtn title="تنزيل تقرير النتائج" variant="ghost" disabled={lock} onPress={() => void report()} /> : null}
        </StaffActions>
        {name ? <Hint>{name}</Hint> : null}
        {work ? <Hint>جارٍ المعالجة…</Hint> : null}
      </FormCard>
      {map && lines ? (
        <>
          <FormCard title="ربط الأعمدة — عدّل إن لزم">
            <Toggle label={showMap ? "إخفاء ربط الأعمدة" : "إظهار ربط الأعمدة"} value={showMap} onChange={setShowMap} />
            {showMap ? GUARDIAN_FIELDS.map((f) => (
              <PickField key={f.key} label={`${f.label}${f.required ? " *" : ""}`} value={map[f.key] === undefined ? "" : String(map[f.key])} options={colOpts} onChange={(v) => { if (!lock && !done) remap(f.key, v); }} />
            )) : null}
          </FormCard>
          <FormCard title={`المعاينة (${lines.length} صف)`}>
            <AppText style={{ fontSize: 13, lineHeight: 21 }}>{`إنشاء: ${pv["create"] ?? 0} · ربط بقائم: ${pv["link"] ?? 0} · مربوط مسبقًا: ${pv["exists"] ?? 0} · تعارض: ${pv["conflict"] ?? 0} · خطأ: ${pv["error"] ?? 0}`}</AppText>
            {before ? <Hint>{`قبل: ${before.guardians} ولي أمر · ${before.links} علاقة`}</Hint> : null}
          </FormCard>
          {done ? (
            <FormCard title="النتيجة">
              <AppText style={{ fontSize: 13, lineHeight: 21 }}>{`منشأ: ${rs["create"] ?? 0} · مربوط: ${rs["link"] ?? 0} · مرفوض: ${(rs["conflict"] ?? 0) + (rs["error"] ?? 0)} · متخطى: ${rs["skipped"] ?? 0}`}</AppText>
              {after ? <Hint>{`بعد: ${after.guardians} ولي أمر · ${after.links} علاقة`}</Hint> : null}
            </FormCard>
          ) : null}
          <StaffActions>
            {!done ? <StaffBtn title={`استيراد ${ready} صف صالح`} disabled={lock || !ready} onPress={() => write()} /> : null}
            {done && (rs["error"] ?? 0) > 0 ? <StaffBtn title="إعادة محاولة الصفوف المتعثرة" variant="secondary" disabled={lock} onPress={() => write(true)} /> : null}
          </StaffActions>
          <View style={{ gap: 8 }}>
            {lines.slice(0, SHOWN).map((l, i) => {
              const o = l.result ?? l.preview;
              return (
                <StaffRow key={i} icon={Users} tone={TONE[o.action]} title={l.payload["full_name"] || "—"}
                  chips={[{ label: `المعاينة: ${LABEL[l.preview.action]}`, tone: TONE[l.preview.action] }, ...(l.result ? [{ label: `النتيجة: ${LABEL[l.result.action]}`, tone: TONE[l.result.action] }] : [])]}
                  lines={[`${l.row.sheet} · ${l.row.line}`, `الهوية: ${ltr(l.payload["national_id"] || "—")} · الجوال: ${ltr(l.payload["phone"] || "—")}`, `الابن (هوية / C‑Smart): ${ltr(l.payload["student_nid"] || "—")} / ${ltr(l.payload["student_csmart"] || "—")}`, o.reason]} />
              );
            })}
            {lines.length > SHOWN ? <Hint>{`يعرض أول ${SHOWN} صف من ${lines.length}؛ التقرير يحوي كل الصفوف.`}</Hint> : null}
          </View>
        </>
      ) : null}
    </SSubPage>
  );
}
