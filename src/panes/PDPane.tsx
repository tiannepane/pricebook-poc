import { useState } from 'react'
import { colors, radius, shadow } from '../theme'
import {
  usePricebook,
  applyFloorUpdate,
  logMarketIntel,
  confirmCurrent,
  type ProductFloor,
} from '../state/store'
import { relativeFromToday } from '../data/today'
import { cents } from '../data/format'
import { SignalStrip } from '../components/SignalStrip'
import { LiveInsights } from '../components/LiveInsights'
import { AuditTrail } from '../components/AuditTrail'
import { StatusChip } from '../components/StatusChip'
import { PaneHeader, SectionLabel } from '../components/primitives'

export function PDPane({ active = false }: { active?: boolean }) {
  const { state } = usePricebook()
  const { signals, products } = state

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <PaneHeader
        initials="MC"
        name="Maya Chen"
        role="Product Director"
        active={active}
      />

      {/* Structured tier (the star) + the deferred v2 news placeholder. */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionLabel>Market Signals</SectionLabel>
        <SignalStrip wti={signals.wti} henryHub={signals.henryHub} ppi={signals.ppi} />
        <LiveInsights />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionLabel>Product Floors · Your Portfolio</SectionLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {products
            .filter((p) => p.pdPortfolio)
            .map((p) => (
              <FloorRow key={p.id} p={p} />
            ))}
        </div>
      </div>

      <AuditTrail />
    </div>
  )
}

type RowMode = 'idle' | 'edit' | 'intel'

function FloorRow({ p }: { p: ProductFloor }) {
  const { setState } = usePricebook()
  const [mode, setMode] = useState<RowMode>('idle')

  const current = p.status === 'current'
  const accent = current ? colors.success : colors.warning
  const updated = p.justUpdated ? 'just now' : relativeFromToday(p.setDate)

  return (
    <div
      style={{
        position: 'relative',
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        boxShadow: shadow.card,
        padding: '16px 18px 16px 20px',
        overflow: 'hidden',
      }}
    >
      {/* left status accent bar */}
      <span
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: accent,
        }}
      />

      {/* top row: product + status chip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ fontSize: 17, fontWeight: 600, color: colors.text }}>
            {p.product}
          </span>
          <span style={{ fontSize: 12.5, color: colors.textMuted }}>
            {p.producer}
          </span>
        </div>
        <StatusChip status={p.status} />
      </div>

      {/* relational-intel flag — the human read, attached to the product as the
          structured reason for the review (spec §5, Tier 3) */}
      {p.intelNote && p.status === 'stale' && (
        <div
          style={{
            marginTop: 12,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 7,
            background: 'rgba(232,144,42,0.08)',
            border: `1px solid rgba(232,144,42,0.20)`,
            borderRadius: 9,
            padding: '9px 11px',
          }}
        >
          <span style={{ fontSize: 12, lineHeight: 1.45, color: colors.warning }}>⚑</span>
          <span style={{ fontSize: 12, lineHeight: 1.45, color: colors.text }}>
            <strong style={{ fontWeight: 600, color: colors.warning }}>Needs review</strong> —{' '}
            {p.intelNote}{' '}
            <span style={{ color: colors.textMuted }}>
              (logged by {p.intelBy ?? 'Maya Chen'}, just now)
            </span>
          </span>
        </div>
      )}

      {mode === 'edit' ? (
        <EditForm
          p={p}
          onCancel={() => setMode('idle')}
          onConfirm={(floor, recommended) => {
            setState((prev) => applyFloorUpdate(prev, p.id, floor, recommended))
            setMode('idle')
          }}
        />
      ) : mode === 'intel' ? (
        <IntelRowForm
          p={p}
          onCancel={() => setMode('idle')}
          onSubmit={(note) => {
            setState((prev) => logMarketIntel(prev, p.id, note))
            setMode('idle')
          }}
        />
      ) : (
        /* bottom row: floor + rec stats, updated stamp + quiet actions */
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16,
            marginTop: 16,
          }}
        >
          <div style={{ display: 'flex', gap: 32 }}>
            <Stat label="Floor" value={cents(p.floor)} />
            <Stat label="Recommended" value={cents(p.recommended)} />
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 8,
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: current ? colors.textMuted : colors.warning,
              }}
            >
              updated {updated}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <SecondaryButton onClick={() => setMode('edit')}>
                Update pricing
              </SecondaryButton>
              {!current && (
                <QuietButton onClick={() => setState((prev) => confirmCurrent(prev, p.id))}>
                  Confirm current
                </QuietButton>
              )}
              <QuietButton onClick={() => setMode('intel')}>+ Log intel</QuietButton>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Per-product relational intel (spec §5, Tier 3) — a quiet manual escape-hatch.
// PriceBook does NOT pull news (that's the greyed v2 panel); but the PD can log
// a signal they gathered, attached to the product it affects.
function IntelRowForm({
  p,
  onSubmit,
  onCancel,
}: {
  p: ProductFloor
  onSubmit: (note: string) => void
  onCancel: () => void
}) {
  const [note, setNote] = useState('')
  const trimmed = note.trim()

  return (
    <div
      style={{
        marginTop: 16,
        paddingTop: 16,
        borderTop: `1px solid ${colors.borderSoft}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <SectionLabel>Log intel · {p.product}</SectionLabel>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={`e.g. ${p.producer} flagged supply tightness — call w/ rep`}
        autoFocus
        onKeyDown={(e) => {
          if (e.key === 'Enter' && trimmed) onSubmit(trimmed)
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <PrimaryButton disabled={!trimmed} onClick={() => trimmed && onSubmit(trimmed)}>
          Log &amp; flag for review
        </PrimaryButton>
        <button
          onClick={onCancel}
          style={{ fontSize: 13, fontWeight: 500, color: colors.textMuted, padding: '8px 6px' }}
        >
          Cancel
        </button>
        <span style={{ fontSize: 11.5, color: colors.textMuted, marginLeft: 'auto' }}>
          A signal you gathered — no feed could catch it
        </span>
      </div>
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
        marginTop: 16,
        paddingTop: 16,
        borderTop: `1px solid ${colors.borderSoft}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
        <NumField label="Floor" value={floor} onChange={setFloor} />
        <NumField label="Recommended" value={rec} onChange={setRec} />

        {/* read-only batch-cost context — PD sees margin while typing by hand */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            paddingBottom: 2,
          }}
        >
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
          style={{
            fontSize: 13,
            fontWeight: 500,
            color: colors.textMuted,
            padding: '8px 6px',
          }}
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <SectionLabel>{label}</SectionLabel>
      <span
        style={{
          fontSize: 24,
          fontWeight: 700,
          color: colors.text,
          letterSpacing: '-0.01em',
          lineHeight: 1,
        }}
      >
        {value}
      </span>
    </div>
  )
}

function SecondaryButton({
  children,
  onClick,
}: {
  children: React.ReactNode
  onClick: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 12.5,
        fontWeight: 600,
        color: colors.text,
        background: hover ? colors.appBg : colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.field,
        padding: '7px 12px',
        transition: 'background 120ms ease',
      }}
    >
      {children}
    </button>
  )
}

// Quietest action level — a modest manual escape-hatch, no border/fill.
function QuietButton({
  children,
  onClick,
}: {
  children: React.ReactNode
  onClick: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 12.5,
        fontWeight: 600,
        color: colors.textMuted,
        background: hover ? colors.appBg : 'transparent',
        border: '1px solid transparent',
        borderRadius: radius.field,
        padding: '7px 10px',
        transition: 'background 120ms ease',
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
