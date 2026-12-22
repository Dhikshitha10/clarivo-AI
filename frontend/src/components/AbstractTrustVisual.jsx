import { ShieldCheck, ScanLine, FileSearch, Lock } from 'lucide-react';

/**
 * Abstract AI-inspired verification prism visual with subtle purple and cyan lighting.
 */
const AbstractTrustVisual = () => {
  return (
    <div className="relative mx-auto w-full max-w-lg select-none">
      {/* Subtle ambient glow */}
      <div
        className="pointer-events-none absolute -top-10 -left-10 h-56 w-56 rounded-full bg-clarivo-royal/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-10 -right-8 h-56 w-56 rounded-full bg-clarivo-cyan/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="glass-card relative overflow-hidden p-6 sm:p-8 border-clarivo-border/90">
        {/* Subtle grid backdrop */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #A855F7 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
          aria-hidden="true"
        />

        {/* Top status strip */}
        <div className="relative flex items-center justify-between border-b border-clarivo-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-clarivo-cyan shadow-neon-cyan" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-clarivo-text">
              Verification Core
            </span>
          </div>
          <span className="rounded-full bg-clarivo-darkPurple/80 px-3 py-1 text-[11px] font-medium text-clarivo-cyan border border-clarivo-border">
            Trust Engine
          </span>
        </div>

        {/* Central geometric verification emblem */}
        <div className="relative my-8 flex items-center justify-center">
          <div className="relative flex h-52 w-52 items-center justify-center">
            {/* Outer orbital ring */}
            <div className="absolute inset-0 rounded-full border border-clarivo-violet/30" />
            <div className="absolute inset-4 rounded-full border border-dashed border-clarivo-cyan/35" />
            <div className="absolute inset-9 rounded-full bg-gradient-to-br from-clarivo-darkPurple/80 via-clarivo-surface to-clarivo-bg border border-clarivo-border shadow-neon-purple" />

            <svg
              viewBox="0 0 120 120"
              className="relative z-10 h-28 w-28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M60 12L98 32V61C98 84 81.8 102.5 60 108C38.2 102.5 22 84 22 61V32L60 12Z"
                stroke="#A855F7"
                strokeWidth="2"
              />
              <path
                d="M60 26L84 39V60C84 75.5 73.7 88 60 92.2C46.3 88 36 75.5 36 60V39L60 26Z"
                stroke="#00D9FF"
                strokeWidth="1.75"
              />
              <path
                d="M48 60L56.5 68.5L73 51"
                stroke="#F5F1FA"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Bottom capability pillars */}
        <div className="relative grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-clarivo-bg/80 border border-clarivo-border/80 p-3.5">
            <div className="flex items-center gap-2 text-clarivo-cyan">
              <FileSearch className="h-4 w-4" />
              <span className="text-xs font-semibold tracking-wide text-clarivo-text">
                Evidence Analysis
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-clarivo-muted">
              Structured inspection of digital claims and source artifacts.
            </p>
          </div>

          <div className="rounded-xl bg-clarivo-bg/80 border border-clarivo-border/80 p-3.5">
            <div className="flex items-center gap-2 text-clarivo-violet">
              <ScanLine className="h-4 w-4" />
              <span className="text-xs font-semibold tracking-wide text-clarivo-text">
                Anomaly Detection
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-clarivo-muted">
              Identifies suspicious patterns and manipulated signals.
            </p>
          </div>

          <div className="rounded-xl bg-clarivo-bg/80 border border-clarivo-border/80 p-3.5">
            <div className="flex items-center gap-2 text-clarivo-violet">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-xs font-semibold tracking-wide text-clarivo-text">
                Transparent Reports
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-clarivo-muted">
              Clear audit trails designed for human-readable review.
            </p>
          </div>

          <div className="rounded-xl bg-clarivo-bg/80 border border-clarivo-border/80 p-3.5">
            <div className="flex items-center gap-2 text-clarivo-cyan">
              <Lock className="h-4 w-4" />
              <span className="text-xs font-semibold tracking-wide text-clarivo-text">
                Privacy First
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-clarivo-muted">
              Zero-trust foundation with strict data boundaries.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AbstractTrustVisual;
