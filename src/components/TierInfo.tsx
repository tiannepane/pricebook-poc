import { useState } from 'react'
import { createPortal } from 'react-dom'
import { colors, radius, shadow } from '../theme'

// Tier definition thresholds — must stay in sync with tierRationale text in
// customers.ts and the "Why Tier X" section in the customer detail view.
const TIERS = [
  {
    letter: 'A',
    color: colors.success,
    text: '$2M+ annual spend, strategic accounts, typically multi-year tenure.',
  },
  {
    letter: 'B',
    color: colors.textMuted,
    text: '$500K to $2M annual spend, established repeat buyers, 1+ year tenure.',
  },
  {
    letter: 'C',
    color: colors.warning,
    text: 'Under $500K annual spend, or under 1 year tenure regardless of spend.',
  },
] as const

interface Pos { x: number; y: number }

function TierTooltip({ pos }: { pos: Pos }) {
  return (
    <div
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        transform: 'translate(-50%, calc(-100% - 8px))',
        zIndex: 9999,
        width: 272,
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        boxShadow: shadow.raised,
        padding: '11px 13px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        pointerEvents: 'none',
      }}
    >
      {TIERS.map(({ letter, color, text }) => (
        <div key={letter} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color,
              minWidth: 14,
              paddingTop: 1,
              flexShrink: 0,
            }}
          >
            {letter}
          </span>
          <span style={{ fontSize: 11.5, color: colors.textMuted, lineHeight: 1.45 }}>
            {text}
          </span>
        </div>
      ))}
    </div>
  )
}

// Wraps any content to show the tier definition tooltip on hover.
// showIcon adds a small "i" circle affordance — use on column headers and large
// pills where it's worth signalling discoverability. Omit for row-level pills
// where the header already trains the pattern.
export function TierInfo({
  children,
  showIcon,
}: {
  children: React.ReactNode
  showIcon?: boolean
}) {
  const [pos, setPos] = useState<Pos | null>(null)

  return (
    <span
      onMouseEnter={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setPos({ x: r.left + r.width / 2, y: r.top })
      }}
      onMouseLeave={() => setPos(null)}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
    >
      {children}
      {showIcon && <InfoCircle />}
      {pos && createPortal(<TierTooltip pos={pos} />, document.body)}
    </span>
  )
}

function InfoCircle() {
  return (
    <span
      aria-label="Tier definition"
      style={{
        width: 13,
        height: 13,
        borderRadius: 999,
        border: `1.5px solid ${colors.textMuted}`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 8.5,
        fontWeight: 700,
        color: colors.textMuted,
        lineHeight: 1,
        flexShrink: 0,
        opacity: 0.5,
        letterSpacing: 0,
        userSelect: 'none',
      }}
    >
      i
    </span>
  )
}
