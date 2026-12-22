import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  FileCheck2,
  Files,
  History,
  Loader2,
  PlusCircle,
  ShieldAlert,
} from 'lucide-react';
import DashboardCard from '../../components/DashboardCard';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import TrustScoreSection from '../../components/TrustScoreSection';
import { useAuth } from '../../context/AuthContext';
import {
  fetchDashboardOverview,
  fetchRecentActivity,
} from '../../services/dashboardService';
import {
  fetchTrustScore,
  fetchTrustScoreHistory,
} from '../../services/trustScoreService';

const OverviewPage = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState({
    totalFilesAnalyzed: 0,
    verifiedEvidence: 0,
    suspiciousEvidence: 0,
    pendingReviews: 0,
  });
  const [activities, setActivities] = useState([]);
  const [trustScore, setTrustScore] = useState(null);
  const [scoreHistory, setScoreHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const [overviewRes, activityRes, scoreRes, historyRes] =
          await Promise.all([
            fetchDashboardOverview(),
            fetchRecentActivity(),
            fetchTrustScore(),
            fetchTrustScoreHistory(12),
          ]);

        if (!active) return;
        setOverview(
          overviewRes.data || {
            totalFilesAnalyzed: 0,
            verifiedEvidence: 0,
            suspiciousEvidence: 0,
            pendingReviews: 0,
          }
        );
        setActivities(activityRes.data?.activities || []);
        setTrustScore(scoreRes.data?.trustScore || null);
        setScoreHistory(historyRes.data?.history || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const statCards = [
    {
      title: 'Total Files Analyzed',
      subtitle: 'All submitted evidence',
      value: overview.totalFilesAnalyzed,
      icon: Files,
    },
    {
      title: 'Verified Evidence',
      subtitle: 'Confirmed authentic items',
      value: overview.verifiedEvidence,
      icon: FileCheck2,
    },
    {
      title: 'Suspicious Evidence',
      subtitle: 'Flagged anomalies',
      value: overview.suspiciousEvidence,
      icon: ShieldAlert,
    },
    {
      title: 'Inconclusive / Provisional',
      subtitle: 'Needs attention or AI unavailable',
      value: overview.pendingReviews,
      icon: Clock,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="glass-card relative overflow-hidden p-6 sm:p-8 border-clarivo-border">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-clarivo-royal/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clarivo-cyan">
              Digital Trust Console
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-clarivo-text sm:text-3xl">
              Welcome back, {user?.fullName || 'Analyst'}
            </h2>
            <p className="mt-1.5 text-sm text-clarivo-muted">
              Your digital trust workspace is ready.
            </p>
          </div>
          <Link to="/dashboard/new-verification" className="btn-primary shrink-0">
            <PlusCircle className="h-4 w-4" />
            Start New Verification
          </Link>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Overview Metric Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <DashboardCard
            key={card.title}
            title={card.title}
            subtitle={card.subtitle}
            icon={card.icon}
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-clarivo-cyan" />
            ) : (
              <p className="text-3xl font-semibold text-clarivo-text">
                {card.value}
              </p>
            )}
          </DashboardCard>
        ))}
      </div>

      {/* Explainable Trust Score & History Chart */}
      {!loading && (
        <TrustScoreSection trustScore={trustScore} history={scoreHistory} />
      )}

      {/* Recent Activity */}
      <DashboardCard
        title="Recent Activity"
        subtitle="Latest verification submissions linked to your account"
        icon={History}
      >
        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-clarivo-cyan" />
          </div>
        ) : activities.length === 0 ? (
          <EmptyState
            icon={History}
            title="No Verification Activity Yet"
            description="Once you submit evidence for analysis, your file names, verification categories, submission dates, and statuses will appear here."
            action={
              <Link to="/dashboard/new-verification" className="btn-primary">
                <PlusCircle className="h-4 w-4" />
                Start Verification
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-clarivo-border text-xs uppercase tracking-wider text-clarivo-muted">
                    <th className="py-3 pr-4 font-semibold align-middle">
                      File Name
                    </th>
                    <th className="py-3 pr-4 font-semibold align-middle">
                      Category
                    </th>
                    <th className="w-36 whitespace-nowrap py-3 pr-4 font-semibold align-middle">
                      Submission Date
                    </th>
                    <th className="whitespace-nowrap py-3 font-semibold align-middle">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-clarivo-border/60">
                  {activities.map((item) => (
                    <tr key={item._id} className="text-clarivo-text">
                      <td className="max-w-[240px] py-3.5 pr-4 font-medium align-middle">
                        <Link
                          to={`/dashboard/evidence/${item._id}/result`}
                          className="block truncate hover:text-clarivo-cyan"
                        >
                          {item.fileName}
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-clarivo-muted align-middle">
                        {item.category}
                      </td>
                      <td className="w-36 whitespace-nowrap py-3.5 pr-4 text-xs tabular-nums text-clarivo-muted align-middle">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                      <td className="whitespace-nowrap py-3.5 align-middle">
                        <StatusBadge status={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
          </div>
        )}
      </DashboardCard>
    </div>
  );
};

export default OverviewPage;
