import { calculateAlkalinity } from './alkalinity.js';
import { calculateHardness } from './hardness.js';
import { calculateAmmonia } from './ammonia.js';
import {
  DEFAULT_DECIMAL_PRECISION,
  FORMULA_CONSTANTS,
  FORMULA_VERSION,
  getPrecision,
  isValidNumber,
  parseNumericInput,
  roundValue,
} from './calculationUtils.js';

/**
 * Exact 20-column parameter layout matching Basic Report.docx
 */
export const REPORT_PARAMETERS = [
  { key: 'salinity', label: 'Sal', group: null, unit: 'ppt', defaultRange: '5-25', source: 'manual' },
  { key: 'ph', label: 'pH', group: null, unit: '', defaultRange: '7.5-8.5', source: 'manual' },
  { key: 'alkalinityTotal', label: 'Total', group: 'Alkalinity', unit: 'ppm', defaultRange: '100-300', source: 'calculated' },
  { key: 'co3', label: 'CO3', group: 'Alkalinity', unit: 'ppm', defaultRange: '0-30', source: 'calculated' },
  { key: 'hco3', label: 'HCO3', group: 'Alkalinity', unit: 'ppm', defaultRange: '100-300', source: 'calculated' },
  { key: 'hardnessTotal', label: 'Total', group: 'Hardness', unit: 'ppm', defaultRange: '300-3000', source: 'calculated' },
  { key: 'ca', label: 'Ca++', group: 'Hardness', unit: 'ppm', defaultRange: 'Salinity', source: 'calculated' },
  { key: 'mg', label: 'Mg++', group: 'Hardness', unit: 'ppm', defaultRange: 'Salinity', source: 'calculated' },
  { key: 'ammoniaTan', label: 'TAN', group: 'Ammonia', unit: 'ppm', defaultRange: '< 0.5', source: 'manual' },
  { key: 'ammoniaUnion', label: 'Union', group: 'Ammonia', unit: 'ppm', defaultRange: '< 0.2', source: 'calculated' },
  { key: 'no2', label: 'No2', group: null, unit: 'ppm', defaultRange: '< 0.25', source: 'manual' },
  { key: 'do', label: 'Do', group: null, unit: 'ppm', defaultRange: '4<', source: 'manual' },
  { key: 'na', label: 'Na', group: null, unit: 'ppm', defaultRange: 'Salinity', source: 'manual' },
  { key: 'k', label: 'K', group: null, unit: 'ppm', defaultRange: 'Salinity', source: 'manual' },
  { key: 'h2s', label: 'H2S', group: null, unit: 'ppm', defaultRange: '< 0.02', source: 'manual' },
  { key: 'cl', label: 'Cl', group: null, unit: 'ppm', defaultRange: '< 0.02', source: 'manual' },
  { key: 'fe', label: 'Fe', group: null, unit: 'ppm', defaultRange: '< 0.02', source: 'manual' },
];

export const DEFAULT_OPTIMUM_RANGES = {
  salinity: '5-25',
  ph: '7.5-8.5',
  alkalinityTotal: '100-300',
  co3: '0-30',
  hco3: '100-300',
  hardnessTotal: '300-3000',
  ca: 'Salinity',
  mg: 'Salinity',
  ammoniaTan: '< 0.5',
  ammoniaUnion: '< 0.2',
  no2: '< 0.25',
  do: '4<',
  na: 'Salinity',
  k: 'Salinity',
  h2s: '< 0.02',
  cl: '< 0.02',
  fe: '< 0.02',
};

/**
 * Unified calculation entry point used by BOTH Excel upload and manual entry.
 */
