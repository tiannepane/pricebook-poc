// Design tokens — locked to Section 1 of the build spec.
// Vailent is warm-neutral, NOT cold-blue. No blue anywhere in the chrome.

export const colors = {
  // Canvas + surfaces
  appBg: '#FAFAF8', // warm near-white page canvas
  appBgDeep: '#F5F4F1', // slightly deeper warm tone for subtle layering
  surface: '#FFFFFF', // every card, panel, row

  // Text
  text: '#1A1A1A', // headings, key numbers
  textMuted: '#6B6B6B', // labels, captions, meta

  // Brand accent — warm orange→amber. AI / recommendation moments.
  accentFrom: '#F5A04A',
  accentTo: '#F4C26B',
  accentGradient: 'linear-gradient(135deg, #F5A04A 0%, #F4C26B 100%)',
  accentSolid: '#F5A04A',

  // Actions
  buttonPrimary: '#1A1A1A', // black primary CTAs (white text)

  // Status
  success: '#2E9E5B', // verified / within band
  warning: '#E8902A', // needs review / staleness
  alert: '#E5544B', // margin slipping / below floor

  // Lines
  border: '#ECEAE6', // hairline separators, card outlines
  borderSoft: '#F1EFEB', // even lighter inner divider
} as const

export const radius = {
  card: 14, // cards 12–16px
  cardLg: 16,
  field: 10, // inputs / primary buttons
  pill: 999, // chips / pills fully rounded
} as const

// Soft, airy shadows — never harsh.
export const shadow = {
  card: '0 1px 2px rgba(26, 26, 26, 0.04), 0 1px 3px rgba(26, 26, 26, 0.03)',
  raised:
    '0 2px 8px rgba(26, 26, 26, 0.06), 0 1px 2px rgba(26, 26, 26, 0.04)',
  accent: '0 6px 18px rgba(245, 160, 74, 0.28)',
} as const

// Tiny uppercase letter-spaced muted labels (WORKSPACE, CUSTOMER, PRICE/LB…)
export const groupLabel = {
  fontSize: 10.5,
  fontWeight: 600,
  letterSpacing: '0.09em',
  textTransform: 'uppercase' as const,
  color: colors.textMuted,
}

// Major page-section announcements (PRODUCT PORTFOLIO, OVERRIDE AUDIT TRAIL).
// Larger and darker than groupLabel so each section reads as a clear zone boundary.
export const sectionHeading = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.05em',
  textTransform: 'uppercase' as const,
  color: colors.text,
}

export const font = {
  family:
    "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
} as const
