import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { colors, radius, shadow, groupLabel, sectionHeading } from '../theme'
import {
  usePricebook,
  applyFloorUpdate,
  logMarketIntel,
  importPortfolio,
  addProduct,
  type ProductFloor,
  type NewProductFields,
} from '../state/store'
import { relativeFromToday, daysAgo, formatShort } from '../data/today'
import { cents, grossMarginPct } from '../data/format'
import { portfolioToCsv, downloadCsv, parsePortfolioCsv } from '../data/csv'
import { SignalStrip } from '../components/SignalStrip'
import { AuditTrail } from '../components/AuditTrail'
import { Icon } from '../components/Icon'
import { SectionLabel } from '../components/primitives'

const CORRECTION_START = '2026-06-08'

// ── PD pricing history recap ─────────────────────────────────────────────
// One row per "epoch" — each time the PD set floor + rec for this product.
// soldBelow: true means at least one sold transaction fell under the floor
// during that period. Reconciles with the AM historical chart (PRICE_HISTORY).

interface SettingPeriod {
  set: string       // ISO date the floor/rec were set
  floor: number     // ¢/lb floor set
  rec: number       // ¢/lb recommended set
  soldBelow: boolean
  soldMin?: number  // lowest sold price in the period (when soldBelow)
}

const SETTING_HISTORY: Record<string, SettingPeriod[]> = {
  // HDPE (Gulfstone) — current epoch shows Tagg/Beacon leakage below 68¢,
  // consistent with HDPE_SOLD points in priceHistory.ts (64, 65, 66, 67¢ in Jun).
  hdpe: [
    { set: '2026-06-19', floor: 68, rec: 78, soldBelow: true, soldMin: 64 },
    { set: '2026-03-15', floor: 65, rec: 75, soldBelow: false },
    { set: '2025-11-15', floor: 63, rec: 73, soldBelow: false },
    { set: '2025-08-15', floor: 61, rec: 71, soldBelow: false },
  ],
  // HDPE (Meridian) — higher cost basis, tighter margins but held in all periods.
  'hdpe-mer': [
    { set: '2026-06-19', floor: 71, rec: 80, soldBelow: false },
    { set: '2026-03-15', floor: 69, rec: 78, soldBelow: false },
    { set: '2025-11-15', floor: 67, rec: 76, soldBelow: false },
    { set: '2025-08-15', floor: 65, rec: 74, soldBelow: false },
  ],
  // PP — current epoch shows Tagg 61¢ and Vanta 63¢ sold below floor of 64¢,
  // consistent with PP_SOLD points in priceHistory.ts.
  pp: [
    { set: '2026-06-06', floor: 64, rec: 72, soldBelow: true, soldMin: 61 },
    { set: '2026-03-01', floor: 62, rec: 70, soldBelow: false },
    { set: '2025-11-15', floor: 60, rec: 68, soldBelow: false },
    { set: '2025-08-15', floor: 58, rec: 66, soldBelow: false },
  ],
}

// ── News Alerts ──────────────────────────────────────────────────────────

interface NewsAlert {
  id: string
  headline: string
  matched: string[]    // keywords that surfaced this alert
  searchedAgo: string  // when the search ran
  mayAffect?: string[] // product names
}

interface TrackedKeyword {
  text: string
  product?: string // optional single-product association
}

const SEEDED_ALERTS: NewsAlert[] = [
  {
    id: 'na1',
    headline: 'Saudi Arabia signals output increase ahead of Q3 OPEC+ quota review, WTI eases',
    matched: ['OPEC+', 'WTI'],
    searchedAgo: '4 hours ago',
    mayAffect: ['HDPE', 'PP'],
  },
  {
    id: 'na2',
    headline: 'Gulf Coast ethylene cracker utilization falls to 81% after unplanned maintenance outages',
    matched: ['ethylene'],
    searchedAgo: '4 hours ago',
    mayAffect: ['HDPE'],
  },
  {
    id: 'na3',
    headline: 'Meridian Petrochem issues 3c/lb feedstock surcharge notice, effective 1 July',
    matched: ['Meridian Petrochem', 'feedstock surcharge'],
    searchedAgo: '4 hours ago',
    mayAffect: ['HDPE', 'PP'],
  },
  {
    id: 'na4',
    headline: 'WTI down 2.3% on softer demand outlook; propylene contract spreads widen',
    matched: ['WTI', 'propylene'],
    searchedAgo: '9 hours ago',
    mayAffect: ['PP'],
  },
]

