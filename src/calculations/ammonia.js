import { FORMULA_CONSTANTS, isValidNumber, parseNumericInput } from './calculationUtils.js';

/**
 * Un-ionised Ammonia (NH3) fraction using Emerson et al. (1975) equation
 * Formula from Calculations.xlsx (Calcul.!C21 & multi-row col R):
 *   pKa = 0.0901821 + 2729.92 / (273.15 + TempC)
 *   f_UIA = 1 / (10^(pKa - pH) + 1)
 *
 * NOTE: Column R in Excel is titled "% of UIA", but evaluates to the decimal fraction (0–1).
 * Multiplying TAN × f_UIA yields UIA concentration in ppm.
 */
export function calculateUiaFraction(tempC, ph, constants = FORMULA_CONSTANTS.ammonia) {
  const parsedTemp = parseNumericInput(tempC);
  const parsedPh = parseNumericInput(ph);

  if (parsedTemp === null || parsedPh === null) return null;
  if (Number.isNaN(parsedTemp) || Number.isNaN(parsedPh)) return Number.NaN;

  const kelvin = constants.kelvinOffset + parsedTemp;
  if (kelvin === 0) return Number.NaN;

  const pKa = constants.emersonA + constants.emersonB / kelvin;
  return 1 / (10 ** (pKa - parsedPh) + 1);
}

/**
 * Unionised Ammonia (ppm) = TAN × f_UIA
 * Source: Calculations.xlsx → Calcul.!C21 & multi-row col S
 */
export function calculateUnionisedAmmonia(tanPpm, uiaFraction) {
  const parsedTan = parseNumericInput(tanPpm);
  if (parsedTan === null || !isValidNumber(uiaFraction)) return null;
  if (Number.isNaN(parsedTan)) return Number.NaN;
  return parsedTan * uiaFraction;
}

export function calculateAmmonia({ tan, ph, temperature } = {}, constants = FORMULA_CONSTANTS.ammonia) {
  const warnings = [];
  const errors = [];

  const parsedTan = parseNumericInput(tan);
  const parsedPh = parseNumericInput(ph);
  const parsedTemp = parseNumericInput(temperature);

  if (Number.isNaN(parsedTan)) errors.push('TAN reading must be a valid number.');
  if (Number.isNaN(parsedPh)) errors.push('pH must be a valid number.');
  if (Number.isNaN(parsedTemp)) errors.push('Temperature must be a valid number.');

  if (isValidNumber(parsedTan) && parsedTan < 0) errors.push('TAN cannot be negative.');
  if (isValidNumber(parsedPh) && (parsedPh < 0 || parsedPh > 14)) {
    warnings.push('pH is outside the standard 0–14 scale. Please verify.');
  }
  if (isValidNumber(parsedTemp) && (parsedTemp < 0 || parsedTemp > 60)) {
    warnings.push('Temperature is outside the typical aquaculture range (0–60 °C). Please verify.');
  }

  let pKa = null;
  let uiaFraction = null;
  let uiaPercent = null;
  let ammoniaUnion = null;

  if (parsedTan !== null && (parsedPh === null || parsedTemp === null)) {
    warnings.push(
      'Both pH and Temperature are required to calculate Unionised Ammonia (unlike Excel, blank Temperature is not treated as 0 °C).'
    );
  }

  if (isValidNumber(parsedTemp) && isValidNumber(parsedPh)) {
    const kelvin = constants.kelvinOffset + parsedTemp;
    if (kelvin !== 0) {
      pKa = constants.emersonA + constants.emersonB / kelvin;
      uiaFraction = calculateUiaFraction(parsedTemp, parsedPh, constants);
      uiaPercent = isValidNumber(uiaFraction) ? uiaFraction * 100 : null;
    }
  }

  if (isValidNumber(parsedTan) && parsedTan >= 0 && isValidNumber(uiaFraction)) {
    ammoniaUnion = calculateUnionisedAmmonia(parsedTan, uiaFraction);
  }

  return {
    pKa,
    uiaFraction,
    uiaPercent,
    ammoniaUnion,
    warnings,
    errors,
  };
}
