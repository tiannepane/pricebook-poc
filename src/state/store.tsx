import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { TODAY_ISO } from '../data/today'
import { money, lineTotal } from '../data/format'

// ── Shared state (spec §9) ───────────────────────────────────────────────
// One in-memory object. Both panes read from it; Beat 1+ will mutate it and
// both panes must re-render. No backend, no persistence.

export type Status = 'current' | 'stale'

export interface ProductFloor {
  id: string
  product: string // 'HDPE'
  grade: string // 'blow-molding grade'
  producer: string // 'Gulfstone Polymers'
  owningPD: string // 'Maya Chen'
  batchCost: number // ¢/lb cost basis
  floor: number // ¢/lb
  recommended: number // ¢/lb
  lastPaid: number // ¢/lb (customer last paid)
  setDate: string // ISO — when floor + rec were last set
  setBy: string // PD name
  batchRef: string // 'GS-HDPE-2241'
  rationale: string
  feedstock: string // 'WTI crude'
  status: Status // 'current' (green) | 'stale' (amber)
  justUpdated?: boolean // set true right after a live PD update → "just now"
  intelNote?: string // relational intel that triggered a staleness review
  intelBy?: string // who logged that intel (the acting PD)
  intelDate?: string // ISO date the intel was logged (absolute, off demo "today")
  pdPortfolio?: boolean // true = shown in the PD's floor list (left pane)
  // Indicative recent market-price direction (¢/lb), feedstock-driven (crude).
  // Used by the AM price-reference grid's Trend column.
  trend?: { series: number[]; deltaPct: number }
}

export interface QuoteLine {
  productId: string // → ProductFloor.id
  qty: number // lb
  rate: number // ¢/lb chosen on this quote (recommended at rest)
  override?: { reason: string } // set when an accountable below-floor override is filed
}

// One row of the PD's override audit trail (spec §6).
export interface AuditEntry {
  id: string
  when: string // display stamp: absolute for seeded, "just now" for live
  am: string
  customer: string
  tier: string // 'A' | 'B' | 'C'
  product: string
  floor: number // ¢
  quoted: number // ¢ (gap is derived: quoted − floor)
  impact: string // '~−$1,600' | 'defensible' | 'minor'
  reason: string
  tone: 'leak' | 'defensible' // leakage pattern vs defensible exception
  live?: boolean // true only for the most-recent live override → flashes
}

export interface Quote {
  customerId: string // links to the customer reference record
  customer: string
  tier: string // 'B'
  am: string // 'Sam Rivera'
  relationship: string
  lines: QuoteLine[]
}

export interface Signal {
  code: string // FRED code, e.g. 'DCOILWTICO'
  label: string
  value: number
  unit: string // '/bbl', '/MMBtu', or '' for index
  series?: number[] // sparkline points (real FRED values)
  deltaPct?: number // move since reference (negative = down)
  sinceLabel?: string // 'since 8 Jun'
  direction: 'up' | 'down' | 'flat'
  asOf?: string // ISO date of the latest reading (daily FRED series)
}

export interface AppState {
  products: ProductFloor[]
  quote: Quote
  audit: AuditEntry[]
  signals: {
    // Two real, daily, free FRED feedstock drivers. The decision-grade resin
    // signals (spot/monomer/announcements) are a paid industry feed → v2.
    wti: Signal
    henryHub: Signal
  }
  // Propagation pulse — bumped on every live update so the receiving pane can
  // flash the changed line. `pulseProductId` says which line just changed;
  // `pulseTone` colors the flash (green = price landed, amber = flagged review).
  pulse: number
  pulseProductId: string | null
  pulseTone: 'current' | 'review'
  // Audit pulse — bumped when an override lands, so the PD feed flashes the
  // newly-prepended (live) entry.
  auditPulse: number
  // Cross-module notification cue — set only when a PD floor update propagates,
  // to imply the refresh also reaches the AM in Pipeline / Workspace. The id
  // changes per event so the toast re-fires; null when nothing to show.
  notification: { id: number; source: string; message: string } | null
  // Finalized offer — set by "Create offer" (the commit gate); drives the
  // "sent to customer" confirmation. null until committed; cleared on close/reset.
  offer: { sentTo: string; total: number; overrideReason: string | null } | null
}

