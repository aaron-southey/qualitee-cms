export const SITE = {
  name: 'QUALITEE',
  url: 'https://qualitee.co',
  tagline: 'AI speed. Quality to a tee.',
  description:
    'AI-led quality engineering and test automation consultancy in the UK. We design, build and run automation across API, UI, integration and performance testing, with governed AI workflows and senior engineering oversight.',
  locale: 'en_GB',
} as const;

export interface NavItem {
  label: string;
  href: string;
}

export const MAIN_NAV: NavItem[] = [
  { label: 'Services', href: '/services' },
  { label: 'How we work', href: '/how-we-work' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Case studies', href: '/case-studies' },
  { label: 'Insights', href: '/insights' },
  { label: 'About', href: '/about' },
];

export const FOOTER_NAV: NavItem[] = [
  ...MAIN_NAV,
  { label: 'FAQ', href: '/faq' },
  { label: 'Join the team', href: '/about#join' },
  { label: 'Contact', href: '/contact' },
];

export const LEGAL_NAV: NavItem[] = [
  { label: 'Privacy', href: '/legal/privacy' },
  { label: 'Cookies', href: '/legal/cookies' },
  { label: 'Terms', href: '/legal/terms' },
  { label: 'AI use statement', href: '/legal/ai-use' },
];

export const PRIMARY_CTA: NavItem = { label: 'Book a free consultation', href: '/contact' };
