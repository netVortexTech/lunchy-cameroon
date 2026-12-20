// xlsx is large, so it is loaded only when a supervisor imports or exports a file.
const loadXlsx = () => import('xlsx');

export async function downloadXlsx(filename: string, sheetName: string, rows: Record<string, string>[]) {
  const XLSX = await loadXlsx();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Object.keys(rows[0] || { a: '' }).map(() => ({ wch: 32 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename);
}

const HEADER = /^(name|names|employee|employees|employee name|nom|noms|employé|employe|employés|employes|nom de l[’']employé|nom et prénom|noms et prénoms)$/i;

/** Reads names from the first column of an .xlsx/.xls/.csv file (skips an English or French header). */
export async function readNamesFromFile(file: File): Promise<string[]> {
  const XLSX = await loadXlsx();
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 });
  const names = rows
    .map(r => String(r?.[0] ?? '').replace(/\s+/g, ' ').trim())
    .filter(n => n.length >= 2 && n.length <= 100 && !HEADER.test(n));
  return Array.from(new Set(names));
}
