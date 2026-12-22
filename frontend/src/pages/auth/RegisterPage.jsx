import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, UserPlus } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import PasswordInput from '../../components/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (error) setError('');
  };

  const validateForm = () => {
    const name = formData.fullName.trim();
    const email = formData.email.trim();

    if (!name || !email || !formData.password || !formData.confirmPassword) {
      return 'All required fields must be completed.';
    }
    if (name.length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Please enter a valid email address.';
    }
    if (
      formData.password.length < 8 ||
      !/[A-Z]/.test(formData.password) ||
      !/[a-z]/.test(formData.password) ||
      !/[0-9]/.test(formData.password)
    ) {
      return 'Password must be at least 8 characters and include uppercase, lowercase, and a number.';
    }
    if (formData.password !== formData.confirmPassword) {
      return 'Passwords do not match. Please verify both fields.';
    }
    if (!formData.acceptTerms) {
      return 'Please accept the Terms and Conditions to create your account.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        acceptTerms: formData.acceptTerms,
      });

      addToast({
        type: 'success',
        title: 'Account Created',
        message: 'Welcome to CLARIVO. Your workspace is ready.',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Initialize your CLARIVO identity for transparent digital verification."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-clarivo-cyan hover:underline"
          >
            Login
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
          >
            Full Name
          </label>
          <input
            id="register-name"
            name="fullName"
            type="text"
            required
            autoComplete="name"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Alex Morgan"
            className="input-field"
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
          >
            Email Address
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="alex@domain.com"
            className="input-field"
          />
        </div>

        <PasswordInput
          id="register-password"
          name="password"
          label="Password"
          value={formData.password}
          onChange={handleChange}
          autoComplete="new-password"
          placeholder="Min 8 chars, upper, lower & number"
        />

        <PasswordInput
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm Password"
          value={formData.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          placeholder="Re-enter your password"
        />

        <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-relaxed text-clarivo-muted">
          <input
            type="checkbox"
            name="acceptTerms"
            checked={formData.acceptTerms}
            onChange={handleChange}
            className="mt-0.5 h-4 w-4 rounded border-clarivo-border bg-clarivo-bg text-clarivo-royal focus:ring-clarivo-cyan/50"
          />
          <span>
            I agree to the{' '}
            <span className="text-clarivo-text">Terms and Conditions</span> and
            acknowledge the CLARIVO privacy policy.
          </span>
        </label>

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
              Creating Account...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              Create Account
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;