const DEFAULT_KEYWORDS: TrackedKeyword[] = [
  { text: 'ethylene', product: 'HDPE' },
  { text: 'propylene', product: 'PP' },
  { text: 'WTI' },
  { text: 'OPEC+' },
  { text: 'Meridian Petrochem' },
  { text: 'PE resin', product: 'HDPE' },
  { text: 'feedstock surcharge' },
]

export function PDPane() {
  const { state, setState } = usePricebook()
  const { signals, products } = state
  const [loggerOpen, setLoggerOpen] = useState(false)

  // Needs-review (stale) products float to the top so the flag is seen first.
  const portfolio = products.filter((p) => p.pdPortfolio)

  const handleExport = () =>
    downloadCsv('pricebook-portfolio.csv', portfolioToCsv(portfolio))

  const handleImport = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const rows = parsePortfolioCsv(String(reader.result ?? ''))
      if (rows.length) setState((prev) => importPortfolio(prev, rows))
    }
    reader.readAsText(file)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Context signals cluster — Market and News read together, tighter gap */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <SectionLabel>Market Signals</SectionLabel>
          <SignalStrip wti={signals.wti} henryHub={signals.henryHub} />
        </div>
        <NewsAlerts />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* table-level actions belong at the section header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={sectionHeading}>Product Portfolio</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SecondaryButton onClick={handleExport}>Export CSV</SecondaryButton>
            <ImportMenu onCsv={handleImport} />
            {!loggerOpen && (
              <SecondaryButton onClick={() => setLoggerOpen(true)}>+ Log intel</SecondaryButton>
            )}
          </div>
        </div>

        {loggerOpen && (
          <IntelLogger
            products={portfolio}
            onCancel={() => setLoggerOpen(false)}
            onSubmit={(ids, note, flag) => {
              setState((prev) => logMarketIntel(prev, ids, note, flag))
              setLoggerOpen(false)
            }}
          />
        )}

        <PortfolioTable products={portfolio} />
        <AddProductRow onAdd={(fields) => setState((prev) => addProduct(prev, fields))} />
      </div>

      <div style={{ marginTop: 16 }}>
        <AuditTrail />
      </div>
    </div>
  )
}

// ── The spreadsheet grid ─────────────────────────────────────────────────
function PortfolioTable({ products }: { products: ProductFloor[] }) {
  return (
    <section
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        boxShadow: shadow.card,
        padding: '2px 16px 8px',
        overflowX: 'auto',
      }}
    >
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <Th>Producer</Th>
            <Th>Batch</Th>
            <Th>Product</Th>
            <Th right>Cost basis</Th>
            <Th right>Floor</Th>
            <Th right>Recommended</Th>
            <Th right>Margin</Th>
            <Th>Updated</Th>
            <Th>Status</Th>
            <Th>Notes</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {products.map((p, i) => (
            <ProductRow key={p.id} p={p} last={i === products.length - 1} />
          ))}
        </tbody>
      </table>
    </section>
  )
}

