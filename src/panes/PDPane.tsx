import { useState, useRef } from 'react'
import { colors, radius, shadow, groupLabel } from '../theme'
import {
  usePricebook,
  applyFloorUpdate,
  logMarketIntel,
  confirmCurrent,
  importPortfolio,
  type ProductFloor,
} from '../state/store'
import { relativeFromToday, daysAgo, formatShort } from '../data/today'
import { cents, grossMarginPct } from '../data/format'
import { portfolioToCsv, downloadCsv, parsePortfolioCsv } from '../data/csv'
import { SignalStrip } from '../components/SignalStrip'
import { AuditTrail } from '../components/AuditTrail'
import { Icon } from '../components/Icon'
import { SectionLabel } from '../components/primitives'

const CORRECTION_START = '2026-06-08'

export function PDPane() {
  const { state, setState } = usePricebook()
  const { signals, products } = state
  const [loggerOpen, setLoggerOpen] = useState(false)

  // Needs-review (stale) products float to the top so the flag is seen first.
  const portfolio = products
    .filter((p) => p.pdPortfolio)
    .sort((a, b) => Number(b.status === 'stale') - Number(a.status === 'stale'))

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
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionLabel>Market Signals</SectionLabel>
        <SignalStrip wti={signals.wti} henryHub={signals.henryHub} />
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
          <SectionLabel>Product Portfolio</SectionLabel>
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
      </div>

      <AuditTrail />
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
        padding: '2px 16px 4px',
        overflowX: 'auto',
      }}
    >
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <Th>Product</Th>
            <Th>Producer</Th>
            <Th>Batch</Th>
            <Th right>Cost basis</Th>
            <Th right>Floor</Th>
            <Th right>Recommended</Th>
            <Th right>Margin</Th>
            <Th>Status</Th>
            <Th>Updated</Th>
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

