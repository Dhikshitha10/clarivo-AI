export const BRAND = {
  name: 'CLARIVO',
  fullName: 'CLARIVO',
  tagline: 'Trust through Transparency',
};

export const LANDING_NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Contact', href: '#contact' },
];

export const EVIDENCE_CATEGORIES = [
  'News and Information',
  'Internship Certificates',
  'Payment Proofs',
  'Educational Certificates',
  'Identity and Professional Documents',
  'Other Supporting Evidence',
];

export const MAX_EVIDENCE_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
export const MAX_EVIDENCE_FILES = 5;

export const ALLOWED_EVIDENCE_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
];

export const STATUS_BADGE_MAP = {
  'AI Analysis Completed':
    'border-clarivo-cyan/50 bg-clarivo-cyan/10 text-clarivo-cyan',
  Verified: 'border-clarivo-cyan/50 bg-clarivo-cyan/10 text-clarivo-cyan',
  Suspicious: 'border-red-500/50 bg-red-950/40 text-red-300',
  Inconclusive: 'border-amber-400/50 bg-amber-950/30 text-amber-200',
  'AI Analysis Unavailable':
    'border-clarivo-violet/50 bg-clarivo-darkPurple/80 text-clarivo-violet',
  'Pending Manual Review':
    'border-clarivo-violet/50 bg-clarivo-darkPurple/80 text-clarivo-violet',
  Processing: 'border-clarivo-cyan/40 bg-clarivo-darkPurple/60 text-clarivo-cyan',
  Failed: 'border-red-600/50 bg-red-950/50 text-red-200',
};
