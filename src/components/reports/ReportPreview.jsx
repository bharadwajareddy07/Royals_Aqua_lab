import React from 'react';
import { LAB_REPORT_INFO } from '../../services/pdfService.js';

function formatReportDate(value) {
  if (!value) return '';
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  return String(value);
}

/**
 * Exact digital HTML preview matching Basic Report.docx layout.
 */
export default function ReportPreview({ customer = {}, samples = [] }) {
  const rows = [...samples];
  while (rows.length < 4) {
    rows.push({ _blank: true, results: {} });
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-brand-muted md:hidden">
        Showing exact A4 landscape report layout — swipe sideways inside the box to inspect all 20 columns, or tap <strong>Download PDF</strong>.
      </p>
      <div className="max-w-full overflow-x-auto rounded-lg border border-brand-border bg-brand-bg p-3">
      <div className="mx-auto min-w-[960px] border-2 border-black bg-white p-5 text-black">
        {/* Branding Header */}
        <div className="text-center">
          <div className="text-2xl font-extrabold tracking-wide text-[#142B45]">
            {LAB_REPORT_INFO.labName}
          </div>
          <div className="mx-auto mt-1.5 max-w-[820px] border border-[#245B83] bg-[#4F81BD] px-4 py-1.5 text-sm font-bold tracking-wide text-white">
            {LAB_REPORT_INFO.subtitle}
          </div>
          <div className="mt-2.5 text-xs font-bold underline">
            {LAB_REPORT_INFO.address}
          </div>
          <div className="mt-3 text-sm font-bold tracking-wide text-[#C00000] underline">
            {LAB_REPORT_INFO.reportHeading}
          </div>
        </div>

        {/* Customer Info */}
        <div className="mt-4 flex items-start justify-between px-1 text-xs">
          <div className="space-y-1">
            <div className="flex gap-2">
              <span className="w-14 font-bold">Name</span>
              <span className="font-bold">:</span>
              <span>{customer.name || ''}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-14 font-bold">Village</span>
              <span className="font-bold">:</span>
              <span>{customer.village || ''}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-14 font-bold">Phone</span>
              <span className="font-bold">:</span>
              <span>{customer.phone || ''}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <span className="font-bold">Date :</span>
            <span>{formatReportDate(customer.analysisDate)}</span>
          </div>
        </div>

        {/* Exact 20-Column Table */}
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
              const wp = s.results || {};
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
              <td className="border border-black px-1">5-25</td>
              <td className="border border-black px-1">7.5-8.5</td>
              <td className="border border-black px-1">100-300</td>
              <td className="border border-black px-1">0-30</td>
              <td className="border border-black px-1">100-300</td>
              <td className="border border-black px-1">300-3000</td>
              <td className="border border-black px-1">Salinity</td>
              <td className="border border-black px-1">Salinity</td>
              <td className="border border-black px-1">&lt; 0.5</td>
              <td className="border border-black px-1">&lt; 0.2</td>
              <td className="border border-black px-1">&lt; 0.25</td>
              <td className="border border-black bg-white px-1">4&lt;</td>
              <td className="border border-black px-1">Salinity</td>
              <td className="border border-black px-1">Salinity</td>
              <td className="border border-black px-1">&lt; 0.02</td>
              <td className="border border-black px-1">&lt; 0.02</td>
              <td className="border border-black px-1">&lt; 0.02</td>
            </tr>
          </tbody>
        </table>

        {/* Remarks */}
        <div className="mt-6 min-h-[60px]">
          <div className="text-xs font-bold text-[#C00000]">Remarks and recommendation:-</div>
          {customer.remarks && (
            <p className="mt-1.5 whitespace-pre-wrap text-xs text-black">{customer.remarks}</p>
          )}
        </div>

        {/* Signatures */}
        <div className="mt-8 flex items-end justify-between px-10 pb-2 text-xs font-bold text-[#7030A0]">
          <div>{LAB_REPORT_INFO.inchargeLabel}</div>
          <div>{LAB_REPORT_INFO.technicianLabel}</div>
        </div>
      </div>
      </div>
    </div>
  );
}
