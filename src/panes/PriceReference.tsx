import { useState, useEffect } from 'react'
import { colors, radius, shadow, groupLabel } from '../theme'
import { usePricebook, type ProductFloor } from '../state/store'
import { relativeFromToday } from '../data/today'
import { cents } from '../data/format'
import { Icon } from '../components/Icon'
import { SectionLabel } from '../components/primitives'
import { PRICE_HISTORY } from '../data/priceHistory'
import { PriceHistoryChart } from '../components/PriceHistoryChart'
import { buildHistoryCsv, downloadCsv } from '../data/csv'

// ── Per-product export helpers (context menu + in-chart button) ──────────

function exportProductHistory(p: ProductFloor) {
  const h = PRICE_HISTORY[p.id]
  if (!h) return
  const csv = buildHistoryCsv(p.product, p.batchRef, h.recommended, h.floor, h.sold)
  downloadCsv(`${p.product}_${p.batchRef}_price-history.csv`, csv)
}

function copyProductRow(p: ProductFloor) {
  const h = PRICE_HISTORY[p.id]
  const latestSold = h?.sold.slice(-1)[0]
  const delta = h?.delta90
  const sep = '\t'
  const header = ['Product', 'Producer', 'Floor (c/lb)', 'Recommended (c/lb)', 'Latest Sold (c/lb)', '90D Delta (c)'].join(sep)
  const values = [
    p.product,
    p.producer,
    p.floor,
    p.recommended,
    latestSold?.v ?? '',
    delta != null ? (delta.cents >= 0 ? `+${delta.cents}` : String(delta.cents)) : '',
  ].join(sep)
  navigator.clipboard.writeText([header, values].join('\n')).catch(() => {})
}

// AM landing surface — a market/price reference grid the AM lands on before
// building a quote. Spreadsheet-familiar (filter, scan, look up), reading from
// the same shared pricing state the PD authors into. Trend turns rows of
// numbers into "where is this heading."
export function PriceReference() {
  const { state } = usePricebook()
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const products = state.products.filter(
    (p) =>
      !q ||
      `${p.product} ${p.grade} ${p.producer} ${p.batchRef}`.toLowerCase().includes(q),
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <SearchInput value={query} onChange={setQuery} />
      </div>

      <PriceTable products={products} />

      <span style={{ fontSize: 11, color: colors.textMuted, opacity: 0.85, marginTop: 2 }}>
        Floors &amp; recommendations are PD-set; trend is feedstock-driven (WTI · FRED, daily).
      </span>
    </div>
  )
}

function SearchInput({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        height: 34,
        width: 280,
        padding: '0 11px',
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.field,
      }}
    >
      <Icon name="search" size={15} color={colors.textMuted} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Filter product, grade, or producer…"
        style={{
          flex: 1,
          border: 'none',
          outline: 'none',
          background: 'transparent',
          fontSize: 13,
          color: colors.text,
        }}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          style={{ background: 'transparent', color: colors.textMuted, fontSize: 14, lineHeight: 1, padding: 0 }}
        >
          ×
        </button>
      )}
    </div>
  )
}

type CtxMenu = { x: number; y: number; product: ProductFloor } | null

function PriceTable({ products }: { products: ProductFloor[] }) {
  const [ctxMenu, setCtxMenu] = useState<CtxMenu>(null)

  const openCtx = (x: number, y: number, product: ProductFloor) =>
    setCtxMenu({ x, y, product })
  const closeCtx = () => setCtxMenu(null)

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
            <Th>Grade</Th>
            <Th>Producer</Th>
            <Th>Batch</Th>
            <Th right>Floor</Th>
            <Th right>Recommended</Th>
            <Th right>90d Δ</Th>
            <Th>Updated</Th>
            <Th>Set by</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {products.length === 0 ? (
            <tr>
              <td colSpan={10} style={{ padding: '18px 0', textAlign: 'center', fontSize: 13, color: colors.textMuted }}>
                No products match the filter. Clear it to see all.
              </td>
            </tr>
          ) : (
            products.map((p, i) => (
              <PriceRow
                key={p.id}
                p={p}
                last={i === products.length - 1}
                onCtxMenu={openCtx}
              />
            ))
          )}
        </tbody>
      </table>

      {ctxMenu && (
        <RowContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          onClose={closeCtx}
          onExport={() => { exportProductHistory(ctxMenu.product); closeCtx() }}
          onCopy={() => { copyProductRow(ctxMenu.product); closeCtx() }}
        />
      )}
    </section>
  )
}

