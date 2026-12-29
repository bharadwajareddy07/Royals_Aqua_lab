import { FORMULA_CONSTANTS, isValidNumber, parseNumericInput } from './calculationUtils.js';

/**
 * Total Hardness (ppm as CaCO3) = (J × 0.01 × 100.1 × 1000) / 10
 * Source: Calculations.xlsx → Calcul.!C9 & multi-row col K
 */
export function calculateTotalHardness(buretteReading, constants = FORMULA_CONSTANTS.hardness) {
  const tv = parseNumericInput(buretteReading);
  if (tv === null) return null;
  if (Number.isNaN(tv)) return Number.NaN;
  if (constants.sampleVolume === 0) return Number.NaN;
  return (tv * constants.edtaMolarity * constants.caco3Factor * constants.scaleFactor) / constants.sampleVolume;
}

/**
 * Calcium Hardness (ppm as CaCO3) = (L × 0.01 × 100.1 × 1000) / 10
 * Source: Calculations.xlsx → Calcul.!C10 & multi-row col M
 */
export function calculateCalciumHardness(buretteReading, constants = FORMULA_CONSTANTS.hardness) {
  const tv = parseNumericInput(buretteReading);
  if (tv === null) return null;
  if (Number.isNaN(tv)) return Number.NaN;
  if (constants.sampleVolume === 0) return Number.NaN;
  return (tv * constants.edtaMolarity * constants.caco3Factor * constants.scaleFactor) / constants.sampleVolume;
}

/**
 * Calcium Ca++ (ppm) = Ca Hardness / 2.496
 * Source: Calculations.xlsx → Calcul.!C12 & multi-row col N
 */
export function calculateCalcium(caHardness, constants = FORMULA_CONSTANTS.hardness) {
  if (!isValidNumber(caHardness)) return null;
  if (constants.caDivisor === 0) return Number.NaN;
  return caHardness / constants.caDivisor;
}

/**
 * Magnesium Hardness (ppm as CaCO3) = Total Hardness − Ca Hardness
 * Source: Calculations.xlsx → Calcul.!C11 & multi-row col O
 */
export function calculateMagnesiumHardness(totalHardness, caHardness) {
  if (!isValidNumber(totalHardness) || !isValidNumber(caHardness)) return null;
  return totalHardness - caHardness;
}

/**
 * Magnesium Mg++ (ppm) = Mg Hardness / 4.119
 * Source: Calculations.xlsx → Calcul.!C13 & multi-row col P
 */
export function calculateMagnesium(mgHardness, constants = FORMULA_CONSTANTS.hardness) {
  if (!isValidNumber(mgHardness)) return null;
  if (constants.mgDivisor === 0) return Number.NaN;
  return mgHardness / constants.mgDivisor;
}

export function calculateHardness(
  { totalHardnessReading, caHardnessReading } = {},
  constants = FORMULA_CONSTANTS.hardness
) {
  const warnings = [];
  const errors = [];

  const parsedTH = parseNumericInput(totalHardnessReading);
  const parsedCaH = parseNumericInput(caHardnessReading);

  if (Number.isNaN(parsedTH)) errors.push('Total Hardness burette reading must be a valid number.');
  if (Number.isNaN(parsedCaH)) errors.push('Calcium Hardness burette reading must be a valid number.');
  if (isValidNumber(parsedTH) && parsedTH < 0) errors.push('Total Hardness burette reading cannot be negative.');
  if (isValidNumber(parsedCaH) && parsedCaH < 0) errors.push('Calcium Hardness burette reading cannot be negative.');

  const hardnessTotal =
    isValidNumber(parsedTH) && parsedTH >= 0 ? calculateTotalHardness(parsedTH, constants) : null;
  const caHardness =
    isValidNumber(parsedCaH) && parsedCaH >= 0 ? calculateCalciumHardness(parsedCaH, constants) : null;

  const ca = caHardness !== null ? calculateCalcium(caHardness, constants) : null;
  const mgHardness =
    hardnessTotal !== null && caHardness !== null
      ? calculateMagnesiumHardness(hardnessTotal, caHardness)
      : null;

  if (mgHardness !== null && mgHardness < 0) {
    warnings.push(
      'Calcium Hardness exceeds Total Hardness, resulting in negative Magnesium Hardness. Please verify burette readings.'
    );
  }

  const mg = mgHardness !== null ? calculateMagnesium(mgHardness, constants) : null;

  return {
    hardnessTotal,
    caHardness,
    ca,
    mgHardness,
    mg,
    warnings,
    errors,
  };
}
