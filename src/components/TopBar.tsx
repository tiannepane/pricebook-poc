import { colors } from '../theme'

// Slim header — keeps the "lives inside Vailent / Pipeline" framing with just
// the brand + current-context label, plus the user avatar. No search / CTAs /
// notifications: none are used in the demo, so they'd only add noise.
export function TopBar({ context = 'PriceBook' }: { context?: string }) {
  return (
    <header
      style={{
        height: 56,
        flexShrink: 0,
        borderBottom: `1px solid ${colors.border}`,
        background: colors.appBg,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '0 24px',
      }}
    >
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
        <img
          src="/vailent_logo.jpg"
          alt="Vailent"
          width={26}
          height={26}
          style={{ borderRadius: 7, display: 'block', objectFit: 'cover' }}
        />
        <span
          style={{
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: '-0.01em',
            color: colors.text,
          }}
        >
          Vailent
        </span>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: colors.textMuted,
            border: `1px solid ${colors.border}`,
            borderRadius: 5,
            padding: '2px 5px',
            lineHeight: 1,
          }}
        >
          PRO
        </span>
      </div>

      {/* Current-context label */}
      <span style={{ fontSize: 15, color: colors.border, fontWeight: 300 }}>/</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: colors.text }}>
        {context}
      </span>

      {/* Push the orientation pill to the far right */}
      <div style={{ flex: 1 }} />

      {/* Quiet POC orientation label — understated, not a loud badge */}
      <span
        style={{
          fontSize: 11,
          fontWeight: 500,
          color: colors.textMuted,
          background: colors.appBgDeep,
          border: `1px solid ${colors.border}`,
          borderRadius: 999,
          padding: '4px 10px',
          lineHeight: 1,
          letterSpacing: '0.01em',
          flexShrink: 0,
        }}
      >
        v1 · POC
      </span>
    </header>
  )
}
