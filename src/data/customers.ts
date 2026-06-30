// Customer reference data (illustrative). Order history + tier come from
// Pipeline; compliance from TradePass. Static reference — not pricing state.

export interface CustomerOrder {
  date: string // display, e.g. "21 May 2026"
  product: string
  qty: number // lb
  price: number // ¢/lb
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
  annualSpend: string
  cadence: string
  read: string
  orderHistory: CustomerOrder[]
}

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
      'Steady mid-volume repeat buyer with reliable 3-yr cadence and moderate volume. Not high enough volume or strategic dependency for A; more established than transactional C accounts.',
    annualSpend: '~$1.8M',
    cadence: '4–6 wks',
    read: 'Steady 3-year account, reliable repeat buyer, price-aware.',
    orderHistory: [
      { date: '21 May 2026', product: 'HDPE', qty: 40_000, price: 76 },
      { date: '7 May 2026', product: 'PP', qty: 25_000, price: 70 },
      { date: '2 Apr 2026', product: 'HDPE', qty: 38_000, price: 71 },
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
      'Strategic account: high volume, multi-year, meaningful supply dependency. A-tier; retention is the priority and defensible discounts are expected.',
    annualSpend: '~$4.2M',
    cadence: '1–2 wks',
    read: 'Strategic, high-volume anchor. Long-term, protect retention.',
    orderHistory: [
      { date: '20 Jun 2026', product: 'PP', qty: 60_000, price: 73 },
      { date: '9 Jun 2026', product: 'PP', qty: 55_000, price: 72 },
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
      'Transactional, price-driven account: shops competitors, low loyalty, repeated below-floor pushes. C-tier; watch margin leakage.',
    annualSpend: '~$0.6M',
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
      'Mid-volume repeat buyer with steady cadence; volume commitments are common and defensible. Solid B-tier.',
    annualSpend: '~$1.4M',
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
      'Newer but consistent annual-contract buyer; history still building. B-tier on contract alignment.',
    annualSpend: '~$1.1M',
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
    compliance: { ok: false, label: 'Pending verification', credit: 'Under review', verifiedOn: 'Not yet' },
    orders: 2,
    tenure: '1 mo',
    lastOrder: '18 Jun 2026',
    status: 'New',
    tierRationale:
      'New account, limited history. Provisional C-tier until cadence and volume establish.',
    annualSpend: 'n/a',
    cadence: 'new',
    read: 'New account, limited history, compliance pending.',
    orderHistory: [
      { date: '18 Jun 2026', product: 'HDPE', qty: 12_000, price: 78 },
      { date: '3 Jun 2026', product: 'PP', qty: 10_000, price: 72 },
    ],
  },
]
