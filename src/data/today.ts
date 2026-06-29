// "Today" is HARD-PINNED to Thursday 25 June 2026 (spec §0).
// Never compute off the real clock — relative stamps must be stable.
// Month is 0-indexed: 5 = June.
export const TODAY = new Date(2026, 5, 25)
export const TODAY_ISO = '2026-06-25'

const MS_PER_DAY = 86_400_000
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

function parse(dateISO: string): Date {
  // dateISO like '2026-06-19' — parse as local midnight to avoid TZ drift.
  const [y, m, d] = dateISO.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function daysAgo(dateISO: string): number {
  return Math.round((TODAY.getTime() - parse(dateISO).getTime()) / MS_PER_DAY)
}

// Freshness stamps — relative (spec §0): "6 days ago", "19 days ago".
export function relativeFromToday(dateISO: string): string {
  const n = daysAgo(dateISO)
  if (n <= 0) return 'today'
  if (n === 1) return 'yesterday'
  return `${n} days ago`
}

// Record stamps — absolute (spec §0): "19 Jun 2026".
export function formatAbsolute(dateISO: string): string {
  const d = parse(dateISO)
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

// Short form for provenance footers: "19 Jun".
export function formatShort(dateISO: string): string {
  const d = parse(dateISO)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}
