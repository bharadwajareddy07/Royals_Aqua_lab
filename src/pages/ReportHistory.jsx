import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Eye,
  Download,
  Copy,
  Trash2,
  Printer,
  History as HistoryIcon,
  FileText,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  listReportsWithSummary,
  getReportBundle,
  duplicateReport,
  deleteReport,
  saveGeneratedPdf,
} from '../services/reportService.js';
import { generateWaterAnalysisPdf } from '../services/pdfService.js';
import { triggerDownload } from '../services/backupService.js';
import { formatDate, formatDateTime } from '../utils/format.js';
import { useSettings } from '../hooks/useSettings.jsx';
import { useToast } from '../hooks/useToast.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import Modal from '../components/common/Modal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

export default function ReportHistory() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [revisionsBundle, setRevisionsBundle] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReports(await listReportsWithSummary());
    } catch (err) {
      toast.error(err.message || 'Failed to load report history.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (dateFrom && r.analysisDate < dateFrom) return false;
      if (dateTo && r.analysisDate > dateTo) return false;
      if (!q) return true;
      return (
        (r.reportNumber || '').toLowerCase().includes(q) ||
        (r.customerName || '').toLowerCase().includes(q) ||
        (r.village || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.tankNumbers || []).some((t) => String(t).toLowerCase().includes(q))
      );
    });
  }, [reports, search, statusFilter, dateFrom, dateTo]);

  const handleDownloadPdf = async (rep, printMode = false) => {
    try {
      let pdfBlob = rep.latestPdf?.pdfBlob;
      let fileName = rep.latestPdf?.fileName;

      if (!pdfBlob) {
        const bundle = await getReportBundle(rep.id);
        if (!bundle) return;
        const generated = generateWaterAnalysisPdf({
          report: bundle.report,
          customer: bundle.customer,
          samples: bundle.samples,
          settings,
        });
        pdfBlob = generated.blob;
        fileName = generated.fileName;
        await saveGeneratedPdf({ reportId: rep.id, fileName, blob: pdfBlob });
      }

      if (printMode) {
        const url = URL.createObjectURL(pdfBlob);
        const win = window.open(url, '_blank');
        if (win) win.addEventListener('load', () => win.print());
        else triggerDownload(pdfBlob, fileName);
      } else {
        triggerDownload(pdfBlob, fileName);
        toast.success(`Downloaded ${fileName}`);
      }
    } catch (err) {
      toast.error(err.message || 'Could not generate PDF.');
    }
  };

  const handleDuplicate = async (rep) => {
    try {
      const created = await duplicateReport(rep.id);
      toast.success(`Duplicated as ${created.report.reportNumber}.`);
      await load();
    } catch (err) {
      toast.error(err.message || 'Could not duplicate report.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteReport(deleteTarget.id);
      toast.success(`Deleted ${deleteTarget.reportNumber}.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete report.');
    }
  };

  const openRevisions = async (rep) => {
    const bundle = await getReportBundle(rep.id);
    setRevisionsBundle(bundle);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-navy">Report History</h2>
          <p className="text-xs text-brand-muted">
            Search, reopen, duplicate, print, or download previously saved water analysis reports.
          </p>
        </div>
        <button type="button" onClick={() => navigate('/new-analysis')} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Report
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search report no, customer, village, phone, tank..."
              className="input-field pl-9"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field">
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Approved">Approved</option>
            <option value="Finalized">Finalized</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="input-field"
            title="From date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="input-field"
            title="To date"
          />
        </div>
        {(search || statusFilter !== 'All' || dateFrom || dateTo) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
              setDateFrom('');
              setDateTo('');
            }}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
          >
            <RotateCcw className="h-3 w-3" /> Reset filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading reports..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No reports match your filters"
            description="Adjust your search criteria or create a new water analysis report."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-brand-border bg-slate-50 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Report No</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Village</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-center">Tanks</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filtered.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-navy">{rep.reportNumber}</td>
                    <td className="px-4 py-3 font-medium">{rep.customerName}</td>
                    <td className="px-4 py-3 text-brand-muted">{rep.village}</td>
                    <td className="px-4 py-3 text-brand-muted">{rep.phone}</td>
                    <td className="px-4 py-3 text-brand-muted">
                      {formatDate(rep.analysisDate, settings.dateFormat)}
                    </td>
                    <td className="px-4 py-3 text-center font-medium">{rep.tankCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={rep.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/reports/${rep.id}`)}
                          className="rounded-lg border border-brand-border p-1.5 text-brand-blue hover:bg-sky-50"
                          title="View / Edit"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(rep, false)}
                          className="rounded-lg border border-brand-border p-1.5 text-brand-green hover:bg-emerald-50"
                          title="Download PDF"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(rep, true)}
                          className="rounded-lg border border-brand-border p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Print PDF"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(rep)}
                          className="rounded-lg border border-brand-border p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Duplicate report"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openRevisions(rep)}
                          className="rounded-lg border border-brand-border p-1.5 text-slate-600 hover:bg-slate-100"
                          title="View revision history & audits"
                        >
                          <HistoryIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rep)}
                          className="rounded-lg border border-brand-border p-1.5 text-brand-error hover:bg-red-50"
                          title="Delete report"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Revisions & Calculation Audit Modal */}
      <Modal
        open={Boolean(revisionsBundle)}
        onClose={() => setRevisionsBundle(null)}
        title={`Audit & Revisions — ${revisionsBundle?.report?.reportNumber || ''}`}
        size="lg"
        footer={
          <button type="button" className="btn-secondary" onClick={() => setRevisionsBundle(null)}>
            Close
          </button>
        }
      >
        {revisionsBundle && (
          <div className="space-y-5 text-sm">
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                Revision History ({revisionsBundle.revisions.length})
              </h4>
              {revisionsBundle.revisions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-brand-border p-4 text-xs text-brand-muted">
                  No revisions recorded yet (only initial creation).
                </p>
              ) : (
                <div className="divide-y divide-brand-border rounded-lg border border-brand-border">
                  {revisionsBundle.revisions.map((rev) => (
                    <div key={rev.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                      <span className="font-medium text-brand-text">{rev.revisionReason}</span>
                      <span className="text-brand-muted">{formatDateTime(rev.timestamp)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                Generated PDFs ({revisionsBundle.generatedFiles.length})
              </h4>
              {revisionsBundle.generatedFiles.length === 0 ? (
                <p className="rounded-lg border border-dashed border-brand-border p-4 text-xs text-brand-muted">
                  No PDFs archived yet.
                </p>
              ) : (
                <div className="divide-y divide-brand-border rounded-lg border border-brand-border">
                  {revisionsBundle.generatedFiles.map((gf) => (
                    <div key={gf.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                      <div>
                        <div className="font-medium text-navy">{gf.fileName}</div>
                        <div className="text-brand-muted">{formatDateTime(gf.generatedAt)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => triggerDownload(gf.pdfBlob, gf.fileName)}
                        className="btn-secondary py-1 text-xs"
                      >
                        Download
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Report"
        confirmLabel="Delete Permanently"
        message={`Are you sure you want to permanently delete report "${deleteTarget?.reportNumber}" along with all its tank samples, revisions, and archived PDFs?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
