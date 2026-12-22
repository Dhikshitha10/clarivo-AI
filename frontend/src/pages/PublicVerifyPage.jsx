import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldX,
  XCircle,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { fetchPublicReportVerification } from '../services/reportService';

const STATUS_DISPLAY = {
  Valid: {
    icon: CheckCircle2,
    color: 'text-clarivo-cyan',
    badge: 'border-clarivo-cyan/50 bg-clarivo-cyan/10 text-clarivo-cyan',
    label: 'Valid Report',
  },
  Revoked: {
    icon: ShieldX,
    color: 'text-red-400',
    badge: 'border-red-500/50 bg-red-950/40 text-red-300',
    label: 'Revoked Report',
  },
  Expired: {
    icon: AlertTriangle,
    color: 'text-amber-300',
    badge: 'border-amber-400/50 bg-amber-950/30 text-amber-200',
    label: 'Expired Report',
  },
};

const PublicVerifyPage = () => {
  const { verificationId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const verify = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchPublicReportVerification(verificationId);
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(err.message || 'Verification record not found.');
      } finally {
        if (active) setLoading(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
  }, [verificationId]);

  const statusMeta =
    STATUS_DISPLAY[data?.status] || STATUS_DISPLAY.Valid;
  const StatusIcon = statusMeta.icon;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-clarivo-bg px-4 py-8 text-clarivo-text">
      <div className="mx-auto flex w-full max-w-xl items-center justify-between">
        <BrandLogo to="/" showTagline />
        <Link
          to="/"
          className="text-xs font-medium text-clarivo-muted hover:text-clarivo-cyan"
        >
          Platform Home
        </Link>
      </div>

      <main className="mx-auto my-8 w-full max-w-xl">
        <div className="glass-card p-6 sm:p-8 border-clarivo-border">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clarivo-cyan">
            Public Report Validation
          </p>

          {loading ? (
            <div className="flex flex-col items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-clarivo-cyan" />
              <p className="mt-3 text-xs text-clarivo-muted">
                Validating report signature...
              </p>
            </div>
          ) : error || !data ? (
            <div className="py-8 text-center">
              <XCircle className="mx-auto h-10 w-10 text-red-400" />
              <h1 className="mt-4 font-serif text-2xl font-semibold text-clarivo-text">
                Report Not Found
              </h1>
              <p className="mt-2 text-sm text-clarivo-muted">{error}</p>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              <div className="flex items-center justify-between gap-4 border-b border-clarivo-border pb-4">
                <div className="flex items-center gap-3">
                  <StatusIcon className={`h-7 w-7 ${statusMeta.color}`} />
                  <div>
                    <h1 className="font-serif text-2xl font-semibold text-clarivo-text">
                      {statusMeta.label}
                    </h1>
                    <p className="font-mono text-xs text-clarivo-muted">
                      {data.reportId}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badge}`}
                >
                  {data.status}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                    Report ID
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-clarivo-cyan">
                    {data.reportId}
                  </p>
                </div>

                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                    Generation Date
                  </p>
                  <p className="mt-1 text-sm font-medium text-clarivo-text">
                    {new Date(data.generatedAt).toUTCString()}
                  </p>
                </div>

                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                    Trust Score at Generation
                  </p>
                  <p className="mt-1 text-xl font-bold text-clarivo-text">
                    {data.trustScoreAtGeneration} / 100
                  </p>
                </div>

                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                    Trust Level at Generation
                  </p>
                  <p className="mt-1 text-sm font-semibold text-clarivo-violet">
                    {data.trustLevelAtGeneration}
                  </p>
                </div>
              </div>

              <p className="rounded-xl border border-clarivo-border bg-clarivo-bg/60 p-3.5 text-xs leading-relaxed text-clarivo-muted">
                Privacy Notice: Public validation displays only the report ID,
                validity status, generation timestamp, and score snapshot.
                Private documents and personal contact details are never exposed.
              </p>
            </div>
          )}
        </div>
      </main>

      <div className="text-center text-xs text-clarivo-muted">
        CLARIVO &middot; Trust through Transparency
      </div>
    </div>
  );
};

export default PublicVerifyPage;
