import { describe, expect, it, vi } from 'vitest';
import * as XLSX from 'xlsx';
import type { StudioData } from '../../src/types/chart';
import { importFromExcel, exportToExcel } from '../../src/lib/excel';

async function workbookToFile(sheetName: string, rows: unknown[][]): Promise<File> {
  const workbook = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, ws, sheetName);
  const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' } as any);
  return new File([buffer], 'data.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

describe('importFromExcel', () => {
  it('reads labels and numeric datasets from the first sheet', async () => {
    const file = await workbookToFile('Sheet1', [
      ['Label', 'Revenue', 'Growth'],
      ['Jan', 12, 28],
      ['Feb', 19, 35],
      ['Mar', 3, 22],
    ]);
    const data = await importFromExcel(file);
    expect(data.labels).toEqual(['Jan', 'Feb', 'Mar']);
    expect(data.datasets).toHaveLength(2);
    expect(data.datasets[0].label).toBe('Revenue');
    expect(data.datasets[0].data).toEqual([12, 19, 3]);
    expect(data.datasets[1].label).toBe('Growth');
    expect(data.datasets[1].data).toEqual([28, 35, 22]);
  });

  it('reads sheets whose names contain spaces and punctuation', async () => {
    const file = await workbookToFile('Sales & Marketing.Q1', [
      ['Label', 'Series'],
      ['A', 1],
      ['B', 2],
    ]);
    const data = await importFromExcel(file);
    expect(data.labels).toEqual(['A', 'B']);
    expect(data.datasets[0].data).toEqual([1, 2]);
  });

  it('parses "x,y" cells as scatter points', async () => {
    const file = await workbookToFile('Sheet1', [
      ['Label', 'Series'],
      ['A', '1,10'],
      ['B', '2,20'],
    ]);
    const data = await importFromExcel(file);
    expect(data.datasets[0].data).toEqual([
      { x: 1, y: 10 },
      { x: 2, y: 20 },
    ]);
  });

  it('parses "x,y,r" cells as bubble points', async () => {
    const file = await workbookToFile('Sheet1', [
      ['Label', 'Series'],
      ['A', '1,10,5'],
    ]);
    const data = await importFromExcel(file);
    expect((data.datasets[0].data[0] as any).r).toBe(5);
  });

  it('treats blank/missing cells as null gaps', async () => {
    const file = await workbookToFile('Sheet1', [
      ['Label', 'Series'],
      ['A', 1],
      ['B', ''],
      ['C', 3],
    ]);
    const data = await importFromExcel(file);
    expect(data.datasets[0].data).toEqual([1, null, 3]);
  });

  it('returns empty data for a sheet without a body', async () => {
    const file = await workbookToFile('Sheet1', [['Label', 'Series']]);
    const data = await importFromExcel(file);
    expect(data.labels).toEqual([]);
    expect(data.datasets).toEqual([]);
  });
});

describe('exportToExcel', () => {
  it('writes labels and datasets to a sheet named "Chart Data"', () => {
    const writeFile = vi.fn();
    const data: StudioData = {
      labels: ['Jan', 'Feb'],
      datasets: [
        { label: 'Revenue', data: [12, 19] },
        { label: 'Growth', data: [28, 35] },
      ],
    };
    exportToExcel(data, 'chart-data.xlsx', writeFile);
    expect(writeFile).toHaveBeenCalledTimes(1);
    const [workbook, filename] = writeFile.mock.calls[0];
    expect(filename).toBe('chart-data.xlsx');
    expect(workbook.SheetNames[0]).toBe('Chart Data');
    const ws = workbook.Sheets[workbook.SheetNames[0]];
    // Header row: Label, Revenue, Growth
    expect(ws['A1'].v).toBe('Label');
    expect(ws['B1'].v).toBe('Revenue');
    expect(ws['C1'].v).toBe('Growth');
    // First data row: Jan, 12, 28
    expect(ws['A2'].v).toBe('Jan');
    expect(ws['B2'].v).toBe(12);
    expect(ws['C2'].v).toBe(28);
  });

  it('serializes point cells as "x,y" strings', () => {
    const writeFile = vi.fn();
    const data: StudioData = {
      labels: ['A', 'B'],
      datasets: [{ label: 'Series', data: [{ x: 1, y: 10 }, { x: 2, y: 20 }] }],
    };
    exportToExcel(data, 'chart-data.xlsx', writeFile);
    const [workbook] = writeFile.mock.calls[0];
    const ws = workbook.Sheets[workbook.SheetNames[0]];
    expect(ws['B2'].v).toBe('1,10');
    expect(ws['B3'].v).toBe('2,20');
  });

  it('serializes bubble cells as "x,y,r" strings', () => {
    const writeFile = vi.fn();
    const data: StudioData = {
      labels: ['A'],
      datasets: [{ label: 'Series', data: [{ x: 1, y: 10, r: 5 }] }],
    };
    exportToExcel(data, 'chart-data.xlsx', writeFile);
    const [workbook] = writeFile.mock.calls[0];
    const ws = workbook.Sheets[workbook.SheetNames[0]];
    expect(ws['B2'].v).toBe('1,10,5');
  });
});
