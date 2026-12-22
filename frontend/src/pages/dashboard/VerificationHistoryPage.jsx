import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  History,
  Loader2,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import DashboardCard from '../../components/DashboardCard';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  deleteEvidenceRecord,
  fetchEvidenceList,
} from '../../services/evidenceService';
import { fetchReports, getReportDownloadUrl } from '../../services/reportService';
import { fetchTrustScoreHistory } from '../../services/trustScoreService';
import { EVIDENCE_CATEGORIES } from '../../utils/constants';

const STATUS_OPTIONS = [
  'AI Analysis Completed',
  'Verified',
  'Suspicious',
  'Inconclusive',
  'AI Analysis Unavailable',
  'Processing',
  'Failed',
];

const VerificationHistoryPage = () => {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('evidence');

  // Evidence state & filters
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  // Score history & Reports state
  const [scoreHistory, setScoreHistory] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState('');

  const loadEvidence = async () => {
    setLoading(true);
    try {
      const res = await fetchEvidenceList({
        page,
        limit: 10,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(category ? { category } : {}),
        ...(status ? { status } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      });
      setItems(res.data?.evidence || []);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Load Failed',
        message: err.message || 'Unable to load verification history.',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSecondaryTabs = async () => {
    setLoading(true);
    try {
      const [histRes, repRes] = await Promise.all([
        fetchTrustScoreHistory(50),
        fetchReports(),
      ]);
      setScoreHistory(histRes.data?.history || []);
      setReports(repRes.data?.reports || []);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Load Failed',
        message: err.message || 'Unable to load history data.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'evidence') {
      loadEvidence();
    } else {
      loadSecondaryTabs();
    }
  }, [activeTab, page, category, status, startDate, endDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadEvidence();
  };

  const handleDelete = async (id, title) => {
    setDeletingId(id);
    try {
      await deleteEvidenceRecord(id);
      addToast({
        type: 'info',
        title: 'Evidence Deleted',
        message: `"${title}" has been removed.`,
      });
      loadEvidence();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message || 'Unable to delete evidence.',
      });
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'evidence', label: 'Evidence & Results' },
          { id: 'scores', label: 'Trust Score Changes' },
          { id: 'reports', label: 'Generated PDF Reports' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-clarivo-royal text-clarivo-text border border-clarivo-violet/60 shadow-neon-purple'
                : 'bg-clarivo-surface text-clarivo-muted border border-clarivo-border hover:text-clarivo-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'evidence' && (
        <DashboardCard
          title="Evidence & Verification History"
          subtitle={`Showing ${pagination.total} total record(s)`}
          icon={History}
        >
          {/* Search & Filters */}
          <form
            onSubmit={handleSearchSubmit}
            className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-clarivo-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title or description..."
                className="input-field py-2 pl-9 text-xs"
              />
            </div>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="input-field py-2 text-xs"
            >
              <option value="">All Categories</option>
              {EVIDENCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="input-field py-2 text-xs"
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                aria-label="Start date"
                className="input-field py-2 text-xs"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                aria-label="End date"
                className="input-field py-2 text-xs"
              />
            </div>
          </form>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-clarivo-cyan" />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={History}
              title="No Matching Records"
              description="No evidence submissions match your current filters."
              action={
                <Link to="/dashboard/new-verification" className="btn-primary">
                  <PlusCircle className="h-4 w-4" />
                  Start New Verification
                </Link>
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-clarivo-border text-xs uppercase tracking-wider text-clarivo-muted">
                      <th className="py-3 pr-4 font-semibold align-middle">
                        Title
                      </th>
                      <th className="py-3 pr-4 font-semibold align-middle">
                        Category
                      </th>
                      <th className="w-32 whitespace-nowrap py-3 pr-4 font-semibold align-middle">
                        Submitted
                      </th>
                      <th className="w-32 whitespace-nowrap py-3 pr-4 font-semibold align-middle">
                        Updated
                      </th>
                      <th className="whitespace-nowrap py-3 pr-4 font-semibold align-middle">
                        Status
                      </th>
                      <th className="whitespace-nowrap py-3 text-right font-semibold align-middle">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-clarivo-border/60">
                    {items.map((item) => (
                      <tr key={item._id} className="text-clarivo-text">
                        <td className="max-w-[220px] py-3.5 pr-4 font-medium align-middle">
                          <Link
                            to={`/dashboard/evidence/${item._id}/result`}
                            className="block truncate hover:text-clarivo-cyan"
                          >
                            {item.title}
                          </Link>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-clarivo-muted align-middle">
                          {item.category}
                        </td>
                        <td className="w-32 whitespace-nowrap py-3.5 pr-4 text-xs tabular-nums text-clarivo-muted align-middle">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="w-32 whitespace-nowrap py-3.5 pr-4 text-xs tabular-nums text-clarivo-muted align-middle">
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap py-3.5 pr-4 align-middle">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="whitespace-nowrap py-3.5 text-right align-middle">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/dashboard/evidence/${item._id}/result`}
                              className="rounded-lg border border-clarivo-border bg-clarivo-bg p-1.5 text-clarivo-muted hover:border-clarivo-cyan/60 hover:text-clarivo-cyan"
                              title="View details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDelete(item._id, item.title)}
                              disabled={deletingId === item._id}
                              className="rounded-lg border border-clarivo-border bg-clarivo-bg p-1.5 text-clarivo-muted hover:border-red-500/50 hover:text-red-300"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-5 flex items-center justify-between border-t border-clarivo-border/80 pt-4 text-xs text-clarivo-muted">
                  <span>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                      className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </DashboardCard>
      )}

      {activeTab === 'scores' && (
        <DashboardCard
          title="Trust Score Change Log"
          subtitle="Historical trust score calculations"
          icon={History}
        >
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-clarivo-cyan" />
            </div>
          ) : scoreHistory.length === 0 ? (
            <p className="py-6 text-center text-sm text-clarivo-muted">
              No trust score changes recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {scoreHistory.map((h) => (
                <div
                  key={h._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4 text-xs"
                >
                  <div>
                    <p className="font-semibold text-clarivo-text">{h.reason}</p>
                    <p className="mt-0.5 text-clarivo-muted">
                      {new Date(h.createdAt).toLocaleString()} &middot;{' '}
                      {h.evidenceCount} evidence item(s)
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-clarivo-cyan">
                      {h.score}/100
                    </span>
                    <p className="text-clarivo-muted">{h.trustLevel}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      )}

      {activeTab === 'reports' && (
        <DashboardCard
          title="Generated PDF Reports"
          subtitle="Snapshots with public QR validation status"
          icon={History}
        >
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-clarivo-cyan" />
            </div>
          ) : reports.length === 0 ? (
            <p className="py-6 text-center text-sm text-clarivo-muted">
              No PDF Trust Reports generated yet.
            </p>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div
                  key={r._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4 text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold text-clarivo-cyan">
                      {r.reportId}
                    </p>
                    <p className="mt-0.5 text-clarivo-muted">
                      Generated {new Date(r.createdAt).toLocaleString()} &middot;
                      Score {r.trustScoreAtGeneration}/100 (
                      {r.trustLevelAtGeneration})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-clarivo-text">
                      {r.status}
                    </span>
                    <a
                      href={getReportDownloadUrl(r._id)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      PDF
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      )}
    </div>
  );
};

export default VerificationHistoryPage;
