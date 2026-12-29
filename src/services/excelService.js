import * as XLSX from 'xlsx';
import { calculateWaterParameters } from '../calculations/waterParameters.js';
import { parseNumericInput } from '../calculations/calculationUtils.js';

export const MAX_EXCEL_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export const DEFAULT_EXCEL_MAPPING = {
  tankNumber: 'B',
  temperature: 'C',
  ph: 'D',
  co3Reading: 'E',
  hco3Reading: 'G',
  totalHardnessReading: 'J',
  caHardnessReading: 'L',
  tan: 'Q',
  no2: 'T',
  do: 'U',
  salinity: '',
};

export const MAPPABLE_FIELDS = [
  { key: 'tankNumber', label: 'Tank No / S.No' },
  { key: 'salinity', label: 'Salinity (ppt)' },
  { key: 'temperature', label: 'Temperature (°C)' },
  { key: 'ph', label: 'pH' },
  { key: 'co3Reading', label: 'CO3 Burette (TV)' },
  { key: 'hco3Reading', label: 'HCO3 Burette (TV)' },
  { key: 'totalHardnessReading', label: 'Total Hardness (TV)' },
  { key: 'caHardnessReading', label: 'Ca Hardness (TV)' },
  { key: 'tan', label: 'TAN (ppm)' },
  { key: 'no2', label: 'NO2 (ppm)' },
  { key: 'do', label: 'DO (ppm)' },
];

export function validateExcelFile(file) {
  if (!file) throw new Error('Please select an Excel file.');
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!['xlsx', 'xls'].includes(ext)) {
    throw new Error('Only .xlsx and .xls Excel workbooks are supported.');
  }
  if (file.size > MAX_EXCEL_FILE_BYTES) {
    throw new Error('File exceeds the 15 MB limit.');
  }
  return true;
}

export async function parseExcelWorkbook(file) {
  validateExcelFile(file);
  const buffer = await file.arrayBuffer();
  let workbook;
  try {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  } catch {
    throw new Error('Could not read workbook. The file may be corrupted or unsupported.');
  }
  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('Workbook contains no worksheets.');
  }
  return workbook;
}

export function colLetterToIndex(letter) {
  if (!letter) return -1;
  const clean = String(letter).trim().toUpperCase();
  if (!/^[A-Z]+$/.test(clean)) return -1;
  let index = 0;
  for (let i = 0; i < clean.length; i++) {
    index = index * 26 + (clean.charCodeAt(i) - 64);
  }
  return index - 1;
}

export function indexToColLetter(idx) {
  let num = idx + 1;
  let letter = '';
  while (num > 0) {
    const rem = (num - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    num = Math.floor((num - 1) / 26);
  }
  return letter;
}

export function extractSheetRows(workbook, sheetName, maxCols = 26) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return { columns: [], rows: [], totalCols: 0 };

  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });
  const totalCols = Math.min(
    maxCols,
    matrix.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0)
  );

  const columns = Array.from({ length: totalCols }, (_, i) => {
    const letter = indexToColLetter(i);
    const h1 = String(matrix[0]?.[i] ?? '').trim();
    const h2 = String(matrix[1]?.[i] ?? '').trim();
    const label = [h1, h2].filter(Boolean).join(' — ') || `Column ${letter}`;
    return { index: i, letter, label };
  });

  const rows = matrix.map((arr, rowIdx) => ({
    rowNumber: rowIdx + 1,
    cells: Array.isArray(arr) ? arr : [],
  }));

  return { columns, rows, totalCols };
}

export function isCalculSheet(sheetName) {
  return String(sheetName || '').trim().toLowerCase() === 'calcul.';
}

/**
 * Extracts the single sample directly from the Royals Aqua Lab `Calcul.` sheet layout.
 */
export function extractFromCalculSheet(workbook, sheetName = 'Calcul.') {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  const getCellVal = (ref) => (sheet[ref] ? sheet[ref].v : '');

  const rawInputs = {
    co3Reading: getCellVal('F2'),
    hco3Reading: getCellVal('I2'),
    totalHardnessReading: getCellVal('F10'),
    caHardnessReading: getCellVal('I10'),
    tan: getCellVal('C18'),
    ph: getCellVal('F18'),
    temperature: getCellVal('F19'),
  };

  return [
    {
      rowNumber: 1,
      tankNumber: '1',
      rawInputs,
      manualExtras: { salinity: '', no2: '', do: '' },
      calculation: calculateWaterParameters(rawInputs),
    },
  ];
}

export function computeMappedRows(rows, mapping, startRow = 3) {
  const results = [];

  for (const row of rows) {
    if (row.rowNumber < startRow) continue;

    const get = (fieldKey) => {
      const col = mapping[fieldKey];
      const idx = colLetterToIndex(col);
      if (idx < 0) return '';
      return row.cells[idx] ?? '';
    };

    const rawInputs = {
      co3Reading: get('co3Reading'),
      hco3Reading: get('hco3Reading'),
      totalHardnessReading: get('totalHardnessReading'),
      caHardnessReading: get('caHardnessReading'),
      tan: get('tan'),
      ph: get('ph'),
      temperature: get('temperature'),
    };

    const hasAnyReading = Object.values(rawInputs).some((v) => {
      const parsed = parseNumericInput(v);
      return parsed !== null && !Number.isNaN(parsed);
    });

    if (!hasAnyReading) continue;

    results.push({
      rowNumber: row.rowNumber,
      tankNumber: String(get('tankNumber') || results.length + 1),
      rawInputs,
      manualExtras: {
        salinity: get('salinity') !== '' ? String(get('salinity')) : '',
        no2: get('no2') !== '' ? String(get('no2')) : '',
        do: get('do') !== '' ? String(get('do')) : '',
      },
      calculation: calculateWaterParameters(rawInputs),
    });
  }

  return results;
}
