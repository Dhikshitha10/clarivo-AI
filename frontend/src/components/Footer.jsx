import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { LANDING_NAV_LINKS } from '../utils/constants';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-clarivo-border bg-clarivo-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo to="/" showTagline />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-clarivo-muted">
              CLARIVO is an intelligent digital trust platform engineered to
              analyze evidence, identify suspicious information, and bring
              verifiable transparency to digital interactions.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-clarivo-text">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5">
              {LANDING_NAV_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm text-clarivo-muted transition-colors hover:text-clarivo-cyan"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-clarivo-text">
              Access
            </h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link
                  to="/login"
                  className="text-sm text-clarivo-muted transition-colors hover:text-clarivo-cyan"
                >
                  Login
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="text-sm text-clarivo-muted transition-colors hover:text-clarivo-cyan"
                >
                  Get Started
                </Link>
              </li>
              <li>
                <Link
                  to="/forgot-password"
                  className="text-sm text-clarivo-muted transition-colors hover:text-clarivo-cyan"
                >
                  Password Recovery
                </Link>
              </li>
              <li>
                <Link
                  to="/dashboard"
                  className="text-sm text-clarivo-muted transition-colors hover:text-clarivo-cyan"
                >
                  Dashboard Workspace
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-clarivo-border/80 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-clarivo-muted">
            &copy; {currentYear} CLARIVO. All rights reserved.
          </p>
          <p className="text-xs tracking-wide text-clarivo-muted">
            Trust through Transparency
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
