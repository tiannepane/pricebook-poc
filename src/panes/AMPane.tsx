import { useEffect, useState } from 'react'
import { colors, radius, shadow } from '../theme'
import {
  usePricebook,
  productFor,
  setLineRate,
  submitOverride,
  addQuoteLine,
  catalogGroups,
  type QuoteLine,
  type CatalogGroup,
  type ProductFloor,
} from '../state/store'
import { formatShort } from '../data/today'
import { cents, centsRate, money, lb, lineTotal, grossMarginPct } from '../data/format'
import { PaneHeader, SectionLabel, TierPill } from '../components/primitives'
import { Icon } from '../components/Icon'

// Beat 3 makes the HDPE rate editable; PP stays static for now.
const EDITABLE_PRODUCT = 'hdpe'

export function AMPane({ active = false }: { active?: boolean }) {
  const { state } = usePricebook()
  const { quote } = state

  const total = quote.lines.reduce(
    (sum, ln) => sum + lineTotal(ln.rate, ln.qty),
    0,
  )
  const empty = quote.lines.length === 0

  // Guardrail: a line priced below floor blocks the default submit — unless it
  // carries an accountable override (Beat 4), which lets the quote proceed.
  const blocked = quote.lines.some(
    (ln) => ln.rate < productFor(state, ln.productId).floor && !ln.override,
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <PaneHeader
        initials="SR"
        name="Sam Rivera"
        role="Account Manager"
        active={active}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SectionLabel>Quote</SectionLabel>

        {/* Deal card — styled like the Review-extraction deal view (spec §1.5) */}
        <div
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.cardLg,
            boxShadow: shadow.card,
            overflow: 'hidden',
          }}
        >
          {/* Deal header */}
          <div
            style={{
              padding: '16px 18px',
              borderBottom: `1px solid ${colors.borderSoft}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: colors.text,
                  letterSpacing: '-0.01em',
                }}
              >
                {quote.customer}
              </span>
              <span style={{ fontSize: 12, color: colors.textMuted }}>
                {quote.relationship}
              </span>
            </div>
            <TierPill tier={quote.tier} />
          </div>

          {/* Line items — built one at a time from empty */}
          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {empty && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '10px 8px 4px',
                  fontSize: 12.5,
                  color: colors.textMuted,
                }}
              >
                No line items yet — add a product to begin building the quote.
              </div>
            )}
            {quote.lines.map((ln) => (
              <LineCard key={ln.productId} line={ln} />
            ))}
            <AddLine />
          </div>

          {/* Quote total + submit (blocked while any line is below floor) */}
          <QuoteFooter total={total} blocked={blocked} empty={empty} />
        </div>
      </div>
    </div>
  )
}

// ── Build flow — Add product → pick batch → enter quantity ───────────────
type AddStep = 'idle' | 'product' | 'batch' | 'qty'

function AddLine() {
  const { state, setState } = usePricebook()
  const [step, setStep] = useState<AddStep>('idle')
  const [group, setGroup] = useState<CatalogGroup | null>(null)
  const [batch, setBatch] = useState<ProductFloor | null>(null)
  const [qty, setQty] = useState('')
  const [query, setQuery] = useState('')

  // Polymers still addable (a group is "added" once any of its batches is on the
  // quote — one line per polymer for the demo).
  const added = (g: CatalogGroup) =>
    g.batches.some((b) => state.quote.lines.some((l) => l.productId === b.id))
  const available = catalogGroups(state).filter((g) => !added(g))

  const reset = () => {
    setStep('idle')
    setGroup(null)
    setBatch(null)
    setQty('')
    setQuery('')
  }

  const pickGroup = (g: CatalogGroup) => {
    setGroup(g)
    if (g.batches.length > 1) {
      setStep('batch')
    } else {
      setBatch(g.batches[0]) // single-source → skip straight to quantity
      setStep('qty')
    }
  }

  const confirm = () => {
    const n = parseFloat(qty.replace(/[^0-9.]/g, ''))
    if (!batch || Number.isNaN(n) || n <= 0) return
    setState((prev) => addQuoteLine(prev, batch.id, n))
    reset()
  }

  if (step === 'idle') {
    if (available.length === 0) return null
    return (
      <button
        onClick={() => setStep('product')}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          width: '100%',
          padding: '13px',
          borderRadius: radius.card,
          border: `1px dashed ${colors.border}`,
          background: colors.appBg,
          color: colors.text,
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <Icon name="plus" size={16} color={colors.text} strokeWidth={2} />
        Add product
      </button>
    )
  }

  return (
    <div
      style={{
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        background: colors.surface,
        boxShadow: shadow.card,
        padding: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <SectionLabel>
          {step === 'product'
            ? 'Add product'
            : step === 'batch'
              ? `${group?.product} · choose producer-batch`
              : `${group?.product} · quantity`}
        </SectionLabel>
        <button
          onClick={reset}
          style={{ fontSize: 12.5, fontWeight: 500, color: colors.textMuted, padding: '2px 4px' }}
        >
          Cancel
        </button>
      </div>

      {/* Step 1 — pick a polymer (type or click) */}
      {step === 'product' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products… (HDPE, PP)"
            autoFocus
            style={{
              width: '100%',
              border: `1px solid ${colors.border}`,
              borderRadius: radius.field,
              background: colors.appBg,
              padding: '9px 11px',
              fontSize: 13,
              color: colors.text,
              outline: 'none',
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {available
              .filter((g) =>
                g.product.toLowerCase().includes(query.trim().toLowerCase()),
              )
              .map((g) => (
                <button
                  key={g.product}
                  onClick={() => pickGroup(g)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '11px 13px',
                    borderRadius: radius.field,
                    border: `1px solid ${colors.border}`,
                    background: colors.surface,
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: colors.text }}>
                      {g.product}
                    </span>
                    <span style={{ fontSize: 11.5, color: colors.textMuted }}>{g.grade}</span>
                  </span>
                  <span style={{ fontSize: 11.5, color: colors.textMuted }}>
                    {g.batches.length > 1
                      ? `${g.batches.length} batches`
                      : 'single source'}
                  </span>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Step 2 — pick the producer-batch (the key step; HDPE has two) */}
      {step === 'batch' && group && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <span style={{ fontSize: 12, color: colors.textMuted }}>
            Same polymer, different producer batches — each carries its own cost
            basis, so each sets a different floor.
          </span>
          {group.batches.map((b) => (
            <BatchOptionCard key={b.id} batch={b} onSelect={() => { setBatch(b); setStep('qty') }} />
          ))}
        </div>
      )}

      {/* Step 3 — quantity (pure multiplier; no volume discounting in v1) */}
      {step === 'qty' && batch && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              color: colors.textMuted,
            }}
          >
            <Icon name="check" size={14} color={colors.success} strokeWidth={2.2} />
            <span style={{ color: colors.text, fontWeight: 600 }}>{batch.product}</span>·{' '}
            {batch.producer} · batch {batch.batchRef}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <SectionLabel>Quantity (lb)</SectionLabel>
              <input
                value={qty}
                onChange={(e) => setQty(e.target.value.replace(/[^0-9.]/g, ''))}
                placeholder="e.g. 40000"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && confirm()}
                style={{
                  width: 150,
                  border: `1px solid ${colors.border}`,
                  borderRadius: radius.field,
                  background: colors.appBg,
                  padding: '9px 11px',
                  fontSize: 16,
                  fontWeight: 600,
                  color: colors.text,
                  outline: 'none',
                }}
              />
            </div>
            <PrimaryButton disabled={!qty} onClick={confirm}>
              Add to quote
            </PrimaryButton>
          </div>
        </div>
      )}
    </div>
  )
}

function BatchOptionCard({
  batch,
  onSelect,
}: {
  batch: ProductFloor
  onSelect: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
        padding: '12px 13px',
        borderRadius: radius.card,
        border: `1px solid ${hover ? '#DAD6CE' : colors.border}`,
        background: hover ? colors.appBg : colors.surface,
        textAlign: 'left',
        transition: 'background 120ms ease, border-color 120ms ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: colors.text }}>
          {batch.producer}
        </span>
        <span style={{ fontSize: 11, color: colors.textMuted }}>batch {batch.batchRef}</span>
      </div>
      <div style={{ display: 'flex', gap: 18 }}>
        <BatchStat label="Cost basis" value={cents(batch.batchCost)} />
        <BatchStat label="Floor" value={cents(batch.floor)} emphasize />
        <BatchStat label="Rec" value={cents(batch.recommended)} />
      </div>
    </button>
  )
}

function BatchStat({
  label,
  value,
  emphasize,
}: {
  label: string
  value: string
  emphasize?: boolean
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <SectionLabel>{label}</SectionLabel>
      <span
        style={{
          fontSize: emphasize ? 18 : 15,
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

function LineCard({ line }: { line: QuoteLine }) {
  const { state, setState } = usePricebook()
  const p = productFor(state, line.productId)
  const total = lineTotal(line.rate, line.qty)
  const [overriding, setOverriding] = useState(false)

  const editable = line.productId === EDITABLE_PRODUCT
  const belowFloor = line.rate < p.floor
  const overridden = !!line.override
  const blocking = belowFloor && !overridden // red, submission-blocking breach
  const gap = p.floor - line.rate // ¢ below floor (positive when breached)
  const impact = (gap / 100) * line.qty // $ margin impact of the breach

  // The AM never carries PD-side staleness — freshness is the PD's accountability.
  // Resting lines read as current/neutral; only the AM's own pricing states show:
  // blocking breach (red) > accountable override (amber) > otherwise current.
  const accent = blocking ? colors.alert : overridden ? colors.warning : colors.success

  // Landing flash — when a price change for THIS product propagates in (build or
  // a PD floor update), pulse the card green so the eye catches it. Staleness-only
  // changes (no number change) carry a non-current tone and are ignored here.
  const [flashing, setFlashing] = useState(false)
  useEffect(() => {
    if (
      state.pulse > 0 &&
      state.pulseProductId === line.productId &&
      state.pulseTone === 'current'
    ) {
      setFlashing(true)
      const t = setTimeout(() => setFlashing(false), 1200)
      return () => clearTimeout(t)
    }
  }, [state.pulse]) // eslint-disable-line react-hooks/exhaustive-deps

  const flashAnim = flashing ? 'landingPulse 1200ms ease' : undefined

  const setRate = (rate: number) =>
    setState((prev) => setLineRate(prev, line.productId, Math.max(0, rate)))

  return (
    <div
      style={{
        position: 'relative',
        background: colors.surface,
        border: `1px solid ${blocking ? 'rgba(229,84,75,0.45)' : colors.border}`,
        borderRadius: radius.card,
        padding: '15px 16px 14px 19px',
        overflow: 'hidden',
        animation: flashAnim,
        transition: 'border-color 160ms ease',
      }}
    >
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

      {/* top row: product + producer (no staleness chip — PD owns freshness) */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 16, fontWeight: 600, color: colors.text }}>
          {p.product}
        </span>
        <span style={{ fontSize: 12.5, color: colors.textMuted }}>
          {p.producer}
        </span>
      </div>

      {/* stats: qty · rate (editable) · line total */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
          marginTop: 14,
        }}
      >
        <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start' }}>
          <Field label="Quantity" value={lb(line.qty)} size={17} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {editable ? (
              <RateStepper rate={line.rate} onChange={setRate} breach={blocking} />
            ) : (
              <Field label="Rate" value={centsRate(line.rate)} size={20} />
            )}
            <MarginChip rate={line.rate} cost={p.batchCost} breach={blocking} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-end' }}>
          <SectionLabel>Line Total</SectionLabel>
          <span
            style={{
              fontSize: 26,
              fontWeight: 700,
              color: colors.text,
              letterSpacing: '-0.015em',
              lineHeight: 1,
            }}
          >
            {money(total)}
          </span>
        </div>
      </div>

      {/* context: floor · last paid */}
      <div
        style={{
          marginTop: 14,
          fontSize: 12,
          color: colors.textMuted,
          display: 'flex',
          gap: 14,
        }}
      >
        <span>
          Floor <strong style={{ color: colors.text, fontWeight: 600 }}>{cents(p.floor)}</strong>
        </span>
        <span style={{ color: colors.border }}>·</span>
        <span>
          Last paid{' '}
          <strong style={{ color: colors.text, fontWeight: 600 }}>{cents(p.lastPaid)}</strong>
        </span>
      </div>

      {/* below-floor states: blocking breach → override form → overridden flag */}
      {blocking && !overriding && (
        <BreachPanel gap={gap} impact={impact} onOverride={() => setOverriding(true)} />
      )}
      {blocking && overriding && (
        <OverrideForm
          onKeep={() => setOverriding(false)}
          onSubmit={(reason) => {
            setState((prev) => submitOverride(prev, line.productId, reason))
            setOverriding(false)
          }}
        />
      )}
      {overridden && (
        <OverriddenFlag gap={gap} impact={impact} reason={line.override!.reason} />
      )}

      {/* provenance footer (spec §1.3(b)) */}
      <div
        style={{
          marginTop: 12,
          paddingTop: 11,
          borderTop: `1px solid ${colors.borderSoft}`,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <Icon name="source" size={13} color={colors.textMuted} />
        <span style={{ fontSize: 11.5, color: colors.textMuted }}>
          set by {p.setBy} · {p.justUpdated ? 'just now' : formatShort(p.setDate)} · batch{' '}
          {p.batchRef}
        </span>
      </div>
    </div>
  )
}

function BreachPanel({
  gap,
  impact,
  onOverride,
}: {
  gap: number
  impact: number
  onOverride: () => void
}) {
  return (
    <div
      style={{
        marginTop: 13,
        background: 'rgba(229,84,75,0.09)',
        border: `1px solid rgba(229,84,75,0.32)`,
        borderRadius: 10,
        padding: '11px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon name="alert" size={15} color={colors.alert} strokeWidth={1.8} />
        <span style={{ fontSize: 13, fontWeight: 700, color: colors.alert }}>
          Below floor
        </span>
        <span style={{ fontSize: 12.5, color: colors.text }}>
          {gap}¢ below floor · <strong style={{ fontWeight: 700 }}>−{money(impact)}</strong>{' '}
          margin impact
        </span>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: 12, color: colors.textMuted }}>
          Submission blocked by default.
        </span>
        <OverrideButton onClick={onOverride} />
      </div>
    </div>
  )
}

function OverrideButton({ onClick }: { onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 12.5,
        fontWeight: 600,
        color: colors.alert,
        background: hover ? 'rgba(229,84,75,0.08)' : colors.surface,
        border: `1px solid rgba(229,84,75,0.45)`,
        borderRadius: radius.field,
        padding: '6px 12px',
        transition: 'background 120ms ease',
      }}
    >
      Override with reason
    </button>
  )
}

const REASON_PRESETS = [
  'Strategic account retention',
  'Match competitor quote',
  'Volume commitment',
  'Annual contract alignment',
]

// Override-with-reason form — echoes Vailent's "Apply / Keep as-is" pattern.
function OverrideForm({
  onSubmit,
  onKeep,
}: {
  onSubmit: (reason: string) => void
  onKeep: () => void
}) {
  const [reason, setReason] = useState('')
  const trimmed = reason.trim()

  return (
    <div
      style={{
        marginTop: 13,
        background: colors.surface,
        border: `1px solid rgba(229,84,75,0.32)`,
        borderRadius: 10,
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 11,
      }}
    >
      <SectionLabel>Override floor · select a reason</SectionLabel>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {REASON_PRESETS.map((preset) => {
          const selected = reason === preset
          return (
            <button
              key={preset}
              onClick={() => setReason(preset)}
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: selected ? colors.text : colors.textMuted,
                background: selected ? 'rgba(245,160,74,0.12)' : colors.appBg,
                border: `1px solid ${selected ? 'rgba(245,160,74,0.5)' : colors.border}`,
                borderRadius: 999,
                padding: '6px 11px',
                transition: 'background 120ms ease, border-color 120ms ease',
              }}
            >
              {preset}
            </button>
          )
        })}
      </div>

      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="…or type a custom reason"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && trimmed) onSubmit(trimmed)
          if (e.key === 'Escape') onKeep()
        }}
        style={{
          width: '100%',
          border: `1px solid ${colors.border}`,
          borderRadius: radius.field,
          background: colors.appBg,
          padding: '9px 11px',
          fontSize: 13,
          color: colors.text,
          outline: 'none',
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <PrimaryButton disabled={!trimmed} onClick={() => trimmed && onSubmit(trimmed)}>
          Submit override
        </PrimaryButton>
        <button
          onClick={onKeep}
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: colors.text,
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.field,
            padding: '8px 14px',
          }}
        >
          Keep as-is
        </button>
        <span style={{ fontSize: 11.5, color: colors.textMuted, marginLeft: 'auto' }}>
          Accountable, not silent — this lands on the PD&apos;s desk
        </span>
      </div>
    </div>
  )
}

// Accepted-but-flagged state — no longer a blocking error; reason travels on it.
function OverriddenFlag({
  gap,
  impact,
  reason,
}: {
  gap: number
  impact: number
  reason: string
}) {
  return (
    <div
      style={{
        marginTop: 13,
        background: 'rgba(232,144,42,0.09)',
        border: `1px solid rgba(232,144,42,0.30)`,
        borderRadius: 10,
        padding: '11px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon name="check" size={15} color={colors.warning} strokeWidth={2.2} />
        <span style={{ fontSize: 13, fontWeight: 700, color: colors.warning }}>
          Below floor · overridden
        </span>
        <span style={{ fontSize: 12.5, color: colors.textMuted }}>
          {gap}¢ below floor · −{money(impact)} · logged to audit
        </span>
      </div>
      <span style={{ fontSize: 12.5, color: colors.text }}>
        Reason: <strong style={{ fontWeight: 600 }}>“{reason}”</strong>
      </span>
    </div>
  )
}

function QuoteFooter({
  total,
  blocked,
  empty,
}: {
  total: number
  blocked: boolean
  empty: boolean
}) {
  const helper = empty
    ? 'Add a product to begin'
    : blocked
      ? 'A line is below floor — override required to create offer'
      : 'Ready to create offer'

  return (
    <div
      style={{
        padding: '16px 18px',
        borderTop: `1px solid ${colors.borderSoft}`,
        background: colors.appBg,
        display: 'flex',
        flexDirection: 'column',
        gap: 13,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <SectionLabel>Quote Total</SectionLabel>
          <span style={{ fontSize: 11.5, color: colors.textMuted }}>
            at current rates
          </span>
        </div>
        <span
          style={{
            fontSize: 30,
            fontWeight: 700,
            color: empty ? colors.textMuted : colors.text,
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          {money(total)}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: blocked ? colors.alert : colors.textMuted,
          }}
        >
          {helper}
        </span>
        <CreateOfferButton disabled={blocked || empty} />
      </div>
    </div>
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

function CreateOfferButton({ disabled }: { disabled: boolean }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 13,
        fontWeight: 600,
        color: '#fff',
        background: disabled ? '#C8C4BC' : hover ? '#000' : colors.buttonPrimary,
        borderRadius: radius.field,
        padding: '10px 18px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 120ms ease',
      }}
    >
      Create offer
    </button>
  )
}

// Editable rate — stepper + direct entry. Lets the AM walk the price down and
// watch the consequences land live.
function RateStepper({
  rate,
  onChange,
  breach,
}: {
  rate: number
  onChange: (rate: number) => void
  breach: boolean
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <SectionLabel>Rate</SectionLabel>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <StepButton label="−" onClick={() => onChange(rate - 1)} />
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 1,
            border: `1px solid ${breach ? 'rgba(229,84,75,0.45)' : colors.border}`,
            borderRadius: radius.field,
            background: colors.surface,
            padding: '0 8px',
            height: 38,
            width: 92,
            transition: 'border-color 140ms ease',
          }}
        >
          <input
            value={String(rate)}
            onChange={(e) => {
              const next = parseFloat(e.target.value.replace(/[^0-9.]/g, ''))
              if (!Number.isNaN(next)) onChange(next)
            }}
            inputMode="decimal"
            style={{
              width: 34,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 20,
              fontWeight: 700,
              color: breach ? colors.alert : colors.text,
              letterSpacing: '-0.01em',
            }}
          />
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: colors.textMuted,
              whiteSpace: 'nowrap',
            }}
          >
            ¢/lb
          </span>
        </div>
        <StepButton label="+" onClick={() => onChange(rate + 1)} />
      </div>
    </div>
  )
}

function StepButton({ label, onClick }: { label: string; onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 30,
        height: 38,
        borderRadius: radius.field,
        border: `1px solid ${colors.border}`,
        background: hover ? colors.appBg : colors.surface,
        color: colors.text,
        fontSize: 18,
        fontWeight: 600,
        lineHeight: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background 120ms ease',
      }}
    >
      {label}
    </button>
  )
}

// Live gross-margin chip — recalculates whenever the rate changes. Calm green
// while at/above floor; turns red the moment the rate breaches floor (Beat 3).
function MarginChip({
  rate,
  cost,
  breach,
}: {
  rate: number
  cost: number
  breach: boolean
}) {
  const margin = grossMarginPct(rate, cost)
  const danger = breach || margin < 0
  const color = danger ? colors.alert : colors.success
  const bg = danger ? 'rgba(229,84,75,0.12)' : 'rgba(46,158,91,0.12)'
  const pct = Math.round(margin)

  return (
    <span
      style={{
        alignSelf: 'flex-start',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: bg,
        color,
        borderRadius: 999,
        padding: '3px 9px',
        fontSize: 11.5,
        fontWeight: 600,
        lineHeight: 1,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: 5, height: 5, borderRadius: 999, background: color }} />
      Margin {pct < 0 ? '' : '~'}
      {pct}%
    </span>
  )
}

function Field({
  label,
  value,
  size,
}: {
  label: string
  value: string
  size: number
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <SectionLabel>{label}</SectionLabel>
      <span
        style={{
          fontSize: size,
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
