import * as XLSX from 'xlsx';

const sanitize = (value, fallback) => (String(value || fallback)
  .normalize('NFKD')
  .replace(/[^A-Za-z0-9]+/g, '_')
  .replace(/^_|_$/g, '') || fallback);

export function exportPlayersToExcel({ headers, rows, tournamentName, scope }) {
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const linkColumns = ['View Photo', 'Download Photo']
    .map((header) => headers.indexOf(header))
    .filter((index) => index >= 0);

  rows.forEach((row, rowIndex) => {
    linkColumns.forEach((columnIndex) => {
      const url = row[columnIndex];
      if (!url || url === '-') return;
      const address = XLSX.utils.encode_cell({ r: rowIndex + 1, c: columnIndex });
      worksheet[address] = { t: 's', v: url, l: { Target: url, Tooltip: url } };
    });
  });

  worksheet['!cols'] = headers.map((header, columnIndex) => ({
    wch: Math.min(42, Math.max(10, String(header).length + 2, ...rows.map((row) => String(row[columnIndex] ?? '').length + 2)))
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Players');
  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${sanitize(tournamentName, 'Tournament')}_Players_${scope === 'filtered' ? 'Filtered' : 'All'}_${date}.xlsx`);
}
