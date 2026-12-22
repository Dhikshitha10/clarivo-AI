import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';

const AuthLayout = ({ title, subtitle, children, footer }) => {
  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-clarivo-bg px-4 py-8 sm:px-6 lg:px-8 overflow-hidden">
      {/* Subtle ambient background accents */}
      <div
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-clarivo-royal/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-clarivo-cyan/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex w-full max-w-md items-center justify-between">
        <BrandLogo to="/" />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-clarivo-muted transition-colors hover:text-clarivo-cyan"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
      </div>

      <main className="relative mx-auto my-8 w-full max-w-md">
        <div className="glass-card p-6 sm:p-8 border-clarivo-border">
          <div className="mb-6">
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-clarivo-text">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-clarivo-muted">
                {subtitle}
              </p>
            )}
          </div>

          {children}

          {footer && (
            <div className="mt-6 border-t border-clarivo-border/80 pt-5 text-center text-sm text-clarivo-muted">
              {footer}
            </div>
          )}
        </div>
      </main>

      <div className="relative text-center text-xs text-clarivo-muted">
        CLARIVO &middot; Trust through Transparency
      </div>
    </div>
  );
};

export default AuthLayout;
