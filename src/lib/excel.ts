import type { StudioData, StudioDataset } from '../types/chart';
import * as XLSX from 'xlsx';

/** Maximum number of rows/cols to read from a spreadsheet (defensive limit). */
const MAX_ROWS = 10_000;
const MAX_COLS = 256;

/** Detect whether a file is a spreadsheet Excel/CSV can understand. */
export function isSpreadsheetFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    name.endsWith('.xlsx') ||
    name.endsWith('.xls') ||
    name.endsWith('.csv') ||
    file.type.includes('spreadsheet') ||
    file.type.includes('csv')
  );
}

/** Parse a cell into a value the studio can store: number | null | {x, y, r?}. */
function parseCell(raw: unknown): number | null | { x: number; y: number; r?: number } {
  if (raw === null || raw === undefined) return null;
  const text = typeof raw === 'string' ? raw.trim() : String(raw).trim();
  if (text === '') return null;
  const num = Number(text);
  if (!Number.isNaN(num)) return num;
  const point = parsePoint(raw);
  if (point) return point;
  return null;
}

/** Try to read a cell as an `{x, y[, r]}` point written as "x,y" or "x,y,r". */
function parsePoint(cell: unknown): { x: number; y: number; r?: number } | null {
  if (cell === null || cell === undefined) return null;
  const text = typeof cell === 'string' ? cell.trim() : String(cell).trim();
  if (!text) return null;
  const parts = text.split(',').map((p) => Number(p.trim()));
  if (parts.some((p) => !Number.isFinite(p))) return null;
  if (parts.length >= 2) {
    const point: { x: number; y: number; r?: number } = { x: parts[0], y: parts[1] };
    if (parts.length >= 3) point.r = parts[2];
    return point;
  }
  return null;
}

/**
 * Import an Excel / CSV file into studio data.
 *
 * Expected layout (first sheet):
 *   Row 0: [Label, Dataset 1, Dataset 2, ...]   (headers; first cell becomes the label column name)
 *   Row 1..: [Jan, 12, 19]                       (first column = category labels / X)
 *
 * Cells may be plain numbers or "x,y" / "x,y,r" point strings for scatter/bubble.
 */
export async function importFromExcel(file: File): Promise<StudioData> {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('No sheets found in the spreadsheet.');
  // Own-property lookup keeps hostile names such as "__proto__" from
  // resolving to Object.prototype, while still reading the real sheet name.
  if (!Object.prototype.hasOwnProperty.call(workbook.Sheets, sheetName)) {
    throw new Error('The first sheet could not be read.');
  }
  const ws = workbook.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false }) as unknown[][];

  if (!raw || raw.length < 2) {
    return { labels: [], datasets: [] };
  }

  // Defensive row limit.
  const body = raw.slice(1, MAX_ROWS + 1);

  const headers = raw[0].map((h) => (h == null ? '' : String(h).trim())).slice(0, MAX_COLS);

  const labels: Array<string | number> = [];
  const datasetsMap = new Map<
    string,
    { label: string; data: Array<number | null | { x: number; y: number; r?: number }> }
  >();

  for (const row of body) {
    if (!row || row.every((cell) => cell == null || String(cell).trim() === '')) continue;

    const labelCell = row[0];
    const label =
      labelCell == null || String(labelCell).trim() === ''
        ? `Row ${labels.length + 1}`
        : String(labelCell).trim();
    labels.push(label);

    for (let col = 1; col < headers.length; col++) {
      const datasetLabel = headers[col] || `Dataset ${col}`;
      let entry = datasetsMap.get(datasetLabel);
      if (!entry) {
        entry = { label: datasetLabel, data: [] };
        datasetsMap.set(datasetLabel, entry);
      }
      // Pad missing trailing columns with null so lengths stay aligned.
      while (entry.data.length < labels.length - 1) entry.data.push(null);
      entry.data.push(parseCell(row[col]));
    }
  }

  // Align every dataset to the label count.
  const datasets: StudioDataset[] = [];
  for (const [label, entry] of datasetsMap) {
    while (entry.data.length < labels.length) entry.data.push(null);
    const data: StudioDataset['data'] = entry.data.map((cell) => {
      if (cell === null || cell === undefined) return null;
      if (typeof cell === 'number') return cell;
      const point = parsePoint(cell);
      if (point) return point;
      return cell;
    });
    datasets.push({ label, data });
  }

  return { labels, datasets };
}

/**
 * Export studio data to an Excel (.xlsx) file and trigger a browser download.
 *
 * Layout:
 *   Row 0: [Label, Dataset 1, Dataset 2, ...]
 *   Row 1..: [Jan, 12, 19]   (point cells are written as "x,y" or "x,y,r")
 *
 * `writeFile` is injectable for testing; defaults to `XLSX.writeFile` in the browser.
 */
export function exportToExcel(
  data: StudioData,
  filename = 'chart-data.xlsx',
  writeFile: (workbook: any, name: string) => void = XLSX.writeFile,
): void {
  const workbook = XLSX.utils.book_new();

  const headers: Array<string | number> = ['Label', ...data.datasets.map((d) => d.label ?? 'Dataset')];
  const rows: Array<Array<string | number>> = [headers];

  for (let i = 0; i < data.labels.length; i++) {
    const row: Array<string | number> = [data.labels[i]];
    for (const dataset of data.datasets) {
      const cell = dataset.data[i];
      if (cell === null || cell === undefined) {
        row.push('');
      } else if (typeof cell === 'object') {
        const { x, y, r } = cell as { x: number; y: number; r?: number };
        row.push(r !== undefined ? `${x},${y},${r}` : `${x},${y}`);
      } else {
        row.push(cell);
      }
    }
    rows.push(row);
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, ws, 'Chart Data');

  if (typeof window !== 'undefined') {
    writeFile(workbook, filename);
  } else {
    throw new Error('Excel export is only supported in the browser.');
  }
}
