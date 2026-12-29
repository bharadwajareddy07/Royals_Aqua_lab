import React from 'react';
import { ArrowLeft, ArrowRight, AlertTriangle } from 'lucide-react';
import { DEFAULT_OPTIMUM_RANGES, evaluateParameterRange, isOutOfRange } from '../../calculations/waterParameters.js';
import StatusBadge from '../common/StatusBadge.jsx';

export default function StepReview({ samples, onChangeSamples, onBack, onNext }) {
  const updateResult = (idx, field, val) => {
    onChangeSamples((prev) =>
      prev.map((s, i) =>
        i === idx
          ? {
              ...s,
              results: { ...s.results, [field]: val },
              editedFields: { ...s.editedFields, [field]: true },
            }
          : s
      )
    );
  };

  const updateMeta = (idx, field, val) => {
    onChangeSamples((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, [field]: val } : s))
    );
  };

  const allWarnings = samples.flatMap((s) =>
    (s.calculation?.warnings || []).map((w) => `Tank ${s.tankNumber}: ${w}`)
  );

  const cellStyle = (key, val) => {
    const status = evaluateParameterRange(val, DEFAULT_OPTIMUM_RANGES[key]);
    if (isOutOfRange(status)) {
      return 'border-red-300 bg-red-50 text-red-900 font-semibold';
    }
    return 'border-brand-border bg-white';
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-navy">Review &amp; Edit Calculated Results</h2>
        <p className="text-xs text-brand-muted">
          Review every parameter below before generating the report. Original burette readings remain intact, and you can adjust any final value.
        </p>
      </div>

      {allWarnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <div className="mb-1 flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4" />
            Calculation Notices
          </div>
          <ul className="list-disc space-y-0.5 pl-5">
            {allWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Original Burette Inputs Summary */}
      <div className="card overflow-hidden">
        <div className="border-b border-brand-border bg-[#f1e5e5]/60 px-4 py-2.5 text-xs font-semibold text-navy">
          Original Input Readings (Read-Only Reference)
        </div>
        {/* Desktop read-only table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[720px] text-center text-xs">
            <thead className="border-b border-brand-border bg-[#f8f5f3] font-medium text-brand-muted">
              <tr>
                <th className="px-3 py-2">Tank</th>
                <th className="px-2 py-2">Source</th>
                <th className="px-2 py-2">Temp (°C)</th>
                <th className="px-2 py-2">pH</th>
                <th className="px-2 py-2">CO3 TV</th>
                <th className="px-2 py-2">HCO3 TV</th>
                <th className="px-2 py-2">TH TV</th>
                <th className="px-2 py-2">CaH TV</th>
                <th className="px-2 py-2">TAN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {samples.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2 font-semibold text-navy">{s.tankNumber}</td>
                  <td className="px-2 py-2">
                    <StatusBadge
                      status={s.sourceType}
                      label={s.sourceType === 'excel' ? 'Excel' : 'Manual'}
                    />
                  </td>
                  <td className="px-2 py-2">{s.rawInputs?.temperature !== '' ? s.rawInputs.temperature : '—'}</td>
                  <td className="px-2 py-2">{s.rawInputs?.ph !== '' ? s.rawInputs.ph : '—'}</td>
                  <td className="px-2 py-2">{s.rawInputs?.co3Reading !== '' ? s.rawInputs.co3Reading : '—'}</td>
                  <td className="px-2 py-2">{s.rawInputs?.hco3Reading !== '' ? s.rawInputs.hco3Reading : '—'}</td>
                  <td className="px-2 py-2">{s.rawInputs?.totalHardnessReading !== '' ? s.rawInputs.totalHardnessReading : '—'}</td>
                  <td className="px-2 py-2">{s.rawInputs?.caHardnessReading !== '' ? s.rawInputs.caHardnessReading : '—'}</td>
                  <td className="px-2 py-2">{s.rawInputs?.tan !== '' ? s.rawInputs.tan : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile read-only cards */}
        <div className="divide-y divide-brand-border md:hidden">
          {samples.map((s) => (
            <div key={s.id} className="space-y-2 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-navy">Tank {s.tankNumber}</span>
                <StatusBadge status={s.sourceType} label={s.sourceType === 'excel' ? 'Excel' : 'Manual'} />
              </div>
              <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-[#f8f5f3] p-2 text-center">
                <div><span className="block text-[10px] text-brand-muted">Temp</span><strong>{s.rawInputs?.temperature || '—'}</strong></div>
                <div><span className="block text-[10px] text-brand-muted">pH</span><strong>{s.rawInputs?.ph || '—'}</strong></div>
                <div><span className="block text-[10px] text-brand-muted">CO3 TV</span><strong>{s.rawInputs?.co3Reading || '—'}</strong></div>
                <div><span className="block text-[10px] text-brand-muted">HCO3 TV</span><strong>{s.rawInputs?.hco3Reading || '—'}</strong></div>
                <div><span className="block text-[10px] text-brand-muted">TH TV</span><strong>{s.rawInputs?.totalHardnessReading || '—'}</strong></div>
                <div><span className="block text-[10px] text-brand-muted">CaH TV</span><strong>{s.rawInputs?.caHardnessReading || '—'}</strong></div>
                <div className="col-span-2"><span className="block text-[10px] text-brand-muted">TAN</span><strong>{s.rawInputs?.tan || '—'}</strong></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Editable Final Report Table */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border px-4 py-3">
          <span className="text-xs font-semibold text-navy">
            Final Report Values (Editable Before PDF Export)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-brand-muted">
            <span className="h-2.5 w-2.5 rounded-sm border border-red-300 bg-red-50" />
            Outside Optimum Range
          </span>
        </div>

        {/* Desktop 20-column editable table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1380px] border-collapse text-center text-xs">
            <thead>
              <tr className="border-b border-brand-border bg-[#f1e5e5]/70 font-semibold text-navy">
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">S.No</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Tank No</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">DOC</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Sal</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">pH</th>
                <th colSpan={3} className="border-r border-brand-border bg-[#FFC000]/80 px-2 py-1 text-black">Alkalinity</th>
                <th colSpan={3} className="border-r border-brand-border bg-[#92D050]/80 px-2 py-1 text-black">Hardness</th>
                <th colSpan={2} className="border-r border-brand-border bg-[#ED7D31]/90 px-2 py-1 text-white">Ammonia</th>
                <th rowSpan={2} className="border-r border-brand-border bg-[#ED7D31]/90 px-2 py-2 text-white">No2</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Do</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Na</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">K</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">H2S</th>
                <th rowSpan={2} className="border-r border-brand-border px-2 py-2">Cl</th>
                <th rowSpan={2} className="px-2 py-2">Fe</th>
              </tr>
              <tr className="border-b border-brand-border text-[11px] font-semibold">
                <th className="border-r border-brand-border bg-[#FFC000]/60 px-1.5 py-1 text-black">Total</th>
                <th className="border-r border-brand-border bg-[#FFC000]/60 px-1.5 py-1 text-black">CO3</th>
                <th className="border-r border-brand-border bg-[#FFC000]/60 px-1.5 py-1 text-black">HCO3</th>
                <th className="border-r border-brand-border bg-[#92D050]/60 px-1.5 py-1 text-black">Total</th>
                <th className="border-r border-brand-border bg-[#92D050]/60 px-1.5 py-1 text-black">Ca++</th>
                <th className="border-r border-brand-border bg-[#92D050]/60 px-1.5 py-1 text-black">Mg++</th>
                <th className="border-r border-brand-border bg-[#ED7D31]/75 px-1.5 py-1 text-white">TAN</th>
                <th className="border-r border-brand-border bg-[#ED7D31]/75 px-1.5 py-1 text-white">Union</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {samples.map((s, idx) => (
                <tr key={s.id}>
                  <td className="border-r border-brand-border px-2 py-2 text-brand-muted">{idx + 1}</td>
                  <td className="border-r border-brand-border p-1">
                    <input
                      type="text"
                      value={s.tankNumber}
                      onChange={(e) => updateMeta(idx, 'tankNumber', e.target.value)}
                      className="w-16 rounded border border-brand-border px-1 py-1 text-center text-xs font-semibold text-navy focus:border-brand-blue focus:outline-none"
                    />
                  </td>
                  <td className="border-r border-brand-border p-1">
                    <input
                      type="text"
                      value={s.doc ?? ''}
                      onChange={(e) => updateMeta(idx, 'doc', e.target.value)}
                      className="w-12 rounded border border-brand-border px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none"
                    />
                  </td>
                  <td className="border-r border-brand-border p-1">
                    <input
                      type="number"
                      step="any"
                      value={s.salinity ?? ''}
                      onChange={(e) => updateMeta(idx, 'salinity', e.target.value)}
                      className={`w-12 rounded border px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none ${cellStyle('salinity', s.salinity)}`}
                    />
                  </td>
                  <td className="border-r border-brand-border p-1">
                    <input
                      type="number"
                      step="any"
                      value={s.ph ?? ''}
                      onChange={(e) => updateMeta(idx, 'ph', e.target.value)}
                      className={`w-12 rounded border px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none ${cellStyle('ph', s.ph)}`}
                    />
                  </td>
                  {[
                    'alkalinityTotal',
                    'co3',
                    'hco3',
                    'hardnessTotal',
                    'ca',
                    'mg',
                    'ammoniaTan',
                    'ammoniaUnion',
                    'no2',
                    'do',
                    'na',
                    'k',
                    'h2s',
                    'cl',
                    'fe',
                  ].map((field, fIdx, arr) => (
                    <td
                      key={field}
                      className={`${fIdx < arr.length - 1 ? 'border-r border-brand-border' : ''} p-1`}
                    >
                      <input
                        type="number"
                        step="any"
                        value={s.results?.[field] ?? ''}
                        onChange={(e) => updateResult(idx, field, e.target.value)}
                        className={`w-14 rounded border px-1 py-1 text-center text-xs focus:border-brand-blue focus:outline-none ${cellStyle(field, s.results?.[field])}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-[#FFF2CC] text-[11px] font-bold text-black">
                <td colSpan={3} className="border-r border-brand-border px-2 py-2">Optimum Range</td>
                <td className="border-r border-brand-border px-1">5-25</td>
                <td className="border-r border-brand-border px-1">7.5-8.5</td>
                <td className="border-r border-brand-border px-1">100-300</td>
                <td className="border-r border-brand-border px-1">0-30</td>
                <td className="border-r border-brand-border px-1">100-300</td>
                <td className="border-r border-brand-border px-1">300-3000</td>
                <td className="border-r border-brand-border px-1">Salinity</td>
                <td className="border-r border-brand-border px-1">Salinity</td>
                <td className="border-r border-brand-border px-1">&lt; 0.5</td>
                <td className="border-r border-brand-border px-1">&lt; 0.2</td>
                <td className="border-r border-brand-border px-1">&lt; 0.25</td>
                <td className="border-r border-brand-border bg-white px-1">4&lt;</td>
                <td className="border-r border-brand-border px-1">Salinity</td>
                <td className="border-r border-brand-border px-1">Salinity</td>
                <td className="border-r border-brand-border px-1">&lt; 0.02</td>
                <td className="border-r border-brand-border px-1">&lt; 0.02</td>
                <td className="px-1">&lt; 0.02</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Mobile editable cards — zero horizontal scroll */}
        <div className="divide-y divide-brand-border md:hidden">
          {samples.map((s, idx) => (
            <div key={s.id} className="space-y-3 p-4">
              <div className="text-sm font-semibold text-navy">
                #{idx + 1} — Tank {s.tankNumber || '—'}
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="mb-0.5 block text-[11px] text-brand-muted">Tank No</label>
                  <input
                    type="text"
                    value={s.tankNumber}
                    onChange={(e) => updateMeta(idx, 'tankNumber', e.target.value)}
                    className="input-field py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[11px] text-brand-muted">DOC</label>
                  <input
                    type="text"
                    value={s.doc ?? ''}
                    onChange={(e) => updateMeta(idx, 'doc', e.target.value)}
                    className="input-field py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[11px] text-brand-muted">Sal (5-25)</label>
                  <input
                    type="number"
                    step="any"
                    value={s.salinity ?? ''}
                    onChange={(e) => updateMeta(idx, 'salinity', e.target.value)}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-sm focus:border-brand-blue focus:outline-none ${cellStyle('salinity', s.salinity)}`}
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[11px] text-brand-muted">pH (7.5-8.5)</label>
                  <input
                    type="number"
                    step="any"
                    value={s.ph ?? ''}
                    onChange={(e) => updateMeta(idx, 'ph', e.target.value)}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-sm focus:border-brand-blue focus:outline-none ${cellStyle('ph', s.ph)}`}
                  />
                </div>
                {[
                  ['alkalinityTotal', 'Alk Total (100-300)'],
                  ['co3', 'CO3 (0-30)'],
                  ['hco3', 'HCO3 (100-300)'],
                  ['hardnessTotal', 'Hard Total (300-3000)'],
                  ['ca', 'Ca++ (Salinity)'],
                  ['mg', 'Mg++ (Salinity)'],
                  ['ammoniaTan', 'TAN (< 0.5)'],
                  ['ammoniaUnion', 'Union (< 0.2)'],
                  ['no2', 'No2 (< 0.25)'],
                  ['do', 'Do (4<)'],
                  ['na', 'Na (Salinity)'],
                  ['k', 'K (Salinity)'],
                  ['h2s', 'H2S (< 0.02)'],
                  ['cl', 'Cl (< 0.02)'],
                  ['fe', 'Fe (< 0.02)'],
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className="mb-0.5 block text-[11px] text-brand-muted">{label}</label>
                    <input
                      type="number"
                      step="any"
                      value={s.results?.[field] ?? ''}
                      onChange={(e) => updateResult(idx, field, e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-sm focus:border-brand-blue focus:outline-none ${cellStyle(field, s.results?.[field])}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-brand-border bg-[#f8f5f3] px-4 py-3">
          <button type="button" onClick={onBack} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Readings
          </button>
          <button type="button" onClick={onNext} className="btn-primary">
            Preview Report
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
