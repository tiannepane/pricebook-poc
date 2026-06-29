import { colors, groupLabel } from '../theme'

// Small reusable bits shared by both panes.

export function SectionLabel({
  children,
  style,
}: {
  children: React.ReactNode
  style?: React.CSSProperties
}) {
  return <div style={{ ...groupLabel, ...style }}>{children}</div>
}

export function Avatar({
  initials,
  size = 30,
}: {
  initials: string
  size?: number
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 9,
        background: 'linear-gradient(135deg, #C9C4BB 0%, #E4E0D8 100%)',
        color: colors.text,
        fontSize: size * 0.36,
        fontWeight: 700,
        letterSpacing: '0.01em',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border: `1px solid ${colors.border}`,
      }}
    >
      {initials}
    </div>
  )
}

// Persona header — makes it unmistakable these are two different people.
// `active` gives the pane being interacted with a soft warm highlight.
export function PaneHeader({
  initials,
  name,
  role,
  active = false,
}: {
  initials: string
  name: string
  role: string
  active?: boolean
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 11,
        // padding always present; negative margin keeps content aligned whether
        // active or not, so toggling the highlight never shifts the layout.
        padding: '8px 12px',
        margin: '-8px -12px',
        borderRadius: 12,
        background: active ? 'rgba(245,160,74,0.09)' : 'transparent',
        boxShadow: active
          ? 'inset 0 0 0 1px rgba(245,160,74,0.22)'
          : 'inset 0 0 0 1px transparent',
        transition: 'background 180ms ease, box-shadow 180ms ease',
      }}
    >
      <Avatar initials={initials} size={34} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: colors.text,
            letterSpacing: '-0.01em',
          }}
        >
          {name}
        </span>
        <span style={{ ...groupLabel, fontSize: 10 }}>{role}</span>
      </div>
    </div>
  )
}

export function TierPill({ tier }: { tier: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: colors.appBg,
        border: `1px solid ${colors.border}`,
        borderRadius: 999,
        padding: '4px 10px',
        fontSize: 11.5,
        fontWeight: 600,
        color: colors.textMuted,
        lineHeight: 1,
        whiteSpace: 'nowrap',
      }}
    >
      Tier {tier}
    </span>
  )
}
