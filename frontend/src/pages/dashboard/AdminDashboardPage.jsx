import { useEffect, useState } from 'react';
import {
  Activity,
  Ban,
  CheckCircle2,
  FileText,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import DashboardCard from '../../components/DashboardCard';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  fetchAdminAuditLogs,
  fetchAdminEvidence,
  fetchAdminOverview,
  fetchAdminReports,
  fetchAdminUsers,
  reviewAdminEvidence,
  revokeAdminReport,
  toggleAdminUserStatus,
} from '../../services/adminService';

const AdminDashboardPage = () => {
  const { addToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [evidenceFilter, setEvidenceFilter] = useState('Suspicious');
  const [reports, setReports] = useState([]);
  const [logs, setLogs] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ov, us, ev, rp, lg] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminUsers(),
        fetchAdminEvidence(evidenceFilter ? { status: evidenceFilter } : {}),
        fetchAdminReports(),
        fetchAdminAuditLogs(50),
      ]);
      setOverview(ov.data);
      setUsers(us.data?.users || []);
      setEvidence(ev.data?.evidence || []);
      setReports(rp.data?.reports || []);
      setLogs(lg.data?.logs || []);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Admin Load Failed',
        message: err.message || 'Unable to load admin panel data.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [evidenceFilter]);

  const handleToggleUser = async (userId, nextActive) => {
    try {
      await toggleAdminUserStatus(userId, nextActive);
      addToast({
        type: 'success',
        title: 'User Updated',
        message: `Account ${nextActive ? 'reactivated' : 'suspended'}.`,
      });
      await loadData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Action Failed',
        message: err.message,
      });
    }
  };

  const handleReviewEvidence = async (id, status) => {
    try {
      await reviewAdminEvidence(
        id,
        status,
        `Administrative review decision: ${status}`
      );
      addToast({
        type: 'success',
        title: 'Review Saved',
        message: `Evidence marked as ${status}.`,
      });
      await loadData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Review Failed',
        message: err.message,
      });
    }
  };

  const handleRevokeReport = async (id, reportId) => {
    try {
      await revokeAdminReport(id, 'Revoked by administrator');
      addToast({
        type: 'info',
        title: 'Report Revoked',
        message: `Report ${reportId} revoked.`,
      });
      await loadData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Revoke Failed',
        message: err.message,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'System Overview' },
          { id: 'evidence', label: 'Evidence Review' },
          { id: 'users', label: 'Users' },
          { id: 'reports', label: 'Reports' },
          { id: 'logs', label: 'Audit Logs' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-clarivo-royal text-clarivo-text border border-clarivo-violet/60 shadow-neon-purple'
                : 'bg-clarivo-surface text-clarivo-muted border border-clarivo-border hover:text-clarivo-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && !overview ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-clarivo-cyan" />
        </div>
      ) : (
        <>
          {tab === 'overview' && overview && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <DashboardCard
                title="Registered Users"
                subtitle={`${overview.users.active} active • ${overview.users.suspended} suspended`}
                icon={Users}
              >
                <p className="text-3xl font-semibold text-clarivo-text">
                  {overview.users.total}
                </p>
              </DashboardCard>
              <DashboardCard
                title="Total Evidence"
                subtitle={`${overview.evidence.verified} verified`}
                icon={ShieldCheck}
              >
                <p className="text-3xl font-semibold text-clarivo-text">
                  {overview.evidence.total}
                </p>
              </DashboardCard>
              <DashboardCard
                title="Flagged & Pending"
                subtitle={`${overview.evidence.suspicious} suspicious • ${overview.evidence.inconclusive} inconclusive`}
                icon={ShieldAlert}
              >
                <p className="text-3xl font-semibold text-amber-300">
                  {overview.evidence.suspicious +
                    overview.evidence.inconclusive +
                    overview.evidence.pendingManualReview}
                </p>
              </DashboardCard>
              <DashboardCard
                title="Trust Reports"
                subtitle={`${overview.reports.revoked} revoked`}
                icon={FileText}
              >
                <p className="text-3xl font-semibold text-clarivo-cyan">
                  {overview.reports.total}
                </p>
              </DashboardCard>
            </div>
          )}

          {tab === 'evidence' && (
            <DashboardCard
              title="Evidence Review Queue"
              subtitle="Inspect suspicious, inconclusive, or pending submissions"
              icon={ShieldAlert}
              action={
                <select
                  value={evidenceFilter}
                  onChange={(e) => setEvidenceFilter(e.target.value)}
                  className="rounded-xl border border-clarivo-border bg-clarivo-bg px-3 py-2 text-xs text-clarivo-text"
                >
                  <option value="">All Statuses</option>
                  <option value="Suspicious">Suspicious</option>
                  <option value="Inconclusive">Inconclusive</option>
                  <option value="AI Analysis Unavailable">
                    AI Analysis Unavailable
                  </option>
                  <option value="AI Analysis Completed">
                    AI Analysis Completed
                  </option>
                  <option value="Verified">Verified</option>
                </select>
              }
            >
              {evidence.length === 0 ? (
                <p className="py-8 text-center text-sm text-clarivo-muted">
                  No evidence records in this queue.
                </p>
              ) : (
                <div className="space-y-3">
                  {evidence.map((ev) => (
                    <div
                      key={ev._id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <p className="text-sm font-semibold text-clarivo-text">
                            {ev.title}
                          </p>
                          <StatusBadge status={ev.status} />
                        </div>
                        <p className="mt-1 text-xs text-clarivo-muted">
                          {ev.category} &middot; Owner:{' '}
                          {ev.userId?.fullName || 'User'} &middot;{' '}
                          {new Date(ev.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewEvidence(ev._id, 'Verified')
                          }
                          className="btn-secondary px-3 py-1.5 text-xs text-clarivo-cyan"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewEvidence(ev._id, 'Suspicious')
                          }
                          className="btn-secondary px-3 py-1.5 text-xs text-red-300"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Mark Suspicious
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DashboardCard>
          )}

          {tab === 'users' && (
            <DashboardCard
              title="Registered Users"
              subtitle="Suspend or reactivate user accounts"
              icon={Users}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-clarivo-border text-xs uppercase tracking-wider text-clarivo-muted">
                      <th className="pb-3 pr-4 font-semibold">Name</th>
                      <th className="pb-3 pr-4 font-semibold">Email</th>
                      <th className="pb-3 pr-4 font-semibold">Role</th>
                      <th className="pb-3 pr-4 font-semibold">Status</th>
                      <th className="pb-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-clarivo-border/60">
                    {users.map((u) => (
                      <tr key={u._id} className="text-clarivo-text">
                        <td className="py-3 pr-4 font-medium">{u.fullName}</td>
                        <td className="py-3 pr-4 text-xs text-clarivo-muted">
                          {u.email}
                        </td>
                        <td className="py-3 pr-4 text-xs capitalize text-clarivo-cyan">
                          {u.role}
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          {u.isActive ? (
                            <span className="text-clarivo-cyan">Active</span>
                          ) : (
                            <span className="text-red-300">Suspended</span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleUser(u._id, !u.isActive)
                              }
                              className="btn-secondary px-3 py-1.5 text-xs"
                            >
                              {u.isActive ? 'Suspend' : 'Reactivate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </DashboardCard>
          )}

          {tab === 'reports' && (
            <DashboardCard
              title="Generated Trust Reports"
              subtitle="Audit and revoke public validation reports"
              icon={FileText}
            >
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
                        Owner: {r.userDisplayName} &middot; Score:{' '}
                        {r.trustScoreAtGeneration}/100 &middot; Status:{' '}
                        <span className="text-clarivo-text">{r.status}</span>
                      </p>
                    </div>
                    {r.status === 'Valid' && (
                      <button
                        type="button"
                        onClick={() => handleRevokeReport(r._id, r.reportId)}
                        className="btn-secondary border-red-500/40 px-3 py-1.5 text-xs text-red-300"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </DashboardCard>
          )}

          {tab === 'logs' && (
            <DashboardCard
              title="System Audit Logs"
              subtitle="Administrative actions recorded by the platform"
              icon={Activity}
            >
              {logs.length === 0 ? (
                <p className="py-8 text-center text-sm text-clarivo-muted">
                  No administrative audit logs recorded yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {logs.map((log) => (
                    <div
                      key={log._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-clarivo-border bg-clarivo-bg/70 px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-clarivo-cyan">
                          {log.action}
                        </span>{' '}
                        <span className="text-clarivo-muted">
                          on {log.targetType} ({log.targetId})
                        </span>
                        {log.details && (
                          <p className="mt-0.5 text-clarivo-muted">
                            {log.details}
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] text-clarivo-muted">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </DashboardCard>
          )}
        </>
      )}
    </div>
  );
};

export default AdminDashboardPage;
