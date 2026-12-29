import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Copy,
  Save,
  Eye,
  Download,
  Calculator,
  UserPlus,
  CheckCircle2,
  Printer,
  ArrowLeft,
} from 'lucide-react';
import {
  listCustomers,
  createCustomer,
  findDuplicatePhone,
} from '../services/customerService.js';
import {
  generateNextReportNumber,
  saveReportWithSamples,
  getReportBundle,
  saveGeneratedPdf,
} from '../services/reportService.js';
import { generateWaterAnalysisPdf } from '../services/pdfService.js';
import { triggerDownload } from '../services/backupService.js';
import {
  calculateWaterParameters,
  evaluateParameterRange,
  isOutOfRange,
} from '../calculations/waterParameters.js';
import { FORMULA_VERSION } from '../calculations/calculationUtils.js';
import { todayIsoDate } from '../utils/format.js';
import { createId } from '../utils/id.js';
import { useSettings } from '../hooks/useSettings.jsx';
import { useToast } from '../hooks/useToast.jsx';
import Modal from '../components/common/Modal.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import ReportPreview from '../components/reports/ReportPreview.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

function makeEmptyTank(index = 1) {
  return {
    id: createId('smp'),
    tankNumber: String(index),
    doc: '',
    salinity: '',
    ph: '',
    temperature: '',
    waterParameters: {
      alkalinityTotal: '',
      co3: '',
      hco3: '',
      hardnessTotal: '',
      ca: '',
      mg: '',
      ammoniaTan: '',
      ammoniaUnion: '',
      no2: '',
      do: '',
      na: '',
      k: '',
      h2s: '',
      cl: '',
      fe: '',
    },
    valueSources: {},
    inputReadings: {},
    calculationAudit: null,
  };
}

function hydrateImportedSample(item, index) {
  const rounded = item.calculation?.rounded || {};
  const src = item.sourceType || 'excel';
  const wp = {
    alkalinityTotal: rounded.alkalinityTotal ?? '',
    co3: rounded.co3 ?? '',
    hco3: rounded.hco3 ?? '',
    hardnessTotal: rounded.hardnessTotal ?? '',
    ca: rounded.ca ?? '',
    mg: rounded.mg ?? '',
    ammoniaTan: item.tan ?? item.inputReadings?.tan ?? '',
    ammoniaUnion: rounded.ammoniaUnion ?? '',
    no2: item.no2 ?? '',
    do: item.do ?? '',
    na: '',
    k: '',
    h2s: '',
    cl: '',
    fe: '',
  };

  return {
    id: createId('smp'),
    tankNumber: item.tankNumber || String(index + 1),
    doc: '',
    salinity: item.salinity ?? '',
    ph: item.ph ?? item.inputReadings?.ph ?? '',
    temperature: item.temperature ?? item.inputReadings?.temperature ?? '',
    waterParameters: wp,
    valueSources: {
      alkalinityTotal: 'calculated',
      co3: 'calculated',
      hco3: 'calculated',
      hardnessTotal: 'calculated',
      ca: 'calculated',
      mg: 'calculated',
      ammoniaUnion: 'calculated',
      ph: src,
      ammoniaTan: src,
      no2: item.no2 ? src : 'manual',
      do: item.do ? src : 'manual',
    },
    inputReadings: item.inputReadings || {},
    calculationAudit: item.calculation
      ? {
          ...item.calculation,
          sourceType: src,
        }
      : null,
  };
}