// ── Initial state — every value locked to spec §4, §5, §7 ────────────────
const initialState: AppState = {
  products: [
    {
      id: 'pp',
      product: 'PP',
      grade: 'Injection molding',
      producer: 'Meridian Petrochem',
      owningPD: 'Maya Chen',
      batchCost: 58,
      floor: 64,
      recommended: 72,
      lastPaid: 70,
      setDate: '2026-06-06',
      setBy: 'Maya Chen',
      batchRef: 'MP1187',
      rationale: 'Set 6 Jun, pre-crude-correction · review',
      feedstock: 'WTI crude (via propylene)',
      status: 'stale',
      pdPortfolio: true,
      trend: { series: [75, 76, 74, 73, 72, 71.5, 72], deltaPct: -2.9 },
      intelNote: 'Supplier mentioned a price increase likely next quarter. Propylene margins have been under pressure.',
      intelBy: 'Maya Chen',
      intelDate: '2026-06-10',
    },
    {
      id: 'hdpe',
      product: 'HDPE',
      grade: 'Blow molding',
      producer: 'Gulfstone Polymers',
      owningPD: 'Maya Chen',
      batchCost: 62,
      floor: 68,
      recommended: 78,
      lastPaid: 76,
      setDate: '2026-06-19',
      setBy: 'Maya Chen',
      batchRef: 'GS2241',
      rationale: 'Crude elevated, holding above last-paid',
      feedstock: 'WTI crude',
      status: 'current',
      pdPortfolio: true,
      trend: { series: [83, 84, 82, 80, 79, 77.5, 78], deltaPct: -4.0 },
    },
    {
      id: 'hdpe-mer',
      product: 'HDPE',
      grade: 'Blow molding',
      producer: 'Meridian Petrochem',
      owningPD: 'Maya Chen',
      batchCost: 65,
      floor: 71,
      recommended: 80,
      lastPaid: 76,
      setDate: '2026-06-19',
      setBy: 'Maya Chen',
      batchRef: 'MP0934',
      rationale: 'Higher batch cost basis than the Gulfstone lot',
      feedstock: 'WTI crude',
      status: 'current',
      pdPortfolio: true,
      trend: { series: [85, 86, 84, 82.5, 81, 79.5, 80], deltaPct: -3.6 },
      intelNote: 'Meridian flagged possible allocation tightening in Q3. May affect availability on this batch.',
      intelBy: 'Maya Chen',
      intelDate: '2026-06-18',
    },
  ],
  // The AM now BUILDS the quote from empty — no seeded line items. The customer
  // header is set; lines are added one at a time via addQuoteLine.
  quote: {
    customerId: 'northwind',
    customer: 'Northwind Packaging',
    tier: 'B',
    am: 'Sam Rivera',
    relationship: '~3 yr relationship · steady repeat buyer',
    lines: [],
  },
  // Seeded override audit trail (spec §6) — newest first. The three
  // Rivera × Tagg × C-tier "Match competitor" rows (−4/−3/−3, worsening) are the
  // leakage pattern; the A-/B-tier rows are the defensible contrast.
  audit: [
    {
      id: 'seed-1',
      when: '24 Jun 2026, 3:38 PM',
      am: 'Sam Rivera',
      customer: 'Tagg Industries',
      tier: 'C',
      product: 'HDPE',
      floor: 68,
      quoted: 64,
      impact: '~−$1,600',
      reason: 'Match competitor quote',
      tone: 'leak',
    },
    {
      id: 'seed-2',
      when: '23 Jun 2026, 4:12 PM',
      am: 'Sam Rivera',
      customer: 'Tagg Industries',
      tier: 'C',
      product: 'HDPE',
      floor: 68,
      quoted: 65,
      impact: '~−$1,200',
      reason: 'Match competitor quote',
      tone: 'leak',
    },
    {
      id: 'seed-3',
      when: '20 Jun 2026, 11:03 AM',
      am: 'Priya Anand',
      customer: 'Crestline Mfg',
      tier: 'A',
      product: 'PP',
      floor: 64,
      quoted: 62,
      impact: 'defensible',
      reason: 'Strategic account retention',
      tone: 'defensible',
    },
    {
      id: 'seed-4',
      when: '18 Jun 2026, 2:47 PM',
      am: 'Sam Rivera',
      customer: 'Tagg Industries',
      tier: 'C',
      product: 'PP',
      floor: 64,
      quoted: 61,
      impact: '~−$900',
      reason: 'Match competitor quote',
      tone: 'leak',
    },
    {
      id: 'seed-5',
      when: '14 Jun 2026, 10:21 AM',
      am: 'Marcus Lee',
      customer: 'Beacon Packaging',
      tier: 'B',
      product: 'HDPE',
      floor: 68,
      quoted: 67,
      impact: 'minor',
      reason: 'Volume commitment · 80k lb',
      tone: 'defensible',
    },
    {
      id: 'seed-6',
      when: '9 Jun 2026, 1:55 PM',
      am: 'Priya Anand',
      customer: 'Vanta Goods',
      tier: 'B',
      product: 'PP',
      floor: 64,
      quoted: 63,
      impact: 'minor',
      reason: 'Annual contract alignment',
      tone: 'defensible',
    },
  ],
  signals: {
    wti: {
      code: 'DCOILWTICO',
      label: 'WTI Crude',
      value: 78.94, // latest real (22 Jun 2026)
      unit: '/bbl',
      // Real FRED points: March climb to a ~$98 spring peak, an elevated plateau
      // through early June, then the sharp June correction down to $78.94. This
      // shape is load-bearing — it proves crude corrected (→ PP floor is stale).
      series: [65.3, 80.88, 90.77, 98.48, 96.11, 95.96, 95.0, 88.62, 84.65, 79.8, 80.35, 78.94],
      deltaPct: -16.9, // 95.00 (8 Jun) → 78.94 ≈ −17% correction
      sinceLabel: 'since 8 Jun',
      direction: 'down',
      asOf: '2026-06-22', // latest daily reading
    },
    henryHub: {
      code: 'DHHNGSP',
      label: 'Henry Hub',
      value: 3.16, // latest real (22 Jun 2026)
      unit: '/MMBtu',
      // Indicative roughly-flat — reads as steady, no false volatility.
      series: [3.1, 3.18, 3.27, 3.16, 3.06, 3.1, 3.25, 3.08, 3.16],
      deltaPct: 1.9, // 3.10 (8 Jun) → 3.16 ≈ +1.9%, essentially flat
      sinceLabel: 'since 8 Jun',
      direction: 'up',
      asOf: '2026-06-22', // latest daily reading
    },
  },
  pulse: 0,
  pulseProductId: null,
  pulseTone: 'current',
  auditPulse: 0,
  notification: null,
  offer: null,
}

