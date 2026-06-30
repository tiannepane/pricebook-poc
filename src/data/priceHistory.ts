// Seeded historical price series per product (¢/lb), anchored to the demo
// "today" (mid-2026). Monthly recommended + floor lines over ~5 years, plus
// discrete SOLD points. Recent sold points reconcile with the customer
// order-history prices shown elsewhere, so cross-referencing holds up.

export interface HistPoint {
  t: string // ISO date 'YYYY-MM-DD'
  v: number // ¢/lb
}
export interface SoldPoint extends HistPoint {
  customer: string
}
export interface ProductHistory {
  recommended: HistPoint[]
  floor: HistPoint[]
  sold: SoldPoint[]
  delta90: { cents: number; pct: number } // ~90-day movement of recommended
}

const N = 60 // months of history

function monthISO(monthsAgo: number): string {
  let y = 2026
  let m = 5 - monthsAgo // June = index 5
  while (m < 0) {
    m += 12
    y -= 1
  }
  return `${y}-${String(m + 1).padStart(2, '0')}-15`
}

const round = (n: number) => Math.round(n)
const bump = (ma: number, center: number, width: number, height: number) =>
  height * Math.exp(-Math.pow((ma - center) / width, 2))

// Recent sold prices, reconciled to the customer order history (data/customers).
const HDPE_SOLD: SoldPoint[] = [
  { t: '2026-06-24', v: 64, customer: 'Tagg Industries' },
  { t: '2026-06-23', v: 65, customer: 'Tagg Industries' },
  { t: '2026-06-18', v: 78, customer: 'Harbor Plastics' },
  { t: '2026-06-14', v: 67, customer: 'Beacon Packaging' },
  { t: '2026-06-02', v: 66, customer: 'Tagg Industries' },
  { t: '2026-05-28', v: 79, customer: 'Crestline Mfg' },
  { t: '2026-05-21', v: 76, customer: 'Northwind Packaging' },
  { t: '2026-05-20', v: 74, customer: 'Beacon Packaging' },
  { t: '2026-04-02', v: 71, customer: 'Northwind Packaging' },
  { t: '2026-03-20', v: 72, customer: 'Vanta Goods' },
  { t: '2026-02-06', v: 69, customer: 'Northwind Packaging' },
]
const PP_SOLD: SoldPoint[] = [
  { t: '2026-06-20', v: 73, customer: 'Crestline Mfg' },
  { t: '2026-06-18', v: 61, customer: 'Tagg Industries' },
  { t: '2026-06-09', v: 72, customer: 'Crestline Mfg' },
  { t: '2026-06-09', v: 63, customer: 'Vanta Goods' },
  { t: '2026-05-15', v: 71, customer: 'Crestline Mfg' },
  { t: '2026-05-07', v: 70, customer: 'Northwind Packaging' },
  { t: '2026-05-01', v: 69, customer: 'Vanta Goods' },
  { t: '2026-04-24', v: 70, customer: 'Beacon Packaging' },
  { t: '2026-03-14', v: 68, customer: 'Northwind Packaging' },
]
const HDPE_MER_SOLD: SoldPoint[] = [
  { t: '2026-06-10', v: 77, customer: 'Crestline Mfg' },
  { t: '2026-05-05', v: 78, customer: 'Beacon Packaging' },
  { t: '2026-03-12', v: 75, customer: 'Vanta Goods' },
]

const BUYERS = [
  'Crestline Mfg',
  'Beacon Packaging',
  'Vanta Goods',
  'Northwind Packaging',
  'Tagg Industries',
]

function genHistory(
  currentRec: number,
  currentFloor: number,
  base: number,
  recentSold: SoldPoint[],
): ProductHistory {
  const recommended: HistPoint[] = []
  for (let i = 0; i < N; i++) {
    const ma = N - 1 - i // months ago (0 = now)
    const cycle = 4 * Math.sin(i / 7.5) + 1.6 * Math.sin(i / 2.7)
    const rally = bump(ma, 50, 7, 7) // a run-up ~4 yr ago
    const soften = -bump(ma, 26, 6, 4) // a softening ~2 yr ago
    const spring = ma <= 6 ? (3 - Math.abs(ma - 3)) * 2.3 : 0 // 2026 spring spike, peaked ~3 mo ago
    recommended.push({ t: monthISO(ma), v: base + cycle + rally + soften + spring })
  }
  const shift = currentRec - recommended[N - 1].v
  recommended.forEach((p) => (p.v = round(p.v + shift)))

  // floor tracks recommended at a fixed spread, but stepped (changes every 3 mo)
  const spread = currentRec - currentFloor
  const floor: HistPoint[] = recommended.map((p, i) => ({
    t: p.t,
    v: round(recommended[i - (i % 3)].v - spread),
  }))
  floor[N - 1].v = currentFloor

  // synthetic older sold points (recent 6 mo use the reconciled real prices)
  const sold: SoldPoint[] = []
  for (let i = 0; i < N - 6; i += 2) {
    const r = recommended[i]
    const disc = 2 + 3.5 * Math.abs(Math.sin(i * 1.3))
    sold.push({ t: r.t, v: round(r.v - disc), customer: BUYERS[(i / 2) % BUYERS.length] })
  }
  sold.push(...recentSold)
  sold.sort((a, b) => a.t.localeCompare(b.t))

  const cents = round(recommended[N - 1].v - recommended[N - 4].v)
  const pct = Math.round((cents / recommended[N - 4].v) * 100)
  return { recommended, floor, sold, delta90: { cents, pct } }
}

export const PRICE_HISTORY: Record<string, ProductHistory> = {
  hdpe: genHistory(78, 68, 75, HDPE_SOLD),
  'hdpe-mer': genHistory(80, 71, 77, HDPE_MER_SOLD),
  pp: genHistory(72, 64, 69, PP_SOLD),
}