function AddProductRow({ onAdd }: { onAdd: (f: NewProductFields) => void }) {
  const [open, setOpen] = useState(false)
  const [product, setProduct] = useState('')
  const [grade, setGrade] = useState('')
  const [producer, setProducer] = useState('')
  const [batchRef, setBatchRef] = useState('')
  const [batchCost, setBatchCost] = useState('')
  const [floor, setFloor] = useState('')
  const [rec, setRec] = useState('')

  const reset = () => {
    setProduct(''); setGrade(''); setProducer(''); setBatchRef('')
    setBatchCost(''); setFloor(''); setRec(''); setOpen(false)
  }

  const valid =
    product.trim() && producer.trim() && batchRef.trim() &&
    parseFloat(batchCost) > 0 && parseFloat(floor) > 0 && parseFloat(rec) > 0

  const submit = () => {
    if (!valid) return
    onAdd({
      product: product.trim(),
      grade: grade.trim(),
      producer: producer.trim(),
      batchRef: batchRef.trim(),
      batchCost: parseFloat(batchCost),
      floor: parseFloat(floor),
      recommended: parseFloat(rec),
    })
    reset()
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 12,
          fontWeight: 600,
          color: colors.textMuted,
          background: 'transparent',
          border: `1px dashed ${colors.border}`,
          borderRadius: radius.card,
          padding: '9px 16px',
          cursor: 'pointer',
          width: '100%',
          transition: 'color 120ms ease, border-color 120ms ease',
        }}
        onMouseEnter={(e) => {
          ;(e.currentTarget as HTMLButtonElement).style.color = colors.text
          ;(e.currentTarget as HTMLButtonElement).style.borderColor = colors.textMuted
        }}
        onMouseLeave={(e) => {
          ;(e.currentTarget as HTMLButtonElement).style.color = colors.textMuted
          ;(e.currentTarget as HTMLButtonElement).style.borderColor = colors.border
        }}
      >
        <Icon name="plus" size={13} color="currentColor" />
        Add product
      </button>
    )
  }

  const field = (label: string, value: string, onChange: (v: string) => void, opts?: { autoFocus?: boolean; placeholder?: string; numeric?: boolean; width?: number }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <SectionLabel>{label}</SectionLabel>
      <input
        value={value}
        onChange={(e) => onChange(opts?.numeric ? e.target.value.replace(/[^0-9.]/g, '') : e.target.value)}
        placeholder={opts?.placeholder ?? ''}
        autoFocus={opts?.autoFocus}
        style={{
          width: opts?.width ?? 96,
          fontSize: 13,
          fontWeight: 600,
          color: colors.text,
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: radius.field,
          padding: '6px 9px',
          outline: 'none',
        }}
      />
    </div>
  )

  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        padding: '14px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
        {field('Product', product, setProduct, { autoFocus: true, placeholder: 'HDPE', width: 90 })}
        {field('Grade', grade, setGrade, { placeholder: 'blow-molding', width: 120 })}
        {field('Producer', producer, setProducer, { placeholder: 'Gulfstone Polymers', width: 160 })}
        {field('Batch ref', batchRef, setBatchRef, { placeholder: 'GS-HDPE-2241', width: 130 })}
        {field('Cost basis (¢)', batchCost, setBatchCost, { numeric: true, width: 90 })}
        {field('Floor (¢)', floor, setFloor, { numeric: true, width: 80 })}
        {field('Rec (¢)', rec, setRec, { numeric: true, width: 80 })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          disabled={!valid}
          onClick={submit}
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: valid ? colors.text : colors.textMuted,
            background: valid ? colors.accentSolid : colors.appBg,
            border: 'none',
            borderRadius: radius.field,
            padding: '7px 16px',
            cursor: valid ? 'pointer' : 'default',
            transition: 'background 120ms ease',
          }}
        >
          Add to portfolio
        </button>
        <button
          onClick={reset}
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: colors.textMuted,
            background: 'transparent',
            border: 'none',
            padding: '7px 8px',
            cursor: 'pointer',
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return (
    <th
      style={{
        ...groupLabel,
        fontSize: 10,
        textAlign: right ? 'right' : 'left',
        padding: '10px 12px 10px 0',
        borderBottom: `1px solid ${colors.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </th>
  )
}

function ProductRow({ p, last }: { p: ProductFloor; last: boolean }) {
  const { state, setState } = usePricebook()
  const [expanded, setExpanded] = useState(false)
  const [hover, setHover] = useState(false)
  const [focusFloor, setFocusFloor] = useState(false)

  const current = p.status === 'current'

  // For stale rows: stage edits until BOTH floor and rec have been committed,
  // then fire applyFloorUpdate. This prevents a single-field edit from flipping
  // status to current. For current rows: commit directly (no status change risk).
  const [pendingFloor, setPendingFloor] = useState<number | null>(null)
  const [pendingRec, setPendingRec] = useState<number | null>(null)

  const displayFloor = pendingFloor ?? p.floor
  const displayRec = pendingRec ?? p.recommended
  const margin = Math.round(grossMarginPct(displayRec, p.batchCost))
  const updated = p.justUpdated ? 'just now' : relativeFromToday(p.setDate)

  const ageDays = daysAgo(p.setDate)
  const showStaleness = !current && p.setDate <= CORRECTION_START
  const stalenessLine = `WTI ↓${Math.abs(state.signals.wti.deltaPct ?? 0).toFixed(1)}% since floor set · floor ${ageDays} days old`
  const hasNote = !!p.intelNote

  const td: React.CSSProperties = {
    fontSize: 13,
    color: colors.text,
    padding: '11px 12px 11px 0',
    borderBottom: expanded || last ? 'none' : `1px solid ${colors.borderSoft}`,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  }
  const num: React.CSSProperties = {
    ...td,
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums',
  }

  // Discard pending edits if row is collapsed without confirming
  const toggle = () => setExpanded((e) => {
    if (e) { setPendingFloor(null); setPendingRec(null) }
    return !e
  })

  const handleFloorCommit = (v: number) => {
    if (current) {
      setState((prev) => applyFloorUpdate(prev, p.id, v, p.recommended))
    } else {
      const newRec = pendingRec
      if (newRec !== null) {
        // Both fields now committed — apply and clear
        setState((prev) => applyFloorUpdate(prev, p.id, v, newRec))
        setPendingFloor(null)
        setPendingRec(null)
      } else {
        setPendingFloor(v)
      }
    }
  }

  const handleRecCommit = (v: number) => {
    if (current) {
      setState((prev) => applyFloorUpdate(prev, p.id, p.floor, v))
    } else {
      const newFloor = pendingFloor
      if (newFloor !== null) {
        // Both fields now committed — apply and clear
        setState((prev) => applyFloorUpdate(prev, p.id, newFloor, v))
        setPendingFloor(null)
        setPendingRec(null)
      } else {
        setPendingRec(v)
      }
    }
  }

  return (
    <>
      <tr
        onClick={toggle}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          cursor: 'pointer',
          background: hover || expanded ? colors.appBg : 'transparent',
          transition: 'background 100ms ease',
        }}
      >
        {/* Column order: Producer, Batch, Product, Cost basis, Floor, Rec, Margin, Updated, Status, Notes */}
        <td style={td}>{p.producer}</td>
        <td style={{ ...td, color: colors.textMuted, fontSize: 13 }}>{p.batchRef}</td>
        <td style={td}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontWeight: 600, color: colors.text }}>{p.product}</span>
              {hasNote && <NoteIndicator note={p.intelNote!} by={p.intelBy} date={p.intelDate} />}
            </div>
            <span style={{ fontSize: 11.5, color: colors.textMuted }}>{p.grade}</span>
          </div>
        </td>
        <td style={{ ...num, color: colors.textMuted }}>{cents(p.batchCost)}</td>
        <td style={{ ...num }} onClick={(e) => e.stopPropagation()}>
          <InlineNumberCell
            value={displayFloor}
            onCommit={handleFloorCommit}
            requestFocus={focusFloor}
            onFocusConsumed={() => setFocusFloor(false)}
          />
        </td>
        <td style={{ ...num }} onClick={(e) => e.stopPropagation()}>
          <InlineNumberCell
            value={displayRec}
            onCommit={handleRecCommit}
          />
        </td>
        <td style={{ ...num, color: colors.textMuted }}>{margin}%</td>
        <td style={{ ...td, color: colors.textMuted }}>{updated}</td>
        <td style={td}>
          {current ? (
            <span style={{ fontSize: 13, fontWeight: 500, color: colors.textMuted }}>Current</span>
          ) : (
            <ReviewButton onExpand={() => { setExpanded(true); setFocusFloor(true) }} />
          )}
        </td>
        <td style={td}>
          {p.intelNote && (
            <NoteCell note={p.intelNote} by={p.intelBy} date={p.intelDate} />
          )}
        </td>
        <td style={{ ...num, paddingRight: 0 }}>
          <Icon
            name="chevron-down"
            size={14}
            color={colors.textMuted}
            style={{
              display: 'inline-block',
              transform: expanded ? 'rotate(180deg)' : 'none',
              transition: 'transform 150ms ease',
            }}
          />
        </td>
      </tr>

      {expanded && (
        <tr style={{ background: colors.appBg }}>
          <td
            colSpan={11}
            style={{
              borderBottom: last ? 'none' : `1px solid ${colors.border}`,
              padding: '0 0 22px',
            }}
          >
            <ExpandedDetail
              p={p}
              showStaleness={showStaleness}
              stalenessLine={stalenessLine}
              hasNote={hasNote}
            />
          </td>
        </tr>
      )}
    </>
  )
}

function ReviewButton({ onExpand }: { onExpand: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onExpand()
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 14,
        fontWeight: 600,
        color: '#fff',
        background: hover ? '#B8690F' : colors.warning,
        border: 'none',
        borderRadius: radius.field,
        padding: '6px 12px',
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        transition: 'background 120ms ease',
      }}
    >
      Update pricing
    </button>
  )
}

function ExpandedDetail({
  p,
  showStaleness,
  stalenessLine,
  hasNote,
}: {
  p: ProductFloor
  showStaleness: boolean
  stalenessLine: string
  hasNote: boolean
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 10 }}>
      {(showStaleness || hasNote) && (
        <div
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: 9,
            padding: '10px 11px',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
          }}
        >
          {showStaleness && (
            <WhyLine label="Staleness" tone="warning">
              {stalenessLine}
            </WhyLine>
          )}
          {hasNote && (
            <WhyLine label="Logged note" tone="muted">
              {p.intelNote}
              <span style={{ color: colors.textMuted }}>
                {' '}· logged by {p.intelBy ?? 'Maya Chen'}
                {p.intelDate ? ` · ${formatShort(p.intelDate)}` : ''}
              </span>
            </WhyLine>
          )}
        </div>
      )}


      <PriceHistoryRecap productId={p.id} />
    </div>
  )
}

function WhyLine({
  label,
  tone,
  children,
}: {
  label: string
  tone: 'warning' | 'muted'
  children: React.ReactNode
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
      <span
        style={{
          fontSize: 9,
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: tone === 'warning' ? colors.warning : colors.textMuted,
          minWidth: 74,
          paddingTop: 1,
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: 12, color: colors.text, lineHeight: 1.4 }}>{children}</span>
    </div>
  )
}

// ── Compact pricing history recap ────────────────────────────────────────
const RH_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function PriceHistoryRecap({ productId }: { productId: string }) {
  const periods = SETTING_HISTORY[productId]
  const [open, setOpen] = useState(false)
  if (!periods?.length) return null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <SectionLabel>Pricing history</SectionLabel>
        <button
          onClick={() => setOpen((v) => !v)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 12,
            fontWeight: 600,
            color: colors.text,
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.field,
            padding: '4px 10px',
            cursor: 'pointer',
          }}
        >
          {open ? 'Hide' : 'Show'}
          <Icon
            name="chevron-down"
            size={11}
            color={colors.textMuted}
            style={{
              transform: open ? 'rotate(180deg)' : 'none',
              transition: 'transform 150ms ease',
            }}
          />
        </button>
      </div>
      {open && (
        <div
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: 9,
            overflow: 'hidden',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: colors.appBg }}>
                <RecapTh>Set</RecapTh>
                <RecapTh right>Floor</RecapTh>
                <RecapTh right>Rec</RecapTh>
                <RecapTh>Sold outcome</RecapTh>
              </tr>
            </thead>
            <tbody>
              {periods.map((period, i) => (
                <RecapRow key={period.set} period={period} last={i === periods.length - 1} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function RecapTh({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return (
    <th
      style={{
        ...groupLabel,
        fontSize: 9,
        textAlign: right ? 'right' : 'left',
        padding: '7px 10px',
        borderBottom: `1px solid ${colors.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </th>
  )
}

function RecapRow({ period, last }: { period: SettingPeriod; last: boolean }) {
  const [y, m] = period.set.split('-')
  const dateLabel = `${RH_MONTHS[parseInt(m, 10) - 1]} '${y.slice(2)}`
  const td: React.CSSProperties = {
    fontSize: 12,
    color: colors.text,
    padding: '7px 10px',
    borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  }
  const num: React.CSSProperties = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }
  return (
    <tr>
      <td style={{ ...td, color: colors.textMuted, fontSize: 11.5 }}>{dateLabel}</td>
      <td style={{ ...num, fontWeight: 600 }}>{cents(period.floor)}</td>
      <td style={{ ...num, fontWeight: 600 }}>{cents(period.rec)}</td>
      <td style={td}>
        {period.soldBelow ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11.5,
              fontWeight: 500,
              color: colors.text,
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: 999,
                background: 'rgba(232,144,42,0.30)',
                flexShrink: 0,
              }}
            />
            Leakage · low {period.soldMin}¢
          </span>
        ) : (
          <span style={{ fontSize: 11.5, fontWeight: 500, color: colors.textMuted }}>Held</span>
        )}
      </td>
    </tr>
  )
}