// Fresh deep copy — used to seed state and to reset the demo for rehearsal.
export function makeFreshState(): AppState {
  return structuredClone(initialState)
}

// ── Beat 1 action — PD commits a manual floor update ─────────────────────
// PriceBook STORES and DISTRIBUTES; it does not compute the floor. The PD
// types floor + recommended by hand; this just propagates them. The matching
// quote line (sitting at the old recommended) follows to the new recommended,
// status flips to current, provenance re-stamps to the editing PD, and the
// pulse bumps so the AM pane flashes the landing.
export function applyFloorUpdate(
  prev: AppState,
  productId: string,
  floor: number,
  recommended: number,
  editedBy = 'Maya Chen',
): AppState {
  return {
    ...prev,
    products: prev.products.map((p) =>
      p.id === productId
        ? {
            ...p,
            floor,
            recommended,
            setBy: editedBy,
            setDate: TODAY_ISO,
            status: 'current',
            justUpdated: true,
            rationale: 'Floor updated by PD',
            intelNote: undefined, // re-pricing resolves any logged review
            intelBy: undefined,
            intelDate: undefined,
          }
        : p,
    ),
    quote: {
      ...prev.quote,
      lines: prev.quote.lines.map((ln) =>
        ln.productId === productId ? { ...ln, rate: recommended } : ln,
      ),
    },
    pulse: prev.pulse + 1,
    pulseProductId: productId,
    pulseTone: 'current',
  }
}

