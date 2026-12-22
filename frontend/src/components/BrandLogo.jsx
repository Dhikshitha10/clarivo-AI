import { Link } from 'react-router-dom';

const BrandLogo = ({ to = '/', showTagline = false, compact = false }) => {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-3 group focus:outline-none"
      aria-label="CLARIVO Home"
    >
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-clarivo-surface border border-clarivo-border group-hover:border-clarivo-cyan/60 transition-colors duration-300 shadow-neon-purple">
        <svg
          className="h-6 w-6"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M16 3L27 9V17.5C27 24.1 22.3 29.4 16 31C9.7 29.4 5 24.1 5 17.5V9L16 3Z"
            stroke="#A855F7"
            strokeWidth="1.75"
          />
          <path
            d="M16 8.5L22.2 12V17.2C22.2 21.1 19.5 24.3 16 25.4C12.5 24.3 9.8 21.1 9.8 17.2V12L16 8.5Z"
            stroke="#00D9FF"
            strokeWidth="1.5"
          />
          <circle cx="16" cy="17" r="2.3" fill="#00D9FF" />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-bold tracking-[0.16em] text-clarivo-text">
              CLARIVO
            </span>
          </div>
          {showTagline && (
            <span className="text-[11px] tracking-wide text-clarivo-muted">
              Trust through Transparency
            </span>
          )}
        </div>
      )}
    </Link>
  );
};

export default BrandLogo;