// ── News Alerts components ───────────────────────────────────────────────

function NewsAlerts() {
  const [editorOpen, setEditorOpen] = useState(false)
  const [keywords, setKeywords] = useState<TrackedKeyword[]>(DEFAULT_KEYWORDS)

  return (
    <div
      style={{
        background: colors.appBgDeep,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <SectionLabel>News Alerts</SectionLabel>
        <SecondaryButton onClick={() => setEditorOpen((v) => !v)}>
          Edit keywords
        </SecondaryButton>
      </div>

      {editorOpen && (
        <KeywordEditor
          keywords={keywords}
          onChange={setKeywords}
          onClose={() => setEditorOpen(false)}
        />
      )}

      {/* Inner alert list sits on white inside the warm outer container */}
      <section
        style={{
          background: colors.surface,
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        {SEEDED_ALERTS.length === 0 ? (
          <div
            style={{
              padding: '14px',
              textAlign: 'center',
              fontSize: 12,
              color: colors.textMuted,
            }}
          >
            No matches found in today&apos;s search
          </div>
        ) : (
          SEEDED_ALERTS.map((alert, i) => (
            <AlertRow key={alert.id} alert={alert} last={i === SEEDED_ALERTS.length - 1} />
          ))
        )}
      </section>
    </div>
  )
}

function AlertRow({ alert, last }: { alert: NewsAlert; last: boolean }) {
  const metaParts = [
    `matched: ${alert.matched.join(', ')}`,
    alert.mayAffect?.length ? `may affect: ${alert.mayAffect.join(', ')}` : null,
    alert.searchedAgo,
  ].filter(Boolean).join(' · ')

  return (
    <div
      style={{
        padding: '9px 14px',
        borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
      }}
    >
      <span style={{ fontSize: 12.5, fontWeight: 500, color: colors.text, lineHeight: 1.4 }}>
        {alert.headline}
      </span>
      <span style={{ fontSize: 10.5, color: colors.textMuted, lineHeight: 1.3 }}>
        {metaParts}
      </span>
    </div>
  )
}

function KeywordEditor({
  keywords,
  onChange,
  onClose,
}: {
  keywords: TrackedKeyword[]
  onChange: (kws: TrackedKeyword[]) => void
  onClose: () => void
}) {
  const [input, setInput] = useState('')

  const add = () => {
    const text = input.trim()
    if (!text || keywords.some((k) => k.text.toLowerCase() === text.toLowerCase())) return
    onChange([...keywords, { text }])
    setInput('')
  }

  const remove = (text: string) => onChange(keywords.filter((k) => k.text !== text))

  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        boxShadow: shadow.card,
        padding: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 11,
      }}
    >
      <SectionLabel>Tracked keywords</SectionLabel>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {keywords.map((kw) => (
          <KwChip key={kw.text} kw={kw} onRemove={() => remove(kw.text)} />
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
            if (e.key === 'Escape') onClose()
          }}
          placeholder="Add keyword and press Enter"
          style={{
            flex: 1,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.field,
            background: colors.appBg,
            padding: '9px 11px',
            fontSize: 13,
            color: colors.text,
            outline: 'none',
          }}
        />
        <SecondaryButton onClick={add}>Add</SecondaryButton>
        <button
          onClick={onClose}
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: colors.textMuted,
            padding: '8px 6px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          Done
        </button>
      </div>
      <span style={{ fontSize: 11.5, color: colors.textMuted }}>
        Keywords are matched on each scheduled search. Results appear here within 24 hours.
      </span>
    </div>
  )
}

function KwChip({ kw, onRemove }: { kw: TrackedKeyword; onRemove: () => void }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: colors.appBgDeep,
        border: `1px solid ${colors.border}`,
        borderRadius: 999,
        padding: '5px 8px 5px 11px',
        fontSize: 12,
        fontWeight: 600,
        color: colors.text,
      }}
    >
      {kw.text}
      {kw.product && (
        <span style={{ fontSize: 10, fontWeight: 500, color: colors.textMuted }}>
          · {kw.product}
        </span>
      )}
      <button
        onClick={onRemove}
        style={{
          background: 'transparent',
          border: 'none',
          color: colors.textMuted,
          fontSize: 14,
          lineHeight: 1,
          padding: '0 2px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        ×
      </button>
    </span>
  )
}

// CSV import — direct file upload (no v2 multimodal options).
function ImportMenu({ onCsv }: { onCsv: (file: File) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <SecondaryButton onClick={() => fileRef.current?.click()}>Import CSV</SecondaryButton>
      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onCsv(f)
          e.target.value = ''
        }}
      />
    </>
  )
}

