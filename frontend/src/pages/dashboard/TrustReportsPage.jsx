import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  Loader2,
  QrCode,
  X,
} from 'lucide-react';
import DashboardCard from '../../components/DashboardCard';
import EmptyState from '../../components/EmptyState';
import { useToast } from '../../context/ToastContext';
import {
  fetchReportById,
  fetchReports,
  generateTrustReport,
  getReportDownloadUrl,
  revokeOwnReport,
} from '../../services/reportService';

const REPORT_BADGES = {
  Valid: 'border-clarivo-cyan/50 bg-clarivo-cyan/10 text-clarivo-cyan',
  Revoked: 'border-red-500/50 bg-red-950/40 text-red-300',
  Expired: 'border-amber-400/50 bg-amber-950/30 text-amber-200',
};

const TrustReportsPage = () => {
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [qrModal, setQrModal] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await fetchReports();
      setReports(res.data?.reports || []);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Load Failed',
        message: err.message || 'Unable to load trust reports.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await generateTrustReport();
      addToast({
        type: 'success',
        title: 'Report Generated',
        message: `Report ${res.data?.report?.reportId} is ready for download.`,
      });
      await loadReports();
      setQrModal({
        report: res.data.report,
        qrCodeDataUrl: res.data.qrCodeDataUrl,
        publicVerifyUrl: res.data.publicVerifyUrl,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Generation Failed',
        message: err.message || 'Unable to generate PDF trust report.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenQr = async (id) => {
    try {
      const res = await fetchReportById(id);
      setQrModal(res.data);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Error',
        message: err.message || 'Unable to load QR verification details.',
      });
    }
  };

  const handleRevoke = async (id, reportId) => {
    try {
      await revokeOwnReport(id, 'Revoked by account owner');
      addToast({
        type: 'info',
        title: 'Report Revoked',
        message: `Report ${reportId} has been marked Revoked.`,
      });
      await loadReports();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Revoke Failed',
        message: err.message || 'Unable to revoke report.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <DashboardCard
        title="Trust Reports"
        subtitle="Generate official CLARIVO PDF Trust Reports with QR public validation"
        icon={FileText}
        action={
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="btn-primary"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating PDF...
              </>
            ) : (
              <>
                <FilePlus2 className="h-4 w-4" />
                Generate PDF Report
              </>
            )}
          </button>
        }
      >
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-clarivo-cyan" />
          </div>
        ) : reports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No Trust Reports Generated Yet"
            description="Generate a PDF Trust Report to snapshot your current Trust Score, evidence breakdown, and a QR code for public validation."
            action={
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="btn-primary"
              >
                <FilePlus2 className="h-4 w-4" />
                Generate First Trust Report
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-clarivo-border text-xs uppercase tracking-wider text-clarivo-muted">
                  <th className="pb-3 pr-4 font-semibold">Report ID</th>
                  <th className="pb-3 pr-4 font-semibold">Generated</th>
                  <th className="pb-3 pr-4 font-semibold">Score Snapshot</th>
                  <th className="pb-3 pr-4 font-semibold">Status</th>
                  <th className="pb-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-clarivo-border/60">
                {reports.map((r) => (
                  <tr key={r._id} className="text-clarivo-text">
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-clarivo-cyan">
                      {r.reportId}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-clarivo-muted">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 pr-4 text-xs">
                      <span className="font-semibold text-clarivo-text">
                        {r.trustScoreAtGeneration}/100
                      </span>{' '}
                      <span className="text-clarivo-muted">
                        ({r.trustLevelAtGeneration})
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          REPORT_BADGES[r.status] || REPORT_BADGES.Valid
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenQr(r._id)}
                          className="rounded-lg border border-clarivo-border bg-clarivo-bg p-1.5 text-clarivo-muted hover:border-clarivo-cyan/60 hover:text-clarivo-cyan"
                          title="Show QR validation"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                        </button>
                        <a
                          href={getReportDownloadUrl(r._id)}
                          className="rounded-lg border border-clarivo-border bg-clarivo-bg p-1.5 text-clarivo-muted hover:border-clarivo-violet/60 hover:text-clarivo-violet"
                          title="Download PDF"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        {r.status === 'Valid' && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(r._id, r.reportId)}
                            className="rounded-lg border border-clarivo-border bg-clarivo-bg p-1.5 text-clarivo-muted hover:border-red-500/50 hover:text-red-300"
                            title="Revoke report"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardCard>

      {/* QR Preview Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-card relative w-full max-w-md p-6 border-clarivo-border">
            <button
              type="button"
              onClick={() => setQrModal(null)}
              className="absolute right-4 top-4 text-clarivo-muted hover:text-clarivo-text"
              aria-label="Close QR modal"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-serif text-xl font-semibold text-clarivo-text">
              QR Public Validation
            </h3>
            <p className="mt-1 text-xs text-clarivo-muted">
              Report ID:{' '}
              <span className="font-mono text-clarivo-cyan">
                {qrModal.report?.reportId}
              </span>
            </p>

            <div className="my-5 flex justify-center rounded-2xl bg-white p-4">
              <img
                src={qrModal.qrCodeDataUrl}
                alt="Report verification QR code"
                className="h-44 w-44"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to={`/verify/${qrModal.report?.verificationId}`}
                target="_blank"
                className="btn-secondary text-xs"
              >
                Open Public Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <a
                href={getReportDownloadUrl(qrModal.report?._id)}
                className="btn-primary text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrustReportsPage;
