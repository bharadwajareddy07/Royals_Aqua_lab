import React from 'react';
import {
  ArrowRight,
  FileSpreadsheet,
  Calculator,
  FileDown,
  ShieldCheck,
  Droplets,
} from 'lucide-react';

export default function LandingView({ onStart }) {
  const highlights = [
    {
      icon: FileSpreadsheet,
      title: 'Excel Upload or Manual Entry',
      text: 'Upload your Calculations.xlsx workbook, pick a worksheet and map columns — or type burette readings directly.',
    },
    {
      icon: Calculator,
      title: 'Verified Lab Formulas',
      text: 'Computes alkalinity, hardness, Ca++, Mg++, and Emerson unionised ammonia using the exact Royals Aqua Lab formulas.',
    },
    {
      icon: FileDown,
      title: 'Exact PDF Report Format',
      text: 'Preview and download an A4 landscape PDF reproducing the official Basic Report.docx layout.',
    },
  ];

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-12 text-center sm:py-20">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-white">
        <Droplets className="h-7 w-7 text-[#f1e5e5]" />
      </div>

      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-brand-blue">
        Royals Aqua Lab • Bhimavaram
      </p>
      <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-navy sm:text-4xl">
        Water Analysis Calculator &amp; PDF Report Generator
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-brand-muted sm:text-base">
        A fast, temporary-session laboratory utility. Enter or upload burette readings, verify calculated parameters, preview the report, and download the PDF immediately.
      </p>

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <button type="button" onClick={onStart} className="btn-primary px-7 py-3 text-base">
          Start Analysis
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-brand-border bg-white px-4 py-1.5 text-xs font-medium text-brand-muted">
        <ShieldCheck className="h-3.5 w-3.5 text-brand-blue" />
        No login • No database • Runs purely in browser memory
      </div>

      <div className="mt-14 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-3">
        {highlights.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-5">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#f1e5e5] text-navy">
              <Icon className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-navy">{title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-brand-muted">{text}</p>
          </div>
        ))}
      </div>

      <p className="mt-12 text-xs text-brand-muted">
        All entered readings and uploaded files stay in temporary React memory only and are cleared when you leave or press Clear Session.
      </p>
    </div>
  );
}
