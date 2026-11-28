import * as XLSX from "xlsx";

export type ImportRow = Record<string, string>;
export type ImportError = { row: number; message: string };

function normalizeHeader(h: string) {
  return h.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

export async function parseImportFile(file: File | null, csvText: string): Promise<{ rows: ImportRow[]; errors: ImportError[] }> {
  const errors: ImportError[] = [];
  let rows: ImportRow[] = [];
  const name = (file?.name || "").toLowerCase();
  const hasFile = !!(file && file.size);
  const text = csvText || "";

  if (hasFile && (name.endsWith(".xlsx") || name.endsWith(".xls"))) {
    try {
      const buf = Buffer.from(await file!.arrayBuffer());
      const wb = XLSX.read(buf, { type: "buffer" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: "" });
      rows = raw.map((r) => {
        const out: ImportRow = {};
        for (const [k, v] of Object.entries(r)) out[normalizeHeader(String(k))] = String(v ?? "").trim();
        return out;
      });
    } catch (e: any) {
      errors.push({ row: 0, message: `Failed to read Excel file: ${e.message || "invalid file"}` });
    }
  } else {
    const rawText = hasFile ? await file!.text() : text;
    const lines = rawText.replace(/\r\n/g, "\n").split("\n").map((l) => l.trimEnd());
    const nonEmpty = lines.map((l, i) => ({ l, i })).filter(({ l }) => l.trim() !== "");
    if (nonEmpty.length) {
      const headerLine = nonEmpty[0].l;
      const headers = headerLine.split(",").map((h) => normalizeHeader(h));
      const looksHeader = headers.some((h) => /[a-z]/i.test(h));
      const start = looksHeader ? 1 : 0;
      for (let idx = start; idx < nonEmpty.length; idx++) {
        const { l, i } = nonEmpty[idx];
        const cols = l.split(",").map((c) => c.trim());
        const obj: ImportRow = {};
        if (looksHeader) headers.forEach((h, ci) => { obj[h] = cols[ci] ?? ""; });
        else cols.forEach((c, ci) => { obj[`col${ci}`] = c; });
        rows.push(obj);
        if (cols.length === 1 && cols[0] === "") errors.push({ row: i + 1, message: "Empty row" });
      }
    }
  }
  return { rows, errors };
}

export function asString(row: ImportRow, ...keys: string[]) {
  for (const k of keys) { const v = row[normalizeHeader(k)]; if (v != null && String(v).trim() !== "") return String(v).trim(); }
  return "";
}