export default function NewAnalysis() {
  const { id: routeReportId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState([]);

  const [reportId, setReportId] = useState(routeReportId || null);
  const [reportNumber, setReportNumber] = useState('');
  const [customerId, setCustomerId] = useState(searchParams.get('customerId') || '');
  const [analysisDate, setAnalysisDate] = useState(todayIsoDate());
  const [status, setStatus] = useState('Draft');
  const [remarks, setRemarks] = useState('');
  const [samples, setSamples] = useState([makeEmptyTank(1)]);
  const [uploadedFileId, setUploadedFileId] = useState(null);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [newCustForm, setNewCustForm] = useState({ name: '', village: '', phone: '', address: '' });

  // Inline burette calculator modal
  const [calcTargetIdx, setCalcTargetIdx] = useState(null);
  const [calcForm, setCalcForm] = useState({
    temperature: '',
    ph: '',
    co3Reading: '',
    hco3Reading: '',
    totalHardnessReading: '',
    caHardnessReading: '',
    tan: '',
  });

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      try {
        const custList = await listCustomers();
        if (!active) return;
        setCustomers(custList);

        if (routeReportId) {
          const bundle = await getReportBundle(routeReportId);
          if (!active) return;
          if (!bundle) {
            toast.error('Report not found.');
            navigate('/history');
            return;
          }
          setReportId(bundle.report.id);
          setReportNumber(bundle.report.reportNumber);
          setCustomerId(bundle.report.customerId || '');
          setAnalysisDate(bundle.report.analysisDate || todayIsoDate());
          setStatus(bundle.report.status || 'Draft');
          setRemarks(bundle.report.remarks || '');
          setSamples(bundle.samples.length ? bundle.samples : [makeEmptyTank(1)]);
        } else {
          const nextNo = await generateNextReportNumber(settings.reportNumberPrefix);
          if (!active) return;
          setReportNumber(nextNo);

          if (location.state?.importedSamples?.length) {
            setSamples(location.state.importedSamples.map(hydrateImportedSample));
            setUploadedFileId(location.state.uploadedFileId || null);
          }
        }
      } catch (err) {
        toast.error(err.message || 'Failed to initialize report editor.');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeReportId]);

  const selectedCustomer = customers.find((c) => c.id === customerId) || null;
  const ranges = settings.optimumRanges || {};

  const updateTopField = (idx, field, value) => {
    setSamples((prev) =>
      prev.map((s, i) =>
        i === idx
          ? {
              ...s,
              [field]: value,
              valueSources: { ...s.valueSources, [field]: 'manual' },
            }
          : s
      )
    );
  };

  const updateParamField = (idx, field, value) => {
    setSamples((prev) =>
      prev.map((s, i) =>
        i === idx
          ? {
              ...s,
              waterParameters: { ...s.waterParameters, [field]: value },
              valueSources: { ...s.valueSources, [field]: 'manual' },
            }
          : s
      )
    );
  };

  const openInlineCalc = (idx) => {
    const sample = samples[idx];
    setCalcTargetIdx(idx);
    setCalcForm({
      temperature: sample.temperature ?? sample.inputReadings?.temperature ?? '',
      ph: sample.ph ?? sample.inputReadings?.ph ?? '',
      co3Reading: sample.inputReadings?.co3Reading ?? '',
      hco3Reading: sample.inputReadings?.hco3Reading ?? '',
      totalHardnessReading: sample.inputReadings?.totalHardnessReading ?? '',
      caHardnessReading: sample.inputReadings?.caHardnessReading ?? '',
      tan: sample.waterParameters?.ammoniaTan ?? sample.inputReadings?.tan ?? '',
    });
  };

  const applyInlineCalc = () => {
    if (calcTargetIdx === null) return;
    const result = calculateWaterParameters(calcForm, {
      decimalPrecision: settings.decimalPrecision,
      formulaVersion: settings.formulaVersion || FORMULA_VERSION,
    });
    if (result.errors.length > 0) {
      toast.error(result.errors[0]);
      return;
    }

    setSamples((prev) =>
      prev.map((s, i) => {
        if (i !== calcTargetIdx) return s;
        return {
          ...s,
          temperature: calcForm.temperature !== '' ? calcForm.temperature : s.temperature,
          ph: calcForm.ph !== '' ? calcForm.ph : s.ph,
          waterParameters: {
            ...s.waterParameters,
            co3: result.rounded.co3 ?? s.waterParameters.co3,
            hco3: result.rounded.hco3 ?? s.waterParameters.hco3,
            alkalinityTotal: result.rounded.alkalinityTotal ?? s.waterParameters.alkalinityTotal,
            hardnessTotal: result.rounded.hardnessTotal ?? s.waterParameters.hardnessTotal,
            ca: result.rounded.ca ?? s.waterParameters.ca,
            mg: result.rounded.mg ?? s.waterParameters.mg,
            ammoniaTan: calcForm.tan !== '' ? calcForm.tan : s.waterParameters.ammoniaTan,
            ammoniaUnion: result.rounded.ammoniaUnion ?? s.waterParameters.ammoniaUnion,
          },
          valueSources: {
            ...s.valueSources,
            co3: result.rounded.co3 !== null ? 'calculated' : s.valueSources.co3,
            hco3: result.rounded.hco3 !== null ? 'calculated' : s.valueSources.hco3,
            alkalinityTotal:
              result.rounded.alkalinityTotal !== null ? 'calculated' : s.valueSources.alkalinityTotal,
            hardnessTotal:
              result.rounded.hardnessTotal !== null ? 'calculated' : s.valueSources.hardnessTotal,
            ca: result.rounded.ca !== null ? 'calculated' : s.valueSources.ca,
            mg: result.rounded.mg !== null ? 'calculated' : s.valueSources.mg,
            ammoniaUnion:
              result.rounded.ammoniaUnion !== null ? 'calculated' : s.valueSources.ammoniaUnion,
          },
          inputReadings: { ...calcForm },
          calculationAudit: { ...result, sourceType: 'manual' },
        };
      })
    );

    if (result.warnings.length > 0) {
      toast.warning(result.warnings[0]);
    } else {
      toast.success('Calculated values populated into tank row.');
    }
    setCalcTargetIdx(null);
  };

  const handleCreateQuickCustomer = async (e) => {
    e.preventDefault();
    if (!newCustForm.name.trim() || !newCustForm.village.trim() || !newCustForm.phone.trim()) {
      toast.error('Name, village, and phone are required.');
      return;
    }
    try {
      const dup = await findDuplicatePhone(newCustForm.phone);
      if (dup) {
        toast.warning(`Phone already exists for "${dup.name}". Selecting existing customer instead.`);
        setCustomerId(dup.id);
        setNewCustomerOpen(false);
        return;
      }
      const created = await createCustomer(newCustForm);
      setCustomers((prev) => [created, ...prev]);
      setCustomerId(created.id);
      setNewCustForm({ name: '', village: '', phone: '', address: '' });
      setNewCustomerOpen(false);
      toast.success('Customer created and selected.');
    } catch (err) {
      toast.error(err.message || 'Failed to create customer.');
    }
  };

  const saveReport = async (nextStatus = status) => {
    if (nextStatus === 'Finalized') {
      if (!customerId) {
        toast.error('Please select a customer before finalizing the report.');
        return null;
      }
      if (!samples.length || samples.every((s) => !s.tankNumber)) {
        toast.error('Add at least one tank sample with a Tank No before finalizing.');
        return null;
      }
    }

    setSaving(true);
    try {
      const custSnap = selectedCustomer
        ? {
            name: selectedCustomer.name,
            village: selectedCustomer.village,
            phone: selectedCustomer.phone,
            address: selectedCustomer.address,
          }
        : null;

      const saved = await saveReportWithSamples({
        reportId,
        reportData: {
          reportNumber,
          customerId,
          customerSnapshot: custSnap,
          analysisDate,
          status: nextStatus,
          remarks,
          createdBy: settings.operatorName || 'Lab Technician',
        },
        samples,
        revisionReason: reportId ? `Saved as ${nextStatus}` : 'Initial report creation',
        uploadedFileId,
      });

      setReportId(saved.report.id);
      setStatus(saved.report.status);
      setSamples(saved.samples);
      toast.success(`Report ${saved.report.reportNumber} saved (${nextStatus}).`);
      return saved;
    } catch (err) {
      toast.error(err.message || 'Failed to save report.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePdf = async (action = 'download') => {
    let activeReportId = reportId;
    if (!activeReportId) {
      const saved = await saveReport(status);
      if (!saved) return;
      activeReportId = saved.report.id;
    }

    const reportObj = {
      id: activeReportId,
      reportNumber,
      analysisDate,
      status,
      remarks,
      customerSnapshot: selectedCustomer,
    };

    const { blob, fileName } = generateWaterAnalysisPdf({
      report: reportObj,
      customer: selectedCustomer,
      samples,
      settings,
    });

    await saveGeneratedPdf({ reportId: activeReportId, fileName, blob });

    if (action === 'download') {
      triggerDownload(blob, fileName);
      toast.success(`Downloaded ${fileName} and saved copy to IndexedDB.`);
    } else if (action === 'print') {
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (win) {
        win.addEventListener('load', () => win.print());
      } else {
        triggerDownload(blob, fileName);
      }
    }
  };

  if (loading) return <LoadingSpinner label="Preparing water analysis report..." />;

  const cellTone = (paramKey, val) => {
    const res = evaluateParameterRange(val, ranges[paramKey]);
    if (isOutOfRange(res)) return 'border-red-300 bg-red-50 text-red-900 font-semibold';
    return 'border-brand-border bg-white';
  };

  const sourceDot = (src) => {
    if (src === 'excel') return 'bg-sky-500';
    if (src === 'calculated') return 'bg-emerald-500';
    return 'bg-transparent';
  };

  const inlinePreviewCalc = calculateWaterParameters(calcForm, {
    decimalPrecision: settings.decimalPrecision,
    formulaVersion: settings.formulaVersion || FORMULA_VERSION,
  });

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate('/history')} className="btn-secondary p-2">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-semibold text-navy">{reportNumber}</h2>
              <StatusBadge status={status} />
            </div>
            <p className="text-xs text-brand-muted">
              Royals Aqua Lab Water Analysis Report • {samples.length} tank sample(s)
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setPreviewOpen(true)} className="btn-secondary">
            <Eye className="h-4 w-4" />
            Preview
          </button>
          <button type="button" disabled={saving} onClick={() => saveReport('Draft')} className="btn-secondary">
            <Save className="h-4 w-4" />
            Save Draft
          </button>
          <button type="button" disabled={saving} onClick={() => saveReport('Finalized')} className="btn-success">
            <CheckCircle2 className="h-4 w-4" />
            Finalize
          </button>
          <button type="button" onClick={() => handleGeneratePdf('download')} className="btn-primary">
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Customer & Report Details */}
      <div className="card p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="label-text">Customer *</label>
            <div className="flex gap-2">
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="input-field flex-1"
              >
                <option value="">— Select customer —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.village} ({c.phone})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setNewCustomerOpen(true)}
                className="btn-secondary shrink-0 px-3"
                title="Add new customer"
              >
                <UserPlus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="label-text">Analysis Date *</label>
            <input
              type="date"
              value={analysisDate}
              onChange={(e) => setAnalysisDate(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Report Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field">
              <option value="Draft">Draft</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="Finalized">Finalized</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tank Samples Water Analysis Table (Basic Report.docx column order) */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border p-4">
          <div>
            <h3 className="text-sm font-semibold text-brand-text">Water Analysis Parameters</h3>
            <p className="flex items-center gap-3 text-[11px] text-brand-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Calculated
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-500" /> Excel Imported
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm border border-red-400 bg-red-100" /> Outside Optimum Range
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSamples((prev) => [...prev, makeEmptyTank(prev.length + 1)])}
            className="btn-secondary"
          >
            <Plus className="h-4 w-4" />
            Add Tank Row
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1450px] border-collapse text-center text-xs">
            <thead>
              <tr className="border-b border-brand-border bg-slate-50 font-semibold text-brand-text">
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">S.No</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Tank No</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">DOC</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Sal</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">pH</th>
                <th colSpan={3} className="border-r border-brand-border bg-[#FFC000]/80 px-2 py-1 text-black">
                  Alkalinity
                </th>
                <th colSpan={3} className="border-r border-brand-border bg-[#92D050]/80 px-2 py-1 text-black">
                  Hardness
                </th>
                <th colSpan={2} className="border-r border-brand-border bg-[#ED7D31]/90 px-2 py-1 text-white">
                  Ammonia
                </th>
                <th rowSpan={2} className="border-r border-brand-border bg-[#ED7D31]/90 px-2 py-2 text-white">No2</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Do</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Na</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">K</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">H2S</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Cl</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Fe</th>
                <th rowSpan={2} className="px-2 py-2">Actions</th>
              </tr>
              <tr className="border-b border-brand-border text-[11px] font-semibold">
                <th className="border-r border-brand-border bg-[#FFC000]/60 px-2 py-1 text-black">Total</th>
                <th className="border-r border-brand-border bg-[#FFC000]/60 px-2 py-1 text-black">CO3</th>
                <th className="border-r border-brand-border bg-[#FFC000]/60 px-2 py-1 text-black">HCO3</th>
                <th className="border-r border-brand-border bg-[#92D050]/60 px-2 py-1 text-black">Total</th>
                <th className="border-r border-brand-border bg-[#92D050]/60 px-2 py-1 text-black">Ca++</th>
                <th className="border-r border-brand-border bg-[#92D050]/60 px-2 py-1 text-black">Mg++</th>
                <th className="border-r border-brand-border bg-[#ED7D31]/75 px-2 py-1 text-white">TAN</th>
                <th className="border-r border-brand-border bg-[#ED7D31]/75 px-2 py-1 text-white">Union</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {samples.map((s, idx) => {
                const wp = s.waterParameters || {};
                const src = s.valueSources || {};
                const renderParamCell = (key, extraClass = '') => (
                  <td key={key} className={`relative border-r border-brand-border p-1 ${extraClass}`}>
                    {src[key] && src[key] !== 'manual' && (
                      <span className={`absolute right-1 top-1 h-1.5 w-1.5 rounded-full ${sourceDot(src[key])}`} />
                    )}
                    <input
                      type="number"
                      step="any"
                      value={wp[key] ?? ''}
                      onChange={(e) => updateParamField(idx, key, e.target.value)}
                      className={`w-14 rounded border px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none ${cellTone(
                        key,
                        wp[key]
                      )}`}
                    />
                  </td>
                );

                return (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="border-r border-brand-border px-2 py-2 font-medium text-brand-muted">
                      {idx + 1}
                    </td>
                    <td className="border-r border-brand-border p-1">
                      <input
                        type="text"
                        value={s.tankNumber}
                        onChange={(e) => updateTopField(idx, 'tankNumber', e.target.value)}
                        className="w-16 rounded border border-brand-border px-1.5 py-1 text-center text-xs font-semibold text-navy focus:border-brand-blue focus:outline-none"
                      />
                    </td>
                    <td className="border-r border-brand-border p-1">
                      <input
                        type="text"
                        value={s.doc ?? ''}
                        onChange={(e) => updateTopField(idx, 'doc', e.target.value)}
                        className="w-12 rounded border border-brand-border px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none"
                      />
                    </td>
                    <td className="border-r border-brand-border p-1">
                      <input
                        type="number"
                        step="any"
                        value={s.salinity ?? ''}
                        onChange={(e) => updateTopField(idx, 'salinity', e.target.value)}
                        className={`w-12 rounded border px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none ${cellTone(
                          'salinity',
                          s.salinity
                        )}`}
                      />
                    </td>
                    <td className="border-r border-brand-border p-1">
                      <input
                        type="number"
                        step="any"
                        value={s.ph ?? ''}
                        onChange={(e) => updateTopField(idx, 'ph', e.target.value)}
                        className={`w-12 rounded border px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none ${cellTone(
                          'ph',
                          s.ph
                        )}`}
                      />
                    </td>
                    {renderParamCell('alkalinityTotal')}
                    {renderParamCell('co3')}
                    {renderParamCell('hco3')}
                    {renderParamCell('hardnessTotal')}
                    {renderParamCell('ca')}
                    {renderParamCell('mg')}
                    {renderParamCell('ammoniaTan')}
                    {renderParamCell('ammoniaUnion')}
                    {renderParamCell('no2')}
                    {renderParamCell('do')}
                    {renderParamCell('na')}
                    {renderParamCell('k')}
                    {renderParamCell('h2s')}
                    {renderParamCell('cl')}
                    {renderParamCell('fe')}
                    <td className="px-2 py-1">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openInlineCalc(idx)}
                          className="rounded p-1 text-brand-blue hover:bg-sky-50"
                          title="Calculate from burette readings"
                        >
                          <Calculator className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSamples((prev) => [
                              ...prev,
                              { ...s, id: createId('smp'), tankNumber: `${s.tankNumber}-copy` },
                            ])
                          }
                          className="rounded p-1 text-slate-600 hover:bg-slate-100"
                          title="Duplicate tank row"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSamples((prev) =>
                              prev.length > 1 ? prev.filter((_, i) => i !== idx) : [makeEmptyTank(1)]
                            )
                          }
                          className="rounded p-1 text-brand-muted hover:bg-red-50 hover:text-brand-error"
                          title="Remove tank row"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {/* Optimum Range Reference Row */}
              <tr className="bg-[#FFF2CC] text-[11px] font-bold text-black">
                <td colSpan={3} className="border-r border-brand-border px-2 py-2">
                  Optimum Range
                </td>
                <td className="border-r border-brand-border px-1">{ranges.salinity ?? '5-25'}</td>
                <td className="border-r border-brand-border px-1">{ranges.ph ?? '7.5-8.5'}</td>
                <td className="border-r border-brand-border px-1">{ranges.alkalinityTotal ?? '100-300'}</td>
                <td className="border-r border-brand-border px-1">{ranges.co3 ?? '0-30'}</td>
                <td className="border-r border-brand-border px-1">{ranges.hco3 ?? '100-300'}</td>
                <td className="border-r border-brand-border px-1">{ranges.hardnessTotal ?? '300-3000'}</td>
                <td className="border-r border-brand-border px-1">{ranges.ca ?? 'Salinity'}</td>
                <td className="border-r border-brand-border px-1">{ranges.mg ?? 'Salinity'}</td>
                <td className="border-r border-brand-border px-1">{ranges.ammoniaTan ?? '< 0.5'}</td>
                <td className="border-r border-brand-border px-1">{ranges.ammoniaUnion ?? '< 0.2'}</td>
                <td className="border-r border-brand-border px-1">{ranges.no2 ?? '< 0.25'}</td>
                <td className="border-r border-brand-border bg-white px-1">{ranges.do ?? '4<'}</td>
                <td className="border-r border-brand-border px-1">{ranges.na ?? 'Salinity'}</td>
                <td className="border-r border-brand-border px-1">{ranges.k ?? 'Salinity'}</td>
                <td className="border-r border-brand-border px-1">{ranges.h2s ?? '< 0.02'}</td>
                <td className="border-r border-brand-border px-1">{ranges.cl ?? '< 0.02'}</td>
                <td className="border-r border-brand-border px-1">{ranges.fe ?? '< 0.02'}</td>
                <td className="bg-slate-50 px-1 text-brand-muted">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Remarks */}
      <div className="card p-5">
        <label className="label-text text-[#C00000]">Remarks and Recommendations</label>
        <textarea
          rows={3}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          className="input-field"
          placeholder="Enter laboratory observations, water quality comments, or recommendations..."
        />
      </div>

      {/* Quick Add Customer Modal */}
      <Modal
        open={newCustomerOpen}
        onClose={() => setNewCustomerOpen(false)}
        title="Add New Customer"
        size="md"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setNewCustomerOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="quick-customer-form" className="btn-primary">
              Create & Select
            </button>
          </>
        }
      >
        <form id="quick-customer-form" onSubmit={handleCreateQuickCustomer} className="space-y-4">
          <div>
            <label className="label-text">Name *</label>
            <input
              type="text"
              value={newCustForm.name}
              onChange={(e) => setNewCustForm((p) => ({ ...p, name: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Village *</label>
              <input
                type="text"
                value={newCustForm.village}
                onChange={(e) => setNewCustForm((p) => ({ ...p, village: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Phone *</label>
              <input
                type="text"
                value={newCustForm.phone}
                onChange={(e) => setNewCustForm((p) => ({ ...p, phone: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-text">Address</label>
            <input
              type="text"
              value={newCustForm.address}
              onChange={(e) => setNewCustForm((p) => ({ ...p, address: e.target.value }))}
              className="input-field"
            />
          </div>
        </form>
      </Modal>

      {/* Inline Burette Calculator Modal */}
      <Modal
        open={calcTargetIdx !== null}
        onClose={() => setCalcTargetIdx(null)}
        title={`Burette Calculator — Tank ${calcTargetIdx !== null ? samples[calcTargetIdx]?.tankNumber : ''}`}
        subtitle={`Uses verified formulas (${settings.formulaVersion || FORMULA_VERSION})`}
        size="lg"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setCalcTargetIdx(null)}>
              Cancel
            </button>
            <button type="button" className="btn-success" onClick={applyInlineCalc}>
              Apply to Tank Row
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
              Burette & Probe Readings
            </h4>
            {[
              ['co3Reading', 'CO3 Burette Reading (TV)'],
              ['hco3Reading', 'HCO3 Burette Reading (TV)'],
              ['totalHardnessReading', 'Total Hardness Reading (TV)'],
              ['caHardnessReading', 'Calcium Hardness Reading (TV)'],
              ['tan', 'TAN (ppm)'],
              ['ph', 'pH'],
              ['temperature', 'Temperature (°C)'],
            ].map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <label className="text-xs font-medium text-brand-text">{label}</label>
                <input
                  type="number"
                  step="any"
                  value={calcForm[key]}
                  onChange={(e) => setCalcForm((p) => ({ ...p, [key]: e.target.value }))}
                  className="input-field w-28 py-1.5 text-right"
                />
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-brand-border bg-slate-50 p-4">
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-navy">
              Live Calculated Preview
            </h4>
            <div className="space-y-2 text-sm">
              {[
                ['CO3 (ppm)', inlinePreviewCalc.rounded.co3],
                ['HCO3 (ppm)', inlinePreviewCalc.rounded.hco3],
                ['Total Alkalinity (ppm)', inlinePreviewCalc.rounded.alkalinityTotal],
                ['Total Hardness (ppm)', inlinePreviewCalc.rounded.hardnessTotal],
                ['Ca Hardness (ppm)', inlinePreviewCalc.rounded.caHardness],
                ['Ca++ (ppm)', inlinePreviewCalc.rounded.ca],
                ['Mg Hardness (ppm)', inlinePreviewCalc.rounded.mgHardness],
                ['Mg++ (ppm)', inlinePreviewCalc.rounded.mg],
                ['UIA %', inlinePreviewCalc.rounded.uiaPercent !== null ? `${inlinePreviewCalc.rounded.uiaPercent}%` : null],
                ['Unionised Ammonia (ppm)', inlinePreviewCalc.rounded.ammoniaUnion],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between border-b border-brand-border/70 pb-1">
                  <span className="text-xs text-brand-muted">{label}</span>
                  <span className="text-xs font-bold text-navy">{val ?? '—'}</span>
                </div>
              ))}
            </div>
            {inlinePreviewCalc.warnings.length > 0 && (
              <p className="mt-3 text-[11px] text-amber-800">{inlinePreviewCalc.warnings[0]}</p>
            )}
          </div>
        </div>
      </Modal>

      {/* Full Report Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Water Analysis Report Preview"
        subtitle="A4 Landscape preview matching Basic Report.docx"
        size="full"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setPreviewOpen(false)}>
              Close
            </button>
            <button type="button" className="btn-secondary" onClick={() => handleGeneratePdf('print')}>
              <Printer className="h-4 w-4" />
              Print PDF
            </button>
            <button type="button" className="btn-primary" onClick={() => handleGeneratePdf('download')}>
              <Download className="h-4 w-4" />
              Download PDF
            </button>
          </>
        }
      >
        <ReportPreview
          report={{ reportNumber, analysisDate, remarks, customerSnapshot: selectedCustomer }}
          customer={selectedCustomer}
          samples={samples}
          settings={settings}
        />
      </Modal>
    </div>
  );
}
