import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  CalendarCheck,
  Users,
  Droplets,
  FileEdit,
  Clock,
  Plus,
  FileSpreadsheet,
  Calculator,
  History,
  Search,
  Eye,
  Download,
  DatabaseBackup,
  ArrowUpDown,
} from 'lucide-react';
import { db } from '../database/db.js';
import { listReportsWithSummary } from '../services/reportService.js';
import { triggerDownload } from '../services/backupService.js';
import { formatDate, todayIsoDate } from '../utils/format.js';
import { useSettings } from '../hooks/useSettings.jsx';
import { useToast } from '../hooks/useToast.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

export default function Dashboard() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [tankCount, setTankCount] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortField, setSortField] = useState('analysisDate');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [reps, custs, tanks] = await Promise.all([
          listReportsWithSummary(),
          db.customers.count(),
          db.tankSamples.count(),
        ]);
        if (!active) return;
        setReports(reps);
        setCustomerCount(custs);
        setTankCount(tanks);
      } catch (err) {
        toast.error(err.message || 'Failed to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  const stats = useMemo(() => {
    const today = todayIsoDate();
    return {
      totalReports: reports.length,
      todayReports: reports.filter((r) => (r.analysisDate || '').slice(0, 10) === today).length,
      totalCustomers: customerCount,
      totalTanks: tankCount,
      draftReports: reports.filter((r) => r.status === 'Draft').length,
      pendingReviews: reports.filter((r) => r.status === 'Pending Review').length,
    };
  }, [reports, customerCount, tankCount]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports
      .filter((r) => {
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        if (!q) return true;
        return (
          (r.reportNumber || '').toLowerCase().includes(q) ||
          (r.customerName || '').toLowerCase().includes(q) ||
          (r.village || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const va = String(a[sortField] ?? '');
        const vb = String(b[sortField] ?? '');
        const cmp = va.localeCompare(vb, undefined, { numeric: true });
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [reports, search, statusFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  if (loading) return <LoadingSpinner label="Loading laboratory dashboard..." />;

  const statCards = [
    { label: 'Total Reports', value: stats.totalReports, icon: FileText, tone: 'text-brand-blue bg-sky-50' },
    { label: 'Generated Today', value: stats.todayReports, icon: CalendarCheck, tone: 'text-brand-green bg-emerald-50' },
    { label: 'Total Customers', value: stats.totalCustomers, icon: Users, tone: 'text-navy bg-slate-100' },
    { label: 'Total Tank Samples', value: stats.totalTanks, icon: Droplets, tone: 'text-cyan-700 bg-cyan-50' },
    { label: 'Draft Reports', value: stats.draftReports, icon: FileEdit, tone: 'text-slate-700 bg-slate-100' },
    { label: 'Pending Reviews', value: stats.pendingReviews, icon: Clock, tone: 'text-amber-700 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Backup reminder banner */}
      {!settings.lastBackupAt && reports.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-center gap-2.5">
            <DatabaseBackup className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              All data is stored locally in this browser. No backup has been created yet — export a ZIP backup regularly.
            </span>
          </div>
          <Link to="/backup" className="font-semibold text-amber-900 underline hover:no-underline">
            Create Backup
          </Link>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {statCards.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-brand-muted">{label}</span>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-navy">{value}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card p-5">
        <h2 className="mb-3 text-sm font-semibold text-brand-text">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Link to="/new-analysis" className="btn-primary justify-start px-4 py-3">
            <Plus className="h-4 w-4" />
            <span>New Water Analysis</span>
          </Link>
          <Link to="/excel-calculations?mode=upload" className="btn-secondary justify-start px-4 py-3">
            <FileSpreadsheet className="h-4 w-4 text-brand-green" />
            <span>Upload Excel Workbook</span>
          </Link>
          <Link to="/excel-calculations?mode=manual" className="btn-secondary justify-start px-4 py-3">
            <Calculator className="h-4 w-4 text-brand-blue" />
            <span>Enter Manual Readings</span>
          </Link>
          <Link to="/history" className="btn-secondary justify-start px-4 py-3">
            <History className="h-4 w-4 text-navy" />
            <span>View Report History</span>
          </Link>
          <Link to="/customers" className="btn-secondary justify-start px-4 py-3">
            <Users className="h-4 w-4 text-brand-blue" />
            <span>Manage Customers</span>
          </Link>
        </div>
      </div>

      {/* Recent Reports Table */}
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-brand-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-brand-text">Recent Water Analysis Reports</h2>
            <p className="text-xs text-brand-muted">
              Live data stored in local IndexedDB ({filtered.length} matching)
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search report, customer, village..."
                className="input-field pl-9 sm:w-64"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input-field sm:w-40"
            >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="Finalized">Finalized</option>
            </select>
          </div>
        </div>

        {paginated.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No water analysis reports yet"
            description="Create a new report manually or upload your Excel calculation workbook to get started."
            action={
              <Link to="/new-analysis" className="btn-primary">
                <Plus className="h-4 w-4" />
                Create First Report
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-brand-border bg-slate-50 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                  <tr>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('reportNumber')}
                        className="inline-flex items-center gap-1 hover:text-brand-text"
                      >
                        Report No <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('customerName')}
                        className="inline-flex items-center gap-1 hover:text-brand-text"
                      >
                        Customer <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Village</th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('analysisDate')}
                        className="inline-flex items-center gap-1 hover:text-brand-text"
                      >
                        Date <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-center">Tanks</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {paginated.map((rep) => (
                    <tr key={rep.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-navy">{rep.reportNumber}</td>
                      <td className="px-4 py-3 font-medium text-brand-text">{rep.customerName}</td>
                      <td className="px-4 py-3 text-brand-muted">{rep.village}</td>
                      <td className="px-4 py-3 text-brand-muted">
                        {formatDate(rep.analysisDate, settings.dateFormat)}
                      </td>
                      <td className="px-4 py-3 text-center font-medium text-brand-text">{rep.tankCount}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={rep.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/reports/${rep.id}`)}
                            className="rounded-lg border border-brand-border p-1.5 text-brand-blue hover:bg-sky-50"
                            title="Open report"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {rep.latestPdf && (
                            <button
                              type="button"
                              onClick={() => triggerDownload(rep.latestPdf.pdfBlob, rep.latestPdf.fileName)}
                              className="rounded-lg border border-brand-border p-1.5 text-brand-green hover:bg-emerald-50"
                              title="Download saved PDF"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-brand-border px-4 py-3 text-xs text-brand-muted">
                <span>
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn-secondary py-1 text-xs"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary py-1 text-xs"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
