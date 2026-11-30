import React from "react";
import { t as tg } from "../../i18n";
import { useStaffAsk } from "./StaffKit";
export type ExportFmt = "xlsx" | "pdf" | "csv";
export type ExportOpts = { formats?: ExportFmt[]; onFormat?: (f: ExportFmt) => Promise<void> };
import { shareCsv, sharePdfTable, shareXlsx, type Cell } from "../../lib/exportFile";

/** تصدير جدول: يسأل عن الصيغة (Excel / PDF / CSV) بورقة سفلية ثم يشارك الملف. للاستعمال على native-prep فقط. */
export function useExport(): { exportTable: (title: string, head: string[], rows: Cell[][], notes?: string[], opts?: ExportOpts) => Promise<void>; node: React.ReactNode } {
  const ask = useStaffAsk();
  const exportTable = async (title: string, head: string[], rows: Cell[][], notes?: string[], opts?: ExportOpts) => {
    const allowed = opts?.formats ?? ["xlsx", "pdf", "csv"];
    const labels: Record<ExportFmt, string> = { xlsx: "Excel (xlsx)", pdf: "PDF", csv: "CSV" };
    const fmt = await ask.choose(tg("staff.export"), allowed.map((f) => labels[f]), title);
    if (!fmt) return;
    const key: ExportFmt = fmt.startsWith("Excel") ? "xlsx" : fmt === "PDF" ? "pdf" : "csv";
    if (opts?.onFormat) { try { await opts.onFormat(key); } catch (e) { await ask.info(tg("staff.exportFailed"), e instanceof Error ? e.message : tg("staff.tryAgain")); return; } }
    const nl = (notes ?? []).filter(Boolean);
    const all: Cell[][] = [head, ...rows, ...(nl.length ? [[] as Cell[], ...nl.map((n) => [n] as Cell[])] : [])];
    try {
      if (fmt.startsWith("Excel")) await shareXlsx(title, all);
      else if (fmt === "PDF") await sharePdfTable(title, all);
      else await shareCsv(title, all);
    } catch (e) { await ask.info(tg("staff.exportFailed"), e instanceof Error ? e.message : tg("staff.tryAgain")); }
  };
  return { exportTable, node: ask.node };
}