// Portfolio-level intel logger — the single way to log a trigger signal.
function IntelLogger({
  products,
  onSubmit,
  onCancel,
}: {
  products: ProductFloor[]
  onSubmit: (productIds: string[], note: string, flag: boolean) => void
  onCancel: () => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  const [note, setNote] = useState('')
  const trimmed = note.trim()
  const valid = trimmed.length > 0 && selected.length > 0

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        boxShadow: shadow.card,
        padding: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 11,
      }}
    >
      <SectionLabel>Log market intel</SectionLabel>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {products.map((p) => {
          const on = selected.includes(p.id)
          return (
            <button
              key={p.id}
              onClick={() => toggle(p.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 600,
                color: on ? colors.text : colors.textMuted,
                background: on ? 'rgba(245,160,74,0.12)' : colors.appBg,
                border: `1px solid ${on ? 'rgba(245,160,74,0.5)' : colors.border}`,
                borderRadius: 999,
                padding: '6px 11px',
              }}
            >
              <span
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: 4,
                  border: `1.5px solid ${on ? colors.accentSolid : colors.border}`,
                  background: on ? colors.accentSolid : 'transparent',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: 10,
                  lineHeight: 1,
                }}
              >
                {on ? '✓' : ''}
              </span>
              {p.product}
              <span style={{ fontWeight: 400, color: colors.textMuted }}>· {p.producer}</span>
            </button>
          )
        })}
      </div>

      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="e.g. Gulfstone flagged ethylene supply tightness, call w/ rep"
        autoFocus
        onKeyDown={(e) => {
          if (e.key === 'Escape') onCancel()
        }}
        style={{
          width: '100%',
          border: `1px solid ${colors.border}`,
          borderRadius: radius.field,
          background: colors.appBg,
          padding: '10px 12px',
          fontSize: 13,
          color: colors.text,
          outline: 'none',
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <PrimaryButton disabled={!valid} onClick={() => valid && onSubmit(selected, trimmed, true)}>
          Log &amp; flag for review
        </PrimaryButton>
        <SecondaryButton onClick={() => valid && onSubmit(selected, trimmed, false)} disabled={!valid}>
          Log as note
        </SecondaryButton>
        <button
          onClick={onCancel}
          style={{ fontSize: 13, fontWeight: 500, color: colors.textMuted, padding: '8px 6px' }}
        >
          Cancel
        </button>
      </div>
      <span style={{ fontSize: 11.5, color: colors.textMuted }}>
        Flag only if this means the price should change. Otherwise log it as context.
      </span>
    </div>
  )
}

