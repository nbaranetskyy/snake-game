import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const RESULTS_JSON = path.join(ROOT, 'test-results', 'results.json');
const OUTPUT_DIR = path.join(ROOT, 'test-results');

// Build filename from current date/time: 2026-04-07_14-35-22.xlsx
function buildFilename() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
  return `${date}_${time}.xlsx`;
}

// Parse Playwright JSON output
function parseResults() {
  const raw = JSON.parse(fs.readFileSync(RESULTS_JSON, 'utf8'));
  const rows = [];

  for (const suite of raw.suites) {
    for (const spec of suite.specs) {
      const result = spec.tests[0]?.results[0];
      const status = result?.status === 'passed' ? 'PASSED' : 'FAILED';
      const duration = result?.duration ? `${(result.duration / 1000).toFixed(2)}s` : '-';
      const error = result?.error?.message?.split('\n')[0] ?? '';

      // Extract TC ID from title e.g. "TC-001 Idle screen..."
      const tcMatch = spec.title.match(/^(TC-\d+)/);
      const tcId = tcMatch ? tcMatch[1] : '-';

      rows.push({
        tcId,
        title: spec.title,
        file: suite.title,
        status,
        duration,
        error: status === 'FAILED' ? error : '',
      });
    }
  }

  return rows;
}

