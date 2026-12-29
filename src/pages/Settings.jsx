import React, { useEffect, useState } from 'react';
import { Save, Trash2, ShieldCheck, FlaskConical } from 'lucide-react';
import { db } from '../database/db.js';
import { DEFAULT_LAB_SETTINGS } from '../database/migrations.js';
import { REPORT_PARAMETERS } from '../calculations/waterParameters.js';
import { FORMULA_CONSTANTS, FORMULA_VERSION } from '../calculations/calculationUtils.js';
import { useSettings } from '../hooks/useSettings.jsx';
import { useToast } from '../hooks/useToast.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';

export default function Settings() {
  const { settings, updateSettings, refreshSettings } = useSettings();
  const toast = useToast();

  const [form, setForm] = useState(settings);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updateSettings(form);
      toast.success('Laboratory settings saved locally.');
    } catch (err) {
      toast.error(err.message || 'Failed to save settings.');
    }
  };

  const handleSignatureUpload = (field, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        signatureSettings: {
          ...prev.signatureSettings,
          [field]: reader.result,
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearAll = async () => {
    try {
      await Promise.all([
        db.customers.clear(),
        db.reports.clear(),
        db.tankSamples.clear(),
        db.calculationRecords.clear(),
        db.uploadedFiles.clear(),
        db.generatedFiles.clear(),
        db.reportRevisions.clear(),
      ]);
      await db.labSettings.put({ ...DEFAULT_LAB_SETTINGS });
      await db.counters.put({ id: 'reportNumber', year: new Date().getFullYear(), lastSequence: 0 });
      await refreshSettings();
      setClearConfirmOpen(false);
      toast.success('All local laboratory data has been cleared.');
    } catch (err) {
      toast.error(err.message || 'Failed to clear local data.');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Laboratory Settings</h2>
          <p className="text-xs text-brand-muted">
            Configure branding, report numbering, optimum ranges, and view verified formula constants.
          </p>
        </div>
        <button type="submit" className="btn-primary">
          <Save className="h-4 w-4" />
          Save Settings
        </button>
      </div>

      {/* Lab Branding */}
      <div className="card p-5 space-y-4">
        <h3 className="text-sm font-semibold text-navy">Laboratory Information</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="label-text">Laboratory Name</label>
            <input
              type="text"
              value={form.labName || ''}
              onChange={(e) => setForm((p) => ({ ...p, labName: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Phone</label>
            <input
              type="text"
              value={form.phone || ''}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <label className="label-text">Subtitle Banner</label>
            <input
              type="text"
              value={form.subtitle || ''}
              onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <label className="label-text">Address Line (Printed on PDF)</label>
            <input
              type="text"
              value={form.address || ''}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Report & Operator Settings */}
      <div className="card p-5 space-y-4">
        <h3 className="text-sm font-semibold text-navy">Report & Operator Settings</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="label-text">Report Number Prefix</label>
            <input
              type="text"
              value={form.reportNumberPrefix || 'RAL'}
              onChange={(e) => setForm((p) => ({ ...p, reportNumberPrefix: e.target.value.toUpperCase() }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Local Operator Name</label>
            <input
              type="text"
              value={form.operatorName || ''}
              onChange={(e) => setForm((p) => ({ ...p, operatorName: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Date Format</label>
            <select
              value={form.dateFormat || 'dd/MM/yyyy'}
              onChange={(e) => setForm((p) => ({ ...p, dateFormat: e.target.value }))}
              className="input-field"
            >
              <option value="dd/MM/yyyy">DD/MM/YYYY</option>
              <option value="yyyy-MM-dd">YYYY-MM-DD</option>
              <option value="MM/dd/yyyy">MM/DD/YYYY</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-brand-border pt-4 md:grid-cols-2">
          <div>
            <label className="label-text">Lab Incharge Label & Optional Signature Image</label>
            <input
              type="text"
              value={form.signatureSettings?.inchargeLabel || 'Lab Incharge'}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  signatureSettings: { ...p.signatureSettings, inchargeLabel: e.target.value },
                }))
              }
              className="input-field mb-2"
            />
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => handleSignatureUpload('inchargeImage', e.target.files?.[0])}
              className="text-xs text-brand-muted"
            />
          </div>
          <div>
            <label className="label-text">Lab Technician Label & Optional Signature Image</label>
            <input
              type="text"
              value={form.signatureSettings?.technicianLabel || 'Lab Technician'}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  signatureSettings: { ...p.signatureSettings, technicianLabel: e.target.value },
                }))
              }
              className="input-field mb-2"
            />
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => handleSignatureUpload('technicianImage', e.target.files?.[0])}
              className="text-xs text-brand-muted"
            />
          </div>
        </div>
      </div>

      {/* Optimum Ranges */}
      <div className="card p-5 space-y-4">
        <h3 className="text-sm font-semibold text-navy">Optimum Ranges (Displayed on Reports & Validation)</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {REPORT_PARAMETERS.map((p) => (
            <div key={p.key}>
              <label className="mb-1 block text-[11px] font-medium text-brand-muted">
                {p.group ? `${p.group} ${p.label}` : p.label}
              </label>
              <input
                type="text"
                value={form.optimumRanges?.[p.key] ?? p.defaultRange}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    optimumRanges: { ...prev.optimumRanges, [p.key]: e.target.value },
                  }))
                }
                className="input-field py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Read-Only Verified Formula Reference */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-brand-green" />
          <h3 className="text-sm font-semibold text-navy">
            Approved Laboratory Formulas — Version {FORMULA_VERSION} (Read-Only)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-2 rounded-lg border border-brand-border bg-slate-50 p-4 font-mono text-xs text-brand-text md:grid-cols-2">
          <div>CO3 (ppm) = (TV × {FORMULA_CONSTANTS.alkalinity.constant}) / {FORMULA_CONSTANTS.alkalinity.sampleVolume}</div>
          <div>HCO3 (ppm) = (TV × {FORMULA_CONSTANTS.alkalinity.constant}) / {FORMULA_CONSTANTS.alkalinity.sampleVolume}</div>
          <div>Total Alkalinity = CO3 + HCO3</div>
          <div>Total Hardness = (TV × 0.01 × {FORMULA_CONSTANTS.hardness.caco3Factor} × 1000) / {FORMULA_CONSTANTS.hardness.sampleVolume}</div>
          <div>Ca Hardness = (TV × 0.01 × {FORMULA_CONSTANTS.hardness.caco3Factor} × 1000) / {FORMULA_CONSTANTS.hardness.sampleVolume}</div>
          <div>Ca++ (ppm) = Ca Hardness / {FORMULA_CONSTANTS.hardness.caDivisor}</div>
          <div>Mg Hardness = Total Hardness − Ca Hardness</div>
          <div>Mg++ (ppm) = Mg Hardness / {FORMULA_CONSTANTS.hardness.mgDivisor}</div>
          <div className="md:col-span-2">
            UIA (ppm) = TAN × [1 / (10^((0.0901821 + 2729.92 / (273.15 + Temp)) − pH) + 1)]
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-brand-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-green" />
          <span>Verified against Calculations.xlsx (Calcul. & 07-06-2022 sheets). Locked to prevent accidental changes.</span>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card border-red-200 p-5">
        <h3 className="text-sm font-semibold text-brand-error">Clear All Local Application Data</h3>
        <p className="mt-1 text-xs text-brand-muted">
          Permanently deletes all customers, reports, tank samples, uploaded workbooks, and generated PDFs stored in this browser. Export a ZIP backup first.
        </p>
        <button
          type="button"
          onClick={() => setClearConfirmOpen(true)}
          className="btn-danger mt-3"
        >
          <Trash2 className="h-4 w-4" />
          Clear Local Database
        </button>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear All Laboratory Data"
        confirmLabel="Yes, Delete Everything"
        message="This will permanently erase every customer, report, sample, and archived PDF stored in this browser's IndexedDB. This cannot be undone unless you have a ZIP backup."
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={handleClearAll}
      />
    </form>
  );
}