export function calculateWaterParameters(rawInputs = {}, options = {}) {
  const constants = options.constants || FORMULA_CONSTANTS;
  const precisionMap = options.decimalPrecision || DEFAULT_DECIMAL_PRECISION;
  const formulaVersion = options.formulaVersion || FORMULA_VERSION;

  const alk = calculateAlkalinity(
    {
      co3Reading: rawInputs.co3Reading,
      hco3Reading: rawInputs.hco3Reading,
    },
    constants.alkalinity
  );

  const hard = calculateHardness(
    {
      totalHardnessReading: rawInputs.totalHardnessReading,
      caHardnessReading: rawInputs.caHardnessReading,
    },
    constants.hardness
  );

  const amm = calculateAmmonia(
    {
      tan: rawInputs.tan,
      ph: rawInputs.ph,
      temperature: rawInputs.temperature,
    },
    constants.ammonia
  );

  const raw = {
    co3: alk.co3,
    hco3: alk.hco3,
    alkalinityTotal: alk.alkalinityTotal,
    hardnessTotal: hard.hardnessTotal,
    caHardness: hard.caHardness,
    ca: hard.ca,
    mgHardness: hard.mgHardness,
    mg: hard.mg,
    pKa: amm.pKa,
    uiaFraction: amm.uiaFraction,
    uiaPercent: amm.uiaPercent,
    ammoniaUnion: amm.ammoniaUnion,
  };

  const rounded = {
    co3: roundValue(raw.co3, getPrecision(precisionMap, 'co3')),
    hco3: roundValue(raw.hco3, getPrecision(precisionMap, 'hco3')),
    alkalinityTotal: roundValue(raw.alkalinityTotal, getPrecision(precisionMap, 'alkalinityTotal')),
    hardnessTotal: roundValue(raw.hardnessTotal, getPrecision(precisionMap, 'hardnessTotal')),
    caHardness: roundValue(raw.caHardness, getPrecision(precisionMap, 'caHardness')),
    ca: roundValue(raw.ca, getPrecision(precisionMap, 'ca')),
    mgHardness: roundValue(raw.mgHardness, getPrecision(precisionMap, 'mgHardness')),
    mg: roundValue(raw.mg, getPrecision(precisionMap, 'mg')),
    uiaFraction: roundValue(raw.uiaFraction, getPrecision(precisionMap, 'uiaFraction')),
    uiaPercent: roundValue(raw.uiaPercent, getPrecision(precisionMap, 'uiaPercent')),
    ammoniaUnion: roundValue(raw.ammoniaUnion, getPrecision(precisionMap, 'ammoniaUnion')),
  };

  return {
    inputs: {
      temperature: parseNumericInput(rawInputs.temperature),
      ph: parseNumericInput(rawInputs.ph),
      co3Reading: parseNumericInput(rawInputs.co3Reading),
      hco3Reading: parseNumericInput(rawInputs.hco3Reading),
      totalHardnessReading: parseNumericInput(rawInputs.totalHardnessReading),
      caHardnessReading: parseNumericInput(rawInputs.caHardnessReading),
      tan: parseNumericInput(rawInputs.tan),
    },
    raw,
    rounded,
    warnings: [...alk.warnings, ...hard.warnings, ...amm.warnings],
    errors: [...alk.errors, ...hard.errors, ...amm.errors],
    formulaVersion,
    calculatedAt: new Date().toISOString(),
  };
}

/**
 * Evaluates a measured numeric value against a configured range string:
 *  - "5-25"     => inclusive min/max
 *  - "< 0.5"    => strictly/at-most below max
 *  - "4<" / ">4" => strictly/at-least above min
 *  - "Salinity" => non-numeric info range
 */
export function evaluateParameterRange(value, rangeStr) {
  const num = parseNumericInput(value);
  if (num === null) return 'missing';
  if (Number.isNaN(num)) return 'invalid';
  if (!rangeStr || typeof rangeStr !== 'string') return 'ok';

  const trimmed = rangeStr.trim();
  if (/salinity/i.test(trimmed)) return 'info';

  // Range "min-max"
  const betweenMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*[-–]\s*(-?\d+(?:\.\d+)?)$/);
  if (betweenMatch) {
    const min = Number(betweenMatch[1]);
    const max = Number(betweenMatch[2]);
    if (num < min) return 'low';
    if (num > max) return 'high';
    return 'ok';
  }

  // Upper bound "< 0.5" or "<= 0.5"
  const ltMatch = trimmed.match(/^<=?\s*(-?\d+(?:\.\d+)?)$/);
  if (ltMatch) {
    const max = Number(ltMatch[1]);
    return num <= max ? 'ok' : 'high';
  }

  // Lower bound "4<" or "> 4" or ">= 4"
  const gtMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*<?$/) && trimmed.endsWith('<')
    ? [trimmed, trimmed.replace('<', '').trim()]
    : trimmed.match(/^>=?\s*(-?\d+(?:\.\d+)?)$/);
  if (gtMatch) {
    const min = Number(gtMatch[1]);
    return num >= min ? 'ok' : 'low';
  }

  return 'info';
}

export function isOutOfRange(status) {
  return status === 'low' || status === 'high';
}

export function normalizeReportNumber(value) {
  if (!isValidNumber(value)) return '';
  return String(value);
}
