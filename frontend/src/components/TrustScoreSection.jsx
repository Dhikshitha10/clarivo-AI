import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Info,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import DashboardCard from './DashboardCard';

const LEVEL_STYLES = {
  'Very High': 'border-clarivo-cyan/60 bg-clarivo-cyan/15 text-clarivo-cyan',
  High: 'border-clarivo-cyan/40 bg-clarivo-cyan/10 text-clarivo-cyan',
  Moderate:
    'border-clarivo-violet/50 bg-clarivo-darkPurple/80 text-clarivo-violet',
  Low: 'border-amber-400/50 bg-amber-950/30 text-amber-200',
  'Very Low': 'border-red-500/50 bg-red-950/40 text-red-300',
  'Insufficient Evidence':
    'border-clarivo-border bg-clarivo-bg/70 text-clarivo-muted',
};

const ScoreHistoryChart = ({ history }) => {
  if (!history || history.length === 0) {
    return (
      <p className="py-8 text-center text-xs text-clarivo-muted">
        No score history recorded yet.
      </p>
    );
  }

  const ordered = [...history].reverse();
  const width = 420;
  const height = 140;
  const padX = 24;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = ordered.map((item, idx) => {
    const x =
      ordered.length === 1
        ? width / 2
        : padX + (idx / (ordered.length - 1)) * innerW;
    const y = padY + innerH - (item.score / 100) * innerH;
    return { x, y, score: item.score, date: item.createdAt };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-36 w-full min-w-[280px]"
        aria-label="Trust score history chart"
      >
        {[0, 50, 100].map((val) => {
          const y = padY + innerH - (val / 100) * innerH;
          return (
            <g key={val}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#30243D"
                strokeDasharray="3 3"
              />
              <text
                x={4}
                y={y + 3}
                fill="#A49AAF"
                fontSize="9"
              >
                {val}
              </text>
            </g>
          );
        })}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#00D9FF"
            strokeWidth="2.5"
            points={polylinePoints}
          />
        )}

        {points.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#A855F7"
            stroke="#00D9FF"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </div>
  );
};

const TrustScoreSection = ({ trustScore, history }) => {
  const [animatedScore, setAnimatedScore] = useState(0);
  const targetScore = trustScore?.score ?? 0;

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedScore(targetScore);
    }, 80);
    return () => clearTimeout(timer);
  }, [targetScore]);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (animatedScore / 100) * circumference;

  const level = trustScore?.trustLevel || 'Insufficient Evidence';
  const levelStyle = LEVEL_STYLES[level] || LEVEL_STYLES['Insufficient Evidence'];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Circular Gauge & Breakdown */}
        <DashboardCard
          className="lg:col-span-7"
          title="Explainable Trust Score"
          subtitle="Dynamic evidence-based trust indicator (0–100)"
          icon={ShieldCheck}
          action={
            <Link to="/dashboard/reports" className="btn-secondary text-xs">
              <FileText className="h-3.5 w-3.5" />
              Trust Reports
            </Link>
          }
        >
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            {/* Circular SVG Gauge */}
            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 136 136">
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  fill="none"
                  stroke="#30243D"
                  strokeWidth="10"
                />
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  fill="none"
                  stroke={
                    trustScore?.hasSufficientEvidence ? '#00D9FF' : '#7024C9'
                  }
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-bold text-clarivo-text">
                  {trustScore?.hasSufficientEvidence ? animatedScore : '—'}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-clarivo-muted">
                  / 100
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${levelStyle}`}
                >
                  {level}
                </span>
                <span className="text-xs text-clarivo-muted">
                  Updated:{' '}
                  {trustScore?.lastCalculatedAt
                    ? new Date(trustScore.lastCalculatedAt).toLocaleString()
                    : '—'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-2.5">
                  <p className="text-clarivo-muted">Evidence</p>
                  <p className="mt-0.5 text-sm font-semibold text-clarivo-text">
                    {trustScore?.evidenceCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-2.5">
                  <p className="text-clarivo-muted">Verified</p>
                  <p className="mt-0.5 text-sm font-semibold text-clarivo-cyan">
                    {trustScore?.verifiedCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-2.5">
                  <p className="text-clarivo-muted">Suspicious</p>
                  <p className="mt-0.5 text-sm font-semibold text-red-300">
                    {trustScore?.suspiciousCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-2.5">
                  <p className="text-clarivo-muted">Pending</p>
                  <p className="mt-0.5 text-sm font-semibold text-clarivo-violet">
                    {trustScore?.pendingCount ?? 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Explanation & Breakdown */}
          <div className="mt-5 space-y-3 border-t border-clarivo-border/80 pt-4">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-clarivo-text">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-clarivo-cyan" />
              <p>{trustScore?.explanation}</p>
            </div>

            {trustScore?.breakdown?.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {trustScore.breakdown.map((b, idx) => (
                  <div
                    key={`${b.label}-${idx}`}
                    className="rounded-xl border border-clarivo-border bg-clarivo-bg/60 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-clarivo-text">
                        {b.label}
                      </span>
                      <span className="text-clarivo-cyan">{b.impact}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-clarivo-muted">
                      {b.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DashboardCard>

        {/* Score History Chart & Recent Changes */}
        <DashboardCard
          className="lg:col-span-5"
          title="Score History"
          subtitle="Recent trust score changes"
          icon={TrendingUp}
        >
          <ScoreHistoryChart history={history} />

          <div className="mt-4 space-y-2 border-t border-clarivo-border/80 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Recent Score Changes
            </p>
            {history?.length > 0 ? (
              history.slice(0, 4).map((entry) => (
                <div
                  key={entry._id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-clarivo-bg/60 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-clarivo-text">
                      {entry.reason}
                    </p>
                    <p className="text-[11px] text-clarivo-muted">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-clarivo-cyan">
                    {entry.score}/100
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-clarivo-muted">
                Score changes will appear as evidence is verified.
              </p>
            )}
          </div>
        </DashboardCard>
      </div>
    </div>
  );
};

export default TrustScoreSection;
