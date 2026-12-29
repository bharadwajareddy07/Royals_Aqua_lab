import assert from 'node:assert/strict';
import { calculateWaterParameters, evaluateParameterRange } from './waterParameters.js';

function approx(actual, expected, tol = 1e-2, label = '') {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label}: expected ${expected}, got ${actual} (diff ${Math.abs(actual - expected)})`
  );
}

// 1. Reference workbook: Calcul. sheet
const calcul = calculateWaterParameters({
  co3Reading: 0,
  hco3Reading: 5,
  totalHardnessReading: 35.8,
  caHardnessReading: 11.1,
  tan: 0.32,
  ph: 11,
  temperature: 28,
});
assert.equal(calcul.rounded.co3, 0);
assert.equal(calcul.rounded.hco3, 200);
assert.equal(calcul.rounded.alkalinityTotal, 200);
assert.equal(calcul.rounded.hardnessTotal, 3584);
assert.equal(calcul.rounded.caHardness, 1111);
assert.equal(calcul.rounded.mgHardness, 2472);
assert.equal(calcul.rounded.ca, 445);
assert.equal(calcul.rounded.mg, 600);
approx(calcul.raw.ammoniaUnion, 0.3155, 0.005, 'Calcul. UIA');
assert.equal(calcul.rounded.ammoniaUnion, 0.32);
assert.equal(calcul.errors.length, 0);

// 2. Reference workbook: 07-06-2022 Row 25 (with Temp explicitly provided vs omitted)
const row25NoTemp = calculateWaterParameters({
  co3Reading: 1,
  hco3Reading: 4,
  totalHardnessReading: 43,
  caHardnessReading: 10.5,
  ph: 8.8,
  temperature: '',
});
assert.equal(row25NoTemp.rounded.co3, 40);
assert.equal(row25NoTemp.rounded.hco3, 160);
assert.equal(row25NoTemp.rounded.alkalinityTotal, 200);
assert.equal(row25NoTemp.rounded.hardnessTotal, 4304);
assert.equal(row25NoTemp.rounded.caHardness, 1051);
assert.equal(row25NoTemp.rounded.ca, 421);
assert.equal(row25NoTemp.rounded.mgHardness, 3253);
assert.equal(row25NoTemp.rounded.mg, 790);
assert.equal(row25NoTemp.raw.uiaFraction, null); // Blank temp must NOT default to 0°C

// 3. Reference workbook: 07-06-2022 Row 26
const row26 = calculateWaterParameters({
  co3Reading: 0.6,
  hco3Reading: 3.7,
  totalHardnessReading: 12.2,
  caHardnessReading: 2.9,
  ph: 8.43,
  temperature: 28,
});
assert.equal(row26.rounded.co3, 24);
assert.equal(row26.rounded.hco3, 148);
assert.equal(row26.rounded.alkalinityTotal, 172);
assert.equal(row26.rounded.hardnessTotal, 1221);
assert.equal(row26.rounded.caHardness, 290);
assert.equal(row26.rounded.ca, 116);
assert.equal(row26.rounded.mgHardness, 931);
assert.equal(row26.rounded.mg, 226);

// 4. Negative Mg hardness warning (should warn, NOT clamp)
const negMg = calculateWaterParameters({
  totalHardnessReading: 0,
  caHardnessReading: 4.8,
});
assert.ok(negMg.raw.mgHardness < 0);
assert.ok(negMg.warnings.some((w) => w.includes('negative Magnesium')));

// 5. Range evaluation
assert.equal(evaluateParameterRange(8.0, '7.5-8.5'), 'ok');
assert.equal(evaluateParameterRange(7.2, '7.5-8.5'), 'low');
assert.equal(evaluateParameterRange(8.9, '7.5-8.5'), 'high');
assert.equal(evaluateParameterRange(0.3, '< 0.5'), 'ok');
assert.equal(evaluateParameterRange(0.7, '< 0.5'), 'high');
assert.equal(evaluateParameterRange(5.2, '4<'), 'ok');
assert.equal(evaluateParameterRange(3.1, '4<'), 'low');
assert.equal(evaluateParameterRange(120, 'Salinity'), 'info');

console.log('All Royals Aqua Lab calculation verification checks passed.');
