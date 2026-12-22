import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { requestPasswordReset } from '../../services/authService';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccessMessage('');

    try {
      const response = await requestPasswordReset(trimmedEmail);
      setSuccessMessage(
        response.message ||
          'If an account with that email exists, a password reset link has been sent.'
      );
    } catch (err) {
      setError(err.message || 'Unable to process password reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your registered email address to receive a password reset link."
      footer={
        <Link
          to="/login"
          className="font-semibold text-clarivo-cyan hover:underline"
        >
          Back to Login
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="forgot-email"
            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
          >
            Email Address
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            placeholder="you@domain.com"
            className="input-field"
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-clarivo-cyan/40 bg-clarivo-darkPurple/50 p-3.5 text-xs leading-relaxed text-clarivo-text">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-clarivo-cyan" />
            <p className="text-clarivo-muted">{successMessage}</p>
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
              Sending Request...
            </>
          ) : (
            <>
              <MailCheck className="h-4 w-4" />
              Send Recovery Link
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
