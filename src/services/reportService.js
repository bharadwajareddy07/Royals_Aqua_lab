import { db } from '../database/db.js';
import { createId } from '../utils/id.js';
import { FORMULA_VERSION } from '../calculations/calculationUtils.js';

export async function generateNextReportNumber(prefixOverride = null) {
  const year = new Date().getFullYear();
  return db.transaction('rw', db.counters, db.labSettings, db.reports, async () => {
    const settings = await db.labSettings.get('default');
    const prefix = prefixOverride || settings?.reportNumberPrefix || 'RAL';

    let counter = await db.counters.get('reportNumber');
    if (!counter || counter.year !== year) {
      counter = { id: 'reportNumber', year, lastSequence: 0 };
    }

    let nextSeq = counter.lastSequence + 1;
    let candidate = `${prefix}-${year}-${String(nextSeq).padStart(4, '0')}`;

    // Ensure no accidental duplicate report number exists
    while (await db.reports.where('reportNumber').equals(candidate).first()) {
      nextSeq += 1;
      candidate = `${prefix}-${year}-${String(nextSeq).padStart(4, '0')}`;
    }

    await db.counters.put({ id: 'reportNumber', year, lastSequence: nextSeq });
    return candidate;
  });
}

export async function saveReportWithSamples({
  reportId = null,
  reportData,
  samples = [],
  revisionReason = '',
  uploadedFileId = null,
}) {
  const now = new Date().toISOString();

  return db.transaction(
    'rw',
    db.reports,
    db.tankSamples,
    db.calculationRecords,
    db.reportRevisions,
    db.uploadedFiles,
    async () => {
      const existingReport = reportId ? await db.reports.get(reportId) : null;
      const finalReportId = existingReport ? existingReport.id : reportId || createId('rep');
      const reportNumber = existingReport?.reportNumber || reportData.reportNumber;

      const report = {
        id: finalReportId,
        reportNumber,
        customerId: reportData.customerId || '',
        customerSnapshot: reportData.customerSnapshot || null,
        analysisDate: reportData.analysisDate,
        status: reportData.status || 'Draft',
        remarks: reportData.remarks || '',
        createdBy: reportData.createdBy || 'Lab Technician',
        createdAt: existingReport?.createdAt || now,
        updatedAt: now,
      };

      if (existingReport) {
        const prevSamples = await db.tankSamples.where('reportId').equals(finalReportId).toArray();
        await db.reportRevisions.add({
          id: createId('rev'),
          reportId: finalReportId,
          previousData: { report: existingReport, samples: prevSamples },
          updatedData: { report, samples },
          revisionReason: revisionReason || 'Report updated',
          timestamp: now,
        });
        await db.tankSamples.where('reportId').equals(finalReportId).delete();
      }

      await db.reports.put(report);

      const savedSamples = [];
      for (const sample of samples) {
        const sampleId = sample.id || createId('smp');
        const savedSample = {
          id: sampleId,
          reportId: finalReportId,
          tankNumber: String(sample.tankNumber || '').trim(),
          doc: sample.doc ?? '',
          salinity: sample.salinity ?? '',
          ph: sample.ph ?? '',
          temperature: sample.temperature ?? '',
          waterParameters: sample.waterParameters || {},
          valueSources: sample.valueSources || {},
          inputReadings: sample.inputReadings || {},
          calculationAudit: sample.calculationAudit || null,
          createdAt: sample.createdAt || now,
          updatedAt: now,
        };
        await db.tankSamples.put(savedSample);
        savedSamples.push(savedSample);

        if (sample.calculationAudit) {
          await db.calculationRecords.add({
            id: createId('calc'),
            sampleId,
            inputReadings: sample.inputReadings || {},
            calculatedResults: sample.calculationAudit.rounded || {},
            sourceType: sample.calculationAudit.sourceType || 'manual',
            formulaVersion: sample.calculationAudit.formulaVersion || FORMULA_VERSION,
            calculatedAt: sample.calculationAudit.calculatedAt || now,
          });
        }
      }

      if (uploadedFileId) {
        const fileRec = await db.uploadedFiles.get(uploadedFileId);
        if (fileRec) {
          await db.uploadedFiles.put({ ...fileRec, reportId: finalReportId });
        }
      }

      return { report, samples: savedSamples };
    }
  );
}

