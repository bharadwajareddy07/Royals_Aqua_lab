import JSZip from 'jszip';
import { db } from '../database/db.js';
import { safeFileName } from '../utils/id.js';

export const BACKUP_VERSION = '1.0';

export async function createBackupZip() {
  const [
    customers,
    reports,
    tankSamples,
    calculationRecords,
    uploadedFiles,
    generatedFiles,
    reportRevisions,
    labSettings,
    counters,
  ] = await Promise.all([
    db.customers.toArray(),
    db.reports.toArray(),
    db.tankSamples.toArray(),
    db.calculationRecords.toArray(),
    db.uploadedFiles.toArray(),
    db.generatedFiles.toArray(),
    db.reportRevisions.toArray(),
    db.labSettings.toArray(),
    db.counters.toArray(),
  ]);

  const zip = new JSZip();
  const createdAt = new Date().toISOString();

  const uploadedMeta = [];
  for (const uf of uploadedFiles) {
    const path = `files/uploaded/${uf.id}_${safeFileName(uf.fileName)}`;
    if (uf.fileBlob) {
      zip.file(path, uf.fileBlob);
    }
    const { fileBlob: _blob, ...rest } = uf;
    uploadedMeta.push({ ...rest, zipPath: path });
  }

  const generatedMeta = [];
  for (const gf of generatedFiles) {
    const path = `files/generated/${gf.id}_${safeFileName(gf.fileName)}`;
    if (gf.pdfBlob) {
      zip.file(path, gf.pdfBlob);
    }
    const { pdfBlob: _blob, ...rest } = gf;
    generatedMeta.push({ ...rest, zipPath: path });
  }

  const payload = {
    customers,
    reports,
    tankSamples,
    calculationRecords,
    uploadedFiles: uploadedMeta,
    generatedFiles: generatedMeta,
    reportRevisions,
    labSettings,
    counters,
  };

  const metadata = {
    appName: 'Royals Aqua Lab',
    backupVersion: BACKUP_VERSION,
    createdAt,
    counts: {
      customers: customers.length,
      reports: reports.length,
      tankSamples: tankSamples.length,
      calculationRecords: calculationRecords.length,
      uploadedFiles: uploadedFiles.length,
      generatedFiles: generatedFiles.length,
      reportRevisions: reportRevisions.length,
    },
  };

  zip.file('metadata.json', JSON.stringify(metadata, null, 2));
  zip.file('data.json', JSON.stringify(payload, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });
  const dateTag = createdAt.slice(0, 10);
  const fileName = `RoyalsAquaLab_Backup_${dateTag}.zip`;

  // Update lastBackupAt in settings
  const currentSettings = await db.labSettings.get('default');
  if (currentSettings) {
    await db.labSettings.put({ ...currentSettings, lastBackupAt: createdAt });
  }

  return { blob, fileName, metadata };
}

export async function inspectBackupZip(file) {
  let zip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new Error('Invalid or corrupted ZIP archive.');
  }

  const metaFile = zip.file('metadata.json');
  const dataFile = zip.file('data.json');
  if (!metaFile || !dataFile) {
    throw new Error('Missing metadata.json or data.json. This is not a valid Royals Aqua Lab backup.');
  }

  let metadata;
  let data;
  try {
    metadata = JSON.parse(await metaFile.async('text'));
    data = JSON.parse(await dataFile.async('text'));
  } catch {
    throw new Error('Backup JSON files are corrupted or unreadable.');
  }

  if (!metadata.backupVersion) {
    throw new Error('Backup version is missing in metadata.');
  }

  return { zip, metadata, data };
}

export async function restoreBackupZip(file, mode = 'merge') {
  const { zip, metadata, data } = await inspectBackupZip(file);

  const restoredUploaded = [];
  for (const uf of data.uploadedFiles || []) {
    let fileBlob = null;
    if (uf.zipPath && zip.file(uf.zipPath)) {
      fileBlob = await zip.file(uf.zipPath).async('blob');
    }
    const { zipPath: _zp, ...rest } = uf;
    restoredUploaded.push({ ...rest, fileBlob });
  }

  const restoredGenerated = [];
  for (const gf of data.generatedFiles || []) {
    let pdfBlob = null;
    if (gf.zipPath && zip.file(gf.zipPath)) {
      pdfBlob = await zip.file(gf.zipPath).async('blob');
    }
    const { zipPath: _zp, ...rest } = gf;
    restoredGenerated.push({ ...rest, pdfBlob });
  }

  await db.transaction(
    'rw',
    db.customers,
    db.reports,
    db.tankSamples,
    db.calculationRecords,
    db.uploadedFiles,
    db.generatedFiles,
    db.reportRevisions,
    db.labSettings,
    db.counters,
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.customers.clear(),
          db.reports.clear(),
          db.tankSamples.clear(),
          db.calculationRecords.clear(),
          db.uploadedFiles.clear(),
          db.generatedFiles.clear(),
          db.reportRevisions.clear(),
          db.labSettings.clear(),
          db.counters.clear(),
        ]);
      }

      if (data.customers?.length) await db.customers.bulkPut(data.customers);
      if (data.reports?.length) await db.reports.bulkPut(data.reports);
      if (data.tankSamples?.length) await db.tankSamples.bulkPut(data.tankSamples);
      if (data.calculationRecords?.length) await db.calculationRecords.bulkPut(data.calculationRecords);
      if (restoredUploaded.length) await db.uploadedFiles.bulkPut(restoredUploaded);
      if (restoredGenerated.length) await db.generatedFiles.bulkPut(restoredGenerated);
      if (data.reportRevisions?.length) await db.reportRevisions.bulkPut(data.reportRevisions);
      if (data.labSettings?.length) await db.labSettings.bulkPut(data.labSettings);
      if (data.counters?.length) await db.counters.bulkPut(data.counters);
    }
  );

  return { metadata, mode };
}

export function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
