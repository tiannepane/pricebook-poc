import { useEffect, useState } from 'react'
import { colors, radius, shadow, groupLabel } from '../theme'
import {
  usePricebook,
  productFor,
  setLineRate,
  createOffer,
  addQuoteLine,
  removeQuoteLine,
  clearQuote,
  catalogGroups,
  type QuoteLine,
  type CatalogGroup,
  type ProductFloor,
} from '../state/store'
import { formatShort } from '../data/today'
import { cents, money, lb, lineTotal, grossMarginPct } from '../data/format'
import { CUSTOMERS, type Customer } from '../data/customers'
import { PaneHeader, SectionLabel } from '../components/primitives'
import { Icon } from '../components/Icon'
import { CommitReasonDialog, OfferSentDialog } from '../components/OfferDialogs'

export function AMPane({
  active = false,
  onBack,
}: {
  active?: boolean
  onBack?: () => void
}) {
  const { state, setState } = usePricebook()
  const { quote } = state
  const quoteCustomer = CUSTOMERS.find((c) => c.id === quote.customerId)
  const [reasonOpen, setReasonOpen] = useState(false)
  const [tierOpen, setTierOpen] = useState(false)

  const total = quote.lines.reduce(
    (sum, ln) => sum + lineTotal(ln.rate, ln.qty),
    0,
  )
  const empty = quote.lines.length === 0

  // Below-floor lines are flagged live as feedback, but nothing is recorded
  // until "Create offer". The commit gate decides the path:
  const belowFloor = quote.lines.some(
    (ln) => ln.rate < productFor(state, ln.productId).floor,
  )

  const handleCancel = () => {
    setState((prev) => clearQuote(prev))
    onBack?.() // back to the reference surface
  }

  const handleCreateOffer = () => {
    if (belowFloor) {
      setReasonOpen(true) // require the override reason now, at commit
    } else {
      setState((prev) => createOffer(prev, null)) // clean send
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        width: '100%',
        maxWidth: 860,
        margin: '0 auto',
      }}
    >
      {onBack && (
        <button
          onClick={onBack}
          style={{
            alignSelf: 'flex-start',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 12.5,
            fontWeight: 600,
            color: colors.textMuted,
            background: 'transparent',
            padding: 0,
            marginBottom: -8,
          }}
        >
          ← Price reference
        </button>
      )}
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
            </div>
            <TierPillButton
              tier={quote.tier}
              open={tierOpen}
              onClick={() => setTierOpen((v) => !v)}
            />
          </div>

          {/* Tier detail — on demand; reflects the carried-in customer */}
          {tierOpen && quoteCustomer && <TierDetail customer={quoteCustomer} />}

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
                No line items yet. Add a product to begin building the quote.
              </div>
            )}
            {quote.lines.map((ln) => (
              <LineCard key={ln.productId} line={ln} />
            ))}
            <AddLine />
          </div>

          {/* Quote total + the commit gate */}
          <QuoteFooter
            total={total}
            belowFloor={belowFloor}
            empty={empty}
            onCreate={handleCreateOffer}
            onCancel={handleCancel}
          />
        </div>
      </div>

      {/* Commit dialogs — reason-at-commit (if below floor), then confirmation */}
      {reasonOpen && (
        <CommitReasonDialog
          onCancel={() => setReasonOpen(false)}
          onCommitted={() => setReasonOpen(false)}
        />
      )}
      <OfferSentDialog />
    </div>
  )
}

// ── Tier detail — structured relationship treatments, from the customer record,
// revealed on pill click. Reflects whichever customer was carried into the quote.
function TierPillButton({
  tier,
  open,
  onClick,
}: {
  tier: string
  open: boolean
  onClick: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        background: open || hover ? 'rgba(245,160,74,0.10)' : colors.appBg,
        border: `1px solid ${open ? 'rgba(245,160,74,0.5)' : colors.border}`,
        borderRadius: 999,
        padding: '5px 9px 5px 11px',
        fontSize: 11.5,
        fontWeight: 600,
        color: colors.textMuted,
        whiteSpace: 'nowrap',
        transition: 'background 120ms ease, border-color 120ms ease',
      }}
    >
      Tier {tier}
      <Icon
        name="chevron-down"
        size={13}
        color={colors.textMuted}
        style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 160ms ease' }}
      />
    </button>
  )
}