// ── Customer handoff — start a quote for a chosen customer ───────────────
// Carries the customer from the customer-reference view into the quote: sets
// the header (name + tier), starts fresh lines, and clears any prior offer.
export function setQuoteCustomer(
  prev: AppState,
  c: { id: string; name: string; tier: string },
): AppState {
  return {
    ...prev,
    quote: {
      ...prev.quote,
      customerId: c.id,
      customer: c.name,
      tier: c.tier,
      lines: [],
    },
    offer: null,
  }
}

// ── Build flow — AM adds a line to the quote ─────────────────────────────
// The line links to a product (batch) by id, so it stays connected to shared
// state: it arrives carrying that product's CURRENT floor/status, and a later
// PD floor update still propagates to it live. rate = recommended at build time.
// Quantity is a pure multiplier (qty × rate = line total); v1 has NO volume
// discounting — quantity scales the total, never the per-unit rate.
export function addQuoteLine(
  prev: AppState,
  productId: string,
  qty: number,
): AppState {
  const p = prev.products.find((x) => x.id === productId)
  if (!p) return prev
  if (prev.quote.lines.some((l) => l.productId === productId)) return prev // no dup

  return {
    ...prev,
    quote: {
      ...prev.quote,
      lines: [...prev.quote.lines, { productId, qty, rate: p.recommended }],
    },
    // Flash the line in on arrival — always neutral/green. The AM never carries
    // PD-side staleness, so even a stale product's line lands as a current line.
    pulse: prev.pulse + 1,
    pulseProductId: productId,
    pulseTone: 'current',
  }
}

// Catalog grouped by polymer for the Add-product flow. Each group's "batches"
// are the product (batch) records the AM can pick — HDPE has two (Gulfstone,
// Meridian), PP has one. Derived from products so it reads live floor data.
export interface CatalogGroup {
  product: string
  grade: string
  batches: ProductFloor[]
}

export function catalogGroups(state: AppState): CatalogGroup[] {
  const groups: CatalogGroup[] = []
  for (const p of state.products) {
    let g = groups.find((x) => x.product === p.product)
    if (!g) {
      g = { product: p.product, grade: p.grade, batches: [] }
      groups.push(g)
    }
    g.batches.push(p)
  }
  return groups
}

// Remove a single line from the quote.
export function removeQuoteLine(prev: AppState, productId: string): AppState {
  return {
    ...prev,
    quote: {
      ...prev.quote,
      lines: prev.quote.lines.filter((l) => l.productId !== productId),
    },
  }
}

// Cancel the quote — empty the lines and clear any pending offer.
export function clearQuote(prev: AppState): AppState {
  return { ...prev, quote: { ...prev.quote, lines: [] }, offer: null }
}

// ── Beat 3 — AM edits a quote line's rate ────────────────────────────────
// Sets the chosen rate on a line. Margin / line total / quote total all derive
// from this, so they recompute live. The rate is free to fall below floor —
// catching that is the guardrail's job, not this setter's.
export function setLineRate(
  prev: AppState,
  productId: string,
  rate: number,
): AppState {
  return {
    ...prev,
    quote: {
      ...prev.quote,
      lines: prev.quote.lines.map((ln) =>
        ln.productId === productId ? { ...ln, rate } : ln,
      ),
    },
  }
}

