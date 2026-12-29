export const FORMULA_VERSION = 'v1.0';

export const FORMULA_CONSTANTS = Object.freeze({
  alkalinity: {
    constant: 1000,
    sampleVolume: 25,
  },
  hardness: {
    edtaMolarity: 0.01,
    caco3Factor: 100.1,
    scaleFactor: 1000,
    sampleVolume: 10,
    caDivisor: 2.496,
    mgDivisor: 4.119,
  },
  ammonia: {
    emersonA: 0.0901821,
    emersonB: 2729.92,
    kelvinOffset: 273.15,
  },
});

export const DEFAULT_DECIMAL_PRECISION = Object.freeze({
  co3: 0,
  hco3: 0,
  alkalinityTotal: 0,
  hardnessTotal: 0,
  caHardness: 0,
  ca: 0,
  mgHardness: 0,
  mg: 0,
  uiaFraction: 4,
  uiaPercent: 2,
  ammoniaUnion: 2,
  ammoniaTan: 2,
  ph: 2,
  salinity: 1,
  no2: 2,
  do: 1,
  na: 0,
  k: 0,
  h2s: 3,
  cl: 3,
  fe: 3,
});

/**
 * Parses a numeric input while preserving explicit 0 as valid.
 * Empty string, null, undefined => null (missing).
 * Invalid non-numeric text => NaN.
 */
export function parseNumericInput(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN;
  }
  return Number.NaN;
}

export function isValidNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function roundValue(value, decimals = 2) {
  if (!isValidNumber(value)) return null;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatNumericValue(value, decimals = 0) {
  if (!isValidNumber(value)) return '';
  return Number(value).toFixed(decimals);
}

export function getPrecision(precisionMap, key) {
  if (precisionMap && typeof precisionMap[key] === 'number') {
    return precisionMap[key];
  }
  return DEFAULT_DECIMAL_PRECISION[key] ?? 2;
}
