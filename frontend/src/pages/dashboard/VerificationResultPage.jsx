import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import DashboardCard from '../../components/DashboardCard';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  deleteEvidenceRecord,
  fetchEvidenceById,
  fetchVerificationResult,
  getPrivateEvidenceFileUrl,
  triggerVerification,
} from '../../services/evidenceService';
import { fetchTrustScore } from '../../services/trustScoreService';

const CHECK_ICON = {
  passed: { icon: CheckCircle2, color: 'text-clarivo-cyan' },
  warning: { icon: AlertTriangle, color: 'text-amber-300' },
  failed: { icon: XCircle, color: 'text-red-400' },
  skipped: { icon: Info, color: 'text-clarivo-muted' },
};

const AI_RISK_BADGES = {
  'LOW RISK': 'border-clarivo-cyan/50 bg-clarivo-cyan/10 text-clarivo-cyan',
  'NEEDS REVIEW': 'border-amber-400/50 bg-amber-950/30 text-amber-200',
  'HIGH RISK': 'border-red-500/50 bg-red-950/40 text-red-300',
};

const EXTRACTED_FIELD_LABELS = [
  { key: 'organizationName', label: 'Organization / Institution' },
  { key: 'holderName', label: 'Holder / Recipient Name' },
  { key: 'documentTitle', label: 'Document / Certificate Title' },
  { key: 'details', label: 'Course / Internship / Details' },
  { key: 'duration', label: 'Duration' },
  { key: 'issueDate', label: 'Issue Date' },
  { key: 'expiryDate', label: 'Expiry Date' },
  { key: 'referenceNumber', label: 'Reference / Certificate No.' },
  { key: 'authorizedSignatory', label: 'Authorized Signatory' },
];

const VerificationResultPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [evidence, setEvidence] = useState(null);
  const [result, setResult] = useState(null);
  const [trustScore, setTrustScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningVerify, setRunningVerify] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const evRes = await fetchEvidenceById(id);
      const ev = evRes.data?.evidence;
      setEvidence(ev);

      try {
        const [resRes, scoreRes] = await Promise.all([
          fetchVerificationResult(id),
          fetchTrustScore().catch(() => null),
        ]);
        setResult(resRes.data?.result || null);
        setTrustScore(scoreRes?.data?.trustScore || null);
      } catch {
        setResult(null);
      }
    } catch (err) {
      setError(err.message || 'Unable to load verification report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleRerun = async () => {
    setRunningVerify(true);
    try {
      const res = await triggerVerification(id);
      setEvidence(res.data?.evidence);
      setResult(res.data?.result);
      const scoreRes = await fetchTrustScore().catch(() => null);
      if (scoreRes?.data?.trustScore) {
        setTrustScore(scoreRes.data.trustScore);
      }
      addToast({
        type: 'success',
        title: 'Verification Updated',
        message: `Completed with status: ${res.data?.result?.status}`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Verification Failed',
        message: err.message || 'Unable to run verification.',
      });
    } finally {
      setRunningVerify(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteEvidenceRecord(id);
      addToast({
        type: 'info',
        title: 'Evidence Deleted',
        message: 'The evidence record and private files have been removed.',
      });
      navigate('/dashboard/history', { replace: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message || 'Unable to delete evidence.',
      });
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-clarivo-cyan" />
        <p className="mt-3 text-xs uppercase tracking-widest text-clarivo-muted">
          Loading Verification Report...
        </p>
      </div>
    );
  }

  if (error || !evidence) {
    return (
      <DashboardCard title="Verification Report" icon={FileSearch}>
        <p className="text-sm text-red-300">{error || 'Evidence not found.'}</p>
        <Link to="/dashboard/history" className="btn-secondary mt-4">
          <ArrowLeft className="h-4 w-4" />
          Back to Verification History
        </Link>
      </DashboardCard>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/dashboard/history" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to History
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRerun}
            disabled={runningVerify}
            className="btn-primary"
          >
            {runningVerify ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                {result ? 'Re-run Verification' : 'Run Verification'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="btn-secondary border-red-500/40 text-red-300 hover:border-red-400 hover:text-red-200"
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>

      {/* Summary Header Card */}
      <DashboardCard
        title={evidence.title}
        subtitle={`Category: ${evidence.category} • Submitted ${new Date(
          evidence.createdAt
        ).toLocaleString()}`}
        icon={FileSearch}
        action={<StatusBadge status={result?.status || evidence.status} />}
      >
        {evidence.description && (
          <p className="mb-4 text-sm text-clarivo-muted">
            {evidence.description}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Verification Status
            </p>
            <div className="mt-2">
              <StatusBadge status={result?.status || evidence.status} />
            </div>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Confidence Indicator
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-text">
              {typeof result?.confidenceScore === 'number'
                ? `${result.confidenceScore}% (AI-assisted estimate)`
                : 'Not applicable'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.confidenceNote ||
                'Technical checks do not produce a statistical authenticity score.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              SHA-256 Fingerprint
            </p>
            <p className="mt-1.5 truncate font-mono text-xs text-clarivo-cyan">
              {evidence.primaryHash}
            </p>
          </div>
        </div>

        {/* Private File Links */}
        <div className="mt-5 border-t border-clarivo-border/80 pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
            Submitted Files (Authenticated Access Only)
          </p>
          <div className="flex flex-wrap gap-2.5">
            {evidence.files?.map((f, idx) => (
              <a
                key={`${f.sha256Hash}-${idx}`}
                href={getPrivateEvidenceFileUrl(evidence._id, idx)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-clarivo-border bg-clarivo-bg/80 px-3.5 py-2 text-xs text-clarivo-text hover:border-clarivo-cyan/60 hover:text-clarivo-cyan"
              >
                <span>{f.originalName}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>
      </DashboardCard>

      {result ? (
        <>
          {/* Explanation & Recommended Next Action */}
          <div className="grid gap-6 lg:grid-cols-2">
            <DashboardCard
              title="Explanation of Result"
              subtitle="Technical inspection vs. genuine authenticity"
              icon={Info}
            >
              <p className="text-sm leading-relaxed text-clarivo-text">
                {result.explanation}
              </p>
              <p className="mt-3 rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-3 text-xs text-clarivo-muted">
                Note: Automated digital checks inspect file structure,
                metadata, hashes, and text signals. They cannot guarantee legal
                or issuer authenticity with 100% certainty.
              </p>
            </DashboardCard>

            <DashboardCard
              title="Recommended Next Action"
              subtitle="Suggested follow-up step"
              icon={ShieldAlert}
            >
              <p className="text-sm leading-relaxed text-clarivo-text">
                {result.recommendedAction}
              </p>
            </DashboardCard>
          </div>

          {/* Transparent Individual Score Breakdown */}
          {result.scoreBreakdown && (
            <DashboardCard
              title="Evidence Score Breakdown"
              subtitle={result.scoreBreakdown.summary}
              icon={CheckCircle2}
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-3.5 text-xs">
                  <p className="text-clarivo-muted">Deterministic Checks</p>
                  <p className="mt-1 text-base font-semibold text-clarivo-cyan">
                    {result.scoreBreakdown.deterministicContribution} / 35
                  </p>
                </div>
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-3.5 text-xs">
                  <p className="text-clarivo-muted">Content &amp; Completeness</p>
                  <p className="mt-1 text-base font-semibold text-clarivo-text">
                    {result.scoreBreakdown.completenessContribution} / 25
                  </p>
                </div>
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-3.5 text-xs">
                  <p className="text-clarivo-muted">AI Analysis</p>
                  <p className="mt-1 text-base font-semibold text-clarivo-violet">
                    {result.scoreBreakdown.aiContribution} / 40
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-3.5 text-xs">
                  <p className="font-semibold uppercase tracking-wider text-clarivo-cyan">
                    Positive Findings
                  </p>
                  {result.scoreBreakdown.positiveFindings?.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-clarivo-text">
                      {result.scoreBreakdown.positiveFindings.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-clarivo-muted">None recorded.</p>
                  )}
                </div>

                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-3.5 text-xs">
                  <p className="font-semibold uppercase tracking-wider text-red-300">
                    Negative Findings
                  </p>
                  {result.scoreBreakdown.negativeFindings?.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-red-200">
                      {result.scoreBreakdown.negativeFindings.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-clarivo-muted">None recorded.</p>
                  )}
                </div>

                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-3.5 text-xs">
                  <p className="font-semibold uppercase tracking-wider text-amber-300">
                    Missing Information
                  </p>
                  {result.scoreBreakdown.missingFindings?.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-clarivo-text">
                      {result.scoreBreakdown.missingFindings.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-clarivo-muted">None noted.</p>
                  )}
                </div>
              </div>
            </DashboardCard>
          )}

          {/* AI-Powered Evidence Analysis Report */}
          <DashboardCard
            title="AI Evidence Analysis"
            subtitle={
              result.aiAnalysis?.status === 'completed'
                ? `${result.aiAnalysis.provider?.toUpperCase() || 'GEMINI'} (${
                    result.aiAnalysis.model || 'default'
                  }) • Analyzed ${
                    result.aiAnalysis.analyzedAt
                      ? new Date(result.aiAnalysis.analyzedAt).toLocaleString()
                      : ''
                  }`
                : 'Structured AI document inspection'
            }
            icon={Sparkles}
            action={
              result.aiAnalysis?.riskClassification ? (
                <span
                  className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                    AI_RISK_BADGES[result.aiAnalysis.riskClassification] ||
                    AI_RISK_BADGES['NEEDS REVIEW']
                  }`}
                >
                  {result.aiAnalysis.riskClassification}
                </span>
              ) : (
                <span className="inline-flex rounded-full border border-clarivo-border bg-clarivo-bg px-3 py-1 text-xs font-medium capitalize text-clarivo-muted">
                  {result.aiAnalysis?.status || 'unavailable'}
                </span>
              )
            }
          >
            {result.aiAnalysis?.status !== 'completed' ? (
              <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4 text-xs leading-relaxed text-clarivo-muted">
                <p className="font-semibold text-clarivo-text">
                  AI Analysis Status:{' '}
                  <span className="capitalize">
                    {result.aiAnalysis?.status || 'unavailable'}
                  </span>
                </p>
                <p className="mt-1">
                  {result.aiAnalysis?.errorMessage ||
                    'AI analysis was not performed for this submission. Deterministic technical checks remain intact above.'}
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Extracted Information */}
                <div>
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                    Extracted Document Information
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {EXTRACTED_FIELD_LABELS.map(({ key, label }) => (
                      <div
                        key={key}
                        className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-3"
                      >
                        <p className="text-[11px] font-medium text-clarivo-muted">
                          {label}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-clarivo-text">
                          {result.aiAnalysis?.extractedInfo?.[key] ||
                            'Not present in document'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Observations, Missing Info, Inconsistencies, Suspicious Indicators */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-cyan">
                      Positive Observations
                    </p>
                    {result.aiAnalysis.positiveObservations?.length > 0 ? (
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-clarivo-text">
                        {result.aiAnalysis.positiveObservations.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-clarivo-muted">None noted.</p>
                    )}
                  </div>

                  <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                      Missing Information
                    </p>
                    {result.aiAnalysis.missingInformation?.length > 0 ? (
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-clarivo-text">
                        {result.aiAnalysis.missingInformation.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-clarivo-muted">
                        No expected fields flagged as missing.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-violet">
                      Inconsistencies
                    </p>
                    {result.aiAnalysis.inconsistencies?.length > 0 ? (
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-clarivo-text">
                        {result.aiAnalysis.inconsistencies.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-clarivo-muted">
                        No internal inconsistencies detected.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-red-300">
                      Suspicious Indicators
                    </p>
                    {result.aiAnalysis.suspiciousIndicators?.length > 0 ? (
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-red-200">
                        {result.aiAnalysis.suspiciousIndicators.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-clarivo-muted">
                        No significant suspicious indicators detected.
                      </p>
                    )}
                  </div>
                </div>

                {/* Unverified Claims & External Checks Not Performed */}
                {(result.aiAnalysis.unverifiedClaims?.length > 0 ||
                  result.aiAnalysis.externalChecksNotPerformed?.length > 0) && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                        Unverified Claims
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-clarivo-muted">
                        {(result.aiAnalysis.unverifiedClaims || []).map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Individual Evidence Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-cyan">
              {typeof result?.individualScore === 'number'
                ? `${result.individualScore} / 100`
                : 'Not yet scored'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              {result?.scoreBreakdown?.summary ||
                'Calculated strictly from this evidence item’s findings.'}
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Overall Account Trust Score
            </p>
            <p className="mt-1.5 text-sm font-semibold text-clarivo-violet">
              {trustScore?.hasSufficientEvidence
                ? `${trustScore.score} / 100 (${trustScore.trustLevel})`
                : 'Insufficient Evidence'}
            </p>
            <p className="mt-1 text-[11px] text-clarivo-muted">
              Aggregated across all unique evaluated account evidence.
            </p>
          </div>

          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                        External Checks Not Performed
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-clarivo-muted">
                        {(result.aiAnalysis.externalChecksNotPerformed || []).map(
                          (item, i) => (
                            <li key={i}>{item}</li>
                          )
                        )}
                      </ul>
                    </div>
                  </div>
                )}

                {/* AI Explanation & Recommended Action */}
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4 text-xs leading-relaxed">
                  <p className="font-semibold text-clarivo-text">
                    AI Explanation of Findings
                  </p>
                  <p className="mt-1 text-clarivo-muted">
                    {result.aiAnalysis.explanation}
                  </p>
                  <p className="mt-3 font-semibold text-clarivo-text">
                    Recommended Next Action
                  </p>
                  <p className="mt-1 text-clarivo-cyan">
                    {result.aiAnalysis.recommendedAction}
                  </p>
                  <p className="mt-3 border-t border-clarivo-border/70 pt-2.5 text-[11px] text-clarivo-muted">
                    Disclaimer: Risk classifications indicate document-analysis
                    risk only and do not prove that a certificate or document is
                    legally genuine or authentic.
                  </p>
                </div>
              </div>
            )}
          </DashboardCard>

          {/* Checks Performed */}
          <DashboardCard
            title="Checks Performed"
            subtitle="Detailed breakdown of deterministic and AI pipeline steps"
            icon={CheckCircle2}
          >
            <div className="space-y-3">
              {result.checksPerformed?.map((chk, idx) => {
                // Single source of truth: if AI analysis completed, never render its check row as skipped
                let effectiveStatus = chk.status;
                if (
                  chk.name?.toLowerCase().includes('ai evidence analysis') &&
                  result.aiAnalysis?.status === 'completed' &&
                  chk.status === 'skipped'
                ) {
                  effectiveStatus =
                    result.aiAnalysis?.riskClassification === 'LOW RISK'
                      ? 'passed'
                      : 'warning';
                }
                const cfg = CHECK_ICON[effectiveStatus] || CHECK_ICON.skipped;
                const Icon = cfg.icon;
                return (
                  <div
                    key={`${chk.name}-${idx}`}
                    className="flex items-start gap-3 rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4"
                  >
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.color}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-clarivo-text">
                          {chk.name}
                        </p>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-clarivo-muted">
                          {effectiveStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-clarivo-muted">
                        {chk.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </DashboardCard>

          {/* Issues Detected */}
          <DashboardCard
            title="Issues Detected"
            subtitle="Anomalies or risk signals flagged during verification"
            icon={AlertTriangle}
          >
            {result.issuesDetected?.length === 0 ? (
              <p className="text-sm text-clarivo-muted">
                No technical anomalies or suspicious signals were detected in
                the inspected files.
              </p>
            ) : (
              <div className="space-y-3">
                {result.issuesDetected.map((issue, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-red-500/35 bg-red-950/20 p-4"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-red-300">
                        {issue.severity} severity
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-clarivo-text">
                        {issue.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardCard>
        </>
      ) : (
        <DashboardCard title="Verification Pending" icon={Info}>
          <p className="text-sm text-clarivo-muted">
            No verification result has been generated for this evidence yet.
            Click &ldquo;Run Verification&rdquo; above to start inspection.
          </p>
        </DashboardCard>
      )}
    </div>
  );
};

export default VerificationResultPage;
