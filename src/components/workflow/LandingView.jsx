import React from 'react';
import {
  ArrowRight,
  FileSpreadsheet,
  Calculator,
  FileDown,
} from 'lucide-react';

export default function LandingView({ onStart }) {
  const features = [
    {
      icon: FileSpreadsheet,
      title: 'Excel or Manual Entry',
      text: 'Upload .xlsx/.xls files or type burette readings directly.',
    },
    {
      icon: Calculator,
      title: 'Verified Formulas',
      text: 'Alkalinity, hardness, Ca++, Mg++, and unionised ammonia.',
    },
    {
      icon: FileDown,
      title: 'PDF Report',
      text: 'Preview and download A4 landscape reports instantly.',
    },
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-14 text-center sm:py-24">
      <img
        src="/logo.png"
        alt="Royals Marine Food"
        className="mb-4 h-36 w-36 object-contain drop-shadow-sm sm:h-40 sm:w-40"
      />

      <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
        Water Analysis Calculator
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-brand-muted">
        Enter or upload readings, verify results, and download your report PDF.
      </p>

      <button type="button" onClick={onStart} className="btn-primary mt-7 px-7 py-2.5 text-sm">
        Start Analysis
        <ArrowRight className="h-4 w-4" />
      </button>

      <div className="mt-14 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-5">
            <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-[#f1e5e5] text-navy">
              <Icon className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-navy">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-brand-muted">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
