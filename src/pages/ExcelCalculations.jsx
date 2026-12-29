import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Upload,
  FileSpreadsheet,
  Calculator,
  Trash2,
  Plus,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Info,
  Save,
} from 'lucide-react';
import {
  MAPPABLE_FIELDS,
  parseExcelWorkbook,
  extractSheetRows,
  isCalculSheet,
  extractFromCalculSheet,
  computeMappedRows,
  storeUploadedWorkbook,
} from '../services/excelService.js';
import { calculateWaterParameters } from '../calculations/waterParameters.js';
import { FORMULA_VERSION } from '../calculations/calculationUtils.js';
import { formatFileSize } from '../utils/format.js';
import { useSettings } from '../hooks/useSettings.jsx';
import { useToast } from '../hooks/useToast.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';

function makeBlankManualRow(index = 1) {
  return {
    id: `mrow_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    tankNumber: String(index),
    temperature: '',
    ph: '',
    co3Reading: '',
    hco3Reading: '',
    totalHardnessReading: '',
    caHardnessReading: '',
    tan: '',
  };
}

export default function ExcelCalculations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { settings, updateSettings } = useSettings();
  const toast = useToast();

  const initialMode = searchParams.get('mode') === 'manual' ? 'manual' : 'upload';
  const [mode, setMode] = useState(initialMode);

  // Mode A: Excel Upload state
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [storedFileId, setStoredFileId] = useState(null);
  const [workbook, setWorkbook] = useState(null);
  const [sheetNames, setSheetNames] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [startRow, setStartRow] = useState(3);
  const [mapping, setMapping] = useState(settings.excelColumnMapping || {});
  const [selectedRowNums, setSelectedRowNums] = useState(new Set());
  const [auditItem, setAuditItem] = useState(null);

  // Mode B: Manual Entry Grid state
  const [manualRows, setManualRows] = useState([
    makeBlankManualRow(1),
    makeBlankManualRow(2),
    makeBlankManualRow(3),
  ]);

  const switchMode = (next) => {
    setMode(next);
    setSearchParams({ mode: next });
  };

  const handleFile = async (selectedFile) => {
    if (!selectedFile) return;
    try {
      const wb = await parseExcelWorkbook(selectedFile);
      const saved = await storeUploadedWorkbook({ file: selectedFile });
      setFile(selectedFile);
      setStoredFileId(saved.id);
      setWorkbook(wb);
      setSheetNames(wb.SheetNames);
      const defaultSheet = wb.SheetNames[0];
      setSelectedSheet(defaultSheet);
      setSelectedRowNums(new Set());
      toast.success(`Loaded "${selectedFile.name}" (${wb.SheetNames.length} worksheets).`);
    } catch (err) {
      toast.error(err.message || 'Failed to parse Excel workbook.');
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    setStoredFileId(null);
    setWorkbook(null);
    setSheetNames([]);
    setSelectedSheet('');
    setSelectedRowNums(new Set());
  };

  const sheetData = useMemo(() => {
    if (!workbook || !selectedSheet) return { columns: [], rows: [], totalCols: 0 };
    return extractSheetRows(workbook, selectedSheet, 26);
  }, [workbook, selectedSheet]);

  const calcOptions = useMemo(
    () => ({
      decimalPrecision: settings.decimalPrecision,
      formulaVersion: settings.formulaVersion || FORMULA_VERSION,
    }),
    [settings.decimalPrecision, settings.formulaVersion]
  );

  const excelCalculatedRows = useMemo(() => {
    if (!workbook || !selectedSheet) return [];
    if (isCalculSheet(selectedSheet)) {
      return extractFromCalculSheet(workbook, selectedSheet, calcOptions);
    }
    return computeMappedRows(sheetData.rows, mapping, Number(startRow) || 3, calcOptions);
  }, [workbook, selectedSheet, sheetData.rows, mapping, startRow, calcOptions]);

  const saveMapping = async () => {
    await updateSettings({ excelColumnMapping: mapping });
    toast.success('Column mapping saved for future Excel uploads.');
  };

  const toggleSelectRow = (rowNum) => {
    setSelectedRowNums((prev) => {
      const next = new Set(prev);
      if (next.has(rowNum)) next.delete(rowNum);
      else next.add(rowNum);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedRowNums.size === excelCalculatedRows.length) {
      setSelectedRowNums(new Set());
    } else {
      setSelectedRowNums(new Set(excelCalculatedRows.map((r) => r.rowNumber)));
    }
  };

  const importRowsToReport = (rowsToImport, sourceType) => {
    if (!rowsToImport.length) {
      toast.warning('Select at least one calculated row to import.');
      return;
    }
    const payload = rowsToImport.map((r) => ({
      tankNumber: r.tankNumber || '',
      temperature: r.rawInputs?.temperature ?? '',
      ph: r.rawInputs?.ph ?? '',
      salinity: r.manualExtras?.salinity ?? '',
      no2: r.manualExtras?.no2 ?? '',
      do: r.manualExtras?.do ?? '',
      tan: r.rawInputs?.tan ?? '',
      inputReadings: r.rawInputs || {},
      calculation: r.calculation,
      sourceType,
    }));

    navigate('/new-analysis', {
      state: {
        importedSamples: payload,
        uploadedFileId: sourceType === 'excel' ? storedFileId : null,
      },
    });
    toast.success(`Prepared ${payload.length} sample(s) for the Water Analysis Report.`);
  };

  // Manual row calculations
  const manualCalculated = useMemo(
    () =>
      manualRows.map((row) => ({
        rowNumber: row.id,
        tankNumber: row.tankNumber,
        rawInputs: {
          co3Reading: row.co3Reading,
          hco3Reading: row.hco3Reading,
          totalHardnessReading: row.totalHardnessReading,
          caHardnessReading: row.caHardnessReading,
          tan: row.tan,
          ph: row.ph,
          temperature: row.temperature,
        },
        manualExtras: {},
        calculation: calculateWaterParameters(row, calcOptions),
      })),
    [manualRows, calcOptions]
  );

  const updateManualCell = (id, field, value) => {
    setManualRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleManualKeyDown = (e, rowIdx, colIdx) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextEl = document.querySelector(`[data-grid-cell="${rowIdx + 1}-${colIdx}"]`);
      if (nextEl) {
        nextEl.focus();
      } else if (rowIdx === manualRows.length - 1) {
        setManualRows((prev) => [...prev, makeBlankManualRow(prev.length + 1)]);
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Laboratory Calculation Workspace</h2>
          <p className="text-xs text-brand-muted">
            Both Excel Upload and Manual Entry use the exact same verified calculation engine ({calcOptions.formulaVersion}).
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-brand-border bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => switchMode('upload')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
              mode === 'upload' ? 'bg-brand-blue text-white' : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel Upload
          </button>
          <button
            type="button"
            onClick={() => switchMode('manual')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
              mode === 'manual' ? 'bg-brand-blue text-white' : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            <Calculator className="h-4 w-4" />
            Manual Burette Entry
          </button>
        </div>
      </div>

      {/* MODE A: EXCEL UPLOAD */}
      {mode === 'upload' && (
        <div className="space-y-5">
          {!file ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`card flex flex-col items-center justify-center border-2 border-dashed px-6 py-14 text-center transition ${
                dragActive ? 'border-brand-blue bg-sky-50/50' : 'border-brand-border bg-white'
              }`}
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-brand-green">
                <Upload className="h-6 w-6" />
              </div>
              <h3 className="text-base font-semibold text-navy">Upload Calculations Workbook</h3>
              <p className="mt-1 max-w-md text-xs text-brand-muted">
                Drag and drop your <strong>.xlsx</strong> or <strong>.xls</strong> file here. Original files are processed locally and archived in IndexedDB.
              </p>
              <label className="btn-primary mt-5 cursor-pointer">
                <Upload className="h-4 w-4" />
                Browse Excel File
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </label>
            </div>
          ) : (
            <>
              {/* File info & Worksheet selection */}
              <div className="card p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-brand-green">
                      <FileSpreadsheet className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-navy">{file.name}</div>
                      <div className="text-xs text-brand-muted">
                        {formatFileSize(file.size)} • {sheetNames.length} worksheet(s) • Saved to IndexedDB
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedSheet}
                      onChange={(e) => {
                        setSelectedSheet(e.target.value);
                        setSelectedRowNums(new Set());
                      }}
                      className="input-field w-48"
                    >
                      {sheetNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                    {!isCalculSheet(selectedSheet) && (
                      <div className="flex items-center gap-1.5 text-xs text-brand-muted">
                        <span>Start row:</span>
                        <input
                          type="number"
                          min={1}
                          value={startRow}
                          onChange={(e) => setStartRow(Number(e.target.value) || 1)}
                          className="input-field w-16 py-1.5 text-center"
                        />
                      </div>
                    )}
                    <button type="button" onClick={handleRemoveFile} className="btn-secondary text-brand-error">
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>

              {/* Column mapping (for multi-row sheets) */}
              {!isCalculSheet(selectedSheet) ? (
                <div className="card p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-brand-text">Column Mapping</h3>
                      <p className="text-xs text-brand-muted">
                        Match Excel column letters to burette reading fields. Defaults match Calculations.xlsx.
                      </p>
                    </div>
                    <button type="button" onClick={saveMapping} className="btn-secondary py-1.5 text-xs">
                      <Save className="h-3.5 w-3.5" />
                      Save Mapping
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {MAPPABLE_FIELDS.map((field) => (
                      <div key={field.key}>
                        <label className="mb-1 block text-[11px] font-medium text-brand-muted">
                          {field.label}
                        </label>
                        <select
                          value={mapping[field.key] || ''}
                          onChange={(e) =>
                            setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                          }
                          className="input-field py-1.5 text-xs"
                        >
                          <option value="">— Not mapped —</option>
                          {sheetData.columns.map((col) => (
                            <option key={col.letter} value={col.letter}>
                              {col.letter}: {col.label.slice(0, 22)}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-green" />
                  <span>
                    Detected the single-sample <strong>Calcul.</strong> worksheet layout — reading cells F2 (CO3), I2 (HCO3), F10 (TH), I10 (CaH), C18 (TAN), F18 (pH), and F19 (Temp) automatically.
                  </span>
                </div>
              )}

              {/* Calculated Results Table */}
              <div className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border p-4">
                  <div>
                    <h3 className="text-sm font-semibold text-brand-text">
                      Calculated Results ({excelCalculatedRows.length} sample row{excelCalculatedRows.length === 1 ? '' : 's'})
                    </h3>
                    <p className="text-xs text-brand-muted">
                      Verify outputs below, select rows, and import directly into a new Water Analysis Report.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const rowsToUse =
                        selectedRowNums.size > 0
                          ? excelCalculatedRows.filter((r) => selectedRowNums.has(r.rowNumber))
                          : excelCalculatedRows;
                      importRowsToReport(rowsToUse, 'excel');
                    }}
                    disabled={excelCalculatedRows.length === 0}
                    className="btn-success"
                  >
                    <ArrowRight className="h-4 w-4" />
                    Import {selectedRowNums.size > 0 ? `${selectedRowNums.size} Selected` : 'All'} to Report
                  </button>
                </div>

                {excelCalculatedRows.length === 0 ? (
                  <div className="p-8 text-center text-sm text-brand-muted">
                    No rows with numeric burette readings were detected in worksheet <strong>{selectedSheet}</strong>. Adjust the start row or column mapping above.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[960px] text-center text-xs">
                      <thead className="border-b border-brand-border bg-slate-50 font-semibold text-brand-muted">
                        <tr>
                          <th className="px-3 py-2.5">
                            <input
                              type="checkbox"
                              checked={selectedRowNums.size === excelCalculatedRows.length && excelCalculatedRows.length > 0}
                              onChange={toggleSelectAll}
                            />
                          </th>
                          <th className="px-2 py-2.5">Row</th>
                          <th className="px-2 py-2.5">Tank</th>
                          <th className="px-2 py-2.5">Temp</th>
                          <th className="px-2 py-2.5">pH</th>
                          <th className="bg-amber-50 px-2 py-2.5 text-amber-900">CO3</th>
                          <th className="bg-amber-50 px-2 py-2.5 text-amber-900">HCO3</th>
                          <th className="bg-amber-100/70 px-2 py-2.5 text-amber-950">T.Alk</th>
                          <th className="bg-emerald-50 px-2 py-2.5 text-emerald-900">T.Hard</th>
                          <th className="bg-emerald-50 px-2 py-2.5 text-emerald-900">Ca++</th>
                          <th className="bg-emerald-50 px-2 py-2.5 text-emerald-900">Mg++</th>
                          <th className="bg-orange-50 px-2 py-2.5 text-orange-900">TAN</th>
                          <th className="bg-orange-100/70 px-2 py-2.5 text-orange-950">UIA</th>
                          <th className="px-2 py-2.5">Audit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border">
                        {excelCalculatedRows.map((item) => {
                          const { rounded, warnings, errors } = item.calculation;
                          const hasIssue = warnings.length > 0 || errors.length > 0;
                          return (
                            <tr key={item.rowNumber} className="hover:bg-slate-50/70">
                              <td className="px-3 py-2">
                                <input
                                  type="checkbox"
                                  checked={selectedRowNums.has(item.rowNumber)}
                                  onChange={() => toggleSelectRow(item.rowNumber)}
                                />
                              </td>
                              <td className="px-2 py-2 text-brand-muted">{item.rowNumber}</td>
                              <td className="px-2 py-2">
                                <span className="font-semibold text-navy">{item.tankNumber}</span>
                              </td>
                              <td className="px-2 py-2">{item.rawInputs.temperature ?? ''}</td>
                              <td className="px-2 py-2">{item.rawInputs.ph ?? ''}</td>
                              <td className="bg-amber-50/30 px-2 py-2 font-medium">{rounded.co3 ?? '—'}</td>
                              <td className="bg-amber-50/30 px-2 py-2 font-medium">{rounded.hco3 ?? '—'}</td>
                              <td className="bg-amber-50/60 px-2 py-2 font-bold text-amber-950">
                                {rounded.alkalinityTotal ?? '—'}
                              </td>
                              <td className="bg-emerald-50/30 px-2 py-2 font-bold text-emerald-950">
                                {rounded.hardnessTotal ?? '—'}
                              </td>
                              <td className="bg-emerald-50/30 px-2 py-2 font-medium">{rounded.ca ?? '—'}</td>
                              <td className="bg-emerald-50/30 px-2 py-2 font-medium">{rounded.mg ?? '—'}</td>
                              <td className="bg-orange-50/30 px-2 py-2">{item.rawInputs.tan ?? '—'}</td>
                              <td className="bg-orange-50/60 px-2 py-2 font-bold text-orange-950">
                                {rounded.ammoniaUnion ?? '—'}
                              </td>
                              <td className="px-2 py-2">
                                <button
                                  type="button"
                                  onClick={() => setAuditItem(item)}
                                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                                    hasIssue
                                      ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  }`}
                                >
                                  {hasIssue ? <AlertTriangle className="h-3 w-3" /> : <Info className="h-3 w-3" />}
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* MODE B: MANUAL BURETTE ENTRY */}
      {mode === 'manual' && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border p-4">
            <div>
              <h3 className="text-sm font-semibold text-brand-text">Manual Burette Entry Grid</h3>
              <p className="text-xs text-brand-muted">
                Enter raw titration burette readings below for instant recalculation. Press Tab or Enter to navigate.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setManualRows((prev) => [...prev, makeBlankManualRow(prev.length + 1)])}
                className="btn-secondary"
              >
                <Plus className="h-4 w-4" />
                Add Row
              </button>
              <button
                type="button"
                onClick={() => setManualRows([makeBlankManualRow(1)])}
                className="btn-secondary"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  const nonEmpty = manualCalculated.filter(
                    (c) =>
                      c.calculation.rounded.alkalinityTotal !== null ||
                      c.calculation.rounded.hardnessTotal !== null ||
                      c.calculation.rounded.ammoniaUnion !== null ||
                      c.rawInputs.ph !== '' ||
                      c.rawInputs.tan !== ''
                  );
                  importRowsToReport(nonEmpty, 'manual');
                }}
                className="btn-success"
              >
                <ArrowRight className="h-4 w-4" />
                Send to Report
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1160px] text-center text-xs">
              <thead className="border-b border-brand-border bg-slate-50 font-semibold text-brand-muted">
                <tr>
                  <th className="px-2 py-2.5">Tank</th>
                  <th className="px-2 py-2.5">Temp (°C)</th>
                  <th className="px-2 py-2.5">pH</th>
                  <th className="bg-amber-50 px-2 py-2.5 text-amber-900">CO3 TV</th>
                  <th className="bg-amber-50 px-2 py-2.5 text-amber-900">HCO3 TV</th>
                  <th className="bg-emerald-50 px-2 py-2.5 text-emerald-900">T.Hard TV</th>
                  <th className="bg-emerald-50 px-2 py-2.5 text-emerald-900">CaH TV</th>
                  <th className="bg-orange-50 px-2 py-2.5 text-orange-900">TAN</th>
                  <th className="border-l border-brand-border bg-slate-100 px-2 py-2.5 text-navy">CO3</th>
                  <th className="bg-slate-100 px-2 py-2.5 text-navy">HCO3</th>
                  <th className="bg-slate-100 px-2 py-2.5 text-navy">T.Alk</th>
                  <th className="bg-slate-100 px-2 py-2.5 text-navy">T.Hard</th>
                  <th className="bg-slate-100 px-2 py-2.5 text-navy">Ca++</th>
                  <th className="bg-slate-100 px-2 py-2.5 text-navy">Mg++</th>
                  <th className="bg-slate-100 px-2 py-2.5 text-navy">UIA %</th>
                  <th className="bg-slate-100 px-2 py-2.5 text-navy">UIA ppm</th>
                  <th className="px-2 py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {manualRows.map((row, rowIdx) => {
                  const calc = manualCalculated[rowIdx].calculation;
                  const { rounded, warnings, errors } = calc;
                  const inputFields = [
                    'tankNumber',
                    'temperature',
                    'ph',
                    'co3Reading',
                    'hco3Reading',
                    'totalHardnessReading',
                    'caHardnessReading',
                    'tan',
                  ];
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/50">
                      {inputFields.map((field, colIdx) => (
                        <td key={field} className="px-1.5 py-2">
                          <input
                            type={field === 'tankNumber' ? 'text' : 'number'}
                            step="any"
                            data-grid-cell={`${rowIdx}-${colIdx}`}
                            value={row[field]}
                            onChange={(e) => updateManualCell(row.id, field, e.target.value)}
                            onKeyDown={(e) => handleManualKeyDown(e, rowIdx, colIdx)}
                            className={`w-16 rounded border px-1.5 py-1 text-center text-xs focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue ${
                              errors.length > 0 && field !== 'tankNumber'
                                ? 'border-red-300 bg-red-50'
                                : 'border-brand-border bg-white'
                            }`}
                          />
                        </td>
                      ))}
                      <td className="border-l border-brand-border bg-slate-50/70 px-2 py-2 font-medium text-brand-text">
                        {rounded.co3 ?? '—'}
                      </td>
                      <td className="bg-slate-50/70 px-2 py-2 font-medium text-brand-text">
                        {rounded.hco3 ?? '—'}
                      </td>
                      <td className="bg-slate-50/70 px-2 py-2 font-bold text-navy">
                        {rounded.alkalinityTotal ?? '—'}
                      </td>
                      <td className="bg-slate-50/70 px-2 py-2 font-bold text-navy">
                        {rounded.hardnessTotal ?? '—'}
                      </td>
                      <td className="bg-slate-50/70 px-2 py-2 font-medium text-brand-text">
                        {rounded.ca ?? '—'}
                      </td>
                      <td className="bg-slate-50/70 px-2 py-2 font-medium text-brand-text">
                        {rounded.mg ?? '—'}
                      </td>
                      <td className="bg-slate-50/70 px-2 py-2 text-brand-muted">
                        {rounded.uiaPercent !== null ? `${rounded.uiaPercent}%` : '—'}
                      </td>
                      <td className="bg-slate-50/70 px-2 py-2 font-bold text-brand-green">
                        {rounded.ammoniaUnion ?? '—'}
                      </td>
                      <td className="px-2 py-2">
                        <div className="inline-flex items-center gap-1">
                          {(warnings.length > 0 || errors.length > 0) && (
                            <button
                              type="button"
                              onClick={() => setAuditItem(manualCalculated[rowIdx])}
                              className="rounded p-1 text-amber-600 hover:bg-amber-50"
                              title={[...errors, ...warnings].join(' | ')}
                            >
                              <AlertTriangle className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setManualRows((prev) =>
                                prev.length > 1 ? prev.filter((r) => r.id !== row.id) : [makeBlankManualRow(1)]
                              )
                            }
                            className="rounded p-1 text-brand-muted hover:bg-red-50 hover:text-brand-error"
                            title="Remove row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Calculation Audit Modal */}
      <Modal
        open={Boolean(auditItem)}
        onClose={() => setAuditItem(null)}
        title={`Calculation Audit — Tank ${auditItem?.tankNumber || ''}`}
        subtitle={`Formula version: ${auditItem?.calculation?.formulaVersion || FORMULA_VERSION}`}
        size="md"
        footer={
          <button type="button" className="btn-secondary" onClick={() => setAuditItem(null)}>
            Close
          </button>
        }
      >
        {auditItem && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-brand-muted">Calculated at:</span>
              <span className="font-medium">{auditItem.calculation.calculatedAt}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-brand-muted">Input source:</span>
              <StatusBadge status={mode === 'upload' ? 'excel' : 'manual'} label={mode === 'upload' ? 'Excel Imported' : 'Manual Entry'} />
            </div>

            {auditItem.calculation.errors.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">
                <div className="font-semibold">Errors</div>
                <ul className="mt-1 list-disc pl-4">
                  {auditItem.calculation.errors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}

            {auditItem.calculation.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                <div className="font-semibold">Warnings</div>
                <ul className="mt-1 list-disc pl-4">
                  {auditItem.calculation.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-brand-border bg-slate-50 p-3">
                <div className="mb-2 font-semibold text-navy">Raw Inputs</div>
                <pre className="whitespace-pre-wrap font-mono text-[11px] text-brand-text">
                  {JSON.stringify(auditItem.calculation.inputs, null, 2)}
                </pre>
              </div>
              <div className="rounded-lg border border-brand-border bg-emerald-50/40 p-3">
                <div className="mb-2 font-semibold text-brand-green">Rounded Outputs</div>
                <pre className="whitespace-pre-wrap font-mono text-[11px] text-brand-text">
                  {JSON.stringify(auditItem.calculation.rounded, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
