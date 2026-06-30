import { useState } from 'react'
import { colors, radius } from '../theme'
import {
  usePricebook,
  productFor,
  createOffer,
  clearOffer,
} from '../state/store'
import { cents, money } from '../data/format'
import { Icon } from './Icon'

// Spot-context justifications only — a below-floor SPOT override. (Contract
// pricing is a different thing, so "Annual contract alignment" is excluded.)
const REASON_PRESETS = [
  'Strategic account retention',
  'Match competitor quote',
  'Volume commitment',
]

// Light backdrop — deliberately faint so the PD audit-feed flash stays visible
// on the left as the offer commits. The dialog sits over the AM side.
function Backdrop({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background: 'rgba(26,26,26,0.10)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      {children}
    </div>
  )
}

function DialogCard({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: 440,
        maxWidth: '100%',
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 16,
        boxShadow: '0 24px 60px rgba(26,26,26,0.22), 0 4px 12px rgba(26,26,26,0.10)',
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 15,
      }}
    >
      {children}
    </div>
  )
}

// Shown when Create offer is clicked with a line below floor — the reason is
// required AT THIS MOMENT, before the offer can go through.
export function CommitReasonDialog({
  onCancel,
  onCommitted,
}: {
  onCancel: () => void
  onCommitted: () => void
}) {
  const { state, setState } = usePricebook()
  const [reason, setReason] = useState('')
  const trimmed = reason.trim()

  const below = state.quote.lines
    .map((ln) => ({ ln, p: productFor(state, ln.productId) }))
    .filter(({ ln, p }) => ln.rate < p.floor)

  const commit = () => {
    if (!trimmed) return
    setState((prev) => createOffer(prev, trimmed))
    onCommitted()
  }

  return (
    <Backdrop>
      <DialogCard>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <Icon name="alert" size={18} color={colors.warning} strokeWidth={1.8} />
          <span style={{ fontSize: 16, fontWeight: 700, color: colors.text }}>
            Below-floor offer — reason required
          </span>
        </div>
        <span style={{ fontSize: 12.5, color: colors.textMuted, lineHeight: 1.45 }}>
          This offer prices a line below floor. Supplying a reason files an
          accountable override — it goes on the record before the offer sends.
        </span>

        {/* the breach(es) being committed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {below.map(({ ln, p }) => {
            const gap = p.floor - ln.rate
            const impact = (gap / 100) * ln.qty
            return (
              <div
                key={ln.productId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  background: 'rgba(232,144,42,0.10)',
                  border: `1px solid rgba(232,144,42,0.30)`,
                  borderRadius: 9,
                  padding: '9px 11px',
                  fontSize: 12.5,
                }}
              >
                <span style={{ color: colors.text, fontWeight: 600 }}>
                  {p.product}
                  <span style={{ fontWeight: 400, color: colors.textMuted }}>
                    {' '}· {cents(ln.rate)} vs floor {cents(p.floor)}
                  </span>
                </span>
                <span style={{ color: colors.warning, fontWeight: 700 }}>
                  {gap}¢ · −{money(impact)}
                </span>
              </div>
            )
          })}
        </div>

        {/* reason-code selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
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
              if (e.key === 'Enter' && trimmed) commit()
              if (e.key === 'Escape') onCancel()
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
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            disabled={!trimmed}
            onClick={commit}
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#fff',
              background: trimmed ? colors.buttonPrimary : '#C8C4BC',
              borderRadius: radius.field,
              padding: '10px 16px',
              cursor: trimmed ? 'pointer' : 'not-allowed',
            }}
          >
            Confirm &amp; send offer
          </button>
          <button
            onClick={onCancel}
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: colors.text,
              background: colors.surface,
              border: `1px solid ${colors.border}`,
              borderRadius: radius.field,
              padding: '9px 14px',
            }}
          >
            Cancel
          </button>
        </div>
      </DialogCard>
    </Backdrop>
  )
}

// The customer hand-off confirmation — appears the instant the offer commits.
export function OfferSentDialog() {
  const { state, setState } = usePricebook()
  const offer = state.offer
  if (!offer) return null

  const hadOverride = offer.overrideReason != null

  return (
    <Backdrop>
      <DialogCard>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 999,
              background: 'rgba(46,158,91,0.13)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon name="check" size={19} color={colors.success} strokeWidth={2.4} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: colors.text }}>
              Offer sent to {offer.sentTo}
            </span>
            <span style={{ fontSize: 12.5, color: colors.textMuted }}>
              {money(offer.total)} ·{' '}
              {hadOverride ? 'override logged' : 'all lines at or above floor'}
            </span>
          </div>
        </div>

        {hadOverride && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 7,
              background: 'rgba(232,144,42,0.10)',
              border: `1px solid rgba(232,144,42,0.30)`,
              borderRadius: 9,
              padding: '9px 11px',
              fontSize: 12,
              color: colors.text,
            }}
          >
            <span style={{ color: colors.warning }}>⚑</span>
            <span>
              Accountability recorded · this below-floor override is on the audit trail.
              Reason: <strong style={{ fontWeight: 600 }}>“{offer.overrideReason}”</strong>
            </span>
          </div>
        )}

        {/* honest cross-module hand-off note */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 12,
            color: colors.textMuted,
            borderTop: `1px solid ${colors.borderSoft}`,
            paddingTop: 12,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              background: colors.accentSolid,
              flexShrink: 0,
            }}
          />
          Now moves to <strong style={{ fontWeight: 600, color: colors.text }}>&nbsp;Pipeline</strong>
          &nbsp;as a sent offer.
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={() => setState(clearOffer)}
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#fff',
              background: colors.buttonPrimary,
              borderRadius: radius.field,
              padding: '9px 18px',
            }}
          >
            Done
          </button>
        </div>
      </DialogCard>
    </Backdrop>
  )
}
