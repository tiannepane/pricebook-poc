import { useState } from 'react'
import { createPortal } from 'react-dom'
import { colors, radius, shadow, groupLabel } from '../theme'
import { usePricebook, setQuoteCustomer } from '../state/store'
import { CUSTOMERS, type Customer } from '../data/customers'
import { cents, lb } from '../data/format'
import { Icon } from '../components/Icon'
import { SectionLabel } from '../components/primitives'
import { TierInfo } from '../components/TierInfo'

// AM customer reference — relationship, history, and compliance standing, so
// the AM understands a customer before pricing. Tier & orders from Pipeline;
// compliance from TradePass. Spreadsheet-familiar; drill in for the detail.
export function CustomerReference({ onCreateQuote }: { onCreateQuote: () => void }) {
  const { setState } = usePricebook()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = CUSTOMERS.find((c) => c.id === selectedId)
  if (selected) {
    return (
      <CustomerDetail
        customer={selected}
        onBack={() => setSelectedId(null)}
        onCreateQuote={() => {
          setState((prev) =>
            setQuoteCustomer(prev, { id: selected.id, name: selected.name, tier: selected.tier }),
          )
          onCreateQuote()
        }}
      />
    )
  }

  const q = query.trim().toLowerCase()
  const customers = CUSTOMERS.filter((c) => !q || c.name.toLowerCase().includes(q))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <SearchInput value={query} onChange={setQuery} placeholder="Filter customers…" />
      </div>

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
              <Th>Customer</Th>
              <Th><TierInfo showIcon>Tier</TierInfo></Th>
              <Th right>Orders</Th>
              <Th>Tenure</Th>
              <Th>Last Order</Th>
              <Th>Status</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {customers.map((c, i) => (
              <CustomerRow
                key={c.id}
                c={c}
                last={i === customers.length - 1}
                onSelect={() => setSelectedId(c.id)}
                onBuildQuote={() => {
                  setState((prev) =>
                    setQuoteCustomer(prev, { id: c.id, name: c.name, tier: c.tier }),
                  )
                  onCreateQuote()
                }}
              />
            ))}
          </tbody>
        </table>
      </section>

      <span style={{ fontSize: 11, color: colors.textMuted, opacity: 0.85, marginTop: 2 }}>
        Tier and order history from Pipeline. Credit and compliance detail in each customer view.
      </span>
    </div>
  )
}

function CustomerRow({
  c,
  last,
  onSelect,
  onBuildQuote,
}: {
  c: Customer
  last: boolean
  onSelect: () => void
  onBuildQuote: () => void
}) {
  const [hover, setHover] = useState(false)
  const td: React.CSSProperties = {
    fontSize: 13,
    color: colors.text,
    padding: '13px 12px 13px 0',
    borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  }
  return (
    <tr
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        cursor: 'pointer',
        background: hover ? colors.appBg : 'transparent',
        transition: 'background 100ms ease',
      }}
    >
      <td style={{ ...td, fontWeight: 600 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span>{c.name}</span>
          {!c.compliance.ok && (
            <span style={{ fontSize: 11, fontWeight: 600, color: colors.warning }}>
              {c.compliance.label}
            </span>
          )}
        </div>
      </td>
      <td style={td}>
        <TierInfo><TierTag tier={c.tier} /></TierInfo>
      </td>
      <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: colors.textMuted }}>
        {c.orders}
      </td>
      <td style={{ ...td, color: colors.textMuted }}>{c.tenure}</td>
      <td style={{ ...td, color: colors.textMuted }}>{c.lastOrder}</td>
      <td style={td}>
        <StatusAction c={c} onBuildQuote={onBuildQuote} />
      </td>
      <td style={{ ...td, textAlign: 'right', paddingRight: 0 }}>
        <Icon name="chevron-down" size={14} color={colors.textMuted} style={{ display: 'inline-block', transform: 'rotate(-90deg)' }} />
      </td>
    </tr>
  )
}

// Status column: Northwind only gets an actionable "Build quote" button.
// Every other customer shows a uniform, quiet "Awaiting customer" label.
function StatusAction({ c, onBuildQuote }: { c: Customer; onBuildQuote: () => void }) {
  if (c.id === 'northwind') {
    return <BuildQuoteRow onClick={onBuildQuote} />
  }
  return (
    <span style={{ fontSize: 12, color: colors.textMuted }}>Awaiting customer</span>
  )
}

