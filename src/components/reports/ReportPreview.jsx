import React from 'react';
import { formatDate } from '../../utils/format.js';

/**
 * Exact digital HTML preview matching Basic Report.docx layout.
 */
export default function ReportPreview({ report, customer, samples = [], settings = {} }) {
  const ranges = settings.optimumRanges || {};
  const sig = settings.signatureSettings || {};
  const cust = customer || report?.customerSnapshot || {};

  const rows = [...samples];
  while (rows.length < 4) {
    rows.push({ _blank: true, waterParameters: {} });
  }

  return (
    <div className="overflow-x-auto rounded-lg bg-slate-100 p-3">
      <div className="mx-auto min-w-[980px] border-2 border-black bg-white p-5 text-black shadow-card">
        {/* Branding Header */}
        <div className="text-center">
          <div className="text-2xl font-extrabold tracking-wide text-[#142B45]">
            {settings.labName || 'ROYALS AQUA LAB'}
          </div>
          <div className="mx-auto mt-1.5 max-w-[820px] border border-[#245B83] bg-[#4F81BD] px-4 py-1.5 text-sm font-bold tracking-wide text-white">
            {settings.subtitle || 'WATER QUALITY ANALYSIS FISH & SHRIMP DISEASE DIAGNOSIS'}
          </div>
          <div className="mt-2.5 text-xs font-bold underline">
            {settings.address || 'Tammi Raju Nagar ,Youth Club Road BHIMAVARAM-Pin-534204-Phone-8331029365'}
          </div>
          <div className="mt-3 text-sm font-bold tracking-wide text-[#C00000] underline">
            {settings.reportHeading || 'WATER ANALYSIS REPORT'}
          </div>
        </div>

        {/* Customer Info */}
        <div className="mt-4 flex items-start justify-between px-1 text-xs">
          <div className="space-y-1">
            <div className="flex gap-2">
              <span className="w-14 font-bold">Name</span>
              <span className="font-bold">:</span>
              <span>{cust.name || ''}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-14 font-bold">Village</span>
              <span className="font-bold">:</span>
              <span>{cust.village || ''}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-14 font-bold">Phone</span>
              <span className="font-bold">:</span>
              <span>{cust.phone || ''}</span>
            </div>
          </div>
          <div className="space-y-1 text-left">
            <div className="flex gap-2">
              <span className="w-20 font-bold">Date :</span>
              <span>{formatDate(report?.analysisDate, settings.dateFormat)}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-20 font-bold">Report No :</span>
              <span>{report?.reportNumber || ''}</span>
            </div>
          </div>
        </div>

        {/* 20-Column Table */}
        <table className="mt-4 w-full border-collapse border border-black text-center text-[11px]">
          <thead>
            <tr>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">S.No</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">Tank No</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">DOC</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">Sal</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">pH</th>
              <th colSpan={3} className="border border-black bg-[#FFC000] px-1.5 py-1 font-bold text-black">Alkalinity</th>
              <th colSpan={3} className="border border-black bg-[#92D050] px-1.5 py-1 font-bold text-black">Hardness</th>
              <th colSpan={2} className="border border-black bg-[#ED7D31] px-1.5 py-1 font-bold text-white">Ammonia</th>
              <th rowSpan={2} className="border border-black bg-[#ED7D31] px-1.5 py-1.5 font-bold text-white">No2</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">Do</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">Na</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">K</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">H2S</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">Cl</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1.5 font-bold">Fe</th>
            </tr>
            <tr>
              <th className="border border-black bg-[#FFC000] px-1 py-1 font-bold text-black">Total</th>
              <th className="border border-black bg-[#FFC000] px-1 py-1 font-bold text-black">CO3</th>
              <th className="border border-black bg-[#FFC000] px-1 py-1 font-bold text-black">HCO3</th>
              <th className="border border-black bg-[#92D050] px-1 py-1 font-bold text-black">Total</th>
              <th className="border border-black bg-[#92D050] px-1 py-1 font-bold text-black">Ca++</th>
              <th className="border border-black bg-[#92D050] px-1 py-1 font-bold text-black">Mg++</th>
              <th className="border border-black bg-[#ED7D31] px-1 py-1 font-bold text-white">TAN</th>
              <th className="border border-black bg-[#ED7D31] px-1 py-1 font-bold text-white">Union</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s, idx) => {
              const wp = s.waterParameters || {};
              return (
                <tr key={s.id || `blank_${idx}`} className="h-7">
                  <td className="border border-black px-1">{s._blank ? '' : idx + 1}</td>
                  <td className="border border-black px-1 font-medium">{s.tankNumber || ''}</td>
                  <td className="border border-black px-1">{s.doc ?? ''}</td>
                  <td className="border border-black px-1">{s.salinity ?? ''}</td>
                  <td className="border border-black px-1">{s.ph ?? ''}</td>
                  <td className="border border-black px-1 font-semibold">{wp.alkalinityTotal ?? ''}</td>
                  <td className="border border-black px-1">{wp.co3 ?? ''}</td>
                  <td className="border border-black px-1">{wp.hco3 ?? ''}</td>
                  <td className="border border-black px-1 font-semibold">{wp.hardnessTotal ?? ''}</td>
                  <td className="border border-black px-1">{wp.ca ?? ''}</td>
                  <td className="border border-black px-1">{wp.mg ?? ''}</td>
                  <td className="border border-black px-1">{wp.ammoniaTan ?? ''}</td>
                  <td className="border border-black px-1 font-semibold">{wp.ammoniaUnion ?? ''}</td>
                  <td className="border border-black px-1">{wp.no2 ?? ''}</td>
                  <td className="border border-black px-1">{wp.do ?? ''}</td>
                  <td className="border border-black px-1">{wp.na ?? ''}</td>
                  <td className="border border-black px-1">{wp.k ?? ''}</td>
                  <td className="border border-black px-1">{wp.h2s ?? ''}</td>
                  <td className="border border-black px-1">{wp.cl ?? ''}</td>
                  <td className="border border-black px-1">{wp.fe ?? ''}</td>
                </tr>
              );
            })}
            <tr className="bg-[#FFF2CC] font-bold">
              <td colSpan={3} className="border border-black px-1 py-1.5">Optimum Range</td>
              <td className="border border-black px-1">{ranges.salinity ?? '5-25'}</td>
              <td className="border border-black px-1">{ranges.ph ?? '7.5-8.5'}</td>
              <td className="border border-black px-1">{ranges.alkalinityTotal ?? '100-300'}</td>
              <td className="border border-black px-1">{ranges.co3 ?? '0-30'}</td>
              <td className="border border-black px-1">{ranges.hco3 ?? '100-300'}</td>
              <td className="border border-black px-1">{ranges.hardnessTotal ?? '300-3000'}</td>
              <td className="border border-black px-1">{ranges.ca ?? 'Salinity'}</td>
              <td className="border border-black px-1">{ranges.mg ?? 'Salinity'}</td>
              <td className="border border-black px-1">{ranges.ammoniaTan ?? '< 0.5'}</td>
              <td className="border border-black px-1">{ranges.ammoniaUnion ?? '< 0.2'}</td>
              <td className="border border-black px-1">{ranges.no2 ?? '< 0.25'}</td>
              <td className="border border-black bg-white px-1">{ranges.do ?? '4<'}</td>
              <td className="border border-black px-1">{ranges.na ?? 'Salinity'}</td>
              <td className="border border-black px-1">{ranges.k ?? 'Salinity'}</td>
              <td className="border border-black px-1">{ranges.h2s ?? '< 0.02'}</td>
              <td className="border border-black px-1">{ranges.cl ?? '< 0.02'}</td>
              <td className="border border-black px-1">{ranges.fe ?? '< 0.02'}</td>
            </tr>
          </tbody>
        </table>

        {/* Remarks */}
        <div className="mt-6 min-h-[60px]">
          <div className="text-xs font-bold text-[#C00000]">Remarks and recommendation:-</div>
          {report?.remarks && (
            <p className="mt-1.5 whitespace-pre-wrap text-xs text-brand-text">{report.remarks}</p>
          )}
        </div>

        {/* Signatures */}
        <div className="mt-8 flex items-end justify-between px-10 pb-2 text-xs font-bold text-[#7030A0]">
          <div className="text-center">
            {sig.inchargeImage && (
              <img src={sig.inchargeImage} alt="Lab Incharge" className="mx-auto mb-1 h-10 object-contain" />
            )}
            <div>{sig.inchargeLabel || 'Lab Incharge'}</div>
          </div>
          <div className="text-center">
            {sig.technicianImage && (
              <img src={sig.technicianImage} alt="Lab Technician" className="mx-auto mb-1 h-10 object-contain" />
            )}
            <div>{sig.technicianLabel || 'Lab Technician'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