// ── The commit gate — "Create offer" finalizes the quote ─────────────────
// Two paths fire from one click:
//   • All lines at/above floor → clean send, no audit entry.
//   • Any line below floor → a reason is required NOW (passed in); only then
//     does the offer go through, and the accountability record is written AT
//     THIS MOMENT — tier-stamped audit entries flash onto the PD feed, in the
//     same instant the customer-handoff confirmation appears on the AM side.
// Below-floor edits during editing are pure feedback and leave no trace.
export function createOffer(prev: AppState, reason: string | null): AppState {
  const floorOf = (id: string) =>
    prev.products.find((p) => p.id === id)?.floor ?? 0
  const total = prev.quote.lines.reduce(
    (s, ln) => s + lineTotal(ln.rate, ln.qty),
    0,
  )
  const below = prev.quote.lines.filter((ln) => ln.rate < floorOf(ln.productId))
  const hasOverride = reason != null && below.length > 0

  // Clean path — nothing recorded.
  if (!hasOverride) {
    return {
      ...prev,
      offer: { sentTo: prev.quote.customer, total, overrideReason: null },
    }
  }

  // Override path — write a tier-stamped audit entry per below-floor line.
  const entries: AuditEntry[] = below.map((ln, i) => {
    const p = prev.products.find((x) => x.id === ln.productId)!
    const gapDollars = Math.abs(((p.floor - ln.rate) / 100) * ln.qty)
    return {
      id: `live-${prev.auditPulse + 1}-${i}`,
      when: 'just now',
      am: prev.quote.am,
      customer: prev.quote.customer,
      tier: prev.quote.tier, // B — repeat buyer → defensible vs Tagg/C
      product: p.product,
      floor: p.floor,
      quoted: ln.rate,
      impact: `~−${money(gapDollars)}`,
      reason,
      tone: 'defensible',
      live: true,
    }
  })

  return {
    ...prev,
    quote: {
      ...prev.quote,
      lines: prev.quote.lines.map((ln) =>
        below.includes(ln) ? { ...ln, override: { reason } } : ln,
      ),
    },
    audit: [...entries, ...prev.audit.map((e) => ({ ...e, live: false }))],
    auditPulse: prev.auditPulse + 1,
    offer: { sentTo: prev.quote.customer, total, overrideReason: reason },
  }
}

export function clearOffer(prev: AppState): AppState {
  return { ...prev, offer: null }
}

// ── PD confirms a stale floor is still current ───────────────────────────
// Freshness accountability without changing the numbers: the PD reviews a stale
// floor and vouches it still holds. Flips to current, re-stamps "just now",
// clears any intel flag. No quote rate change → nothing to flash on the AM side.
export function confirmCurrent(prev: AppState, productId: string): AppState {
  return {
    ...prev,
    products: prev.products.map((p) =>
      p.id === productId
        ? {
            ...p,
            status: 'current',
            justUpdated: true,
            setDate: TODAY_ISO,
            setBy: 'Maya Chen',
            rationale: 'Reviewed · floor confirmed current',
            intelNote: undefined,
            intelBy: undefined,
            intelDate: undefined,
          }
        : p,
    ),
  }
}

// ── Bulk CSV import — PD updates floors/recommendations from a spreadsheet ─
// Matches rows to products by batch ref and updates floor + recommended,
// re-stamping them as freshly set (like applyFloorUpdate, but in bulk). Changed
// quote lines follow to the new recommended, so propagation still works.
export interface ImportRow {
  batch: string
  floor: number
  recommended: number
}

