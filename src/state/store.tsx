import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { TODAY_ISO } from '../data/today'
import { money } from '../data/format'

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
  pdPortfolio?: boolean // true = shown in the PD's floor list (left pane)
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
}

export interface AppState {
  products: ProductFloor[]
  quote: Quote
  audit: AuditEntry[]
  signals: {
    wti: Signal
    henryHub: Signal
    ppi: Signal[]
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
}

// ── Initial state — every value locked to spec §4, §5, §7 ────────────────
const initialState: AppState = {
  products: [
    {
      id: 'hdpe',
      product: 'HDPE',
      grade: 'blow-molding grade',
      producer: 'Gulfstone Polymers',
      owningPD: 'Maya Chen',
      batchCost: 62,
      floor: 68,
      recommended: 78,
      lastPaid: 76,
      setDate: '2026-06-19', // → "6 days ago" → CURRENT / green
      setBy: 'Maya Chen',
      batchRef: 'GS-HDPE-2241',
      rationale: 'Crude elevated, holding above last-paid',
      feedstock: 'WTI crude',
      status: 'current',
      pdPortfolio: true,
    },
    {
      // Alternative HDPE batch (Meridian) — same polymer, different cost basis →
      // different floor. Selectable when the AM builds an HDPE line; NOT shown in
      // the PD floor list (pdPortfolio: false), so the PD pane is unchanged.
      id: 'hdpe-mer',
      product: 'HDPE',
      grade: 'blow-molding grade',
      producer: 'Meridian Petrochem',
      owningPD: 'Maya Chen',
      batchCost: 65,
      floor: 71,
      recommended: 80,
      lastPaid: 76,
      setDate: '2026-06-19',
      setBy: 'Maya Chen',
      batchRef: 'MP-HDPE-0934',
      rationale: 'Higher batch cost basis than the Gulfstone lot',
      feedstock: 'WTI crude',
      status: 'current',
      pdPortfolio: false,
    },
    {
      id: 'pp',
      product: 'PP',
      grade: 'injection-molding grade',
      producer: 'Meridian Petrochem',
      owningPD: 'David Okafor',
      batchCost: 58,
      floor: 64,
      recommended: 72,
      lastPaid: 70,
      setDate: '2026-06-06', // → "19 days ago" → STALE / amber
      setBy: 'David Okafor',
      batchRef: 'MP-PP-1187',
      rationale: 'Set 6 Jun, pre-crude-correction — review',
      feedstock: 'WTI crude (via propylene)',
      status: 'stale',
      pdPortfolio: true,
    },
  ],
  // The AM now BUILDS the quote from empty — no seeded line items. The customer
  // header is set; lines are added one at a time via addQuoteLine.
  quote: {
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
      reason: 'Volume commitment — 80k lb',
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
      // Real FRED points — spring spike + recent correction (spec §7)
      series: [65.3, 80.88, 90.77, 94.65, 98.48, 95.0, 88.62, 79.8, 80.35, 78.94],
      deltaPct: -16.9, // 95.00 (8 Jun) → 78.94 ≈ −17% correction
      sinceLabel: 'since 8 Jun',
      direction: 'down',
    },
    henryHub: {
      code: 'DHHNGSP',
      label: 'Henry Hub',
      value: 3.16, // latest real (22 Jun 2026)
      unit: '/MMBtu',
      series: [3.06, 3.1, 3.25, 3.08, 3.16, 3.06, 3.1, 3.16], // calm/flat
      direction: 'flat',
    },
    ppi: [
      {
        code: 'WPU0711',
        label: 'PPI: Synthetic Rubber / Ethylene-Propylene',
        value: 302.943, // May 2026
        unit: '',
        direction: 'up',
      },
      {
        code: 'WPU0713',
        label: 'PPI: Misc Rubber Products',
        value: 268.192, // May 2026
        unit: '',
        direction: 'up',
      },
    ],
  },
  pulse: 0,
  pulseProductId: null,
  pulseTone: 'current',
  auditPulse: 0,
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

// ── Beat 4 — AM files an accountable below-floor override ─────────────────
// Closes the loop in the AM→PD direction. The breach stops blocking (the line
// becomes accepted-but-flagged with the reason attached), and a new entry lands
// at the top of the PD's audit feed — tier-stamped, "just now", flashing.
export function submitOverride(
  prev: AppState,
  productId: string,
  reason: string,
): AppState {
  const line = prev.quote.lines.find((l) => l.productId === productId)
  const p = prev.products.find((x) => x.id === productId)
  if (!line || !p) return prev

  const gapDollars = Math.abs(((p.floor - line.rate) / 100) * line.qty)
  const entry: AuditEntry = {
    id: `live-${prev.auditPulse + 1}`,
    when: 'just now',
    am: prev.quote.am,
    customer: prev.quote.customer,
    tier: prev.quote.tier, // B — repeat buyer → defensible contrast to Tagg/C
    product: p.product,
    floor: p.floor,
    quoted: line.rate,
    impact: `~−${money(gapDollars)}`,
    reason,
    tone: 'defensible',
    live: true,
  }

  return {
    ...prev,
    quote: {
      ...prev.quote,
      lines: prev.quote.lines.map((ln) =>
        ln.productId === productId ? { ...ln, override: { reason } } : ln,
      ),
    },
    // prepend the live entry; clear any prior live flag so only the newest flashes
    audit: [entry, ...prev.audit.map((e) => ({ ...e, live: false }))],
    auditPulse: prev.auditPulse + 1,
  }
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
            rationale: 'Reviewed — floor confirmed current',
            intelNote: undefined,
            intelBy: undefined,
          }
        : p,
    ),
  }
}

// ── Relational tier — PD logs informal market intel ──────────────────────
// A signal no API could catch (e.g. a producer rep flagging supply tightness).
// The human's read becomes actionable: it flips the affected product into
// "needs review", exactly as a market move would — without re-setting the
// floor itself (the price is unchanged, it's just flagged for a fresh look).
export function logMarketIntel(
  prev: AppState,
  productId: string,
  note: string,
  loggedBy = 'Maya Chen',
): AppState {
  return {
    ...prev,
    products: prev.products.map((p) =>
      p.id === productId
        ? { ...p, status: 'stale', justUpdated: false, intelNote: note, intelBy: loggedBy }
        : p,
    ),
    pulse: prev.pulse + 1,
    pulseProductId: productId,
    pulseTone: 'review',
  }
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