// Inline-editable number cell — click value to edit, Enter/blur commits.
// Uses applyFloorUpdate so every save propagates to the AM side identically
// to changes made through the "Update pricing" / EditForm path.
function InlineNumberCell({
  value,
  onCommit,
  requestFocus,
  onFocusConsumed,
}: {
  value: number
  onCommit: (v: number) => void
  requestFocus?: boolean
  onFocusConsumed?: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')

  useEffect(() => {
    if (requestFocus && !editing) {
      setText(String(value))
      setEditing(true)
      onFocusConsumed?.()
    }
  }, [requestFocus]) // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (raw: string) => {
    const n = parseFloat(raw)
    if (!isNaN(n) && n > 0) onCommit(n)
    setEditing(false)
  }

  if (editing) {
    return (
      <input
        value={text}
        onChange={(e) => setText(e.target.value.replace(/[^0-9.]/g, ''))}
        onBlur={() => commit(text)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit(text)
          if (e.key === 'Escape') setEditing(false)
          e.stopPropagation()
        }}
        onClick={(e) => e.stopPropagation()}
        autoFocus
        style={{
          width: 65,
          fontSize: 17,
          fontWeight: 700,
          color: colors.text,
          background: colors.surface,
          border: `1.5px solid ${colors.border}`,
          borderRadius: radius.field,
          padding: '2px 5px',
          textAlign: 'right',
          fontVariantNumeric: 'tabular-nums',
          outline: 'none',
        }}
      />
    )
  }

  return (
    <span
      onClick={(e) => { e.stopPropagation(); setText(String(value)); setEditing(true) }}
      title="Click to edit"
      style={{
        fontWeight: 700,
        cursor: 'text',
        borderBottom: `1px dashed ${colors.border}`,
        paddingBottom: 1,
        display: 'inline-block',
      }}
    >
      {cents(value)}
    </span>
  )
}