async function generateExcel(rows) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Snake Game QA';
  workbook.created = new Date();

  // ── Sheet 1: Test Results ──────────────────────────────────────────────────
  const sheet = workbook.addWorksheet('Test Results');

  // Run info header
  sheet.mergeCells('A1:F1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = `Snake Game — Test Run: ${new Date().toLocaleString()}`;
  titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 28;

  // Column headers
  const headers = ['TC ID', 'Test Title', 'File', 'Status', 'Duration', 'Error Message'];
  const headerRow = sheet.addRow(headers);
  headerRow.height = 20;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };
  });

  // Column widths
  sheet.getColumn(1).width = 10;
  sheet.getColumn(2).width = 48;
  sheet.getColumn(3).width = 32;
  sheet.getColumn(4).width = 12;
  sheet.getColumn(5).width = 12;
  sheet.getColumn(6).width = 50;

  // Data rows
  for (const row of rows) {
    const dataRow = sheet.addRow([
      row.tcId,
      row.title,
      row.file,
      row.status,
      row.duration,
      row.error,
    ]);

    const isPassed = row.status === 'PASSED';
    const statusCell = dataRow.getCell(4);

    // Color status cell
    statusCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: isPassed ? 'FF16A34A' : 'FFDC2626' },
    };
    statusCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    statusCell.alignment = { horizontal: 'center' };

    // Zebra striping on non-status columns
    const rowBg = dataRow.number % 2 === 0 ? 'FFF8FAFC' : 'FFFFFFFF';
    [1, 2, 3, 5, 6].forEach((col) => {
      dataRow.getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
    });

    // Red text for error message
    if (!isPassed) {
      dataRow.getCell(6).font = { color: { argb: 'FFDC2626' }, italic: true };
    }

    dataRow.height = 18;
  }

  // Summary row at bottom
  const passed = rows.filter((r) => r.status === 'PASSED').length;
  const failed = rows.filter((r) => r.status === 'FAILED').length;
  const total = rows.length;

  sheet.addRow([]);
  const summaryRow = sheet.addRow(['', 'TOTAL', '', `${passed}/${total} PASSED`, '', `${failed} FAILED`]);
  summaryRow.eachCell((cell, col) => {
    if ([2, 4, 6].includes(col)) {
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    }
  });

  // ── Sheet 2: Summary Chart ─────────────────────────────────────────────────
  const chartSheet = workbook.addWorksheet('Summary');

  // Title
  chartSheet.mergeCells('A1:D1');
  const chartTitle = chartSheet.getCell('A1');
  chartTitle.value = 'Test Results Summary';
  chartTitle.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  chartTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  chartTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  chartSheet.getRow(1).height = 28;

  // Data table for chart
  const labelRow = chartSheet.addRow(['', 'Result', 'Count', 'Percentage']);
  labelRow.eachCell((cell, col) => {
    if (col > 1) {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
      cell.alignment = { horizontal: 'center' };
    }
  });

  const passRow = chartSheet.addRow(['', 'PASSED', passed, `${((passed / total) * 100).toFixed(1)}%`]);
  passRow.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } };
  passRow.getCell(2).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  passRow.getCell(3).alignment = { horizontal: 'center' };
  passRow.getCell(4).alignment = { horizontal: 'center' };

  const failRow = chartSheet.addRow(['', 'FAILED', failed, `${((failed / total) * 100).toFixed(1)}%`]);
  failRow.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDC2626' } };
  failRow.getCell(2).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  failRow.getCell(3).alignment = { horizontal: 'center' };
  failRow.getCell(4).alignment = { horizontal: 'center' };

  const totalRow = chartSheet.addRow(['', 'TOTAL', total, '100%']);
  totalRow.eachCell((cell, col) => {
    if (col > 1) {
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.alignment = { horizontal: 'center' };
    }
  });

  chartSheet.getColumn(2).width = 14;
  chartSheet.getColumn(3).width = 10;
  chartSheet.getColumn(4).width = 14;

  // Visual bar chart using cell shading
  chartSheet.addRow([]);
  const barHeader = chartSheet.addRow(['', 'Visual Summary', '', '']);
  barHeader.getCell(2).font = { bold: true, size: 12 };

  // Passed bar
  const passBarRow = chartSheet.addRow(['', 'PASSED', '', '']);
  const passBarCount = Math.round((passed / total) * 20);
  passBarRow.getCell(2).font = { bold: true, color: { argb: 'FF16A34A' } };
  passBarRow.getCell(3).value = '█'.repeat(passBarCount) + `  ${passed} (${((passed/total)*100).toFixed(1)}%)`;
  passBarRow.getCell(3).font = { color: { argb: 'FF16A34A' }, name: 'Courier New' };

  // Failed bar
  const failBarRow = chartSheet.addRow(['', 'FAILED', '', '']);
  const failBarCount = Math.round((failed / total) * 20);
  failBarRow.getCell(2).font = { bold: true, color: { argb: 'FFDC2626' } };
  failBarRow.getCell(3).value = failBarCount > 0
    ? '█'.repeat(failBarCount) + `  ${failed} (${((failed/total)*100).toFixed(1)}%)`
    : `0 (0.0%)`;
  failBarRow.getCell(3).font = { color: { argb: 'FFDC2626' }, name: 'Courier New' };

  chartSheet.getColumn(3).width = 40;

  // Breakdown by file
  chartSheet.addRow([]);
  const fileHeader = chartSheet.addRow(['', 'Breakdown by Test File', '', '', '']);
  fileHeader.getCell(2).font = { bold: true, size: 12 };
  chartSheet.addRow(['', 'File', 'Passed', 'Failed', 'Total']);
  chartSheet.getRow(chartSheet.lastRow.number).eachCell((cell, col) => {
    if (col > 1) {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
      cell.alignment = { horizontal: 'center' };
    }
  });

  const byFile = {};
  for (const row of rows) {
    if (!byFile[row.file]) byFile[row.file] = { passed: 0, failed: 0 };
    row.status === 'PASSED' ? byFile[row.file].passed++ : byFile[row.file].failed++;
  }
  for (const [file, counts] of Object.entries(byFile)) {
    const fileRow = chartSheet.addRow(['', file, counts.passed, counts.failed, counts.passed + counts.failed]);
    fileRow.getCell(3).font = { color: { argb: 'FF16A34A' }, bold: true };
    fileRow.getCell(4).font = { color: counts.failed > 0 ? { argb: 'FFDC2626' } : { argb: 'FF64748B' }, bold: true };
    [2, 3, 4, 5].forEach(col => fileRow.getCell(col).alignment = { horizontal: 'center' });
  }
  chartSheet.getColumn(2).width = 38;
  chartSheet.getColumn(3).width = 10;
  chartSheet.getColumn(4).width = 10;
  chartSheet.getColumn(5).width = 10;

  // Save
  const filename = buildFilename();
  const filepath = path.join(OUTPUT_DIR, filename);
  await workbook.xlsx.writeFile(filepath);

  console.log(`\n✅ Excel report saved: test-results/${filename}`);
  console.log(`   Passed: ${passed}/${total}  |  Failed: ${failed}/${total}\n`);
}

const rows = parseResults();
await generateExcel(rows);
