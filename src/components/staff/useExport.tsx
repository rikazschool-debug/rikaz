import React from "react";
import { useStaffAsk } from "./StaffKit";
import { shareCsv, sharePdfTable, shareXlsx, type Cell } from "../../lib/exportFile";

/** تصدير جدول: يسأل عن الصيغة (Excel / PDF / CSV) بورقة سفلية ثم يشارك الملف. للاستعمال على native-prep فقط. */
export function useExport(): { exportTable: (title: string, head: string[], rows: Cell[][], notes?: string[]) => Promise<void>; node: React.ReactNode } {
  const ask = useStaffAsk();
  const exportTable = async (title: string, head: string[], rows: Cell[][], notes?: string[]) => {
    const fmt = await ask.choose("تصدير", ["Excel (xlsx)", "PDF", "CSV"], title);
    if (!fmt) return;
    const nl = (notes ?? []).filter(Boolean);
    const all: Cell[][] = [head, ...rows, ...(nl.length ? [[] as Cell[], ...nl.map((n) => [n] as Cell[])] : [])];
    try {
      if (fmt.startsWith("Excel")) await shareXlsx(title, all);
      else if (fmt === "PDF") await sharePdfTable(title, all);
      else await shareCsv(title, all);
    } catch (e) { await ask.info("تعذّر التصدير", e instanceof Error ? e.message : "حاول مرة أخرى."); }
  };
  return { exportTable, node: ask.node };
}
