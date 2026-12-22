import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import PasswordInput from '../../components/PasswordInput';
import { resetPasswordWithToken } from '../../services/authService';
import { useToast } from '../../context/ToastContext';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const initialToken = searchParams.get('token') || '';

  const [formData, setFormData] = useState({
    token: initialToken,
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.token.trim()) {
      setError('A valid password reset token is required.');
      return;
    }

    if (
      formData.password.length < 8 ||
      !/[A-Z]/.test(formData.password) ||
      !/[a-z]/.test(formData.password) ||
      !/[0-9]/.test(formData.password)
    ) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await resetPasswordWithToken({
        token: formData.token.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      addToast({
        type: 'success',
        title: 'Password Updated',
        message: 'Your password has been reset. Please log in.',
      });
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Choose a new password for your CLARIVO account."
      footer={
        <Link
          to="/login"
          className="font-semibold text-clarivo-cyan hover:underline"
        >
          Return to Login
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {!initialToken && (
          <div>
            <label
              htmlFor="reset-token"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
            >
              Reset Token
            </label>
            <input
              id="reset-token"
              name="token"
              type="text"
              required
              value={formData.token}
              onChange={handleChange}
              placeholder="Paste token from reset email"
              className="input-field"
            />
          </div>
        )}

        <PasswordInput
          id="reset-password"
          name="password"
          label="New Password"
          value={formData.password}
          onChange={handleChange}
          autoComplete="new-password"
          placeholder="Min 8 chars, upper, lower & number"
        />

        <PasswordInput
          id="reset-confirm-password"
          name="confirmPassword"
          label="Confirm New Password"
          value={formData.confirmPassword}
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

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-3"
        >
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
    </AuthLayout>
  );
};

export default ResetPasswordPage;