function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return (
    <th
      style={{
        ...groupLabel,
        fontSize: 9,
        textAlign: right ? 'right' : 'left',
        padding: '11px 12px 11px 0',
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
  const [editing, setEditing] = useState(false)
  const [hover, setHover] = useState(false)

  const current = p.status === 'current'
  const margin = Math.round(grossMarginPct(p.recommended, p.batchCost))
  const updated = p.justUpdated ? 'just now' : relativeFromToday(p.setDate)

  const ageDays = daysAgo(p.setDate)
  const showStaleness = !current && p.setDate <= CORRECTION_START
  const stalenessLine = `WTI ↓${Math.abs(state.signals.wti.deltaPct ?? 0).toFixed(1)}% since floor set · floor ${ageDays} days old`
  const hasNote = !!p.intelNote

  const td: React.CSSProperties = {
    fontSize: 12,
    color: colors.text,
    padding: '12px 12px 12px 0',
    borderBottom: expanded || last ? 'none' : `1px solid ${colors.borderSoft}`,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  }
  const num: React.CSSProperties = {
    ...td,
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums',
  }

  const toggle = () =>
    setExpanded((e) => {
      if (e) setEditing(false)
      return !e
    })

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
        <td style={td}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <span style={{ fontWeight: 600, color: colors.text }}>{p.product}</span>
            <span style={{ fontSize: 10.5, color: colors.textMuted }}>{p.grade}</span>
          </div>
        </td>
        <td style={td}>{p.producer}</td>
        <td style={{ ...td, color: colors.textMuted, fontSize: 11.5 }}>{p.batchRef}</td>
        <td style={{ ...num, color: colors.textMuted }}>{cents(p.batchCost)}</td>
        <td style={{ ...num, fontWeight: 700 }}>{cents(p.floor)}</td>
        <td style={{ ...num, fontWeight: 700 }}>{cents(p.recommended)}</td>
        <td style={{ ...num, color: colors.textMuted }}>{margin}%</td>
        <td style={td}>
          <StatusDot current={current} />
        </td>
        <td style={{ ...td, color: colors.textMuted, fontSize: 11.5 }}>{updated}</td>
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
            colSpan={10}
            style={{
              borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`,
              padding: '0 0 14px',
            }}
          >
            {editing ? (
              <EditForm
                p={p}
                onCancel={() => setEditing(false)}
                onConfirm={(floor, recommended) => {
                  setState((prev) => applyFloorUpdate(prev, p.id, floor, recommended))
                  setEditing(false)
                }}
              />
            ) : (
              <ExpandedDetail
                p={p}
                current={current}
                showStaleness={showStaleness}
                stalenessLine={stalenessLine}
                hasNote={hasNote}
                onEdit={() => setEditing(true)}
                onConfirm={() => setState((prev) => confirmCurrent(prev, p.id))}
              />
            )}
          </td>
        </tr>
      )}
    </>
  )
}

function StatusDot({ current }: { current: boolean }) {
  if (current) {
    return (
      <span
        style={{ display: 'inline-block', width: 6, height: 6, borderRadius: 999, background: colors.border }}
      />
    )
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={{ width: 7, height: 7, borderRadius: 999, background: colors.warning }} />
      <span style={{ fontSize: 11, fontWeight: 600, color: colors.warning }}>Review</span>
    </span>
  )
}

function ExpandedDetail({
  p,
  current,
  showStaleness,
  stalenessLine,
  hasNote,
  onEdit,
  onConfirm,
}: {
  p: ProductFloor
  current: boolean
  showStaleness: boolean
  stalenessLine: string
  hasNote: boolean
  onEdit: () => void
  onConfirm: () => void
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 2 }}>
      {showStaleness || hasNote ? (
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
                {' '}— logged by {p.intelBy ?? 'Maya Chen'}
                {p.intelDate ? ` · ${formatShort(p.intelDate)}` : ''}
              </span>
            </WhyLine>
          )}
        </div>
      ) : (
        <span style={{ fontSize: 12, color: colors.textMuted }}>
          No review flagged — floor is current.
        </span>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <SecondaryButton onClick={onEdit}>Update pricing</SecondaryButton>
        {!current && <SecondaryButton onClick={onConfirm}>Confirm current</SecondaryButton>}
      </div>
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
        placeholder="e.g. Gulfstone flagged ethylene supply tightness — call w/ rep"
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

function EditForm({
  p,
  onConfirm,
  onCancel,
}: {
  p: ProductFloor
  onConfirm: (floor: number, recommended: number) => void
  onCancel: () => void
}) {
  const [floor, setFloor] = useState(String(p.floor))
  const [rec, setRec] = useState(String(p.recommended))

  const floorNum = parseFloat(floor)
  const valid = !Number.isNaN(floorNum) && !Number.isNaN(parseFloat(rec))
  const marginAtFloor =
    !Number.isNaN(floorNum) && floorNum > 0
      ? ((floorNum - p.batchCost) / floorNum) * 100
      : null

  return (
    <div
      style={{
        paddingTop: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
        <NumField label="Floor" value={floor} onChange={setFloor} />
        <NumField label="Recommended" value={rec} onChange={setRec} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingBottom: 2 }}>
          <SectionLabel>Batch cost</SectionLabel>
          <span style={{ fontSize: 14, fontWeight: 600, color: colors.textMuted }}>
            {cents(p.batchCost)}
            {marginAtFloor != null && (
              <span style={{ fontWeight: 500, marginLeft: 8, color: colors.textMuted }}>
                · ~{marginAtFloor.toFixed(0)}% margin at floor
              </span>
            )}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <PrimaryButton
          disabled={!valid}
          onClick={() => valid && onConfirm(floorNum, parseFloat(rec))}
        >
          Set floor
        </PrimaryButton>
        <button
          onClick={onCancel}
          style={{ fontSize: 13, fontWeight: 500, color: colors.textMuted, padding: '8px 6px' }}
        >
          Cancel
        </button>
        <span style={{ fontSize: 11.5, color: colors.textMuted, marginLeft: 'auto' }}>
          Manual entry — PriceBook stores &amp; distributes; it doesn&apos;t set the price
        </span>
      </div>
    </div>
  )
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <SectionLabel>{label}</SectionLabel>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          border: `1px solid ${colors.border}`,
          borderRadius: radius.field,
          background: colors.surface,
          padding: '0 10px',
          height: 40,
          width: 96,
        }}
      >
        <input
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ''))}
          inputMode="decimal"
          autoFocus={label === 'Floor'}
          style={{
            width: '100%',
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontSize: 20,
            fontWeight: 700,
            color: colors.text,
            letterSpacing: '-0.01em',
          }}
        />
        <span style={{ fontSize: 16, fontWeight: 600, color: colors.textMuted }}>¢</span>
      </div>
    </div>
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
