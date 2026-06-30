import { useState } from 'react'
import { colors, radius, shadow, groupLabel } from '../theme'
import { usePricebook, setQuoteCustomer } from '../state/store'
import { CUSTOMERS, type Customer } from '../data/customers'
import { cents, lb } from '../data/format'
import { Icon } from '../components/Icon'
import { SectionLabel } from '../components/primitives'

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
              <Th>Tier</Th>
              <Th>Compliance · TradePass</Th>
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
              />
            ))}
          </tbody>
        </table>
      </section>

      <span style={{ fontSize: 11, color: colors.textMuted, opacity: 0.85, marginTop: 2 }}>
        Tier &amp; order history from Pipeline · compliance from TradePass.
      </span>
    </div>
  )
}

function CustomerRow({
  c,
  last,
  onSelect,
}: {
  c: Customer
  last: boolean
  onSelect: () => void
}) {
  const [hover, setHover] = useState(false)
  const td: React.CSSProperties = {
    fontSize: 12.5,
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
      <td style={{ ...td, fontWeight: 600 }}>{c.name}</td>
      <td style={td}>
        <TierTag tier={c.tier} />
      </td>
      <td style={td}>
        <Compliance c={c} />
      </td>
      <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: colors.textMuted }}>
        {c.orders}
      </td>
      <td style={{ ...td, color: colors.textMuted }}>{c.tenure}</td>
      <td style={{ ...td, color: colors.textMuted }}>{c.lastOrder}</td>
      <td style={td}>
        <StatusDot status={c.status} />
      </td>
      <td style={{ ...td, textAlign: 'right', paddingRight: 0 }}>
        <Icon name="chevron-down" size={14} color={colors.textMuted} style={{ display: 'inline-block', transform: 'rotate(-90deg)' }} />
      </td>
    </tr>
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
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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

      {/* FOCAL HEADER — name + tier + status are the clear focus */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: colors.text, letterSpacing: '-0.015em' }}>
            {c.name}
          </span>
          <TierTag tier={c.tier} large />
          <StatusDot status={c.status} />
          <div style={{ marginLeft: 'auto' }}>
            <CreateQuoteButton onClick={onCreateQuote} />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, color: colors.textMuted }}>{c.read}</span>
          <span style={{ marginLeft: 'auto' }}>
            <Compliance c={c} />
          </span>
        </div>
      </div>

      {/* lighter supporting context — stats sit below the focal point */}
      <div style={{ display: 'flex', gap: 10 }}>
        <LightStat value={String(c.orders)} label="Orders" />
        <LightStat value={c.tenure} label="Tenure" />
        <LightStat value={c.cadence} label="Order cadence" />
        <LightStat value={c.annualSpend} label="Annual spend" />
      </div>

      {/* tier as relationship standing — the badge connected to its rationale */}
      <Card title="Tier standing">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 9 }}>
          <TierTag tier={c.tier} />
          <span style={{ fontSize: 11, color: colors.textMuted }}>
            relationship tier · why this customer stands here
          </span>
        </div>
        <span style={{ fontSize: 12.5, color: colors.text, lineHeight: 1.55 }}>
          {c.tierRationale}
        </span>
      </Card>

      {/* order history */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SectionLabel>Order history</SectionLabel>
        <section
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.card,
            boxShadow: shadow.card,
            padding: '2px 16px 4px',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Product</Th>
                <Th right>Quantity</Th>
                <Th right>Price</Th>
              </tr>
            </thead>
            <tbody>
              {c.orderHistory.map((o, i) => {
                const last = i === c.orderHistory.length - 1
                const td: React.CSSProperties = {
                  fontSize: 12.5,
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
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      </div>

      {/* compliance detail (TradePass) */}
      <Card title="Compliance · TradePass">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <DetailLine label="Verification">
            <Compliance c={c} />
          </DetailLine>
          <DetailLine label="Credit standing">
            <span style={{ fontSize: 12.5, color: colors.text }}>{c.compliance.credit}</span>
          </DetailLine>
          <DetailLine label="Verified on">
            <span style={{ fontSize: 12.5, color: colors.textMuted }}>{c.compliance.verifiedOn}</span>
          </DetailLine>
        </div>
      </Card>

      <span style={{ fontSize: 11, color: colors.textMuted, opacity: 0.85 }}>
        Tier, order history &amp; relationship from Pipeline · verification &amp; credit from TradePass.
      </span>
    </div>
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

// Lighter than the white section cards — supporting context, not focal.
function LightStat({ value, label }: { value: string; label: string }) {
  return (
    <div
      style={{
        flex: 1,
        background: colors.appBgDeep,
        borderRadius: 10,
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
    >
      <span style={{ fontSize: 16, fontWeight: 700, color: colors.text, letterSpacing: '-0.01em', lineHeight: 1 }}>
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

function DetailLine({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ ...groupLabel, minWidth: 110 }}>{label}</span>
      {children}
    </div>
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

// Tier carries a restrained tier-specific accent so it reads at a glance:
// A green (strategic), B neutral (standard), C amber (watch).
function TierTag({ tier, large }: { tier: 'A' | 'B' | 'C'; large?: boolean }) {
  const map = {
    A: { color: colors.success, bg: 'rgba(46,158,91,0.15)', border: 'transparent' },
    B: { color: colors.textMuted, bg: colors.appBgDeep, border: colors.border },
    C: { color: colors.warning, bg: 'rgba(232,144,42,0.17)', border: 'transparent' },
  }
  const s = map[tier]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: large ? 24 : 20,
        padding: large ? '0 10px' : '0 7px',
        borderRadius: 7,
        fontSize: large ? 12.5 : 11,
        fontWeight: 700,
        color: s.color,
        background: s.bg,
        border: `1px solid ${s.border}`,
      }}
    >
      Tier {tier}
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