// Notes column cell — shows a truncated preview; click toggles a portal popover
// with the full note text. Empty cell for rows with no note.
function NoteCell({ note, by, date }: { note: string; by?: string; date?: string }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const preview = note.length > 40 ? note.slice(0, 40) + '…' : note

  return (
    <>
      <span
        onClick={(e) => {
          e.stopPropagation()
          if (!open) {
            const r = e.currentTarget.getBoundingClientRect()
            setPos({ x: r.left, y: r.top })
          }
          setOpen((v) => !v)
        }}
        style={{
          fontSize: 14,
          color: colors.textMuted,
          cursor: 'pointer',
          textDecoration: 'underline',
          textDecorationStyle: 'dotted',
          textUnderlineOffset: 3,
        }}
      >
        {preview}
      </span>
      {open && pos && createPortal(
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: pos.x,
            top: pos.y,
            transform: 'translateY(calc(-100% - 8px))',
            zIndex: 9999,
            maxWidth: 300,
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.card,
            boxShadow: shadow.raised,
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <span style={{ fontSize: 12.5, color: colors.text, lineHeight: 1.5 }}>{note}</span>
            <button
              onClick={(e) => { e.stopPropagation(); setOpen(false) }}
              style={{ fontSize: 16, color: colors.textMuted, background: 'transparent', border: 'none', padding: 0, lineHeight: 1, cursor: 'pointer', flexShrink: 0 }}
            >
              ×
            </button>
          </div>
          {(by || date) && (
            <span style={{ fontSize: 11, color: colors.textMuted }}>
              Logged by {by ?? 'Maya Chen'}{date ? ` · ${formatShort(date)}` : ''}
            </span>
          )}
        </div>,
        document.body
      )}
    </>
  )
}

