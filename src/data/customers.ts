// Customer reference data (illustrative). Order history + tier come from
// Pipeline; compliance from TradePass. Static reference — not pricing state.

export interface CustomerOrder {
  date: string // display, e.g. "21 May 2026"
  product: string
  qty: number // lb
  price: number // ¢/lb
  note?: string // AM account-relationship note (delivery, terms, special requests)
}

export interface Customer {
  id: string
  name: string
  tier: 'A' | 'B' | 'C'
  compliance: { ok: boolean; label: string; credit: string; verifiedOn: string }
  orders: number
  tenure: string
  lastOrder: string
  status: 'Active' | 'At risk' | 'New' | 'Dormant'
  tierRationale: string
  annualSpend: string  // annualized estimate, used for tier context and Vailent panel
  ytdSales: string     // year-to-date actual, displayed on the detail page stat block
  cadence: string
  read: string
  orderHistory: CustomerOrder[]
}

// Tier thresholds (for rationale text consistency):
//   A: $2M+ annual spend, or strategic supply dependency; typically multi-year tenure
//   B: $500K to $2M annual spend, at least 1 year tenure
//   C: under $500K annual spend, or under 1 year tenure regardless of spend

export const CUSTOMERS: Customer[] = [
  {
    id: 'northwind',
    name: 'Northwind Packaging',
    tier: 'B',
    compliance: { ok: true, label: 'Verified · credit approved', credit: 'Approved · $250k line', verifiedOn: '12 Feb 2026' },
    orders: 38,
    tenure: '3 yr',
    lastOrder: '21 May 2026',
    status: 'Active',
    tierRationale:
      'Steady repeat buyer at approximately $1.8M annual spend with 3 years of tenure, placing it squarely in the Tier B range ($500K to $2M, at least 1 year). Volume and strategic dependency do not reach the Tier A threshold ($2M+), but cadence and tenure are well above the Tier C floor.',
    annualSpend: '~$1.8M',
    ytdSales: '$940K',
    cadence: '4–6 wks',
    read: 'Steady 3-year account, reliable repeat buyer, price-aware.',
    orderHistory: [
      { date: '21 May 2026', product: 'HDPE', qty: 40_000, price: 76, note: 'Delivery delayed two days due to freight backlog. Customer flagged; offered partial credit on next order.' },
      { date: '7 May 2026', product: 'PP', qty: 25_000, price: 70 },
      { date: '2 Apr 2026', product: 'HDPE', qty: 38_000, price: 71, note: 'Customer requested NET-60 terms for this order. Escalated to finance; approved as one-time exception.' },
      { date: '14 Mar 2026', product: 'PP', qty: 25_000, price: 68 },
      { date: '6 Feb 2026', product: 'HDPE', qty: 42_000, price: 69 },
    ],
  },
  {
    id: 'crestline',
    name: 'Crestline Mfg',
    tier: 'A',
    compliance: { ok: true, label: 'Verified · credit approved', credit: 'Approved · $600k line', verifiedOn: '4 Nov 2025' },
    orders: 64,
    tenure: '4 yr',
    lastOrder: '20 Jun 2026',
    status: 'Active',
    tierRationale:
      'Strategic anchor at approximately $4.2M annual spend, well above the Tier A threshold of $2M+. Four years of multi-year tenure and meaningful supply dependency make retention the priority; defensible volume discounts are expected and appropriate.',
    annualSpend: '~$4.2M',
    ytdSales: '$2.1M',
    cadence: '1–2 wks',
    read: 'Strategic, high-volume anchor. Long-term, protect retention.',
    orderHistory: [
      { date: '20 Jun 2026', product: 'PP', qty: 60_000, price: 73 },
      { date: '9 Jun 2026', product: 'PP', qty: 55_000, price: 72, note: 'Requested substitution for alternate batch grade. Confirmed same spec with QA before shipping.' },
      { date: '28 May 2026', product: 'HDPE', qty: 70_000, price: 79 },
      { date: '15 May 2026', product: 'PP', qty: 58_000, price: 71 },
    ],
  },
  {
    id: 'tagg',
    name: 'Tagg Industries',
    tier: 'C',
    compliance: { ok: true, label: 'Verified · credit approved', credit: 'Approved · $90k line', verifiedOn: '19 Mar 2026' },
    orders: 22,
    tenure: '14 mo',
    lastOrder: '24 Jun 2026',
    status: 'At risk',
    tierRationale:
      'Transactional, price-driven account at approximately $430K annual spend, below the $500K Tier B floor. Despite 14 months of tenure, repeated below-floor pushes, low loyalty, and ongoing margin leakage keep this account in Tier C. Watch margin carefully.',
    annualSpend: '~$430K',
    ytdSales: '$210K',
    cadence: '2–3 wks',
    read: 'Price-shopper. Frequent discount pressure, thin loyalty.',
    orderHistory: [
      { date: '24 Jun 2026', product: 'HDPE', qty: 20_000, price: 64 },
      { date: '23 Jun 2026', product: 'HDPE', qty: 18_000, price: 65 },
      { date: '18 Jun 2026', product: 'PP', qty: 15_000, price: 61 },
      { date: '2 Jun 2026', product: 'HDPE', qty: 20_000, price: 66 },
    ],
  },
  {
    id: 'beacon',
    name: 'Beacon Packaging',
    tier: 'B',
    compliance: { ok: true, label: 'Verified · credit approved', credit: 'Approved · $200k line', verifiedOn: '8 Jan 2026' },
    orders: 31,
    tenure: '2 yr',
    lastOrder: '14 Jun 2026',
    status: 'Active',
    tierRationale:
      'Mid-volume repeat buyer at approximately $1.4M annual spend with 2 years of tenure, solidly within Tier B ($500K to $2M, at least 1 year). Volume commitments are common and defensible.',
    annualSpend: '~$1.4M',
    ytdSales: '$720K',
    cadence: '4–6 wks',
    read: 'Reliable mid-volume, volume-commitment buyer.',
    orderHistory: [
      { date: '14 Jun 2026', product: 'HDPE', qty: 80_000, price: 67 },
      { date: '20 May 2026', product: 'HDPE', qty: 45_000, price: 74 },
      { date: '24 Apr 2026', product: 'PP', qty: 30_000, price: 70 },
    ],
  },
  {
    id: 'vanta',
    name: 'Vanta Goods',
    tier: 'B',
    compliance: { ok: true, label: 'Verified · credit approved', credit: 'Approved · $150k line', verifiedOn: '21 Apr 2026' },
    orders: 19,
    tenure: '16 mo',
    lastOrder: '9 Jun 2026',
    status: 'Active',
    tierRationale:
      'Annual-contract buyer at approximately $1.1M spend with 16 months of tenure, placing it within Tier B ($500K to $2M, at least 1 year). Relationship and history are still building but contract alignment is solid.',
    annualSpend: '~$1.1M',
    ytdSales: '$560K',
    cadence: '5–7 wks',
    read: 'Contract-aligned annual buyer, relationship growing.',
    orderHistory: [
      { date: '9 Jun 2026', product: 'PP', qty: 25_000, price: 63 },
      { date: '1 May 2026', product: 'PP', qty: 28_000, price: 69 },
      { date: '20 Mar 2026', product: 'HDPE', qty: 30_000, price: 72 },
    ],
  },
  {
    id: 'harbor',
    name: 'Harbor Plastics',
    tier: 'C',
    compliance: { ok: true, label: 'Pending verification', credit: 'Under review', verifiedOn: 'Not yet' },
    orders: 2,
    tenure: '1 mo',
    lastOrder: '18 Jun 2026',
    status: 'New',
    tierRationale:
      'New account at 1 month of tenure, below the 1-year Tier B minimum. Annual spend has not yet established. Provisional Tier C until cadence and volume are confirmed over at least one full year.',
    annualSpend: 'n/a',
    ytdSales: '$17K',
    cadence: 'new',
    read: 'New account, limited history, compliance pending.',
    orderHistory: [
      { date: '18 Jun 2026', product: 'HDPE', qty: 12_000, price: 78 },
      { date: '3 Jun 2026', product: 'PP', qty: 10_000, price: 72 },
    ],
  },
]