function BuildQuoteRow({ onClick }: { onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick() }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 12,
        fontWeight: 600,
        color: hover ? colors.text : colors.textMuted,
        background: hover ? colors.appBg : 'transparent',
        border: `1px solid ${hover ? colors.border : 'transparent'}`,
        borderRadius: radius.field,
        padding: '5px 10px',
        whiteSpace: 'nowrap',
        transition: 'color 100ms ease, background 100ms ease, border-color 100ms ease',
        cursor: 'pointer',
      }}
    >
      Build quote →
    </button>
  )
}

function Compliance({ c }: { c: Customer }) {
  const color = c.compliance.ok ? colors.success : colors.warning
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {c.compliance.ok ? (
        <Icon name="check" size={13} color={color} strokeWidth={2.4} />
      ) : (
        <span style={{ color }}>⚑</span>
      )}
      <span style={{ fontSize: 12, color: c.compliance.ok ? colors.text : color, fontWeight: c.compliance.ok ? 400 : 600 }}>
        {c.compliance.label}
      </span>
    </span>
  )
}

function StatusDot({ status }: { status: Customer['status'] }) {
  const map: Record<Customer['status'], string> = {
    Active: colors.success,
    'At risk': colors.warning,
    New: colors.textMuted,
    Dormant: colors.border,
  }
  const color = map[status]
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={{ width: 7, height: 7, borderRadius: 999, background: color }} />
      <span style={{ fontSize: 12, color: status === 'Active' ? colors.textMuted : color, fontWeight: status === 'Active' ? 400 : 600 }}>
        {status}
      </span>
    </span>
  )
}