export function importPortfolio(prev: AppState, rows: ImportRow[]): AppState {
  const byBatch = new Map(rows.map((r) => [r.batch, r]))
  let firstChanged: string | null = null

  const products = prev.products.map((p) => {
    const r = byBatch.get(p.batchRef)
    if (!r || (r.floor === p.floor && r.recommended === p.recommended)) return p
    if (!firstChanged) firstChanged = p.id
    return {
      ...p,
      floor: r.floor,
      recommended: r.recommended,
      setBy: 'Maya Chen',
      setDate: TODAY_ISO,
      status: 'current' as Status,
      justUpdated: true,
      rationale: 'Bulk CSV import',
      intelNote: undefined,
      intelBy: undefined,
      intelDate: undefined,
    }
  })

  const lines = prev.quote.lines.map((ln) => {
    const prod = products.find((x) => x.id === ln.productId)
    const r = prod ? byBatch.get(prod.batchRef) : undefined
    return r ? { ...ln, rate: r.recommended } : ln
  })

  return {
    ...prev,
    products,
    quote: { ...prev.quote, lines },
    ...(firstChanged
      ? {
          pulse: prev.pulse + 1,
          pulseProductId: firstChanged,
          pulseTone: 'current' as const,
        }
      : {}),
  }
}

// ── Relational tier — PD logs informal market intel ──────────────────────
// A signal no API could catch (e.g. a producer rep flagging supply tightness).
// Intel is ALWAYS captured on the tagged product(s); whether it's an alarm is
// the PD's choice. `flag: true` (actionable — "reprice this") also flips the
// product to "needs review"; `flag: false` attaches it as background context
// only and leaves the product's current state untouched. Intel ≠ price wrong.
export function logMarketIntel(
  prev: AppState,
  productIds: string[],
  note: string,
  flag: boolean,
  loggedBy = 'Maya Chen',
): AppState {
  const targets = new Set(productIds)
  return {
    ...prev,
    products: prev.products.map((p) =>
      targets.has(p.id)
        ? {
            ...p,
            status: flag ? 'stale' : p.status, // note-only leaves state as-is
            intelNote: note,
            intelBy: loggedBy,
            intelDate: TODAY_ISO,
          }
        : p,
    ),
    // Only a flag is a review trigger worth pulsing.
    ...(flag
      ? {
          pulse: prev.pulse + 1,
          pulseProductId: productIds[0] ?? null,
          pulseTone: 'review' as const,
        }
      : {}),
  }
}

// ── PD adds a new product row to the portfolio ───────────────────────────
export interface NewProductFields {
  product: string
  grade: string
  producer: string
  batchRef: string
  batchCost: number
  floor: number
  recommended: number
}

export function addProduct(prev: AppState, fields: NewProductFields): AppState {
  const id = `custom-${prev.products.length}-${fields.batchRef.replace(/\s+/g, '').toLowerCase()}`
  const entry: ProductFloor = {
    id,
    product: fields.product,
    grade: fields.grade || fields.product.toLowerCase() + ' grade',
    producer: fields.producer,
    batchRef: fields.batchRef,
    batchCost: fields.batchCost,
    floor: fields.floor,
    recommended: fields.recommended,
    lastPaid: fields.floor,
    setDate: TODAY_ISO,
    setBy: 'Maya Chen',
    owningPD: 'Maya Chen',
    rationale: 'New product added',
    feedstock: 'WTI crude',
    status: 'current',
    justUpdated: true,
    pdPortfolio: true,
  }
  return { ...prev, products: [...prev.products, entry] }
}

// ── Context + hook ───────────────────────────────────────────────────────
interface Store {
  state: AppState
  setState: Dispatch<SetStateAction<AppState>>
}

const PricebookContext = createContext<Store | null>(null)

export function PricebookProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(makeFreshState)
  return (
    <PricebookContext.Provider value={{ state, setState }}>
      {children}
    </PricebookContext.Provider>
  )
}

export function usePricebook(): Store {
  const ctx = useContext(PricebookContext)
  if (!ctx) throw new Error('usePricebook must be used within PricebookProvider')
  return ctx
}

// Convenience: resolve a quote line to its underlying product floor.
export function productFor(state: AppState, productId: string): ProductFloor {
  const p = state.products.find((x) => x.id === productId)
  if (!p) throw new Error(`Unknown product: ${productId}`)
  return p
}
