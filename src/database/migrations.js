import { DEFAULT_OPTIMUM_RANGES } from '../calculations/waterParameters.js';
import { DEFAULT_DECIMAL_PRECISION, FORMULA_VERSION } from '../calculations/calculationUtils.js';

export const DEFAULT_LAB_SETTINGS = {
  id: 'default',
  labName: 'ROYALS AQUA LAB',
  subtitle: 'WATER QUALITY ANALYSIS FISH & SHRIMP DISEASE DIAGNOSIS',
  reportHeading: 'WATER ANALYSIS REPORT',
  address: 'Tammi Raju Nagar ,Youth Club Road BHIMAVARAM-Pin-534204-Phone-8331029365',
  phone: '8331029365',
  logo: null,
  optimumRanges: { ...DEFAULT_OPTIMUM_RANGES },
  decimalPrecision: { ...DEFAULT_DECIMAL_PRECISION },
  reportNumberPrefix: 'RAL',
  dateFormat: 'dd/MM/yyyy',
  signatureSettings: {
    inchargeLabel: 'Lab Incharge',
    technicianLabel: 'Lab Technician',
    inchargeImage: null,
    technicianImage: null,
  },
  operatorName: 'Lab Technician',
  formulaVersion: FORMULA_VERSION,
  excelColumnMapping: {
    date: 'A',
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
  },
  lastBackupAt: null,
  pinLockEnabled: false,
  pinCode: '',
};

export async function seedDefaults(db) {
  const existing = await db.labSettings.get('default');
  if (!existing) {
    await db.labSettings.put({ ...DEFAULT_LAB_SETTINGS });
  }
  const counter = await db.counters.get('reportNumber');
  if (!counter) {
    await db.counters.put({
      id: 'reportNumber',
      year: new Date().getFullYear(),
      lastSequence: 0,
    });
  }
}

export function applyMigrations(db) {
  db.on('populate', async () => {
    await db.labSettings.put({ ...DEFAULT_LAB_SETTINGS });
    await db.counters.put({
      id: 'reportNumber',
      year: new Date().getFullYear(),
      lastSequence: 0,
    });
  });
}