// ── Drill-in: relationship detail ────────────────────────────────────────
function CustomerDetail({
  customer: c,
  onBack,
  onCreateQuote,
}: {
  customer: Customer
  onBack: () => void
  onCreateQuote: () => void
}) {
  const [showAllOrders, setShowAllOrders] = useState(false)
  // Per-order account notes keyed by original index in c.orderHistory.
  // Initialized from seeded static data; additions are kept in local state.
  const [orderNotes, setOrderNotes] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      c.orderHistory.flatMap((o, i) => (o.note ? [[i, o.note]] : []))
    )
  )

  const DEFAULT_ROWS = 3
  const hasMoreOrders = c.orderHistory.length > DEFAULT_ROWS
  // Keep original index alongside each order so note keys stay stable
  // regardless of slice length.
  const indexed = c.orderHistory.map((o, i) => ({ o, i }))
  const visible = showAllOrders ? indexed : indexed.slice(0, DEFAULT_ROWS)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <button
        onClick={onBack}
        style={{
          alignSelf: 'flex-start',
          fontSize: 12.5,
          fontWeight: 600,
          color: colors.textMuted,
          background: 'transparent',
          padding: 0,
        }}
      >
        ← Customers
      </button>

      {/* Header — name, tier badge (primary classification), CTA */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 26, fontWeight: 700, color: colors.text, letterSpacing: '-0.018em' }}>
          {c.name}
        </span>
        <TierInfo><TierTag tier={c.tier} large /></TierInfo>
        <div style={{ marginLeft: 'auto', flexShrink: 0 }}>
          <CreateQuoteButton onClick={onCreateQuote} />
        </div>
      </div>

      {/* Stat blocks — lighter supporting context, smaller than the header */}
      <div style={{ display: 'flex', gap: 8 }}>
        <LightStat value={String(c.orders)} label="Orders" />
        <LightStat value={c.tenure} label="Tenure" />
        <LightStat value={c.cadence} label="Order cadence" />
        <LightStat value={c.ytdSales} label="Year to date sales" />
      </div>

      {/* Tier standing — rationale as the explanation of the header badge */}
      <Card title="Tier standing">
        <span style={{ fontSize: 12.5, color: colors.text, lineHeight: 1.55 }}>
          {c.tierRationale}
        </span>
      </Card>

      {/* Order history — calm reference layer with per-row note affordance */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <SectionLabel>Order history</SectionLabel>
          <span style={{ fontSize: 11, color: colors.textMuted }}>{c.orders} total</span>
        </div>
        <section
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.card,
            boxShadow: shadow.card,
            padding: '2px 16px 0',
            overflow: 'hidden',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Product</Th>
                <Th right>Quantity</Th>
                <Th right>Price</Th>
                <Th>Notes</Th>
              </tr>
            </thead>
            <tbody>
              {visible.map(({ o, i }, vi) => {
                const last = vi === visible.length - 1
                const td: React.CSSProperties = {
                  fontSize: 13,
                  padding: '11px 12px 11px 0',
                  borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`,
                  whiteSpace: 'nowrap',
                }
                return (
                  <tr key={i}>
                    <td style={{ ...td, color: colors.textMuted }}>{o.date}</td>
                    <td style={{ ...td, color: colors.text }}>{o.product}</td>
                    <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{lb(o.qty)}</td>
                    <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                      {cents(o.price)}
                    </td>
                    <td style={{ ...td, paddingRight: 0, width: 28, textAlign: 'right' }}>
                      <OrderNoteCell
                        note={orderNotes[i]}
                        onSave={(text) => setOrderNotes((prev) => ({ ...prev, [i]: text }))}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {hasMoreOrders && (
            <button
              onClick={() => setShowAllOrders((v) => !v)}
              style={{
                display: 'block',
                width: '100%',
                padding: '10px 0',
                textAlign: 'center',
                fontSize: 12,
                fontWeight: 600,
                color: colors.textMuted,
                background: 'transparent',
                borderTop: `1px solid ${colors.borderSoft}`,
                borderRight: 'none',
                borderBottom: 'none',
                borderLeft: 'none',
                cursor: 'pointer',
              }}
            >
              {showAllOrders ? 'Show less' : `Show all ${c.orders} orders`}
            </button>
          )}
        </section>
      </div>

      <span style={{ fontSize: 11, color: colors.textMuted, opacity: 0.85 }}>
        Tier, order history, and relationship data from Pipeline.
      </span>
    </div>
  )
}

// Per-row account note cell for Order History.
// Rows with a note show a quiet icon; clicking opens a portal popover.
// Rows without a note show a subtle "+" that opens an add form.
function OrderNoteCell({ note, onSave }: { note?: string; onSave: (text: string) => void }) {
  const [mode, setMode] = useState<'closed' | 'view' | 'add'>('closed')
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [draft, setDraft] = useState('')

  const open = (e: React.MouseEvent) => {
    e.stopPropagation()
    const r = e.currentTarget.getBoundingClientRect()
    setPos({ x: r.right, y: r.top })
    if (note) {
      setMode('view')
    } else {
      setDraft('')
      setMode('add')
    }
  }

  const close = () => { setMode('closed'); setPos(null) }

  const save = () => {
    const text = draft.trim()
    if (text) onSave(text)
    close()
  }

  return (
    <>
      {note ? (
        <span
          onClick={open}
          title="Account note"
          style={{ display: 'inline-flex', alignItems: 'center', cursor: 'pointer', opacity: 0.55, transition: 'opacity 100ms ease' }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = '1')}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = '0.55')}
        >
          <Icon name="source" size={12} color={colors.textMuted} />
        </span>
      ) : (
        <span
          onClick={open}
          title="Add note"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            fontWeight: 400,
            color: colors.textMuted,
            opacity: 0.25,
            cursor: 'pointer',
            lineHeight: 1,
            width: 16,
            height: 16,
            transition: 'opacity 100ms ease',
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = '0.6')}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = '0.25')}
        >
          +
        </span>
      )}

      {mode !== 'closed' && pos && createPortal(
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            right: `calc(100vw - ${pos.x}px)`,
            top: pos.y,
            transform: 'translateY(calc(-100% - 6px))',
            zIndex: 9999,
            width: 272,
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
          {mode === 'view' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <span style={{ fontSize: 12.5, color: colors.text, lineHeight: 1.5 }}>{note}</span>
                <button
                  onClick={close}
                  style={{ fontSize: 16, color: colors.textMuted, background: 'transparent', border: 'none', padding: 0, lineHeight: 1, cursor: 'pointer', flexShrink: 0 }}
                >
                  ×
                </button>
              </div>
              <span style={{ fontSize: 11, color: colors.textMuted }}>Account note</span>
            </>
          )}
          {mode === 'add' && (
            <>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Add an account note..."
                autoFocus
                rows={3}
                onKeyDown={(e) => { if (e.key === 'Escape') close() }}
                style={{
                  fontSize: 12.5,
                  color: colors.text,
                  background: colors.appBg,
                  border: `1px solid ${colors.border}`,
                  borderRadius: radius.field,
                  padding: '7px 9px',
                  outline: 'none',
                  resize: 'none',
                  width: '100%',
                  boxSizing: 'border-box',
                  lineHeight: 1.45,
                  fontFamily: 'inherit',
                }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  onClick={save}
                  disabled={!draft.trim()}
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: draft.trim() ? '#fff' : colors.textMuted,
                    background: draft.trim() ? colors.buttonPrimary : colors.appBg,
                    border: 'none',
                    borderRadius: radius.field,
                    padding: '5px 14px',
                    cursor: draft.trim() ? 'pointer' : 'default',
                    transition: 'background 100ms ease',
                  }}
                >
                  Save
                </button>
                <button
                  onClick={close}
                  style={{ fontSize: 12, fontWeight: 500, color: colors.textMuted, background: 'transparent', border: 'none', padding: '5px 6px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>,
        document.body
      )}
    </>
  )
}

function CreateQuoteButton({ onClick }: { onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 13,
        fontWeight: 600,
        color: '#fff',
        background: hover ? '#000' : colors.buttonPrimary,
        borderRadius: radius.field,
        padding: '9px 16px',
        whiteSpace: 'nowrap',
        transition: 'background 120ms ease',
      }}
    >
      Create quote →
    </button>
  )
}

// Lighter than the white section cards — supporting context, deliberately
// smaller and quieter than the header to maintain hierarchy.
function LightStat({ value, label }: { value: string; label: string }) {
  return (
    <div
      style={{
        flex: 1,
        background: colors.appBgDeep,
        border: `1px solid ${colors.border}`,
        borderRadius: 10,
        padding: '9px 11px',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
    >
      <span style={{ fontSize: 14, fontWeight: 700, color: colors.text, letterSpacing: '-0.01em', lineHeight: 1 }}>
        {value}
      </span>
      <span style={groupLabel}>{label}</span>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      <SectionLabel>{title}</SectionLabel>
      <div
        style={{
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: radius.card,
          boxShadow: shadow.card,
          padding: '12px 14px',
        }}
      >
        {children}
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
        padding: '11px 12px 11px 0',
        borderBottom: `1px solid ${colors.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </th>
  )
}

// Tier carries a restrained tier-specific accent so it reads at a glance:
// A green (strategic), B neutral (standard), C amber (watch).
function TierTag({ tier, large }: { tier: 'A' | 'B' | 'C'; large?: boolean }) {
  const map = {
    A: { color: colors.success, bg: 'rgba(46,158,91,0.15)', border: 'rgba(46,158,91,0.35)' },
    B: { color: colors.textMuted, bg: colors.appBgDeep, border: colors.border },
    C: { color: colors.warning, bg: 'rgba(232,144,42,0.17)', border: 'rgba(232,144,42,0.40)' },
  }
  const s = map[tier]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: large ? 7 : 0,
        height: large ? 38 : 20,
        padding: large ? '0 16px' : '0 7px',
        borderRadius: large ? 11 : 7,
        fontSize: large ? 15 : 11,
        fontWeight: 700,
        letterSpacing: large ? '-0.01em' : undefined,
        color: s.color,
        background: s.bg,
        border: `${large ? 1.5 : 1}px solid ${s.border}`,
        cursor: large ? 'default' : undefined,
      }}
    >
      Tier {tier}
      {large && (
        <span
          style={{
            width: 15,
            height: 15,
            borderRadius: 999,
            border: `1.5px solid ${s.color}`,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 9,
            fontWeight: 700,
            color: s.color,
            lineHeight: 1,
            flexShrink: 0,
            opacity: 0.55,
            letterSpacing: 0,
            userSelect: 'none',
          }}
        >
          i
        </span>
      )}
    </span>
  )
}

// Small shared filter input (mirrors the price-reference search).
export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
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
        placeholder={placeholder}
        style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 12.5, color: colors.text }}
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
