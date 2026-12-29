import React, { useMemo, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Calculator,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  DEFAULT_EXCEL_MAPPING,
  MAPPABLE_FIELDS,
  parseExcelWorkbook,
  extractSheetRows,
  isCalculSheet,
  extractFromCalculSheet,
  computeMappedRows,
} from '../../services/excelService.js';
import { calculateWaterParameters } from '../../calculations/waterParameters.js';
import { createId } from '../../utils/id.js';
import { useToast } from '../../hooks/useToast.jsx';

export function makeEmptySample(index = 1) {
  return {
    id: createId('smp'),
    tankNumber: String(index),
    doc: '',
    salinity: '',
    ph: '',
    temperature: '',
    rawInputs: {
      co3Reading: '',
      hco3Reading: '',
      totalHardnessReading: '',
      caHardnessReading: '',
      tan: '',
      ph: '',
      temperature: '',
    },
    manualExtras: {
      no2: '',
      do: '',
      na: '',
      k: '',
      h2s: '',
      cl: '',
      fe: '',
    },
    sourceType: 'manual',
  };
}

function buildSampleRecord({
  id,
  tankNumber,
  doc = '',
  salinity = '',
  rawInputs = {},
  manualExtras = {},
  sourceType = 'manual',
}) {
  const calc = calculateWaterParameters(rawInputs);
  return {
    id: id || createId('smp'),
    tankNumber: String(tankNumber || ''),
    doc,
    salinity,
    ph: rawInputs.ph ?? '',
    temperature: rawInputs.temperature ?? '',
    rawInputs: {
      co3Reading: rawInputs.co3Reading ?? '',
      hco3Reading: rawInputs.hco3Reading ?? '',
      totalHardnessReading: rawInputs.totalHardnessReading ?? '',
      caHardnessReading: rawInputs.caHardnessReading ?? '',
      tan: rawInputs.tan ?? '',
      ph: rawInputs.ph ?? '',
      temperature: rawInputs.temperature ?? '',
    },
    results: {
      alkalinityTotal: calc.rounded.alkalinityTotal ?? '',
      co3: calc.rounded.co3 ?? '',
      hco3: calc.rounded.hco3 ?? '',
      hardnessTotal: calc.rounded.hardnessTotal ?? '',
      ca: calc.rounded.ca ?? '',
      mg: calc.rounded.mg ?? '',
      ammoniaTan: rawInputs.tan ?? '',
      ammoniaUnion: calc.rounded.ammoniaUnion ?? '',
      no2: manualExtras.no2 ?? '',
      do: manualExtras.do ?? '',
      na: manualExtras.na ?? '',
      k: manualExtras.k ?? '',
      h2s: manualExtras.h2s ?? '',
      cl: manualExtras.cl ?? '',
      fe: manualExtras.fe ?? '',
    },
    calculation: calc,
    sourceType,
    editedFields: {},
  };
}