export async function getReportBundle(reportId) {
  const report = await db.reports.get(reportId);
  if (!report) return null;
  const [customer, samples, revisions, generatedFiles, uploadedFiles] = await Promise.all([
    report.customerId ? db.customers.get(report.customerId) : Promise.resolve(null),
    db.tankSamples.where('reportId').equals(reportId).toArray(),
    db.reportRevisions.where('reportId').equals(reportId).reverse().sortBy('timestamp'),
    db.generatedFiles.where('reportId').equals(reportId).reverse().sortBy('generatedAt'),
    db.uploadedFiles.where('reportId').equals(reportId).reverse().sortBy('uploadedAt'),
  ]);
  return { report, customer, samples, revisions, generatedFiles, uploadedFiles };
}

export async function listReportsWithSummary() {
  const [reports, customers, samples, generatedFiles] = await Promise.all([
    db.reports.orderBy('updatedAt').reverse().toArray(),
    db.customers.toArray(),
    db.tankSamples.toArray(),
    db.generatedFiles.toArray(),
  ]);

  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const sampleCountMap = new Map();
  const tankListMap = new Map();

  for (const s of samples) {
    sampleCountMap.set(s.reportId, (sampleCountMap.get(s.reportId) || 0) + 1);
    const list = tankListMap.get(s.reportId) || [];
    if (s.tankNumber) list.push(s.tankNumber);
    tankListMap.set(s.reportId, list);
  }

  const pdfMap = new Map();
  for (const f of generatedFiles) {
    const existing = pdfMap.get(f.reportId);
    if (!existing || f.generatedAt > existing.generatedAt) {
      pdfMap.set(f.reportId, f);
    }
  }

  return reports.map((r) => {
    const cust = customerMap.get(r.customerId) || r.customerSnapshot || {};
    return {
      ...r,
      customerName: cust.name || 'Unnamed Customer',
      village: cust.village || '—',
      phone: cust.phone || '—',
      tankCount: sampleCountMap.get(r.id) || 0,
      tankNumbers: tankListMap.get(r.id) || [],
      latestPdf: pdfMap.get(r.id) || null,
    };
  });
}

export async function duplicateReport(reportId) {
  const bundle = await getReportBundle(reportId);
  if (!bundle) throw new Error('Report not found.');
  const newNumber = await generateNextReportNumber();
  const clonedSamples = bundle.samples.map((s) => ({
    ...s,
    id: createId('smp'),
  }));
  return saveReportWithSamples({
    reportData: {
      reportNumber: newNumber,
      customerId: bundle.report.customerId,
      customerSnapshot: bundle.report.customerSnapshot,
      analysisDate: new Date().toISOString().slice(0, 10),
      status: 'Draft',
      remarks: bundle.report.remarks,
      createdBy: bundle.report.createdBy,
    },
    samples: clonedSamples,
  });
}

export async function deleteReport(reportId) {
  await db.transaction(
    'rw',
    db.reports,
    db.tankSamples,
    db.calculationRecords,
    db.generatedFiles,
    db.uploadedFiles,
    db.reportRevisions,
    async () => {
      const samples = await db.tankSamples.where('reportId').equals(reportId).toArray();
      const sampleIds = samples.map((s) => s.id);
      if (sampleIds.length > 0) {
        await db.calculationRecords.where('sampleId').anyOf(sampleIds).delete();
      }
      await db.tankSamples.where('reportId').equals(reportId).delete();
      await db.generatedFiles.where('reportId').equals(reportId).delete();
      await db.uploadedFiles.where('reportId').equals(reportId).delete();
      await db.reportRevisions.where('reportId').equals(reportId).delete();
      await db.reports.delete(reportId);
    }
  );
}

export async function saveGeneratedPdf({ reportId, fileName, blob }) {
  const record = {
    id: createId('pdf'),
    reportId,
    fileName,
    pdfBlob: blob,
    generatedAt: new Date().toISOString(),
  };
  await db.generatedFiles.put(record);
  return record;
}
