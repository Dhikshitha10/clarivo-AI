import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  KeyRound,
  Loader2,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import DashboardCard from '../../components/DashboardCard';
import PasswordInput from '../../components/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { changeUserPassword } from '../../services/authService';

const SettingsPage = () => {
  const { user, session, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (
      !passwords.currentPassword ||
      !passwords.newPassword ||
      !passwords.confirmNewPassword
    ) {
      setError('All password fields are required.');
      return;
    }

    if (
      passwords.newPassword.length < 8 ||
      !/[A-Z]/.test(passwords.newPassword) ||
      !/[a-z]/.test(passwords.newPassword) ||
      !/[0-9]/.test(passwords.newPassword)
    ) {
      setError(
        'New password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }

    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await changeUserPassword(passwords);
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
      addToast({
        type: 'success',
        title: 'Password Changed',
        message: 'Your password has been updated securely.',
      });
    } catch (err) {
      setError(err.message || 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    addToast({
      type: 'info',
      title: 'Logged Out',
      message: 'Your session has been terminated.',
    });
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account Information */}
        <DashboardCard
          title="Account Information"
          subtitle="Verified identity details"
          icon={Settings}
        >
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-clarivo-border bg-clarivo-bg/70 px-4 py-3">
              <span className="text-clarivo-muted">Full Name</span>
              <span className="font-medium text-clarivo-text">
                {user?.fullName}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-clarivo-border bg-clarivo-bg/70 px-4 py-3">
              <span className="text-clarivo-muted">Email</span>
              <span className="font-medium text-clarivo-text">
                {user?.email}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-clarivo-border bg-clarivo-bg/70 px-4 py-3">
              <span className="text-clarivo-muted">Role</span>
              <span className="font-medium capitalize text-clarivo-cyan">
                {user?.role || 'user'}
              </span>
            </div>
          </div>
        </DashboardCard>

        {/* Session Information */}
        <DashboardCard
          title="Session Information"
          subtitle="Current authentication state"
          icon={ShieldCheck}
        >
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-clarivo-border bg-clarivo-bg/70 px-4 py-3">
              <span className="text-clarivo-muted">Persistence</span>
              <span className="font-medium text-clarivo-text">
                {session?.rememberMe
                  ? 'Remember Me (Persistent)'
                  : 'Browser Session'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-clarivo-border bg-clarivo-bg/70 px-4 py-3">
              <span className="text-clarivo-muted">Session Expires</span>
              <span className="font-medium text-clarivo-text">
                {session?.expiresAt
                  ? new Date(session.expiresAt).toLocaleString()
                  : '—'}
              </span>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary w-full border-red-500/40 text-red-300 hover:border-red-400 hover:text-red-200"
              >
                <LogOut className="h-4 w-4" />
                Logout of Current Session
              </button>
            </div>
          </div>
        </DashboardCard>
      </div>

      {/* Change Password */}
      <DashboardCard
        title="Change Password"
        subtitle="Verify your current password before setting a new one"
        icon={KeyRound}
      >
        <form onSubmit={handlePasswordSubmit} className="max-w-lg space-y-4">
          <PasswordInput
            id="settings-current-password"
            name="currentPassword"
            label="Current Password"
            value={passwords.currentPassword}
            onChange={handleChange}
            autoComplete="current-password"
            placeholder="Enter current password"
          />

          <PasswordInput
            id="settings-new-password"
            name="newPassword"
            label="New Password"
            value={passwords.newPassword}
            onChange={handleChange}
            autoComplete="new-password"
            placeholder="Min 8 chars, upper, lower & number"
          />

          <PasswordInput
            id="settings-confirm-password"
            name="confirmNewPassword"
            label="Confirm New Password"
            value={passwords.confirmNewPassword}
            onChange={handleChange}
            autoComplete="new-password"
            placeholder="Confirm new password"
          />

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating Password...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Update Password
              </>
            )}
          </button>
        </form>
      </DashboardCard>
    </div>
  );
};

export default SettingsPage;