function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return (
    <th
      style={{
        ...groupLabel,
        fontSize: 10,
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

function PriceRow({
  p,
  last,
  onCtxMenu,
}: {
  p: ProductFloor
  last: boolean
  onCtxMenu: (x: number, y: number, product: ProductFloor) => void
}) {
  const { state } = usePricebook()
  const [expanded, setExpanded] = useState(false)
  const [hover, setHover] = useState(false)
  const updated = p.justUpdated ? 'just now' : relativeFromToday(p.setDate)

  // Live PD→AM propagation marker. Fires when a PD floor update for THIS product
  // lands (pulse + justUpdated) — including on mount, so toggling to this screen
  // after a PD change reveals the change, flashes it, then settles. Persists a
  // few seconds so the switch-over still shows it clearly.
  const [flashing, setFlashing] = useState(false)
  const [marker, setMarker] = useState<'shown' | 'fading' | null>(null)
  useEffect(() => {
    if (
      state.pulse > 0 &&
      state.pulseProductId === p.id &&
      state.pulseTone === 'current' &&
      p.justUpdated
    ) {
      setFlashing(true)
      setMarker('shown')
      const t1 = setTimeout(() => setFlashing(false), 1200)
      const t2 = setTimeout(() => setMarker('fading'), 4200)
      const t3 = setTimeout(() => setMarker(null), 5000)
      return () => {
        clearTimeout(t1)
        clearTimeout(t2)
        clearTimeout(t3)
      }
    }
  }, [state.pulse]) // eslint-disable-line react-hooks/exhaustive-deps

  const td: React.CSSProperties = {
    fontSize: 13,
    color: colors.text,
    padding: '12px 12px 12px 0',
    borderBottom: expanded || last ? 'none' : `1px solid ${colors.borderSoft}`,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  }
  const num: React.CSSProperties = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }

  return (
    <>
      <tr
        onClick={() => setExpanded((e) => !e)}
        onContextMenu={(e) => { e.preventDefault(); onCtxMenu(e.clientX, e.clientY, p) }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          cursor: 'pointer',
          background: hover || expanded ? colors.appBg : 'transparent',
          transition: 'background 100ms ease',
          animation: flashing ? 'landingPulse 1200ms ease' : undefined,
        }}
      >
        <td style={{ ...td, fontWeight: 600 }}>{p.product}</td>
        <td style={{ ...td, color: colors.textMuted }}>{p.grade}</td>
        <td style={td}>{p.producer}</td>
        <td style={{ ...td, color: colors.textMuted, fontSize: 11.5 }}>{p.batchRef}</td>
        <td style={{ ...num, color: colors.textMuted }}>{cents(p.floor)}</td>
        <td style={{ ...num, fontWeight: 700 }}>{cents(p.recommended)}</td>
        <td style={{ ...num }}>
          <Delta90 id={p.id} />
        </td>
        <td style={{ ...td, fontSize: 11.5 }}>
          {marker ? (
            <UpdatedMarker setBy={p.setBy} fading={marker === 'fading'} />
          ) : (
            <span style={{ color: colors.textMuted }}>{updated}</span>
          )}
        </td>
        <td style={{ ...td, color: colors.textMuted }}>{p.setBy}</td>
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
            style={{ borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`, padding: '4px 0 16px' }}
          >
            <PriceDetail p={p} />
          </td>
        </tr>
      )}
    </>
  )
}

// Calm, post-hoc "updated just now" marker — soft green, with the PD's name;
// noticeable then fades. Matches the existing update-marker styling.
function UpdatedMarker({ setBy, fading }: { setBy: string; fading: boolean }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: 'rgba(46,158,91,0.10)',
        color: colors.success,
        border: '1px solid rgba(46,158,91,0.22)',
        borderRadius: 999,
        padding: '2px 8px',
        fontSize: 10.5,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        opacity: fading ? 0 : 1,
        transition: 'opacity 800ms ease',
      }}
    >
      <Icon name="refresh" size={11} color={colors.success} strokeWidth={1.8} />
      {setBy} · just now
    </span>
  )
}

// Longer-window (~90-day) price movement — quiet glance cue, distinct from the
// short-term "Recent" feedstock sparkline.
function Delta90({ id }: { id: string }) {
  const h = PRICE_HISTORY[id]
  if (!h) return <span style={{ color: colors.textMuted }}>-</span>
  const down = h.delta90.cents < 0
  const color = down ? colors.alert : h.delta90.cents > 0 ? colors.success : colors.textMuted
  return (
    <span style={{ fontSize: 11.5, fontWeight: 600, color, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
      {down ? '▼' : h.delta90.cents > 0 ? '▲' : '·'} {Math.abs(h.delta90.cents)}¢
    </span>
  )
}

// Depth on demand — full historical price chart (recommended vs sold) +
// provenance, consistent with the PD portfolio's row-expand pattern.
function PriceDetail({ p }: { p: ProductFloor }) {
  const history = PRICE_HISTORY[p.id]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 4 }}>
      {history && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SectionLabel>Price history · recommended vs sold</SectionLabel>
          <PriceHistoryChart history={history} productName={p.product} batchRef={p.batchRef} />
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <SectionLabel>Source</SectionLabel>
        <SourceLine icon="signal" label="Trend">
          feedstock-driven · {p.feedstock} (FRED, daily)
        </SourceLine>
      </div>
    </div>
  )
}

function SourceLine({
  icon,
  label,
  children,
}: {
  icon: 'source' | 'signal'
  label: string
  children: React.ReactNode
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
      <Icon name={icon} size={13} color={colors.textMuted} style={{ marginTop: 1 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <span style={{ ...groupLabel, fontSize: 9 }}>{label}</span>
        <span style={{ fontSize: 13, color: colors.text }}>{children}</span>
      </div>
    </div>
  )
}

// ── Right-click context menu ─────────────────────────────────────────────

function RowContextMenu({
  x,
  y,
  onClose,
  onExport,
  onCopy,
}: {
  x: number
  y: number
  onClose: () => void
  onExport: () => void
  onCopy: () => void
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  // Keep the menu inside the viewport horizontally.
  const MENU_W = 168
  const safeX = Math.min(x, window.innerWidth - MENU_W - 12)

  return (
    <>
      {/* Transparent backdrop closes the menu on outside click */}
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
        onClick={onClose}
        onContextMenu={(e) => { e.preventDefault(); onClose() }}
      />
      <div
        style={{
          position: 'fixed',
          left: safeX,
          top: y,
          zIndex: 9999,
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: radius.card,
          boxShadow: shadow.raised,
          padding: 4,
          minWidth: MENU_W,
        }}
      >
        <CtxMenuItem label="Export CSV" onClick={onExport} />
        <CtxMenuItem label="Copy" onClick={onCopy} />
      </div>
    </>
  )
}

function CtxMenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        padding: '8px 12px',
        borderRadius: 8,
        background: hover ? colors.appBg : 'transparent',
        fontSize: 13,
        fontWeight: 500,
        color: colors.text,
        border: 'none',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        transition: 'background 100ms ease',
      }}
    >
      {label}
    </button>
  )
}

