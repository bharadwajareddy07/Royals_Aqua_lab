import React from 'react';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import ReportPreview from '../reports/ReportPreview.jsx';
import { generateWaterAnalysisPdf, triggerDownload } from '../../services/pdfService.js';
import { useToast } from '../../hooks/useToast.jsx';

export default function StepPreview({ customer, onUpdateRemarks, samples, onBack }) {
  const toast = useToast();

  const handleDownload = () => {
    try {
      const { blob, fileName } = generateWaterAnalysisPdf({ customer, samples });
      triggerDownload(blob, fileName);
      toast.success(`Downloaded ${fileName}`);
    } catch (err) {
      toast.error(err.message || 'Could not generate PDF.');
    }
  };

  const handlePrint = () => {
    try {
      const { blob, fileName } = generateWaterAnalysisPdf({ customer, samples });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (win) {
        win.addEventListener('load', () => win.print());
      } else {
        triggerDownload(blob, fileName);
      }
    } catch (err) {
      toast.error(err.message || 'Could not open print preview.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Report Preview &amp; Download PDF</h2>
          <p className="text-xs text-brand-muted">
            Preview matches the exact layout of Basic Report.docx. Nothing is stored after you close this tab.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handlePrint} className="btn-secondary">
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button type="button" onClick={handleDownload} className="btn-primary">
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Inline remarks editor right before exporting */}
      <div className="card p-4">
        <label className="label-text">Remarks &amp; Recommendations</label>
        <textarea
          rows={2}
          value={customer.remarks || ''}
          onChange={(e) => onUpdateRemarks(e.target.value)}
          className="input-field"
          placeholder="Optional observations or recommendations printed on the PDF..."
        />
      </div>

      <ReportPreview customer={customer} samples={samples} />

      <div className="flex items-center justify-between pt-1">
        <button type="button" onClick={onBack} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to Review
        </button>
        <button type="button" onClick={handleDownload} className="btn-primary">
          <Download className="h-4 w-4" />
          Download PDF Report
        </button>
      </div>
    </div>
  );
}
