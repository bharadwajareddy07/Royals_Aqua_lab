import { FORMULA_CONSTANTS, isValidNumber, parseNumericInput } from './calculationUtils.js';

/**
 * CO3 (ppm) = (E × 1000) / 25
 * Source: Calculations.xlsx → Calcul.!C2 & multi-row col F
 */
export function calculateCO3(buretteReading, constants = FORMULA_CONSTANTS.alkalinity) {
  const tv = parseNumericInput(buretteReading);
  if (tv === null) return null;
  if (Number.isNaN(tv)) return Number.NaN;
  if (constants.sampleVolume === 0) return Number.NaN;
  return (tv * constants.constant) / constants.sampleVolume;
}

/**
 * HCO3 (ppm) = (G × 1000) / 25
 * Source: Calculations.xlsx → Calcul.!C3 & multi-row col H
 */
export function calculateHCO3(buretteReading, constants = FORMULA_CONSTANTS.alkalinity) {
  const tv = parseNumericInput(buretteReading);
  if (tv === null) return null;
  if (Number.isNaN(tv)) return Number.NaN;
  if (constants.sampleVolume === 0) return Number.NaN;
  return (tv * constants.constant) / constants.sampleVolume;
}

/**
 * Total Alkalinity (ppm) = CO3 + HCO3
 * Source: Calculations.xlsx → Calcul.!C4 & multi-row col I
 */
export function calculateTotalAlkalinity(co3Ppm, hco3Ppm) {
  const hasCo3 = isValidNumber(co3Ppm);
  const hasHco3 = isValidNumber(hco3Ppm);
  if (!hasCo3 && !hasHco3) return null;
  return (hasCo3 ? co3Ppm : 0) + (hasHco3 ? hco3Ppm : 0);
}

export function calculateAlkalinity({ co3Reading, hco3Reading } = {}, constants = FORMULA_CONSTANTS.alkalinity) {
  const warnings = [];
  const errors = [];

  const parsedCo3 = parseNumericInput(co3Reading);
  const parsedHco3 = parseNumericInput(hco3Reading);

  if (Number.isNaN(parsedCo3)) errors.push('CO3 burette reading must be a valid number.');
  if (Number.isNaN(parsedHco3)) errors.push('HCO3 burette reading must be a valid number.');
  if (isValidNumber(parsedCo3) && parsedCo3 < 0) errors.push('CO3 burette reading cannot be negative.');
  if (isValidNumber(parsedHco3) && parsedHco3 < 0) errors.push('HCO3 burette reading cannot be negative.');

  const co3 = isValidNumber(parsedCo3) && parsedCo3 >= 0 ? calculateCO3(parsedCo3, constants) : null;
  const hco3 = isValidNumber(parsedHco3) && parsedHco3 >= 0 ? calculateHCO3(parsedHco3, constants) : null;

  if (co3 !== null && hco3 === null) {
    warnings.push('HCO3 burette reading is missing; Total Alkalinity reflects CO3 only.');
  } else if (hco3 !== null && co3 === null) {
    warnings.push('CO3 burette reading is missing; Total Alkalinity reflects HCO3 only (0 assumed if uncoloured).');
  }

  const alkalinityTotal = calculateTotalAlkalinity(co3, hco3);

  return {
    co3,
    hco3,
    alkalinityTotal,
    warnings,
    errors,
  };
}
