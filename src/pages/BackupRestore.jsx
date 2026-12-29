import React, { useEffect, useState } from 'react';
import {
  Download,
  Upload,
  DatabaseBackup,
  ShieldAlert,
  CheckCircle2,
  FileArchive,
  HardDrive,
} from 'lucide-react';
import { db, getStorageEstimate } from '../database/db.js';
import {
  createBackupZip,
  inspectBackupZip,
  restoreBackupZip,
  triggerDownload,
} from '../services/backupService.js';
import { formatDateTime, formatFileSize } from '../utils/format.js';
import { useSettings } from '../hooks/useSettings.jsx';
import { useToast } from '../hooks/useToast.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';

export default function BackupRestore() {
  const { settings, refreshSettings } = useSettings();
  const toast = useToast();

  const [counts, setCounts] = useState(null);
  const [storage, setStorage] = useState(null);
  const [exporting, setExporting] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [inspected, setInspected] = useState(null);
  const [restoreMode, setRestoreMode] = useState('merge');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const loadStats = async () => {
    const [customers, reports, tankSamples, uploadedFiles, generatedFiles, est] = await Promise.all([
      db.customers.count(),
      db.reports.count(),
      db.tankSamples.count(),
      db.uploadedFiles.count(),
      db.generatedFiles.count(),
      getStorageEstimate(),
    ]);
    setCounts({ customers, reports, tankSamples, uploadedFiles, generatedFiles });
    setStorage(est);
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { blob, fileName } = await createBackupZip();
      triggerDownload(blob, fileName);
      await refreshSettings();
      await loadStats();
      toast.success(`Backup created: ${fileName}`);
    } catch (err) {
      toast.error(err.message || 'Failed to create backup ZIP.');
    } finally {
      setExporting(false);
    }
  };

  const handleSelectRestoreFile = async (file) => {
    if (!file) return;
    try {
      const info = await inspectBackupZip(file);
      setSelectedFile(file);
      setInspected(info.metadata);
      toast.info('Backup validated and ready to restore.');
    } catch (err) {
      setSelectedFile(null);
      setInspected(null);
      toast.error(err.message || 'Invalid backup file.');
    }
  };

  const handleRestoreConfirmed = async () => {
    if (!selectedFile) return;
    setConfirmOpen(false);
    setRestoring(true);
    try {
      await restoreBackupZip(selectedFile, restoreMode);
      await refreshSettings();
      await loadStats();
      setSelectedFile(null);
      setInspected(null);
      toast.success(`Backup restored (${restoreMode === 'replace' ? 'full replace' : 'merged'}).`);
    } catch (err) {
      toast.error(err.message || 'Restore failed. Existing database was kept intact.');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-navy">Backup & Restore</h2>
        <p className="text-xs text-brand-muted">
          Because this application runs 100% locally with no cloud server, regular ZIP backups protect your laboratory records.
        </p>
      </div>

      {/* Warning Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <div className="font-semibold">Local Browser Storage Notice</div>
          <p className="mt-0.5 text-xs leading-relaxed">
            Clearing browser site data, cookies, or uninstalling the browser profile can erase IndexedDB records. No data is synchronized automatically to any external server. Keep backup ZIP files in a safe folder or USB drive.
          </p>
        </div>
      </div>

      {/* Current Database Overview */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="card p-4">
          <div className="text-xs text-brand-muted">Customers</div>
          <div className="mt-1 text-xl font-bold text-navy">{counts?.customers ?? '—'}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-brand-muted">Reports</div>
          <div className="mt-1 text-xl font-bold text-navy">{counts?.reports ?? '—'}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-brand-muted">Tank Samples</div>
          <div className="mt-1 text-xl font-bold text-navy">{counts?.tankSamples ?? '—'}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-brand-muted">Excel Files</div>
          <div className="mt-1 text-xl font-bold text-navy">{counts?.uploadedFiles ?? '—'}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-brand-muted">Saved PDFs</div>
          <div className="mt-1 text-xl font-bold text-navy">{counts?.generatedFiles ?? '—'}</div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1 text-xs text-brand-muted">
            <HardDrive className="h-3 w-3" /> Storage Used
          </div>
          <div className="mt-1 text-sm font-bold text-navy">
            {storage ? formatFileSize(storage.usage) : '—'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Export Card */}
        <div className="card flex flex-col justify-between p-6">
          <div>
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-sky-50 text-brand-blue">
              <DatabaseBackup className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-navy">Export Complete ZIP Backup</h3>
            <p className="mt-1 text-xs leading-relaxed text-brand-muted">
              Downloads a single ZIP archive containing all customers, reports, tank samples, calculation audits, revision history, laboratory settings, archived Excel workbooks, and generated PDF reports.
            </p>
            <div className="mt-4 rounded-lg border border-brand-border bg-slate-50 p-3 text-xs">
              <span className="text-brand-muted">Last backup created: </span>
              <span className="font-semibold text-navy">
                {settings.lastBackupAt ? formatDateTime(settings.lastBackupAt) : 'Never'}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="btn-primary mt-5 w-full py-2.5"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Creating Backup ZIP...' : 'Export Backup ZIP'}
          </button>
        </div>

        {/* Restore Card */}
        <div className="card flex flex-col justify-between p-6">
          <div>
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-brand-green">
              <FileArchive className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-navy">Restore from ZIP Backup</h3>
            <p className="mt-1 text-xs leading-relaxed text-brand-muted">
              Upload a previously exported Royals Aqua Lab backup ZIP. The archive is validated inside a transaction before modifying any records.
            </p>

            <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-brand-border px-4 py-5 text-sm font-medium text-brand-blue transition hover:border-brand-blue hover:bg-sky-50/40">
              <Upload className="h-4 w-4" />
              <span>{selectedFile ? selectedFile.name : 'Choose Backup .zip File'}</span>
              <input
                type="file"
                accept=".zip"
                className="hidden"
                onChange={(e) => handleSelectRestoreFile(e.target.files?.[0])}
              />
            </label>

            {inspected && (
              <div className="mt-4 space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-brand-green" />
                  Valid Backup (v{inspected.backupVersion}) — {formatDateTime(inspected.createdAt)}
                </div>
                <div className="grid grid-cols-3 gap-2 text-emerald-950">
                  <span>Customers: <strong>{inspected.counts?.customers ?? 0}</strong></span>
                  <span>Reports: <strong>{inspected.counts?.reports ?? 0}</strong></span>
                  <span>Tanks: <strong>{inspected.counts?.tankSamples ?? 0}</strong></span>
                </div>
                <div className="flex gap-4 pt-1">
                  <label className="flex items-center gap-1.5 font-medium text-brand-text">
                    <input
                      type="radio"
                      name="restoreMode"
                      value="merge"
                      checked={restoreMode === 'merge'}
                      onChange={() => setRestoreMode('merge')}
                    />
                    Merge with existing
                  </label>
                  <label className="flex items-center gap-1.5 font-medium text-brand-text">
                    <input
                      type="radio"
                      name="restoreMode"
                      value="replace"
                      checked={restoreMode === 'replace'}
                      onChange={() => setRestoreMode('replace')}
                    />
                    Full replace
                  </label>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!inspected || restoring}
            onClick={() => setConfirmOpen(true)}
            className="btn-success mt-5 w-full py-2.5"
          >
            <Upload className="h-4 w-4" />
            {restoring ? 'Restoring...' : 'Restore Selected Backup'}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={restoreMode === 'replace' ? 'Confirm Full Replace Restore' : 'Confirm Merge Restore'}
        variant={restoreMode === 'replace' ? 'danger' : 'primary'}
        confirmLabel="Restore Now"
        message={
          restoreMode === 'replace'
            ? 'Full replace will clear all current records in this browser and replace them with the selected backup. Proceed?'
            : 'Records from the backup will be merged into your existing database. Matching IDs will be updated. Proceed?'
        }
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleRestoreConfirmed}
      />
    </div>
  );
}