export default function StepReadings({ initialSamples = [], onBack, onCalculateNext }) {
  const toast = useToast();
  const [mode, setMode] = useState('manual');

  // Manual entry rows (preserved in React memory)
  const [manualRows, setManualRows] = useState(() => {
    if (initialSamples.length > 0) {
      return initialSamples.map((s) => ({
        id: s.id,
        tankNumber: s.tankNumber ?? '',
        doc: s.doc ?? '',
        salinity: s.salinity ?? '',
        ph: s.rawInputs?.ph ?? s.ph ?? '',
        temperature: s.rawInputs?.temperature ?? s.temperature ?? '',
        co3Reading: s.rawInputs?.co3Reading ?? '',
        hco3Reading: s.rawInputs?.hco3Reading ?? '',
        totalHardnessReading: s.rawInputs?.totalHardnessReading ?? '',
        caHardnessReading: s.rawInputs?.caHardnessReading ?? '',
        tan: s.rawInputs?.tan ?? '',
        no2: s.results?.no2 ?? '',
        do: s.results?.do ?? '',
        na: s.results?.na ?? '',
        k: s.results?.k ?? '',
        h2s: s.results?.h2s ?? '',
        cl: s.results?.cl ?? '',
        fe: s.results?.fe ?? '',
      }));
    }
    return [
      {
        id: createId('row'),
        tankNumber: '1',
        doc: '',
        salinity: '',
        temperature: '',
        ph: '',
        co3Reading: '',
        hco3Reading: '',
        totalHardnessReading: '',
        caHardnessReading: '',
        tan: '',
        no2: '',
        do: '',
        na: '',
        k: '',
        h2s: '',
        cl: '',
        fe: '',
      },
    ];
  });

  // Excel upload state (memory only — never saved)
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');
  const [workbook, setWorkbook] = useState(null);
  const [sheetNames, setSheetNames] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [startRow, setStartRow] = useState(3);
  const [mapping, setMapping] = useState({ ...DEFAULT_EXCEL_MAPPING });
  const [selectedRows, setSelectedRows] = useState(new Set());

  const handleExcelFile = async (file) => {
    if (!file) return;
    try {
      const wb = await parseExcelWorkbook(file);
      setFileName(file.name);
      setWorkbook(wb);
      setSheetNames(wb.SheetNames);
      setSelectedSheet(wb.SheetNames[0]);
      setSelectedRows(new Set());
      toast.success(`Read "${file.name}" (${wb.SheetNames.length} worksheet(s)) in memory.`);
    } catch (err) {
      toast.error(err.message || 'Could not read Excel file.');
    }
  };

  const sheetData = useMemo(() => {
    if (!workbook || !selectedSheet) return { columns: [], rows: [] };
    return extractSheetRows(workbook, selectedSheet, 26);
  }, [workbook, selectedSheet]);

  const excelParsedRows = useMemo(() => {
    if (!workbook || !selectedSheet) return [];
    if (isCalculSheet(selectedSheet)) {
      return extractFromCalculSheet(workbook, selectedSheet);
    }
    return computeMappedRows(sheetData.rows, mapping, Number(startRow) || 3);
  }, [workbook, selectedSheet, sheetData.rows, mapping, startRow]);

  const toggleExcelRow = (rowNum) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(rowNum)) next.delete(rowNum);
      else next.add(rowNum);
      return next;
    });
  };

  const updateManualCell = (id, field, val) => {
    setManualRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };

  const addManualRow = () => {
    setManualRows((prev) => [
      ...prev,
      {
        id: createId('row'),
        tankNumber: String(prev.length + 1),
        doc: '',
        salinity: '',
        temperature: '',
        ph: '',
        co3Reading: '',
        hco3Reading: '',
        totalHardnessReading: '',
        caHardnessReading: '',
        tan: '',
        no2: '',
        do: '',
        na: '',
        k: '',
        h2s: '',
        cl: '',
        fe: '',
      },
    ]);
  };

  const handleContinueManual = () => {
    const records = manualRows.map((row, idx) =>
      buildSampleRecord({
        id: row.id,
        tankNumber: row.tankNumber || String(idx + 1),
        doc: row.doc,
        salinity: row.salinity,
        rawInputs: {
          temperature: row.temperature,
          ph: row.ph,
          co3Reading: row.co3Reading,
          hco3Reading: row.hco3Reading,
          totalHardnessReading: row.totalHardnessReading,
          caHardnessReading: row.caHardnessReading,
          tan: row.tan,
        },
        manualExtras: {
          no2: row.no2,
          do: row.do,
          na: row.na,
          k: row.k,
          h2s: row.h2s,
          cl: row.cl,
          fe: row.fe,
        },
        sourceType: 'manual',
      })
    );

    const hasAnyError = records.some((r) => r.calculation.errors.length > 0);
    if (hasAnyError) {
      toast.error('Please fix invalid or negative burette readings before continuing.');
      return;
    }

    onCalculateNext(records);
  };

  const handleContinueExcel = () => {
    if (excelParsedRows.length === 0) {
      toast.warning('No valid sample rows detected. Adjust worksheet, start row, or column mapping.');
      return;
    }
    const chosen =
      selectedRows.size > 0
        ? excelParsedRows.filter((r) => selectedRows.has(r.rowNumber))
        : excelParsedRows;

    const records = chosen.map((r, idx) =>
      buildSampleRecord({
        tankNumber: r.tankNumber || String(idx + 1),
        salinity: r.manualExtras?.salinity ?? '',
        rawInputs: r.rawInputs,
        manualExtras: {
          no2: r.manualExtras?.no2 ?? '',
          do: r.manualExtras?.do ?? '',
        },
        sourceType: 'excel',
      })
    );

    onCalculateNext(records);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Enter or Upload Water Readings</h2>
          <p className="text-xs text-brand-muted">
            Original burette readings are preserved separately from calculated values. Blank cells stay blank (never converted to 0).
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-brand-border bg-white p-1">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
              mode === 'manual' ? 'bg-navy text-white' : 'text-brand-muted hover:text-navy'
            }`}
          >
            <Calculator className="h-4 w-4" />
            Manual Entry
          </button>
          <button
            type="button"
            onClick={() => setMode('excel')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
              mode === 'excel' ? 'bg-navy text-white' : 'text-brand-muted hover:text-navy'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel Upload
          </button>
        </div>
      </div>

      {/* MANUAL ENTRY MODE */}
      {mode === 'manual' && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
              Tank Samples ({manualRows.length})
            </span>
            <button type="button" onClick={addManualRow} className="btn-secondary py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              Add Tank Row
            </button>
          </div>

          {/* Desktop / Tablet spreadsheet table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1200px] border-collapse text-center text-xs">
              <thead>
                <tr className="border-b border-brand-border bg-[#f1e5e5]/70 font-semibold text-navy">
                  <th className="border-r border-brand-border px-2 py-2.5">Tank No</th>
                  <th className="border-r border-brand-border px-2 py-2.5">DOC</th>
                  <th className="border-r border-brand-border px-2 py-2.5">Sal</th>
                  <th className="border-r border-brand-border px-2 py-2.5">Temp (°C)</th>
                  <th className="border-r border-brand-border px-2 py-2.5">pH</th>
                  <th className="border-r border-brand-border bg-[#f6ebd3] px-2 py-2.5 text-[#5c3d00]">CO3 TV</th>
                  <th className="border-r border-brand-border bg-[#f6ebd3] px-2 py-2.5 text-[#5c3d00]">HCO3 TV</th>
                  <th className="border-r border-brand-border bg-[#e8f0e4] px-2 py-2.5 text-[#224716]">TH TV</th>
                  <th className="border-r border-brand-border bg-[#e8f0e4] px-2 py-2.5 text-[#224716]">CaH TV</th>
                  <th className="border-r border-brand-border bg-[#f6e6dc] px-2 py-2.5 text-[#6b3413]">TAN</th>
                  <th className="border-r border-brand-border px-2 py-2.5">No2</th>
                  <th className="border-r border-brand-border px-2 py-2.5">Do</th>
                  <th className="border-r border-brand-border px-2 py-2.5">Na</th>
                  <th className="border-r border-brand-border px-2 py-2.5">K</th>
                  <th className="border-r border-brand-border px-2 py-2.5">H2S</th>
                  <th className="border-r border-brand-border px-2 py-2.5">Cl</th>
                  <th className="border-r border-brand-border px-2 py-2.5">Fe</th>
                  <th className="px-2 py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {manualRows.map((row) => (
                  <tr key={row.id}>
                    {[
                      ['tankNumber', 'text', 'w-16'],
                      ['doc', 'text', 'w-12'],
                      ['salinity', 'number', 'w-14'],
                      ['temperature', 'number', 'w-14'],
                      ['ph', 'number', 'w-14'],
                      ['co3Reading', 'number', 'w-14'],
                      ['hco3Reading', 'number', 'w-14'],
                      ['totalHardnessReading', 'number', 'w-14'],
                      ['caHardnessReading', 'number', 'w-14'],
                      ['tan', 'number', 'w-14'],
                      ['no2', 'number', 'w-14'],
                      ['do', 'number', 'w-14'],
                      ['na', 'number', 'w-14'],
                      ['k', 'number', 'w-14'],
                      ['h2s', 'number', 'w-14'],
                      ['cl', 'number', 'w-14'],
                      ['fe', 'number', 'w-14'],
                    ].map(([field, type, width]) => (
                      <td key={field} className="border-r border-brand-border p-1.5">
                        <input
                          type={type}
                          step="any"
                          value={row[field]}
                          onChange={(e) => updateManualCell(row.id, field, e.target.value)}
                          className={`${width} rounded border border-brand-border bg-white px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none`}
                        />
                      </td>
                    ))}
                    <td className="p-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setManualRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== row.id) : prev))
                        }
                        disabled={manualRows.length <= 1}
                        className="rounded p-1 text-brand-muted hover:bg-[#f1e5e5] hover:text-brand-error disabled:opacity-30"
                        title="Remove row"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards — zero horizontal scroll */}
          <div className="divide-y divide-brand-border md:hidden">
            {manualRows.map((row, idx) => (
              <div key={row.id} className="space-y-4 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-navy">
                    Sample #{idx + 1} {row.tankNumber ? `— Tank ${row.tankNumber}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setManualRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== row.id) : prev))
                    }
                    disabled={manualRows.length <= 1}
                    className="rounded p-1.5 text-brand-muted hover:bg-[#f1e5e5] hover:text-brand-error disabled:opacity-30"
                    title="Remove sample"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
                    Sample Info
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      ['tankNumber', 'Tank No', 'text'],
                      ['doc', 'DOC', 'text'],
                      ['salinity', 'Salinity (ppt)', 'number'],
                      ['temperature', 'Temp (°C)', 'number'],
                      ['ph', 'pH', 'number'],
                    ].map(([field, label, type]) => (
                      <div key={field}>
                        <label className="mb-0.5 block text-[11px] text-brand-muted">{label}</label>
                        <input
                          type={type}
                          step="any"
                          value={row[field]}
                          onChange={(e) => updateManualCell(row.id, field, e.target.value)}
                          className="input-field py-1.5 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
                    Burette Readings (TV) &amp; TAN
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      ['co3Reading', 'CO3 TV'],
                      ['hco3Reading', 'HCO3 TV'],
                      ['totalHardnessReading', 'Total Hardness TV'],
                      ['caHardnessReading', 'Ca Hardness TV'],
                      ['tan', 'TAN (ppm)'],
                    ].map(([field, label]) => (
                      <div key={field}>
                        <label className="mb-0.5 block text-[11px] text-brand-muted">{label}</label>
                        <input
                          type="number"
                          step="any"
                          value={row[field]}
                          onChange={(e) => updateManualCell(row.id, field, e.target.value)}
                          className="input-field py-1.5 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
                    Other Parameters (Optional)
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      ['no2', 'No2'],
                      ['do', 'DO'],
                      ['na', 'Na'],
                      ['k', 'K'],
                      ['h2s', 'H2S'],
                      ['cl', 'Cl'],
                      ['fe', 'Fe'],
                    ].map(([field, label]) => (
                      <div key={field}>
                        <label className="mb-0.5 block text-[11px] text-brand-muted">{label}</label>
                        <input
                          type="number"
                          step="any"
                          value={row[field]}
                          onChange={(e) => updateManualCell(row.id, field, e.target.value)}
                          className="input-field py-1.5 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-brand-border bg-[#f8f5f3] px-4 py-3">
            <button type="button" onClick={onBack} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button type="button" onClick={handleContinueManual} className="btn-primary">
              Calculate &amp; Review
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* EXCEL UPLOAD MODE */}
      {mode === 'excel' && (
        <div className="space-y-4">
          {!workbook ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleExcelFile(e.dataTransfer.files?.[0]);
              }}
              className={`card flex flex-col items-center justify-center border-2 border-dashed px-6 py-14 text-center transition ${
                dragActive ? 'border-brand-blue bg-[#f1e5e5]/50' : 'border-brand-border bg-white'
              }`}
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1e5e5] text-navy">
                <Upload className="h-6 w-6" />
              </div>
              <h3 className="text-base font-semibold text-navy">Upload Excel Workbook (.xlsx or .xls)</h3>
              <p className="mt-1 max-w-md text-xs text-brand-muted">
                Your file is read strictly in browser memory — never uploaded to any server or stored permanently.
              </p>
              <label className="btn-primary mt-5 cursor-pointer">
                <Upload className="h-4 w-4" />
                Choose File
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={(e) => handleExcelFile(e.target.files?.[0])}
                />
              </label>
            </div>
          ) : (
            <>
              <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f1e5e5] text-navy">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-navy">{fileName}</div>
                    <div className="text-xs text-brand-muted">
                      {sheetNames.length} worksheet(s) • Temporary in-memory copy only
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedSheet}
                    onChange={(e) => {
                      setSelectedSheet(e.target.value);
                      setSelectedRows(new Set());
                    }}
                    className="input-field w-48 py-1.5 text-xs"
                  >
                    {sheetNames.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  {!isCalculSheet(selectedSheet) && (
                    <label className="flex items-center gap-1.5 text-xs text-brand-muted">
                      Start Row:
                      <input
                        type="number"
                        min={1}
                        value={startRow}
                        onChange={(e) => setStartRow(Number(e.target.value) || 1)}
                        className="input-field w-16 py-1.5 text-center text-xs"
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setWorkbook(null);
                      setFileName('');
                      setSheetNames([]);
                      setSelectedSheet('');
                    }}
                    className="btn-secondary py-1.5 text-xs text-brand-error"
                  >
                    <X className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>

              {isCalculSheet(selectedSheet) ? (
                <div className="flex items-center gap-2 rounded-lg border border-brand-border bg-[#f1e5e5]/70 px-4 py-3 text-xs text-navy">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-blue" />
                  <span>
                    Detected the single-sample <strong>Calcul.</strong> worksheet layout — reading F2 (CO3), I2 (HCO3), F10 (TH), I10 (CaH), C18 (TAN), F18 (pH), and F19 (Temp).
                  </span>
                </div>
              ) : (
                <div className="card p-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                    Map Excel Columns
                  </h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {MAPPABLE_FIELDS.map((f) => (
                      <div key={f.key}>
                        <label className="mb-1 block text-[11px] font-medium text-brand-muted">
                          {f.label}
                        </label>
                        <select
                          value={mapping[f.key] || ''}
                          onChange={(e) => setMapping((p) => ({ ...p, [f.key]: e.target.value }))}
                          className="input-field py-1.5 text-xs"
                        >
                          <option value="">— Skip —</option>
                          {sheetData.columns.map((c) => (
                            <option key={c.letter} value={c.letter}>
                              {c.letter}: {c.label.slice(0, 20)}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="card overflow-hidden">
                <div className="border-b border-brand-border px-4 py-3 text-xs font-semibold text-navy">
                  Detected Samples ({excelParsedRows.length})
                  {selectedRows.size > 0 && ` • ${selectedRows.size} selected`}
                </div>
                {excelParsedRows.length === 0 ? (
                  <p className="p-6 text-center text-xs text-brand-muted">
                    No sample rows with numeric readings found in <strong>{selectedSheet}</strong>.
                  </p>
                ) : (
                  <>
                    {/* Desktop table */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full min-w-[780px] text-center text-xs">
                        <thead className="border-b border-brand-border bg-[#f1e5e5]/60 font-semibold text-navy">
                          <tr>
                            <th className="px-3 py-2">Pick</th>
                            <th className="px-2 py-2">Row</th>
                            <th className="px-2 py-2">Tank</th>
                            <th className="px-2 py-2">Temp</th>
                            <th className="px-2 py-2">pH</th>
                            <th className="px-2 py-2">CO3</th>
                            <th className="px-2 py-2">HCO3</th>
                            <th className="px-2 py-2">T.Alk</th>
                            <th className="px-2 py-2">T.Hard</th>
                            <th className="px-2 py-2">Ca++</th>
                            <th className="px-2 py-2">Mg++</th>
                            <th className="px-2 py-2">UIA</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brand-border">
                          {excelParsedRows.map((r) => (
                            <tr key={r.rowNumber}>
                              <td className="px-3 py-2">
                                <input
                                  type="checkbox"
                                  checked={selectedRows.has(r.rowNumber)}
                                  onChange={() => toggleExcelRow(r.rowNumber)}
                                />
                              </td>
                              <td className="px-2 py-2 text-brand-muted">{r.rowNumber}</td>
                              <td className="px-2 py-2 font-semibold text-navy">{r.tankNumber}</td>
                              <td className="px-2 py-2">{r.rawInputs.temperature ?? ''}</td>
                              <td className="px-2 py-2">{r.rawInputs.ph ?? ''}</td>
                              <td className="px-2 py-2">{r.calculation.rounded.co3 ?? '—'}</td>
                              <td className="px-2 py-2">{r.calculation.rounded.hco3 ?? '—'}</td>
                              <td className="px-2 py-2 font-semibold">{r.calculation.rounded.alkalinityTotal ?? '—'}</td>
                              <td className="px-2 py-2 font-semibold">{r.calculation.rounded.hardnessTotal ?? '—'}</td>
                              <td className="px-2 py-2">{r.calculation.rounded.ca ?? '—'}</td>
                              <td className="px-2 py-2">{r.calculation.rounded.mg ?? '—'}</td>
                              <td className="px-2 py-2 font-semibold">{r.calculation.rounded.ammoniaUnion ?? '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="divide-y divide-brand-border md:hidden">
                      {excelParsedRows.map((r) => (
                        <label
                          key={r.rowNumber}
                          className="block cursor-pointer space-y-2 p-3.5 text-xs hover:bg-[#f8f5f3]"
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 font-semibold text-navy">
                              <input
                                type="checkbox"
                                checked={selectedRows.has(r.rowNumber)}
                                onChange={() => toggleExcelRow(r.rowNumber)}
                              />
                              Tank {r.tankNumber}
                            </span>
                            <span className="text-[11px] text-brand-muted">Row {r.rowNumber}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#f8f5f3] p-2 text-center">
                            <div><span className="block text-[10px] text-brand-muted">pH</span><strong>{r.rawInputs.ph || '—'}</strong></div>
                            <div><span className="block text-[10px] text-brand-muted">T.Alk</span><strong>{r.calculation.rounded.alkalinityTotal ?? '—'}</strong></div>
                            <div><span className="block text-[10px] text-brand-muted">T.Hard</span><strong>{r.calculation.rounded.hardnessTotal ?? '—'}</strong></div>
                            <div><span className="block text-[10px] text-brand-muted">Ca++</span><strong>{r.calculation.rounded.ca ?? '—'}</strong></div>
                            <div><span className="block text-[10px] text-brand-muted">Mg++</span><strong>{r.calculation.rounded.mg ?? '—'}</strong></div>
                            <div><span className="block text-[10px] text-brand-muted">UIA</span><strong>{r.calculation.rounded.ammoniaUnion ?? '—'}</strong></div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          <div className="flex items-center justify-between pt-2">
            <button type="button" onClick={onBack} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              onClick={handleContinueExcel}
              disabled={!workbook || excelParsedRows.length === 0}
              className="btn-primary"
            >
              Calculate &amp; Review
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
