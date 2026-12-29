export const DB_NAME = 'RoyalsAquaLabDB';

export const SCHEMA_V1 = {
  customers: 'id, name, village, phone, createdAt, updatedAt',
  reports: 'id, &reportNumber, customerId, analysisDate, status, createdAt, updatedAt',
  tankSamples: 'id, reportId, tankNumber, createdAt, updatedAt',
  calculationRecords: 'id, sampleId, sourceType, formulaVersion, calculatedAt',
  uploadedFiles: 'id, reportId, fileName, uploadedAt',
  generatedFiles: 'id, reportId, fileName, generatedAt',
  reportRevisions: 'id, reportId, timestamp',
  labSettings: 'id',
  counters: 'id',
};