function TierDetail({ customer }: { customer: Customer }) {
  const stats = [
    { value: customer.tenure, label: 'Relationship' },
    { value: customer.cadence, label: 'Order cadence' },
    { value: customer.annualSpend, label: 'Annual spend' },
  ]
  return (
    <div
      style={{
        background: colors.appBg,
        borderBottom: `1px solid ${colors.borderSoft}`,
        padding: '15px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {/* 1 — relationship summary as stat blocks (Vailent metric style) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {stats.map((s) => (
          <div
            key={s.label}
            style={{
              background: colors.surface,
              border: `1px solid ${colors.border}`,
              borderRadius: 12,
              padding: '11px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <span
              style={{
                fontSize: 19,
                fontWeight: 700,
                color: colors.text,
                letterSpacing: '-0.01em',
                lineHeight: 1,
              }}
            >
              {s.value}
            </span>
            <span style={groupLabel}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* 2 — order history as an aligned table (climbing price scans vertically) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <SectionLabel>Order history</SectionLabel>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <OhTh>Date</OhTh>
              <OhTh>Product</OhTh>
              <OhTh right>Quantity</OhTh>
              <OhTh right>Price</OhTh>
            </tr>
          </thead>
          <tbody>
            {customer.orderHistory.map((o, i) => (
              <tr key={i}>
                <OhTd muted>{o.date}</OhTd>
                <OhTd>{o.product}</OhTd>
                <OhTd right>{lb(o.qty)}</OhTd>
                <OhTd right>{cents(o.price)}</OhTd>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 3 — why this tier */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <SectionLabel>Why Tier {customer.tier}</SectionLabel>
        <span style={{ fontSize: 12, color: colors.textMuted, lineHeight: 1.5 }}>
          {customer.tierRationale}
        </span>
      </div>
    </div>
  )
}

function OhTh({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th
      style={{
        ...groupLabel,
        fontSize: 9,
        textAlign: right ? 'right' : 'left',
        padding: '0 0 7px 0',
        borderBottom: `1px solid ${colors.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </th>
  )
}

function OhTd({
  children,
  right,
  muted,
}: {
  children: React.ReactNode
  right?: boolean
  muted?: boolean
}) {
  return (
    <td
      style={{
        fontSize: 12,
        color: muted ? colors.textMuted : colors.text,
        textAlign: right ? 'right' : 'left',
        padding: '9px 0',
        borderBottom: `1px solid ${colors.borderSoft}`,
        whiteSpace: 'nowrap',
        fontVariantNumeric: right ? 'tabular-nums' : undefined,
      }}
    >
      {children}
    </td>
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
            Same polymer, different producer batches; each carries its own cost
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

// Below floor is a CAUTION (still above cost, still profitable, just below the
// margin policy) → amber. Red is reserved for genuinely severe: below cost basis.
function breachTone(severe: boolean) {
  return severe
    ? { color: colors.alert, bg: 'rgba(229,84,75,0.08)', border: 'rgba(229,84,75,0.30)' }
    : { color: colors.warning, bg: 'rgba(232,144,42,0.10)', border: 'rgba(232,144,42,0.32)' }
}

function LineCard({ line }: { line: QuoteLine }) {
  const { state, setState } = usePricebook()
  const p = productFor(state, line.productId)
  const total = lineTotal(line.rate, line.qty)

  const belowFloor = line.rate < p.floor
  const overridden = !!line.override
  const blocking = belowFloor && !overridden // submission-blocking breach
  const gap = p.floor - line.rate // ¢ below floor (positive when breached)
  const impact = (gap / 100) * line.qty // $ margin impact of the breach

  // Amber for a below-floor caution; red only when below cost basis (severe).
  const severe = blocking && grossMarginPct(line.rate, p.batchCost) < 0
  const tone = breachTone(severe)
  const [showProv, setShowProv] = useState(false)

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

  // Post-hoc "just updated" marker — appears AFTER a PD floor update lands on
  // this line (justUpdated + price-change pulse), never on build. Pure info,
  // no call-to-action: shows briefly, then fades. The provenance footer is the
  // durable "set by … just now" trace once the marker recedes.
  const [marker, setMarker] = useState<'shown' | 'fading' | null>(null)
  useEffect(() => {
    if (
      state.pulse > 0 &&
      state.pulseProductId === line.productId &&
      state.pulseTone === 'current' &&
      p.justUpdated
    ) {
      setMarker('shown')
      const tFade = setTimeout(() => setMarker('fading'), 3500)
      const tGone = setTimeout(() => setMarker(null), 4300)
      return () => {
        clearTimeout(tFade)
        clearTimeout(tGone)
      }
    }
  }, [state.pulse]) // eslint-disable-line react-hooks/exhaustive-deps

  const setRate = (rate: number) =>
    setState((prev) => setLineRate(prev, line.productId, Math.max(0, rate)))

  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        padding: '13px 16px',
        animation: flashAnim,
      }}
    >
      {/* horizontal zones: identity → quantity → rate (hero) → line total */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        {/* Zone 1 — product identity (+ tucked source affordance) */}
        <div style={{ width: 150, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: colors.text }}>{p.product}</span>
          <span style={{ fontSize: 12, color: colors.textMuted }}>{p.producer}</span>
          <button
            onClick={() => setShowProv((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              alignSelf: 'flex-start',
              background: 'transparent',
              padding: 0,
              marginTop: 2,
              fontSize: 10,
              fontWeight: 500,
              color: colors.textMuted,
              opacity: 0.8,
            }}
          >
            <Icon name="source" size={10} color={colors.textMuted} />
            Source
            <Icon
              name="chevron-down"
              size={10}
              color={colors.textMuted}
              style={{ transform: showProv ? 'rotate(180deg)' : 'none', transition: 'transform 150ms ease' }}
            />
          </button>
        </div>

        {/* Zone 2 — quantity (quiet support) */}
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <SectionLabel>Quantity</SectionLabel>
          <span style={{ fontSize: 14, fontWeight: 600, color: colors.text, lineHeight: 1 }}>
            {lb(line.qty)}
          </span>
        </div>

        {/* Zone 3 — RATE (the hero), bracketed by floor/recommended + margin */}
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <SectionLabel>Rate</SectionLabel>
          <RateStepper rate={line.rate} onChange={setRate} breach={blocking} color={tone.color} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: colors.textMuted }}>
            <span>
              Floor <strong style={{ fontWeight: 600, color: colors.text }}>{cents(p.floor)}</strong>
            </span>
            <span>
              Rec <strong style={{ fontWeight: 600, color: colors.text }}>{cents(p.recommended)}</strong>
            </span>
            <span>
              Last paid <strong style={{ fontWeight: 600, color: colors.text }}>{cents(p.lastPaid)}</strong>
            </span>
            <MarginChip rate={line.rate} cost={p.batchCost} breach={blocking} color={tone.color} />
          </div>
        </div>

        {/* the propagation marker rides into the rate zone, then fades */}
        {marker && (
          <div style={{ flexShrink: 0 }}>
            <UpdatedMarker setBy={p.setBy} fading={marker === 'fading'} />
          </div>
        )}

        {/* Zone 4 — line total, anchored at the right edge (loud) */}
        <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
          <SectionLabel>Line Total</SectionLabel>
          <span style={{ fontSize: 24, fontWeight: 700, color: colors.text, letterSpacing: '-0.015em', lineHeight: 1 }}>
            {money(total)}
          </span>
        </div>

        {/* remove this product from the quote */}
        <RemoveLineButton onClick={() => setState((prev) => removeQuoteLine(prev, line.productId))} />
      </div>

      {showProv && (
        <div style={{ fontSize: 11, color: colors.textMuted, opacity: 0.85, marginTop: 10 }}>
          set by {p.setBy} · {p.justUpdated ? 'just now' : formatShort(p.setDate)} · batch {p.batchRef}
        </div>
      )}

      {/* below-floor feedback / overridden flag — full width beneath the row */}
      {blocking && <BreachPanel gap={gap} impact={impact} tone={tone} />}
      {overridden && (
        <OverriddenFlag gap={gap} impact={impact} reason={line.override!.reason} />
      )}
    </div>
  )
}

// Quiet remove control — takes a product off the quote.
function RemoveLineButton({ onClick }: { onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title="Remove from quote"
      style={{
        flexShrink: 0,
        alignSelf: 'center',
        width: 26,
        height: 26,
        borderRadius: radius.field,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: hover ? 'rgba(229,84,75,0.10)' : 'transparent',
        border: `1px solid ${hover ? 'rgba(229,84,75,0.30)' : colors.border}`,
        color: hover ? colors.alert : colors.textMuted,
        fontSize: 15,
        lineHeight: 1,
        transition: 'background 120ms ease, border-color 120ms ease, color 120ms ease',
      }}
    >
      ×
    </button>
  )
}

// Transient, post-hoc, no-CTA marker. Soft green (an update landed, not a
// warning); fades out after a few seconds, leaving the provenance footer.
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
        padding: '3px 9px',
        fontSize: 11,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        flexShrink: 0,
        opacity: fading ? 0 : 1,
        transform: fading ? 'translateY(-3px)' : 'none',
        transition: 'opacity 750ms ease, transform 750ms ease',
      }}
    >
      <Icon name="refresh" size={12} color={colors.success} strokeWidth={1.8} />
      Updated by {setBy} · just now
    </span>
  )
}

// Below-floor breach feedback — pure, live, NON-blocking. Nothing is recorded
// here; pulling the rate back above floor leaves no trace. The accountable
// override (reason + audit entry) is captured later, at "Create offer".
// A light caution LINE, not a filled block — amber text + icon on no background.
// One clean line, a single separator. Non-blocking; nothing recorded until commit.
function BreachPanel({
  gap,
  impact,
  tone,
}: {
  gap: number
  impact: number
  tone: { color: string; bg: string; border: string }
}) {
  return (
    <div style={{ marginTop: 11, display: 'flex', alignItems: 'center', gap: 6 }}>
      <Icon name="alert" size={14} color={tone.color} strokeWidth={1.8} />
      <span style={{ fontSize: 12.5, fontWeight: 600, color: tone.color }}>
        Below floor · {gap}¢ under · −{money(impact)} margin
      </span>
    </div>
  )
}

// Accepted-but-flagged state — set once a below-floor offer is committed with a
// reason; the override travels on the line.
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
  belowFloor,
  empty,
  onCreate,
  onCancel,
}: {
  total: number
  belowFloor: boolean
  empty: boolean
  onCreate: () => void
  onCancel: () => void
}) {
  const helper = empty
    ? 'Add a product to begin'
    : belowFloor
      ? 'A line is below floor. Create offer will require a reason'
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
            color: belowFloor ? colors.alert : colors.textMuted,
          }}
        >
          {helper}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CancelQuoteButton onClick={onCancel} />
          <CreateOfferButton disabled={empty} onClick={onCreate} />
        </div>
      </div>
    </div>
  )
}

function CancelQuoteButton({ onClick }: { onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 13,
        fontWeight: 600,
        color: colors.textMuted,
        background: hover ? colors.surface : 'transparent',
        border: `1px solid ${colors.border}`,
        borderRadius: radius.field,
        height: 38,
        padding: '0 14px',
        transition: 'background 120ms ease',
      }}
    >
      Cancel quote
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

function CreateOfferButton({
  disabled,
  onClick,
}: {
  disabled: boolean
  onClick: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      disabled={disabled}
      onClick={onClick}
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

// Editable rate — stepper + direct entry, in ¢/lb (never $/tonne). Supports
// fractional cents (e.g. 67.5). A local text buffer lets the AM type a decimal
// point without it being clobbered by the round-tripped numeric value; it
// re-syncs only when the rate changes from outside (PD update, reset).
function RateStepper({
  rate,
  onChange,
  breach,
  color,
}: {
  rate: number
  onChange: (rate: number) => void
  breach: boolean
  color: string
}) {
  const [text, setText] = useState(String(rate))

  // Resync from external rate changes, but don't stomp an in-progress entry
  // (e.g. "67." parses to 67 — same value, leave the buffer alone).
  useEffect(() => {
    if (parseFloat(text) !== rate) setText(String(rate))
  }, [rate]) // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (raw: string) => {
    // keep digits + a single decimal point, max one decimal place
    let cleaned = raw.replace(/[^0-9.]/g, '')
    const dot = cleaned.indexOf('.')
    if (dot !== -1) {
      cleaned = cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, '').slice(0, 1)
    }
    setText(cleaned)
    const n = parseFloat(cleaned)
    if (!Number.isNaN(n)) onChange(n)
  }

  // Round to 1 decimal to avoid float dust when stepping.
  const step = (delta: number) => onChange(Math.round((rate + delta) * 10) / 10)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <SectionLabel>Rate</SectionLabel>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, height: 34 }}>
        <StepButton label="−" onClick={() => step(-1)} />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            border: `1px solid ${breach ? color : colors.border}`,
            borderRadius: radius.field,
            background: colors.surface,
            padding: '0 8px',
            height: 34,
            width: 92,
            transition: 'border-color 140ms ease',
          }}
        >
          <input
            value={text}
            onChange={(e) => commit(e.target.value)}
            inputMode="decimal"
            style={{
              width: 36,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 19,
              fontWeight: 700,
              color: breach ? color : colors.text,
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
        <StepButton label="+" onClick={() => step(1)} />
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
        width: 28,
        height: 34,
        borderRadius: radius.field,
        border: `1px solid ${colors.border}`,
        background: hover ? colors.appBg : colors.surface,
        color: colors.text,
        fontSize: 17,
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
// Margin is quiet support text, not a hero. A whisper of grey on healthy lines;
// only turns red when the line is below floor (a real problem).
function MarginChip({
  rate,
  cost,
  breach,
  color,
}: {
  rate: number
  cost: number
  breach: boolean
  color: string
}) {
  const margin = grossMarginPct(rate, cost)
  const pct = Math.round(margin)

  return (
    <span
      style={{
        fontSize: 11.5,
        fontWeight: breach ? 600 : 500,
        color: breach ? color : colors.textMuted,
        whiteSpace: 'nowrap',
      }}
    >
      {pct}% margin
    </span>
  )
}

