import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { LANDING_NAV_LINKS } from '../utils/constants';

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-clarivo-border/80 bg-clarivo-bg/85 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <BrandLogo to="/" />

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {LANDING_NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="text-sm font-medium text-clarivo-muted transition-colors duration-200 hover:text-clarivo-cyan"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/login"
            className="rounded-xl px-4 py-2 text-sm font-medium text-clarivo-text transition-colors hover:text-clarivo-cyan"
          >
            Login
          </Link>
          <Link to="/register" className="btn-primary">
            Get Started
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl border border-clarivo-border bg-clarivo-surface p-2 text-clarivo-text lg:hidden hover:border-clarivo-cyan/60"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-clarivo-border bg-clarivo-surface/95 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 sm:px-6">
            {LANDING_NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-clarivo-muted transition-colors hover:bg-clarivo-darkPurple/50 hover:text-clarivo-text"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-3 flex flex-col gap-2.5 border-t border-clarivo-border pt-4">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="btn-secondary w-full justify-center"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="btn-primary w-full justify-center"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