function NoteIndicator({ note, by, date }: { note: string; by?: string; date?: string }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  return (
    <span
      onMouseEnter={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setPos({ x: r.left + r.width / 2, y: r.top })
      }}
      onMouseLeave={() => setPos(null)}
      style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
    >
      <Icon name="source" size={11} color={colors.textMuted} style={{ opacity: 0.55 }} />
      {pos && createPortal(
        <div
          style={{
            position: 'fixed',
            left: pos.x,
            top: pos.y,
            transform: 'translate(-50%, calc(-100% - 8px))',
            zIndex: 9999,
            maxWidth: 248,
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.card,
            boxShadow: shadow.raised,
            padding: '10px 12px',
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
          }}
        >
          <span style={{ fontSize: 12, color: colors.text, lineHeight: 1.5 }}>{note}</span>
          {(by || date) && (
            <span style={{ fontSize: 11, color: colors.textMuted }}>
              Logged by {by ?? 'Maya Chen'}{date ? ` · ${formatShort(date)}` : ''}
            </span>
          )}
        </div>,
        document.body
      )}
    </span>
  )
}

function SecondaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 12.5,
        fontWeight: 600,
        color: disabled ? '#B8B4AC' : colors.text,
        background: !disabled && hover ? colors.appBg : colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.field,
        padding: '8px 13px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 120ms ease',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  )
}

function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 13,
        fontWeight: 600,
        color: '#fff',
        background: disabled ? '#B8B4AC' : hover ? '#000' : colors.buttonPrimary,
        borderRadius: radius.field,
        padding: '9px 16px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 120ms ease',
      }}
    >
      {children}
    </button>
  )
}
